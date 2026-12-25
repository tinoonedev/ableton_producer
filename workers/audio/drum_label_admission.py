"""Review-only articulation-label intake and per-class scoring; never modifies MIDI.
A MIDI code is a symbol, a reviewed audible label is a separate observation,
and a native Kontakt note assignment is a separately reviewed mapping.
"""
import argparse
from collections import Counter, defaultdict
import hashlib
import json
import math
import wave
from pathlib import Path



def sha(path):
    with Path(path).open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def reviewed(record):
    return (isinstance(record, dict) and record.get('status')=='reviewed' and
            isinstance(record.get('reviewer'),str) and bool(record['reviewer'].strip()) and
            isinstance(record.get('evidence'),str) and bool(record['evidence'].strip()))


def valid_event(e, duration, *, predictions=False):
    if not isinstance(e,dict): return False
    ms=e.get('ms'); code=e.get('rawCode')
    return (isinstance(ms,(float,int)) and not isinstance(ms,bool) and math.isfinite(ms) and
            0<=ms<duration and (type(code) is int and 0<=code<=127 or
            predictions and code is None))


def dataset_admission(cases):
    """Host records must bind reviewed evidence to the exact WAV and MIDI bytes.
    No claimed review is independently verified by this software. Split by recording,
    never by random events in the same take; duplicate source families are refused.
    """
    results=[]; seen=defaultdict(set)
    family=defaultdict(set)
    for c in cases:
        reasons=[]
        ident=c.get('id'); split=c.get('split'); origin=c.get('sourceFamily')
        if not isinstance(ident,str) or not ident.strip(): reasons.append('missing case ID')
        if split not in ('calibration','heldout'): reasons.append('invalid split')
        is_family=isinstance(origin,str) and bool(origin.strip())
        if not is_family: reasons.append('missing recording family')
        else: family[origin].add(split)
        duration=c.get('durationMs')
        if not isinstance(duration,(int,float)) or not math.isfinite(duration) or duration<=0:
            reasons.append('invalid duration'); duration=0
        hashes={}
        for name in ('wav','midi'):
            f=c.get(name,{})
            try:
                h=sha(f['path']); hashes[name]=h
                if h!=f['sha256']: reasons.append(f'{name} hash mismatch')
                seen[(name,h)].add(split)
                if name=='wav':
                    with wave.open(str(f['path']),'rb') as w:
                        actual_duration=1000*w.getnframes()/w.getframerate()
                        if abs(actual_duration-duration)>1: reasons.append('WAV duration does not match manifest')
                        if w.getnchannels() not in (1,2): reasons.append('unsupported WAV channel count')
                else:
                    from drum_transcription_audit import read_midi
                    read_midi(Path(f['path']).read_bytes())
            except (OSError,KeyError,TypeError,ValueError,EOFError,wave.Error): reasons.append(f'missing {name} evidence')
        for name in ('sourceLabelReview','clockReview','nativeMappingReview'):
            r=c.get(name,{})
            if not reviewed(r): reasons.append(f'{name} not independently documented')
            elif any(r.get(n+'Sha256')!=hashes.get(n) or n not in hashes for n in ('wav','midi')):
                reasons.append(f'{name} not bound to exact source bytes')
        clock=c.get('clockReview',{})
        if clock.get('basis')!='wav-relative-ms' or clock.get('ambiguityResolved') is not True:
            reasons.append('source clock not resolved')
        labels=c.get('labels',[]); predictions=c.get('predictions',[])
        # Whole-duration review is deliberately required for precision: otherwise
        # an unannotated real sound could be misreported as a false positive.
        if c.get('sourceLabelReview',{}).get('completeCoverage') is not True:
            reasons.append('unreviewed time coverage')
        if not labels or any(not valid_event(e,duration) for e in labels): reasons.append('missing/invalid reviewed raw-code labels')
        label_fingerprint=hashlib.sha256(json.dumps(labels,sort_keys=True,separators=(',',':'),allow_nan=False).encode()).hexdigest()
        if c.get('sourceLabelReview',{}).get('labelsSha256')!=label_fingerprint: reasons.append('review does not bind exact labels')
        if any(not valid_event(e,duration,predictions=True) for e in predictions): reasons.append('invalid predictions')
        mapping=c.get('nativeMappingReview',{}).get('verifiedNotes',{})
        if not isinstance(mapping,dict) or any(str(e.get('rawCode')) not in mapping or
                 not isinstance(mapping[str(e.get('rawCode'))],str) or not mapping[str(e.get('rawCode'))].strip()
                 for e in labels): reasons.append('reviewed native mappings do not cover all labelled raw codes')
        results.append(dict(id=ident,split=split,sourceFamily=origin,hashes=hashes,reasons=reasons))
    ids=Counter(r['id'] for r in results)
    for r in results:
        if ids[r['id']]>1: r['reasons'].append('duplicate case ID')
        if len(family[r['sourceFamily']])>1: r['reasons'].append('recording family leaks across splits')
        for n,h in r['hashes'].items():
            if len(seen[(n,h)])>1: r['reasons'].append(f'{n} bytes leak across splits')
        r['admitted']=not r['reasons']
    return results


def quality(labels, predictions, tolerance=20):
    """Class-specific monotone maximum-cardinality matching at fixed tolerance.
    Unknown predictions are counted separately, not silently mapped to known hits.
    Multiple codes at one timestamp remain separate, repeated same codes preserved.
    """
    classes=sorted({e['rawCode'] for e in labels+predictions if e['rawCode'] is not None})
    report={}
    for code in classes:
        a=sorted(e['ms'] for e in labels if e['rawCode']==code)
        b=sorted(e['ms'] for e in predictions if e['rawCode']==code)
        i=j=tp=ambiguous=0
        while i<len(a) and j<len(b):
            if a[i]<b[j]-tolerance: i+=1
            elif b[j]<a[i]-tolerance: j+=1
            else:
                tp+=1
                ambiguous+=int((i+1<len(a) and abs(a[i+1]-b[j])<=tolerance) or
                               (j+1<len(b) and abs(b[j+1]-a[i])<=tolerance))
                i+=1;j+=1
        report[str(code)]=dict(labelled=len(a),predicted=len(b),matched=tp,
            missing=len(a)-tp,extra=len(b)-tp,ambiguousPairs=ambiguous,
            precision=tp/len(b) if b else None,recall=tp/len(a) if a else None)
    return dict(perRawCode=report,unknownPredictions=sum(e['rawCode'] is None for e in predictions),
        absentRawCodes=[int(k) for k,v in report.items() if v['labelled'] and not v['predicted']],
        toleranceMs=tolerance,matchPolicy='one-to-one same raw code; ambiguity retained; no physical velocity or pedal claim')


def evaluate(cases):
    admission=dataset_admission(cases)
    admitted=[(c,r) for c,r in zip(cases,admission) if r['admitted']]
    splits={c['split'] for c,_ in admitted}
    ready=splits=={'calibration','heldout'}
    results=[dict(id=c['id'],split=c['split'],**quality(c['labels'],c.get('predictions',[]))) for c,_ in admitted] if ready else []
    return dict(status='reviewed-label-evidence' if ready else 'blocked-unverified-or-incomplete-splits',
        reviewerClaims='Host-documented reviews; tool verifies file identity and separation, not honesty of human review.',
        trainingPerformed=False,automaticMidiReplacement=False,admission=admission,caseMetrics=results,
        limitations=['No model training in this worker; no inferred physical velocity, pedal or articulation.',
                     'Report is case-specific; no claim of generalization or audible accuracy.'])


def symbolic_inventory(source,draft):
    """Only inventory coverage on unaligned source/draft; no precision or recall."""
    from drum_transcription_audit import read_midi
    a=read_midi(Path(source).read_bytes()); b=read_midi(Path(draft).read_bytes())
    counts={str(k):dict(source=a['rawCodeCounts'].get(k,0),draft=b['rawCodeCounts'].get(k,0))
            for k in sorted(set(a['rawCodeCounts'])|set(b['rawCodeCounts']))}
    return dict(status='symbolic-inventory-only-unverified-labels-and-clock',sourceSha256=a['sha256'],draftSha256=b['sha256'],
        perRawCode=counts,sourceCodesAbsentFromDraft=[int(k) for k,v in counts.items() if v['source'] and not v['draft']],
        sourceSimultaneousTickGroups=a['simultaneousRawTickGroups'],sourceCC4Events=sum(e['cc']==4 for e in a['controllers']),
        precision=None,recall=None,trainingPerformed=False,automaticMidiReplacement=False)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    sub=p.add_subparsers(dest='action',required=True)
    a=sub.add_parser('evaluate');a.add_argument('manifest')
    b=sub.add_parser('inventory');b.add_argument('source');b.add_argument('draft')
    args=p.parse_args()
    print(json.dumps(evaluate(json.loads(Path(args.manifest).read_text())['cases']) if args.action=='evaluate'
          else symbolic_inventory(args.source,args.draft),indent=2,allow_nan=False))

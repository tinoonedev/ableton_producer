"""Propose (never apply) a neutral drum MIDI-to-original WAV time offset.

Training and held-out chronological blocks are disjoint. Real instruments
and separated stems have overlapping spectra, so raw note codes below are
only alignment hypotheses, not a native kit map or confirmed drum identity.
"""
from bisect import bisect_left,bisect_right
from collections import defaultdict
import hashlib
import json
import math
from pathlib import Path
import sys

import numpy as np
from scipy.signal import find_peaks
from drum_source_gate import candidates,measure
from drum_transcription_audit import read_midi

CUES={'low':(35,36),'stick/body':(38,40)}
BIN_MS=5
TOLERANCE_MS=20
SEPARATION_MS=55
MIN_CUES_PER_SPLIT=4
MIN_TRAIN_COVERAGE=.60
MIN_HELD_COVERAGE=.58
MIN_SCORE_MARGIN=.08


def cue_sets(source,observations):
    """Select stronger observations, not a velocity-to-loudness conversion."""
    result={}
    for band,codes in CUES.items():
        raw=[n for n in source['notes'] if n['rawCode'] in codes]
        # Prioritize the stronger half of symbolic cues. All ties are retained.
        midi_floor=float(np.percentile([n['rawVelocity'] for n in raw],50)) if raw else None
        keep=[n for n in raw if n['rawVelocity']>=midi_floor] if raw else []
        # Coincident same-band raw codes need only one alignment anchor.
        # The unchanged source MIDI still retains every event.
        times={}
        for n in keep:
            times.setdefault(n['sourceMs'],[]).append(n['index'])
        symbolic=[dict(ms=t,sourceIndices=ids) for t,ids in sorted(times.items())]
        band_events=observations[band]
        levels=sorted(e['levelDb'] for e in band_events)
        audio_floor=float(np.percentile(levels,60)) if levels else None
        if levels and symbolic:
            # Never make coverage impossible by discarding more cues than
            # the symbolic subset could match. This density-only floor is
            # chosen before offset discovery, not from held-out fit scores.
            desired=min(len(levels),max(1,math.ceil(1.2*len(symbolic))))
            audio_floor=min(audio_floor,levels[-desired])
        strong=[e for e in band_events if e['levelDb']>=audio_floor] if band_events else []
        # Other band onsets provide corroboration of a transient, not separate
        # physical drum strokes. We report this rather than presuppose it.
        other={k:[e['ms'] for e in v] for k,v in observations.items() if k!=band}
        audio=[]
        for e in strong:
            t=e['ms']
            corroborated=[k for k,ts in other.items() if bisect_left(ts,t-12)<bisect_right(ts,t+12)]
            audio.append(dict(ms=t,levelDb=e['levelDb'],otherBandCues=corroborated))
        result[band]=dict(source=symbolic,audio=audio,rawCodeHypothesis=list(codes),
                          midiRawVelocitySelectionFloor=midi_floor,audioBandLevelSelectionFloorDb=audio_floor,
                          originalSymbolicEvents=len(raw),originalBandObservations=len(band_events))
    return result


def splits(cues):
    times=[e['ms'] for v in cues.values() for e in v['source']]
    if len(times)<2 or max(times)-min(times)<500:
        return None
    start,stop=min(times),max(times)
    # Eight chronological blocks with alternating train/held-out roles.
    # Discard cues close to internal boundaries so tight flams don't leak.
    unit=(stop-start)/8
    block_info=[dict(block=i,kind='train' if i%2==0 else 'held-out',
                     startMs=round(start+i*unit,3),endMs=round(start+(i+1)*unit,3)) for i in range(8)]
    for v in cues.values():
        for name in ('train','held-out'):
            v[name]=[]
        for e in v['source']:
            pos=(e['ms']-start)/unit
            i=min(7,int(pos))
            boundary_offset=(e['ms']-start)%unit
            if (i>0 and boundary_offset<TOLERANCE_MS) or (i<7 and unit-boundary_offset<TOLERANCE_MS):
                continue
            e['block']=i
            v['held-out' if i%2 else 'train'].append(e)
    return block_info


def pair(source,audio,offset):
    """One-to-one nearest residual matching; never collapse actual MIDI notes."""
    times=[e['ms'] for e in audio]
    edges=[]
    for i,e in enumerate(source):
        t=e['ms']+offset
        lo=bisect_left(times,t-TOLERANCE_MS);hi=bisect_right(times,t+TOLERANCE_MS)
        edges.extend((abs(times[j]-t),i,j) for j in range(lo,hi))
    degree_a=defaultdict(int);degree_b=defaultdict(int)
    for _,i,j in edges:
        degree_a[i]+=1;degree_b[j]+=1
    used_a,used_b,matched=set(),set(),[]
    for _,i,j in sorted(edges):
        if i in used_a or j in used_b:continue
        used_a.add(i);used_b.add(j)
        a,b=source[i],audio[j]
        matched.append(dict(sourceMs=a['ms'],audioMs=b['ms'],block=a['block'],
            sourceIndices=a['sourceIndices'],rawOffsetMs=round(b['ms']-a['ms'],3),
            residualMs=round(b['ms']-a['ms']-offset,3),
            ambiguous=degree_a[i]>1 or degree_b[j]>1,otherBandCues=b['otherBandCues']))
    matched.sort(key=lambda e:e['sourceMs'])
    residuals=[abs(e['residualMs']) for e in matched]
    return dict(cueCount=len(source),matchedCount=len(matched),
                coverage=round(len(matched)/len(source),4) if source else 0,
                medianAbsResidualMs=round(float(np.median(residuals)),3) if residuals else None,
                p95AbsResidualMs=round(float(np.percentile(residuals,95)),3) if residuals else None,
                ambiguousPairs=sum(e['ambiguous'] for e in matched),
                corroboratedPairs=sum(bool(e['otherBandCues']) for e in matched),
                pairs=matched,unmatchedSource=[e for i,e in enumerate(source) if i not in used_a])


def evaluate(cues,offset,split):
    bands={k:pair(v[split],v['audio'],offset) for k,v in cues.items()}
    active=[v for v in bands.values() if v['cueCount']>=MIN_CUES_PER_SPLIT]
    # Penalize residual and alternate-neighbor ambiguity. This is a review
    # ranking only, not a calibrated probability or accuracy score.
    quality=lambda v: (v['coverage']-
        .12*((v['medianAbsResidualMs'] or 0)/TOLERANCE_MS)-
        .08*(v['ambiguousPairs']/max(1,v['matchedCount'])))
    score=float(np.mean([quality(v) for v in active])) if active else 0
    return dict(offsetMs=round(float(offset),3),split=split,score=round(score,5),bands=bands)


def seed_offsets(cues,max_offset):
    n=int(round(max_offset/BIN_MS))
    total=np.zeros(2*n+1)
    for v in cues.values():
        src=v['train'];au=[e['ms']for e in v['audio']]
        if len(src)<MIN_CUES_PER_SPLIT:continue
        hist=np.zeros_like(total)
        for e in src:
            t=e['ms'];lo=bisect_left(au,t-max_offset);hi=bisect_right(au,t+max_offset)
            for x in au[lo:hi]:
                ix=round((x-t)/BIN_MS)+n
                if 0<=ix<len(hist):hist[ix]+=1/len(src)
        # Compare nearby offsets without favoring one FFT-bin boundary.
        radius=round(TOLERANCE_MS/BIN_MS)
        kernel=np.r_[np.arange(1,radius+2),np.arange(radius,0,-1)]
        total+=np.convolve(hist,kernel/kernel.max(),mode='same')
    if not np.any(total):
        return []
    peaks=find_peaks(np.r_[-1,total,-1])[0]-1
    ranked=sorted(peaks,key=lambda i:(-total[i],abs(i-n),i))
    selected=[]
    for i in ranked:
        value=(i-n)*BIN_MS
        if all(abs(value-q)>=SEPARATION_MS for q in selected):
            selected.append(value)
        if len(selected)>=12:break
    return selected


def refine(cues,seed,max_offset):
    value=float(seed)
    for _ in range(2):
        result=evaluate(cues,value,'train')
        offsets=[p['rawOffsetMs'] for v in result['bands'].values() for p in v['pairs']]
        if not offsets:break
        new=float(np.median(offsets))
        # Never move from this peak into another repeating-groove hypothesis.
        value=float(np.clip(new,max(-max_offset,seed-TOLERANCE_MS),min(max_offset,seed+TOLERANCE_MS)))
    return evaluate(cues,value,'train')


def compact(result):
    return {**result,'bands':{k:{a:b for a,b in v.items() if a not in ('pairs','unmatchedSource')}
                              for k,v in result['bands'].items()}}


def block_evidence(result,blocks):
    output=[]
    for b in blocks:
        if b['kind']!=result['split']:continue
        i=b['block']
        byband={}
        for band,v in result['bands'].items():
            matches=[p for p in v['pairs'] if p['block']==i]
            misses=[p for p in v['unmatchedSource'] if p['block']==i]
            residual=[p['residualMs'] for p in matches]
            byband[band]=dict(cues=len(matches)+len(misses),matches=len(matches),
                coverage=round(len(matches)/max(1,len(matches)+len(misses)),4),
                medianSignedResidualMs=round(float(np.median(residual)),3) if residual else None)
        all_matches=[p for v in result['bands'].values() for p in v['pairs'] if p['block']==i]
        all_misses=[p for v in result['bands'].values() for p in v['unmatchedSource'] if p['block']==i]
        output.append(dict(**b,cues=len(all_matches)+len(all_misses),matches=len(all_matches),
            coverage=round(len(all_matches)/max(1,len(all_matches)+len(all_misses)),4),
            medianSignedResidualMs=round(float(np.median([p['residualMs']for p in all_matches])),3) if all_matches else None,
            bands=byband))
    return output


def estimate(audio_bytes,midi_bytes,max_offset_ms=2000):
    if type(max_offset_ms) not in (int,float) or not math.isfinite(max_offset_ms) or not 100<=max_offset_ms<=5000:
        raise ValueError('Search range must be between 100 and 5000 ms')
    max_offset_ms=int(max_offset_ms)
    clock,audio=measure(audio_bytes)
    source=read_midi(midi_bytes)
    duration=1000*clock['frames']/clock['sampleRate']
    first=min(n['sourceMs']for n in source['notes'])
    last=max(n['sourceMs']+(n['gateMs']or 0)for n in source['notes'])
    report=dict(version=1,status='insufficient-evidence',automaticAlignment=False,automaticWarp=False,
        automaticMidiReplacement=False,sourceAuthoritative=True,
        sourceSha256=hashlib.sha256(audio_bytes).hexdigest(),
        sourceMidiSha256=source['sha256'],sourceClock=clock,maxOffsetMs=max_offset_ms,
        offsetConvention='Add candidate offset milliseconds to the supplied integrated MIDI tempo-map times to estimate original WAV time.',
        timingResolutionMs=BIN_MS,matchToleranceMs=TOLERANCE_MS,
        midiClock={k:source[k] for k in ('ppq','tempoEventCount','implicitDefaultTempo','noteOnCount','simultaneousRawTickGroups')},
        sourceMidiSpanMs=[first,round(last,3)],wavDurationMs=round(duration,3),candidateOffsetMs=None,
        reasons=[],limitations=[
          'Raw neutral codes 35/36 and 38/40 are low/stick-body alignment hypotheses, not native kit identities.',
          'MIDI raw velocity only prioritizes cues; it is not compared to audible velocity or used as a calibration label.',
          'Native-rate band onset detector can overcount bleed/tails and undercount flams, ghost notes or simultaneous hits.',
          'Training score, held-out coverage and supported offset are diagnostic evidence, not calibrated probability or transcription accuracy.',
          'Repeated grooves may fit competing offsets. Clock drift may require owner-reviewed local markers; no automatic warp or source replacement.',
          'No hat openness/pedal, snare hand, tom/cymbal articulation, native map or velocity inferred.'])
    if last-first>duration+2*TOLERANCE_MS or first>duration+max_offset_ms or last>duration+max_offset_ms+TOLERANCE_MS:
        report['status']='blocked-clock-span'
        report['reasons'].append('Supplied MIDI note span cannot fit the original WAV in the search range; inspect source/version/clock.')
        return report
    observations=candidates(audio,clock['sampleRate'])
    cues=cue_sets(source,observations)
    blocks=splits(cues)
    if blocks is None:
        report['reasons'].append('Not enough temporal spread to create independent training and held-out blocks.')
        return report
    report['cueInventory']={k:{'rawCodeHypothesis':v['rawCodeHypothesis'],
        'originalSymbolicEvents':v['originalSymbolicEvents'],'originalBandObservations':v['originalBandObservations'],
        'strongAudioCues':len(v['audio']),'strongSourceCues':len(v['source']),
        'trainCues':len(v['train']),'heldOutCues':len(v['held-out']),
        'midiRawVelocitySelectionFloor':v['midiRawVelocitySelectionFloor'],
        'audioBandLevelSelectionFloorDb':v['audioBandLevelSelectionFloorDb']} for k,v in cues.items()}
    report['blocks']=blocks
    if any(len(v['train'])<MIN_CUES_PER_SPLIT or len(v['held-out'])<MIN_CUES_PER_SPLIT or len(v['audio'])<MIN_CUES_PER_SPLIT for v in cues.values()):
        report['reasons'].append('Insufficient independent low and stick/body cues in both train and held-out blocks. Manually annotate strong anchors.')
        return report
    seeds=seed_offsets(cues,max_offset_ms)
    if not seeds:
        report['reasons'].append('No strong training offset within bounded search.')
        return report
    ranked=[]
    for seed in seeds:
        r=refine(cues,seed,max_offset_ms)
        if all(abs(r['offsetMs']-q['offsetMs'])>=SEPARATION_MS/2 for q in ranked):
            ranked.append(r)
    ranked.sort(key=lambda q:(-q['score'],abs(q['offsetMs']),q['offsetMs']))
    best=ranked[0]
    # The held-out cues never choose/refine the candidate. They test it and
    # independently challenge it against training-ranked alternate peaks.
    held=evaluate(cues,best['offsetMs'],'held-out')
    report['candidateOffsetMs']=best['offsetMs']
    report['training']=best;report['heldOut']=held
    report['blockEvidence']=block_evidence(best,blocks)+block_evidence(held,blocks)
    alternatives=[]
    for r in ranked[1:]:
        h=evaluate(cues,r['offsetMs'],'held-out')
        alternatives.append(dict(offsetMs=r['offsetMs'],training=compact(r),heldOut=compact(h)))
    report['alternativeTrainingPeaks']=alternatives
    train_margin=best['score']-ranked[1]['score'] if len(ranked)>1 else None
    held_margin=held['score']-max((r['heldOut']['score']for r in alternatives),default=0) if alternatives else None
    report['scoreMargin']=dict(train=round(train_margin,5) if train_margin is not None else None,
                              heldOut=round(held_margin,5) if held_margin is not None else None)
    reasons=report['reasons']
    if source['implicitDefaultTempo']:
        reasons.append('Source MIDI has no explicit tempo; default MIDI 120 BPM is only a clock hypothesis until checked.')
    if abs(best['offsetMs'])>=max_offset_ms-TOLERANCE_MS:
        reasons.append('Candidate sits at the bounded search edge; alternatives outside the chosen range were not evaluated.')
    if any(v['ambiguousPairs']>v['matchedCount']*.25 for v in held['bands'].values()):
        reasons.append('Too many held-out pairs have alternative neighbors; resolve repeated/overlapping onset ambiguity.')
    if any(v['coverage']<MIN_TRAIN_COVERAGE for v in best['bands'].values()):
        reasons.append('Training cue coverage is weak in at least one independent band.')
    if any(v['coverage']<MIN_HELD_COVERAGE for v in held['bands'].values()):
        reasons.append('Held-out cue coverage is weak in at least one independent band.')
    if train_margin is not None and train_margin<MIN_SCORE_MARGIN:
        reasons.append('Competing training offset peaks are too similar; repeated groove ambiguity.')
    if held_margin is not None and held_margin<MIN_SCORE_MARGIN:
        reasons.append('Held-out evidence does not clearly distinguish a competing offset.')
    if best['score']-held['score']>.18:
        reasons.append('Training fit does not transfer to held-out blocks.')
    if any(v['medianAbsResidualMs'] is None or v['medianAbsResidualMs']>12 for v in held['bands'].values()):
        reasons.append('Held-out matched timing residual is too large or absent.')
    relevant=[b for b in report['blockEvidence'] if b['cues']>=4]
    if len(relevant)<4 or any(b['coverage']<.45 for b in relevant):
        reasons.append('Weak chronological block support; examine first/middle/last cues.')
    residuals=[b['medianSignedResidualMs'] for b in relevant if b['medianSignedResidualMs'] is not None and b['matches']>=3]
    if len(residuals)>=3 and max(residuals)-min(residuals)>20:
        reasons.append('Blockwise signed residuals differ; possible clock drift, edits, or wrong cue identity.')
    for band,v in cues.items():
        # Density-based chance bound only; this deliberately errs on rejecting
        # over-dense evidence rather than claiming confidence from chance.
        chance=min(1.,len(v['audio'])*2*TOLERANCE_MS/duration)
        report['cueInventory'][band]['chanceCoverageUpperEstimate']=round(chance,4)
        if held['bands'][band]['coverage']<chance+.22:
            reasons.append(f'{band} coverage is not clearly greater than the density-based chance estimate.')
    if last-first<duration*.60:
        reasons.append('MIDI cue span covers much less than the WAV; inspect missing sections or different source.')
    # Even a strong offset remains a candidate for owner listening, not proof.
    report['status']='candidate-review-required' if not reasons else 'ambiguous-review-required'
    # Make the next manual verification actionable without changing a source.
    # Include the weakest chronological block plus first/middle/last coverage.
    ordered=sorted(report['blockEvidence'],key=lambda x:x['block'])
    selected=sorted(set([0,len(ordered)//2,len(ordered)-1]+[
        i for i,v in enumerate(ordered) if v['cues']>=4 and v['coverage']<.45]))
    review=[]
    for i in selected:
        v=ordered[i];index=v['block'];split=best if v['kind']=='train' else held
        cues_for_review=[]
        for band,raw in split['bands'].items():
            matched=[p for p in raw['pairs'] if p['block']==index]
            missing=[p for p in raw['unmatchedSource'] if p['block']==index]
            for m in missing[:2]:
                cues_for_review.append(dict(band=band,sourceMidiMs=m['ms'],
                    predictedWavMs=round(m['ms']+best['offsetMs'],3),state='unmatched-strong-cue'))
            if matched:
                p=matched[len(matched)//2]
                cues_for_review.append(dict(band=band,sourceMidiMs=p['sourceMs'],
                    predictedWavMs=round(p['sourceMs']+best['offsetMs'],3),observedBandMs=p['audioMs'],
                    state='matched-band-cue-not-physical-hit'))
        review.append(dict(block=index,kind=v['kind'],coverage=v['coverage'],
            sourceMidiWindowMs=[v['startMs'],v['endMs']],
            predictedWavWindowMs=[round(v['startMs']+best['offsetMs'],3),round(v['endMs']+best['offsetMs'],3)],
            cues=cues_for_review,action='Listen to the original isolated WAV and independently mark named low/backbeat onsets and genuine simultaneous strokes; compare MIDI event identity. Resolve quiet/bleed/tail cues, and explicitly approve any offset or local warp.'))
    report['manualReviewPlan']=review
    return report


if __name__=='__main__':
    job=json.load(sys.stdin)
    def checked(name):
        item=job['files'][name]
        data=Path(item['path']).read_bytes()
        if hashlib.sha256(data).hexdigest()!=item['sha256']:
            raise ValueError('Original drum source changed before alignment estimate')
        return data
    report=estimate(checked('source'),checked('midi'),job['maxOffsetMs'])
    report['sourceTake']=job['sourceTake']
    report['sourceKind']=job['sourceKind']
    Path('drum-alignment-report.json').write_text(json.dumps(report,allow_nan=False))

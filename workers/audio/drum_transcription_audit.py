"""Conservative source-time drum proposal audit.

This worker does not export a MIDI take or map a drum kit. Its independent
native-rate band cues and optional *supplied* MIDI event comparison expose
ambiguity in the current three-class draft. Source MIDI is corroborating
symbolic evidence, not ground truth from the audio or a verified native map.
"""
from bisect import bisect_left,bisect_right
from collections import Counter,defaultdict,deque
from fractions import Fraction
import hashlib
import io
import math
import mido
import numpy as np
from drum_source_gate import candidates, measure, MATCH_MS

CLUSTER_MS=10
MIDI_MATCH_MS=25
BAND_CUES={'low':'low transient; kick/tom or bleed',
           'low-mid':'low-mid body; tom/snare/kick harmonics or bleed',
           'stick/body':'stick/body transient; snare/tom/cymbal or bleed',
           'high':'high-frequency transient; hat/cymbal/snare or bleed'}


def audio_audit(data, rows, source_bpm):
    clock,x=measure(data)
    detected=candidates(x,clock['sampleRate'],detailed=True)
    evidence=[]
    for band,events in detected.items():
        median=float(np.median([e['levelDb'] for e in events])) if events else None
        for e in events:
            relative=round(e['levelDb']-median,3)
            tail=e['lateRelativeDb']
            # No native drum key: these are time-local acoustic cues.
            high_tail=('unresolved-overlap-or-tail' if tail is None else
                       'sustained-high-energy' if tail>-10 else
                       'short-high-energy' if tail<-22 else 'intermediate-high-energy') if band=='high' else None
            evidence.append(dict(**e,band=band,cue=BAND_CUES[band],classification='uncertain',
                                 relativeBandLevelDb=relative,quietCue=relative < -12,
                                 rapidReattackCue=e['previousBandGapMs'] is not None and
                                                   e['previousBandGapMs']<=80,
                                 highTailCue=high_tail))
    evidence.sort(key=lambda e:(e['ms'],e['band']))
    clusters=[]
    for e in evidence:
        if not clusters or e['ms']-clusters[-1]['startMs']>CLUSTER_MS:
            clusters.append(dict(startMs=e['ms'],endMs=e['ms'],observations=[],draftNotes=[]))
        c=clusters[-1]
        c['observations'].append(e);c['endMs']=e['ms']
    starts=[c['startMs'] for c in clusters]
    missing_draft=[]
    for i,(a,b,p,v) in enumerate(rows):
        ms=a*1000/(16*source_bpm)
        lo=bisect_left(starts,ms-MATCH_MS-CLUSTER_MS)
        hi=bisect_right(starts,ms+MATCH_MS)
        def distance(c):
            return max(c['startMs']-ms,ms-c['endMs'],0)
        choices=[j for j in range(lo,hi) if distance(clusters[j])<=MATCH_MS]
        item=dict(index=i,tick=a,sourceMs=round(ms,3),rawCode=p,rawVelocity=v)
        if not choices:
            missing_draft.append(item);continue
        j=min(choices,key=lambda j:(distance(clusters[j]),abs(clusters[j]['startMs']-ms),j))
        item['candidateOffsetMs']=round(ms-clusters[j]['startMs'],3)
        item['alternateClusterCount']=len(choices)-1
        clusters[j]['draftNotes'].append(item)
    for c in clusters:
        bands={e['band'] for e in c['observations']}
        c['classification']='uncertain'
        c['physicalHitCount']=None
        c['simultaneousEvidence']=len(bands)>1
        c['simultaneousDraft']=len({n['rawCode'] for n in c['draftNotes']})>1
        c['review']=['A single broadband hit can create several band cues; concurrent physical hits require listening/calibration.'] if len(bands)>1 else []
        if not c['draftNotes']:
            c['review'].append('Independent onset evidence has no nearby draft note; investigate possible missed hit/bleed/tail.')
        if any(e['quietCue'] for e in c['observations']):
            c['review'].append('Quiet relative energy; possible ghost or bleed, not verified ghost velocity.')
        if any(e['rapidReattackCue'] for e in c['observations']):
            c['review'].append('Rapid same-band reattack; preserve separate observations, inspect possible roll/flam/tail.')
        if 'high' in bands:
            c['review'].append('High tail is an energy cue only; inspect open/closed/pedal hat or cymbal and overlap.')
    counts=dict(independentBandObservations=len(evidence),sourceTimeClusters=len(clusters),
        multibandClusters=sum(c['simultaneousEvidence'] for c in clusters),
        multiCodeDraftClusters=sum(c['simultaneousDraft'] for c in clusters),
        sourceClustersWithoutDraft=sum(not c['draftNotes'] for c in clusters),
        draftNotesWithoutNearbyBandCue=len(missing_draft),draftNotes=len(rows),
        quietBandCues=sum(e['quietCue'] for e in evidence),
        rapidBandReattackCues=sum(e['rapidReattackCue'] for e in evidence),
        highTailCues={tag:sum(e['highTailCue']==tag for e in evidence) for tag in
            ('short-high-energy','sustained-high-energy','intermediate-high-energy','unresolved-overlap-or-tail')})
    return dict(status='uncertain-evidence-only',automaticExportChange=False,
        sourceSha256=hashlib.sha256(data).hexdigest(),
        sourceClock=clock,sourceBpm=source_bpm,clusterWindowMs=CLUSTER_MS,
        draftMatchToleranceMs=MATCH_MS,counts=counts,clusters=clusters,draftWithoutBandCue=missing_draft,
        limitations=['Clusters and band observations are not physical hit counts.',
          'Existing three-class raw draft MIDI is unchanged. No native kit mapping or articulation/pedal inference.',
          'No timing, velocity, tom/cymbal, ghost or hat closure is established without independent reference and native/audible calibration.'])


def read_midi(data, *, offset_ms=0, source_bpm=None):
    """Preserve note-on identity and raw controls, integrate all tempo changes."""
    midi=mido.MidiFile(file=io.BytesIO(data))
    ppq=midi.ticks_per_beat
    if midi.type==2 or ppq<=0:
        raise ValueError('Use synchronous PPQ MIDI')
    tempos={}
    note_events=[]; controllers=[];unpaired=[];overlap=0
    for track_index,track in enumerate(midi.tracks):
        tick=0
        active=defaultdict(deque)
        for msg in track:
            tick+=msg.time
            if msg.type=='set_tempo':
                if tick in tempos and tempos[tick]!=msg.tempo:
                    raise ValueError('Conflicting MIDI tempo events')
                tempos[tick]=msg.tempo
            elif msg.type=='note_on' and msg.velocity:
                key=(msg.channel,msg.note)
                if active[key]: overlap+=1
                e=dict(track=track_index,channel=msg.channel,tick=tick,rawCode=msg.note,rawVelocity=msg.velocity,endTick=None)
                active[key].append(e);note_events.append(e)
            elif msg.type in ('note_off','note_on'):
                key=(msg.channel,msg.note)
                if active[key]:
                    active[key].popleft()['endTick']=tick
                else:
                    unpaired.append(dict(track=track_index,channel=msg.channel,tick=tick,rawCode=msg.note))
            elif msg.type=='control_change':
                controllers.append(dict(track=track_index,channel=msg.channel,tick=tick,cc=msg.control,value=msg.value))
    if not note_events:
        raise ValueError('Drum MIDI has no note-on events')
    tempo_event_count=len(tempos)
    tempos.setdefault(0,500000)
    if source_bpm is not None and (not math.isfinite(source_bpm) or not 20<=source_bpm<=400):
        raise ValueError('Invalid draft source BPM')
    tempo_ticks=sorted(tempos)
    cumulative=[Fraction(0)]
    for a,b in zip(tempo_ticks,tempo_ticks[1:]):
        cumulative.append(cumulative[-1]+Fraction((b-a)*tempos[a], ppq*1000))
    def ms(tick):
        if source_bpm is not None:
            return float(tick*60000/(ppq*source_bpm)+offset_ms)
        i=bisect_right(tempo_ticks,tick)-1
        return float(cumulative[i]+Fraction((tick-tempo_ticks[i])*tempos[tempo_ticks[i]],ppq*1000))+offset_ms
    note_events.sort(key=lambda e:(e['tick'],e['track'],e['rawCode']))
    for i,e in enumerate(note_events):
        e['index']=i;e['sourceMs']=round(ms(e['tick']),3)
        e['gateMs']=round(ms(e['endTick'])-ms(e['tick']),3) if e['endTick'] is not None else None
    for e in controllers:
        e['sourceMs']=round(ms(e['tick']),3)
    counts=Counter(e['rawCode'] for e in note_events)
    channels=Counter(e['channel'] for e in note_events)
    simultaneous=Counter(e['tick'] for e in note_events)
    return dict(sha256=hashlib.sha256(data).hexdigest(),ppq=ppq,tracks=len(midi.tracks),
        tempoEventCount=tempo_event_count,implicitDefaultTempo=(tempo_event_count==0),
        timeBasis='draft-source-bpm' if source_bpm is not None else 'integrated-midi-tempo-map',
        sourceBpmOverride=source_bpm,offsetMs=offset_ms,noteOnCount=len(note_events),
        rawCodeCounts=dict(counts),channelCounts=dict(channels),notes=note_events,
        simultaneousRawTickGroups=sum(n>1 for n in simultaneous.values()),
        zeroGateCount=sum(e['gateMs']==0 for e in note_events),openGateCount=sum(e['endTick']is None for e in note_events),
        overlappingRawCodeNoteOns=overlap,unpairedNoteOffs=unpaired,controllers=controllers)


def compare_midi(source, draft, source_offset_ms, draft_source_bpm, alignment):
    """Raw neutral note-code agreement only; never equate a Suno export with audio truth."""
    if not isinstance(alignment,str) or not alignment.strip() or not math.isfinite(source_offset_ms):
        raise ValueError('Document source-MIDI alignment relative to the original WAV')
    a=read_midi(source,offset_ms=source_offset_ms)
    b=read_midi(draft,source_bpm=draft_source_bpm)
    # Match the raw code only, one-to-one. Different codes near the same beat
    # are separate unresolved mismatches, not automatic substitutions.
    b_codes=defaultdict(list)
    for e in b['notes']: b_codes[e['rawCode']].append(e)
    candidate_times={k:[e['sourceMs'] for e in v] for k,v in b_codes.items()}
    edges=[]
    for e in a['notes']:
        group=b_codes[e['rawCode']]; times=candidate_times.get(e['rawCode'],[])
        lo=bisect_left(times,e['sourceMs']-MIDI_MATCH_MS)
        hi=bisect_right(times,e['sourceMs']+MIDI_MATCH_MS)
        edges.extend((abs(group[j]['sourceMs']-e['sourceMs']),e['index'],group[j]['index']) for j in range(lo,hi))
    degree_a=Counter(i for _,i,_ in edges);degree_b=Counter(j for _,_,j in edges)
    used_a,used_b,pairs=set(),set(),[]
    for _,i,j in sorted(edges):
        if i in used_a or j in used_b:continue
        used_a.add(i);used_b.add(j)
        x,y=a['notes'][i],b['notes'][j]
        pairs.append(dict(sourceIndex=i,draftIndex=j,rawCode=x['rawCode'],
            sourceMs=x['sourceMs'],draftMs=y['sourceMs'],offsetMs=round(y['sourceMs']-x['sourceMs'],3),
            rawVelocityDelta=y['rawVelocity']-x['rawVelocity'],
            rawGateDeltaMs=round(y['gateMs']-x['gateMs'],3) if x['gateMs'] is not None and y['gateMs'] is not None else None,
            ambiguous=degree_a[i]>1 or degree_b[j]>1))
    pairs.sort(key=lambda p:p['sourceIndex'])
    missing=[e for e in a['notes'] if e['index'] not in used_a]
    extra=[e for e in b['notes'] if e['index'] not in used_b]
    offsets=[abs(p['offsetMs']) for p in pairs]
    return dict(status='raw-midi-evidence-only',nativeMapping='unverified; raw codes only',automaticExportChange=False,
        alignment=alignment,matchToleranceMs=MIDI_MATCH_MS,
        source=a,draft=b,pairs=pairs,sourceWithoutSameCodeDraft=missing,draftWithoutSameCodeSource=extra,
        counts=dict(matched=len(pairs),sourceUnmatched=len(missing),draftUnmatched=len(extra),
            ambiguous=sum(p['ambiguous'] for p in pairs),missingRawCodes=dict(Counter(e['rawCode']for e in missing)),
            extraRawCodes=dict(Counter(e['rawCode']for e in extra)),
            sourceCodesAbsentFromDraft=sorted(set(a['rawCodeCounts'])-set(b['rawCodeCounts'])),
            exactRawVelocityMatches=sum(p['rawVelocityDelta']==0 for p in pairs),
            exactRawGateMatches=sum(p['rawGateDeltaMs']==0 for p in pairs),
            subMsOnsetMatches=sum(abs(p['offsetMs'])<.5 for p in pairs),
            medianAbsOffsetMs=round(float(np.median(offsets)),3) if offsets else None,
            p95AbsOffsetMs=round(float(np.percentile(offsets,95)),3) if offsets else None),
        warning='Supplied neutral MIDI exports are symbolic evidence, not authoritative audio hit labels. Raw velocity is not loudness. No kit pitch, pedal, dynamics or waveform fidelity claim.')

"""Build a private Live 12 draft from the empty Hybrid template and a source-time analysis."""
from copy import deepcopy
import gzip
import hashlib
import json
from pathlib import Path
import sys
import xml.etree.ElementTree as ET
from reference import analyse, signal, NAMES
from rebuild import midi

ROOT = Path(__file__).resolve().parents[2]
DEFAULTS = ET.parse(ROOT/'studio/live-clip-defaults.xml').getroot()
CHAIN = 'DeviceChain/MainSequencer/'


def put(node, path, value):
    node.find(path).set('Value',str(value))


def fresh(root):
    counter = root.find('NextPointeeId')
    key = counter.get('Value')
    counter.set('Value',str(int(key)+1))
    return key


def rekey(root, lane):
    lane.set('Id',fresh(root))
    ids = {}
    for node in lane.iter():
        if (node.tag in ('AutomationTarget','Pointee') or node.tag.endswith('ModulationTarget')
                or node.tag.startswith('ControllerTargets.')):
            ids[node.get('Id')] = fresh(root)
            node.set('Id',ids[node.get('Id')])
    for node in lane.iter('PointeeId'):
        node.set('Value',ids[node.get('Value')])


def guide(root, source, name):
    """Plain MIDI with no instrument or external destination, safe for sounding pitches."""
    lane = deepcopy(source)
    lane.find('DeviceChain/DeviceChain/Devices').clear()
    lane.find('AutomationEnvelopes/Envelopes').clear()
    lane.find(CHAIN+'ClipTimeable/ArrangerAutomation/Events').clear()
    rekey(root,lane)
    for field in ('UserName','EffectiveName'):
        put(lane,'Name/'+field,name)
    put(lane,'Name/Annotation','Review sounding pitches and instrument mapping before playback.')
    put(lane,'TrackGroupId',-1)
    put(lane,'DeviceChain/AudioOutputRouting/Target','AudioOut/Main')
    put(lane,'DeviceChain/AudioOutputRouting/UpperDisplayString','Main')
    put(lane,'DeviceChain/Mixer/Speaker/Manual','false')
    if lane.find('DeviceChain/MidiOutputRouting/Target').get('Value')!='MidiOut/None':
        raise ValueError('Unexpected external MIDI routing')
    root.find('Tracks').insert(2,lane)
    return lane


def clip(root, lane, name, start, duration, bpm, audio=False):
    obj = deepcopy(DEFAULTS.find('AudioClip' if audio else 'MidiClip'))
    obj.attrib.update(Id=fresh(root),Time=str(start))
    put(obj,'Name',name)
    put(obj,'CurrentStart',start)
    put(obj,'CurrentEnd',start+duration*bpm/60)
    put(obj,'Loop/LoopOn','false')
    for key in ['LoopEnd','OutMarker','HiddenLoopEnd']:
        put(obj,'Loop/'+key,duration if audio else duration*bpm/60)
    path = 'Sample' if audio else 'ClipTimeable'
    lane.find(CHAIN+path+'/ArrangerAutomation/Events').append(obj)
    return obj


def add_notes(obj, rows):
    tracks = obj.find('Notes/KeyTracks')
    number = 1
    for key in sorted({row[2] for row in rows}):
        track = ET.SubElement(tracks,'KeyTrack',Id=str(len(tracks)))
        notes = ET.SubElement(track,'Notes')
        for a,b,p,v in rows:
            if p==key:
                ET.SubElement(notes,'MidiNoteEvent',Time=str(a/960),Duration=str((b-a)/960),
                              Velocity=str(v),OffVelocity='64',NoteId=str(number))
                number += 1
        ET.SubElement(track,'MidiKey',Value=str(key))
    put(obj,'Notes/NoteIdGenerator/NextId',number)


def build(template, job, report, notes, sources):
    doc = ET.fromstring(gzip.decompress(template))
    root = doc.find('LiveSet')
    if any(root.find('.//'+tag) is not None for tag in ['MidiClip','AudioClip','Locator']):
        raise ValueError('Use an empty Hybrid starter')
    tracks = {t.find('Name/EffectiveName').get('Value'):t for t in root.find('Tracks')}
    bpm, start = report['bpm'], report['startBeat']
    source = report['sourceBpm']
    main = root.find('MainTrack')
    tempo = main.find('DeviceChain/Mixer/Tempo')
    put(tempo,'Manual',bpm)
    target = tempo.find('AutomationTarget').get('Id')
    env, = [e for e in main.findall('AutomationEnvelopes/Envelopes/AutomationEnvelope')
            if e.find('EnvelopeTarget/PointeeId').get('Value')==target]
    event, = env.find('Automation/Events')
    event.set('Value',str(bpm))
    put(root,'Transport/LoopOn','false')
    put(root,'Transport/CurrentTime',0)
    put(root,'Transport/LoopLength',start+report['endTick']/960)
    audio = tracks['Suno · Reference']
    put(audio,'DeviceChain/Mixer/Speaker/Manual','false')
    put(tracks['Batería · 70s Tight'],'DeviceChain/Mixer/Speaker/Manual','false')
    for role,info in sources.items():
        lane = audio
        if role!='reference':
            # Copy the empty audio lane before attaching the source.
            lane = deepcopy(audio)
            lane.find(CHAIN+'Sample/ArrangerAutomation/Events').clear()
            rekey(root,lane)
            for key in ('UserName','EffectiveName'):
                put(lane,'Name/'+key,'Source · '+role)
            root.find('Tracks').insert(2,lane)
        seconds = info['frames']/info['sampleRate']
        obj = clip(root,lane,'Original · '+role,start,seconds,bpm,True)
        ref = obj.find('SampleRef')
        file = role+'.wav'
        put(ref,'LastModDate',int(Path(file).stat().st_mtime))
        put(ref,'FileRef/Path',Path(job['destination'])/file)
        put(ref,'FileRef/OriginalFileSize',info['size'])
        put(ref,'DefaultSampleRate',info['sampleRate'])
        put(ref,'DefaultDuration',info['frames'])
        for j,t in enumerate((0,seconds)):
            ET.SubElement(obj.find('WarpMarkers'),'WarpMarker',Id=str(j),SecTime=str(t),BeatTime=str(t*source/60))
        if source!=bpm:
            # A second clip references the same samples. Its linear warp keeps every beat
            # fraction intact, including the pickup, while the archive remains unwarped.
            matched = deepcopy(lane)
            rekey(root,matched)
            for key in ('UserName','EffectiveName'):
                put(matched,'Name/'+key,'Matched · '+role)
            copy = matched.find(CHAIN+'Sample/ArrangerAutomation/Events/AudioClip')
            copy.set('Id',fresh(root))
            put(copy,'Name',f'{role} · {bpm} BPM')
            put(copy,'IsWarped','true')
            put(copy,'WarpMode',4)
            beats = seconds*source/60
            put(copy,'CurrentEnd',start+beats)
            for field in ('LoopEnd','OutMarker','HiddenLoopEnd'):
                put(copy,'Loop/'+field,beats)
            root.find('Tracks').insert(2,matched)
    length = report['endTick']/(16*bpm)
    for role,rows in notes.items():
        if not rows:
            continue
        if role=='drums':
            lanes = [(tracks[name],[r for r in rows if r[2] in keys]) for name,keys in job['kit'].items()]
            if sum(len(r) for _,r in lanes)!=len(rows):
                raise ValueError('Review drum map')
        else:
            lanes = [(guide(root,tracks['Kick'],'Draft · '+role),rows)]
        for lane,part in lanes:
            if part:
                add_notes(clip(root,lane,'Estimate · '+role,start,length,bpm),part)
    for i,bar in enumerate(report['sectionStarts']):
        loc = deepcopy(DEFAULTS.find('Locator'))
        loc.set('Id',str(i+1))
        put(loc,'Time',report['barOneBeat']+4*(bar-1))
        put(loc,'Name','Review %02d · bar %d'%(i+1,bar))
        root.find('Locators/Locators').append(loc)
    blob = gzip.compress(ET.tostring(doc,encoding='utf-8',xml_declaration=True),compresslevel=2,mtime=0)
    saved = ET.fromstring(gzip.decompress(blob))
    originals = [c for c in saved.iter('AudioClip') if c.find('Name').get('Value').startswith('Original · ')]
    if (len(saved.findall('.//MidiNoteEvent'))!=sum(map(len,notes.values()))
            or len(originals)!=len(sources)
            or any(c.find('IsWarped').get('Value')!='false' for c in originals)):
        raise ValueError('Arrangement verification failed')
    return blob


def run(job):
    sources, audio = {}, {}
    for role,digest in job['inputs'].items():
        data = Path(role+'.wav').read_bytes()
        if hashlib.sha256(data).hexdigest()!=digest:
            raise ValueError('Source changed')
        audio[role],(rate,frames) = signal(data)
        if sources and (rate,frames)!=(sources['reference']['sampleRate'],sources['reference']['frames']):
            raise ValueError('Use full-length stems with the reference sample rate and frame count')
        sources[role] = dict(sampleRate=rate,frames=frames,sha256=digest,size=len(data))
    report, notes = analyse(audio.pop('reference'),audio,job['clock'])
    bpm = report['bpm']
    if 'drums' in sources:
        from drum_review import review
        drum_data = Path('drums.wav').read_bytes()
        if hashlib.sha256(drum_data).hexdigest() != sources['drums']['sha256']:
            raise ValueError('Drum stem changed')
        plan = review(notes['drums'], drum_data, report['sourceBpm'], bpm)
        Path('drum-review.json').write_text(json.dumps(plan, allow_nan=False))
        report['drumReviewCount'] = sum(h['review'] for h in plan['hits'])
    if 'bass' in sources:
        from bass_review import review as review_bass
        bass_data = Path('bass.wav').read_bytes()
        if hashlib.sha256(bass_data).hexdigest() != sources['bass']['sha256']:
            raise ValueError('Bass stem changed')
        plan = review_bass(notes['bass'], bass_data, report['sourceBpm'], bpm)
        plan['repeatCandidates'] = report['bassRepeatCandidates']
        Path('bass-review.json').write_text(json.dumps(plan, allow_nan=False))
        report['bassReviewUncertain'] = plan['uncertain']
    harmony = []
    for bar in report['bars']:
        name = bar['chord']
        if name:
            root = NAMES.index(name.rstrip('m'))
            a = max(0,round((report['offsetSeconds']*report['sourceBpm']/60+4*(bar['bar']-1))*960))
            b = min(report['endTick'],round((report['offsetSeconds']*report['sourceBpm']/60+4*bar['bar'])*960))
            if b>a:
                harmony.extend([[a,b,48+root+n,70] for n in (0,3 if name.endswith('m') else 4,7)])
    notes['harmony'] = harmony
    for role,rows in notes.items():
        if rows:
            Path('draft-'+role+'.mid').write_bytes(midi(rows,bpm,report['endTick'],role=='drums'))
    if 'drums' in sources:
        from drum_transcription_audit import audio_audit, compare_midi, read_midi
        # The existing three-class draft remains exactly as exported. This
        # independent ledger preserves unresolved source-time observations.
        audit=audio_audit(drum_data,notes['drums'],report['sourceBpm'])
        evidence=dict(status=audit['status'],counts=audit['counts'],automaticExportChange=False)
        if 'drumSourceMidi' in job:
            m=job['drumSourceMidi']
            source_midi=Path('drum-source.mid').read_bytes()
            if hashlib.sha256(source_midi).hexdigest()!=m['sha256']:
                raise ValueError('Drum source MIDI changed')
            evidence['sourceMidiSha256']=m['sha256']
            if notes['drums']:
                symbolic=compare_midi(source_midi,Path('draft-drums.mid').read_bytes(),m['offsetMs'],report['sourceBpm'],m['alignment'])
            else:
                symbolic=dict(status='draft-has-no-drum-notes',automaticExportChange=False,
                              alignment=m['alignment'],source=read_midi(source_midi,offset_ms=m['offsetMs']),
                              warning='No symbolic comparison; draft contains no drum note-ons.')
            audit['symbolic']=symbolic
            evidence['symbolicStatus']=symbolic['status']
            if 'counts' in symbolic:evidence['symbolicCounts']=symbolic['counts']
        Path('drum-transcription-audit.json').write_text(json.dumps(audit,allow_nan=False))
        report['drumTranscriptionEvidence']=evidence
    report.update(status='proposal',sources=sources,counts={k:len(v) for k,v in notes.items()},
                  clockInputs=job['clock'],meter='4/4',ppq=960)
    raw = Path(job['template']).read_bytes()
    if hashlib.sha256(raw).hexdigest()!=job['templateHash']:
        raise ValueError('Template changed. Review the empty Hybrid starter.')
    Path('Hybrid.als').write_bytes(build(raw,job,report,notes,sources))
    Path('events.json').write_text(json.dumps(notes))
    Path('analysis.json').write_text(json.dumps(report,allow_nan=False))


if __name__=='__main__':
    run(json.load(sys.stdin))

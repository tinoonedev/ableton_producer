"""Deterministic arrangement proposals. Coordinates are quarter-note ticks at 960 PPQ."""
from collections import defaultdict
import json
import re
from bridge_media import notes
from rebuild import midi

BAR = 3840
ROLES = ('drums', 'bass', 'guitar')
VOICES = dict(drums='Preserve the kick pulse and scale hat motion to the section.',
              bass='Answer the kick and leave the pickup open.',
              guitar='Stagger upper notes around bass attacks and vocal phrases.')


def validate(events, end, rests, role):
    last = defaultdict(int)
    for a,b,key,vel in sorted(events):
        if not all(type(n) is int for n in (a,b,key,vel)) or not (0 <= a < b <= end and
                0 <= key <= 127 and 1 <= vel <= 127):
            raise ValueError('Invalid performance event')
        lane = 0 if role == 'bass' else key
        if a < last[lane] or any(a < y and b > x for x,y in rests):
            raise ValueError('Overlapping notes or protected rest')
        last[lane] = b


def read_part(blob, end):
    events = notes(blob, end, end)
    if any('type' in e for e in events) or len({e['channel'] for e in events}) != 1:
        raise ValueError('Supply single channel note-only guides')
    return sorted([[e['startTick'], e['endTickExclusive'], e['note'], e['velocity']] for e in events])


def section(spec, locked, feel):
    name, roots = spec['id'], spec['roots']
    if not re.fullmatch('[a-z0-9_-]{1,48}',name) or not 1 <= len(roots) <= 16:
        raise ValueError('Use a unique section ID and one to sixteen bar roots')
    if any(type(r) is not int or not 28 <= r <= 52 for r in roots):
        raise ValueError('Supply sounding bass roots from MIDI 28 through 52')
    energy = spec['energy']
    end = len(roots)*BAR
    rests = spec.get('rests',[])
    vocal = spec.get('vocal',[])
    if type(energy) is not int or not 0 <= energy <= 100 or any(
            type(a) is not int or type(b) is not int or not 0 <= a < b <= end for a,b in rests+vocal):
        raise ValueError('Invalid section intensity or gap')
    enabled = spec.get('roles',list(ROLES))
    if not set(locked) <= set(enabled) <= set(ROLES):
        raise ValueError('Invalid role or conflict with locked part')
    parts = {role:list(locked.get(role,[])) for role in ROLES}
    def add(role, start, length, pitch, velocity):
        if role in locked or role not in enabled or start >= end:
            return
        stop = min(end,start+length)
        for a,b in rests+(vocal if role == 'guitar' else []):
            if a <= start < b:
                return
            if start < a < stop:
                stop = a
        if stop-start >= 30:
            parts[role].append([start,stop,pitch,min(127,velocity)])
    for i,root in enumerate(roots):
        base = i*BAR
        force = 52+energy//2
        for at in ([0,1440,1920,2650] if energy >= 68 else [0,1920]):
            add('drums',base+at,105,36,force+(10 if not at else -3))
        for at in [978,2898]:
            add('drums',base+at,130,38,force)
        for at in range(0,BAR,480 if energy >= 45 else 960):
            add('drums',base+at+(11 if at%960 else 0), 80,42,force-(27 if at%960 else 13))
        kicks = sorted(n[0] for n in parts['drums'] if base <= n[0] < base+BAR and n[2] in (35,36))
        if not kicks:
            kicks = [base]
        starts = kicks if feel == 'tight' else kicks[:1]
        if feel == 'answer':
            starts = [min(base+BAR-160,t+240) for t in kicks[::2]]
        for j,at in enumerate(starts):
            pitch = root+(7 if j and feel == 'answer' else 0)
            stop = starts[j+1] if j+1 < len(starts) else base+BAR
            add('bass',at,min(stop-at,3320 if feel == 'hold' else 870),pitch,force+4)
        bass = [n[0] for n in parts['bass'] if base <= n[0] < base+BAR]
        for offset in ([480,2400] if energy >= 55 else [1440]):
            at = base+offset
            if any(abs(t-at) < 180 for t in bass):
                at += 230
            for delay,key in [(0,root+19),(18,root+24)]:
                add('guitar',at+delay,625-delay,key,force-14)
    for role,events in parts.items():
        events.sort()
        validate(events,end,rests,role)
    return parts


def arrange(plan, read_locked):
    bpm = plan['bpm']
    if not 20 <= bpm <= 400 or plan.get('meter','4/4') != '4/4' or not 1 <= len(plan['sections']) <= 64:
        raise ValueError('Use a constant tempo, 4/4 and 1–64 sections')
    files, timeline, names = {}, [], set()
    full = {style:{r:[] for r in ROLES} for style in ('tight','hold','answer')}
    origin = 0
    for spec in plan['sections']:
        name = spec['id']
        if name in names:
            raise ValueError('Duplicate section')
        names.add(name)
        end = BAR*len(spec['roots'])
        locked = {r:read_part(read_locked(path),end) for r,path in spec.get('locked',{}).items()}
        versions = {}
        for style in full:
            parts = section(spec,locked,style)
            versions[style] = parts
            for role,events in parts.items():
                full[style][role].extend([[a+origin,b+origin,p,v] for a,b,p,v in events])
                if events:
                    files[f'{name}-{style}-{role}.mid'] = midi(events,bpm,end,role=='drums')
        if name == 'song':
            raise ValueError('Reserved section name')
        request = dict(parent=None,brief=spec['intent'],bpm=bpm,meter='4/4',bars=len(spec['roots']),
                       locked=list(locked),rests=spec.get('rests',[]),anchors=[],
                       exchange=[['producer','drums',0,spec['intent']],
                                 ['drums','bass',0,'Use the kick positions as anchors.'],
                                 ['bass','guitar',0,'Leave my attacks clear.'],
                                 ['guitar','producer',0,'Compare the upper response around the lead.']],
                       players={r:dict(gesture=VOICES[r],draft=versions['tight'][r],
                                       reply=versions['answer'][r]) for r in ROLES})
        files[name+'-rehearsal.json'] = json.dumps(request,indent=2).encode()
        timeline.append(dict(section=name, startBar=origin//BAR+1, bars=end//BAR,
                             energy=spec['energy'], intent=spec['intent'], locked=list(locked),
                             hits={r:len(versions['tight'][r]) for r in ROLES}))
        origin += end
    for style,parts in full.items():
        for role,events in parts.items():
            if events:
                validate(events,origin,[],role)
                files[f'song-{style}-{role}.mid'] = midi(events,bpm,origin,role=='drums')
    return files, dict(bpm=bpm, timeline=timeline, bars=origin//BAR, proposal=True)


def probes():
    files, rows = {}, []
    for role, keys in [('bass',[48,52,55,59,64]), ('drums',[36,38,42,46,45,47,50,49,51])]:
        events = []
        for key in keys:
            for vel in [42,82,115]:
                start = len(events)*960
                events.append((start,start+540,key,vel))
                rows.append(dict(role=role,key=key,velocity=vel,startTick=start))
        files[role+'-probe.mid'] = midi(events,90,((len(events)+3)//4)*BAR,role=='drums')
    return files,dict(events=rows,verified=False,bpm=90)

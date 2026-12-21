"""A reversible performance pass for the three Al otro lado scores."""
import csv
import hashlib
import json
from pathlib import Path
from ensemble import read_part, validate
from rebuild import midi

ROOT = Path(__file__).resolve().parents[2]/'study/AstroStudio-Session/Al-otro-lado'
TAKES = ('A-Pulso','B-Contratiempo','C-Umbral')
BAR = 3840
TUNING = (28,33,38,43)


def fingerings(pitches):
    # Minimise cumulative position shifts and string skips rather than choosing each note in isolation.
    costs, history = {None:0}, []
    for key in pitches:
        choices = [(i,key-base) for i,base in enumerate(TUNING) if 0<=key-base<=20]
        if not choices:
            raise ValueError('Outside the four-string bass range')
        parents, next_costs = {}, {}
        for pos in choices:
            string, fret = pos
            def movement(old):
                if old is None:
                    return 0
                shift = abs(fret-old[1]) if fret and old[1] else 0
                return shift + 1.5*abs(string-old[0])
            old = min(costs, key=lambda prev:costs[prev]+movement(prev))
            next_costs[pos] = costs[old]+movement(old)+.15*abs(fret-4)
            parents[pos] = old
        history.append(parents)
        costs = next_costs
    best = min(costs,key=costs.get)
    result = []
    for parent in reversed(history):
        result.append(best)
        best = parent[best]
    return result[::-1]


def build(name):
    if name not in TAKES:
        raise ValueError('Unknown arrangement')
    directory = ROOT/name
    total = 96*BAR
    hashes = {}
    def read(part):
        blob = (directory/(part+'.mid')).read_bytes()
        hashes[part] = hashlib.sha256(blob).hexdigest()
        return read_part(blob,total)
    kit, bass, guitar = map(read,['Kit-Tight','Bass-sounding','Guitar-guide'])
    with (directory/'Sections.csv').open(newline='') as f:
        sections = list(csv.DictReader(f))
    revised, played, log, strokes = [], [], [], []
    changes = ghosts = 0
    for section in sections:
        title = section['Part']
        strong = 'chorus' in title.lower() and title!='Cold chorus'
        for bar in range(int(section['First bar']),int(section['Last bar'])+1):
            base, limit = (bar-1)*BAR,bar*BAR
            beat = [e for e in kit if base<=e[0]<limit]
            line = [e for e in bass if base<=e[0]<limit]
            kicks = [a for a,b,k,v in beat if k==36]
            hands = [a for a,b,k,v in beat if k in (37,38,39)]
            for a,b,k,v in beat:
                if k in (42,76):
                    off = (a-base)%960 > 240
                    # Closed tip and shank on the default NI map. Leave open strokes alone.
                    dest = 68 if k==42 and not off and (strong or a==base+2) else k
                    strength = v + (5 if not off else -4) + (0,-2,1,-1)[bar%4]
                    if dest!=k:
                        changes += 1
                    k,v = dest,max(22,min(120,strength))
                if k==38 and v>65 and strong:
                    v = min(120,v+5)
                revised.append([a,b,k,v])
            # Add one soft left-hand pickup to an existing loud snare only where a real hand is free.
            if bar%4==0 and ('Verse' in title or strong):
                accents = [a for a,b,k,v in beat if k==38 and v>=70]
                for accent in accents:
                    pos = accent-237
                    if pos>=base and all(abs(pos-t)>128 for t in hands):
                        revised.append([pos,pos+70,38,32+bar%7])
                        ghosts+=1
                        break
            for i,(a,b,k,v) in enumerate(line):
                next_at = line[i+1][0] if i+1<len(line) else limit
                attack = min(kicks,key=lambda t:abs(a-t)) if kicks else None
                together = attack is not None and abs(a-attack)<=60
                # Keep the first beat anchored. Strengthen the kick link in choruses.
                start = a
                if together and a>base:
                    start = max(a,attack+(8 if strong else 32))
                guitar_reply = any(a-155<=t<a for t,_,_,_ in guitar)
                if guitar_reply and not together and a>base:
                    start += 19
                start = min(start,b-40)
                stop = min(b,next_at-(52 if strong else 85))
                if stop-start<75:
                    start,stop = a,b
                vel = max(1,min(120,v+(4 if together else -3)))
                played.append([start,stop,k,vel])
                log.append(dict(bar=bar,section=title,tick=start,deltaTicks=start-a,
                                releaseTrim=b-stop,linked=together,guitarReply=guitar_reply and not together,
                                pitch=k,velocity=vel))
    revised.sort()
    validate(revised,total,[],'drums')
    validate(played,total,[],'bass')
    for row,(string,fret) in zip(log,fingerings([x[2] for x in played])):
        row.update(string='EADG'[string],fret=fret)
    for t,_,key,v in revised:
        limb = 'foot' if key==36 else 'right' if key in (42,49,76,68) else 'left'
        if any(t-p['tick']<100 and p['limb']==limb for p in strokes[-6:]):
            raise ValueError(f'Check {limb} spacing at {t}')
        strokes.append(dict(tick=t,limb=limb,key=key,velocity=v))
    mapped = [[a,b,k+24,v] for a,b,k,v in played]
    files = {'Kit.mid':midi(revised,104,total,True), 'Bass.mid':midi(played,104,total),
             'Prime-candidate.mid':midi(mapped,104,total),
             'Fingering.json':json.dumps(log,indent=2).encode(),
             'Sticking.json':json.dumps(strokes,indent=2).encode()}
    for path,expected in [('Kit.mid',revised),('Bass.mid',played),('Prime-candidate.mid',mapped)]:
        if read_part(files[path],total)!=expected:
            raise ValueError('MIDI readback failed')
    return files,dict(arrangement=name,sourceHashes=hashes,hatChanges=changes,ghostNotes=ghosts,
                      linked=sum(r['linked'] for r in log),bassNotes=len(log),bars=96,bpm=104)

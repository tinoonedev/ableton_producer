"""Read-only bar comparisons. All times relative to the first downbeat of full renders."""
import hashlib
import math
from pathlib import Path
import secrets

import numpy as np
from scipy import signal
from listening import decode, analyse, compare
from mixdesk import encode
from interplay import relationships


def excerpt(path, first, last, bpm):
    p = Path(path).expanduser()
    if p.is_symlink() or not p.is_file() or p.stat().st_size > 256*1024**2:
        raise ValueError('Expected regular WAV up to 256 MiB')
    if not 20 <= bpm <= 400 or not 1 <= first <= last or last-first >= 32:
        raise ValueError('Use one to 32 inclusive bars of 4/4')
    data = p.read_bytes()
    rate,x = decode(data)
    def frame(bar):
        return math.floor(bar*240*rate/bpm+.5)
    start, end = frame(first-1),frame(last)
    if end > len(x):
        raise ValueError(f'Missing end of bar {last}. Export from 1.1.1.')
    return rate,x[start:end].copy(),hashlib.sha256(data).hexdigest()


def excerpts(paths, first,last,bpm):
    result = [excerpt(p,first,last,bpm) for p in paths]
    if len({r for r,x,h in result}) != 1:
        raise ValueError('Use the same sample rate')
    if len({h for r,x,h in result}) != len(paths):
        raise ValueError('Duplicate source')
    return result[0][0], [x for r,x,h in result], [h for r,x,h in result]


def match_pair(pair,rate):
    if pair[0].shape != pair[1].shape or np.array_equal(*pair):
        raise ValueError('Use distinct renders with matching channel layouts')
    rows = [analyse(encode(x,rate)) for x in pair]
    gains = compare(rows)['gainDb']
    trim = max(0, max(g+r['estimatedPeakDbtp'] for g,r in zip(gains,rows))+1.5)
    gains = [g-trim for g in gains]
    outputs = [encode(x*10**(g/20),rate) for x,g in zip(pair,gains)]
    checks = [analyse(wav) for wav in outputs]
    delta = abs(checks[0]['integratedLufs']-checks[1]['integratedLufs'])
    if delta>.25 or max(r['estimatedPeakDbtp'] for r in checks)>-1:
        raise ValueError('Could not obtain a safe match within 0.25 LU')
    return outputs,dict(deltaLu=delta, gainDb=gains, rendered=checks)


def audition(paths,bpm,spans):
    files, trials = {}, []
    order = [0,1] if secrets.randbelow(2)==0 else [1,0]
    for number,(a,b) in enumerate(spans,1):
        rate, tracks, hashes = excerpts(paths,a,b,bpm)
        outputs, stats = match_pair(tracks,rate)
        names = [f'loop-{number}-{i}.wav' for i in (1,2)]
        files.update({name:outputs[idx] for name,idx in zip(names,order)})
        trials.append(dict(start=a,stop=b,versions=names,**stats))
    return files,dict(mode='compare', bpm=bpm, order=order,trials=trials,sourceHashes=hashes)


def room(paths,bpm,first,last,oh_db,room_db):
    if not all(-48 <= g <= 0 for g in (oh_db,room_db)):
        raise ValueError('Overhead and room faders must be between -48 and 0 dB')
    rate, tracks, hashes = excerpts(paths,first,last,bpm)
    close, overheads, ambience = tracks
    direct = close + overheads*10**(oh_db/20)
    # Filter the room return only. Retain the natural delay of the recorded room mic.
    hp = signal.butter(2,75,fs=rate,btype='highpass',output='sos')
    wet = signal.sosfilt(hp,ambience,axis=0)*10**(room_db/20)
    width = max(direct.shape[1],wet.shape[1])
    direct = np.broadcast_to(direct,(len(direct),width))
    outputs, stats = match_pair([direct,direct+wet],rate)
    order = [0,1] if secrets.randbelow(2)==0 else [1,0]
    names = ['room-1.wav','room-2.wav']
    return {name:outputs[idx] for name,idx in zip(names,order)}, dict(
        mode='room',bpm=bpm,order=order,sourceHashes=hashes,ohDb=oh_db,roomDb=room_db,
        trials=[dict(start=first,stop=last,versions=names,**stats)])


def balance(stems,bpm,first,last):
    roles = ['kick','bass','guitar','vocal']
    rate, tracks, hashes = excerpts(stems,first,last,bpm)
    levels = [analyse(encode(x,rate)) for x in tracks]
    summed = sum(tracks)
    bus = analyse(encode(summed,rate))
    checks = {}
    for i,profile in [(0,'kick-bass'),(2,'guitar-vocal')]:
        result = relationships(tracks[i],tracks[i+1],rate,profile,bpm)
        for row in result['bars']+result['hotspots']:
            row['bar'] += first-1
        checks[profile] = result
    return {},dict(mode='balance',start=first,stop=last,bpm=bpm,sourceHashes=hashes,
                   stems=dict(zip(roles,levels)),bus=bus,checks=checks)

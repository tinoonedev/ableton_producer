"""Per-master stems. All offsets measured from the start of the WAV."""
import hashlib
import os
import re
import struct
import numpy as np
from listening import decode
from interplay import relationships

ROLES = {'kick':'kick','bass':'bass','vocal':'vocal','vocals':'vocal',
         'lead vocal':'vocal','guitar':'guitar','guitars':'guitar'}
PAIRS = ('kick-bass','guitar-vocal')


def discover(master):
    folder = master.with_name(master.stem+' Stems')
    found = {}
    if folder.is_symlink() or not folder.is_dir():
        return found
    for p in sorted(folder.iterdir()):
        if p.is_symlink() or p.suffix.lower() != '.wav' or not p.is_file():
            continue
        key = re.sub(r'^[0-9]+[ ._-]+','',p.stem.casefold())
        role = ROLES.get(key)
        if role:
            found.setdefault(role, []).append(p)
    return found


def snapshot(master, signature):
    files = discover(master)
    return (signature(master), [(p.name, signature(p)) for paths in files.values() for p in paths])


def read(path, m, limit):
    with os.fdopen(os.open(path, os.O_RDONLY | os.O_NOFOLLOW), 'rb') as f:
        data = f.read(limit+1)
    if len(data)>limit:
        raise ValueError('oversized')
    rate, x = decode(data, allow_metadata=True)
    if rate != m['sampleRate'] or len(x)!=m['frames'] or not np.any(x):
        raise ValueError('alignment or silence')
    return x, hashlib.sha256(data).hexdigest()


def screen(master, m, limit):
    files = discover(master)
    pairs, fingerprints = {}, {}
    for name in PAIRS:
        roles = name.split('-')
        if not any(r in files for r in roles):
            continue
        if any(len(files.get(r, [])) != 1 for r in roles):
            pairs[name] = {'status':'missing or ambiguous role'}
            continue
        try:
            (x, h1), (y, h2) = [read(files[r][0],m,limit) for r in roles]
            fingerprints[name] = [h1,h2]
            result = relationships(x,y,m['sampleRate'],name)
            del x,y
            timing = result['timing']
            if timing:
                timing.pop('hits')
            pairs[name] = dict(status='measured',sharedPct=result['bars'][0]['overlapPct'],
                               hotspots=result['hotspots'], timing=timing)
        except (ValueError, Warning, EOFError, OverflowError, FloatingPointError,
                struct.error, IndexError, ZeroDivisionError, NotImplementedError):
            pairs[name] = {'status':'check WAV integrity, size, silence, rate and length'}
    m.update(pairs=pairs, stemHashes=fingerprints)


def change(old,new):
    result = {}
    for name, item in new.get('pairs',{}).items():
        before = old.get('pairs',{}).get(name,{}).get('sharedPct')
        after = item.get('sharedPct')
        if before is not None and after is not None:
            result[name] = round(after-before,2)
    return result


def advice(m, delta):
    checks = []
    if m['estimatedPeakDbtp']>=0 or m['overSamples']:
        checks.append('Check output headroom first. Lower the signal feeding the limiter and reprint.')
    if m['monoNull'] or (m['monoChangeDb'] is not None and m['monoChangeDb'] < -6):
        checks.append('Audition in mono. Bypass stereo widening one track at a time.')
    if delta.get('crestDb') is not None and delta['crestDb'] < -2:
        checks.append('Crest fell by more than 2 dB. Level-match and compare snare attacks before keeping the compression.')
    for name, p in m.get('pairs',{}).items():
        if p['status']!='measured':
            checks.append(f"{name} unavailable. {p['status'].capitalize()}.")
        elif p['hotspots']:
            hit=p['hotspots'][0]
            tip = ('Solo the kick and bass, then check whether shortening a bass release clears the kick.'
                   if name=='kick-bass' else 'Listen to the consonants in context. Try a small guitar level dip under the lyric.')
            checks.append(f"{name} at {hit['seconds']:.2f} s near {hit['hz']:.0f} Hz. {tip}")
    if not m.get('pairs'):
        checks.append('Full mix only. Export aligned stems for instrument checks.')
    return checks

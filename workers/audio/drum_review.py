"""Local, read-only drum evidence. Every window starts on the clip-relative clock."""
from bisect import bisect_right
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
from scipy.signal import butter, sosfilt
from bridge_media import notes as midi_notes
from listening import decode

BANDS = {'kick': (35, 90), 'snare': (150, 235), 'tom': (90, 160),
         'hat': (6400, 15500), 'crash': (6400, 15500), 'stick': (850, 4500)}
PIECES = {'kick': (35, 36), 'snare': (38, 40), 'tom': (41, 43, 45, 47, 48, 50),
          'hat': (42, 44, 46, 66, 68, 70, 76, 77, 78, 79, 80), 'crash': (49, 57)}


def anchors(rows, bpm):
    hits = []
    for tick, _, key, velocity in sorted(rows):
        role = next((n for n, keys in PIECES.items() if key in keys), 'unknown')
        hits.append(dict(tick=tick, key=key, velocity=velocity, piece=role, roll=False))
    ticks = [h['tick'] for h in hits]
    run = []
    previous = {}
    for i, h in enumerate(hits):
        tick = h['tick']
        last = previous.get(h['key'])
        h['checkFlam'] = last is not None and bool(tick-last < .080*16*bpm)
        previous[h['key']] = tick
        h['overlap'] = any(abs(tick-ticks[j]) <= .025*16*bpm
                           for j in (i-1, i+1) if 0 <= j < len(ticks))
        # Treat close layers as a cluster, but stop before a genuine flam.
        j = bisect_right(ticks, tick+.025*16*bpm)
        h['nextTick'] = ticks[j] if j < len(ticks) else None
        if h['piece'] == 'snare':
            if run and tick-run[-1]['tick'] > .205*16*bpm:
                run = []
            run.append(h)
            if len(run) >= 3:
                for member in run[-3:]:
                    member['roll'] = True
    return hits


def measure(data, hits, bpm, gain=0, duration=None):
    rate, audio = decode(data, allow_metadata=True)
    if not len(audio) or (hits and np.max(abs(audio)) < 1e-7):
        raise ValueError('Silent drum input')
    if duration is not None and abs(len(audio)-duration*rate) > 1:
        raise ValueError('Render the full isolated kit from clip zero without extra tail')
    filters = {name: butter(3, band, fs=rate, btype='bandpass', output='sos')
               for name, band in BANDS.items()}
    result = []
    for h in hits:
        t = h['tick']/(16*bpm)
        stop = len(audio)/rate
        if h['nextTick'] is not None:
            stop = min(stop, h['nextTick']/(16*bpm)-.002)
        if t >= len(audio)/rate:
            raise ValueError('Drum event beyond clip')
        start = max(0, round((t-.06)*rate))
        end = round(min(stop, t+.32)*rate)
        metrics = {}
        role = h['piece']
        if role in filters:
            for band in ([role, 'stick'] if role == 'snare' else [role]):
                filtered = sosfilt(filters[band], audio[start:end], axis=0)
                # Sum stereo power, avoiding cancellation in wide cymbals.
                def level(name, a, b):
                    lo = round((t+a)*rate)-start
                    hi = min(end, round((t+b)*rate))-start
                    if hi-lo >= .008*rate:
                        power = np.mean(filtered[lo:hi]**2)
                        metrics[name] = round(float(10*np.log10(max(1e-12, power)))+gain, 3)
                if band == 'stick':
                    level('stick', 0, .028)
                else:
                    a, b = {'kick': (.019, .070), 'snare': (.007, .030),
                            'tom': (.010, .055)}.get(band, (.004, .047))
                    level('attack', a, b)
                    level('body', b, .11 if role == 'snare' else .17)
                    if role in ('hat', 'crash'):
                        level('decay', .12, .22)
                        level('release', .22, .32)
        result.append(metrics)
    return result, len(audio)/rate


def review(rows, source, source_bpm, bpm, renders=None, gain=0):
    hits = anchors(rows, source_bpm)
    levels, duration = measure(source, hits, source_bpm, gain)
    for h, m in zip(hits, levels):
        h['sourceDb'] = m
        h['review'] = h['overlap'] or h['roll'] or h['checkFlam'] or not m or m.get('attack', -120) < -80
    report = dict(hits=hits, sourceBpm=source_bpm, renderBpm=bpm, sourceGainDb=gain,
                  status='evidence-only', regressions=0, uncertain=0)
    if renders:
        if not hits:
            raise ValueError('No drum anchors to compare')
        for name, data in renders.items():
            values, _ = measure(data, hits, bpm, duration=duration*source_bpm/bpm)
            for h, m in zip(hits, values):
                h[name] = m
        for h in hits:
            keys = set(h['sourceDb']).intersection(*(h[n] for n in renders))
            if not keys or 'attack' not in keys or h['sourceDb']['attack'] < -80:
                h['decision'] = 'insufficient'
                report['uncertain'] += 1
                continue
            # Keep signed residuals so a weak body is distinct from an overly sharp attack.
            h['candidateMinusSourceDb'] = {
                k: round(h['candidate'][k]-h['sourceDb'][k], 3) for k in sorted(keys)}
            def error(name):
                return sum(abs(h[name][k]-h['sourceDb'][k]) for k in sorted(keys))/len(keys)
            delta = error('candidate')-error('baseline')
            spread = (sum(abs(h['repeat'][k]-h['baseline'][k]) for k in sorted(keys))/len(keys)
                      if 'repeat' in renders else None)
            h.update(changeDb=round(delta, 3), repeatSpreadDb=spread)
            if delta > max(1, spread or 0):
                h['decision'] = 'inspect-regression'
                report['regressions'] += 1
            elif spread is not None and abs(delta) <= spread:
                h['decision'] = 'within-repeat-variation'
                report['uncertain'] += 1
            else:
                h['decision'] = 'listen'
    return report


if __name__ == '__main__':
    job = json.load(sys.stdin)
    def checked(name):
        item = job['files'][name]
        data = Path(item['path']).read_bytes()
        if hashlib.sha256(data).hexdigest() != item['sha256']:
            raise ValueError('Drum input changed')
        return data
    rows = json.loads(checked('events'))['drums']
    if 'midi' in job['files']:
        end = job['endTick']
        rows = [(e['startTick'], e['endTickExclusive'], e['note'], e['velocity'])
                for e in midi_notes(checked('midi'), end, end) if 'note' in e]
    prints = {k: checked(k) for k in ('baseline', 'candidate', 'repeat') if k in job['files']}
    result = review(rows, checked('source'), job['sourceBpm'], job['bpm'], prints, job['gain'])
    result['inputs'] = {k: v['sha256'] for k, v in job['files'].items()}
    Path('drum-review.json').write_text(json.dumps(result, allow_nan=False))

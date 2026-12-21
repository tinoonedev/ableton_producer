"""Conservative comparison renders and record sequencing. No automatic artist approval."""
from pathlib import Path
import io
import math
import numpy as np
from scipy import signal
from scipy.io import wavfile
from listening import analyse, compare, decode
from interplay import relationships


def encode(x,rate):
    buf = io.BytesIO()
    wavfile.write(buf,rate,x.astype('float32'))
    return buf.getvalue()


def recommendations(row):
    ideas = list(row['cues'])
    if row['estimatedPeakDbtp'] > -1:
        ideas.append('Try 2 dB of input trim before the bus chain. Compare at matched listening levels.')
    if max(abs(d) for d in row['dc']) > .01:
        ideas.append('Inspect DC offset in the source before compression.')
    if row['crestDb'] < 6:
        ideas.append('Listen for flattened attacks. Compare with bus limiting bypassed.')
    if row['bandsPct']['0-60'] > 45:
        ideas.append('Check sub energy against the bass fundamental on a second monitoring system.')
    return ideas


def bell(rate, hz, gain, q):
    if not (30 <= hz <= min(18000,rate*.45) and -6 <= gain <= 0 and .3 <= q <= 6):
        raise ValueError('Use a bounded subtractive bell')
    a = 10**(gain/40)
    w = 2*math.pi*hz/rate
    alpha = math.sin(w)/(2*q)
    b = [1+alpha*a,-2*math.cos(w),1-alpha*a]
    den = [1+alpha/a,-2*math.cos(w),1-alpha/a]
    return b,den


def pair_trial(first,second,profile,cut=-2,q=1.2):
    rate,x = decode(first)
    other,y = decode(second)
    if rate!=other or len(x)!=len(y):
        raise ValueError('Use aligned, equal length stems at the same rate')
    if not -6 <= cut < 0:
        raise ValueError('Use a cut between -6 dB and 0 dB exclusive')
    before = relationships(x,y,rate,profile)
    if not before['hotspots']:
        raise ValueError('No strong shared window. Keep the original balance.')
    target = 0 if profile == 'guitar-vocal' else 1
    hz = before['hotspots'][0]['hz']
    b,a = bell(rate,hz,cut,q)
    sources = [x,y]
    filtered = signal.lfilter(b,a,sources[target],axis=0)
    test = sources.copy()
    test[target] = filtered
    after = relationships(*test,rate,profile)
    sums = [x+y,test[0]+test[1]]
    rows = [analyse(encode(v,rate)) for v in sums]
    gains = compare(rows)['gainDb']
    headroom = max(0, max(v['estimatedPeakDbtp']+g for v,g in zip(rows,gains))+1.5)
    gains = [g-headroom for g in gains]
    files, readback = {}, []
    for label, samples, gain in zip(['A','B'],sums,gains):
        blob = encode(samples*10**(gain/20),rate)
        row = analyse(blob)
        if row['estimatedPeakDbtp'] > -1:
            raise ValueError('Insufficient comparison headroom')
        files[label+'.wav'] = blob
        readback.append(row)
    if abs(readback[0]['integratedLufs']-readback[1]['integratedLufs']) > .25:
        raise ValueError('Level match unreliable. Inspect manually.')
    return files, dict(proposal=True, profile=profile, changedStem=target+1, bellHz=hz, gainDb=cut, q=q,
                       playbackTrimDb=gains, before=before['bars'], after=after['bars'],
                       rendered=readback, advice=[recommendations(r) for r in rows])


def album(paths,read):
    if len(paths)<2:
        raise ValueError('Supply two or more full mixes in intended order')
    tracks = []
    for path in paths:
        row = analyse(read(path))
        if row['integratedLufs'] is None:
            raise ValueError('Each song must have measurable loudness')
        row.update(title=Path(path).stem, duration=row['frames']/row['sampleRate'], advice=recommendations(row))
        tracks.append(row)
    median = float(np.median([r['integratedLufs'] for r in tracks]))
    for i,r in enumerate(tracks):
        r['relativeLu'] = r['integratedLufs']-median
        if i:
            jump = r['integratedLufs']-tracks[i-1]['integratedLufs']
            r['transitionLu'] = jump
            if abs(jump)>2:
                r['advice'].append('Audition the transition. Confirm the level change serves the sequence.')
    return dict(medianLufs=median, tracks=tracks, seconds=sum(r['duration'] for r in tracks))

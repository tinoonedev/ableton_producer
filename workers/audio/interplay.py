"""Screen aligned stems for co-occurring energy and estimate relative attacks."""
import math
import numpy as np
from scipy.signal import find_peaks

PROFILES = {'kick-bass': (35, 180), 'drums-bass': (35, 180), 'guitar-vocal': (1000, 5000)}


def attacks(x, rate):
    # Five-millisecond energy bins, with 60 ms minimum spacing. Preserve stereo power.
    edges = np.rint(np.arange(0, len(x), rate/200)).astype(int)
    edges = edges[edges < len(x)]
    power = np.mean(x*x, axis=1)
    env = np.sqrt(np.add.reduceat(power, edges)/np.diff(np.r_[edges, len(x)]))
    rise = np.diff(np.r_[0., env])
    peaks, _ = find_peaks(np.r_[0., rise, 0.], distance=12,
                          height=max(1e-5, .18*env.max()))
    # Reject periodic RMS ripple in a sustained low note.
    hits = [i for i in peaks-1 if i == 0 or np.mean(env[max(0,i-4):i]) < .55*env[i]]
    return edges[np.asarray(hits, dtype=int)]


def timing(x, y, rate):
    first, second = attacks(x, rate), attacks(y, rate)
    # Match nearest eligible pairs once each. Never reuse a bass attack.
    candidates = []
    for i, t in enumerate(first):
        lo, hi = np.searchsorted(second, [t-rate*.1, t+rate*.1+1])
        for j in range(lo, hi):
            candidates.append((abs(second[j]-t), i, j))
    used_a, used_b, hits = set(), set(), []
    for _, i, j in sorted(candidates):
        if i not in used_a and j not in used_b:
            used_a.add(i)
            used_b.add(j)
            hits.append((int(first[i]), float((second[j]-first[i])*1000/rate)))
    offsets = np.array([d for _, d in hits])
    median = float(np.median(offsets)) if len(hits) >= 3 else None
    return dict(matched=len(hits), unmatchedFirst=len(first)-len(hits),
                unmatchedSecond=len(second)-len(hits), medianMs=median,
                madMs=float(np.median(abs(offsets-median))) if median is not None else None,
                hits=[dict(frame=f, offsetMs=d) for f, d in sorted(hits)])


def relationships(x, y, rate, mode, bpm=None):
    if len(x) != len(y) or mode not in PROFILES:
        raise ValueError('Expected two aligned stems and a supported pair')
    lo, hi = PROFILES[mode]
    size, step = round(.08*rate), round(.02*rate)
    if len(x) < size:
        raise ValueError('Need at least 80 ms of audio')
    hz = np.fft.rfftfreq(size, 1/rate)
    band = (hz >= lo) & (hz <= hi)
    freqs = hz[band]
    window = np.hanning(size)[:, None]
    scale = 2/(size*np.sum(window**2))
    floor = max(1e-8, 1e-4*max(np.mean(x*x), np.mean(y*y)))

    def spectrum(block):
        bins = np.fft.rfft(block*window, axis=0)[band]
        return scale*np.mean(abs(bins)**2, axis=1)

    # Keep original mix gains. Integrate shared power over the whole bar, including solo notes.
    period = rate*240/bpm if bpm else len(x)
    totals = np.zeros((max(1, round(len(x)/period)), 2))
    points = []
    starts = ((i, start) for i in range(len(totals))
              for start in range(math.floor(i*period+.5),
                                 min(len(x), math.floor((i+1)*period+.5))-size+1, step))
    for index, start in starts:
        center = start + size//2
        a, b = spectrum(x[start:start+size]), spectrum(y[start:start+size])
        if max(a.sum(), b.sum()) < floor:
            continue
        shared = np.minimum(a,b)
        amount = 2*shared.sum()
        total = a.sum()+b.sum()
        totals[index] += [amount, total]
        if amount >= .35*total and min(a.sum(), b.sum()) >= floor:
            points.append((float(amount), center, index+1, float(freqs[shared.argmax()]),
                           float(100*amount/total)))
    spots = []
    for _, frame, bar, freq, pct in sorted(points, reverse=True):
        if all(abs(frame-p['frame']) >= rate*.5 for p in spots):
            spots.append(dict(frame=frame, seconds=frame/rate, bar=bar if bpm else None,
                              hz=freq, overlapPct=pct))
        if len(spots) == 5:
            break
    bars = [dict(bar=i+1 if bpm else None, overlapPct=float(100*a/b) if b else None)
            for i, (a,b) in enumerate(totals)]
    return dict(profile=mode, bandHz=[lo,hi], bars=bars, hotspots=spots,
                timing=timing(x,y,rate) if mode == 'kick-bass' else None)

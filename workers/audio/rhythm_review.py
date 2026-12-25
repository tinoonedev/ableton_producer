"""Compare fixed drum and bass pairs at shared kick ticks. Local evidence only."""
import numpy as np
from scipy.signal import butter, resample_poly, sosfilt
from listening import decode

RATE = 12000


def low(data, tail):
    rate, x = decode(data, allow_metadata=True)
    if not 0 <= tail < len(x):
        raise ValueError('Check rhythm tail')
    x = x[:len(x)-tail]
    if np.max(abs(x)) < 1e-7:
        raise ValueError('Silent rhythm stem')
    y = resample_poly(x, RATE, rate, axis=0)
    return sosfilt(butter(3, (35, 180), fs=RATE, btype='bandpass', output='sos'), y, axis=0), len(x)/rate


def windows(kit, bass, ticks, bpm):
    result = []
    for tick in ticks:
        start = round(tick*RATE/(16*bpm))
        if start < 0 or start+1800 > min(len(kit), len(bass)):
            result.append(None)
            continue
        a, b = kit[start:start+1800], bass[start:start+1800]
        def db(z):
            return float(10*np.log10(np.mean(z*z)+1e-12))
        pair = a+b
        if db(a[:720]) < -75:
            result.append(None)
            continue
        result.append((db(pair[:720]), db(pair[720:])-db(pair[:720]),
                       db(b)-db(a) if db(b)>-75 else None))
    return result


def compare(ticks, source_kit, source_bass, kit, baseline, candidate, source_bpm, bpm, tail=0, bass_notes=None):
    ticks = sorted(set(ticks))
    if not ticks:
        raise ValueError('No kick anchors')
    drums, duration = low(source_kit, 0)
    ref, seconds = low(source_bass, 0)
    if abs(duration-seconds) > 1/44100:
        raise ValueError('Check source rhythm clock')
    target = windows(drums, ref, ticks, source_bpm)
    source_rises = rises(drums,ticks,source_bpm)
    del drums, ref
    def render(data, trim=tail):
        x, seconds = low(data, trim)
        if abs(seconds-duration*source_bpm/bpm) > 1/44100:
            raise ValueError('Check rendered rhythm clock and tail')
        return x
    fixed = render(kit, 0)
    old = windows(fixed, render(baseline), ticks, bpm)
    new = windows(fixed, render(candidate), ticks, bpm)
    valid = [i for i in range(len(ticks)) if target[i] and old[i] and new[i]]
    if not valid:
        return dict(status='insufficient', kicks=[], skipped=len(ticks))
    gain = float(np.median([target[i][0]-old[i][0] for i in valid]))
    def delta(r, t):
        return dict(attackDb=round(r[0]+gain-t[0],2), decayDb=round(r[1]-t[1],2),
                    balanceDb=None if r[2] is None or t[2] is None else round(r[2]-t[2],2))
    report = dict(status='evidence-only', gainDb=round(gain,2), skipped=len(ticks)-len(valid),
                kicks=[dict(tick=ticks[i], baseline=delta(old[i],target[i]),
                            candidate=delta(new[i],target[i])) for i in valid])
    if bass_notes:
        pocket(report,bass_notes,source_bpm,bpm,source_rises,rises(fixed,ticks,bpm))
    return report


def pocket(report, bass_notes, source_bpm, bpm, source_rises, kit_rises):
    """Attach unique confident bass-minus-kick measurements in production ms."""
    used = set()
    anchors = [n for n in bass_notes if n.get('source') and n['source']['onsetMs'] is not None]
    times = np.array([(n['tick']*1000/16+n['source']['onsetMs']*source_bpm)/bpm for n in anchors])
    for hit in report['kicks']:
        tick = hit['tick']
        if not len(times) or tick not in source_rises or tick not in kit_rises:
            continue
        origin = source_rises[tick]*source_bpm/bpm
        i = int(np.argmin(abs(times-origin)))
        if abs(times[i]-origin)>65 or i in used:
            continue
        note = anchors[i]
        if any(not note.get(k) or note[k]['onsetMs'] is None for k in ('baseline','candidate')):
            continue
        used.add(i)
        gaps = dict(source=round(float(times[i]-origin),2))
        for k in ('baseline','candidate'):
            gaps[k] = round(note['tick']*1000/(16*bpm)+note[k]['onsetMs']-kit_rises[tick],2)
        hit.update(bassTick=note['tick'], bassMinusKickMs=gaps)


def rises(x, ticks, bpm):
    from scipy.ndimage import uniform_filter1d
    power = np.mean(x*x, axis=1)
    rms = np.sqrt(np.maximum(0,uniform_filter1d(power,144)[::12]))
    delta = rms[12:]-rms[:-12]
    found = {}
    for tick in ticks:
        center = round(tick*1000/(16*bpm))
        if center < 29 or center+23 > len(delta):
            continue
        j = center-29+int(np.argmax(delta[center-29:center+23]))+6
        if rms[j+6] > max(1e-5,3*rms[j-6]):
            found[tick] = j
    return found

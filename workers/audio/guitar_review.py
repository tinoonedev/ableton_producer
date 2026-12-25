"""Compare complete guitar prints at fixed beats without interpreting harmonics as MIDI."""
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
from scipy.signal import resample_poly
from listening import decode


def features(data, bpm, duration=None):
    rate, audio = decode(data, allow_metadata=True)
    if duration is not None and abs(len(audio)-round(duration*rate))>1:
        raise ValueError('Check guitar print duration and clip origin')
    if not len(audio) or np.max(abs(audio)) < 1e-7:
        raise ValueError('Silent guitar print')
    seconds = len(audio)/rate
    x = resample_poly(audio,12000,rate,axis=0)
    result = []
    def level(y):
        return round(float(10*np.log10(1e-12+np.mean(y*y))),2)
    for i in range(round(seconds*bpm/60)+1):
        z = x[round(i*720000/bpm):round((i+1)*720000/bpm)]
        if len(z)<960:
            break
        # Keep independent channel power, including opposite polarity layers.
        frames = np.lib.stride_tricks.sliding_window_view(z,960,axis=0)[::240]
        spec = np.mean(abs(np.fft.rfft(frames*np.hanning(960),4096,axis=-1))**2,axis=1)
        bins = np.arange(28,1366)
        power = np.sqrt(spec[:,bins])
        unit = power/np.maximum(np.linalg.norm(power,axis=1,keepdims=True),1e-10)
        peaks = np.where(power.max(axis=1)>1e-4,bins[power.argmax(axis=1)],0)
        loud = level(z)
        side = level((z[:,0]-z[:,1])/2)-loud if z.shape[1]==2 else None
        profile = dict(levelDb=loud, attackDb=round(level(z[:720])-loud,2),
                       sideDb=round(side,2) if side is not None else None)
        result.append((profile, unit, peaks))
    return seconds,result


def review(source, baseline, candidate, source_bpm, bpm, gain=0):
    duration, ref = features(source,source_bpm)
    _, old = features(baseline,bpm,duration*source_bpm/bpm)
    _, new = features(candidate,bpm,duration*source_bpm/bpm)
    report = dict(status='evidence-only',sourceBpm=source_bpm,renderBpm=bpm,
                  sourceGainDb=gain,beats=[],regressions=0,uncertain=0)
    for i,(r,b,c) in enumerate(zip(ref,old,new)):
        def compare(v):
            idx = np.rint(np.linspace(0,len(v[1])-1,len(r[1]))).astype(int)
            peaks = v[2][idx]
            valid = r[2]>0
            match = (peaks>0) & (abs(12*np.log2(np.maximum(1,peaks)/np.maximum(1,r[2])))<.75)
            return dict(**v[0], levelErrorDb=round(v[0]['levelDb']-r[0]['levelDb']-gain,2),
                        spectralSimilarity=round(float(np.mean(np.sum(v[1][idx]*r[1],axis=1))),4),
                        dominantMatch=round(float(match[valid].mean()),4) if valid.any() else None)
        before, after = compare(b),compare(c)
        item = dict(tick=i*960,source=r[0],baseline=before,candidate=after)
        if r[0]['levelDb'] < -65:
            report['uncertain'] += 1
            item['decision'] = 'check-rest'
        elif (after['spectralSimilarity']+.1 < before['spectralSimilarity'] or
              abs(after['levelErrorDb'])>abs(before['levelErrorDb'])+3):
            report['regressions'] += 1
            item['decision'] = 'inspect'
        else:
            item['decision'] = 'listen'
        report['beats'].append(item)
    if not report['beats']:
        raise ValueError('Guitar comparison needs at least 80 ms')
    return report


if __name__ == '__main__':
    job = json.load(sys.stdin)
    def checked(name):
        item = job['files'][name]
        data = Path(item['path']).read_bytes()
        if hashlib.sha256(data).hexdigest()!=item['sha256']:
            raise ValueError('Guitar input changed')
        return data
    names = ('source','baseline','candidate')
    result = review(*(checked(k) for k in names),job['sourceBpm'],job['bpm'],job['gain'])
    result['inputs'] = {k:job['files'][k]['sha256'] for k in names}
    Path('guitar-review.json').write_text(json.dumps(result,allow_nan=False))

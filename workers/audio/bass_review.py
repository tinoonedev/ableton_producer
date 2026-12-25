"""Clip-relative isolated bass evidence. Never infer a sampler switch from pitch."""
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
from scipy.signal import butter, correlate, find_peaks, resample_poly, sosfilt
from bridge_media import notes as midi_notes
from listening import decode

RATE = 12000
HOP = 24


def plucks(x):
    """Spectral rises above the fundamental, at 2 ms resolution."""
    if len(x) < 360+HOP:
        return np.array([], dtype=int)
    frames = np.lib.stride_tricks.sliding_window_view(x, 360)[::HOP]
    window = np.hanning(360)
    flux = []
    for i in range(0, len(frames)-1, 2000):
        magnitude = abs(np.fft.rfft(frames[i:i+2001]*window))
        band = magnitude[:, 9:110]
        spectrum = np.sqrt(np.maximum(0, band - .003*magnitude.max(axis=1,keepdims=True)))
        flux.extend(np.maximum(0, np.diff(spectrum, axis=0)).sum(axis=1))
    flux = np.asarray(flux)
    threshold = max(.01, np.percentile(flux, 97), .08*flux.max(initial=0))
    peaks = find_peaks(flux, distance=45, prominence=threshold)[0]
    return np.array([i*HOP+192 for i in peaks
                     if flux[i] > 2.7*np.median(flux[max(0,i-27):i+28])], dtype=int)


def split_repeats(x, rows):
    """Only split inside an existing isolated note. Preserve its pitch and release."""
    attacks = plucks(x)
    result = []
    for start, stop, pitch, strength in rows:
        inside = attacks[np.searchsorted(attacks, start+1320):np.searchsorted(attacks, stop-1320)]
        cuts = [start, *map(int, inside), stop]
        if len(cuts) == 2:
            result.append([start, stop, pitch, strength])
            continue
        levels = [np.mean(x[a:min(b,a+1200)]**2) for a,b in zip(cuts,cuts[1:])]
        for a,b,level in zip(cuts,cuts[1:],levels):
            result.append([a,b,pitch,strength*np.sqrt(level/max(1e-12,max(levels)))])
    return result


def fundamental(z):
    if len(z) < 840:
        return None
    z = z-z.mean()
    ac = correlate(z,z,mode='full',method='fft')[len(z)-1:len(z)+420]
    energy = np.r_[0.,np.cumsum(z*z)]
    k = np.arange(len(ac))
    clarity = 2*ac/(energy[len(z)-k]+energy[-1]-energy[k]+1e-14)
    peaks = find_peaks(clarity,height=.75)[0]
    peaks = peaks[peaks>=60]
    if not len(peaks):
        return None
    lag = peaks[clarity[peaks]>=.94*clarity[peaks].max()][0]
    return round(float(69+12*np.log2(RATE/lag/440)),2)


def measure(data, rows, bpm, gain=0, duration=None, tail=0):
    rate, audio = decode(data, allow_metadata=True)
    if duration is not None and abs(len(audio)-tail-round(duration*rate)) > 1:
        raise ValueError('Check bass render clock, start and tail frames')
    if tail:
        audio = audio[:-tail]
    if not len(audio) or (rows and np.max(abs(audio)) < 1e-7):
        raise ValueError('Silent bass input')
    # Preserve anti-phase material when choosing a channel for periodicity.
    x = resample_poly(audio[:,np.argmax(np.mean(audio**2,axis=0))],RATE,rate)
    high = sosfilt(butter(3,450,fs=RATE,btype='highpass',output='sos'),x)
    attacks = plucks(x)
    def db(z):
        return round(float(10*np.log10(1e-12+np.mean(z*z)))+gain,2)
    result = []
    for i,(start,stop,key,vel) in enumerate(rows):
        a,b = (round(t*RATE/(16*bpm)) for t in (start,stop))
        if i+1<len(rows):
            b = min(b,round(rows[i+1][0]*RATE/(16*bpm)))
        b = min(b,len(x))
        if b-a < 240:
            result.append(None)
            continue
        idx = np.searchsorted(attacks,a)
        nearest = min(attacks[max(0,idx-1):idx+1], key=lambda j: abs(j-a), default=None)
        delta = None
        if nearest is not None and abs(nearest-a) <= min(1440,(b-a)//2):
            delta = round(float(nearest-a)*1000/RATE,2)
        mid = a+min(300,(b-a)//4)
        body = db(x[mid:min(b,a+1680)])
        result.append(dict(onsetMs=delta, bodyDb=body,
                           attackDb=round(db(high[a:min(b,a+660)])-body,2),
                           releaseDb=round(db(x[max(a,b-600):b])-body,2),
                           midi=fundamental(x[mid:min(b,mid+1800)])))
    return result,len(audio)/rate


def review(rows, source, source_bpm, bpm, renders=None, gain=0, tail=0):
    rows = sorted(rows)
    if any(a[1]>b[0] for a,b in zip(rows,rows[1:])):
        raise ValueError('Use monophonic bass anchors without overlapping switches')
    if renders and not rows:
        raise ValueError('No bass anchors')
    ref,duration = measure(source,rows,source_bpm,gain)
    observed = {name:measure(data,rows,bpm,0,duration*source_bpm/bpm,tail)[0]
                for name,data in (renders or {}).items()}
    report = dict(status='evidence-only', notes=[], regressions=0, uncertain=0,
                  sourceBpm=source_bpm, renderBpm=bpm, sourceGainDb=gain, tailFrames=tail)
    for i,(start,stop,key,vel) in enumerate(rows):
        item = dict(tick=start,endTick=stop,key=key,velocity=vel,source=ref[i],
                    repeated=i>0 and rows[i-1][2]==key)
        report['notes'].append(item)
        values = {n:s[i] for n,s in observed.items()}
        item.update(values)
        if not ref[i] or any(v is None for v in values.values()):
            item['decision'] = 'insufficient'
            report['uncertain'] += 1
            continue
        uncertain = ref[i]['onsetMs'] is None or ref[i]['midi'] is None
        if values:
            fields = ('bodyDb','attackDb','releaseDb')
            def distance(a,b):
                return sum(abs(a[k]-b[k]) for k in fields)/len(fields)
            baseline,candidate = values['baseline'],values['candidate']
            spread = distance(baseline,values['repeat']) if 'repeat' in values else 0
            delta = distance(candidate,ref[i])-distance(baseline,ref[i])
            item.update(changeDb=round(delta,2),repeatSpreadDb=round(spread,2) if 'repeat' in values else None)
            for name,v in values.items():
                if v['onsetMs'] is not None and ref[i]['onsetMs'] is not None:
                    v['timingErrorMs'] = round(v['onsetMs']-ref[i]['onsetMs']*source_bpm/bpm,2)
                if v['midi'] is not None and ref[i]['midi'] is not None:
                    v['pitchDifference'] = round(v['midi']-ref[i]['midi'],2)
                uncertain |= 'timingErrorMs' not in v or 'pitchDifference' not in v
            if delta>max(1,spread):
                item['decision'] = 'inspect-dynamics'
                report['regressions'] += 1
            elif abs(candidate.get('pitchDifference',0))>.75:
                item['decision'] = 'check-register'
            elif abs(candidate.get('timingErrorMs',0))>20:
                item['decision'] = 'check-groove'
        if uncertain:
            report['uncertain'] += 1
        item.setdefault('decision','uncertain' if uncertain else 'listen')
    return report


if __name__ == '__main__':
    job = json.load(sys.stdin)
    def checked(name):
        item = job['files'][name]
        data = Path(item['path']).read_bytes()
        if hashlib.sha256(data).hexdigest()!=item['sha256']:
            raise ValueError('Bass input changed')
        return data
    events = json.loads(checked('events'))
    rows = events['bass']
    if 'midi' in job['files']:
        end = job['endTick']
        rows = [(e['startTick'],e['endTickExclusive'],e['note'],e['velocity'])
                for e in midi_notes(checked('midi'),end,end) if 'note' in e]
    prints = {k:checked(k) for k in ('baseline','candidate','repeat') if k in job['files']}
    result = review(rows,checked('source'),job['sourceBpm'],job['bpm'],prints,job['gain'],job['tailFrames'])
    if 'kit' in job['files']:
        from rhythm_review import compare
        ticks = [a for a,_,p,_ in events['drums'] if p in (35,36)]
        result['rhythm'] = compare(ticks,checked('drums'),checked('source'),checked('kit'),
                                   prints['baseline'],prints['candidate'],job['sourceBpm'],
                                   job['bpm'],job['tailFrames'],result['notes'])
    result['inputs'] = {k:v['sha256'] for k,v in job['files'].items()}
    Path('bass-review.json').write_text(json.dumps(result,allow_nan=False))

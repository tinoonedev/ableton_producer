"""Editable, unquantised proposals from isolated stems or a note-only Live export."""
import hashlib
import io
import math
import mido
import numpy as np
from scipy.signal import find_peaks, correlate
from bridge_media import notes
from listening import decode


def midi(rows, bpm, length, drums=False):
    song = mido.MidiFile(type=0, ticks_per_beat=960)
    track = song.add_track()
    track.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(bpm)))
    track.append(mido.MetaMessage('time_signature', numerator=4, denominator=4))
    events = []
    for start, stop, key, vel in rows:
        if not 0 <= start < stop <= length or not 0 <= key <= 127 or not 1 <= vel <= 127:
            raise ValueError('Invalid MIDI range')
        events.extend([(start, vel, key), (stop, 0, key)])
    last = 0
    for tick, vel, key in sorted(events):
        track.append(mido.Message('note_on' if vel else 'note_off', note=key,
                                  velocity=vel, channel=9 if drums else 0, time=tick-last))
        last = tick
    track.append(mido.MetaMessage('end_of_track', time=length-last))
    buf = io.BytesIO()
    song.save(file=buf)
    return buf.getvalue()


def fundamental(x, rate):
    # Difference-function minimum with overlap normalization. Reject unvoiced windows.
    x = x - x.mean()
    hi = min(len(x)//2, int(rate/29))
    ac = correlate(x, x, mode='full', method='fft')[len(x)-1:len(x)+hi]
    sums = np.r_[0., np.cumsum(x*x)]
    lag = np.arange(hi+1)
    strength = 2*ac/(sums[-1-lag]+sums[-1]-sums[lag]+1e-15)
    peaks, _ = find_peaks(strength, height=.72)
    valid = peaks[peaks >= rate/260]
    if not len(valid):
        return None
    best = next(k for k in valid if strength[k] >= strength[valid].max()-.055)
    return round(69+12*math.log2(rate/best/440))


def transcribe(data, role, bpm, end, tail):
    rate, audio = decode(data)
    frames = math.floor(end*60*rate/(960*bpm)+.5)
    if len(audio) != frames+tail:
        raise ValueError('Render the full section from beat one and declare the exact tail')
    audio = audio[:frames]
    x = audio[:,np.argmax(np.mean(audio**2, axis=0))]
    peak = float(np.max(abs(x)))
    if peak < 1e-6:
        raise ValueError('Silent source')
    def tick(i):
        return min(end, round(i*bpm*16/rate))
    def velocity(v):
        return int(np.clip(round(116*math.sqrt(v/peak)), 1, 127))
    rows = []
    hop = round(rate*.01)
    if role == 'bass':
        width = round(rate*.05)
        prev = None
        for pos in range(0, frames, hop):
            part = x[pos:pos+hop]
            level = np.max(abs(part))
            if level < .035*peak:
                prev = None
                continue
            n = fundamental(x[max(0,pos-width):pos+width],rate)
            if n is None:
                prev = None
                continue
            if prev == n:
                rows[-1][1] = tick(pos+hop)
                rows[-1][3] = max(rows[-1][3],velocity(level))
            elif tick(pos+hop) > tick(pos):
                rows.append([tick(pos),tick(pos+hop),n,velocity(level)])
            prev = n
    else:
        # Spectral-flux peaks and coarse GM classes. One class per detected attack.
        width = round(rate*.04)
        window = np.hanning(width)
        spec = np.array([np.abs(np.fft.rfft(chunk*window)) for chunk in
                         np.lib.stride_tricks.sliding_window_view(np.pad(x,width//2),width)[::hop]])
        flux = np.maximum(0, np.diff(spec,axis=0,prepend=np.zeros_like(spec[:1]))).sum(axis=1)
        indices, _ = find_peaks(np.r_[0,flux,0], height=.09*flux.max(), distance=4)
        for i in indices-1:
            p = max(0,i*hop-hop)
            block = x[p:min(frames,p+width)]
            hits = np.flatnonzero(abs(block) > .05*max(abs(block)))
            if not len(hits):
                continue
            p += int(hits[0])
            block = x[p:p+width]
            power = abs(np.fft.rfft(block,n=width))**2
            hz = np.fft.rfftfreq(width,1/rate)
            key = 36 if power[hz<180].sum() > .5*power.sum() else (
                42 if power[hz>=5000].sum() > .63*power.sum() else 38)
            if tick(p) < end:
                rows.append([tick(p), min(tick(p)+90,end), key, velocity(max(abs(block)))])
    return rows


def mapped(rows, role, profile):
    if profile.get('verified') is not True or profile.get('role') != role or not profile.get('patch'):
        raise ValueError('Verify the installed patch and mapping first')
    result = []
    for start, stop, key, vel in rows:
        if role == 'drums':
            dest = profile['map'].get(str(key))
        else:
            dest = key+profile['transpose']
            if not profile['low'] <= dest <= profile['high']:
                raise ValueError('Outside verified patch range')
        if type(dest) is not int or not 0 <= dest <= 127:
            raise ValueError(f'Missing mapping for note {key}')
        result.append((start,stop,dest,vel))
    return result


def rebuild(data, role, bpm, bars, rest, profile=None, tail=0):
    end = bars*3840
    if role not in ('bass','drums') or not 20 <= bpm <= 400 or not 1 <= bars <= 256 or not 0 <= rest < end or tail < 0:
        raise ValueError('Check role, tempo, section or rest')
    drums = role == 'drums'
    estimated = data[:4] == b'RIFF'
    if estimated:
        raw = transcribe(data,role,bpm,end,tail)
        data_midi = midi(raw,bpm,end,drums)
    else:
        data_midi = data
    events = notes(data_midi,end,end)
    if any('type' in e for e in events) or len({e['channel'] for e in events}) != 1:
        raise ValueError('Use one note-only channel. Preserve controller data in the source.')
    edits, checks, clean, last = [], [], [], {}
    for e in sorted(events,key=lambda v:v['startTick']):
        a,b,key,v = (e[k] for k in ('startTick','endTickExclusive','note','velocity'))
        if a >= end-rest or (estimated and not drums and b-a < bpm*16*.045):
            edits.append([a,'omit rest or short pitch candidate',key])
            continue
        if b > end-rest:
            edits.append([a,'shorten for pickup',key])
            b = end-rest
        lane = key if drums else 0
        prior = last.get(lane)
        if prior and prior[1] > a:
            if a == prior[0]:
                raise ValueError('Ambiguous simultaneous bass notes')
            prior[1] = a
            edits.append([a,'separate overlapping notes',key])
        if not drums and (not 28 <= key <= 67 or prior and abs(key-prior[2]) >= 12):
            checks.append([a,'verify octave or jump',key])
        if drums and key in (38,40) and v < 48:
            checks.append([a,'check ghost note',key])
        last[lane] = [a,b,key,v]
        clean.append(last[lane])
    if not clean:
        raise ValueError('No usable notes')
    files = {'raw.mid':data_midi, 'corrected.mid':midi(clean,bpm,end,drums)}
    if profile is not None:
        files['mapped.mid'] = midi(mapped(clean,role,profile),bpm,end,drums)
    for name, blob in files.items():
        notes(blob,end,end if name == 'raw.mid' else end-rest)
    return files, dict(estimated=estimated, role=role, bpm=bpm, bars=bars, restTicks=rest,
                       sourceHash=hashlib.sha256(data).hexdigest(), profile=profile,
                       edits=edits, review=checks, noteCount=len(clean), ppq=960)


if __name__ == '__main__':
    import base64
    import json
    import sys
    try:
        role, bpm, bars, rest, tail = sys.argv[1:]
        files, report = rebuild(sys.stdin.buffer.read(), role, float(bpm), int(bars), int(rest), tail=int(tail))
        print(json.dumps(dict(report=report, files={k: base64.b64encode(v).decode() for k,v in files.items()})))
    except Exception as error:
        sys.exit(f'Reconstruction failed: {error}')

"""Source-time proposals. A beat hypothesis never moves a performance onset."""
from bisect import bisect_left
import math
import numpy as np
from scipy.signal import correlate, find_peaks, resample_poly
from listening import decode

RATE = 12000
HOP = 60
FPS = RATE // HOP
NAMES = 'C C# D D# E F F# G G# A A# B'.split()


def signal(data):
    rate, audio = decode(data, allow_metadata=True)
    # Avoid cancelling out-of-phase performances in the analysis copy.
    channel = np.argmax(np.mean(audio**2, axis=0))
    return resample_poly(audio[:, channel], RATE, rate), (rate, len(audio))


def spectra(x, width, step, fft):
    blocks = np.lib.stride_tricks.sliding_window_view(np.pad(x, width//2), width)[::step]
    window = np.hanning(width)
    for i in range(0, len(blocks), 256):
        yield i, abs(np.fft.rfft(blocks[i:i+256]*window, fft))


def attacks(x):
    # Keep independent band peaks. A hat can coincide with a kick.
    bands = []
    for _, spec in spectra(x, 480, HOP, 480):
        bands.append(np.stack([spec[:, :7].sum(1), spec[:, 7:110].sum(1), spec[:, 110:].sum(1)], axis=1))
    bands = np.concatenate(bands)
    flux = np.maximum(0, np.diff(bands, axis=0, prepend=np.zeros((1, 3))))
    envelope = flux.sum(axis=1)
    hits = []
    for col, pitch in enumerate([36,38,42]):
        curve = flux[:, col]
        peaks = find_peaks(np.r_[0,curve,0], distance=9, prominence=max(1e-7,curve.max()*.045))[0]-1
        for i in peaks:
            tail = bands[i:min(i+4,len(bands))].max(axis=0)
            if tail[col] < .18*tail.sum():
                continue
            # Reject slowly rising tonal energy as a drum attack.
            if col==1 and curve[i]<.28*tail[col]:
                continue
            pos = max(0,i*HOP-120)
            chunk = abs(x[pos:pos+420])
            if len(chunk) and chunk.max()>0:
                p = pos+int(np.argmax(chunk>.08*chunk.max()))
                hits.append((p, min(len(x),p+600),pitch,float(bands[i,col])))
    return envelope, sorted(hits)


def tempo(flux, opts):
    peaks = find_peaks(np.r_[0,flux,0], distance=12, prominence=max(1e-8,.055*flux.max()))[0]-1
    if 'bpm' in opts:
        bpm = opts['bpm']
    else:
        if len(peaks)<5:
            raise ValueError('No reliable pulse. Supply bpm and offsetSeconds after checking the recording.')
        ac = correlate(flux,flux,mode='full',method='fft')[len(flux)-1:]
        lags = np.arange(60,min(201,len(ac)//2))
        if not len(lags):
            raise ValueError('Too short to estimate tempo')
        # Resolve near ties in favour of the faster subdivision over half-time.
        scores = ac[lags]+.4*ac[2*lags]
        k = lags[np.flatnonzero(scores>=.965*scores.max())[0]]
        if ac[k]<.13*ac[0]:
            raise ValueError('Unclear pulse. Supply bpm and offsetSeconds.')
        # Fractional lag matters over a whole song. Refine against longer periods.
        period = float(k)
        for mult in (2,4,8,16,32,64):
            centre = round(period*mult)
            if centre+6>=len(ac)//2:
                break
            j = centre-5+np.argmax(ac[centre-5:centre+6])
            if ac[j]>.08*ac[0]:
                period = j/mult
        bpm = 60*FPS/period
    if not 20<=bpm<=400:
        raise ValueError('Check bpm')
    # Fit only close attacks, without snapping the notes themselves.
    period = FPS*60/bpm
    if len(peaks):
        phase = np.arange(round(period))
        weights = np.zeros(len(phase))
        for p in peaks:
            d = abs((phase-p+period/2)%period-period/2)
            weights += flux[p]*np.exp(-.5*(d/3)**2)
        origin = np.argmax(weights)
        index = np.rint((peaks-origin)/period)
        near = abs(peaks-origin-index*period)<min(10,.15*period)
        if 'bpm' not in opts and len(np.unique(index[near]))>=4:
            period, origin = np.polyfit(index[near],peaks[near],1)
            bpm = round(60*FPS/period,3)
        aligned = abs(peaks-origin-index*period)<min(10,.15*period)
        first = int(index[aligned].min()) if aligned.any() else 0
        scores = [flux[peaks[aligned & ((index-first)%4==j)]].sum() for j in range(4)]
        offset = max(0,(origin+(first+int(np.argmax(scores)))*period+1)/FPS)
        support = float(flux[peaks[aligned]].sum()/max(1e-9,flux[peaks].sum()))
    else:
        offset, support = 0, 0
    return bpm, opts.get('offsetSeconds',round(offset,5)), round(support,3)


def pitched(x, low, high, collect=False):
    step = 240
    freqs = np.fft.rfftfreq(4096,1/RATE)
    mask = np.where((freqs>=low)&(freqs<=high))[0]
    bins = np.where((freqs>=60)&(freqs<=1300))[0]
    classes = np.round(69+12*np.log2(freqs[bins]/440)).astype(int)%12
    chroma, rows = [], []
    for i, spec in spectra(x,1440,step,4096):
        if collect:
            chroma.extend(np.bincount(classes,weights=a[bins]**2,minlength=12) for a in spec)
        keys = np.argmax(spec[:,mask],axis=1)+mask[0]
        for j,(a,k) in enumerate(zip(spec,keys)):
            if a[k]<max(.0001,.13*a.max()):
                continue
            delta = .5*(a[k-1]-a[k+1])/min(-1e-12,a[k-1]-2*a[k]+a[k+1])
            pitch = round(69+12*math.log2((k+np.clip(delta,-.5,.5))*RATE/4096/440))
            p = (i+j)*step
            if rows and rows[-1][2]==pitch and rows[-1][1]==p:
                rows[-1][1] = p+step
                rows[-1][3] = max(rows[-1][3],a[k])
            else:
                rows.append([p,p+step,pitch,a[k]])
    maximum = max((r[3] for r in rows),default=0)
    return [r for r in rows if r[1]-r[0]>=720 and r[3]>.03*maximum], np.array(chroma)


def chord(c):
    if c.sum()<1e-8:
        return None
    score,root,minor = max((c[r]+.9*c[(r+third)%12]+.8*c[(r+7)%12],r,third==3)
                           for r in range(12) for third in (3,4))
    if score < .42*c.sum() or np.sum(c>.08*c.sum())<2:
        return None
    return NAMES[root]+('m' if minor else '')


def analyse(x, stems, opts):
    if len(x)<RATE or abs(x).max()<1e-6:
        raise ValueError('Silent or short reference')
    flux, hits = attacks(stems.get('drums',x))
    bpm, offset, support = tempo(flux,opts)
    if not 20<=bpm<=400 or not math.isfinite(offset) or abs(offset)>=len(x)/RATE:
        raise ValueError('Offset outside the reference')
    bar_one = max(0,math.ceil(offset*bpm/240)*4)
    start = bar_one-offset*bpm/60
    end = math.ceil(len(x)*bpm*16/RATE)
    bass,_ = pitched(stems.get('bass',x),31,170)
    repeat_count = 0
    if 'bass' in stems and bass:
        from bass_review import split_repeats
        original_count = len(bass)
        bass = split_repeats(stems['bass'], bass)
        repeat_count = len(bass)-original_count
    lead,_ = pitched(stems.get('melody',x),165,1200)
    _, chroma = pitched(stems.get('keys',x),100,1200,True)
    parts = dict(drums=hits,bass=bass,melody=lead)
    if 'guitar' in stems:
        parts['guitar'] = pitched(stems['guitar'],80,1400)[0]
    notes = {}
    for role,events in parts.items():
        maximum = max((e[3] for e in events),default=1)
        rows = []
        for a,b,p,v in events:
            lo,hi = round(a*bpm*16/RATE),min(end,round(b*bpm*16/RATE))
            if hi<=lo:
                continue
            rows.append([lo,hi,int(p),max(1,round(118*math.sqrt(v/maximum)))])
        notes[role] = rows
    # Low-frequency kick tails can look like pitched bass. Keep real unison possible.
    kick = [a for a,_,p,_ in notes['drums'] if p==36]
    ambiguous = []
    for i,(a,b,_,_) in enumerate(notes['bass']):
        j = bisect_left(kick,a-.08*bpm*16)
        if 'bass' not in stems and j<len(kick) and kick[j]<=a+.08*bpm*16 and b-a<=.18*bpm*16:
            ambiguous.append(i)
    bars, sections, previous = [],[],None
    for i in range(math.ceil((len(x)/RATE-offset)*bpm/240)):
        a,b = [max(0,round((offset+n*240/bpm)*RATE)) for n in [i,i+1]]
        block = x[a:b]
        c = chroma[round(a/240):round(b/240)].sum(axis=0)
        level = float(np.sqrt(np.mean(block**2))) if len(block) else 0
        db = round(20*math.log10(max(level,1e-7)),2)
        vector = c/(np.linalg.norm(c)+1e-10)
        change = previous is not None and abs(db-bars[-1]['rmsDb'])>=4 and vector@previous<.8
        if not sections or i-sections[-1]>=16 or (change and i-sections[-1]>=4):
            sections.append(i)
        bars.append(dict(bar=i+1,chord=chord(c),rmsDb=db))
        previous = vector
    # Tick positions stay in source beats. Only playback runs at the production tempo.
    target = opts.get('productionBpmOverride',5*math.ceil(bpm/5))
    if not 20<=target<=400:
        raise ValueError('Check production BPM')
    return dict(bpm=target,sourceBpm=bpm,offsetSeconds=offset,barOneBeat=bar_one,startBeat=start,endTick=end,
                beatSupport=support,bassRepeatCandidates=repeat_count,bassKickOverlapIndices=ambiguous,bars=bars,sectionStarts=[n+1 for n in sections]),notes

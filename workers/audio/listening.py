"""Read-only, local WAV analysis. Report measurements and review cues separately."""
import argparse
import hashlib
import io
import json
import math
from pathlib import Path
import sys
import warnings

import numpy as np
from scipy import signal
from scipy.io import wavfile
import pyloudnorm as pyln
from interplay import PROFILES, relationships


def db(value):
    return 20 * math.log10(value) if value > 0 else None


def rms(x):
    return math.sqrt(float(np.mean(np.square(x))))


def decode(data, *, allow_metadata=False):
    if data[:4] != b'RIFF' or int.from_bytes(data[4:8], 'little') + 8 != len(data):
        raise ValueError('Expected intact RIFF WAV')
    with warnings.catch_warnings():
        warnings.simplefilter('error')
        if allow_metadata:
            warnings.filterwarnings('ignore', 'Chunk .*not understood.*', wavfile.WavFileWarning)
        rate, x = wavfile.read(io.BytesIO(data))
    if rate not in (44100, 48000, 88200, 96000) or x.ndim > 2 or x.dtype.kind not in 'if':
        raise ValueError('Use PCM or float at 44.1, 48, 88.2 or 96 kHz')
    x = x.reshape(len(x), -1)
    if x.shape[1] not in (1, 2) or not np.isfinite(x).all():
        raise ValueError('Expected finite mono or stereo samples')
    scale = 2 ** (x.itemsize*8-1) if x.dtype.kind == 'i' else 1
    return rate, x.astype(float) / scale


def bands(x, rate):
    # Sum channel energy before grouping. A mono fold would hide anti-phase bass.
    hz, density = signal.welch(x, rate, nperseg=min(len(x), 8192), axis=0, detrend=False)
    power = density.sum(axis=1)
    edges = [0, 60, 150, 350, 1000, 3000, 6000, 12000, rate//2+1]
    return {f'{lo}-{hi}' if hi <= rate//2 else '12000+':
            float(100*power[(hz >= lo) & (hz < hi)].sum()/power.sum())
            for lo, hi in zip(edges, edges[1:])}


def estimate_peak(x, rate):
    # Process blocks with margins to bound memory and discard internal filter edges.
    maximum = 0
    for start in range(0, len(x), rate):
        stop = min(len(x), start + rate)
        first = max(0, start - 32)
        block = signal.resample_poly(x[first:stop+32], 4, 1, axis=0)
        maximum = max(maximum, float(np.abs(block[4*(start-first):4*(stop-first)]).max()))
    return maximum


def analyse(data, frames=None, bpm=None, bars=None, rest=None, *, allow_metadata=False):
    rate, source = decode(data, allow_metadata=allow_metadata)
    frames = len(source) if frames is None else frames
    if not 256 <= frames <= len(source):
        raise ValueError('Invalid analysis window')
    x = source[:frames]
    peak = float(np.max(np.abs(x)))
    if not peak:
        raise ValueError('Silent analysis window')
    level = rms(x)
    mono = rms(x.mean(axis=1))
    corr = None
    if x.shape[1] == 2 and np.all(x.std(axis=0) > 1e-10):
        corr = float(np.corrcoef(x.T)[0, 1])
    lufs = pyln.Meter(rate).integrated_loudness(x) if frames >= rate*.4 else None
    if lufs is not None and not math.isfinite(lufs):
        lufs = None
    cues = []
    estimated = max(peak, estimate_peak(x, rate))
    if estimated >= 1:
        cues.append('Check loud peaks and output headroom before processing.')
    if mono < level*.5:
        cues.append('Fold to mono and listen for disappearing parts.')
    if lufs is None:
        cues.append('No reliable integrated level. Do not loudness-match automatically.')
    report = dict(version=1, sha256=hashlib.sha256(data).hexdigest(), frames=frames,
                  sampleRate=rate, channels=x.shape[1], tailFrames=len(source)-frames,
                  samplePeakDbfs=db(peak), estimatedPeakDbtp=db(estimated),
                  rmsDbfs=db(level), crestDb=db(peak/level), integratedLufs=lufs,
                  overSamples=int(np.count_nonzero(np.abs(x) >= 1)),
                  dc=x.mean(axis=0).tolist(), correlation=corr, monoNull=mono == 0,
                  monoChangeDb=db(mono/level), bandsPct=bands(x, rate), cues=cues)
    if bpm is not None:
        def frame(tick):
            return math.floor(tick*60*rate/(960*bpm)+.5)
        end = bars*3840
        if not 20 <= bpm <= 400 or not 1 <= bars <= 64 or frame(end) != frames or not 0 <= rest <= end:
            raise ValueError('Musical clock does not match audio')
        report['bars'] = []
        for i in range(bars):
            start = frame(i*3840)
            segment = x[start:frame((i+1)*3840)]
            report['bars'].append(dict(bar=i+1, startFrame=start, rmsDbfs=db(rms(segment)),
                                       peakDbfs=db(float(np.abs(segment).max()))))
        if rest < end:
            last = x[frame(rest):]
            report['rest'] = dict(startFrame=frame(rest), peakDbfs=db(float(np.abs(last).max())),
                                  rmsDbfs=db(rms(last)))
            if rms(last) > level*.1:
                cues.append('Solo the vocal pickup. Check for a sustained note or release in the intended rest.')
    return report


def compare(rows):
    if len({(r['sampleRate'], r['frames']) for r in rows}) != 1:
        raise ValueError('Compare identical sample rates and frame counts')
    levels = [r['integratedLufs'] for r in rows]
    if None in levels:
        raise ValueError('No reliable integrated level for matching')
    target = min(levels)
    return dict(targetLufs=target, gainDb=[target-v for v in levels],
                bandDeltaPoints=[{k: v-rows[0]['bandsPct'][k] for k,v in r['bandsPct'].items()}
                                 for r in rows[1:]])


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--pair', choices=PROFILES)
    p.add_argument('paths', nargs='+')
    p.add_argument('--window', nargs=4, metavar=('FRAMES','BPM','BARS','REST_TICK'))
    args = p.parse_args()
    window = []
    if args.window:
        n, bpm, bars, rest = args.window
        window = [int(n), float(bpm), int(bars), int(rest)]
    if args.pair and len(args.paths) != 2:
        p.error('Use exactly two aligned stems for --pair')
    rows, stems = [], []
    for name in args.paths:
        path = Path(name)
        if not path.is_file() or path.stat().st_size > 128*1024**2:
            raise ValueError('Expected a regular WAV up to 128 MiB')
        data = path.read_bytes()
        row = analyse(data, *window)
        row['label'] = path.name
        rows.append(row)
        if args.pair:
            rate, samples = decode(data)
            stems.append(samples[:row['frames']])
    result = dict(tracks=rows)
    if args.pair:
        if rows[0]['sampleRate'] != rows[1]['sampleRate']:
            raise ValueError('Pair sample rates differ')
        result['interplay'] = relationships(*stems, rate, args.pair, window[1] if window else None)
    elif len(rows) > 1:
        result['comparison'] = compare(rows)
    print(json.dumps(result, allow_nan=False, indent=2))


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        sys.exit(f'Listening analysis failed: {error}')

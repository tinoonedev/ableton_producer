"""Measure the Sprint 01 pilot or compare a reopened Live capture with the fixture."""
import argparse
import json
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import correlate, resample_poly

RATE = 48000
END = 837818
REST = round(31 * 60 * RATE / 110)
BAR7 = 628364


def read(path, rate, channels):
    actual, x = wavfile.read(path)
    if actual != rate or x.ndim != (1 if channels == 1 else 2) or (channels == 2 and x.shape[1] != 2):
        raise ValueError(f"{path}: expected {rate} Hz, {channels} channel(s)")
    if x.dtype.kind == "i":
        x = x.astype(float) / 2**(x.dtype.itemsize * 8 - 1)
    if x.dtype.kind != "f" or not len(x) or not np.isfinite(x).all():
        raise ValueError(f"{path}: empty, unsupported or invalid samples")
    return x.astype(float)


def pilot(x):
    rms = lambda y: float(np.sqrt(np.mean(y*y))) if len(y) else None
    return dict(frames=len(x), rate=RATE, channels=2, deltaFrames=len(x)-END,
                fullScaleSamples=int((abs(x) >= 1).sum()), peak=float(abs(x).max()),
                rms=rms(x), finalBeatRms=rms(x[REST:END]), extraRms=rms(x[END:]),
                status="unapproved raw model sketch")


def playback(reference, capture):
    # Align one transport/device delay for the whole file. Never realign individual bars.
    if len(reference) != END + RATE or len(capture) < len(reference)//2:
        raise ValueError("Check fixture length and capture through the complete tail")
    expected = resample_poly(reference, 1, 2)
    mono = capture.mean(axis=1)
    lag = int(np.argmax(correlate(mono, expected, mode="valid")))
    aligned = capture[lag:lag+len(expected)]
    def similarity(start, length):
        window = slice(start, start+length)
        a = expected[window]
        b = aligned[window].mean(axis=1)
        if not a.std() or not b.std():
            return 0.0
        return float(np.corrcoef(a, b)[0, 1])
    first = similarity(0, 2400)
    boundary = similarity(BAR7//2, 24000)
    overall = similarity(0, len(expected))
    rest = float(abs(aligned[(REST+1)//2:]).max())
    return dict(captureRate=24000, lagFrames=lag, first100ms=first, bar7Second=boundary,
                overall=overall, restAndTailPeak=rest,
                matched=min(first, boundary, overall) > .99 and rest < 1e-4)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("wav", type=Path)
    parser.add_argument("--capture", type=Path)
    args = parser.parse_args()
    if args.capture:
        result = playback(read(args.wav, RATE, 1), read(args.capture, 24000, 2))
    else:
        result = pilot(read(args.wav, RATE, 2))
    print(json.dumps(result, indent=2, allow_nan=False))
    if result.get("matched") is False:
        raise SystemExit(1)

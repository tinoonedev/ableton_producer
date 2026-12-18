"""Local synthetic fixture and read-back checks. All times are absolute frames."""
import json
import sys
import warnings
from pathlib import Path

import numpy as np
import pyloudnorm as pyln
from scipy.io import wavfile

RATE = 48000
METER = pyln.Meter(RATE)


def inspect(path, frames, landmarks=()):
    with warnings.catch_warnings():
        warnings.simplefilter("error")
        rate, samples = wavfile.read(path)
    if rate != RATE or len(samples) != frames or samples.ndim != 1:
        raise ValueError(f"{path}: expected mono {RATE} Hz, {frames} frames")
    if samples.dtype.kind == "i":
        samples = samples.astype(float) / (2 ** (samples.dtype.itemsize * 8 - 1))
    elif samples.dtype.kind != "f":
        raise ValueError(f"{path}: unsupported sample format")
    invalid = int(np.count_nonzero(~np.isfinite(samples)))
    if invalid:
        raise ValueError(f"{path}: {invalid} invalid samples")
    peak = float(np.max(np.abs(samples)))
    if peak >= 1 or peak < 1e-7:
        raise ValueError(f"{path}: overload or silence, peak {peak}")
    for index in landmarks:
        if not samples[index] or (index and samples[index - 1]):
            raise ValueError(f"{path}: misaligned impulse at frame {index}")
    return samples.astype(float), dict(sampleRate=rate, channels=1, frames=frames,
        peak=peak, dc=float(samples.mean()), silent=False, invalid=invalid,
        landmarks=list(landmarks))


def save(name, signal, landmarks=()):
    with Path(name).open("xb") as f:
        wavfile.write(f, RATE, signal.astype("float32"))
    return inspect(name, len(signal), landmarks)


def synth(events, frames):
    out = np.zeros(frames)
    for event in events:
        start, end = event["start"], event["end"]
        t = np.arange(end - start) / RATE
        freq = 440 * 2 ** ((event["pitch"] - 69) / 12)
        phase = 2 * np.pi * freq * t
        if event["role"] == "drums":
            wave = .18 * np.cos(phase) * np.exp(-32*t)
        elif event["role"] == "guitar":
            wave = .075 * (np.cos(phase) + .5*np.cos(1.5*phase)) * np.exp(-4*t)
        else:
            wave = .115 * (np.cos(phase) + .24*np.cos(2*phase)) * np.exp(-.9*t)
        out[start:end] += wave * np.minimum(1, (len(t)-np.arange(len(t))) / 480)
    return out


def loudness(samples):
    value = METER.integrated_loudness(samples)
    if not np.isfinite(value):
        raise ValueError("No reliable integrated loudness")
    return float(value)


def run(job):
    frames = job["frames"]
    report = {}
    if job["mode"] == "source":
        for role, events in job["tracks"].items():
            _, report[role] = save(role+".wav", synth(events, frames), [e["start"] for e in events])
        return report
    original = np.zeros(frames)
    for path in job["sources"]:
        source, report[Path(path).stem] = inspect(path, frames, job["landmarks"])
        original += source
    mixes = {"original": original}
    for key, events in job["tracks"].items():
        bass, report[key] = save(key+".wav", synth(events, frames), [e["start"] for e in events])
        mixes[key] = original + bass
    levels = {k: loudness(x) for k, x in mixes.items()}
    target = min(levels.values())
    for key, mix in mixes.items():
        gain = target - levels[key]
        preview, info = save("preview-"+key+".wav", mix * 10**(gain/20))
        measured = loudness(preview)
        if abs(measured - target) > .25:
            raise ValueError("Unmatched previews")
        report["preview-"+key] = dict(info, gain=gain, lufs=measured, rawLufs=levels[key])
    return report


if __name__ == "__main__":
    try:
        print(json.dumps(run(json.load(sys.stdin)), allow_nan=False))
    except Exception as error:
        sys.exit(f"Audio check failed: {error}. Inspect the fixture and retry.")

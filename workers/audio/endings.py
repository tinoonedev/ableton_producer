"""T05. Compare the measured electric bass print with the fixed lab backing."""
import json
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile

from worker import RATE, inspect, loudness

KEYS = ("original", "A", "B", "C")
BASS_DB = -10


def frame(beat):
    return round(beat * 60 * RATE / 110)


WINDOW = frame(32) + RATE


def write(path, x):
    if not np.isfinite(x).all() or np.max(abs(x)) >= 1:
        raise ValueError(f"{path}: invalid samples or overload")
    with Path(path).open("xb") as f:
        wavfile.write(f, RATE, x.astype("float32"))
    rate, saved = wavfile.read(path)
    if rate != RATE or not np.array_equal(saved, x.astype("float32")):
        raise ValueError(f"{path}: WAV readback mismatch")
    return saved.astype(float)


def check_bass(y, key):
    # Check every expected attack against the sampled rack's fundamental.
    pitches = [38, 34, 41, 36, 38, 34, 41, 36]
    if key == "B":
        pitches[-1] = 40
    if key == "C":
        pitches.pop()
        if np.max(abs(y[frame(28):])) > .0001:
            raise ValueError("Withdrawal has audio in bar eight")
    for bar, pitch in enumerate(pitches):
        for beat in ([0, 2] if bar < 6 or key == "original" else [0]):
            start = frame(bar*4 + beat)
            attack = y[start:start+2400]
            if abs(attack).max() < .01:
                raise ValueError(f"{key}: missing attack in bar {bar+1}")
            segment = y[start+2400:start+14400].mean(axis=1)
            spectrum = abs(np.fft.rfft(segment * np.hanning(len(segment)), RATE))
            hz = round(440 * 2**((pitch-69)/12))
            if spectrum[hz] < .05 * spectrum.max() or spectrum.max() < 1:
                raise ValueError(f"{key}: check pitch in bar {bar+1}")
    if np.sqrt(np.mean(y[frame(31):frame(32)]**2)) > .001:
        raise ValueError(f"{key}: bass release covers the vocal gap")


def mix(bass, backing):
    if bass.shape != (frame(144), 2) or not np.isfinite(bass).all() or abs(bass).max() >= 1:
        raise ValueError("Expected 36 bars of clean stereo bass at 110 BPM")
    if backing.shape != (WINDOW,) or np.any(backing[frame(31):]):
        raise ValueError("Check backing length and final beat")
    mixes = {}
    bed = np.zeros(len(bass))
    for i, key in enumerate(KEYS):
        start = frame(36*i)
        y = bass[start:start+WINDOW]
        check_bass(y, key)
        bed[start:start+WINDOW] = backing
        mixes[key] = y * 10**(BASS_DB/20) + backing[:, None]
    return bed, mixes


def run(job):
    rate, bass = wavfile.read(job["print"])
    if rate != RATE or bass.dtype != np.int32:
        raise ValueError("Expected 48 kHz Live PCM print (24-bit decoded to int32)")
    backing = sum(inspect(job[role], WINDOW, [0, frame(24)])[0] for role in ("guitar", "drums"))
    bed, mixes = mix(bass.astype(float)/2**31, backing)
    write("backing.wav", bed)
    levels = {k: loudness(x) for k, x in mixes.items()}
    report = {}
    for key, x in mixes.items():
        gain = min(levels.values()) - levels[key]
        saved = write(key+".wav", x * 10**(gain/20))
        measured = loudness(saved)
        if abs(measured-min(levels.values())) > .25:
            raise ValueError("Unmatched previews")
        report[key] = dict(gainDb=gain, lufs=measured, peak=float(abs(saved).max()),
                           restRms=float(np.mean(saved[frame(31):frame(32)]**2)**.5))
    return dict(bassDb=BASS_DB, frames=WINDOW, sampleRate=RATE, measurements=report)


if __name__ == "__main__":
    print(json.dumps(run(json.load(sys.stdin)), allow_nan=False))

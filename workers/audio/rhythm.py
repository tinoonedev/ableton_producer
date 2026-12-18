"""Render T06 using the local Core Library and the archived T05 performance."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile

import numpy as np
from scipy.io import wavfile

from endings import RATE, WINDOW, KEYS, BASS_DB, frame, check_bass, write
from worker import inspect, loudness

LIBRARY = Path("/Applications/Ableton Live 12 Suite.app/Contents/App-Resources/Core Library/Samples/One Shots/Drums")
KIT = {
    36: ("Kick/Kick Felt Soft Dry Session.aif", .24),
    38: ("Snare/Snare Stick Hit Medium Dry Session.aif", .18),
    42: ("Hihat/Hihat Closed Acoustic Room.aif", .065),
}


def samples():
    kit, records = {}, {}
    with tempfile.TemporaryDirectory() as temp:
        for pitch, (name, level) in KIT.items():
            src = LIBRARY / name
            dst = Path(temp) / f"{pitch}.wav"
            subprocess.run(["/usr/bin/afconvert", "-f", "WAVE", "-d", "LEI24@48000", src, dst],
                           check=True, stdout=sys.stderr)
            rate, x = wavfile.read(dst)
            if rate != RATE or x.ndim != 2 or x.shape[1] != 2 or not x.any():
                raise ValueError(f"Check Core Library sample {src}")
            x = x.astype(float)
            kit[pitch] = x * level / abs(x).max()
            records[pitch] = dict(sample=name, peakAtVelocity90=level,
                                  sha256=hashlib.sha256(src.read_bytes()).hexdigest())
    return kit, records


def drums(notes, kit):
    out = np.zeros((WINDOW, 2))
    for n in notes:
        if n["tick"] < 0 or n["tick"] + n["duration"] > 29760 or n["channel"] != 9:
            raise ValueError("Check GM channel or final beat")
        start = frame(n["tick"]/960)
        hit = kit[n["pitch"]]
        out[start:start+len(hit)] += hit * (n["velocity"]/90)
    return out


def bass_parts(print_path):
    rate, x = wavfile.read(print_path)
    if rate != RATE or x.dtype != np.int32 or x.shape != (frame(144), 2):
        raise ValueError("Expected the T05 36-bar stereo print")
    parts = {}
    for i, key in enumerate(KEYS):
        start = frame(36*i)
        y = x[start:start+WINDOW].astype(float) * 10**(BASS_DB/20) / 2**31
        check_bass(y, key)
        cut = frame(24)
        if abs(y[cut-480:cut]).max() > .0001:
            raise ValueError("Bass is still ringing at the edit")
        # Replace only the quiet-boundary prefix. Keep the original Live print intact.
        if i:
            y[:cut] = parts["original"][:cut]
        parts[key] = y
    return parts


def run(job):
    kit, records = samples()
    guitar = inspect(job["guitar"], WINDOW, [0, frame(24)])[0][:, None]
    bass = bass_parts(job["bass"])
    parts = {k: drums(ns, kit) for k, ns in job["kits"].items()}
    mixes = {p["id"]: guitar + bass[p["bass"]] + parts[p["drums"]] for p in job["pairings"]}
    levels = {k:loudness(x) for k, x in mixes.items()}
    report = {}
    for key, x in mixes.items():
        if not np.array_equal(x[:frame(24)], mixes["reference"][:frame(24)]):
            raise ValueError("Earlier audio changed")
        gain = min(levels.values()) - levels[key]
        saved = write(key+".wav", x * 10**(gain/20))
        measured = loudness(saved)
        rest = float(np.sqrt(np.mean(saved[frame(31):frame(32)]**2)))
        if abs(measured-min(levels.values())) > .25 or rest > .001:
            raise ValueError(f"Check {key} loudness or release")
        report[key] = dict(gainDb=gain, lufs=measured, restRms=rest, peak=float(abs(saved).max()))
    for role, order in job["orders"].items():
        clips = [wavfile.read(k+".wav")[1][frame(20):] for k in order]
        write("compare-"+role+".wav", np.concatenate(clips))
    return dict(measurements=report, samples=records, excerptFrames=WINDOW-frame(20),
                bassDb=BASS_DB, sampleRate=RATE, frames=WINDOW)


if __name__ == "__main__":
    print(json.dumps(run(json.load(sys.stdin)), allow_nan=False))

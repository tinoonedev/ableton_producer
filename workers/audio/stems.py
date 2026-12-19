"""Rebuild individual T09 tracks from their sources and check the saved sums."""
import json
from pathlib import Path
import sys

import numpy as np
from scipy.io import wavfile

from arrangement import BEATS, VERSE, add_drums
from endings import RATE, frame, write
from rhythm import bass_parts, samples
from voice import play

FRAMES = frame(BEATS) + RATE


def verse_notes(notes):
    # T07 rounded against its own origin before insertion into the full song.
    start, stop = 16*960, 48*960
    local = []
    for n in notes:
        a, b = n["startTick"], n["endTickExclusive"]
        if a < stop and b > start:
            if a < start or b > stop:
                raise ValueError("Note crosses the archived verse boundary")
            local.append(dict(n, startTick=a-start, endTickExclusive=b-start))
    return local


def residual(mix, path):
    rate, reference = wavfile.read(path)
    if rate != RATE or reference.dtype != np.float32 or reference.shape != mix.shape:
        raise ValueError(f"Wrong reference format or length: {path}")
    error = float(np.max(np.abs(mix-reference)))
    if not np.isfinite(error) or error > 1e-7:
        raise ValueError(f"Reconstruction failed for {path}: {error}")
    return error


def render(role, notes, kit, print_path):
    local = verse_notes(notes)
    if role == "drums":
        track = np.zeros((FRAMES, 2))
        section = np.zeros((frame(32)+RATE, 2))
        add_drums(track, notes, kit)
        add_drums(section, local, kit)
    else:
        voice = "keys" if role == "space" else role
        track = play(notes, voice, BEATS)
        section = bass_parts(print_path)["original"] if role == "bass" else play(local, voice)
    track[VERSE] = section[:frame(32)]
    if not track.any():
        raise ValueError(f"Silent track: {role}")
    return write(role+".wav", track)


def run(job):
    kit, records = samples()
    folder = Path(job["mixes"])
    if json.loads((folder/"qc.json").read_text())["samples"] != {str(k): v for k, v in records.items()}:
        raise ValueError("Core Library kit differs from T09")
    peaks, errors = {}, {}

    def save(role):
        x = render(role, job["parts"][role], kit, job["bass"])
        peaks[role] = float(np.max(np.abs(x)))
        return x

    rhythm = save("bass") + save("drums")
    guide = save("guide")
    for piano in ("keys", "space"):
        mix = rhythm + save(piano)
        errors["backing-"+piano] = residual(mix, folder/f"backing-{piano}.wav")
        errors[piano] = residual(mix+guide, folder/f"{piano}.wav")
    return dict(sampleRate=RATE, frames=FRAMES, tailFrames=RATE, peak=peaks, maxAbsoluteError=errors)


if __name__ == "__main__":
    print(json.dumps(run(json.load(sys.stdin)), allow_nan=False))

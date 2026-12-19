"""One-player comparisons in the last chorus of Fui yo."""
import json
from pathlib import Path
import sys
import numpy as np
from scipy.io import wavfile

from arrangement import BEATS, VERSE, add_drums
from endings import RATE, frame, write
from rhythm import samples
from stems import FRAMES
from voice import play
from worker import loudness

WINDOW = slice(frame(152), frame(168))


def difference(original, take, start, end):
    changed = np.flatnonzero(np.any(original != take, axis=1))
    if not len(changed) or changed[0] < start or changed[-1] >= end:
        raise ValueError("Missing or out-of-range player edit")
    return [int(changed[0]), int(changed[-1])+1]


def read(folder, role):
    rate, x = wavfile.read(folder/(role+".wav"), mmap=True)
    if rate != RATE or x.dtype != np.float32 or x.shape != (FRAMES, 2):
        raise ValueError("Check stem format for "+role)
    if not np.isfinite(x).all() or not x.any():
        raise ValueError("Invalid stem "+role)
    return x


def run(job):
    folder = Path(job["folder"])
    kit, records = samples()
    sources = {k: read(folder, k) for k in ("bass", "drums", "space", "guide")}
    common = sources["space"][WINDOW].astype(float) + sources["guide"][WINDOW]
    results = {}
    for role, fixed in (("bass", "drums"), ("drums", "bass")):
        original = sources[role]
        bed = common + sources[fixed][WINDOW]
        clips = [bed+original[WINDOW]]
        edits = {}
        for label in job["orders"][role]:
            notes = job["parts"][role][label]
            if role == "bass":
                track = play(notes, "bass", BEATS)
                start, stop = frame(158), frame(159.5)
            else:
                track = np.zeros((FRAMES, 2))
                add_drums(track, notes, kit)
                start, stop = frame(157.5), frame(158.5)+len(kit[36])
            track[VERSE] = original[VERSE]
            saved = write(role+"-"+label+".wav", track)
            edits[label] = difference(original, saved, start, stop)
            clips.append(bed+saved[WINDOW])
        compare = write("compare-"+role+".wav", np.concatenate(clips))
        levels = [loudness(part) for part in np.split(compare, 4)]
        if max(levels)-min(levels) > .5:
            raise ValueError("Unmatched "+role+" excerpts")
        results[role] = dict(changes=edits, lufs=levels, fixed=fixed)
    return dict(sampleRate=RATE, frames=FRAMES, excerptFrames=WINDOW.stop-WINDOW.start,
                gainDb=0, comparisons=results, samples=records)


if __name__ == "__main__":
    print(json.dumps(run(json.load(sys.stdin)), allow_nan=False))

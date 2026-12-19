"""Render both T09 bridges at unity, retaining the archived T07 verse."""
import json
import sys
import numpy as np
from scipy.io import wavfile

from endings import RATE, WINDOW, frame, write
from rhythm import samples
from voice import play
from worker import loudness

BEATS = 176
VERSE = slice(frame(16), frame(48))
EDIT = slice(frame(126), frame(128))
EXCERPT = slice(frame(112), frame(136))


def verse(path):
    rate, x = wavfile.read(path)
    if rate != RATE or x.dtype != np.float32 or x.shape != (WINDOW, 2) or not x.any():
        raise ValueError("Check archived T07 verse")
    return x[:frame(32)]


def verify(a, b, original):
    if not np.array_equal(a[VERSE], original):
        raise ValueError("Verse differs from T07")
    if not (np.array_equal(a[:EDIT.start], b[:EDIT.start]) and
            np.array_equal(a[EDIT.stop:], b[EDIT.stop:]) and
            not np.array_equal(a[EDIT], b[EDIT])):
        raise ValueError("Missing or misplaced bridge change")
    levels = [loudness(x) for x in (a, b)]
    if abs(levels[0]-levels[1]) > .5:
        raise ValueError("Unmatched arrangement levels")
    return levels


def add_drums(out, notes, kit):
    for n in notes:
        start = frame(n["startTick"]/960)
        hit = kit[n["pitch"]]
        out[start:start+len(hit)] += hit * (n["velocity"]/90)


def run(job):
    parts = job["parts"]
    original = verse(job["verse"])
    backing = verse(job["backing"])
    kit, records = samples()
    bed = play(parts["bass"], "bass", BEATS)
    add_drums(bed, parts["drums"], kit)
    lead = play(parts["guide"], "guide", BEATS)
    mixes, beds = {}, {}
    for key in ("keys", "space"):
        track = bed + play(parts[key], "keys", BEATS)
        mix = track + lead
        track[VERSE] = backing
        mix[VERSE] = original
        beds[key] = write("backing-"+key+".wav", track)
        mixes[key] = write(key+".wav", mix)
    full = verify(mixes["keys"], mixes["space"], original)
    guide_free = verify(beds["keys"], beds["space"], backing)
    clips = [mixes[k][EXCERPT] for k in job["order"]]
    levels = [loudness(x) for x in clips]
    if abs(levels[0]-levels[1]) > .5:
        raise ValueError("Unmatched bridge excerpts")
    write("compare.wav", np.concatenate([clips[0], np.zeros((RATE, 2)), clips[1]]))
    return dict(frames=len(bed), sampleRate=RATE, gainDb=0, fullLufs=full, backingLufs=guide_free,
                excerptLufs=levels, secondFrame=len(clips[0])+RATE, samples=records,
                editFrames=[EDIT.start, EDIT.stop], verseFrames=[VERSE.start, VERSE.stop])


if __name__ == "__main__":
    print(json.dumps(run(json.load(sys.stdin)), allow_nan=False))

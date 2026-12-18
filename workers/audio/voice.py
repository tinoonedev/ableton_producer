"""T07 instrumental cues. Keep identical performances outside each edit."""
import json
import sys
import numpy as np

from endings import RATE, WINDOW, frame, write
from rhythm import samples, drums, bass_parts
from worker import loudness


def play(notes, role, beats=32):
    if role not in ("bass", "guide", "keys"):
        raise ValueError("Unknown instrument")
    out = np.zeros((frame(beats) + RATE, 2))
    for n in notes:
        start, stop = (frame(n[k]/960) for k in ("startTick", "endTickExclusive"))
        if not 0 <= start < stop <= frame(beats):
            raise ValueError("Invalid score window")
        t = np.arange(stop-start)/RATE
        freq = 440 * 2**((n["pitch"]-69)/12)
        phase = 2*np.pi*freq*t
        if role == "bass":
            tone = np.sin(phase)+.44*np.sin(2*phase)+.22*np.sin(3*phase)*np.exp(-5*t)
            tone *= .12*(1-np.exp(-300*t))*np.exp(-2*t)
            pan = 0
        elif role == "guide":
            # Rounded reed with delayed vibrato on sustained vowels.
            phase += .19*np.sin(2*np.pi*5*t)*np.clip((t-.18)*4, 0, 1)
            tone = np.sin(phase)+.22*np.sin(2*phase)+.28*np.sin(3*phase)+.07*np.sin(5*phase)
            tone *= .112*(1-np.exp(-105*t))*(.8+.2*np.exp(-4*t))
            pan = 0
        else:
            tone = np.sin(phase)+.36*np.sin(2.003*phase)*np.exp(-5*t)+.12*np.sin(3*phase)
            tone *= .075*(1-np.exp(-320*t))*np.exp(-1.6*t)
            pan = (n["pitch"]-69)*.045
        tone *= n["velocity"]/80 * np.minimum(1, t[::-1]/.055)
        out[start:stop] += tone[:, None]*[1-pan, 1+pan]
    return out


def compare(a, b, start, stop):
    changed = np.flatnonzero(np.any(a != b, axis=1))
    if not len(changed) or changed[0] < start or changed[-1] >= stop:
        raise ValueError("Missing or out-of-bounds audio change")
    levels = [loudness(x[frame(16):]) for x in (a, b)]
    if abs(levels[0]-levels[1]) > .5:
        raise ValueError("Unmatched excerpts")
    return dict(first=int(changed[0]), last=int(changed[-1]), excerptLufs=levels)


def run(job):
    bass = bass_parts(job["bass"])["original"]
    kit, records = samples()
    rhythm = drums(job["drums"], kit) + bass
    parts = job["parts"]
    backing = {k:rhythm+play(parts[k], "keys") for k in ("major", "minor")}
    guide, late = (play(parts[k], "guide") for k in ("guide", "late"))
    rest = float(np.sqrt(np.mean(rhythm[frame(31):frame(32)]**2)))
    if rest > .001:
        raise ValueError("Check backing on final beat")
    tracks = {"backing-major":backing["major"], "backing-minor":backing["minor"],
              "reference":backing["major"]+guide, "harmony":backing["minor"]+guide,
              "phrasing":backing["major"]+late}
    saved = {k:write(k+".wav", v) for k, v in tracks.items()}
    levels = {k:loudness(x) for k, x in saved.items()}
    if max(levels.values())-min(levels.values()) > 10:
        raise ValueError("Check guide balance")
    changes = {}
    for key, (start, stop) in {"harmony":(24.025, 26.6875), "phrasing":(29, 30.875)}.items():
        order = job["orders"][key]
        a, b = [saved[k] for k in order]
        changes[key] = compare(a, b, frame(start), frame(stop))
        if abs(levels[key]-levels["reference"]) > .5:
            raise ValueError("Unmatched full mixes")
        write("compare-"+key+".wav", np.concatenate([a[frame(16):], b[frame(16):]]))
    return dict(samples=records, changes=changes, lufs=levels, gainDb=0, restRms=rest,
                frames=WINDOW, excerptFrames=WINDOW-frame(16), sampleRate=RATE)


if __name__ == "__main__":
    print(json.dumps(run(json.load(sys.stdin)), allow_nan=False))

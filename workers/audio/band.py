"""Deterministic rehearsal sketches. Keep all note boundaries at the supplied frames."""
import json
import sys

import numpy as np

from worker import RATE, loudness, save


def mix(events, frames):
    out = np.zeros(frames)
    for note in events:
        start, end = note["start"], note["end"]
        pitch = note["pitch"]
        if not 0 <= start < end <= frames:
            raise ValueError("Note outside preview")
        if note.get("oneShot") and note["role"] == "drums":
            # GM note-offs end the trigger. Give the drum its own decay.
            tail = .95 if pitch in (46, 49, 51, 53, 55, 57) else .28
            end = min(frames, start + round(RATE*tail))
        t = np.arange(end-start)/RATE
        phase = 2*np.pi*440*2**((pitch-69)/12)*t
        if note.get("curve"):
            ticks, offsets = zip(*note["curve"])
            semitones = np.interp(np.arange(len(t)), ticks, offsets)
            frequency = 440*2**((pitch-69+semitones)/12)
            phase = 2*np.pi/RATE*np.cumsum(np.r_[0, frequency[:-1]])
        if note["role"] == "drums":
            # Seed by event so removing a hit doesn't change later hits.
            noise = np.random.default_rng(start*128+pitch).uniform(-1, 1, len(t))
            if pitch in (35, 36):
                signal = .32*np.sin(2*np.pi*51*t + 7*(1-np.exp(-90*t)))*np.exp(-22*t)
            elif pitch in (38, 40):
                signal = (.18*np.sin(2*np.pi*185*t)+.21*noise)*np.exp(-28*t)
            elif note.get("oneShot") and pitch in (41, 43, 45, 47, 48, 50):
                tone = 85*2**((pitch-41)/12)
                signal = .22*np.sin(2*np.pi*tone*t + 3*(1-np.exp(-55*t)))*np.exp(-15*t)
            elif note.get("oneShot") and pitch in (46, 49, 51, 53, 55, 57):
                signal = .042*np.diff(noise, prepend=0)*np.exp(-6*t)
            else:
                signal = .08*np.diff(noise, prepend=0)*np.exp(-65*t)
        elif note["role"] == "bass":
            signal = .19*(np.sin(phase)+.35*np.sin(phase*2)+.18*np.sin(phase*3))*np.exp(-1.5*t)
        else:
            signal = .095*sum(np.sin(k*phase)*np.exp(-2*k*t)/k for k in range(1, 7))
        if note.get("palm"):
            signal *= np.exp(-24*t)
        envelope = np.minimum(1, np.minimum(t*1500, (len(t)/RATE-t)*120))
        out[start:end] += signal * envelope * note["velocity"]/100
    return out


def run(job):
    raw = {}
    labels = ("pocket", "hook", "melodic") if job.get("forge") else ("A", "B")
    for label in labels:
        samples, _ = save(label+"-raw.wav", mix(job[label], job["frames"]))
        raw[label] = loudness(samples)
    report = {}
    for label, level in raw.items():
        gain = min(raw.values())-level
        audio = mix(job[label], job["frames"])
        preview, info = save(label+".wav", audio*10**(gain/20))
        measured = loudness(preview)
        if abs(measured-min(raw.values())) > .25:
            raise ValueError("Unmatched previews")
        report[label] = dict(info, gain=gain, lufs=measured, rawLufs=level)
    return report


if __name__ == "__main__":
    try:
        print(json.dumps(run(json.load(sys.stdin)), allow_nan=False))
    except Exception as error:
        sys.exit(f"Band preview failed: {error}")

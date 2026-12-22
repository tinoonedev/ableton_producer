"""Render dry, matched pitch guides with the rehearsal synth."""
import json
import sys

from band import mix
from worker import loudness, save


def render(job):
    frames = job["frames"]
    takes = job["takes"]
    levels = [loudness(mix(notes, frames)) for notes in takes]
    target = min(levels)
    report = []
    for index, notes in enumerate(takes):
        gain = target - levels[index]
        samples, info = save(f"guide-{index}.wav", mix(notes, frames)*10**(gain/20))
        measured = loudness(samples)
        if abs(measured-target) > .25:
            raise ValueError("Unmatched guitar guides")
        report.append(dict(info, gain=gain, lufs=measured))
    return report


if __name__ == "__main__":
    try:
        print(json.dumps(render(json.load(sys.stdin)), allow_nan=False))
    except Exception as error:
        sys.exit(f"Guitar guide failed: {error}")

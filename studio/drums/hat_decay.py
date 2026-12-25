"""Read-only decay comparison for aligned kit WAVs and a dedicated hat lane."""
import argparse
import csv
import sys

import mido
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt


def energy(path):
    rate, samples = wavfile.read(path)
    if rate < 32000 or samples.ndim not in (1, 2) or samples.dtype.kind not in 'fi':
        raise ValueError('Use signed PCM or float WAV at 32 kHz or higher')
    x = samples.reshape(len(samples), -1).astype(float)
    if samples.dtype.kind == 'i':
        x /= 2 ** (8 * samples.itemsize - 1)
    if not np.isfinite(x).all() or not np.any(x):
        raise ValueError('Silent or invalid WAV')
    sos = butter(3, [6400, 15500], fs=rate, btype='bandpass', output='sos')
    return rate, np.mean(sosfilt(sos, x, axis=0)**2, axis=1)


def classify(mid, tail):
    if mid <= -4 and tail - mid >= 4:
        return 'dip-return'
    return 'short' if tail <= -5 else 'long' if tail >= 5 else 'within'


def review(midi, reference, candidate, lane='Hi-Hat'):
    song = mido.MidiFile(midi)
    if song.type == 2 or sum(t.name == lane for t in song.tracks) != 1:
        raise ValueError('Provide one uniquely named hat track on a shared clock')
    hats = []
    # Mark the lane on this in-memory copy before merging conductor tempo changes.
    for track in song.tracks:
        for msg in track:
            if msg.type == 'note_on':
                msg.channel = int(track.name == lane)
    time = 0
    others = []
    for msg in song:
        time += msg.time
        if msg.type == 'note_on' and msg.velocity:
            if msg.channel:
                hats.append((time, msg.note))
            else:
                others.append((time, msg.note))
    if not hats:
        raise ValueError('Empty hat lane')
    rate, ref = energy(reference)
    rate2, take = energy(candidate)
    if abs(len(ref)/rate - len(take)/rate2) > 1e-7 or hats[-1][0] >= len(ref)/rate:
        raise ValueError('Align the WAV clocks, lengths and MIDI origin first')
    for i, (t, key) in enumerate(hats):
        flags = set()
        if i+1 < len(hats) and hats[i+1][0]-t < .32:
            flags.add('next-hat')
        for start, note in others:
            if -.9 < start-t < .32 and note in (49, 57):
                flags.add('crash')
            if -.06 <= start-t < .32:
                flags.add('other-hit')
        if t+.32 > len(ref)/rate:
            yield round(t, 5), key, '', '', 'incomplete', 'end'
            continue
        levels = np.array([[10*np.log10(1e-13+np.mean(x[round((t+a)*sr):round((t+b)*sr)]))
                            for a,b in ((0,.06),(.07,.145),(.24,.32))] for sr,x in ((rate,ref),(rate2,take))])
        if levels.min() < -75:
            flags.add('quiet')
        attack, body, end = levels[1]-levels[0]
        mid, tail = body-attack, end-attack
        yield round(t, 5), key, round(mid, 2), round(tail, 2), classify(mid, tail), '|'.join(sorted(flags))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('midi', 'reference', 'candidate'):
        parser.add_argument(name)
    parser.add_argument('--lane', default='Hi-Hat')
    args = parser.parse_args()
    rows = list(review(**vars(args)))
    writer = csv.writer(sys.stdout)
    writer.writerow(['seconds','key','mid_delta_db','tail_delta_db','cue','caution'])
    writer.writerows(rows)

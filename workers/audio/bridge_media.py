"""Inspect a single in-memory take. Never open the source project or modify media."""
import io
import json
import sys
import warnings
import mido
import numpy as np
import pyloudnorm as pyln
from scipy.io import wavfile


def measure(data, frames, tail):
    if data[:4] != b'RIFF' or int.from_bytes(data[4:8], 'little') + 8 != len(data):
        raise ValueError('Invalid or truncated RIFF')
    with warnings.catch_warnings():
        warnings.simplefilter('error')
        rate, audio = wavfile.read(io.BytesIO(data))
    if rate != 48000 or len(audio) != frames + tail or audio.ndim > 2:
        raise ValueError(f'Expected 48 kHz, {frames} frames plus {tail} tail')
    channels = 1 if audio.ndim == 1 else audio.shape[1]
    if channels not in (1, 2) or audio.dtype.kind not in 'if':
        raise ValueError('Expected mono/stereo PCM or float')
    scale = 2 ** (8 * audio.itemsize - 1) if audio.dtype.kind == 'i' else 1
    audio = audio.astype(float) / scale
    peak = float(np.max(np.abs(audio)))
    if not 0 < peak < 1:
        raise ValueError('Silence, invalid sample or overload')
    loudness = pyln.Meter(rate).integrated_loudness(audio[:frames])
    if not np.isfinite(loudness):
        raise ValueError('Unmeasurable musical window')
    return dict(sampleRate=rate, frames=len(audio), channels=channels, tailFrames=tail,
                peak=peak, lufs=float(loudness))


def notes(data, end, rest):
    midi = mido.MidiFile(file=io.BytesIO(data))
    if midi.type == 2 or midi.ticks_per_beat <= 0:
        raise ValueError('Use synchronous PPQ MIDI')
    active, events = {}, []
    tick = 0
    for msg in midi.merged_track:
        tick += msg.time
        at = round(tick * 960 / midi.ticks_per_beat)
        if msg.is_meta:
            continue
        if at > end or msg.type == 'sysex':
            raise ValueError('Unexpected MIDI event or duration')
        if msg.type not in ('note_on', 'note_off'):
            if msg.type not in ('pitchwheel', 'control_change', 'aftertouch', 'polytouch') or at >= end:
                raise ValueError('Unsupported or out-of-range controller')
            event = msg.dict()
            event.pop('time')
            events.append(dict(**event, startTick=at, endTickExclusive=at + 1))
            continue
        key = msg.channel, msg.note
        if msg.type == 'note_on' and msg.velocity:
            if key in active:
                raise ValueError('Ambiguous overlapping MIDI note')
            active[key] = at, msg.velocity
        else:
            if key not in active:
                raise ValueError('Unpaired note off')
            start, velocity = active.pop(key)
            if not start < at <= rest:
                raise ValueError('Note crosses final rest or has zero length')
            events.append(dict(channel=msg.channel, note=msg.note, velocity=velocity,
                               startTick=start, endTickExclusive=at))
    if active or not any('note' in e for e in events):
        raise ValueError('Stuck notes or no MIDI notes')
    return events


if __name__ == '__main__':
    try:
        mode, length, extra = sys.argv[1:]
        data = sys.stdin.buffer.read()
        if mode == 'native':
            from listening import decode
            rate, samples = decode(data)
            if not np.any(samples):
                raise ValueError('Silent native return')
            result = dict(frames=len(samples), sampleRate=rate, channels=samples.shape[1])
        else:
            result = (measure if mode == 'wav' else notes)(data, int(length), int(extra))
        print(json.dumps(result, allow_nan=False))
    except Exception as error:
        sys.exit(f'Invalid bridge media: {error}')

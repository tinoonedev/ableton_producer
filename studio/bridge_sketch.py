"""Write original MIDI sketches to a new private directory. Use the project venv."""
from pathlib import Path
import sys
import mido


def save(folder, name, events, channel):
    midi = mido.MidiFile(type=0, ticks_per_beat=960)
    t = midi.add_track()
    t.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(110)))
    t.append(mido.MetaMessage('time_signature', numerator=4, denominator=4))
    last = 0
    for tick, vel, pitch in sorted(events):
        t.append(mido.Message('note_on' if vel else 'note_off', note=pitch,
                              velocity=vel, channel=channel, time=tick-last))
        last = tick
    t.append(mido.MetaMessage('end_of_track', time=30720-last))
    with (folder / (name + '.mid')).open('xb') as f:
        midi.save(file=f)


def sketch(folder):
    folder.mkdir(mode=0o700, exist_ok=False)
    drums, guitar, bass = [], [], []
    chords = [(50, 53, 60, 64), (46, 53, 57, 62), (48, 53, 57, 60), (48, 55, 62, 64)]
    for bar in range(8):
        def hit(track, pos, pitch, velocity, length):
            start = bar * 3840 + pos
            stop = min(start + length, 29760)
            if start < stop:
                track.extend([(start, velocity, pitch), (stop, 0, pitch)])
        for i in range(8):
            hit(drums, i * 480 + (13 if i % 2 else 0), 42, [83, 52, 72, 48][i % 4], 94)
        for pos in (0, 1450, 1920) if bar % 2 == 0 else (0, 1914, 2640):
            hit(drums, pos, 36, 108 if not pos else 93, 155)
        for pos in (979, 2897):
            hit(drums, pos, 38, 106, 130)
        if bar in (1, 5):
            hit(drums, 2406, 38, 39, 73)
        root = [38, 34, 29, 36][bar % 4]
        hit(bass, 5, root, 99, 1200)
        hit(bass, 1920, root, 87, 642)
        if bar % 2:
            hit(bass, 2640, root + 7, 76, 344)
        if bar == 6:
            hit(bass, 3360, 31, 75, 375)
        for i, pitch in enumerate(chords[bar % 4]):
            hit(guitar, 14*i, pitch, 84-i*5, 1630-i*14)
            if i >= 2:
                hit(guitar, 2390+10*i, pitch, 64-i*3, 590)
    save(folder, 'drums-gm', drums, 9)
    save(folder, 'guitar-guide', guitar, 0)
    save(folder, 'bass-control', bass, 0)


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit('Provide a new directory for the MIDI sketches')
    sketch(Path(sys.argv[1]).expanduser())

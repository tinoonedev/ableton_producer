import io
import unittest
import numpy as np
import mido
from scipy.io import wavfile
from bridge_media import measure, notes


class BridgeTests(unittest.TestCase):
    def test_dimensions_and_silence(self):
        for rate, frames, value in [(44100, 48000, .2), (48000, 47999, .1),
                                    (48000, 48000, 0.), (48000, 48000, 1.)]:
            data = io.BytesIO()
            wavfile.write(data, rate, np.full(frames, value, dtype='float32'))
            with self.assertRaises(ValueError):
                measure(data.getvalue(), 48000, 0)

    def test_notes(self):
        midi = mido.MidiFile(ticks_per_beat=480)
        track = midi.add_track()
        track.append(mido.Message('note_on', note=43))
        def read():
            out = io.BytesIO()
            midi.save(file=out)
            return notes(out.getvalue(), 30720, 29760)
        with self.assertRaises(ValueError):
            read()
        track.append(mido.Message('note_off', note=43, time=480))
        self.assertEqual(read()[0]['endTickExclusive'], 960)
        track[-1].time = 14881
        with self.assertRaises(ValueError):
            read()

    def test_stereo_tail_and_truncation(self):
        data = io.BytesIO()
        x = .25 * np.sin(2 * np.pi * 180 * np.arange(48000) / 48000)
        stereo = np.column_stack((x, -x))
        wavfile.write(data, 48000, np.vstack((stereo, np.zeros((1000, 2)))))
        result = measure(data.getvalue(), 48000, 1000)
        self.assertTrue(np.isfinite(result['lufs']))
        self.assertEqual(result['channels'], 2)
        with self.assertRaises(ValueError):
            measure(data.getvalue()[:-1], 48000, 1000)

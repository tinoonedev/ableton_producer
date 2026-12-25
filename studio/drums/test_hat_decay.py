import tempfile
import unittest
from pathlib import Path

import mido
import numpy as np
from scipy.io import wavfile

from hat_decay import classify, review


class HatDecay(unittest.TestCase):
    def test_cues(self):
        self.assertEqual(classify(-6, 0), 'dip-return')
        self.assertEqual(classify(0, 6), 'long')
        self.assertEqual(classify(-1, 1), 'within')

    def test_same_pitch_and_tempo_map(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            song = mido.MidiFile(ticks_per_beat=960)
            song.add_track().append(mido.MetaMessage('set_tempo', tempo=750000))
            hats = song.add_track('Hi-Hat')
            for tick in (0, 960):
                hats.append(mido.Message('note_on', note=77, time=tick))
            song.add_track('Crash').append(mido.Message('note_on', note=49, time=960))
            song.save(root/'test.mid')
            for rate, name in [(48000,'a'), (44100,'b')]:
                t = np.arange(2*rate)/rate
                x = .2*np.sin(2*np.pi*9000*t)
                if name == 'b':
                    x[(t>.22)&(t<.34)] *= .25
                wavfile.write(root/name, rate, x)
            args = root/'test.mid', root/'a', root/'b'
            first, second = list(review(*args))
            self.assertEqual(first[4], 'short')
            self.assertAlmostEqual(first[3], -12, delta=.1)
            self.assertEqual(second, (.75, 77, 0, 0, 'within', 'crash|other-hit'))
            for data in (np.zeros_like(x), x[:-1]):
                wavfile.write(root/'b', rate, data)
                with self.assertRaises(ValueError):
                    list(review(*args))

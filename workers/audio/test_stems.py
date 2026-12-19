import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
from scipy.io import wavfile

from stems import residual, verse_notes


class StemTests(unittest.TestCase):
    def test_verse_is_relative_to_the_archived_downbeat(self):
        def event(a, b):
            return dict(startTick=a, endTickExclusive=b, pitch=57)
        notes = [event(0, 15360), event(15360, 46080), event(46080, 47000)]
        self.assertEqual(verse_notes(notes), [event(0, 30720)])
        self.assertEqual(notes[1]["startTick"], 15360)
        for a, b in [(15359, 15361), (46079, 46081)]:
            with self.assertRaisesRegex(ValueError, "crosses"):
                verse_notes([event(a, b)])

    def test_reconstruction_checks_each_channel_and_frame(self):
        with TemporaryDirectory() as folder:
            path = Path(folder)/"reference.wav"
            x = np.zeros((4800, 2))
            x[100] = [.3, -.3]
            wavfile.write(path, 48000, x.astype("float32"))
            self.assertLess(residual(x, path), 1e-7)
            for bad in (x[::-1], x[:, ::-1], x[:-1], np.roll(x, 1, axis=0), x*np.nan):
                with self.assertRaises(ValueError):
                    residual(bad, path)
            wavfile.write(path, 44100, x.astype("float32"))
            with self.assertRaises(ValueError):
                residual(x, path)

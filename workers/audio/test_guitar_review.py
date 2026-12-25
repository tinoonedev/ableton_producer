import io
import unittest

import numpy as np
from scipy.io import wavfile

from guitar_review import review


def chord(hz=440,rate=48000,seconds=1):
    t = np.arange(round(seconds*rate))/rate
    a = np.sin(t*2*np.pi*hz)*.2
    file = io.BytesIO()
    wavfile.write(file,rate,np.column_stack((a,-a)).astype('float32'))
    return file.getvalue()


class GuitarReview(unittest.TestCase):
    def test_different_clock_and_stereo_polarity(self):
        a = chord()
        b = chord(rate=44100,seconds=1.5)
        result = review(a,b,chord(330,44100,1.5),120,80)
        self.assertEqual(result['regressions'],2)
        self.assertEqual(result['beats'][1]['tick'],960)
        for beat in result['beats']:
            self.assertEqual(beat['baseline']['dominantMatch'],1)
            self.assertEqual(beat['candidate']['dominantMatch'],0)
            self.assertAlmostEqual(beat['source']['sideDb'],0)

    def test_guard_prints(self):
        with self.assertRaisesRegex(ValueError,'duration'):
            review(chord(),chord(),chord(seconds=.9),120,120)
        with self.assertRaisesRegex(ValueError,'Silent'):
            review(chord(),chord(0),chord(),120,120)

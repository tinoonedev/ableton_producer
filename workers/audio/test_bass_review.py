import io
import unittest

import numpy as np
from scipy.io import wavfile

from bass_review import RATE, review, split_repeats


def tone(rate, duration=1):
    return .2*np.sin(2*np.pi*55*np.arange(round(rate*duration))/rate)


def wav(x, rate=48000):
    buf = io.BytesIO()
    wavfile.write(buf, rate, np.column_stack((x, -x)).astype('float32'))
    return buf.getvalue()


class BassReview(unittest.TestCase):
    rows = [(0,960,33,90),(960,1920,33,80)]

    def test_plucks_inside_hold(self):
        x = tone(RATE)
        original = [[0,RATE,33,.2]]
        self.assertEqual(split_repeats(x,original),original)
        t = np.arange(600)/RATE
        for start in [3000,7200]:
            x[start:start+600] += .15*np.exp(-80*t)*np.sin(2*np.pi*800*t)
        notes = split_repeats(x,original)
        np.testing.assert_allclose([r[0] for r in notes],[0,3000,7200],atol=160)
        self.assertEqual(notes[-1][1],RATE)
        self.assertEqual([r[2] for r in notes],[33]*3)
        self.assertEqual(split_repeats(x[:365],[]),[])

    def test_level_change_and_repeat(self):
        base = wav(tone(48000))
        quiet = wav(tone(48000)*.5)
        renders = dict(baseline=base,candidate=quiet)
        result = review(self.rows,base,120,120,renders)
        self.assertEqual(result['regressions'],2)
        self.assertTrue(result['notes'][1]['repeated'])
        self.assertAlmostEqual(result['notes'][0]['source']['midi'],33,delta=.1)
        self.assertEqual(review(self.rows,base,120,120,dict(renders,repeat=quiet))['regressions'],0)

    def test_clock_and_guards(self):
        base = wav(tone(48000))
        slow = wav(np.pad(tone(44100,1.5),(0,600)),44100)
        renders = dict(baseline=slow,candidate=slow)
        self.assertEqual(review(self.rows,base,120,80,renders,tail=600)['regressions'],0)
        with self.assertRaisesRegex(ValueError,'clock'):
            review(self.rows,base,120,80,renders)
        with self.assertRaisesRegex(ValueError,'Silent'):
            review(self.rows,wav(np.zeros(48000)),120,120)
        with self.assertRaisesRegex(ValueError,'monophonic'):
            review(self.rows*2,base,120,120)

import io
import unittest

import numpy as np
from scipy.io import wavfile

from rhythm_review import compare


def stem(rate=48000, hz=55, gain=.1, seconds=1, tail=0):
    t = np.arange(round(rate*seconds))/rate
    x = gain*np.sin(2*np.pi*hz*t)
    buf = io.BytesIO()
    wavfile.write(buf, rate, np.pad(x, (0, tail)).astype('float32'))
    return buf.getvalue()


class RhythmReview(unittest.TestCase):
    def test_same_kit_single_gain_and_silent_rest(self):
        kit = stem(hz=85)
        bass = stem()
        report = compare([0,960,960,1900], kit,bass,kit,bass,stem(gain=.05),120,120)
        self.assertEqual(report['skipped'],1)
        self.assertEqual(report['gainDb'],0)
        self.assertEqual([k['tick'] for k in report['kicks']], [0,960])
        for k in report['kicks']:
            self.assertEqual(k['baseline']['attackDb'],0)
            self.assertAlmostEqual(k['candidate']['balanceDb'],-6.02,places=2)

    def test_clock_and_tail(self):
        ref = stem()
        kit = stem(44100,seconds=1.5)
        candidate = stem(44100,seconds=1.5,tail=120)
        result = compare([960],ref,ref,kit,candidate,candidate,120,80,120)
        self.assertEqual(result['skipped'],0)
        with self.assertRaisesRegex(ValueError,'rendered'):
            compare([960],ref,ref,kit,candidate,candidate,120,80)
        with self.assertRaisesRegex(ValueError,'source'):
            compare([0],ref,kit,kit,kit,kit,120,120)
        with self.assertRaisesRegex(ValueError,'Silent'):
            compare([0],ref,ref,stem(gain=0),ref,ref,120,120)

    def test_pocket_preserves_early_bass_and_does_not_reuse_an_attack(self):
        from rhythm_review import pocket
        report = dict(kicks=[dict(tick=960),dict(tick=995)])
        notes = [dict(tick=960,source=dict(onsetMs=-10),baseline=dict(onsetMs=8),
                      candidate=dict(onsetMs=-12))]
        pocket(report,notes,120,80,{960:500,995:520},{960:752,995:780})
        self.assertEqual(report['kicks'][0]['bassMinusKickMs'],
                         dict(source=-15,baseline=6,candidate=-14))
        self.assertNotIn('bassMinusKickMs',report['kicks'][1])

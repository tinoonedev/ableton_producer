import io
import unittest

import numpy as np
from scipy.io import wavfile

from drum_review import anchors, review


def wave(rate=48000, level=.3, frames=None, frequency=192, late=False):
    n = rate if frames is None else frames
    data = level*np.sin(2*np.pi*frequency*np.arange(n)/rate)
    if late:
        data[:rate//2] = 0
    file = io.BytesIO()
    wavfile.write(file, rate, np.stack([data, -data], axis=1).astype('f'))
    return file.getvalue()


class DrumReviewTest(unittest.TestCase):
    def test_roll_and_real_flam_survive(self):
        rows = [(i, i+24, 38, 80) for i in (0, 80, 240, 1440)]
        plan = anchors(rows+[(0, 12, 42, 30)], 120)
        self.assertEqual([h['roll'] for h in plan if h['key']==38], [True]*3+[False])
        self.assertEqual(plan[0]['nextTick'], 80)
        self.assertTrue(plan[0]['overlap'])
        self.assertEqual(len(plan), 5)
        self.assertTrue(plan[2]['checkFlam'])
        self.assertEqual(review([], wave(level=0), 120, 120)['hits'], [])

    def test_stereo_high_band_and_repeat_variation(self):
        original = wave(frequency=9000)
        quiet = wave(level=.15, frequency=9000)
        row = [(0, 12, 79, 90)]
        result = review(row, original, 120, 120, dict(baseline=original, repeat=quiet, candidate=quiet))
        h = result['hits'][0]
        self.assertGreater(h['sourceDb']['decay'], -20)
        self.assertAlmostEqual(h['changeDb'], 6.02, places=2)
        self.assertEqual(h['decision'], 'within-repeat-variation')
        self.assertEqual(result['regressions'], 0)

    def test_stop_before_next_stroke(self):
        result = review([(768, 780, 38, 60), (960, 980, 38, 90)], wave(late=True), 120, 120)
        first, second = result['hits']
        self.assertEqual(first['sourceDb']['body'], -120)
        self.assertGreater(second['sourceDb']['body'], -20)

    def test_production_clock_rate_and_invalid_inputs(self):
        ref = wave()
        kit = wave(44100, frames=42336)  # 1 second at 96 BPM becomes 0.96 s at 100.
        rows = [(768, 810, 38, 80)]
        def compare(candidate):
            return review(rows, ref, 96, 100, dict(baseline=kit, candidate=candidate))
        self.assertEqual(compare(kit)['hits'][0]['changeDb'], 0)
        for wrong in [wave(), kit[:-1], wave(44100, level=0, frames=42336)]:
            with self.assertRaises(ValueError):
                compare(wrong)

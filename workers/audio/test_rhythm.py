import unittest
import numpy as np
from rhythm import drums, frame


class RhythmTests(unittest.TestCase):
    def test_exact_pickup_and_space(self):
        kit = {36: np.ones((30, 2))}
        hit = dict(tick=26400, pitch=36, duration=150, velocity=45, channel=9)
        x = drums([hit], kit)
        self.assertEqual(np.count_nonzero(x), 60)
        self.assertEqual(x[frame(27.5), 1], .5)
        self.assertFalse(x[frame(31):].any())
        for change in [dict(tick=29759),dict(tick=-1),dict(channel=0)]:
            with self.assertRaises(ValueError):
                drums([{**hit, **change}], kit)

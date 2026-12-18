import unittest

import numpy as np
from endings import RATE, WINDOW, check_bass, frame, mix


class EndingTests(unittest.TestCase):
    def test_check_downbeats_and_release(self):
        y = np.zeros((WINDOW, 2))
        t = np.arange(14400) / RATE
        for bar, pitch in enumerate([38, 34, 41, 36, 38, 34, 41, 40]):
            for offset in ([0, 2] if bar < 6 else [0]):
                i = frame(bar*4+offset)
                y[i:i+len(t)] = .1*np.cos(2*np.pi*440*2**((pitch-69)/12)*t[:, None])
        check_bass(y, "B")
        for key in ["A", "C", "original"]:
            with self.assertRaises(ValueError):
                check_bass(y, key)
        y[frame(31):] = .02
        with self.assertRaisesRegex(ValueError, "vocal gap"):
            check_bass(y, "B")
        with self.assertRaisesRegex(ValueError, "36 bars"):
            mix(y, np.zeros(WINDOW))

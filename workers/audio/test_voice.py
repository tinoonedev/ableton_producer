import unittest
import numpy as np
from voice import compare, play


class VoiceTests(unittest.TestCase):
    def test_change_window_excludes_stop_and_detects_one_frame_leaks(self):
        n = {"pitch": 60, "startTick": 29760, "endTickExclusive": 30720, "velocity": 75}
        a = play([n], "guide")
        b = a.copy()
        b[820000:820002] += .01
        self.assertEqual(compare(a, b, 820000, 820002)["last"], 820001)
        self.assertFalse(a[837818:].any())
        for start, stop in [(820001, 820002), (820000, 820001)]:
            with self.assertRaisesRegex(ValueError, "bounds"):
                compare(a, b, start, stop)
        with self.assertRaisesRegex(ValueError, "Missing"):
            compare(a, a, 820000, 820002)
        with self.assertRaisesRegex(ValueError, "Unmatched"):
            compare(a, a*.5, 800000, 837818)
        with self.assertRaisesRegex(ValueError, "window"):
            play([{**n, "endTickExclusive": 30721}], "guide")

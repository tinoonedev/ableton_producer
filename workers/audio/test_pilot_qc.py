import unittest

import numpy as np
from scipy.signal import resample_poly

from pilot_qc import BAR7, END, RATE, pilot, playback


class PilotTests(unittest.TestCase):
    def test_raw_model_length_and_overload(self):
        x = np.zeros((844800, 2))
        x[:24] = -1
        report = pilot(x)
        self.assertEqual(report["deltaFrames"], 6982)
        self.assertEqual(report["fullScaleSamples"], 48)

    def test_capture_allows_latency_but_checks_boundary_and_both_channels(self):
        source = np.zeros(END + RATE)
        signal = np.random.default_rng(17).normal(0, .03, 4000)
        source[:4000] = signal
        source[BAR7:BAR7+4000] = signal
        mono = np.pad(resample_poly(source, 1, 2), (103, 50))
        capture = np.column_stack((mono, mono))
        result = playback(source, capture)
        self.assertEqual(result["lagFrames"], 103)
        self.assertTrue(result["matched"])
        capture[-100] = [.1, -.1]
        self.assertFalse(playback(source, capture)["matched"])
        capture[-100] = 0
        capture[BAR7//2:BAR7//2+3000] = 0
        self.assertFalse(playback(source, capture)["matched"])

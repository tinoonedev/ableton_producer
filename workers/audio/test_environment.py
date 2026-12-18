"""Smoke test for the pinned analysis stack, independent of any song or worker."""
import unittest
from io import BytesIO

import numpy as np
import pyloudnorm as pyln
from scipy.io import wavfile


class AudioEnvironmentTest(unittest.TestCase):
    def test_stereo_reference_tone_round_trip(self):
        rate = 48000
        time = np.arange(rate * 2) / rate
        tone = (0.1 * np.sin(2 * np.pi * 1000 * time)).astype(np.float32)
        stereo = np.column_stack((tone, -tone))
        with BytesIO() as stream:
            wavfile.write(stream, rate, stereo)
            stream.seek(0)
            decoded_rate, samples = wavfile.read(stream)
        self.assertEqual(decoded_rate, rate)
        np.testing.assert_array_equal(samples, stereo)
        # Opposite polarity cancels in a mono sum. Stereo channel energies add.
        loudness = pyln.Meter(decoded_rate).integrated_loudness(samples)
        self.assertAlmostEqual(loudness, -20.0, delta=0.1)

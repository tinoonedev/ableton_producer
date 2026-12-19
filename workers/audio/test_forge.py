import unittest
import numpy as np
from band import mix


class ForgePreview(unittest.TestCase):
    def test_drum_decay_and_bass_damping(self):
        event = dict(role="drums", pitch=36, velocity=98, start=630, end=810, oneShot=True)
        kit = mix([event], 24000)
        self.assertFalse(kit[:631].any())
        self.assertTrue(kit[631])
        self.assertTrue(kit[810:].any())
        self.assertFalse(kit[15000:].any())
        bass = mix([dict(event, role="bass")], 24000)
        self.assertFalse(bass[810:].any())
        with self.assertRaises(ValueError):
            mix([dict(event, start=-1)], 24000)

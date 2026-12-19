import unittest
import numpy as np

from players import WINDOW, difference


class PlayerTests(unittest.TestCase):
    def test_absolute_window_and_single_frame_leaks(self):
        self.assertEqual((WINDOW.start, WINDOW.stop), (3979636, 4398545))
        x = np.zeros((128, 2))
        y = x.copy()
        with self.assertRaises(ValueError):
            difference(x, y, 20, 40)
        y[20, 0] = y[39, 1] = .25
        self.assertEqual(difference(x, y, 20, 40), [20, 40])
        for leak in (19, 40):
            z = y.copy()
            z[leak, 1] = .01
            with self.assertRaises(ValueError):
                difference(x, z, 20, 40)

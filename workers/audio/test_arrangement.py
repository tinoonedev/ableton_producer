import unittest
from unittest.mock import patch
import numpy as np
from arrangement import EDIT, VERSE, verify


class ArrangementTests(unittest.TestCase):
    def test_exact_verse_and_half_open_edit(self):
        self.assertEqual((VERSE.start, VERSE.stop), (418909, 1256727))
        self.assertEqual((EDIT.start, EDIT.stop), (3298909, 3351273))
        a = np.zeros((EDIT.stop+1, 2), dtype=np.float32)
        b = a.copy()
        verse = a[VERSE].copy()
        with self.assertRaisesRegex(ValueError, "misplaced"):
            verify(a, b, verse)
        b[EDIT.start] = .2
        b[EDIT.stop-1] = .2
        with patch("arrangement.loudness", return_value=-20):
            self.assertEqual(verify(a, b, verse), [-20, -20])
        for frame in (EDIT.start-1, EDIT.stop):
            b[frame] = .1
            with self.assertRaisesRegex(ValueError, "misplaced"):
                verify(a, b, verse)
            b[frame] = 0
        a[VERSE.stop-1] = b[VERSE.stop-1] = .1
        with self.assertRaisesRegex(ValueError, "Verse"):
            verify(a, b, verse)

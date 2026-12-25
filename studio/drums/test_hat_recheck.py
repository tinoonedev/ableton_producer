import unittest
from hat_recheck import compare


def stroke(t, amount, caution=''):
    return dict(seconds=str(t), key='78', mid_delta_db=str(amount),
                tail_delta_db=str(-amount), caution=caution, cue='within')


class Recheck(unittest.TestCase):
    def test_controls_ignore_spill_and_targets(self):
        a = [stroke(1, 5, 'other-hit'), stroke(2, 3), stroke(3, 2),
             stroke(4, 1), stroke(5, 9, 'quiet')]
        b = [stroke(1, 1), stroke(2, 3.2), stroke(3, 4), stroke(4, 1.5), stroke(5, 0)]
        rows = list(compare(a, b, [1000, 2000, 3000]))
        self.assertEqual(rows[0], (1000, 5, 1, .5, 'closer', 'other-hit'))
        self.assertEqual(rows[1][4], 'within variation')
        self.assertEqual(rows[2][4], 'recheck')

    def test_missing_ambiguous_or_misaligned(self):
        a = [stroke(1, 2), stroke(2, 2)]
        for b, targets in [(a, [1000, 2000]), (a, [3000]), (a[::-1], [1000]),
                           (a[:1], [1000]), ([stroke(1, float('nan')), a[1]], [1000])]:
            with self.assertRaises(ValueError):
                list(compare(a, b, targets))
        with self.assertRaises(ValueError):
            list(compare(a+a, a+a, [1000]))

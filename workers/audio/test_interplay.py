import unittest
import numpy as np
from interplay import relationships


class InterplayTests(unittest.TestCase):
    def setUp(self):
        self.t = np.arange(192000)/48000
        self.a = .25*np.sin(2*np.pi*75*self.t)

    def pair(self, x, y, mode='kick-bass'):
        return relationships(x[:, None], y[:, None], 48000, mode, 120)

    def test_only_shared_passage_is_flagged(self):
        b = self.a.copy()
        b[:96000] = 0
        result = self.pair(self.a, b)
        self.assertEqual(result['hotspots'][0]['bar'], 2)
        self.assertAlmostEqual(result['hotspots'][0]['hz'], 75)
        self.assertEqual(result['bars'][0]['overlapPct'], 0)

    def test_alternating_and_separate_frequencies(self):
        self.assertFalse(self.pair(self.a*(self.t<1.8), self.a*(self.t>2))['hotspots'])
        self.assertFalse(self.pair(self.a, .25*np.sin(2*np.pi*225*self.t))['hotspots'])
        self.assertFalse(self.pair(self.a, self.a*.01)['hotspots'])

    def test_vocal_region_and_undefined_timing(self):
        voice = .15*np.sin(2*np.pi*2400*self.t)
        r = self.pair(voice, voice, 'guitar-vocal')
        self.assertGreater(r['bars'][0]['overlapPct'], 95)
        self.assertIsNone(r['timing'])

    def test_signed_offset_and_missing_hits(self):
        x = self.a * ((self.t % .5) < .1)
        for lag in (-1440, 960):
            y = np.roll(x, lag)
            y[:12000] = 0
            info = self.pair(x, y)['timing']
            self.assertGreaterEqual(info['matched'], 6)
            self.assertAlmostEqual(info['medianMs'], lag/48, delta=5)
            self.assertGreater(info['unmatchedFirst'], 0)

    def test_unmatched_and_invalid(self):
        r = self.pair(self.a, self.a)['timing']
        self.assertIsNone(r['medianMs'])
        with self.assertRaises(ValueError):
            self.pair(self.a, self.a[:-1])

    def test_report_has_no_implicit_gain_matching(self):
        from listening_report import pair_section
        x = self.a * ((self.t % .5) < .1)
        html = pair_section(self.pair(x, np.roll(x, 960)))
        self.assertIn('20 ms after', html)
        self.assertIn('Overlap by bar', html)
        self.assertNotIn('Playback gain', html)

    def test_phase_safe_and_symmetric(self):
        x = np.column_stack((self.a, -self.a))
        y = self.a[:, None]
        a = relationships(x, y, 48000, 'drums-bass', 120)
        b = relationships(y, x, 48000, 'drums-bass', 120)
        self.assertEqual(a, b)
        self.assertGreater(a['bars'][0]['overlapPct'], 99)
        self.assertIsNone(a['timing'])

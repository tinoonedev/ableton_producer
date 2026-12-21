import io
import math
import unittest
import numpy as np
from scipy.io import wavfile
from listening import analyse, compare


def wav(samples, rate=48000):
    buf = io.BytesIO()
    wavfile.write(buf, rate, samples.astype('float32'))
    return buf.getvalue()


class ListeningTests(unittest.TestCase):
    def setUp(self):
        self.x = .25 * np.sin(2*np.pi*100*np.arange(48000)/48000)

    def test_tone_and_gain(self):
        a = analyse(wav(self.x))
        b = analyse(wav(self.x / 2))
        self.assertAlmostEqual(a['crestDb'], 3.0103, places=3)
        self.assertAlmostEqual(a['samplePeakDbfs'], -12.0412, places=3)
        self.assertGreater(a['bandsPct']['60-150'], 99)
        self.assertIsNone(a['correlation'])
        delta = compare([a, b])
        self.assertAlmostEqual(delta['gainDb'][0], -6.0206, places=3)
        self.assertEqual(delta['gainDb'][1], 0)

    def test_antiphase_and_dual_mono(self):
        for sign in [-1, 1]:
            a = analyse(wav(np.column_stack((self.x, sign*self.x))))
            self.assertAlmostEqual(a['correlation'], sign)
            self.assertEqual(a['monoNull'], sign == -1)
            self.assertGreater(a['bandsPct']['60-150'], 99)

    def test_origin_rest_and_excluded_tail(self):
        samples = np.zeros(837818 + 48000)
        samples[:48000] = self.x
        samples[837818:] = .95
        a = analyse(wav(samples), 837818, 110, 8, 29760)
        self.assertEqual(a['bars'][6]['startFrame'], 628364)
        self.assertIsNone(a['rest']['peakDbfs'])
        self.assertLess(a['samplePeakDbfs'], -12)
        self.assertEqual(a['tailFrames'], 48000)
        samples[837817] = .5
        self.assertAlmostEqual(analyse(wav(samples),837818,110,8,29760)['rest']['peakDbfs'], -6.02, places=2)

    def test_invalid_or_incomparable(self):
        for data in [b'bad', wav(self.x)[:-1], wav(self.x * np.nan), wav(self.x * 0)]:
            with self.assertRaises(ValueError):
                analyse(data)
        with self.assertRaises(ValueError):
            compare([analyse(wav(self.x)), analyse(wav(self.x[:-1]))])

    def test_short_clip_and_overs(self):
        a = analyse(wav(self.x[:4000]*5))
        self.assertIsNone(a['integratedLufs'])
        self.assertGreater(a['overSamples'], 0)
        self.assertTrue(math.isfinite(a['estimatedPeakDbtp']))

    def test_report_escapes_names_and_preserves_nulls(self):
        from listening_report import render
        a = analyse(wav(self.x))
        a['label'] = '<script>bad</script>'
        page = render(dict(tracks=[a]))
        self.assertIn('&lt;script&gt;', page)
        self.assertNotIn('<script>', page)
        self.assertIn('—', page)

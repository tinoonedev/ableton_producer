import unittest
import numpy as np
from mixdesk import album, encode, pair_trial


class MixTests(unittest.TestCase):
    def setUp(self):
        t = np.arange(48000)/48000
        self.x = .36*np.sin(2*np.pi*75*t)
        self.y = .4*np.sin(2*np.pi*75*t)+.1*np.sin(2*np.pi*400*t)
        self.a = encode(self.x,48000)
        self.b = encode(self.y,48000)

    def test_safe_ab(self):
        files,r = pair_trial(self.a,self.b,'kick-bass')
        self.assertEqual(r['changedStem'],2)
        self.assertNotEqual(files['A.wav'],files['B.wav'])
        a,b = r['rendered']
        self.assertLess(abs(a['integratedLufs']-b['integratedLufs']),.25)
        self.assertLessEqual(max(a['estimatedPeakDbtp'],b['estimatedPeakDbtp']),-1)
        with self.assertRaises(ValueError):
            pair_trial(self.a,self.b,'kick-bass',2)
        with self.assertRaises(ValueError):
            pair_trial(self.a,self.b,'guitar-vocal')

    def test_record_order(self):
        r = album(['big','small'],{'big':self.a,'small':encode(.5*self.x,48000)}.get)
        self.assertAlmostEqual(r['tracks'][1]['transitionLu'],-6.02,places=2)
        self.assertTrue(r['tracks'][1]['advice'])

import unittest
import numpy as np
from reference import analyse


class ReferenceTest(unittest.TestCase):
    def test_swing_velocity_pitch_and_tail(self):
        rate = 12000
        drums = np.zeros(rate * 13)
        voice = drums.copy()
        for i in range(24):
            p = 1500 + i*6000
            drums[p:p+240] = (1 if i % 4 == 0 else .5)*np.hanning(240)*np.sin(np.arange(240)*.04)
            voice[p:p+4500] = .2*np.sin(2*np.pi*(440 if i < 12 else 523.25)*np.arange(4500)/rate)
        drums[1500+3420:1500+3660] = .25*np.hanning(240)*np.sin(np.arange(240)*.04)
        report, notes = analyse(drums+voice, {'drums':drums, 'melody':voice}, {})
        self.assertAlmostEqual(report['bpm'],120,delta=.3)
        self.assertAlmostEqual(report['offsetSeconds'],.125,delta=.02)
        self.assertTrue({69,72}.issubset({row[2] for row in notes['melody']}))
        self.assertTrue(any(abs(row[0]-row0-547)<25 for row0 in [notes['drums'][0][0]] for row in notes['drums']))
        self.assertGreater(notes['drums'][0][3],notes['drums'][1][3])
        self.assertGreater(report['endTick'],notes['melody'][-1][1])
        self.assertGreater(len(report['bars']),5)

    def test_no_guess_for_silence(self):
        with self.assertRaises(ValueError):
            analyse(np.zeros(60000),{},{})

    def test_confirmed_clock_keeps_pickup(self):
        x = np.sin(2*np.pi*110*np.arange(60000)/12000)
        report, notes = analyse(x,{},dict(bpm=91.3,offsetSeconds=.31))
        self.assertEqual(report['sourceBpm'],91.3)
        self.assertEqual(report['bpm'],95)
        self.assertEqual(report['barOneBeat'],4)
        self.assertAlmostEqual(report['startBeat']+.31*91.3/60,4)
        self.assertIn(45,[n[2] for n in notes['bass']])

    def test_fractional_pulse_over_a_minute(self):
        x = np.zeros(12000*60)
        for p in np.arange(.2,59,60/97.4):
            j = round(p*12000)
            x[j:j+240] = np.hanning(240)
        report,_ = analyse(x,{}, {})
        self.assertAlmostEqual(report['sourceBpm'],97.4,delta=.05)
        self.assertEqual(report['bpm'],100)

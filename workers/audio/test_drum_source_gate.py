"""Synthetic, independently controlled band observations, never kit claims."""
import io
import unittest

import numpy as np
from scipy.io import wavfile

from drum_source_gate import compare, compare_band


def fixture(events, rate=48000, frames=None, gain=1):
    length = frames or rate*2
    data = np.zeros((length, 2))
    for pos,freq,level in events:
        start=round(pos*rate)
        width=min(round(.04*rate),length-start)
        if width<=0:
            continue
        n=np.arange(width)
        # One short burst; opposite-phase stereo must not disappear.
        pulse=level*np.sin(2*np.pi*freq*n/rate)*np.exp(-n/(.007*rate))
        data[start:start+width,0]+=pulse
        data[start:start+width,1]-=pulse
    file=io.BytesIO()
    wavfile.write(file,rate,(data*gain).astype('f'))
    return file.getvalue()


class CleanDrumGateTest(unittest.TestCase):
    def test_exact_input_is_control_not_cleaned_hit_identity(self):
        src=fixture([(.2,65,.4),(.2,8000,.2),(.7,220,.3),(1.2,65,.1)])
        report=compare(src,src)
        self.assertEqual(report['status'],'duplicate-source-control')
        self.assertFalse(report['automaticUse'])
        self.assertTrue(report['originalAuthoritative'])
        self.assertGreater(report['bands']['low']['originalCount'],0)
        self.assertGreater(report['bands']['high']['originalCount'],0)
        self.assertEqual(report['counts']['missing'],0)
        self.assertEqual(report['counts']['extra'],0)
        self.assertEqual(report['counts']['matched'],report['counts']['originalCandidates'])

    def test_added_missing_and_shifted_onsets_are_bilateral(self):
        src=fixture([(.2,65,.5),(.2,8000,.3),(.65,220,.4),(1.1,65,.2)])
        later=fixture([(.2,65,.5),(.65,220,.4),(1.16,65,.2),(1.6,8000,.3)])
        report=compare(src,later)
        self.assertEqual(report['status'],'discrepancies-review-required')
        self.assertGreater(report['counts']['missing'],0)
        self.assertGreater(report['counts']['extra'],0)
        self.assertFalse(report['automaticUse'])
        self.assertNotEqual(report['sourceSha256'],report['candidateSha256'])

    def test_clock_mismatch_and_silence_block(self):
        src=fixture([(.2,65,.5)])
        for candidate in (fixture([(.2,65,.5)],rate=44100), fixture([(.2,65,.5)],frames=97000)):
            report=compare(src,candidate)
            self.assertEqual(report['status'],'blocked-clock')
            self.assertNotIn('bands',report)
            self.assertFalse(report['automaticUse'])
        with self.assertRaisesRegex(ValueError,'Silent'):
            compare(src,fixture([]))

    def test_matching_nearby_candidates_never_collapses_repeats(self):
        a=[{'ms':x,'levelDb':y} for x,y in [(100,0),(114,-5),(200,0)]]
        b=[{'ms':x,'levelDb':y} for x,y in [(102,6),(117,1),(190,6)]]
        v=compare_band(a,b)
        self.assertEqual(v['matchedCount'],3)
        self.assertEqual(v['ambiguityCount'],2)
        self.assertEqual(v['medianBandGainDb'],6)
        self.assertTrue(all(p['relativeLevelDeltaDb']==0 for p in v['pairs']))
        self.assertEqual([p['offsetMs'] for p in v['pairs']],[2,3,-10])
        self.assertEqual(len(compare_band(a,b[:1])['missing']),2)

    def test_unmatched_spectral_identity_not_assumed(self):
        a=fixture([(.2,65,.3),(.8,220,.3)])
        b=fixture([(.2,65,.3),(.8,220,.3)],gain=.8)
        report=compare(a,b)
        self.assertTrue(report['cleanCandidateMayAssistAfterReview'])
        self.assertFalse(report['automaticUse'])
        self.assertIn('No verified kick/snare/tom/cymbal identity',report['limitations'][2])

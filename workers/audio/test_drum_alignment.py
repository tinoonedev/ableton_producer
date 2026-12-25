"""Nonmusical synthetic test signals, no original recordings or kit claims."""
import io
import unittest
import mido
import numpy as np
from scipy.io import wavfile

from drum_alignment import estimate
from drum_transcription_audit import read_midi


def symbolic(irregular=True,seed=12,count=96):
    rng=np.random.default_rng(seed)
    m=mido.MidiFile(type=1,ticks_per_beat=480)
    clock=m.add_track()
    clock.append(mido.MetaMessage('set_tempo',tempo=500000,time=0))
    if irregular:
        clock.append(mido.MetaMessage('set_tempo',tempo=560000,time=4800))
        clock.append(mido.MetaMessage('set_tempo',tempo=520000,time=6600))
    tr=m.add_track()
    tick=480
    events=[]
    for i in range(count):
        tick += int(rng.integers(140,310)) if irregular else 480
        codes=[36,38] if not irregular or i%7==0 else [36 if i%2==0 else 38]
        for j,key in enumerate(codes):
            velocity=100 if not irregular or i%4 in (0,1,2) else 40
            events.extend([(tick,velocity,key),(tick+20,0,key)])
    prev=0
    for at,v,key in sorted(events):
        tr.append(mido.Message('note_on' if v else 'note_off',channel=9,note=key,velocity=v,time=at-prev))
        prev=at
    f=io.BytesIO();m.save(file=f);return f.getvalue()


def signal(midi_bytes,offset=137,*,drop=False,extra=False,drift=0,unrelated=False,truncate=False):
    rate=48000
    notes=read_midi(midi_bytes)['notes']
    last=notes[-1]['sourceMs']
    length=round((last/1000+2.5)*rate) if not truncate else rate*2
    x=np.zeros((length,2),dtype=np.float32)
    rng=np.random.default_rng(987)
    def pulse(t,key,amp):
        start=round(t*rate/1000)
        if start<0 or start>=length:return
        n=np.arange(min(round(.045*rate),length-start))
        freq=73 if key==36 else 1150
        y=(amp*np.sin(2*np.pi*freq*n/rate)*np.exp(-n/(.007*rate))).astype('f')
        # Stereo anti-phase deliberately exercises stereo power, not mono fold.
        x[start:start+len(n),0]+=y;x[start:start+len(n),1]-=y
    for i,n in enumerate(notes):
        if drop and i%19==0:continue
        at=(rng.uniform(200,last+100) if unrelated else n['sourceMs']+offset+n['sourceMs']*drift)
        pulse(at,n['rawCode'],.6 if n['rawVelocity']>80 else .08)
    if extra:
        for i in range(8):
            pulse(float(rng.uniform(200,last+100)),36 if i%2==0 else 38,.35)
    f=io.BytesIO();wavfile.write(f,rate,x);return f.getvalue()


class AlignmentTest(unittest.TestCase):
    def test_irregular_variable_tempo_known_offset_and_holdout(self):
        src=symbolic()
        report=estimate(signal(src),src,800)
        self.assertAlmostEqual(report['candidateOffsetMs'],137,delta=12)
        self.assertEqual(report['status'],'candidate-review-required',report['reasons'])
        self.assertFalse(report['automaticAlignment'])
        self.assertFalse(report['automaticWarp'])
        self.assertEqual(report['midiClock']['tempoEventCount'],3)
        self.assertGreater(report['training']['bands']['low']['matchedCount'],4)
        self.assertGreater(report['heldOut']['bands']['stick/body']['matchedCount'],4)
        trains={i for b in report['training']['bands'].values() for p in b['pairs']for i in p['sourceIndices']}
        held={i for b in report['heldOut']['bands'].values() for p in b['pairs']for i in p['sourceIndices']}
        self.assertFalse(trains&held)
        self.assertEqual({b['kind'] for b in report['blockEvidence']},{'train','held-out'})

    def test_missing_extra_do_not_create_exact_claim(self):
        src=symbolic(seed=19)
        report=estimate(signal(src,offset=-183,drop=True,extra=True),src,800)
        self.assertAlmostEqual(report['candidateOffsetMs'],-183,delta=15)
        self.assertFalse(report['automaticMidiReplacement'])
        self.assertIn(report['status'],('candidate-review-required','ambiguous-review-required'))
        self.assertTrue(any(v['coverage']<1 for v in report['heldOut']['bands'].values()))

    def test_repeated_groove_competing_offsets_are_refused(self):
        src=symbolic(irregular=False,count=40)
        report=estimate(signal(src,offset=100),src,1200)
        self.assertEqual(report['status'],'ambiguous-review-required',report)
        self.assertTrue(any('competing' in x.lower() for x in report['reasons']))
        self.assertGreaterEqual(len(report['alternativeTrainingPeaks']),1)
        self.assertFalse(report['automaticAlignment'])

    def test_unrelated_or_drifting_clock_cannot_pass(self):
        src=symbolic(seed=4)
        unrelated=estimate(signal(src,unrelated=True),src,800)
        self.assertNotEqual(unrelated['status'],'candidate-review-required')
        drift=estimate(signal(src,offset=80,drift=.005),src,900)
        self.assertNotEqual(drift['status'],'candidate-review-required')
        blocked=estimate(signal(src,truncate=True),src,800)
        self.assertEqual(blocked['status'],'blocked-clock-span')

    def test_implicit_tempo_and_search_edge_require_review(self):
        src=symbolic()
        edge=estimate(signal(src,offset=797),src,800)
        self.assertAlmostEqual(edge['candidateOffsetMs'],797,delta=12)
        self.assertEqual(edge['status'],'ambiguous-review-required')
        self.assertTrue(any('search edge' in reason for reason in edge['reasons']))
        m=mido.MidiFile(file=io.BytesIO(src))
        for tr in m.tracks:
            tr[:]=[msg for msg in tr if msg.type!='set_tempo']
        f=io.BytesIO();m.save(file=f);implicit=f.getvalue()
        r=estimate(signal(implicit),implicit,800)
        self.assertEqual(r['status'],'ambiguous-review-required')
        self.assertTrue(any('no explicit tempo' in reason for reason in r['reasons']))

    def test_silent_or_invalid_range_refused(self):
        src=symbolic()
        with self.assertRaisesRegex(ValueError,'range'):
            estimate(signal(src),src,5500)

import io
import unittest
import mido
import numpy as np
from scipy.io import wavfile

from drum_transcription_audit import audio_audit, compare_midi, read_midi
from rebuild import midi


def transient_fixture():
    rate=48000
    x=np.zeros((rate*2,2))
    for pos,freq,amp,decay in [(.2,65,.4,.01),(.2,9000,.25,.006),
                                 (.61,800,.3,.008),(.65,800,.12,.008),
                                 (1.2,11000,.2,.08)]:
        start=round(pos*rate)
        n=np.arange(min(round(.2*rate),len(x)-start))
        tone=amp*np.sin(2*np.pi*freq*n/rate)*np.exp(-n/(rate*decay))
        x[start:start+len(n),0]+=tone;x[start:start+len(n),1]-=tone
    f=io.BytesIO();wavfile.write(f,rate,x.astype('f'))
    return f.getvalue()


def variable_source():
    m=mido.MidiFile(type=1,ticks_per_beat=480)
    clock=m.add_track()
    clock.append(mido.MetaMessage('set_tempo',tempo=500000,time=0))
    clock.append(mido.MetaMessage('set_tempo',tempo=600000,time=480))
    tr=m.add_track()
    def on(key,dt,v=80):tr.append(mido.Message('note_on',channel=9,note=key,velocity=v,time=dt))
    def off(key,dt):tr.append(mido.Message('note_off',channel=9,note=key,velocity=0,time=dt))
    on(36,0);on(42,0,45);off(36,48);off(42,0)
    on(38,432);off(38,48)
    tr.append(mido.Message('control_change',channel=9,control=4,value=64,time=432))
    on(46,0,55);on(49,0);off(46,0) # preserve native zero-duration trigger
    off(49,48)
    f=io.BytesIO();m.save(file=f);return f.getvalue()


class DrumTranscriptionAuditTest(unittest.TestCase):
    def test_native_rate_band_cues_keep_uncertainty(self):
        result=audio_audit(transient_fixture(),[(380,420,36,90),(380,420,42,45),(1170,1200,38,70)],120)
        counts=result['counts']
        self.assertGreater(counts['multibandClusters'],0)
        self.assertGreater(counts['rapidBandReattackCues'],0)
        self.assertGreater(sum(counts['highTailCues'].values()),0)
        self.assertGreater(counts['sourceClustersWithoutDraft'],0)
        self.assertEqual(counts['draftNotes'],3)
        self.assertFalse(result['automaticExportChange'])
        self.assertTrue(all(c['classification']=='uncertain' and c['physicalHitCount'] is None for c in result['clusters']))
        self.assertEqual(sum(len(c['observations']) for c in result['clusters']),counts['independentBandObservations'])

    def test_variable_tempo_simultaneous_codes_and_missing_articulations(self):
        source=variable_source()
        a=read_midi(source)
        self.assertEqual(a['tempoEventCount'],2)
        self.assertEqual(a['noteOnCount'],5)
        self.assertEqual(a['simultaneousRawTickGroups'],2)
        self.assertEqual(a['zeroGateCount'],1)
        self.assertEqual([e['sourceMs'] for e in a['notes']],[0,0,500,1100,1100])
        self.assertEqual(a['controllers'][0]['cc'],4)
        # Production BPM differs; source-time positions are expressed at 120.
        draft=midi([(0,96,36,80),(0,96,42,45),(960,1075,38,80),
                    (2112,2227,42,55),(2112,2227,49,80)],125,3840,True)
        result=compare_midi(source,draft,0,120,'Synthetic verified common zero')
        self.assertEqual(result['counts']['matched'],4)
        self.assertEqual(result['counts']['sourceUnmatched'],1)
        self.assertEqual(result['counts']['draftUnmatched'],1)
        self.assertEqual(result['counts']['sourceCodesAbsentFromDraft'],[46])
        self.assertEqual(result['counts']['missingRawCodes'],{46:1})
        self.assertEqual(result['counts']['extraRawCodes'],{42:1})
        self.assertEqual(result['counts']['medianAbsOffsetMs'],0)
        self.assertEqual(result['draft']['timeBasis'],'draft-source-bpm')
        self.assertEqual(result['draft']['controllers'],[])
        self.assertFalse(result['automaticExportChange'])
        self.assertIn('unverified',result['nativeMapping'])

    def test_invalid_or_unstated_clock_refused(self):
        source=variable_source()
        draft=midi([(0,96,36,80)],120,3840,True)
        with self.assertRaisesRegex(ValueError,'alignment'):
            compare_midi(source,draft,0,120,'')
        with self.assertRaisesRegex(ValueError,'BPM'):
            compare_midi(source,draft,0,500,'Fixture')

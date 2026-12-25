"""Synthetic label-contract checks, no protected composition or sample synthesis."""
import hashlib
import json
import wave
import mido
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from drum_label_admission import evaluate, quality, sha


class CalibrationAdmissionTest(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)

    def case(self, name, split):
        # Nonmusical silence/impulse byte controls and symbolic test-event MIDI.
        paths={}
        for k in ('wav','midi'):
            p=Path(self.tmp.name)/(name+'.'+k)
            if k=='wav':
                with wave.open(str(p),'wb') as w:
                    w.setnchannels(1);w.setsampwidth(2);w.setframerate(8000)
                    w.writeframes(name.encode()*2+b'\0'*(32000-len(name.encode())*2))
            else:
                m=mido.MidiFile();t=m.add_track();t.append(mido.MetaMessage('text',text=name));t.append(mido.Message('note_on',note=36,velocity=1));t.append(mido.Message('note_off',note=36,time=5));m.save(p)
            paths[k]={'path':str(p),'sha256':sha(p)}
        review=dict(status='reviewed',reviewer='synthetic test reviewer',evidence='test-only contract',
                    wavSha256=paths['wav']['sha256'],midiSha256=paths['midi']['sha256'])
        labels=[dict(ms=100,rawCode=36),dict(ms=100,rawCode=46),dict(ms=200,rawCode=47),dict(ms=210,rawCode=47),dict(ms=500,rawCode=49)]
        fingerprint=hashlib.sha256(json.dumps(labels,sort_keys=True,separators=(',',':')).encode()).hexdigest()
        return dict(id=name,split=split,sourceFamily=name,durationMs=2000,**paths,
            sourceLabelReview=dict(review,completeCoverage=True,labelsSha256=fingerprint),
            clockReview=dict(review,basis='wav-relative-ms',ambiguityResolved=True),
            nativeMappingReview=dict(review,verifiedNotes={'36':'test low','46':'test high','49':'test crash','47':'test tom'}),
            labels=labels,
            predictions=[dict(ms=102,rawCode=36),dict(ms=102,rawCode=46),dict(ms=205,rawCode=47),dict(ms=900,rawCode=None)])

    def test_separate_recording_metrics(self):
        r=evaluate([self.case('A','calibration'),self.case('B','heldout')]); self.assertEqual(r['status'],'reviewed-label-evidence')
        self.assertFalse(r['trainingPerformed']);self.assertFalse(r['automaticMidiReplacement'])
        m=r['caseMetrics'][1]
        self.assertEqual(m['absentRawCodes'],[49]);self.assertEqual(m['unknownPredictions'],1)
        self.assertEqual(m['perRawCode']['47']['recall'],.5);self.assertEqual(m['perRawCode']['47']['ambiguousPairs'],1)
        self.assertEqual(m['perRawCode']['36']['precision'],1);self.assertEqual(m['perRawCode']['46']['matched'],1)

    def test_review_clock_mapping_hash_and_coverage_required(self):
        for gate,key,value in [('clockReview','ambiguityResolved',False),('nativeMappingReview','verifiedNotes',{}),
                               ('sourceLabelReview','completeCoverage',False),('sourceLabelReview','wavSha256','wrong')]:
            a=self.case('A','calibration'); b=self.case('B','heldout'); b[gate][key]=value
            r=evaluate([a,b]);self.assertFalse(r['admission'][1]['admitted']);self.assertEqual(r['caseMetrics'],[])
        a=self.case('A','calibration'); b=self.case('B','heldout');Path(b['wav']['path']).write_bytes(b'tamper')
        self.assertFalse(evaluate([a,b])['admission'][1]['admitted'])

    def test_source_leakage_and_missing_split(self):
        a=self.case('A','calibration');b=self.case('B','heldout');b['sourceFamily']='A'
        self.assertFalse(any(x['admitted'] for x in evaluate([a,b])['admission']))
        self.assertEqual(evaluate([a])['caseMetrics'],[])
        b=self.case('B','heldout');b['midi']=a['midi']
        self.assertIn('midi bytes leak across splits',evaluate([a,b])['admission'][1]['reasons'])

    def test_cli_evaluate(self):
        path=Path(self.tmp.name)/"manifest.json"
        path.write_text(json.dumps({"cases":[self.case("A","calibration"),self.case("B","heldout")]}))
        p=subprocess.run([sys.executable,str(Path(__file__).with_name("drum_label_admission.py")),"evaluate",str(path)],capture_output=True,text=True,check=True)
        result=json.loads(p.stdout);self.assertEqual(result["status"],"reviewed-label-evidence")
        self.assertEqual(len(result["caseMetrics"]),2)

    def test_independent_simultaneous_and_rapid_repeated_hits(self):
        a=[dict(ms=t,rawCode=c) for t,c in [(100,36),(100,46),(110,36),(200,49)]]
        b=[dict(ms=t,rawCode=c) for t,c in [(99,36),(109,36),(101,46),(300,47),(310,47)]]
        r=quality(a,b);self.assertEqual(r['perRawCode']['36']['matched'],2)
        self.assertEqual(r['perRawCode']['46']['matched'],1);self.assertEqual(r['perRawCode']['47']['precision'],0)
        self.assertIsNone(r['perRawCode']['47']['recall']);self.assertIsNone(r['perRawCode']['49']['precision'])

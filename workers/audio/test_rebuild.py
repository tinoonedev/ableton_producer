import io
import unittest
import numpy as np
from scipy.io import wavfile
from bridge_media import notes
from rebuild import rebuild, midi


def tone(drums=False):
    x = np.zeros(96000)
    for start, freq in [(0, 55), (48000, 110)]:
        t = np.arange(18000)/48000
        x[start:start+len(t)] = .4*np.sin(2*np.pi*freq*t)*np.exp(-t*(27 if drums else 1))
    b = io.BytesIO()
    wavfile.write(b, 48000, x.astype('float32'))
    return b.getvalue()


class TestRebuild(unittest.TestCase):
    def test_bass_wav(self):
        files, info = rebuild(tone(), 'bass', 120, 1, 960)
        events = notes(files['corrected.mid'], 3840, 2880)
        self.assertEqual([n['note'] for n in events], [33, 45])
        self.assertTrue(info['estimated'])
        self.assertNotIn('mapped.mid', files)

    def test_drums(self):
        files, _ = rebuild(tone(True), 'drums', 120, 1, 0)
        events = notes(files['corrected.mid'], 3840, 3840)
        self.assertEqual([n['note'] for n in events], [36, 36])

    def test_overlap_rest_and_patch(self):
        raw = midi([(0,1000,40,88),(940,3700,45,90)], 120, 3840)
        profile = dict(verified=True, patch='Fixture', role='bass', transpose=12, low=40, high=90)
        files, info = rebuild(raw, 'bass', 120, 1, 960, profile)
        self.assertEqual(files['raw.mid'], raw)
        self.assertEqual([n['note'] for n in notes(files['mapped.mid'],3840,2880)], [52,57])
        clean = notes(files['corrected.mid'],3840,2880)
        self.assertEqual(clean[0]['endTickExclusive'],940)
        self.assertEqual(clean[-1]['endTickExclusive'],2880)
        self.assertTrue(info['edits'])
        with self.assertRaises(ValueError):
            rebuild(raw, 'bass', 120, 1, 960, dict(profile, verified=False))

    def test_protect_performance_controls(self):
        import mido
        f = mido.MidiFile(file=io.BytesIO(midi([(0,500,45,90)],120,3840)))
        f.tracks[0].insert(1, mido.Message('pitchwheel', pitch=33))
        buf = io.BytesIO()
        f.save(file=buf)
        with self.assertRaisesRegex(ValueError,'controller'):
            rebuild(buf.getvalue(),'bass',120,1,0)

import unittest
from ensemble import arrange, read_part
from rebuild import midi


class EnsembleTests(unittest.TestCase):
    def setUp(self):
        self.s = dict(id='verse', intent='gap', energy=74, roots=[38,34],
                      vocal=[[0,2400]], rests=[[6720,7680]])
        self.p = dict(bpm=110, sections=[self.s])

    def test_three_directions(self):
        files, report = arrange(self.p, None)
        self.assertEqual(report['bars'],2)
        self.assertEqual(len({files['song-'+s+'-bass.mid'] for s in ['tight','hold','answer']}),3)
        self.assertTrue(all(a>=2400 and b<=6720 for a,b,_,_ in read_part(files['song-tight-guitar.mid'],7680)))

    def test_locked_drum_controls_bass(self):
        self.s['locked'] = dict(drums='guide')
        guide = midi([(329,417,36,77)],110,7680,True)
        files, _ = arrange(self.p, lambda path:guide)
        self.assertEqual(read_part(files['song-tight-bass.mid'],7680)[0][0],329)
        self.assertEqual(files['song-answer-drums.mid'], guide)
        with self.assertRaises(ValueError):
            arrange(self.p,lambda p:midi([(6700,6900,36,77)],110,7680,True))

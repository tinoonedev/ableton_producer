import unittest
from pocket import build, fingerings, ROOT
from ensemble import read_part


class PocketTests(unittest.TestCase):
    def test_fretboard(self):
        positions = fingerings([28,33,35,40,47])
        for (string,fret),pitch in zip(positions,[28,33,35,40,47]):
            self.assertEqual([28,33,38,43][string]+fret,pitch)
        with self.assertRaises(ValueError):
            fingerings([26])

    def test_all_versions(self):
        for name in ['A-Pulso','B-Contratiempo','C-Umbral']:
            files, report = build(name)
            self.assertEqual(files,build(name)[0])
            end = 96*3840
            old = read_part((ROOT/name/'Kit-Tight.mid').read_bytes(),end)
            new = read_part(files['Kit.mid'],end)
            self.assertEqual([n for n in old if n[2]==36],[n for n in new if n[2]==36])
            self.assertGreater(report['hatChanges'],0)
            self.assertGreater(report['ghostNotes'],0)
            bass = read_part(files['Bass.mid'],end)
            self.assertEqual([p[2] for p in bass],[n[2] for n in read_part((ROOT/name/'Bass-sounding.mid').read_bytes(),end)])
            self.assertEqual([[a,b,k+24,v] for a,b,k,v in bass],read_part(files['Prime-candidate.mid'],end))
            self.assertTrue(all(a[1]<=b[0] for a,b in zip(bass,bass[1:])))
            self.assertTrue(all(n[0]//3840==(n[1]-1)//3840 for n in bass+new))

    def test_pickup_is_clear(self):
        files, _ = build('A-Pulso')
        for key in ('Kit.mid','Bass.mid'):
            for a,b,*_ in read_part(files[key],96*3840):
                self.assertFalse(a<24*3840 and b>24*3840-960)

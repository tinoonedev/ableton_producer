from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
import numpy as np
from mixdesk import encode
from listening import decode
from room import audition, room, balance, excerpt


class RoomTests(unittest.TestCase):
    def setUp(self):
        d = TemporaryDirectory()
        self.addCleanup(d.cleanup)
        self.paths = []
        t = np.arange(48000*6)/48000
        for i,hz in enumerate([75,78,2100,2110]):
            p = Path(d.name)/f'{i}.wav'
            p.write_bytes(encode((.6-.1*i)*np.sin(t*2*np.pi*hz),48000))
            self.paths.append(p)

    def test_blind_regions(self):
        files,r = audition(self.paths[:2],120,[(1,1),(2,3)])
        self.assertEqual(len(files),4)
        self.assertEqual(sorted(r['order']),[0,1])
        for t in r['trials']:
            self.assertLessEqual(t['deltaLu'],.25)
            for key in t['versions']:
                self.assertEqual(len(decode(files[key])[1]),96000*(t['stop']-t['start']+1))

    def test_room_and_source_protection(self):
        before = [p.read_bytes() for p in self.paths]
        files,r = room(self.paths[:3],120,1,1,-6,-12)
        self.assertNotEqual(files['room-1.wav'],files['room-2.wav'])
        self.assertEqual(before,[p.read_bytes() for p in self.paths])
        self.assertTrue(all(k['estimatedPeakDbtp'] <= -1 for k in r['trials'][0]['rendered']))

    def test_invalid_inputs(self):
        with self.assertRaises(ValueError):
            excerpt(self.paths[0],2,4,120)
        with self.assertRaises(ValueError):
            audition(self.paths[:1]*2,120,[(1,1)])
        with self.assertRaises(ValueError):
            room(self.paths[:3],120,1,2,-6,4)

    def test_absolute_bars(self):
        _,r = balance(self.paths,120,2,3)
        self.assertEqual(len(r['stems']),4)
        for c in r['checks'].values():
            self.assertEqual([v['bar'] for v in c['bars']],[2,3])
            self.assertTrue(c['hotspots'])

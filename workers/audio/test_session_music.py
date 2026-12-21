"""Protect the published rehearsal MIDI without touching local Live projects."""
import csv
from pathlib import Path
import unittest

import mido

SESSION = Path(__file__).resolve().parents[2] / 'study' / 'AstroStudio-Session'


class SessionMusic(unittest.TestCase):
    def load(self, path, bars, bpm):
        song = mido.MidiFile(path)
        self.assertEqual(song.ticks_per_beat, 960)
        self.assertAlmostEqual(song.length, bars * 240 / bpm, places=3)
        result = {}
        for track in song.tracks:
            tick, active, events = 0, set(), []
            for msg in track:
                tick += msg.time
                if msg.type in ('note_on', 'note_off'):
                    key = msg.channel, msg.note
                    on = msg.type == 'note_on' and msg.velocity > 0
                    if on:
                        self.assertNotIn(key, active)
                        active.add(key)
                    else:
                        self.assertIn(key, active)
                        active.remove(key)
                    events.append((tick, msg.note, msg.velocity if on else 0))
            self.assertFalse(active)
            self.assertEqual(tick, bars * 3840)
            self.assertTrue(events)
            result[track.name] = events
        return result

    def check_pack(self, folder, bars, bpm):
        parts = self.load(folder/'Parts.mid', bars, bpm)
        self.assertEqual(set(parts), {'Kit-Tight', 'Bass-sounding', 'Guitar-guide', 'Organ', 'Melody-guide'})
        shifted = self.load(folder/'Prime-Bass-candidate.mid', bars, bpm)
        self.assertEqual(shifted['PrimeBass'], [(t, k+24, v) for t,k,v in parts['Bass-sounding']])
        with (folder/'Sections.csv').open(newline='') as stream:
            rows = list(csv.reader(stream))[1:]
        start = 1
        for first, last, _, cycle, repeats in rows:
            self.assertEqual(int(first), start)
            start += len(cycle.split('|')) * int(repeats)
            self.assertEqual(int(last), start-1)
        self.assertEqual(start, bars+1)
        return parts

    def test_three_arrangements_and_separate_exports(self):
        lines = set()
        for name in ('A-Pulso', 'B-Contratiempo', 'C-Umbral'):
            folder = SESSION/'Al-otro-lado'/name
            parts = self.check_pack(folder, 96, 104)
            for role, events in parts.items():
                self.assertEqual(self.load(folder/(role+'.mid'),96,104)[role], events)
            lines.add(tuple(parts['Bass-sounding']))
        self.assertEqual(len(lines), 3)

    def test_genre_studies(self):
        tempos = {'Grunge':100, 'Psychedelic':84, 'Argentine-rock':114,
                  'Alternative':128, 'Progressive-art':96, 'Experimental-groove':108}
        for name, bpm in tempos.items():
            with self.subTest(study=name):
                self.check_pack(SESSION/'Benchmarks'/name, 8, bpm)

    def test_patch_probes(self):
        folder = SESSION/'Calibration'
        bass = self.load(folder/'Prime-Melody.mid',8,90)['Prime']
        self.assertEqual([k for _,k,v in bass if v and k>=52][:3], [52,53,54])
        self.assertEqual([k for _,k,v in bass if v and k<52][-3:], [36,37,36])
        kit = self.load(folder/'Kit-Tight.mid',11,90)['Kit']
        self.assertEqual([(k,v) for _,k,v in kit if v],
                         [(k,v) for k in [36,60,37,38,39,42,76,77,80,44,49] for v in [42,82,115]])

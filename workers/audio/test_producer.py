from pathlib import Path
import tempfile
import unittest
from producer import parser, run, save, ROOT


class ProducerTests(unittest.TestCase):
    def test_pack_and_exclusive_create(self):
        with tempfile.TemporaryDirectory() as d:
            target = Path(d).resolve()/'demo'
            args = parser().parse_args(['arrange',str(ROOT/'studio/producer-example.json'),'--out',str(target)])
            summary = run(args)
            self.assertIn('32 bars',Path(summary['open']).read_text())
            self.assertTrue((target/'song-answer-bass.mid').is_file())
            with self.assertRaises(FileExistsError):
                run(args)
            with self.assertRaises(ValueError):
                save(target,'arrange',{'../x.mid':b''},{})

    def test_library_escapes_metadata(self):
        with tempfile.TemporaryDirectory() as d:
            base = Path(d).resolve()
            args = parser().parse_args(['--home',str(base/'private'),'library','--song','x','--out',str(base/'view')])
            self.assertIn('Studio library', Path(run(args)['open']).read_text())

    def test_hub_and_probe(self):
        with tempfile.TemporaryDirectory() as d:
            base = Path(d).resolve()
            run(parser().parse_args(['probe','--out',str(base/'kit & keys')]))
            result = run(parser().parse_args(['hub',str(base)]))
            self.assertIn('kit%20%26%20keys',Path(result['open']).read_text())
            with self.assertRaises(FileExistsError):
                run(parser().parse_args(['hub',str(base)]))

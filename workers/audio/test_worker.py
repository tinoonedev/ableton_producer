import unittest
from tempfile import TemporaryDirectory
from pathlib import Path
from worker import inspect, loudness, np, wavfile, RATE


class AudioTests(unittest.TestCase):
    def test_alignment(self):
        with TemporaryDirectory() as folder:
            file = Path(folder) / "signal.wav"
            x = np.zeros(100)
            x[25] = .5
            wavfile.write(file, RATE, x)
            self.assertEqual(inspect(file, 100, [25])[1]["peak"], .5)
            for rate, signal in [(RATE, np.roll(x,1)), (44100,x), (RATE,x*0),
                                 (RATE,x*2), (RATE,x+np.nan), (RATE,x[:-1])]:
                wavfile.write(file, rate, signal)
                with self.assertRaises(ValueError):
                    inspect(file, 100, [25])
            file.write_bytes(b"bad")
            with self.assertRaises(ValueError):
                inspect(file, 100)

    def test_meter(self):
        tone = .1*np.sin(2*np.pi*1000*np.arange(RATE*3)/RATE)
        self.assertAlmostEqual(loudness(tone), -23.0, delta=.1)
        self.assertAlmostEqual(loudness(tone)-loudness(tone/2), 6.02, delta=.01)

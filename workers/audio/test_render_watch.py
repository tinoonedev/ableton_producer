import json
import tempfile
from pathlib import Path
import unittest
from unittest.mock import patch
import numpy as np
from scipy.io import wavfile
import render_watch as w


class Watch(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)/'Skydive'
        self.state = self.root.parent/'private'
        self.project = self.root/'La luz del palier Project'
        self.project.mkdir(parents=True)
        self.p = self.project/'Master 08.wav'
        self.con = w.connect(self.state)
        self.addCleanup(self.con.close)

    def tone(self, p, amp=4000, duration=1, rate=44100):
        t = np.arange(rate*duration)/rate
        wavfile.write(p, rate, (amp*np.sin(2*np.pi*440*t)).astype('int16'))

    def scan(self):
        return w.scan(self.con,self.root,self.state,0)

    def test_versions_private_and_idempotent(self):
        self.tone(self.p)
        self.assertEqual(self.scan()['added'], [1])
        self.p.touch()
        self.assertFalse(self.scan()['added'])
        self.tone(self.p, 8000)
        self.assertEqual(self.scan()['added'], [2])
        self.assertAlmostEqual(w.pair(self.con,1,2)['delta']['integratedLufs'],6.02,places=2)
        self.con.execute("INSERT INTO notes(id,note) VALUES(2,'personal')")
        info = w.dump(w.summary(self.con))
        for s in ['personal','palier','Master','sha256',str(self.root)]:
            self.assertNotIn(s, info)
        self.assertEqual(w.index(self.con)[0]['notes'], ['personal'])
        self.assertEqual(json.loads((self.state/'latest.json').read_text())['added'],[2])

    def test_exclusions_and_growth(self):
        self.tone(self.p)
        (self.project/'Final.wav').symlink_to(self.p)
        (self.project/'Samples').mkdir()
        self.tone(self.project/'Samples/Master.wav')
        self.tone(self.project/'Take 1.wav')
        self.assertEqual(list(w.inventory(self.root)),[self.p])
        with patch.object(w.time,'sleep',side_effect=lambda _: self.tone(self.p,6000)):
            self.assertTrue(self.scan()['retry'])
        self.assertEqual(self.scan()['added'],[1])

    def test_invalid_and_recovery(self):
        self.p.write_bytes(b'RIFF')
        self.assertTrue(self.scan()['errors'])
        self.tone(self.p,0)
        self.assertTrue(self.scan()['errors'])
        self.tone(self.p)
        self.assertEqual(self.scan()['added'],[1])
        self.tone(self.p,rate=48000)
        self.scan()
        self.assertIn('unmatched',w.pair(self.con,1,2)['delta'])

    def test_palier_and_metadata(self):
        self.tone(self.p,duration=30)
        data=self.p.read_bytes()
        data=data[:4]+(len(data)+4).to_bytes(4,'little')+data[8:12]+b'abcd\x04\0\0\0test'+data[12:]
        self.p.write_bytes(data)
        self.assertEqual(self.scan()['added'],[1])
        m=w.row(self.con,1)['metrics']
        self.assertEqual(list(m['focus']),['10-15'])
        self.assertEqual(len(m['windows']),10)
        self.assertEqual(data,self.p.read_bytes())

    def test_agent_argv(self):
        import plistlib
        import render_agent as agent
        job=plistlib.loads(plistlib.dumps(agent.config(self.root,self.state,None)))
        self.assertEqual(job['StartInterval'],60)
        self.assertIn(str(self.root),job['ProgramArguments'])
        self.assertNotIn('--drop',job['ProgramArguments'])
        self.assertIn(str(self.state),agent.config(self.root,self.state,self.state)['ProgramArguments'])

    def test_cli_bad_path_and_note(self):
        import subprocess,sys
        def cli(*args):
            return subprocess.run([sys.executable,w.__file__,*args,'--state',str(self.state),
                                   '--root',str(self.root)],capture_output=True,text=True)
        self.assertNotEqual(cli('show','123').returncode,0)
        self.tone(self.p)
        self.scan()
        self.assertEqual(json.loads(cli('note','1','quiet verse').stdout)['notes'],['quiet verse'])
        self.assertEqual(json.loads(cli('history').stdout)[0]['notes'],['quiet verse'])

    def test_offline_page(self):
        self.tone(self.p)
        self.scan()
        self.con.execute("INSERT INTO notes(id,note) VALUES(1,'<b>note</b>')")
        self.scan()
        html = (self.state/'index.html').read_text()
        self.assertIn('&lt;b&gt;note&lt;/b&gt;', html)
        self.assertIn('Master 08.wav',html)

    def test_agent_lifecycle(self):
        from types import SimpleNamespace
        from contextlib import redirect_stdout
        import io
        import render_agent as agent
        job = self.state/'mock jobs/service.plist'
        ok = SimpleNamespace(returncode=0, stderr='')
        failure = SimpleNamespace(returncode=1,stderr='failed to load')
        with patch.object(agent,'AGENT',job), patch.object(agent.sys,'platform','darwin'), \
             patch('subprocess.run',return_value=ok), patch.object(agent,'launch') as launch, \
             redirect_stdout(io.StringIO()):
            launch.return_value=failure
            with self.assertRaises(RuntimeError):
                agent.manage('install',self.root,self.state,None)
            self.assertFalse(job.exists())
            launch.return_value=ok
            agent.manage('install',self.root,self.state,None)
            self.assertTrue(job.exists())
            with self.assertRaises(ValueError):
                agent.manage('install',self.root,self.state,None)
            agent.manage('uninstall',self.root,self.state,None)
            self.assertFalse(job.exists())
            self.assertTrue((self.state/'history.sqlite').exists())

    def test_late_stems_and_deltas(self):
        self.tone(self.p)
        self.scan()
        folder=self.project/'Master 08 Stems'
        folder.mkdir()
        def add(name,hz):
            t=np.arange(44100)/44100
            wavfile.write(folder/(name+'.wav'),44100,(5000*np.sin(2*np.pi*hz*t)).astype('int16'))
        for name,hz in [('01 Kick',80),('Bass',80),('Guitar',2000),('Lead Vocal',2000)]:
            add(name,hz)
        self.assertEqual(self.scan()['added'],[2])
        self.assertFalse(self.scan()['added'])
        latest=w.index(self.con)[0]
        for pair in latest['metrics']['pairs'].values():
            self.assertGreater(pair['sharedPct'],99)
        self.assertEqual(len(latest['priorities']),2)
        self.assertNotIn('stemHashes',w.dump(w.summary(self.con)))
        add('Bass',160)
        self.assertEqual(self.scan()['added'],[3])
        self.assertLess(w.pair(self.con,2,3)['delta']['sharedDeltaPoints']['kick-bass'],-90)

    def test_bad_stems_leave_master_intact(self):
        self.tone(self.p)
        d=self.project/'Master 08 Stems'
        d.mkdir()
        self.tone(d/'Kick.wav')
        self.tone(d/'Bass.wav',rate=48000)
        self.tone(d/'Guitar.wav')
        (d/'Vocal.wav').symlink_to(self.p)
        self.scan()
        pairs=w.index(self.con)[0]['metrics']['pairs']
        self.assertIn('rate',pairs['kick-bass']['status'])
        self.assertIn('missing',pairs['guitar-vocal']['status'])

    def test_private_sync(self):
        import render_sync as s
        import base64
        self.tone(self.p)
        self.scan()
        self.con.execute("INSERT INTO notes(id,note) VALUES(1,'sensitive')")
        self.assertEqual(w.summary(self.con,'Some other project'),[])
        report=w.summary(self.con,self.project.name)[0]
        repo='owner/private'
        ok=dict(full_name=repo,visibility='private',private=True)
        with patch.object(s,'api',return_value={'private':False}) as api:
            with self.assertRaises(RuntimeError):
                s.sync(repo,self.project.name,report)
            self.assertEqual(api.call_count,1)
        with patch.object(s,'api',side_effect=[ok,None,{}]) as api:
            self.assertEqual(s.sync(repo,self.project.name,report),'published')
            data=api.call_args.args[1]['content']
            body=base64.b64decode(data).decode()
            for key in ['sensitive',self.p.name,'palier','sha256','stemHashes',str(self.root)]:
                self.assertNotIn(key,body)
        old=dict(type='file',encoding='base64',content=data,sha='abc')
        with patch.object(s,'api',side_effect=[ok,old]) as api:
            self.assertEqual(s.sync(repo,self.project.name,report),'unchanged')
            self.assertEqual(api.call_count,2)
        with patch.object(s,'api',side_effect=[ok,old,{}]) as api:
            self.assertEqual(s.sync(repo,self.project.name,dict(report,id=2)),'published')
            self.assertEqual(api.call_args.args[1]['sha'],'abc')
        with patch.object(s,'api',side_effect=[ok,dict(old,content='e30=')]):
            with self.assertRaises(RuntimeError):
                s.sync(repo,self.project.name,report)
        with self.assertRaises(ValueError):
            s.validate(repo,None)

    def test_sync_once_per_change(self):
        import sys
        self.tone(self.p)
        args=['watcher','analyse','--state',str(self.state),'--root',str(self.root),
              '--github','owner/private','--share-project',self.project.name]
        with patch.object(sys,'argv',args), patch('render_sync.sync',return_value='published') as sync, \
             patch('time.sleep'), patch('builtins.print'), patch('os.umask'):
            self.assertEqual(w.main(),0)
            self.assertEqual(w.main(),0)
            self.assertEqual(sync.call_count,1)
            self.tone(self.p,amp=6100)
            self.assertEqual(w.main(),0)
            self.assertEqual(sync.call_count,2)

from pathlib import Path
import sqlite3
import tempfile
import unittest
from studio_memory import connect, remember, recall, scan, annotate, search


class MemoryTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.db = connect(self.root)
        self.addCleanup(self.db.close)
        self.event = dict(actor='artist',song='a',section='verse',role='bass',idea='short',vote='keep',
                          revision='r01',reason='leaves space')

    def test_scope_and_recall(self):
        remember(self.db,self.event)
        with self.assertRaises(sqlite3.IntegrityError):
            remember(self.db,self.event)
        self.assertFalse(recall(self.db,'b')['guidance'])
        for extra in [dict(actor='simulation'),dict(scope='band')]:
            with self.assertRaises(ValueError):
                remember(self.db, dict(self.event,**extra))
        remember(self.db, dict(self.event,scope='genre',adopt=True,genre='rock'))
        self.assertEqual(len(recall(self.db,'b','rock')['guidance']),1)
        remember(self.db,dict(self.event,revision='r02',vote='withdraw'))
        self.assertFalse(recall(self.db,'a')['guidance'])
        self.assertEqual(len(recall(self.db,'a')['history']),3)

    def test_patch_scan(self):
        f = self.root/'Piano.nki'
        f.write_bytes(b'example')
        scan(self.db,self.root)
        annotate(self.db,dict(file=str(f),tags=['dark','felt']))
        scan(self.db,self.root)
        self.assertTrue(search(self.db,'piano dark')[0]['available'])
        f.unlink()
        self.assertFalse(search(self.db,'felt')[0]['available'])

    def test_section_ranking(self):
        from studio_memory import direction_hints
        remember(self.db,dict(self.event,idea='feel:hold',scope='band',adopt=True))
        remember(self.db,dict(self.event,idea='feel:answer',revision='r02'))
        prefs = recall(self.db,'a')['guidance']
        self.assertEqual(direction_hints(prefs,'verse')['first'],'answer')
        self.assertEqual(direction_hints(prefs,'chorus')['first'],'hold')

import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, realpathSync, rmSync, readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { run } from '../cli.mjs'
import { forgeCore } from '../synthetic-song.mjs'
import { store } from '../store.mjs'

function temp(t) {
  const root = mkdtempSync(join(realpathSync(tmpdir()),'astro-theory-'))
  t.after(() => rmSync(root,{recursive:true,force:true}))
  return root
}

test('archive replays in a new process and independent runs produce identical MIDI and JSON', t => {
  const root = temp(t)
  const call = (command,dir=root) => run(command,'theory-riff','',[],dir)
  const preview = call('propose')
  assert.deepEqual(readdirSync(root),[])
  const saved = call('save-endings')
  assert.equal(saved.parentHash,preview.parentHash)
  assert.deepEqual(call('save-endings'),saved)
  assert.deepEqual(call('save-endings',temp(t)).files,saved.files)
  const fresh = execFileSync(process.execPath,['--input-type=module','-e',
    "import {recall} from './studio/theory/archive.mjs'; console.log(JSON.stringify(recall(process.argv[1])))",root])
  assert.deepEqual(JSON.parse(fresh),saved)
  const parts = ['original','A','B','C'].map(key => {
    const clip = forgeCore().parseMidiFile(readFileSync(join(saved.folder,key+'.mid')))
    assert.equal(clip.endTick,30720)
    const notes = clip.tracks[0].notes
    assert.ok(notes.every(n => n.tick+n.duration <= 29760 && n.channel === 0))
    return notes
  })
  for (const notes of parts) assert.deepEqual(notes.slice(0,12),parts[0].slice(0,12))
  assert.deepEqual(parts.map(ns => ns.slice(12).map(n => n.pitch)),[[41,41,36,36],[41,36],[41,40],[41]])
  writeFileSync(join(saved.folder,'A.mid'),'damaged')
  assert.throws(() => call('recall'),/checksum/)
})

test('a different parent cannot be overwritten by retrying the exercise', t => {
  const root = temp(t)
  const db = store('theory-riff',root)
  const other = db.commit(null,() => ({sourceHash:'other'}))
  assert.throws(() => run('save-endings','theory-riff','',[],root),/Stale/)
  assert.equal(db.head().hash,other.hash)
})

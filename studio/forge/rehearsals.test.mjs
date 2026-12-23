import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, realpathSync, rmSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { run } from '../cli.mjs'
import { library } from './library.mjs'

test('committed rehearsals immediately expose both passes, exact MIDI and timed rests', t=>{
  const root=realpathSync(mkdtempSync(join(tmpdir(),'rehearsals-')))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const band=library(root)
  const path=new URL('../keys-example.json',import.meta.url).pathname
  const saved=run('band','demo',null,['--request',path],root)
  assert.equal(band.list().length,8)
  assert.deepEqual(band.list('other'),[])
  assert.deepEqual(band.file('demo','band-r01-B-keys','part.mid'),readFileSync(join(saved.folder,'B-keys.mid')))
  const rest=JSON.parse(band.file('demo','band-r01-A-keys','notes.json'))
  assert.equal(rest.endTick,8*3840)
  assert.equal(rest.tracks[0].notes.length,0)
  assert.throws(()=>band.file('demo','band-r01-B-keys','score.json'))
})

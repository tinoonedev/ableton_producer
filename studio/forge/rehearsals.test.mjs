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

test('the four instrument generators feed the same review without manual sharing',t=>{
  const root=realpathSync(mkdtempSync(join(tmpdir(),'generated-')))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  for(const [command,example] of [['guitar','guitar'],['keys','keys-song'],['forge','forge']])
    run(command,'demo',null,['--request',new URL('../'+example+'-example.json',import.meta.url).pathname],root)
  const room=(...args)=>run('rehearsal','demo',null,args,root)
  const list=room().takes
  assert.deepEqual(new Set(list.map(r=>r.role)),new Set(['drums','bass','guitar','keys']))
  for(const row of list) {
    const {notes,project}=room('--take',row.revision)
    assert.ok(notes.tracks.some(t=>t.notes.length) && project)
    assert.equal(notes.endTick,row.endTick)
  }
  assert.throws(()=>library(root).file('demo','guitar-r01-bridge','project.json'))
})

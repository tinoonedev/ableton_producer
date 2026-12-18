import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, realpathSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { run } from '../cli.mjs'
import { installed } from './forge.mjs'
import { saveEndings } from './archive.mjs'
import { forgeCore } from '../synthetic-song.mjs'
import { checkBridge } from './arrangement.mjs'

test('Fui yo protects the T07 verse and changes only the bar 32 answer', {skip:!installed}, t => {
  const root = mkdtempSync(join(realpathSync(tmpdir()),'astro-form-'))
  t.after(() => rmSync(root,{recursive:true,force:true}))
  saveEndings(root)
  const build = () => run('arrange','fui-yo','',[],root)
  const saved = build()
  assert.deepEqual(build(),saved)
  const read = name => readFileSync(join(saved.folder,name))
  const {parts} = JSON.parse(read('score.json'))
  const parse = bytes => forgeCore().parseMidiFile(bytes)
  for (const role of Object.keys(parts)) {
    const clip = parse(read(role+'.mid'))
    assert.equal(clip.endTick,168960)
    const source = {keys:'major',space:'major',guide:'guide',drums:'drums-original',bass:'bass-original'}[role]
    const session = source.includes('-') ? 'theory-rhythm' : 'theory-voice'
    const original = parse(readFileSync(join(root,session,'r01',source+'.mid')))
    const verse = clip.tracks[0].notes.filter(n => n.tick>=15360 && n.tick<46080)
    assert.deepEqual(verse.map(n => ({...n,tick:n.tick-15360})),original.tracks[0].notes)
  }
  assert.equal(parts.keys.length-parts.space.length,3)
  for (const [startTick,endTickExclusive] of [[107519,107521],[122879,122881],[122880,122881]]) {
    assert.throws(() => checkBridge([...parts.keys,{startTick,endTickExclusive}],parts.space),/protected/)
  }
  assert.throws(() => checkBridge(parts.keys,parts.keys),/answer/)
})

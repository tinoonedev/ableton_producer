import { installed } from './forge.mjs'
import { saveEndings } from './archive.mjs'
import { store } from '../store.mjs'
import { sha } from '../inventory.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, realpathSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { run } from '../cli.mjs'
import { forgeCore } from '../synthetic-song.mjs'

test('T07 changes one chord tone or one syllable and recalls all four MIDI parts', t => {
  const root = mkdtempSync(join(realpathSync(tmpdir()),'astro-voice-'))
  t.after(() => rmSync(root,{recursive:true,force:true}))
  const build = () => run('voice','theory-riff','',[],root)
  const pack = build()
  assert.deepEqual(build(),pack)
  const read = name => readFileSync(join(pack.folder,name))
  const score = JSON.parse(read('score.json'))
  for (const [name,notes] of Object.entries(score.parts)) {
    const clip = forgeCore().parseMidiFile(read(name+'.mid'))
    assert.equal(clip.endTick,30720)
    assert.deepEqual(clip.tracks[0].notes,notes.map(n => ({tick:n.startTick,
      duration:n.endTickExclusive-n.startTick,velocity:n.velocity,pitch:n.pitch,channel:0})))
  }
  const {guide,late,major,minor} = score.parts
  assert.deepEqual(late,guide.map(n => n.syllable === 'fui' ?
    {...n,startTick:29040,endTickExclusive:29640} : n))
  assert.equal(guide.at(-2).startTick,27840)
  assert.equal(guide.at(-1).syllable,'yo')
  assert.equal(guide.at(-1).startTick,29760)
  assert.ok(major.every(n => n.endTickExclusive <= 29760))
  assert.equal(major[19].pitch,69)
  assert.deepEqual(minor,major.map((n,i) => i === 19 ? {...n,pitch:68,spelling:'Ab4'} : n))
})

test('invalid T05 audio cannot publish a voice comparison', {skip:!installed || !existsSync('.venv/bin/python')}, t => {
  const root = mkdtempSync(join(realpathSync(tmpdir()),'astro-voice-error-'))
  t.after(() => rmSync(root,{recursive:true,force:true}))
  saveEndings(root)
  const before = run('voice','theory-riff','',[],root)
  const bytes = Buffer.from('bad print')
  store('theory-listen',root).commit(null,({write}) => {
    write('bass.wav',bytes)
    return {printHash:sha(bytes),theoryHash:store('theory-riff',root).head().files['theory.json']}
  })
  assert.throws(() => run('voice','theory-riff','',['--audio'],root),/File format|RIFF/)
  assert.equal(store('theory-voice',root).head().hash,before.hash)
})

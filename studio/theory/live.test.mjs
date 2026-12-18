import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { forgeCore } from '../synthetic-song.mjs'
import { saveEndings } from './archive.mjs'
import { probe, reel } from './live.mjs'

test('probe covers each bass note at three octaves, reel keeps one reset bar per take', t => {
  const root = mkdtempSync(join(realpathSync(tmpdir()),'astro-reel-'))
  t.after(() => rmSync(root,{recursive:true,force:true}))
  saveEndings(root)
  const parse = bytes => forgeCore().parseMidiFile(bytes)
  assert.deepEqual(parse(probe()).tracks[0].notes.map(n => n.pitch),
    [34,36,38,40,41,46,48,50,52,53,58,60,62,64,65])
  assert.throws(() => reel(11,root),/probe/)
  for (const offset of [0,12,24]) {
    const result = parse(reel(offset,root))
    assert.equal(result.endTick,138240)
    const notes = result.tracks[0].notes
    assert.ok(notes.every(n => n.tick%34560+n.duration <= 29760))
    assert.deepEqual(notes.filter(n => n.tick%34560 === 26880).map(n => n.pitch-offset),[36,36,40])
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { realpathSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkSong } from './studio.mjs'
import { writeSyntheticSong } from './studio/synthetic-song.mjs'

function fixture(t) {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'astro-check-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return writeSyntheticSong(dir)
}

test('a synthetic song has the same three bars across the two projects and three MIDI files', t => {
  assert.deepEqual(checkSong(fixture(t)), { bars: 3, ticks: 10560, midi: 3 })
})

for (const [label, change, error] of [
  ['different grouping with identical length', b => { b.sections[0].group = '2+2+3' }, /Bar 1 .*grouping/],
  ['missing take', b => { b.sections[2].takes = [] }, /Bar 3 .*bass take/],
  ['old vocal guide', b => { b.guides.vocal.notes[0].pitch++ }, /guide is stale/]
]) {
  test(label, t => {
    const dir = fixture(t)
    const file = join(dir, 'sources/r01/bassforge.json')
    const bass = JSON.parse(readFileSync(file, 'utf8'))
    change(bass)
    writeFileSync(file, JSON.stringify(bass))
    assert.throws(() => checkSong(dir), error)
  })
}

test('a different melody with identical timing fails as the lead', t => {
  const dir = fixture(t)
  const output = join(dir, 'exports/r01')
  cpSync(join(output, 'voz-b.mid'), join(output, 'voz.mid'))
  assert.throws(() => checkSong(dir), /Lead MIDI differs/)
})

test('a single WAV is a valid sketch without Forge projects', async t => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'astro-wav-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const wav = Buffer.from('524946462600000057415645666d7420100000000100010080bb0000007701000200100064617461020000000100','hex')
  writeFileSync(join(dir, 'riff.wav'), wav)
  const { inventory } = await import('./studio/inventory.mjs')
  const [asset] = inventory(dir)
  assert.equal(asset.path, 'riff.wav')
  assert.equal(asset.frames, 1)
  assert.equal(asset.rights, 'unknown')
})

test('legacy check still requires Forge sources', t => {
  const dir = fixture(t)
  rmSync(join(dir, 'sources/r01/drumforge.json'))
  assert.throws(() => checkSong(dir), /ENOENT.*drumforge.json/)
})

test('MIDI-only sketch needs no audio', async t => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'astro-midi-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  cpSync(join(writeSyntheticSong(mkdtempSync(join(realpathSync(tmpdir()), 'astro-src-'))), 'exports/r01/voz.mid'), join(dir, 'idea.mid'))
  const { inventory } = await import('./studio/inventory.mjs')
  assert.deepEqual(inventory(dir).map(a => a.path), ['idea.mid'])
})

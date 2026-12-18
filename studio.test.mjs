import test from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkSong } from './studio.mjs'

const original = new URL('./songs/dos-cafes/', import.meta.url)

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'astro-check-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  cpSync(original, dir, { recursive: true, filter: path => !/\.(wav|m4a)$/.test(path) })
  return dir
}

test('Dos cafés has the same eight bars across the two projects and six MIDI files', t => {
  assert.deepEqual(checkSong(fixture(t)), { bars: 8, ticks: 30720, midi: 6 })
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

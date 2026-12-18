import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture, readPhrase, midi } from './phrase.mjs'
import { run } from '../cli.mjs'

test('read-only phrase retains the chart and incomplete sounding evidence separately', () => {
  const phrase = run('analyze','theory-riff','',[])
  assert.deepEqual(phrase.bars.map(b => b.chord), ['Dm','Bb','F','C','Dm','Bb','F','C'])
  assert.deepEqual(phrase.bars.map(b => b.startTick), Array.from({length:8},(_,i) => 3840*i))
  assert.equal(phrase.bars[6].startFrame,628364)
  assert.equal(phrase.bars[7].endTickExclusive,30720)
  const guitar = phrase.events.filter(n => n.role === 'guitar' && n.startTick < 3840)
  assert.deepEqual(guitar.map(n => n.spelling), ['D3','A3','D3'])
  assert.equal(midi('C4'),60)
  assert.equal(midi('Bb1'),34)
  assert.equal(midi('F#2'),42)
})

test('retain original offsets, enharmonic spelling and IDs without mutating input', () => {
  const source = fixture()
  const note = source.events.find(n => n.spelling === 'Bb2')
  Object.assign(note, { spelling:'A#2', startTick:3851, velocity:79 })
  const phrase = readPhrase(source)
  assert.deepEqual(phrase.events,source.events)
  note.pitch++
  assert.equal(phrase.events.find(n => n.id === note.id).pitch,46)
  assert.throws(() => readPhrase(source),/pitch/)
  note.pitch--
  source.events.push(note)
  assert.throws(() => readPhrase(source),/duplicate/)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { upright } from './upright.mjs'
import { pitchedMidi } from './archive.mjs'

test('upright keeps the exposed bridge and releases each chord before the next downbeat', () => {
  const notes = Array.from({length:44},(_,bar) => [65,69,74].map((pitch,i) => ({
    pitch,startTick:bar*3840+i*24,endTickExclusive:bar*3840+(bar===31 ? 1800 : 3000),velocity:70
  }))).flat()
  const original = structuredClone(notes)
  const take = upright(notes)
  assert.deepEqual(notes,original)
  assert.deepEqual(take.map(n=>n.pitch),notes.map(n=>n.pitch))
  assert.ok(take.slice(93,96).every(n=>n.endTickExclusive<=31*3840+1800))
  assert.ok(take[98].velocity>take[95].velocity)
  for (let i=0;i<44;i++) {
    const hand = take.slice(3*i,3*i+3)
    assert.equal(new Set(hand.map(n=>n.endTickExclusive)).size,3)
    assert.ok(hand.every(n=>n.startTick>=3840*i && n.startTick<n.endTickExclusive && n.endTickExclusive<3840*(i+1)))
  }
  pitchedMidi(take,{ppq:960,tempoMap:[{tick:0,bpm:110}],endTickExclusive:168960})
  assert.throws(()=>upright(notes.slice(1)))
  notes[95].startTick += 3840
  assert.throws(()=>upright(notes))
})

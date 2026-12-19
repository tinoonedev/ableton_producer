import test from 'node:test'
import assert from 'node:assert/strict'
import { variations } from './players.mjs'
import { pitchedMidi } from './theory/archive.mjs'
import { forgeCore } from './synthetic-song.mjs'

const event = (startTick,pitch,length) => ({startTick,endTickExclusive:startTick+length,pitch,velocity:80})
const parts = {
  bass:[event(149760,33,1440),event(151680,33,780)],
  drums:[event(151200,42,150),event(151680,36,150),event(151680,42,150),event(152160,42,150)],
  guide:[{...event(151680,52,1344),syllable:'PIE'}]
}

test('bar 40 edits affect one bass note or kick and preserve concurrent hats', () => {
  const snapshot = structuredClone(parts)
  const {bass,drums} = variations(parts)
  assert.deepEqual(parts,snapshot)
  assert.deepEqual(Object.values(bass).map(ns=>ns.at(-1)),[
    event(151680,33,300),event(151680,33,1440),event(151680,45,780)])
  for (const ns of Object.values(bass)) assert.deepEqual(ns.slice(0,-1),parts.bass.slice(0,-1))
  assert.deepEqual(Object.values(drums).map(ns=>ns.filter(n=>n.pitch===36).map(n=>n.startTick)),
    [[151200],[152160],[]])
  for (const ns of Object.values(drums)) {
    assert.deepEqual(ns.filter(n=>n.pitch===42),parts.drums.filter(n=>n.pitch===42))
    const midi = pitchedMidi(ns,{ppq:960,tempoMap:[{tick:0,bpm:110}],endTickExclusive:168960},9)
    const clip = forgeCore().parseMidiFile(midi)
    assert.equal(clip.endTick,168960)
    assert.ok(clip.tracks[0].notes.every(n=>n.channel===9))
  }
})

test('reject a moved vocal cue, changed source or collision across either edit boundary', () => {
  for (const edit of [p=>p.guide[0].startTick++,p=>p.bass[1].pitch++,p=>p.drums.splice(1,1),
    p=>p.bass.unshift(event(151679,33,2)),p=>p.bass.push(event(153119,33,2)),
    p=>p.drums.push(event(152160,36,150))]) {
    const copy = structuredClone(parts)
    edit(copy)
    assert.throws(()=>variations(copy))
  }
})

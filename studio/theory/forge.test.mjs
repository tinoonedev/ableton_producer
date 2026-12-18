import test from 'node:test'
import assert from 'node:assert/strict'
import { bassProject, drumProject, exportProject, installed } from './forge.mjs'
import { fixture } from './phrase.mjs'

const options = {skip:installed ? false : 'Requires local Drumforge and Bassforge checkouts'}

test('universal Bassforge export retains timing, articulation lengths and velocity after reload',options,() => {
  const events = fixture().events
  const p = bassProject('original',events)
  const exported = exportProject('bass',p)
  assert.deepEqual(exported.notes,events.filter(n => n.role === 'bass').map(n => ({
    tick:n.startTick,duration:n.endTickExclusive-n.startTick,pitch:n.pitch,velocity:n.velocity,channel:0
  })))
  assert.deepEqual(exportProject('bass',JSON.parse(JSON.stringify(p))),exported)
  p.rig.profile = 0
  assert.throws(() => exportProject('bass',p),/universal/)
})

test('reopen late drum switches and never silently accept a lost velocity edit',options,() => {
  const p = drumProject()
  const original = exportProject('drums',p)
  assert.equal(original.notes.length,93)
  assert.ok(original.notes.every(n => n.tick+n.duration <= 29760))
  const pickup = n => n.tick === 26400 && n.pitch === 36
  p.sections[6].steps['36:14'] = true
  const edited = exportProject('drums',p)
  assert.equal(edited.notes.filter(pickup).length,1)
  assert.deepEqual(edited.notes.filter(n => !pickup(n)),original.notes)
  p.sections[6].steps['0:36:56'] = 95
  // Future loaders may support this edit. In that case the velocity must survive.
  let reopened
  try { reopened = exportProject('drums',p) } catch (error) {
    assert.match(error.message,/Drumforge changed the MIDI on reopen/)
    return
  }
  assert.equal(reopened.notes.find(pickup).velocity,95)
})

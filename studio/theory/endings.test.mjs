import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './phrase.mjs'
import { compose, applyEnding } from './endings.mjs'
import { run } from '../cli.mjs'

test('one pitch separates A and B, C removes only the second attack', () => {
  const { candidates:[a,b,c] } = run('propose','theory-riff','',[])
  const [first,second] = a.delta.add
  assert.deepEqual(a.delta.add.map(n => [n.startTick,n.pitch]),[[23040,41],[26880,36]])
  assert.deepEqual(b.delta.add,[first,{ ...second, pitch:40, spelling:'E2' }])
  assert.deepEqual(c.delta.add,[first])
  assert.equal(b.harmony[1].label,'C/E')
  assert.equal(c.harmony[1],null)
  assert.ok(first.endTickExclusive < second.startTick)
  assert.ok(second.endTickExclusive <= 29760)
  assert.deepEqual(a.delta.remove,b.delta.remove)
  assert.deepEqual(b.delta.remove,c.delta.remove)
})

test('apply each proposal separately to the same untouched reference', () => {
  const p = fixture()
  const original = structuredClone(p)
  const pack = compose(p)
  for (const candidate of pack.candidates) {
    const after = applyEnding(p,candidate)
    assert.deepEqual(applyEnding(pack.reference,candidate),after)
    const earlier = n => n.role !== 'bass' || n.startTick < 23040
    assert.deepEqual(after.filter(earlier), p.events.filter(earlier))
    assert.deepEqual(after.filter(n => !earlier(n)),candidate.delta.add)
    after[0].pitch++
    assert.deepEqual(p,original)
  }
  p.bars[7].chord = 'Cm'
  assert.throws(() => compose(p),/F to C/)
})

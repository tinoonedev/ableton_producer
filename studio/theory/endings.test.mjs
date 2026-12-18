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

test('reject locked roles, a stale proposal, impossible ranges and crossing bass releases', () => {
  const p = fixture()
  const original = compose(p)
  assert.deepEqual(compose(fixture()),original)
  const [a] = original.candidates
  const old = p.events.find(n => n.role === 'bass' && n.startTick === 21120)
  old.endTickExclusive = 23040
  assert.doesNotThrow(() => compose(p))
  assert.throws(() => applyEnding(p,a),/Stale/)
  old.endTickExclusive++
  assert.throws(() => compose(p),/crosses/)
  assert.throws(() => compose({ ...fixture(), lockedRoles:['drums','guitar','bass'] }),/frozen/)
  assert.throws(() => compose({ ...fixture(), bassRange:[42,60] }),/F2.*range/)
  assert.throws(() => compose({ ...fixture(), bassRange:[42,20] }),/Invalid bass range/)
  const guitar = fixture()
  guitar.events.find(n => n.role === 'guitar' && n.startTick === 28800).endTickExclusive = 29761
  assert.throws(() => compose(guitar),/rest/)
})

test('reject proposed writes across either edge, into the protected beat or to other roles', () => {
  const p = fixture()
  const [a] = compose(p).candidates
  for (const change of [{startTick:23039},{endTickExclusive:30721},{endTickExclusive:29761},
    {role:'drums'}, {pitch:11,spelling:'B-1'}]) {
    const edited = structuredClone(a)
    Object.assign(edited.delta.add[0],change)
    assert.throws(() => applyEnding(p,edited),/outside|rest|range|Frozen/)
  }
  const bad = structuredClone(a)
  bad.delta.remove.push('guitar-1')
  assert.throws(() => applyEnding(p,bad),/Frozen/)
  const exact = structuredClone(a)
  exact.delta.add[1].endTickExclusive = 29760
  assert.doesNotThrow(() => applyEnding(p,exact))
})

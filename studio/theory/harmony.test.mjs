import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './phrase.mjs'
import { analyze, describeBass, transpose } from './harmony.mjs'
import { run } from '../cli.mjs'

test('the chart supplies quality while two guitar pitch classes leave the third open', () => {
  const source = fixture()
  const original = structuredClone(source)
  const { bars } = analyze(source)
  assert.deepEqual(bars[0].guitar, {
    notes:['D','A'], quality:'ambiguous', alternatives:['D','Dm']
  })
  assert.equal(bars[0].chord,'Dm')
  assert.deepEqual(source,original)
  assert.deepEqual(describeBass('C',40), { label:'C/E', degree:'third', semitones:4 })
  assert.equal(describeBass('Dm',41).degree,'third')
  assert.equal(describeBass('Dm',42).degree,'non-chord tone')
})

test('transpose up a whole tone without moving drums, IDs, or releases', () => {
  const original = analyze(fixture())
  const raised = run('analyze','theory-riff','',['--transpose','2'])
  assert.deepEqual(raised.bars.map(b => b.chord),['Em','C','G','D','Em','C','G','D'])
  assert.equal(raised.key,'Em')
  assert.equal(raised.events.find(n => n.id === 'guitar-2').spelling,'B3')
  assert.deepEqual(raised.bars.map(b => b.bass?.degree), original.bars.map(b => b.bass.degree))
  assert.equal(describeBass('D',42).label,'D/F#')
  for (const [i,n] of original.events.entries()) {
    const { pitch, spelling, ...rest } = raised.events[i]
    if (n.role === 'drums') assert.deepEqual(raised.events[i],n)
    else assert.deepEqual({ ...rest, pitch:pitch-2, spelling:n.spelling },n)
  }
  assert.throws(() => transpose(fixture(),1),/0 or 2/)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { clock } from '../timeline.mjs'
import { run } from '../cli.mjs'
import { readStudy, verifyStudy } from './meter.mjs'

test('both meter orders return to the same pulse and preserve the sung line', () => {
  const report = run('meter','first-study','',[])
  assert.deepEqual(report.returns,[7680,15360,23040,30720])
  assert.deepEqual(report.voz,[3840,11520,19200,26880])
  assert.deepEqual(report.A.secondBarDownbeats,[3360,11040,18720,26400])
  assert.deepEqual(report.B.secondBarDownbeats,[4320,12000,19680,27360])
  assert.deepEqual(report.A.groupStarts.slice(0,6),[0,1440,2400,3360,4800,6240])
  assert.deepEqual(report.B.groupStarts.slice(0,6),[0,1440,2880,4320,5760,6720])
  assert.throws(() => run('meter','first-study','',['--audio']),/invalid flags/)
})

test('the production clock still rejects both complete maps', () => {
  for (const {voice} of Object.values(readStudy())) {
    const meterMap = voice.meters.map(({tick,numerator,denominator}) => ({tick,meter:numerator+'/'+denominator}))
    assert.throws(() => clock({ppq:960,tempoMap:[{tick:0,bpm:108}],meterMap,
      sampleRate:48000,endTickExclusive:30720}),/4\/4/)
  }
})

test('detect one-tick drift, regrouping, lost sustains and shortened trailing rests', () => {
  const study = readStudy()
  const frozen = structuredClone(study)
  verifyStudy(study)
  assert.deepEqual(study,frozen)
  for (const [edit,reason] of [
    [s => s.A.drums.meters[7].tick++,/A drums/],
    [s => s.B.bassforge[2].group = '2+2+2+3',/B bassforge/],
    [s => s.A.drumforge[0].meter.grouping.reverse(),/A drumforge/],
    [s => s.B.voice.tracks[0].notes[4].duration = 480,/voice/],
    [s => s.A.chime.tracks[0].notes[0].duration = 3360,/chime/],
    [s => s.B['bass-universal'].endTick--,/B bass-universal/],
    [s => s.A.voice.tempos.push({tick:7680,bpm:109}),/A voice/],
    [s => { for (const take of Object.values(s)) take.voice.tracks[0].notes[19].tick++ },/voz/]
  ]) {
    const copy = structuredClone(study)
    edit(copy)
    assert.throws(() => verifyStudy(copy),reason)
  }
})

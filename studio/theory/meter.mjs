import { readFileSync } from 'node:fs'
import { isDeepStrictEqual as same } from 'node:util'
import { requireThat as check } from '../contracts/index.mjs'
import { forgeCore } from '../synthetic-song.mjs'

const roles = ['voice','chime','drums','bass-universal']
const eighth = 960/2
const groups = {7:[3,2,2],9:[3,3,3]}

export function readStudy() {
  const reader = forgeCore()
  const study = {}
  for (const id of ['A','B']) {
    const read = name => readFileSync(new URL('../../study/'+id+'/'+id+'-'+name,import.meta.url))
    const take = {}
    for (const role of roles) take[role] = reader.parseMidiFile(read(role+'.mid'))
    for (const role of ['drumforge','bassforge']) take[role] = JSON.parse(read(role+'.json')).sections
    study[id] = take
  }
  return study
}

// A score-specific audit in ticks. No playback clock or Arrangement conversion.
function verifyTake(id, take, order) {
  const meters = [], groupStarts = [], secondBarDownbeats = [], returns = []
  let tick = 0
  check(take.drumforge.length === 8 && take.bassforge.length === 8,id+' needs eight Forge sections per part')
  for (let i=0;i<8;i++) {
    const numerator = order[i%2]
    const grouping = groups[numerator]
    const kit = take.drumforge[i], bass = take.bassforge[i]
    check(kit.bars === 1 && same(kit.meter,{numerator,denominator:8,grouping}),id+' drumforge bar '+(i+1))
    check(bass.bars === 1 && bass.meter === numerator+'/8' && bass.group === grouping.join('+'),
      id+' bassforge bar '+(i+1))
    meters.push({tick,numerator,denominator:8})
    if (i%2) secondBarDownbeats.push(tick)
    for (const count of grouping) {
      groupStarts.push(tick)
      tick += count*eighth
    }
    if (i%2) returns.push(tick)
  }
  for (const role of roles) {
    const clip = take[role]
    check(clip.sourcePpq === 960 && clip.endTick === tick && same(clip.meters,meters) &&
      clip.tempos.length === 1 && clip.tempos[0].tick === 0 &&
      Math.round(60000000/clip.tempos[0].bpm) === Math.round(60000000/108) &&
      clip.tracks.length === 1 && clip.tracks[0].notes.length > 0,id+' '+role+' timing or track mismatch')
  }
  return {secondBarDownbeats,groupStarts,returns}
}

export function verifyStudy({A,B}) {
  const a = verifyTake('A',A,[7,9])
  const b = verifyTake('B',B,[9,7])
  check(same(a.returns,b.returns) && same(a.returns,[7680,15360,23040,30720]),'Phrase returns drifted')
  for (const role of ['voice','chime']) {
    check(same(A[role].tracks[0].notes,B[role].tracks[0].notes),role+' notes differ across takes')
  }
  const notes = A.voice.tracks[0].notes
  check(notes.length === 20,'Expected four five-syllable phrases')
  const voz = a.secondBarDownbeats.map((beat,i) => {
    const note = notes[i*5+4]
    check(note.tick === beat+eighth && note.tick === b.secondBarDownbeats[i]-eighth &&
      note.tick+note.duration > b.secondBarDownbeats[i] && note.tick+note.duration <= a.returns[i]-2*eighth,
      'Check voz placement, sustain and breath in phrase '+(i+1))
    return note.tick
  })
  return {ppq:960,bpm:108,returns:a.returns,voz,
    A:{secondBarDownbeats:a.secondBarDownbeats,groupStarts:a.groupStarts},B:{secondBarDownbeats:b.secondBarDownbeats,groupStarts:b.groupStarts}}
}

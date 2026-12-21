import { isDeepStrictEqual } from 'node:util'
import { bassRuntime, exportProject } from './theory/forge.mjs'
import { requireThat as check } from './contracts/index.mjs'

// Only neutral note events can be round-tripped without losing patch-specific controls.
export function editableBass(session, item, chords) {
  const bars = session.endTickExclusive/3840
  check(session.targetRole === 'bass' && item.kind === 'corrected' &&
    Number.isInteger(bars) && bars >= 1 && bars <= 32, 'Use a corrected 1–32 bar bass proposal')
  check(typeof chords === 'string' && chords.split('|').length === bars &&
    chords.split('|').every(c => c.trim()), 'Supply one chord per bar separated by |')
  const api = bassRuntime()
  const section = api.section('Riff',bars,chords,'4/4')
  const desired = item.events.map(e => {
    check(Number.isInteger(e.note) && e.channel === 0 && e.note >= 28 && e.note <= 60,
      'Use channel one, neutral bass range 28–60, without controllers')
    return {tick:e.startTick,duration:e.endTickExclusive-e.startTick,pitch:e.note,velocity:e.velocity,channel:0}
  }).sort((a,b)=>a.tick-b.tick)
  const notes = desired.map((n,i) => {
    check(i === 0 || desired[i-1].tick+desired[i-1].duration <= n.tick,'Monophonic bass required')
    return {id:'note-'+i,t:n.tick,d:n.duration,p:n.pitch,v:n.velocity,fx:'Open',shift:0}
  })
  Object.assign(section,{id:session.section,low:28,high:60,active:'bridge',
    takes:[{id:'bridge',name:item.id,notes}]})
  const project = structuredClone({version:1,title:session.songId,sections:[section],players:api.roster,
    tempos:[{tick:0,bpm:session.bpm}],guides:{},rig:{...api.defaultRig,profile:2,offset:0}})
  const clock = {bpm:session.bpm,end:session.endTickExclusive,sections:[{start:0,meter:'4/4'}]}
  const exported = exportProject('bass',JSON.parse(JSON.stringify(project)),clock)
  check(isDeepStrictEqual(desired,exported.notes),'Bassforge changed notes. Keep corrected MIDI.')
  return {project,bytes:exported.bytes}
}

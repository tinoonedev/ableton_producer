// Permanent specialist roles; their contributions are metadata and references to existing material.
// The established four-player score, MIDI export and preview contracts stay unchanged.
import { requireThat as check } from './contracts/index.mjs'

export const specialistRoster = Object.freeze({
  electronics:Object.freeze({name:'Berlin',role:'Electronic rhythm and synthesis',instruments:['Monark','Massive X','Reaktor','Maschine Central'],bus:'Electronics'}),
  lead:Object.freeze({name:'Evo',role:'Lead guitar and monophonic lead synth',instruments:['Electric Mint','Electric Storm Deluxe','Guitar Rig 7','Monark','Massive X'],bus:'Lead'})
})
export const specialistRoles = Object.freeze(Object.keys(specialistRoster))
const text=v=>typeof v==='string' && v.trim().length>0
const record=v=>v && typeof v==='object' && !Array.isArray(v)
export function specialistDetails(role,entry) {
  check(specialistRoles.includes(role) && record(entry),'Expected a specialist contribution')
  check(Object.keys(entry).every(k=>['status','gesture','lesson','source','handoff'].includes(k)) &&
    ['rest','existing'].includes(entry.status) && text(entry.gesture) && text(entry.lesson),
    'Specialist needs status, gesture and scoped lesson')
  if (entry.status==='rest') {
    check(entry.source===undefined && entry.handoff===undefined,'Rest needs no source or handoff')
  } else {
    check(record(entry.source) && Object.keys(entry.source).every(k=>['reference','passage'].includes(k)) &&
      text(entry.source.reference) && text(entry.source.passage),'Reference existing approved material and passage')
    const h=entry.handoff
    check(record(h) && Object.keys(h).every(k=>['platform','instrument','preset','channel','routing','notes'].includes(k)) &&
      ['platform','instrument','preset','routing','notes'].every(k=>text(h[k])) &&
      Number.isInteger(h.channel) && h.channel>=1 && h.channel<=16,'Expected specialist instrument handoff and routing')
  }
  return entry
}
export function inviteSpecialists(input) {
  if (input===undefined) return {}
  check(Array.isArray(input) && input.every(r=>specialistRoles.includes(r)) &&
    new Set(input).size===input.length,'Unknown or duplicate specialist')
  return Object.fromEntries(input.map(role=>[role,null]))
}
export function specialistsIn(score,complete=false) {
  if (score.specialists===undefined) return []
  check(record(score.specialists) && Object.keys(score.specialists).every(r=>specialistRoles.includes(r)),
    'Unknown rehearsal specialist')
  const roles=specialistRoles.filter(role=>Object.hasOwn(score.specialists,role))
  for (const role of roles) {
    const entry=score.specialists[role]
    if (complete || entry!==null) specialistDetails(role,entry)
  }
  return roles
}

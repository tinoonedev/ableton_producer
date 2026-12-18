import { requireThat as check, verifyEdit } from '../contracts/index.mjs'
import { sha } from '../inventory.mjs'
import { analyze, describeBass } from './harmony.mjs'
import { midi, readPhrase } from './phrase.mjs'

const intent = {
  story:'The narrator almost admits a mistake. Leave the final beat for the voice.',
  targetRole:'bass', startTick:23040, endTickExclusive:30720,
  restStartTick:29760, candidateCount:3, seed:17
}
const strategies = [
  ['direct','C2','Land with the kick on both downbeats. Does the admission sound deliberate?'],
  ['descending','E2','Step down under the C chord. Does the implied return to D make the admission more vulnerable?'],
  ['withdrawal',null,'Damp F before bar eight and leave the guitar to carry C. Does the last word feel exposed?']
]
const editable = n => n.role === 'bass' && n.startTick >= intent.startTick && n.endTickExclusive <= intent.endTickExclusive
const digest = p => sha(JSON.stringify(analyze(p)))

function attack(bar, spelling, length) {
  return { id:'ending-'+bar.id, role:'bass', spelling, pitch:midi(spelling),
    startTick:bar.startTick, endTickExclusive:bar.startTick+length,
    velocity:88, gesture:'finger attack with kick, then damp' }
}

function checkScope(p, add) {
  check(Array.isArray(p.lockedRoles) && ['drums','guitar'].every(role => p.lockedRoles.includes(role)) &&
    !p.lockedRoles.includes('bass'), 'Bass is frozen or the backing is unlocked')
  check(Array.isArray(p.bassRange) && p.bassRange.length === 2 &&
    p.bassRange.every(x => Number.isInteger(x) && x >= 0 && x <= 127) &&
    p.bassRange[0] <= p.bassRange[1], 'Invalid bass range')
  for (const n of p.events) {
    check(n.endTickExclusive <= intent.restStartTick, n.id+' occupies the protected final rest')
    check(n.role !== 'bass' || n.startTick >= intent.startTick || n.endTickExclusive <= intent.startTick,
      n.id+' crosses the bass edit. Keep its release or narrow the edit.')
  }
  for (const n of add) {
    check(editable(n), 'Note outside bass edit')
    check(n.endTickExclusive <= intent.restStartTick, 'Keep the last beat as a rest')
    check(n.pitch >= p.bassRange[0] && n.pitch <= p.bassRange[1],
      n.spelling+' outside bass range '+p.bassRange.join('–'))
  }
}

export function applyEnding(source, candidate) {
  const p = readPhrase(source)
  check(candidate.parentHash === digest(p), 'Stale theory parent. Analyze again.')
  const { remove,add } = candidate.delta
  checkScope(p,add)
  const after = [...p.events.filter(n => !remove.includes(n.id)), ...structuredClone(add)]
  verifyEdit(p.events,after,intent)
  const validated = readPhrase({ ...p, events:after }).events
  const bass = validated.filter(n => n.role === 'bass').sort((a,b) => a.startTick-b.startTick)
  check(bass.every((n,i) => !i || n.startTick >= bass[i-1].endTickExclusive), 'Overlapping bass notes')
  return validated
}

export function compose(source) {
  const p = readPhrase(source)
  const [f,c] = p.bars.slice(-2)
  check(f.chord === 'F' && c.chord === 'C', 'This ending exercise requires F to C')
  const parentHash = digest(p)
  const candidates = strategies.map(([id,second,explanation],i) => {
    const add = [attack(f,'F2',2880)]
    if (second) add.push(attack(c,second,2640))
    const candidate = {
      id, label:'ABC'[i], parentHash, ruleVersion:1, explanation,
      delta:{ remove:p.events.filter(editable).map(n => n.id), add },
      harmony:[describeBass(f.chord,add[0].pitch),second ? describeBass(c.chord,add[1].pitch) : null]
    }
    const events = applyEnding(p,candidate)
    check(add.every(n => events.some(k => k.role === 'drums' && k.startTick === n.startTick)),
      'The required kick downbeat is missing')
    return candidate
  })
  return { schemaVersion:1, status:'proposal', parentHash, intent:structuredClone(intent),
    reference:analyze(p), candidates, warning:'Sounding pitches only. Prime Bass mapping is unverified.' }
}

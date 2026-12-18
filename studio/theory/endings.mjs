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

export function applyEnding(source, candidate) {
  const p = readPhrase(source)
  check(candidate.parentHash === digest(p), 'Stale theory parent. Analyze again.')
  const { remove,add } = candidate.delta
  const after = [...p.events.filter(n => !remove.includes(n.id)), ...structuredClone(add)]
  verifyEdit(p.events,after,intent)
  return readPhrase({ ...p, events:after }).events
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

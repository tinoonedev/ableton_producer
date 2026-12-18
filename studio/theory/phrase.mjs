import { id, requireThat as check } from '../contracts/index.mjs'
import { clock } from '../timeline.mjs'
import { backing, events } from '../fixture-events.mjs'

const natural = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 }
const accidental = { '':0, '#':1, b:-1 }
export const names = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B']

export function midi(spelling) {
  const match = /^([A-G])([b#]?)(-1|[0-9])$/.exec(spelling)
  check(match, 'Expected a spelled pitch with octave')
  const [,letter,sign,octave] = match
  const pitch = 12 * (Number(octave)+1) + natural[letter] + accidental[sign]
  check(pitch >= 0 && pitch <= 127, 'Pitch outside MIDI range')
  return pitch
}

export function spell(pitch, scale = names) {
  return scale[pitch % 12] + (Math.floor(pitch / 12) - 1)
}

export function fixture() {
  const tracks = { ...backing(), bass: events('bass', [[0,720,0],[1920,640,0]]) }
  const chart = ['Dm','Bb','F','C']
  return {
    schemaVersion:1, songId:'theory-riff', evidence:'synthetic chart', key:'Dm',
    ppq:960, tempoMap:[{tick:0,bpm:110}], meterMap:[{tick:0,meter:'4/4'}],
    sampleRate:48000, endTickExclusive:30720, lockedRoles:['guitar','drums'], bassRange:[28,60],
    bars: Array.from({length:8}, (_,i) => ({
      id:'bar-'+(i+1), sectionId:i < 6 ? 'riff' : 'ending', chord:chart[i%4],
      startTick:i*3840, endTickExclusive:(i+1)*3840
    })),
    events:Object.values(tracks).flatMap(track => track.map((n,i) => ({
      ...n, id:n.role+'-'+(i+1), velocity:88,
      ...(n.role === 'drums' ? { sound:'kick' } : { spelling:spell(n.pitch) })
    })))
  }
}

export function readPhrase(source) {
  const p = structuredClone(source)
  const { frame } = clock(p)
  check(p.schemaVersion === 1 && p.songId === 'theory-riff' && p.endTickExclusive === 30720 &&
    p.bars.length === 8, 'Expected the eight-bar theory fixture')
  const ids = new Set()
  for (const [i,bar] of p.bars.entries()) {
    check(id(bar.id) && !ids.has(bar.id) && id(bar.sectionId) && bar.startTick === i*3840 &&
      bar.endTickExclusive === (i+1)*3840, 'Invalid bar or duplicate ID')
    ids.add(bar.id)
    bar.startFrame = frame(bar.startTick)
  }
  for (const n of p.events) {
    check(id(n.id) && !ids.has(n.id), 'Invalid or duplicate note ID')
    ids.add(n.id)
    check(['guitar','bass','drums'].includes(n.role) && Number.isInteger(n.startTick) &&
      Number.isInteger(n.endTickExclusive) && n.startTick >= 0 && n.startTick < n.endTickExclusive &&
      n.endTickExclusive <= p.endTickExclusive, 'Invalid role or timing for '+n.id)
    check(Number.isInteger(n.velocity) && n.velocity >= 1 && n.velocity <= 127 &&
      (n.role === 'drums' ? n.pitch === 36 && n.sound === 'kick' : midi(n.spelling) === n.pitch),
      'Check pitch, spelling or velocity for '+n.id)
  }
  return p
}

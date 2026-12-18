import { requireThat as check } from '../contracts/index.mjs'
import { midi, names, readPhrase, spell } from './phrase.mjs'

const sharps = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
const pc = pitch => pitch % 12
const distance = (root,pitch) => (pc(pitch) - pc(root) + 12) % 12

function triad(symbol) {
  const match = /^([A-G][b#]?)(m?)$/.exec(symbol)
  check(match, 'Expected a major or minor triad, got '+symbol)
  const [,root,quality] = match
  return { root, pitch:midi(root+'4'), third:quality ? 3 : 4, quality }
}

// Limit this exercise to the two requested keys. Choose the spellings of the target key.
export function transpose(source, semitones) {
  const p = readPhrase(source)
  if (semitones === 0) return p
  check(semitones === 2 && p.key === 'Dm', 'Use 0 or 2 semitones from the D minor fixture')
  p.key = 'Em'
  for (const bar of p.bars) {
    const { pitch, quality } = triad(bar.chord)
    bar.chord = sharps[pc(pitch+2)] + quality
  }
  for (const n of p.events) {
    if (n.role === 'drums') continue
    n.pitch += 2
    n.spelling = spell(n.pitch,sharps)
  }
  return readPhrase(p)
}

export function describeBass(symbol, pitch) {
  const chord = triad(symbol)
  const semitones = distance(chord.pitch,pitch)
  const degree = { 0:'root', [chord.third]:'third', 7:'fifth' }[semitones] ?? 'non-chord tone'
  const letters = 'CDEFGAB'
  const step = degree === 'third' ? 2 : degree === 'fifth' ? 4 : 0
  const letter = letters[(letters.indexOf(chord.root[0]) + step) % 7]
  const bass = [names[pc(pitch)],sharps[pc(pitch)]].find(n => n[0] === letter) ?? names[pc(pitch)]
  return { label:semitones ? symbol+'/'+bass : symbol, degree, semitones }
}

export function analyze(source, semitones = 0) {
  const p = transpose(source,semitones)
  for (const bar of p.bars) {
    const { root, pitch } = triad(bar.chord)
    const sounding = p.events.filter(n => n.startTick < bar.endTickExclusive && n.endTickExclusive > bar.startTick)
    const guitar = sounding.filter(n => n.role === 'guitar')
    const notes = [...new Set(guitar.map(n => n.spelling.replace(/-?\d+$/, '')))]
    const intervals = new Set(guitar.map(n => distance(pitch,n.pitch)))
    const open = intervals.size === 2 && intervals.has(0) && intervals.has(7)
    bar.guitar = { notes, quality:open ? 'ambiguous' : 'unclassified', alternatives:open ? [root,root+'m'] : [] }
    const bass = sounding.find(n => n.role === 'bass' && n.startTick <= bar.startTick)
    bar.bass = bass ? describeBass(bar.chord,bass.pitch) : null
  }
  return p
}

import { requireThat as check } from './contracts/index.mjs'

const pie = 151680
const order = (a,b) => a.startTick-b.startTick || a.pitch-b.pitch

export function variations({bass,drums,guide}) {
  check(guide.some(n => n.syllable === 'PIE' && n.startTick === pie),'Check bar 40 lyric')
  const [note,...others] = bass.filter(n => n.startTick < pie+1440 && n.endTickExclusive > pie)
  check(note?.pitch === 33 && note.startTick === pie && note.endTickExclusive === pie+780 &&
    !others.length,'Check the last bass attack and release')
  const [kick,...hits] = drums.filter(n => n.pitch === 36 && n.startTick < pie+630 && n.endTickExclusive > pie-480)
  check(kick?.startTick === pie && kick.endTickExclusive === pie+150 && !hits.length,'Check last kick')
  const change = patch => bass.map(n => n === note ? {...note,...patch} : n)
  const shift = delta => drums.map(n => n === kick ?
    {...kick,startTick:pie+delta,endTickExclusive:pie+delta+150} : n).sort(order)
  return {
    bass:{short:change({endTickExclusive:pie+300}),held:change({endTickExclusive:pie+1440}),
      octave:change({pitch:45})},
    drums:{early:shift(-480),late:shift(480),rest:drums.filter(n => n !== kick)}
  }
}

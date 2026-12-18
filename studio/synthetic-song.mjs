import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

// A small invented song for software tests: three bars (4/4, 3/4, 4/4) at 120 BPM.
// It follows the saved-song layout that checkSong reads and holds no private material.
const PPQ = 960
const bars = [
  { meter: '4/4', numerator: 4, denominator: 4, groups: [2, 2] },
  { meter: '3/4', numerator: 3, denominator: 4, groups: [3] },
  { meter: '4/4', numerator: 4, denominator: 4, groups: [2, 2] }
]
const lengths = bars.map(bar => PPQ * 4 * bar.numerator / bar.denominator)
const total = lengths.reduce((a, b) => a + b, 0)
const lead = [[0, 62, 480], [960, 64, 480], [3840, 65, 960], [6720, 62, 960]]

export function forgeCore() {
  return createRequire(import.meta.url)(process.env.DRUMFORGE_CORE
    ? resolve(process.env.DRUMFORGE_CORE)
    : '../../midi_drummer/drumforge-core.js')
}

function midiFromNotes(forge, notes, variation = 0) {
  const events = []
  events.meter = { numerator: 4, denominator: 4 }
  let tick = 0
  bars.forEach((bar, i) => {
    if (i && bar.meter !== bars[i - 1].meter) events.push({ tick, type: 'timeSignature', meter: bar })
    tick += lengths[i]
  })
  for (const [start, pitch, length] of notes) {
    events.push({ tick: start, type: 'on', note: pitch + variation, velocity: 90 })
    events.push({ tick: start + length, type: 'off', note: pitch + variation })
  }
  events.endTick = total
  return forge.encodeMidi(events, 120)
}

export function writeSyntheticSong(dir) {
  const forge = forgeCore()
  const kit = {
    version: 4, title: 'Synthetic', genre: 'rock', drummer: 'studio', personaId: 'main',
    personas: [{ id: 'main', name: 'Band', style: 'rock', feel: 'studio', virtuoso: false }],
    drumMap: 'gm', tempo: 120, swing: 0, humanize: 0, fillIntensity: 0, seed: 1,
    meter: { numerator: 4, denominator: 4, grouping: [2, 2] },
    sections: bars.map((bar, i) => ({
      id: 's' + i, type: 'A section', bars: 1, energy: 50, fill: false, seed: i + 1,
      steps: {}, meter: { numerator: bar.numerator, denominator: bar.denominator, grouping: bar.groups }
    }))
  }
  const song = {
    schemaVersion: 1, title: 'Synthetic', revision: 'r01', status: 'proposal',
    midiFiles: ['drums', 'bass-universal', 'voz'], language: 'en', ppq: PPQ,
    tempo: [{ tick: 0, quarterBpm: 120 }],
    sections: [{
      id: 'line-1', lyric: 'La la.', startTick: 0,
      bars: bars.map(bar => ({ meter: bar.meter, groups: bar.groups, take: 't0' })),
      vocal: lead.map(([onsetTick, pitch, durationTicks]) => ({ onsetTick, pitch, durationTicks }))
    }],
    question: 'Does the change feel natural?'
  }
  const bass = {
    version: 1, title: 'Synthetic', tempos: [{ tick: 0, bpm: 120 }],
    guides: { vocal: { name: 'voz.mid', end: total, notes: lead.map(([tick, pitch, duration]) => ({ tick, pitch, duration })) } },
    sections: bars.map((bar, i) => ({
      id: 's' + i, name: 'A section', bars: 1, meter: bar.meter, group: bar.groups.join('+'),
      active: 't0', takes: [{ id: 't0' }]
    }))
  }
  const bassNotes = []
  let start = 0
  for (const length of lengths) {
    bassNotes.push([start, 40, 480])
    start += length
  }
  const output = join(dir, 'exports/r01')
  const source = join(dir, 'sources/r01')
  mkdirSync(output, { recursive: true })
  mkdirSync(source, { recursive: true })
  writeFileSync(join(dir, 'song.json'), JSON.stringify(song))
  writeFileSync(join(source, 'drumforge.json'), JSON.stringify(kit))
  writeFileSync(join(source, 'bassforge.json'), JSON.stringify(bass))
  writeFileSync(join(output, 'drums.mid'), forge.encodeMidi(forge.buildEvents(kit), kit.tempo))
  writeFileSync(join(output, 'bass-universal.mid'), midiFromNotes(forge, bassNotes))
  writeFileSync(join(output, 'voz.mid'), midiFromNotes(forge, lead))
  writeFileSync(join(output, 'voz-b.mid'), midiFromNotes(forge, lead, 2))
  writeFileSync(join(dir, 'decisions.jsonl'), JSON.stringify({ status: 'proposal', note: 'Synthetic fixture.' }) + '\n')
  return dir
}

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual as same } from 'node:util'

const root = dirname(fileURLToPath(import.meta.url))
const read = file => readFileSync(file, 'utf8')
const json = file => JSON.parse(read(file))
const validId = id => typeof id === 'string' && /^[a-z0-9][a-z0-9_-]*$/i.test(id)
function expect(ok, reason) {
  if (!ok) throw new Error(reason)
}

function expand(sections) {
  return sections.flatMap(s => {
    expect(Number.isInteger(s.bars) && s.bars >= 1 && s.bars <= 64, 'Invalid Forge section length')
    return Array(s.bars).fill(s)
  })
}

// Use the reader from the same Drumforge checkout that writes the drum MIDI.
export function checkSong(folder) {
  const forge = createRequire(import.meta.url)(process.env.DRUMFORGE_CORE
    ? resolve(process.env.DRUMFORGE_CORE)
    : '../midi_drummer/drumforge-core.js')
  const song = json(join(folder, 'song.json'))
  expect(validId(song.revision), 'Invalid revision')
  expect(song.schemaVersion === 1 && song.ppq === forge.TICKS_PER_QUARTER, 'Expected schema 1 and 960 PPQ')
  const source = join(folder, 'sources', song.revision)
  const output = join(folder, 'exports', song.revision)
  const kit = json(join(source, 'drumforge.json'))
  const bass = json(join(source, 'bassforge.json'))
  const drums = expand(kit.sections)
  const takes = expand(bass.sections)
  const timeline = new Map()
  const voice = []
  let tick = 0
  for (const section of song.sections) {
    expect(section.startTick === tick, section.id + ' should start at tick ' + tick)
    for (const note of section.vocal) {
      voice.push([tick + note.onsetTick, note.pitch, note.durationTicks])
    }
    for (const bar of section.bars) {
      const i = timeline.size
      const label = 'Bar ' + (i + 1) + ' · '
      const [num, den] = bar.meter.split('/').map(Number)
      const length = song.ppq * 4 * num / den
      expect(Number.isInteger(length) && length > 0 && bar.groups.every(n => Number.isInteger(n) && n > 0)
        && bar.groups.reduce((a, b) => a + b, 0) === num, label + 'invalid meter or grouping')
      const meter = drums[i]?.meter ?? kit.meter
      expect(drums[i] && meter.numerator === num && meter.denominator === den
        && same(meter.grouping, bar.groups), label + 'Drumforge meter or grouping differs')
      const s = takes[i]
      expect(s?.meter === bar.meter && s.group === bar.groups.join('+'), label + 'Bassforge meter or grouping differs')
      expect(s.active === bar.take && s.takes.some(t => t.id === bar.take), label + 'missing or changed bass take')
      timeline.set(tick, bar.meter)
      tick += length
    }
  }
  expect(tick && drums.length === timeline.size && takes.length === timeline.size, 'Bar counts differ')
  expect(song.tempo.length === 1 && song.tempo[0].tick === 0 && song.tempo[0].quarterBpm === kit.tempo,
    'This check expects one tempo shared with Drumforge')
  const files = song.midiFiles
  expect(['drums', 'bass-universal', 'voz'].every(key => files.includes(key)), 'Missing required MIDI role')
  for (const name of files) {
    expect(validId(name), 'Invalid MIDI role')
    const bytes = readFileSync(join(output, name + '.mid'))
    const clip = forge.parseMidiFile(bytes)
    expect(clip.sourcePpq === song.ppq && clip.endTick === tick, name + ' · check PPQ and final rest')
    expect(clip.tempos.every(t => Math.abs(t.bpm - kit.tempo) < 0.001), name + ' · tempo differs')
    for (const event of clip.meters) {
      expect(timeline.get(event.tick) === event.numerator + '/' + event.denominator,
        name + ' · unexpected meter at tick ' + event.tick)
    }
    let active
    const changes = new Map(clip.meters.map(m => [m.tick, m.numerator + '/' + m.denominator]))
    for (const [at, meter] of timeline) {
      active = changes.get(at) ?? active
      expect(active === meter, name + ' · missing meter change at tick ' + at)
    }
    const notes = clip.tracks.flatMap(track => track.notes)
    expect(notes.length > 0, name + ' · empty MIDI')
    if (name === 'drums') {
      expect(bytes.equals(forge.encodeMidi(forge.buildEvents(kit), kit.tempo)), 'Drumforge export differs from source')
    }
    if (name === 'voz') {
      const actual = notes.map(n => [n.tick, n.pitch, n.duration])
      expect(same(actual, voice), 'Lead MIDI differs from the written vocal')
      const guide = bass.guides.vocal.notes.map(n => [n.tick, n.pitch, n.duration])
      expect(same(actual, guide), 'Bassforge vocal guide is stale')
    }
  }
  return { bars: timeline.size, ticks: tick, midi: files.length }
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  try {
    const [, , command, id] = process.argv
    expect(validId(id), 'Use node studio.mjs <command> <song-id>')
    const folder = join(root, 'songs', id)
    if (command === 'bridge') {
      const { bridge } = await import('./studio/bridge.mjs')
      console.log(JSON.stringify(bridge(id, process.argv.slice(4)), null, 2))
    } else if (command !== 'check' && (command !== 'resume' || id === 'lab-riff')) {
      const { run } = await import('./studio/cli.mjs')
      console.log(JSON.stringify(run(command, id, folder, process.argv.slice(4)), null, 2))
    } else {
      const song = json(join(folder, 'song.json'))
      console.log(song.title, song.revision, '·', song.status)
      if (command === 'check') {
        const result = checkSong(folder)
        console.log(result.bars, 'bars ·', result.ticks, 'ticks ·', result.midi, 'MIDI files checked')
      } else {
        const entries = read(join(folder, 'decisions.jsonl')).trim().split(/\r?\n/).map(line => JSON.parse(line))
        for (const entry of entries.slice(-5)) console.log(entry.status, '·', entry.note)
        console.log('Next ·', song.question)
        console.log(join(folder, 'exports', song.revision))
      }
    }
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}

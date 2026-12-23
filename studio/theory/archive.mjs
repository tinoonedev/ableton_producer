import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isDeepStrictEqual as same } from 'node:util'
import { requireThat as check } from '../contracts/index.mjs'
import { forgeCore } from '../synthetic-song.mjs'
import { store } from '../store.mjs'
import { compose, applyEnding } from './endings.mjs'
import { fixture } from './phrase.mjs'
import { pitchedTrack } from '../pitched-track.mjs'

// Format 0, channel 1, monophonic sounding pitch. Drumforge's writer targets channel 10.
export function bassMidi(events, reference) {
  const notes = events.filter(n => n.role === 'bass').sort((a,b) => a.startTick-b.startTick)
  check(notes.every((n,i) => !i || n.startTick >= notes[i-1].endTickExclusive), 'Bass overlaps a previous note')
  return pitchedMidi(notes,reference)
}

export function pitchedMidi(notes, reference, channel = 0) {
  const bpm = reference.tempoMap[0].bpm
  const bytes = Buffer.from(pitchedTrack(notes,reference,channel))
  const clip = forgeCore().parseMidiFile(bytes)
  const expected = notes.map(n => ({ tick:n.startTick, duration:n.endTickExclusive-n.startTick,
    pitch:n.pitch, velocity:n.velocity, channel }))
  check(clip.sourcePpq === reference.ppq && clip.endTick === reference.endTickExclusive &&
    Math.abs(clip.tempos[0].bpm-bpm) < .001 && clip.meters[0].numerator === 4 &&
    clip.meters[0].denominator === 4 && same(clip.tracks[0].notes,expected), 'Pitched MIDI readback mismatch')
  return bytes
}

export function recall(root) {
  const db = store('theory-riff',root)
  const head = db.head()
  check(head?.data.kind === 'theory-proposals', 'Run save-endings theory-riff first')
  const pack = JSON.parse(readFileSync(join(head.folder,'theory.json'),'utf8'))
  check(pack.parentHash === head.data.sourceHash && same(compose(pack.reference),pack),
    'Saved proposals differ from replay. Keep the archived version and check the rule version.')
  return { revision:head.revision, folder:head.folder, status:pack.status, files:head.files,
    parentHash:pack.parentHash, warning:pack.warning }
}

export function saveEndings(root) {
  const db = store('theory-riff',root)
  const pack = compose(fixture())
  const { reference, parentHash } = pack
  const head = db.head()
  if (head) {
    check(head.data.sourceHash === parentHash, 'Stale theory parent. Keep the existing revision.')
    return recall(root)
  }
  db.commit(null, ({write}) => {
    write('theory.json',pack)
    write('original.mid',bassMidi(reference.events,reference))
    for (const c of pack.candidates) {
      write(c.label+'.mid',bassMidi(applyEnding(reference,c),reference))
    }
    return { kind:'theory-proposals', sourceHash:parentHash }
  })
  return recall(root)
}

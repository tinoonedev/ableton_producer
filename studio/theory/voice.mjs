import { spawnSync } from 'node:child_process'
import { randomInt } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { forgeCore } from '../synthetic-song.mjs'
import { inventory } from '../inventory.mjs'
import { rhythm } from './rhythm.mjs'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isDeepStrictEqual as same } from 'node:util'
import { requireThat as check } from '../contracts/index.mjs'
import { store } from '../store.mjs'
import { pitchedMidi } from './archive.mjs'
import { fixture, midi } from './phrase.mjs'

// Absolute quarter beats, duration, pitch, syllable and stressed vowel.
const line = [
  [3.5,.45,'F3','guar'], [4,.9,'Bb3','dé','e'], [5,.55,'A3','los'],
  [5.75,.45,'F3','pe'], [6.25,1,'Bb3','da','a'], [7.25,.5,'F3','zos'],
  [8,.45,'F3','en'], [8.5,.55,'G3','un'], [9.5,.45,'A3','ca'], [10,2.5,'G3','jón','o'],
  [16,.45,'F3','me'], [16.5,.4,'G3','pre'], [17,.75,'A3','gun'],
  [18,.9,'D4','tas','a'], [19,.5,'C4','te'], [20,.85,'Bb3','quién','e'],
  [21,.8,'A3','rom'], [22,1.2,'Bb3','pió','o'], [23.5,.4,'G3','tu'],
  [24,1.85,'C4','ta','a'], [26,.7,'F3','za'], [29,.625,'G3','fui','i'], [31,1,'E3','yo','o']
]
const voicings = {Dm:['F4','A4','D5'], Bb:['F4','Bb4','D5'], F:['F4','A4','C5'], C:['E4','G4','C5']}

function score(reference) {
  const guide = line.map(([beat,length,spelling,syllable,vowel],i) => ({
    id:'guide-'+i, syllable, stressedVowel:vowel ?? null, spelling, pitch:midi(spelling),
    velocity:vowel ? 85 : 65, startTick:beat*960, endTickExclusive:Math.round((beat+length)*960)
  }))
  const late = guide.map(n => n.syllable === 'fui' ?
    {...n,startTick:n.startTick+1200,endTickExclusive:n.endTickExclusive+1200} : n)
  const major = reference.bars.flatMap(bar => voicings[bar.chord].map((spelling,i) => ({
    id:bar.id+'-key-'+i, spelling, pitch:midi(spelling), velocity:[62,75,54][i],
    startTick:bar.startTick+i*24, endTickExclusive:bar.startTick+2640-i*60
  })))
  const minor = major.map(n => n.id === 'bar-7-key-1' ? {...n,spelling:'Ab4',pitch:midi('Ab4')} : n)
  return {schemaVersion:1,status:'proposal', bpm:110, ppq:960, meter:'4/4',
    lyric:'Guardé los pedazos en un cajón. Me preguntaste quién rompió tu taza. Fui yo.',
    cue:'Respirá después de cajón y de taza. Sostené la o de yo.',
    parts:{guide,late,major,minor}}
}

export function voice(root) {
  const db = store('theory-voice',root)
  const reference = fixture()
  const draft = score(reference)
  if (!db.head()) db.commit(null,({write}) => {
    write('score.json',draft)
    for (const [key,notes] of Object.entries(draft.parts)) write(key+'.mid',pitchedMidi(notes,reference))
    return {kind:'voice-score'}
  })
  const saved = db.load('r01')
  check(saved.data.kind === 'voice-score' && same(JSON.parse(readFileSync(join(saved.folder,'score.json'))),draft),
    'Review archived voice score before reuse')
  return {folder:saved.folder,revision:saved.revision,hash:saved.hash,lyric:draft.lyric,cue:draft.cue}
}

export function hearVoice(root) {
  const pack = voice(root)
  const db = store('theory-voice',root)
  const band = rhythm(root)
  const print = store('theory-listen',root).load('r01')
  check(print.data.theoryHash === store('theory-rhythm',root).load('r01').data.sourceHash &&
    print.data.printHash === print.files['bass.wav'],'Review T05 bass source')
  if (db.head().hash === pack.hash) db.commit(pack.hash,({stage,write}) => {
    const orders = {}
    for (const key of ['harmony','phrasing']) orders[key] = randomInt(2) ? [key,'reference'] : ['reference',key]
    const drums = forgeCore().parseMidiFile(readFileSync(join(band.folder,'drums-original.mid'))).tracks[0].notes
    const {parts} = JSON.parse(readFileSync(join(pack.folder,'score.json')))
    const path = name => fileURLToPath(new URL('../../'+name,import.meta.url))
    const result = spawnSync(path('.venv/bin/python'),[path('workers/audio/voice.py')],{
      cwd:stage,input:JSON.stringify({parts,drums,orders,bass:join(print.folder,'bass.wav')}),encoding:'utf8',timeout:60000
    })
    if (result.error) throw result.error
    check(result.status === 0,result.stderr || 'Voice worker stopped')
    const qc = JSON.parse(result.stdout)
    const files = inventory(stage)
    for (const key of ['backing-major','backing-minor','reference','harmony','phrasing','compare-harmony','compare-phrasing']) {
      const file = files.find(f => f.path === key+'.wav')
      const frames = key.startsWith('compare-') ? 2*(885818-418909) : 885818
      check(file?.frames === frames && file.channels === 2 && file.sampleRate === 48000,'Invalid preview '+key)
    }
    check(store('theory-listen',root).load('r01').hash === print.hash &&
      store('theory-rhythm',root).load('r01').hash === band.hash,'Backing changed during render')
    write('qc.json',qc)
    return {kind:'voice-comparison',orders,printHash:print.hash,bandHash:band.hash}
  })
  const head = db.head()
  check(head.data.kind === 'voice-comparison' && head.parentHash === pack.hash &&
    head.data.printHash === print.hash && head.data.bandHash === band.hash,'Stale voice comparison')
  return {folder:head.folder,score:pack.folder,lyric:pack.lyric,cue:pack.cue,
    harmony:join(head.folder,'compare-harmony.wav'),phrasing:join(head.folder,'compare-phrasing.wav')}
}

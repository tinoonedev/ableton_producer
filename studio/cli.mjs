import { rehearsal } from './rehearsal.mjs'
import { songSession } from './song.mjs'
import { keys } from './keys.mjs'
import { guitar } from './guitar.mjs'
import { forgeSong } from './forge-song.mjs'
import { band } from './band.mjs'
import { players } from './players.mjs'
import { stems } from './stems.mjs'
import { arrange, hearArrangement } from './theory/arrangement.mjs'
import { readStudy, verifyStudy } from './theory/meter.mjs'
import { voice, hearVoice } from './theory/voice.mjs'
import { rhythm, hearRhythm } from './theory/rhythm.mjs'
import { listen, choose } from './theory/listen.mjs'
import { saveEndings, recall } from './theory/archive.mjs'
import { compose } from './theory/endings.mjs'
import { fixture } from './theory/phrase.mjs'
import { analyze } from './theory/harmony.mjs'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { inventory } from './inventory.mjs'
import { store } from './store.mjs'
import { initialize, render, request, validate, decide, restore } from './lab.mjs'
import { requireThat as check } from './contracts/index.mjs'

export function run(command, song, folder, args, root) {
  const string = { type: 'string' }, flag = { type: 'boolean' }
  const { values: opt } = parseArgs({ args, options: {
    start:string, post:string, commit:string, take:string,
    'compare-keys': string, handoff: flag, section: string, transpose: string, request: string, revision: string, provider: string, vote: string, reason: string,
    audio: flag, blind: flag, 'dry-run': flag, ending: flag, simulated: flag
  } })
  const allowed = new Map([
    ['rehearsal',['section','start','post','commit','take','audio']],
    ['song',['request','section','handoff']],
    ['keys',['request','audio']],
    ['guitar',['request','audio']],
    ['forge',['request','audio']],
    ['band',['request','audio','compare-keys']],
    ['players',[]], ['stems',[]], ['arrange',['audio']], ['meter',[]], ['voice',['audio']], ['rhythm',['audio']], ['listen',[]], ['choose',['revision','vote','reason','simulated']],
    ['analyze',['transpose']], ['propose',[]], ['save-endings',[]], ['recall',[]],
    ['inventory',['dry-run']], ['fixture',[]], ['request',['ending']], ['plan',['request']],
    ['render',['request','provider']], ['resume',[]], ['qc',['revision']], ['audition',['revision','blind']],
    ['decide',['revision','vote','reason','simulated']], ['restore',['revision']]
  ])
  check(allowed.has(command) && Object.keys(opt).every(k => allowed.get(command).includes(k)),
    'Unknown command or invalid flags for ' + command)
  if (command === 'rehearsal') return rehearsal(song,opt,root)
  if (command === 'song') return songSession(song,opt,root)
  if (command === 'keys') return keys(song,opt,root)
  if (command === 'guitar') return guitar(song,opt,root)
  if (command === 'forge') return forgeSong(song,opt,root)
  if (command === 'band') return band(song,opt,root)
  if (command === 'players') {
    check(song === 'fui-yo','Use players fui-yo')
    return players(root)
  }
  if (command === 'stems') {
    check(song === 'fui-yo','Use stems fui-yo')
    return stems(root)
  }
  if (command === 'arrange') {
    check(song === 'fui-yo','Use arrange fui-yo')
    return opt.audio ? hearArrangement(root) : arrange(root)
  }
  if (command === 'meter') {
    check(song === 'first-study','Use meter first-study')
    return verifyStudy(readStudy())
  }
  if (command === 'voice') {
    check(song === 'theory-riff','Use voice theory-riff')
    return opt.audio ? hearVoice(root) : voice(root)
  }
  if (command === 'rhythm') {
    check(song === 'theory-riff','Use rhythm theory-riff')
    return opt.audio ? hearRhythm(root) : rhythm(root)
  }
  if (command === 'listen' || command === 'choose') {
    check(song === 'theory-riff','Use theory-riff for the T05 comparison')
    return command === 'listen' ? listen(root) : choose(opt,root)
  }
  if (['analyze','propose','save-endings','recall'].includes(command)) {
    check(song === 'theory-riff', 'Use theory-riff for theory commands')
    if (command === 'save-endings') return saveEndings(root)
    if (command === 'recall') return recall(root)
    if (command === 'propose') return compose(fixture())
    check(['0','2'].includes(opt.transpose ?? '0'), 'Use --transpose 0 or 2')
    return analyze(fixture(),Number(opt.transpose ?? 0))
  }
  if (command === 'inventory' && song !== 'lab-riff') return inventory(folder)
  check(song === 'lab-riff', 'Use inventory <song-id> --dry-run or fixture lab-riff')
  const db = store(song,root)
  if (command === 'inventory') return db.load('r01').data.assets
  if (command === 'fixture') return request(initialize(db))
  const head = db.head()
  check(head, 'Initialize with fixture lab-riff first')
  const summary = r => ({ revision: r.revision, folder: r.folder, kind: r.data.kind, next: r.data.next })
  if (command === 'resume') {
    db.load('r01')
    const selection = head.data.selection
    let preview
    if (selection && selection.vote !== 'none') {
      const pack = db.load(selection.revision)
      preview = join(pack.folder, selection.vote === 'original' ? 'preview-original.wav' : selection.vote+'.wav')
    }
    return { ...summary(head), decision: head.data.decision, preview, restoredFrom: head.data.restoredFrom,
      incomplete: db.incomplete() }
  }
  if (command === 'request') return request(head,opt.ending)
  if (command === 'plan' || command === 'render') {
    check(opt.request && (!opt.provider || opt.provider === 'fixture'), 'Supply --request <file> and use fixture only')
    const q = JSON.parse(readFileSync(opt.request,'utf8'))
    validate(db,q)
    return command === 'plan' ? q : summary(render(db,q))
  }
  const pack = db.load(opt.revision ?? head.revision)
  if (command === 'qc') return JSON.parse(readFileSync(join(pack.folder,'qc.json'),'utf8'))
  check(opt.revision, 'Supply --revision rNN')
  if (command === 'restore') return summary(restore(db,opt.revision))
  if (command === 'decide') return summary(decide(db,opt.revision,opt.vote,opt.reason,opt.simulated ? 'simulation' : 'artist'))
  if (command === 'audition') {
    check(pack.data.kind === 'audition', 'Choose an audition revision')
    return ['preview-original','A','B','C'].map(name => join(pack.folder,name+'.wav'))
  }
  throw Error('Unknown studio command')
}

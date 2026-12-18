import { spawnSync } from 'node:child_process'
import { randomInt } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isDeepStrictEqual as same } from 'node:util'
import { inventory } from '../inventory.mjs'
import { store } from '../store.mjs'
import { forgeCore } from '../synthetic-song.mjs'
import { requireThat as check } from '../contracts/index.mjs'
import { applyEnding } from './endings.mjs'
import { recall } from './archive.mjs'
import { bassProject, drumProject, exportProject } from './forge.mjs'

const edits = [
  ['pickup',6,14,true,'Add a kick on the last eighth of bar seven to pull C forward.'],
  ['delay',7,0,false,'Leave the bar-eight downbeat to bass and guitar.'],
  ['release',7,8,false,'Let the last bass attack stand without a kick.']
]

function writePart(stage, write, role, name, project) {
  const file = role+'-'+name
  const original = exportProject(role,project)
  write(file+'.json',project)
  const reopened = JSON.parse(readFileSync(join(stage,file+'.json'),'utf8'))
  const { bytes,notes } = exportProject(role,reopened)
  check(bytes.equals(original.bytes),file+' changed after reopening JSON')
  check(notes.every(n => n.tick+n.duration <= 29760),file+' crosses the vocal rest')
  write(file+'.mid',bytes)
  return notes
}

export function rhythm(root) {
  const parent = recall(root)
  const db = store('theory-rhythm',root)
  const existing = db.head()
  if (!existing) db.commit(null,({stage,write}) => {
    const { reference,candidates } = JSON.parse(readFileSync(join(parent.folder,'theory.json'),'utf8'))
    const pairings = [{ id:'reference',drums:'original',bass:'original',intent:'Kick and bass share beats one and three.' }]
    const kit = drumProject()
    const base = writePart(stage,write,'drums','original',kit)
    for (const [id,bar,step,on,intent] of edits) {
      const project = structuredClone(kit)
      project.title += ' '+id
      project.sections[bar].steps['36:'+step] = on
      const notes = writePart(stage,write,'drums',id,project)
      const changed = n => n.pitch === 36 && n.tick === bar*3840+step*240
      check(notes.filter(changed).length === Number(on) && base.filter(changed).length === Number(!on) &&
        same(notes.filter(n => !changed(n)),base.filter(n => !changed(n))),id+' changed a protected drum event')
      pairings.push({id,drums:id,bass:'original',intent})
    }
    for (const c of [null,...candidates]) {
      const key = c?.label ?? 'original'
      const events = c ? applyEnding(reference,c) : reference.events
      const notes = writePart(stage,write,'bass',key,bassProject(key,events))
      const expected = forgeCore().parseMidiFile(readFileSync(join(parent.folder,key+'.mid')))
      check(same(notes,expected.tracks[0].notes),key+' differs from the calibrated MIDI')
      if (c) pairings.push({id:c.id,drums:'original',bass:key,intent:c.explanation})
    }
    check(recall(root).files['theory.json'] === parent.files['theory.json'],'Stale theory source')
    return { kind:'rhythm',sourceHash:parent.files['theory.json'],pairings }
  })
  const saved = db.load('r01')
  check(saved.data.kind === 'rhythm' && saved.data.sourceHash === parent.files['theory.json'],'Stale rhythm pack')
  return {folder:saved.folder,revision:saved.revision,hash:saved.hash,pairings:saved.data.pairings}
}

function shuffle(ids) {
  const keys = [...ids]
  for (let i=keys.length-1;i>0;i--) {
    const j = randomInt(i+1)
    ;[keys[i],keys[j]] = [keys[j],keys[i]]
  }
  return ['reference',...keys]
}

export function hearRhythm(root) {
  const pack = rhythm(root)
  const db = store('theory-rhythm',root)
  const backing = store('lab-riff',root).load('r01')
  const print = store('theory-listen',root).load('r01')
  check(print.data.theoryHash === recall(root).files['theory.json'] && print.data.backingHash === backing.hash &&
    print.data.printHash === print.files['bass.wav'],'Review T05 sources before rendering')
  if (db.head().hash === pack.hash) db.commit(pack.hash,({stage,write}) => {
    const ids = pack.pairings.map(p => p.id)
    const orders = { drums:shuffle(ids.slice(1,4)), bass:shuffle(ids.slice(4)) }
    const kits = {}
    for (const {drums} of pack.pairings) {
      const file = join(pack.folder,'drums-'+drums+'.mid')
      kits[drums] = forgeCore().parseMidiFile(readFileSync(file)).tracks[0].notes
    }
    const job = {kits,orders,pairings:pack.pairings,bass:join(print.folder,'bass.wav'),guitar:join(backing.folder,'guitar.wav')}
    const path = name => fileURLToPath(new URL('../../'+name,import.meta.url))
    const result = spawnSync(path('.venv/bin/python'),[path('workers/audio/rhythm.py')],{
      cwd:stage,input:JSON.stringify(job),encoding:'utf8',timeout:60000
    })
    if (result.error) throw result.error
    check(result.status === 0,result.stderr || 'Rhythm worker stopped')
    const qc = JSON.parse(result.stdout)
    const rendered = inventory(stage)
    for (const key of [...ids,'compare-drums','compare-bass']) {
      const frames = key.startsWith('compare-') ? 4*qc.excerptFrames : qc.frames
      const audio = rendered.find(a => a.path === key+'.wav')
      check(audio?.frames === frames && audio.channels === 2 && audio.sampleRate === 48000,
        'Missing or invalid rhythm preview '+key)
    }
    check(store('lab-riff',root).load('r01').hash === backing.hash &&
      store('theory-listen',root).load('r01').hash === print.hash,'Backing or print changed')
    write('qc.json',qc)
    return { kind:'rhythm-comparison', orders, backingHash:backing.hash, printHash:print.hash }
  })
  const head = db.head()
  check(head.data.kind === 'rhythm-comparison' && head.data.backingHash === backing.hash &&
    head.data.printHash === print.hash && head.parentHash === pack.hash,'Stale rhythm comparison')
  return { revision:head.revision, drums:join(head.folder,'compare-drums.wav'), bass:join(head.folder,'compare-bass.wav'),
    order:'Reference then three blind endings per file', project:pack.folder }
}

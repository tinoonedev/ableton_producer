import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isDeepStrictEqual as same } from 'node:util'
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

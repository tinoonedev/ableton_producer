import { readFileSync } from 'node:fs'
import { requireThat as check } from './contracts/index.mjs'
import { pitchedMidi } from './theory/archive.mjs'

export function starter(variant='band') {
  const {variants,devices,rigs,strummers,annotations,...profile} = JSON.parse(readFileSync(new URL('./template.json',import.meta.url)))
  check(typeof variant==='string' && Object.hasOwn(variants,variant),'Choose band or rhythm')
  const {file,omit} = variants[variant]
  const active = entries => Object.fromEntries(Object.entries(entries).filter(([lane])=>!omit.includes(lane)))
  return {...profile,variant,file,devices:active(devices),rigs:active(rigs),
    strummers:active(strummers),annotations:active(annotations)}
}

export function splitKit(notes,ref,template,write) {
  const remaining = new Set(notes)
  const lanes = []
  function save(lane,hits) {
    if (!hits.length) return
    const file = 'kit-'+lane.toLowerCase().replaceAll(' ','-')+'.mid'
    for (const hit of hits) check(remaining.delete(hit),'Duplicate drum assignment')
    write(file,pitchedMidi(hits,ref,9))
    lanes.push({lane,file,count:hits.length})
  }
  for (const [lane,pitches] of Object.entries(template.drums))
    save(lane,notes.filter(n=>pitches.includes(n.pitch)))
  const unmapped = [...new Set([...remaining].map(n=>n.pitch))]
  save('unmapped',[...remaining])
  return {lanes,unmapped}
}

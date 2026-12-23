import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { clock } from './timeline.mjs'
import { sha } from './inventory.mjs'
import { readFileSync } from 'node:fs'
import { requireThat as check } from './contracts/index.mjs'
import { store } from './store.mjs'
import { pitchedMidi } from './theory/archive.mjs'

import { composeGuitars, guitarMidi, pitchCurve } from './guitar/core.mjs'
import { acousticShortlist, acousticPlan } from './guitar/acoustic.mjs'
export { composeGuitars }
const bar = 3840

// The guide uses the same sounding pitches and absolute boundaries as the verified MIDI.
function guides(db,{stage,revision,write},song,q,parts,ref) {
  const time = clock({...ref,sampleRate:48000,meterMap:[{tick:0,meter:'4/4'}]})
  const names = Object.keys(parts)
  const frames = time.frames
  check(frames*names.length<=48000*900,'Split guide jobs longer than 15 minutes total')
  const takes = names.map(name=>parts[name].map(n=>({
    role:'guitar',curve:pitchCurve(n,q.bpm).map(([t,p])=>[time.frame(n.startTick+t)-time.frame(n.startTick),p]),palm:n.hand==='palm',pitch:n.pitch,velocity:n.velocity,start:time.frame(n.startTick),end:time.frame(n.endTickExclusive)
  })))
  const path = name=>fileURLToPath(new URL('../'+name,import.meta.url))
  const result = spawnSync(path('.venv/bin/python'),[path('workers/audio/guitar.py')],{
    cwd:stage,input:JSON.stringify({frames,takes}),encoding:'utf8',timeout:180000
  })
  if (result.error) throw result.error
  check(result.status===0,result.stderr || 'Guitar guide failed')
  const report = JSON.parse(result.stdout)
  return Object.fromEntries(names.map((name,i)=>{
    const wav = 'guide-'+i+'.wav'
    const info = report[i]
    check(info.frames===frames && info.sampleRate===48000 && Number.isFinite(info.lufs),'Invalid guide')
    const prompt = 'Solo dry '+q.takes[name].tone+'. Follow the guide exactly at '+q.bpm+
      ' BPM. Keep every pitch, chord voicing, onset, release and rest. No fills, backing or effects.'
    write('bridge-'+name+'.json',{
      schemaVersion:1,songId:song,provider:'suno-bridge',localOnly:true,approvedForUpload:false,
      set:null,maxCredits:0,section:q.section,key:q.key,feel:q.feel,intent:q.intent,targetRole:'guitar',
      bpm:q.bpm,bars:q.bars.length,restTicks:q.restTicks,
      guides:[{role:'guide',file:join(db.dir,revision,wav),sha256:sha(readFileSync(join(stage,wav))),rights:null}],
      prompts:['Neutral tone.','Rounder attack.','Brighter attack.'].map(t=>prompt+' '+t)
    })
    return [name,{wav,...info}]
  }))
}

export function guitar(song,opt,root) {
  check(!opt.audio || opt.request,'Supply a request to render')
  const db = store('guitar-'+song,root)
  let head = db.head()
  if (opt.request) {
    const q = JSON.parse(readFileSync(opt.request,'utf8'))
    const parts = composeGuitars(q)
    const triggers=q.acoustic===undefined ? null : acousticPlan(q)
    const ref = {ppq:960,tempoMap:[{tick:0,bpm:q.bpm}],endTickExclusive:q.bars.length*bar}
    head = db.commit(q.parent,job=>{
      const {write} = job
      write('project.json',q)
      write('notes.json',parts)
      write('acoustic.json',{proposal:acousticShortlist(q),triggers})
      if (triggers) write('Kontakt.mid',Buffer.from(guitarMidi(triggers.notes,q.bpm,triggers.endTickExclusive)))
      for (const [name,notes] of Object.entries(parts)) write(name+'.mid',
        notes.some(n=>n.fx) ? Buffer.from(guitarMidi(notes,q.bpm,ref.endTickExclusive)) : pitchedMidi(notes,ref))
      return {kind:'guitar',status:'proposal',takes:Object.keys(parts),
        guides:opt.audio ? guides(db,job,song,q,parts,ref) : null}
    })
  }
  if (!head) return null
  const {folder,revision,hash,data} = head
  return {folder,revision,hash,...data}
}

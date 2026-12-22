import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { clock } from './timeline.mjs'
import { sha } from './inventory.mjs'
import { readFileSync } from 'node:fs'
import { id, requireThat as check } from './contracts/index.mjs'
import { store } from './store.mjs'
import { pitchedMidi } from './theory/archive.mjs'

const bar = 3840
const int = (x,a,b)=>Number.isInteger(x) && x>=a && x<=b
const text = x=>typeof x==='string' && x.trim().length>0
const record = x=>x && typeof x==='object' && !Array.isArray(x)

// Indices run from the bass side of the grip to the treble side.
function gesture(shape,pattern,i) {
  const strings = shape.map((f,j)=>f===null ? null : 6-j).filter(Boolean)
  const top = strings.slice(-3)
  const rows = []
  function pick(start,end,s,v,hand) {
    rows.push([start,end,s,shape[6-s],v,hand])
  }
  function brush(start,end,group,v,hand) {
    const order = hand==='up' ? group.slice().reverse() : group
    order.forEach((s,j)=>pick(start+14*j,end,s,v-3*j,hand))
  }
  switch (pattern) {
    case 'rhythm':
      brush(0,720,strings,102,'down')
      brush(1440,1680,top,80,'up')
      brush(1920,2640,strings,96,'down')
      if (i%2===0) brush(3360,3780,top,76,'up')
      break
    case 'chug':
      for (const t of [0,480,720,1440,1920,2400,2640,3360])
        if (t%1920===0) brush(t,t+400,strings.slice(0,3),112,'down')
        else pick(t,t+150,strings[0],t%480 ? 74 : 89,'palm')
      break
    case 'offbeat':
      for (const t of [480,1440,2160,3360]) brush(t,t+175,top,t===1440?98:82,'up')
      break
    case 'arpeggio': {
      const [a,b,c] = top
      const line = [strings[0],b,a,c,b,a,i%2 ? b : c,b]
      line.forEach((s,j)=>{
        const next = line.indexOf(s,j+1)
        pick(j*480,(next<0 ? bar : next*480)-36,s,[94,68,75,91,70,76,86,63][j],'finger')
      })
      break
    }
    case 'lead': {
      const [a,b,c] = top
      if (i%2===0) {
        pick(1440,1860,a,78,'up')
        pick(1920,2290,b,89,'down')
        pick(2400,3660,c,101,'up')
      } else {
        pick(0,1300,c,95,'down')
        pick(1440,1780,b,79,'up')
        pick(1920,2760,a,88,'down')
      }
      break
    }
  }
  return rows
}

export function composeGuitars(q) {
  check((q.meter ?? '4/4')==='4/4' && int(q.bpm,40,240) && Array.isArray(q.bars) &&
    int(q.bars.length,1,64) && int(q.restTicks,0,bar-1),'Use 1–64 bars of 4/4, 40–240 BPM and a final rest in ticks')
  check(id(q.section) && [q.key,q.intent,q.feel].every(text),'Supply section, key, intent and feel')
  check(Array.isArray(q.tuning) && q.tuning.length===6 &&
    q.tuning.every((p,i)=>int(p,24,96) && (!i || p>q.tuning[i-1])),'Use six ascending open pitches')
  const shapes = q.bars.map(name=>{
    const grip = q.shapes?.[name]
    check(text(name) && Array.isArray(grip) && grip.length===6 && grip.every(f=>f===null || int(f,0,24)) &&
      grip.filter(f=>f!==null).length>=3,'Invalid shape '+name)
    return grip
  })
  check(record(q.takes) && int(Object.keys(q.takes).length,1,12),'Expected 1–12 guitar takes')
  const stop = bar*q.bars.length-q.restTicks
  return Object.fromEntries(Object.entries(q.takes).map(([name,take])=>{
    const {pattern,tone,edits={}} = take
    check(id(name) && text(tone) && ['rhythm','chug','offbeat','arpeggio','lead'].includes(pattern),
      'Invalid guitar take '+name)
    check(record(edits) && Object.keys(edits).every(k=>String(+k)===k && int(+k,1,shapes.length)),
      'Invalid edit bar')
    const notes = []
    for (const [i,shape] of shapes.entries()) {
      const manual = Object.hasOwn(edits,i+1)
      const rows = manual ? edits[i+1] : gesture(shape,pattern,i)
      check(Array.isArray(rows) && rows.length<=256,'Invalid bar edits')
      for (const row of rows) {
        check(Array.isArray(row) && row.length===6,'Invalid gesture')
        const [start,end,string,fret,velocity,hand] = row
        check(int(start,0,bar-1) && int(end,start+1,bar) && int(string,1,6) && int(fret,0,24) &&
          int(velocity,1,127) && ['down','up','finger','palm'].includes(hand),'Invalid gesture in '+name)
        const startTick = i*bar+start
        check(!manual || i*bar+end<=stop,'Edit crosses final rest')
        if (startTick>=stop) continue
        notes.push({startTick,endTickExclusive:Math.min(i*bar+end,stop),string,fret,hand,velocity,
          pitch:q.tuning[6-string]+fret})
      }
    }
    check(notes.length,'Silent take '+name)
    notes.sort((a,b)=>a.startTick-b.startTick || a.pitch-b.pitch)
    let ringing = []
    for (const n of notes) {
      ringing = ringing.filter(p=>p.endTickExclusive>n.startTick)
      check(!ringing.some(p=>p.string===n.string || p.pitch===n.pitch),'String or pitch overlap in '+name)
      ringing.push(n)
      const frets = ringing.map(p=>p.fret).filter(Boolean)
      check(Math.max(...frets)-Math.min(...frets)<=4,'Excessive stretch in '+name)
    }
    return [name,notes]
  }))
}

// The guide uses the same sounding pitches and absolute boundaries as the verified MIDI.
function guides(db,{stage,revision,write},song,q,parts,ref) {
  const time = clock({...ref,sampleRate:48000,meterMap:[{tick:0,meter:'4/4'}]})
  const names = Object.keys(parts)
  const frames = time.frames
  check(frames*names.length<=48000*900,'Split guide jobs longer than 15 minutes total')
  const takes = names.map(name=>parts[name].map(n=>({
    role:'guitar',pitch:n.pitch,velocity:n.velocity,start:time.frame(n.startTick),end:time.frame(n.endTickExclusive)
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
    const ref = {ppq:960,tempoMap:[{tick:0,bpm:q.bpm}],endTickExclusive:q.bars.length*bar}
    head = db.commit(q.parent,job=>{
      const {write} = job
      write('project.json',q)
      write('notes.json',parts)
      for (const [name,notes] of Object.entries(parts)) write(name+'.mid',pitchedMidi(notes,ref))
      return {kind:'guitar',status:'proposal',takes:Object.keys(parts),
        guides:opt.audio ? guides(db,job,song,q,parts,ref) : null}
    })
  }
  if (!head) return null
  const {folder,revision,hash,data} = head
  return {folder,revision,hash,...data}
}

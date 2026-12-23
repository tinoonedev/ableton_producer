import { arrange, ensembleMidi } from './keys/ensemble.mjs'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { clock } from './timeline.mjs'
import { sha } from './inventory.mjs'
import { store } from './store.mjs'
import { pitchedMidi } from './theory/archive.mjs'
import { recommendations } from './keys/catalogue.mjs'
import { composeKeys } from './keys/core.mjs'

// Plain dry reference. Both edges use the session origin, including off-grid edits.
function guide(notes,ref) {
  const {frame,frames} = clock({...ref,sampleRate:48000,meterMap:[{tick:0,meter:'4/4'}]})
  const samples = new Float32Array(frames)
  for (const n of notes) {
    const start = frame(n.startTick), stop = frame(n.endTickExclusive)
    const omega = 2*Math.PI*440*2**((n.pitch-69)/12)/48000
    for (let i=start;i<stop;i++) {
      const t = i-start
      const envelope = Math.min(1,t/120,(stop-i)/650)*(.42+.58*Math.exp(-t/12500))
      samples[i] += n.velocity*envelope*(Math.sin(t*omega)+.22*Math.sin(2*omega*t))
    }
  }
  let peak = 0
  for (const s of samples) peak = Math.max(peak,Math.abs(s))
  if (!peak) throw Error('Silent guide')
  const wav = Buffer.alloc(44+frames*2)
  wav.write('RIFF')
  wav.writeUInt32LE(wav.length-8,4)
  wav.write('WAVEfmt ',8)
  wav.writeUInt32LE(16,16)
  wav.writeUInt16LE(1,20)
  wav.writeUInt16LE(1,22)
  wav.writeUInt32LE(48000,24)
  wav.writeUInt32LE(96000,28)
  wav.writeUInt16LE(2,32)
  wav.writeUInt16LE(16,34)
  wav.write('data',36)
  wav.writeUInt32LE(frames*2,40)
  samples.forEach((s,i)=>wav.writeInt16LE(Math.round(24000*s/peak),44+2*i))
  return wav
}

function ensemblePack(q,db,opt) {
  const part=arrange(q)
  const notes=part.lanes.filter(l=>!l.muted).flatMap(l=>l.notes).sort((a,b)=>a.startTick-b.startTick)
  if (!notes.length) throw Error('No sounding layers')
  if (opt.audio && part.end>64*3840) throw Error('Split audio guides at 256 quarter notes')
  return db.commit(q.parent??null,({write})=>{
    write('project.json',q)
    write('ensemble.json',part)
    write('keys.mid',Buffer.from(ensembleMidi(part)))
    if (opt.audio) write('guide.wav',guide(notes,{ppq:960,tempoMap:[{tick:0,bpm:q.bpm}],endTickExclusive:part.end}))
    const instruments=[]
    for (const lane of part.lanes) {
      if (lane.muted || !lane.notes.length) continue
      const file='section-'+(lane.section+1)+'-layer-'+(lane.layer+1)+'.mid'
      write(file,Buffer.from(ensembleMidi(part,lane)))
      instruments.push({file,sound:lane.sound})
    }
    return {kind:'keys',status:'proposal',sections:part.sections,instruments,warnings:part.warnings}
  })
}

export function keys(song,opt,root) {
  const db = store('keys-'+song,root)
  if (opt.audio && !opt.request) throw Error('Supply a request to render')
  let head = db.head()
  if (opt.request) {
    const q = JSON.parse(readFileSync(opt.request,'utf8'))
    if (q.format==='ensemble-1') return result(ensemblePack(q,db,opt))
    const {notes,end,sections} = composeKeys(q)
    if (!notes.length) throw Error('Add at least one sounding note')
    if (opt.audio && end>64*3840) throw Error('Split Bridge guides at 64 bars')
    const ref = {ppq:960,tempoMap:[{tick:0,bpm:q.bpm}],endTickExclusive:end}
    head = db.commit(q.parent??null,({write,revision})=>{
      write('shortlist.json',recommendations(q))
      write('project.json',q)
      write('notes.json',notes)
      write('keys.mid',pitchedMidi(notes,ref))
      const lanes = new Map()
      for (const section of sections) {
        const {sound,start,end} = section
        const events = notes.filter(n=>n.startTick>=start && n.startTick<end)
        if (!events.length) continue
        if (!lanes.has(sound)) lanes.set(sound,[])
        lanes.get(sound).push(...events)
      }
      const instruments = Array.from(lanes,([sound,events],i)=>{
        const file = 'instrument-'+(i+1)+'.mid'
        write(file,pitchedMidi(events,ref))
        return {file,sound}
      })
      if (opt.audio) {
        const wav = guide(notes,ref)
        write('guide.wav',wav)
        const prompt = 'Solo dry keys at '+q.bpm+' BPM. Preserve guide pitches, voicings, attacks, durations and silence. No backing, embellishments or effects. '
        write('bridge.json',{
          schemaVersion:1,songId:song,provider:'suno-bridge',localOnly:true,approvedForUpload:false,
          set:null,maxCredits:0,section:'arrangement',targetRole:'keys',key:q.key??null,
          feel:q.feel||'Follow the guide timing',intent:q.intent||q.brief||'Preserve the keys part',
          bpm:q.bpm,bars:end/3840,restTicks:q.restTicks??0,
          guides:[{role:'guide',file:join(db.dir,revision,'guide.wav'),sha256:sha(wav),rights:null}],
          prompts:['Natural piano.','Warm electric piano.','Soft analog keys.'].map(t=>prompt+t)
        })
      }
      return {kind:'keys',status:'proposal',sections,instruments}
    })
  }
  if (!head) return null
  return result(head)
}
function result(head) {
  const {folder,hash,revision,files,data} = head
  return {folder,hash,revision,files,...data}
}

import { lstatSync, readFileSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { dimensions, safePath, sha } from './inventory.mjs'
import { requireThat as check } from './contracts/index.mjs'
import { starter } from './template.mjs'

function wavBytes(path) {
  check(typeof path==='string' && isAbsolute(path) && /\.wav$/i.test(path),'Supply the absolute original WAV path')
  const stat=lstatSync(safePath(path))
  check(stat.isFile() && stat.size<=512*1024**2,'Use a regular WAV up to 512 MiB')
  return readFileSync(path)
}

export function linkReference(s,path) {
  const bytes=wavBytes(path)
  const {channels,sampleRate,frames}=dimensions(bytes)
  check([1,2].includes(channels) && sampleRate>=8000 && sampleRate<=192000 &&
    Number.isSafeInteger(frames) && frames>0,'Check WAV channels, rate and frame count')
  const sha256=sha(bytes)
  check(!s.audio || s.audio.sha256===sha256,'A different recording needs its own song ID')
  s.audio={path,sha256,channels,sampleRate,frames}
}

export function referenceStatus(s) {
  if (!s.take) return 'awaiting-selection'
  if (!s.audio) return 'unlinked'
  try {return sha(wavBytes(s.audio.path))===s.audio.sha256?'matched':'changed'}
  catch(e) {return e.code==='ENOENT'?'missing':'unreadable'}
}

// No writes or app control. A matching hash establishes file identity, never a Suno rating.
export function handoff(song,s,head,db,next) {
  const status=referenceStatus(s)
  const sourceBpm=s.sourceBpm??s.bpm??s.reconstruction?.sourceBpm??s.reconstruction?.bpm
  const bpm=s.bpm??s.reconstruction?.bpm
  const reference={sourceBpm,take:s.take??null,source:s.source??null,...s.audio,status,
    lane:'Suno · Reference',muted:true,warp:false,offsetSeconds:s.offsetSeconds??null}
  const warnings=[]
  if (bpm!==sourceBpm) warnings.push('Use a tempo-matched copy at '+bpm+' BPM. The unwarped original runs at '+sourceBpm+' BPM.')
  if (status!=='matched') warnings.push('Reference '+status+'. Check Suno likes and the original WAV before import.')
  if (s.reconstruction?.bassKickOverlaps)
    warnings.push('Compare '+s.reconstruction.bassKickOverlaps+' short bass candidates with the kick before mapping Prime Bass.')
  const map=s.mapRevision && db.load(s.mapRevision)
  const midi=s.midiRevision && db.load(s.midiRevision)
  const file=(r,name)=>r && Object.hasOwn(r.files,name)?join(r.folder,name):null
  // Positive offset means Live bar one falls after the start of the audio file.
  const frame=bar=>Math.round((s.offsetSeconds+bar*240/sourceBpm)*s.audio.sampleRate)
  const sections=(s.sections??[]).map(p=>{
    const a=p.startBar-1,b=a+p.bars
    const range=s.audio?{startFrame:frame(a),endFrameExclusive:frame(b)}:{}
    if (range.startFrame<0 || range.endFrameExclusive>s.audio?.frames)
      warnings.push(p.id+' extends beyond the WAV. Check lead-in or tail in Live.')
    return {id:p.id,startBar:p.startBar,bars:p.bars,...range,chords:p.chords,cue:p.cue,
      locked:p.score?.locked??p.locked,rehearsed:!!p.score,scaler:file(map,'scaler-'+p.id+'.mid')}
  })
  const parts=midi?Object.fromEntries(s.musicians.map(role=>[role,{
    first:file(midi,'first-'+role+'.mid'),current:file(midi,'song-'+role+'.mid'),muted:role==='drums'
  }])):null
  const kit=(s.kit?.lanes??[]).map(({lane,count,file:name})=>({
    lane,count,path:file(midi,name),muted:lane==='unmapped'
  }))
  if (s.kit?.unmapped.length && !s.kit.resolution) warnings.push('Identify drum MIDI '+s.kit.unmapped.join(', '))
  if (s.template.variant==='rhythm' && (parts?.keys.current || parts?.guitar.current))
    warnings.push('Keep guitar and keys for the Band template.')
  return {song,parent:head.hash,revision:head.revision,phase:s.phase,next,warnings,
    template:s.template.file,reference,bpm,meter:s.meter,key:s.key,alignment:s.alignment,
    sections,harmony:file(map,'harmony.mid'),parts,kit,drumResolution:s.kit?.resolution,
    drumMics:s.template.drumMics??starter().drumMics,checks:s.checks,lastNote:s.notes.at(-1)}
}

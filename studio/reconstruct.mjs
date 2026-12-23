import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { requireThat as check } from './contracts/index.mjs'
import { safePath, sha } from './inventory.mjs'
import { productionBpm } from './timeline.mjs'
import { linkReference } from './hybrid-handoff.mjs'

const local=name=>fileURLToPath(new URL('../'+name,import.meta.url))
const reviewed={
  band:'1dabb2f87ddbb93f6090cb449e7f85c757f20668193c00f128ea60ae1559ccf7',
  rhythm:'fcfbf038da75a7f3162bab11335cba8ab234bbdf9575d2f61e6be19171dccef4'
}

export function prepareReconstruction(s,q) {
  check((q.meter??'4/4')==='4/4','Only 4/4 reconstruction supported. Keep other meters in Live.')
  if (q.sourceWav!==undefined) linkReference(s,q.sourceWav)
  check(s.audio,'Link the liked WAV or supply sourceWav')
  const clock={}
  if (q.bpm!==undefined) {
    check(Number.isFinite(q.bpm) && q.bpm>=20 && q.bpm<=400,'Check BPM')
    clock.bpm=q.bpm
  }
  if (q.productionBpmOverride!==undefined)
    clock.productionBpmOverride=productionBpm(q.bpm??120,q.productionBpmOverride)
  if (q.offsetSeconds!==undefined) {
    check(Number.isFinite(q.offsetSeconds),'Check offsetSeconds')
    clock.offsetSeconds=q.offsetSeconds
  }
  const sources={reference:s.audio}
  if (q.stems!==undefined) {
    check(q.stems && typeof q.stems==='object' && !Array.isArray(q.stems),'Supply stem paths by role')
    for (const [role,path] of Object.entries(q.stems)) {
      check(['drums','melody','bass','guitar','keys'].includes(role),'Unknown stem role')
      const stem={}
      linkReference(stem,path)
      check(stem.audio.frames===s.audio.frames && stem.audio.sampleRate===s.audio.sampleRate,
        'Export full-length stems with the reference rate and frame count')
      sources[role]=stem.audio
    }
  }
  return {sources,clock,reserve:Object.values(sources).reduce((sum,x)=>sum+x.frames*x.channels*4,128*1024**2)}
}

export function reconstruct(s,plan,ctx,dir,starter) {
  const {sources,clock}=plan
  const {variant,file,version,drums}=s.template
  check(version==='v2' && Object.hasOwn(reviewed,variant),'Review the Hybrid v2 template')
  const archive=join(local('artist/templates/v2'),file)
  const installed=join(homedir(),'Music/Ableton/User Library/Templates',file)
  const template=safePath(starter?.path??(existsSync(archive)?archive:installed))
  const templateHash=starter?.sha256??reviewed[variant]
  const inputs={}
  for (const [role,source] of Object.entries(sources)) {
    const bytes=readFileSync(safePath(source.path))
    check(sha(bytes)===source.sha256,'Source changed before reconstruction')
    ctx.write(role+'.wav',bytes)
    inputs[role]=source.sha256
  }
  const destination=join(dir,ctx.revision)
  const result=spawnSync(local('.venv/bin/python'),[local('workers/audio/live_reference.py')],{
    cwd:ctx.stage,encoding:'utf8',timeout:600000,
    input:JSON.stringify({inputs,clock,template,templateHash,kit:drums,destination})
  })
  if (result.error) throw result.error
  check(result.status===0,result.stderr.trim().split('\n').at(-1)||'Reconstruction failed')
  const report=JSON.parse(readFileSync(join(ctx.stage,'analysis.json')))
  const {bpm,sourceBpm,offsetSeconds,counts,beatSupport,sectionStarts,bars,startBeat,barOneBeat}=report
  check(bpm===productionBpm(sourceBpm,clock.productionBpmOverride),'Production BPM mismatch')
  check(report.sources.reference.sha256===s.audio.sha256,'Wrong source')
  const sections=sectionStarts.map((n,i)=>{
    const span=bars.slice(n-1,(sectionStarts[i+1]??bars.length+1)-1)
    return {id:'review-'+(i+1),bars:span.length,chords:span.map(x=>x.chord??'?').join(' | '),cue:'',locked:[]}
  })
  ctx.write('map-draft.json',{action:'map',take:s.take,likes:[],source:s.audio.path,
    meter:'4/4',bpm:sourceBpm,productionBpmOverride:clock.productionBpmOverride,offsetSeconds,alignment:'',key:'',sections})
  s.reconstruction={status:'proposal',revision:ctx.revision,bpm,sourceBpm,offsetSeconds,beatSupport,counts,
    startBeat,barOneBeat,templateHash,inputs,bassKickOverlaps:report.bassKickOverlapIndices.length}
  ctx.write('song.json',s)
  return {kind:'hybrid',action:'reconstruct',phase:s.phase}
}

export function draftPaths(s,dir) {
  if (!s.reconstruction) return null
  const r=s.reconstruction, folder=join(dir,r.revision)
  return {...r,liveSet:join(folder,'Hybrid.als'),analysis:join(folder,'analysis.json'),
    mapDraft:join(folder,'map-draft.json'),events:join(folder,'events.json'),
    midi:Object.fromEntries(Object.entries(r.counts).filter(([,n])=>n).map(([role])=>[role,join(folder,'draft-'+role+'.mid')]))}
}

// Keep the full duration of boundary notes. Never convert an overlap into a new attack.
export function sectionEvidence(s,dir,part) {
  const draft=draftPaths(s,dir)
  if (!draft) return null
  const source=JSON.parse(readFileSync(safePath(draft.events)))
  const duration=part.bars*3840
  const original=draft.sourceBpm??draft.bpm
  const confirmed=s.sourceBpm??s.bpm
  const at=t=>Math.round((t/original-s.offsetSeconds*16)*confirmed)-(part.startBar-1)*3840
  const candidates={}
  for (const [role,rows] of Object.entries(source)) {
    const local=rows.map(([a,b,key,v])=>[at(a),at(b),key,v]).filter(([a,b])=>a<duration && b>0)
    candidates[role]={inside:local.filter(([a,b])=>a>=0 && b<=duration),
      crossing:local.filter(([a,b])=>a<0 || b>duration)}
  }
  return {...draft,candidates,clockChanged:confirmed!==original || s.bpm!==draft.bpm || s.offsetSeconds!==draft.offsetSeconds}
}

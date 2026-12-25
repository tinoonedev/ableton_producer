import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, lstatSync } from 'node:fs'
import { join, isAbsolute } from 'node:path'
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
  let drumSourceMidi
  if (q.drumSourceMidi!==undefined) {
    check(sources.drums,'Supply the original isolated drums stem with its exported MIDI')
    const m=q.drumSourceMidi
    check(m && typeof m==='object' && typeof m.path==='string' && isAbsolute(m.path) && /\.mid$/i.test(m.path) &&
      Number.isFinite(m.offsetMs) && Math.abs(m.offsetMs)<=sources.drums.frames*1000/sources.drums.sampleRate &&
      typeof m.alignment==='string' && m.alignment.trim(),'Document the supplied neutral source MIDI and its signed WAV-relative offset')
    const path=safePath(m.path),stat=lstatSync(path)
    check(stat.isFile() && stat.size<=4*1024**2,'Use a regular source MIDI up to 4 MiB')
    const bytes=readFileSync(path)
    check(bytes.subarray(0,4).toString('ascii')==='MThd','Expected source MIDI')
    drumSourceMidi={path,sha256:sha(bytes),offsetMs:m.offsetMs,alignment:m.alignment,size:stat.size}
  }
  return {sources,clock,drumSourceMidi,reserve:Object.values(sources).reduce((sum,x)=>sum+x.frames*x.channels*4,128*1024**2)+(drumSourceMidi?.size??0)}
}

export function reconstruct(s,plan,ctx,dir,starter) {
  const {sources,clock,drumSourceMidi}=plan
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
  if (drumSourceMidi) {
    const bytes=readFileSync(safePath(drumSourceMidi.path))
    check(sha(bytes)===drumSourceMidi.sha256,'Source MIDI changed before reconstruction')
    ctx.write('drum-source.mid',bytes)
  }
  const destination=join(dir,ctx.revision)
  const result=spawnSync(local('.venv/bin/python'),[local('workers/audio/live_reference.py')],{
    cwd:ctx.stage,encoding:'utf8',timeout:600000,
    input:JSON.stringify({inputs,clock,template,templateHash,kit:drums,destination,drumSourceMidi})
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
  if (sources.bass) s.reconstruction.bassCheck={revision:ctx.revision,
    repeatCandidates:report.bassRepeatCandidates,uncertain:report.bassReviewUncertain}
  if (sources.drums) {
    s.reconstruction.drumCheck={revision:ctx.revision,flagged:report.drumReviewCount}
    s.reconstruction.drumTranscriptionEvidence={revision:ctx.revision,...report.drumTranscriptionEvidence}
  }
  ctx.write('song.json',s)
  return {kind:'hybrid',action:'reconstruct',phase:s.phase}
}


// A clean return is an optional observation aid, never the source of truth.
// Reuse the existing host-observed Suno return ledger; no network or credit call.
export const isDrumPart = part => typeof part==='string' && /^(drums?|bater[ií]a)$/i.test(part.trim())

export function prepareDrumSourceGate(s,q,original) {
  check(s?.reconstruction?.inputs?.drums,'Reconstruct with the original isolated drums stem first')
  check(q.take===s.take,'Compare against the selected original Suno take')
  const part=s.stemPass?.instruments?.find(p=>p.part===q.part && isDrumPart(p.part))
  const returned=part?.returns.find(r=>r.id===q.returnId)
  check(returned?.route==='chrome-suno.com' && returned.model==='v6.1' &&
    returned.audioInfluence===100 && returned.fullLength===true,
    'Record this full-length drum-only Suno v6.1 return at 100% Audio Influence with stem-returns first')
  check(q.drumOnly===true,'Attest that the candidate is drum-only, not a new arrangement')
  const item={}
  linkReference(item,q.candidate)
  const prior=s.reconstruction.drumSourceGates?.find(g=>g.returnId===q.returnId)
  check(part.choice!==q.returnId || prior?.candidateSha256===item.audio.sha256,
    'Keep the approved return bytes; choose the original before comparing a different export')
  const files={
    source:{path:join(original.folder,'drums.wav'),sha256:s.reconstruction.inputs.drums},
    candidate:item.audio
  }
  return {files,provenance:{status:'host-attested',originalTake:s.take,returnId:returned.id,
    returnRevision:returned.revision,part:part.part,route:returned.route,model:returned.model,
    audioInfluence:returned.audioInfluence,fullLength:returned.fullLength,drumOnly:true}}
}

export function compareDrumSource(s,plan,ctx) {
  const result=spawnSync(local('.venv/bin/python'),[local('workers/audio/drum_source_gate.py')],{
    cwd:ctx.stage,encoding:'utf8',timeout:600000,
    input:JSON.stringify(plan)
  })
  if (result.error) throw result.error
  check(result.status===0,result.stderr.trim().split('\n').at(-1)||'Drum source comparison failed')
  const report=JSON.parse(readFileSync(join(ctx.stage,'drum-source-gate.json')))
  check(report.sourceSha256===plan.files.source.sha256 && report.candidateSha256===plan.files.candidate.sha256 &&
    report.automaticUse===false && report.originalAuthoritative===true,'Invalid source comparison')
  const r=s.reconstruction
  const gate={revision:ctx.revision,returnId:plan.provenance.returnId,part:plan.provenance.part,
    status:report.status,originalSha256:report.sourceSha256,candidateSha256:report.candidateSha256,
    candidatePath:plan.files.candidate.path,counts:report.counts,automaticUse:false}
  r.drumSourceGates=[...(r.drumSourceGates??[]).filter(g=>g.returnId!==gate.returnId),gate]
  ctx.write('song.json',s)
  return {kind:'hybrid',action:'compare-drum-stems',phase:s.phase}
}


export function prepareDrumAlignment(s,q,original) {
  check(s?.reconstruction?.inputs?.drums,'Reconstruct with the original isolated drums stem first')
  check(q.take===s.take,'Estimate against the selected original Suno take')
  check(q.neutralSource===true,'Attest this is the selected take’s neutral exported drum MIDI, not a native kit render')
  check(typeof q.sourceMidi==='string' && isAbsolute(q.sourceMidi) && /\.mid$/i.test(q.sourceMidi),
    'Supply the original selected take’s exported neutral drum MIDI path')
  const path=safePath(q.sourceMidi),stat=lstatSync(path)
  check(stat.isFile() && stat.size<=4*1024**2,'Use a regular source MIDI up to 4 MiB')
  const bytes=readFileSync(path)
  check(bytes.subarray(0,4).toString('ascii')==='MThd','Expected source MIDI')
  const maxOffsetMs=q.maxOffsetMs??2000
  check(Number.isSafeInteger(maxOffsetMs) && maxOffsetMs>=100 && maxOffsetMs<=5000,'Search range must be 100–5000 ms')
  const files={source:{path:join(original.folder,'drums.wav'),sha256:s.reconstruction.inputs.drums},
    midi:{path,sha256:sha(bytes)}}
  return {files,sourceTake:s.take,sourceKind:'host-attested-neutral-suno-midi',maxOffsetMs}
}

export function estimateDrumAlignment(s,plan,ctx) {
  const bytes=readFileSync(safePath(plan.files.midi.path))
  check(sha(bytes)===plan.files.midi.sha256,'Source MIDI changed before alignment estimate')
  ctx.write('drum-alignment-source.mid',bytes)
  const result=spawnSync(local('.venv/bin/python'),[local('workers/audio/drum_alignment.py')],{
    cwd:ctx.stage,encoding:'utf8',timeout:600000,input:JSON.stringify(plan)
  })
  if (result.error) throw result.error
  check(result.status===0,result.stderr.trim().split('\n').at(-1)||'Drum alignment estimate failed')
  const report=JSON.parse(readFileSync(join(ctx.stage,'drum-alignment-report.json')))
  check(report.sourceSha256===plan.files.source.sha256 && report.sourceMidiSha256===plan.files.midi.sha256 &&
    report.automaticAlignment===false && report.automaticWarp===false && report.automaticMidiReplacement===false,
    'Invalid drum alignment evidence')
  s.reconstruction.drumAlignmentEvidence={revision:ctx.revision,status:report.status,
    candidateOffsetMs:report.candidateOffsetMs,sourceSha256:report.sourceSha256,sourceMidiSha256:report.sourceMidiSha256,
    scoreMargin:report.scoreMargin,reasons:report.reasons,automaticAlignment:false}
  ctx.write('song.json',s)
  return {kind:'hybrid',action:'estimate-drum-alignment',phase:s.phase}
}

export function draftPaths(s,dir) {
  if (!s.reconstruction) return null
  const r=s.reconstruction, folder=join(dir,r.revision)
  const drumReview=r.drumCheck ? join(dir,r.drumCheck.revision,'drum-review.json') : null
  const bassReview=r.bassCheck ? join(dir,r.bassCheck.revision,'bass-review.json') : null
  const guitarReview=r.guitarCheck ? join(dir,r.guitarCheck.revision,'guitar-review.json') : null
  const drumAlignmentReport=r.drumAlignmentEvidence ? join(dir,r.drumAlignmentEvidence.revision,'drum-alignment-report.json') : null
  const drumAlignmentSourceMidi=r.drumAlignmentEvidence ? join(dir,r.drumAlignmentEvidence.revision,'drum-alignment-source.mid') : null
  const drumTranscriptionAudit=r.drumTranscriptionEvidence ? join(dir,r.drumTranscriptionEvidence.revision,'drum-transcription-audit.json') : null
  const drumSourceMidi=r.drumTranscriptionEvidence?.sourceMidiSha256 ? join(dir,r.drumTranscriptionEvidence.revision,'drum-source.mid') : null
  const drumSourceGates=(r.drumSourceGates??[]).map(g=>({...g,report:join(dir,g.revision,'drum-source-gate.json')}))
  const drumSourceGate=drumSourceGates.at(-1)?.report??null
  return {...r,drumReview,bassReview,guitarReview,drumSourceGates,drumSourceGate,drumTranscriptionAudit,drumSourceMidi,drumAlignmentReport,drumAlignmentSourceMidi,liveSet:join(folder,'Hybrid.als'),analysis:join(folder,'analysis.json'),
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

// Score local prints against the immutable draft clock. Never rewrite a part or advance phase.
export function reviewPerformance(s,q,ctx,original) {
  check(['review-drums','review-bass','review-guitar'].includes(q.action),'Unknown performance review')
  const role=q.action.slice('review-'.length)
  const prefix=role==='drums'?'drum':role
  if (role==='guitar') check(q.midi===undefined && q.repeat===undefined,'Compare two isolated guitar prints')
  const tailFrames=q.tailFrames??0
  check(Number.isSafeInteger(tailFrames) && tailFrames>=0 && (!tailFrames || role==='bass'),
    'Check tailFrames for bass prints')
  const r=s.reconstruction
  const gain=q.sourceGainDb??0
  check(Number.isFinite(gain) && Math.abs(gain)<=60,'Check sourceGainDb')
  const files={
    source:{path:join(original.folder,role+'.wav'),sha256:r.inputs[role]},
    events:{path:join(original.folder,'events.json'),sha256:original.files['events.json']}
  }
  for (const name of ['baseline','candidate','repeat']) {
    if (name==='repeat' && q.repeat===undefined) continue
    const item={}
    linkReference(item,q[name])
    files[name]=item.audio
  }
  if (q.kit!==undefined) {
    check(role==='bass' && r.inputs.drums,'Use a fixed kit with isolated drums and review-bass')
    const item={}
    linkReference(item,q.kit)
    files.kit=item.audio
    files.drums={path:join(original.folder,'drums.wav'),sha256:r.inputs.drums}
  }
  if (q.midi!==undefined) {
    check(typeof q.midi==='string' && isAbsolute(q.midi) && /\.mid$/i.test(q.midi),'Supply absolute performance MIDI')
    const path=safePath(q.midi), stat=lstatSync(path)
    check(stat.isFile() && stat.size<=4*1024**2,'Use a regular MIDI file up to 4 MiB')
    files.midi={path,sha256:sha(readFileSync(path))}
  }
  const {sourceBpm,bpm,endTick}=JSON.parse(readFileSync(join(original.folder,'analysis.json')))
  const result=spawnSync(local('.venv/bin/python'),[local('workers/audio/'+prefix+'_review.py')],{
    cwd:ctx.stage,encoding:'utf8',timeout:600000,
    input:JSON.stringify({files,gain,sourceBpm,bpm,endTick,tailFrames})
  })
  if (result.error) throw result.error
  check(result.status===0,result.stderr.trim().split('\n').at(-1)||'Performance review failed')
  const {regressions,uncertain}=JSON.parse(readFileSync(join(ctx.stage,prefix+'-review.json')))
  r[prefix+'Check']={revision:ctx.revision,regressions,uncertain}
  ctx.write('song.json',s)
  return {kind:'hybrid',action:q.action,phase:s.phase}
}

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isDeepStrictEqual as same } from 'node:util'
import { draftPaths, sectionEvidence, prepareReconstruction, reconstruct, reviewPerformance, isDrumPart, prepareDrumSourceGate, compareDrumSource, prepareDrumAlignment, estimateDrumAlignment } from './reconstruct.mjs'
import { linkReference, referenceStatus, handoff } from './hybrid-handoff.mjs'
import { starter, splitKit } from './template.mjs'
import { store } from './store.mjs'
import { safePath, sha } from './inventory.mjs'
import { id, requireThat as check } from './contracts/index.mjs'
import { clock, productionBpm } from './timeline.mjs'
import { musicians, prepareRehearsal } from './band.mjs'
import { harmony } from './keys/ensemble.mjs'
import { readPerformance } from './keys/scaler.mjs'
import { pitchedMidi } from './theory/archive.mjs'

const text = x => typeof x === 'string' && x.trim().length > 0
const list = (xs,valid) => Array.isArray(xs) && xs.every(valid) && new Set(xs).size === xs.length
const agreed = p => p.reply ?? p.draft
const bar = 3840
const stages = {
  comparison:['bridgeReturn','skydiveRevision','passage','result'],
  arrangement:['liveSet','routing','recall','artistDecision'],
  performance:['liveSet','vocal','artistDecision'],
  mix:['liveSet','mixPrint','listening','artistDecision'],
  master:['liveSet','masterPrint','verification','artistDecision']
}

// Likes are observations from the host, never inferred from a title, URL or local file.
function selection(q) {
  check(list(q.likes,text),'Supply distinct liked IDs for this song')
  if (q.choice !== undefined) check(q.likes.length > 1 && q.likes.includes(q.choice),'Choose a liked ID')
  return q.likes.length === 1 ? q.likes[0] : q.choice ?? null
}

// The operator observes Suno and records Tino's choices. No network or credit use.
function stemNext(s) {
  if (!s.take || !s.stemPass) return
  const parts=s.stemPass.instruments
  if (!parts) return 'Archive all WAVs and MIDI, then record stem-archive'
  const open=parts.filter(p=>!p.choice)
  if (!open.length) return
  const queue=open.filter(p=>!p.returns.length).map(p=>p.part)
  const review=open.filter(p=>p.returns.length).map(p=>p.part)
  return [queue.length && 'Chrome on suno.com · full isolated Suno v6.1, 100% Audio Influence for '+queue.join(', '),
    open.some(p=>isDrumPart(p.part) && p.returns.some(returned=>!s.reconstruction?.drumSourceGates?.some(g=>g.returnId===returned.id && g.part===p.part))) &&
      'Compare the drum-only return against the immutable original with compare-drum-stems before choice',
    review.length && 'Await Tino’s stem-choice for '+review.join(', ')].filter(Boolean).join(' · ')
}

function stemAction(s,q,revision) {
  check(['map','rehearsal','comparison','arrangement'].includes(s.phase),'Reopen the arrangement first')
  if (q.action==='stem-archive') {
    check(selection(q)===s.take,'Recheck Suno likes before the stem pass')
    check(!s.stemPass?.instruments && text(q.inventory),'Supply one complete source inventory')
    check(Array.isArray(q.instruments) && q.instruments.length &&
      list(q.instruments.map(p=>p?.part),text),'Supply distinct instrument names')
    const instruments=q.instruments.map(({part,wav,midi,midiGap})=>{
      check(text(wav) && (text(midi)!==text(midiGap)),'Record each WAV and MIDI or MIDI gap')
      return {part,wav,midi,midiGap,returns:[]}
    })
    s.stemPass={inventory:q.inventory,instruments,revision}
    return
  }
  const parts=s.stemPass?.instruments
  const part=parts?.find(p=>p.part===q.part)
  check(part,'Identify a stem-archive instrument')
  if (q.action==='stem-returns') {
    check(q.route==='chrome-suno.com','Use Chrome on suno.com directly for stem returns')
    check(q.model==='v6.1' && q.audioInfluence===100 && q.fullLength===true,
      'Use full-length Suno v6.1 at 100% Audio Influence')
    const used=new Set(['original',s.take,...parts.flatMap(p=>p.returns.map(r=>r.id))])
    check(list(q.returns,x=>text(x) && !used.has(x)) && q.returns.length,'Supply distinct new return IDs')
    for (const id of q.returns) part.returns.push({id,revision,route:q.route,model:q.model,audioInfluence:q.audioInfluence,fullLength:true})
  } else {
    check(q.approved===true && text(q.artistDecision),'Explicit artist approval required for each instrument')
    check(q.choice==='original' || part.returns.some(r=>r.id===q.choice),'Choose the original or this instrument’s return')
    if (isDrumPart(part.part) && q.choice!=='original') {
      const gate=s.reconstruction?.drumSourceGates?.find(g=>g.returnId===q.choice && g.part===part.part)
      check(gate && gate.originalSha256===s.reconstruction.inputs.drums &&
        ['discrepancies-review-required','manual-review-required'].includes(gate.status),
        'Compare this drum-only return against the original before choice; blocked, duplicate or insufficient evidence cannot substitute')
      check(q.originalCompared===true && text(q.drumReconciliation),
        'Document original-versus-clean review and reconciliation of any timing, hit or articulation discrepancies')
      const observed={}
      linkReference(observed,gate.candidatePath)
      check(observed.audio.sha256===gate.candidateSha256,'Drum return changed after comparison; compare again')
      Object.assign(part,{drumSourceGateRevision:gate.revision,drumReconciliation:q.drumReconciliation,originalAuthoritative:true})
    } else if (isDrumPart(part.part)) {
      delete part.drumSourceGateRevision
      delete part.drumReconciliation
      part.originalAuthoritative=true
    }
    Object.assign(part,{choice:q.choice,artistDecision:q.artistDecision,decisionRevision:revision})
  }
}

function reference(s) {
  return {ppq:960,tempoMap:[{tick:0,bpm:s.bpm}],meterMap:[{tick:0,meter:s.meter}],
    sampleRate:48000,endTickExclusive:s.sections.reduce((sum,x)=>sum+x.bars*bar,0)}
}

function transcribe(s,q,write,revision) {
  check(selection(q) === s.take,'Recheck the liked reference before mapping')
  check(text(q.source) && text(q.alignment) && text(q.key) && Number.isFinite(q.offsetSeconds),
    'Record the unwarped source, attack checks, key and signed offset')
  check(Array.isArray(q.sections) && q.sections.length && list(q.sections.map(x=>x.id),id),
    'Supply unique section IDs')
  let startBar = 1
  const sections = q.sections.map(({id,bars,chords,cue,locked=[]})=>{
    check(Number.isInteger(bars) && bars>=1 && bars<=16 && text(chords) && text(cue)
      && list(locked,r=>musicians.includes(r)), 'Expected 1–16 bars, chords, cue and valid locks')
    const section = {id,bars,chords,cue,locked,startBar}
    startBar += bars
    return section
  })
  check(startBar<=1025,'Split arrangements over 1024 bars')
  const {bpm:sourceBpm,meter,key,source,offsetSeconds,alignment,productionBpmOverride} = q
  const bpm=productionBpm(sourceBpm,productionBpmOverride)
  Object.assign(s,{bpm,sourceBpm,productionBpmOverride,meter,key,source,offsetSeconds,alignment,sections,mapRevision:revision})
  if (q.sourceWav!==undefined) linkReference(s,q.sourceWav)
  const ref = reference(s)
  clock(ref)
  const notes = []
  for (const part of sections) {
    const offset = (part.startBar-1)*bar
    const local = []
    for (const {start,end,low,tones} of harmony({...part,meter})) {
      for (const pitch of [low,...tones.map(n=>60+n)]) {
        local.push({startTick:start,endTickExclusive:end,pitch,velocity:78})
        notes.push({startTick:start+offset,endTickExclusive:end+offset,pitch,velocity:78})
      }
    }
    write('scaler-'+part.id+'.mid',pitchedMidi(local,{...ref,endTickExclusive:part.bars*bar}))
  }
  write('harmony.mid',pitchedMidi(notes,ref))
  s.phase = 'rehearsal'
}

function readMidi(path,part,bpm,write,name,bandInput=false,sourceBpm=bpm) {
  const bytes = readFileSync(safePath(path))
  const performance = readPerformance(bytes,part.bars,0,'4/4',bandInput)
  check(performance.bpm===null || [bpm,sourceBpm].some(x=>Math.abs(performance.bpm-x)<.001),'MIDI tempo differs from source and production')
  write(name,bytes)
  return {hash:sha(bytes),notes:Object.values(performance.edits).flatMap((rows,i)=>
    rows.map(([a,b,p,v])=>[a+i*bar,b+i*bar,p,v]))}
}

function rehearse(s,q,write,revision) {
  const part = s.sections.find(x=>x.id===q.section)
  check(part && musicians.every(role=>q.players?.[role]),'Supply a mapped section and all four musicians')
  const {players,exchange,locked,rests,anchors} = q
  check(part.locked.every(role=>locked?.includes(role)),'Preserve mapped locks')
  const previous = part.score
  const score = {brief:s.brief+' · '+part.cue,bpm:s.bpm,meter:s.meter,bars:part.bars,
    players,exchange,locked,rests,anchors,...(q.specialists===undefined?{}:{specialists:q.specialists})}
  if (q.sourceMidi) {
    check(!previous && Object.keys(q.sourceMidi).every(r=>musicians.includes(r)),
      'Import source parts only on the first pass')
    score.sourceHashes = {}
    for (const [role,path] of Object.entries(q.sourceMidi)) {
      check(players[role].draft===undefined,'Leave the imported '+role+' draft unset')
      const imported = readMidi(path,part,s.bpm,write,'original-'+role+'.mid',true,s.sourceBpm)
      players[role].draft = imported.notes
      score.sourceHashes[role] = imported.hash
    }
  }
  if (q.scalerMidi) {
    const imported = readMidi(q.scalerMidi,part,s.bpm,write,'scaler-source.mid')
    const field = 'reply'
    check(Array.isArray(players.keys.draft) && players.keys.reply===undefined,
      'Keep the reference keys draft and leave the Scaler reply unset')
    players.keys[field] = imported.notes
    score.scaler = {revision,hash:imported.hash,field}
  }
  const plan = prepareRehearsal(score,previous)
  if (previous) check(previous.anchors.every(a=>anchors.some(b=>same(a,b))),'Preserve agreed anchors')
  if (!previous) {
    part.firstRevision = revision
    part.transcription = Object.fromEntries(musicians.map(role=>[role,players[role].draft]))
  }
  part.score = score
  part.revision = revision
  write('score.json',score)
  for (const [label,parts] of Object.entries(plan.takes))
    for (const [role,notes] of Object.entries(parts)) if (notes.length)
      write(label+'-'+role+'.mid',pitchedMidi(notes,plan.ref,role==='drums'?9:0))
  if (!s.sections.every(x=>x.score)) return
  // Keep silent sections in the timeline, including the final release.
  for (const role of musicians) for (const version of ['first','song']) {
    const notes = s.sections.flatMap(x=>{
      const offset = (x.startBar-1)*bar
      const rows = version === 'first' ? x.transcription[role] : agreed(x.score.players[role])
      return rows.map(([a,b,pitch,velocity])=>
        ({startTick:offset+a,endTickExclusive:offset+b,pitch,velocity}))
    }).sort((a,b)=>a.startTick-b.startTick || a.pitch-b.pitch)
    if (role==='drums' && version==='song') s.kit = splitKit(notes,reference(s),s.template,write)
    if (notes.length) write(version+'-'+role+'.mid',pitchedMidi(notes,reference(s),role==='drums'?9:0))
  }
  s.midiRevision = revision
  s.phase = 'comparison'
}

function apply(s,q,{write,revision}) {
  if (!s) {
    check(q.action==='start' && text(q.brief) && text(q.form),'Start with the story and form plan')
    s = {mode:'hybrid',stemPass:{},template:starter(q.template),phase:'selection',brief:q.brief,form:q.form,musicians,checks:{},notes:[]}
  } else check(q.action!=='start','Song already started')
  if (s.phase==='selection') {
    check(['start','select'].includes(q.action),'Wait for a liked Suno take')
    s.likes = q.likes
    s.take = selection(q)
    if (s.take) s.phase = 'map'
  } else {
    check(q.take===s.take,'Keep the selected Suno ID')
    if (s.audio && !['note','link'].includes(q.action))
      check(referenceStatus(s)==='matched','Restore or relink the original reference WAV before continuing')
    if (['stem-archive','stem-returns','stem-choice'].includes(q.action)) stemAction(s,q,revision)
    else if (q.action==='link') {
      check(selection(q)===s.take,'Recheck Suno likes before linking the reference')
      linkReference(s,q.sourceWav)
    } else if (q.action==='note') {
      check(text(q.note),'Supply a session note')
      s.notes.push({revision,note:q.note})
    } else if (q.action==='map' && s.phase==='map') transcribe(s,q,write,revision)
    else if (q.action==='rehearse' && ['rehearsal','comparison'].includes(s.phase))
      rehearse(s,q,write,revision)
    else if (q.action==='revise' && s.midiRevision) {
      check(text(q.reason),'Record why the arrangement is reopening')
      s.notes.push({revision,note:q.reason})
      s.checks = {}
      s.phase = 'rehearsal'
      delete s.kit
      delete s.midiRevision
    } else {
      check(q.action===s.phase && Object.hasOwn(stages,s.phase),'Expected '+s.phase)
      if (s.phase==='arrangement' && s.kit.unmapped.length) {
        check(text(q.drumResolution),'Record the mapping of '+s.kit.unmapped.join(', '))
        s.kit.resolution = q.drumResolution
      }
      const fields = stages[s.phase]
      check(fields.every(k=>text(q[k])),'Record '+fields.join(', '))
      if (s.phase!=='comparison') check(q.approved===true,'Explicit artist approval required')
      if (s.phase==='arrangement') {
        const pending=stemNext(s)
        check(!pending,pending)
      }
      s.checks[s.phase] = {revision,...Object.fromEntries(fields.map(k=>[k,q[k]]))}
      if (s.phase==='arrangement' && s.kit.lanes.length) {
        const fields=['passage','overheads','room','mono']
        check(fields.every(k=>text(q.drumMics?.[k])),
          'Record drumMics passage, overheads, room and mono or explain a musical exception in each affected field')
        s.checks.arrangement.drumMics=Object.fromEntries(fields.map(k=>[k,q.drumMics[k]]))
      }
      const order = Object.keys(stages)
      s.phase = order[order.indexOf(s.phase)+1] ?? 'complete'
    }
  }
  write('song.json',s)
  return {kind:'hybrid',action:q.action,phase:s.phase,...(q.action==='rehearse'?{section:q.section}:{})}
}

export function songSession(song,opt,root,starterFixture,round) {
  const db = store('song-'+song,root)
  check(!opt.handoff || (!opt.request && opt.section===undefined),'Request the read-only handoff separately')
  check(!(opt.request && opt.section!==undefined),'Request a section brief separately')
  let head = db.head()
  const sheet = () => head && JSON.parse(readFileSync(join(head.folder,'song.json')))
  if (opt.request || round) {
    const q = round ?? JSON.parse(readFileSync(opt.request))
    check(q.song===undefined || q.song===song,'Request belongs to another song')
    check(q.parent===(head?.hash ?? null),'Stale song. Resume before editing.')
    const s = sheet()
    if (['review-drums','review-bass','review-guitar'].includes(q.action)) {
      const role=q.action.slice('review-'.length)
      check(s?.reconstruction?.inputs?.[role],'Reconstruct with an isolated '+role+' stem first')
      const original=db.load(s.reconstruction.revision)
      head=db.commit(q.parent,ctx=>reviewPerformance(s,q,ctx,original))
    } else if (q.action==='estimate-drum-alignment') {
      check(s?.reconstruction?.inputs?.drums,'Reconstruct with the original isolated drums stem first')
      const original=db.load(s.reconstruction.revision)
      const plan=prepareDrumAlignment(s,q,original)
      head=db.commit(q.parent,ctx=>estimateDrumAlignment(s,plan,ctx))
    } else if (q.action==='compare-drum-stems') {
      check(s?.reconstruction?.inputs?.drums,'Reconstruct with the original isolated drums stem first')
      const original=db.load(s.reconstruction.revision)
      const plan=prepareDrumSourceGate(s,q,original)
      head=db.commit(q.parent,ctx=>compareDrumSource(s,plan,ctx,original))
    } else if (q.action==='reconstruct') {
      check(s?.phase==='map' && s.take && s.take===q.take && selection(q)===s.take,
        'Recheck the selected liked Suno ID before mapping')
      const plan=prepareReconstruction(s,q)
      head=db.commit(q.parent,ctx=>reconstruct(s,plan,ctx,db.dir,starterFixture),{reserve:plan.reserve})
    } else {
      // Reject invalid scores before creating a private staging directory.
      const revision = 'r'+String((head ? Number(head.revision.slice(1)) : 0)+1).padStart(2,'0')
      const files = new Map()
      const data = apply(s,q,{revision,write:(name,value)=>files.set(name,value)})
      head = db.commit(q.parent,ctx=>{
        check(ctx.revision===revision,'Unexpected revision')
        for (const [name,value] of files) ctx.write(name,value)
        return data
      })
    }
  }
  if (!head) return null
  const s = sheet()
  if (opt.section!==undefined) {
    if (s.audio) check(referenceStatus(s)==='matched','Restore or relink the original reference WAV')
    const part = s.sections?.find(x=>x.id===opt.section)
    check(part,'Unknown mapped section')
    const previous = part.score
    const players = Object.fromEntries(musicians.map(role=>[role,{
      gesture:'',draft:previous ? agreed(previous.players[role]) : null,
      ...(role==='keys' ? {vocabulary:previous?.players.keys.vocabulary ?? [],lesson:'',
        ...(previous?.players.keys.handoff ? {handoff:previous.players.keys.handoff} : {}),
        ...(previous?.players.keys.source ? {source:previous.players.keys.source} : {})} : {})
    }]))
    return {song,action:'rehearse',parent:head.hash,take:s.take,section:part.id,
      context:{reconstruction:sectionEvidence(s,db.dir,part),template:s.template.file,
        drumMics:s.template.drumMics ?? starter().drumMics,source:s.source,sourceWav:s.audio?.path,
        brief:s.brief,form:s.form,bpm:s.bpm,sourceBpm:s.sourceBpm??s.bpm,meter:s.meter,key:s.key,
        offsetSeconds:s.offsetSeconds,startBar:part.startBar,bars:part.bars,chords:part.chords,cue:part.cue,
        scalerGuide:join(db.dir,s.mapRevision,'scaler-'+part.id+'.mid')},
      players,exchange:[],...(previous?.specialists?{specialists:previous.specialists}:{}),locked:previous?.locked ?? part.locked,rests:previous?.rests ?? [],
      anchors:previous?.anchors ?? []}
  }
  const next = {
    selection:s.likes.length ? 'Ask Tino which liked ID wins' : 'Wait for a Suno thumbs-up',
    map:s.reconstruction ? 'Save As in Live, verify the proposed clock, melody, hits and releases against the original, then complete the map' :
      'Recheck likes and reconstruct the original WAV',
    rehearsal:'Rehearse '+(s.sections?.filter(x=>!x.score).map(x=>x.id).join(', ') || 'the affected passage'),
    arrangement:'Record '+stages.arrangement.join(', ')+(s.kit?.lanes.length?' and drumMics (passage, overheads, room, mono)':''),
    complete:'Verified handoff recorded'
  }
  const instruction=stemNext(s) ?? next[s.phase] ?? 'Record '+stages[s.phase].join(', ')
  if (opt.handoff) return {...handoff(song,s,head,db,instruction),stemPass:s.stemPass,reconstruction:draftPaths(s,db.dir)}
  const history = []
  for (let r=head;r;r=r.parentRevision && db.load(r.parentRevision))
    history.push({revision:r.revision,action:r.data.action,phase:r.data.phase})
  return {song,...s,reconstruction:draftPaths(s,db.dir),revision:head.revision,hash:head.hash,folder:head.folder,history,
    harmonyFolder:s.mapRevision ? join(db.dir,s.mapRevision) : null,
    midiFolder:s.midiRevision ? join(db.dir,s.midiRevision) : null,
    next:instruction}
}

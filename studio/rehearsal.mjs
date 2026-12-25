// A round is scoped to one song, section and source revision. The host and
// players read the same immutable snapshots. Only the producer closes a round.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isDeepStrictEqual as same } from 'node:util'
import { band, keysDetails, musicians, prepareRehearsal, rehearsalNotes } from './band.mjs'
import { songSession } from './song.mjs'
import { store, privateRoot } from './store.mjs'
import { library } from './forge/library.mjs'
import { id, requireThat as check } from './contracts/index.mjs'
import { sha } from './inventory.mjs'
import { clock } from './timeline.mjs'
import { practiceSetup } from './practice-setup.mjs'
import { specialistRoles, specialistRoster, specialistDetails, inviteSpecialists, specialistsIn } from './specialists.mjs'
import { rehearsalKnowledge, fullRosterLearning } from './study-memory.mjs'
import { fileURLToPath } from 'node:url'

const people=score=>['producer',...musicians,...specialistsIn(score)]
const text=x=>typeof x==='string' && x.trim()
const notes=p=>p.reply??p.draft
const parse=value=>JSON.parse(value==='-'?readFileSync(0,'utf8'):value)

function begin({brief,bpm,bars,meter='4/4',locked=[],rests=[],anchors=[],setup,specialists}) {
  check(text(brief) && Number.isInteger(bars) && bars>=1 && bars<=16,'Expected a brief and 1–16 bars')
  const end=bars*3840
  clock({ppq:960,tempoMap:[{tick:0,bpm}],meterMap:[{tick:0,meter}],endTickExclusive:end,sampleRate:48000})
  check(Array.isArray(locked) && locked.every(role=>musicians.includes(role)),'Invalid locks')
  check(Array.isArray(rests) && rests.every(([a,b])=>Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b<=end&&a<b),'Invalid rests')
  check(Array.isArray(anchors) && anchors.every(([tick,role,pitch])=>musicians.includes(role) &&
    Number.isInteger(tick)&&tick>=0&&tick<end&&Number.isInteger(pitch)&&pitch>=0&&pitch<128),'Invalid anchors')
  const invited=Array.isArray(specialists)?inviteSpecialists(specialists):specialists
  const score={brief,bpm,bars,meter,locked,rests,anchors,...(setup?{setup:practiceSetup(setup)}:{}),
    ...(invited===undefined?{}:{specialists:invited}),players:{},exchange:[]}
  specialistsIn(score)
  return score
}

function post(score,entry) {
  const {from,to,tick,message,gesture,part,keys,specialist}=entry
  // Producer invitations can join an existing four-player round without restarting it.
  if (from==='producer' && specialistRoles.includes(to) && !specialistsIn(score).includes(to))
    score.specialists={...score.specialists,[to]:null}
  const participants=people(score)
  check(participants.includes(from) && participants.includes(to) && from!==to && text(message) &&
    Number.isInteger(tick) && tick>=0 && tick<score.bars*3840,'Address a peer at a valid tick')
  if (specialist!==undefined) {
    check(specialistRoles.includes(from) && part===undefined && keys===undefined && gesture===undefined,
      'Specialists submit only existing-source handoffs or explicit rests')
    score.specialists[from]=specialistDetails(from,specialist)
  } else if (part!==undefined) {
    check(musicians.includes(from) && text(gesture),'Only a player can submit their own part with a gesture')
    rehearsalNotes(score,from,part)
    const previous=score.players[from]
    if (previous && score.locked.includes(from)) check(same(part,notes(previous)) && !keys,'Changed locked '+from)
    const player=previous?{...previous,reply:part,gesture}:{draft:part,gesture}
    if (keys!==undefined) {
      check(from==='keys' && keys && Object.keys(keys).every(k=>['lesson','vocabulary','handoff'].includes(k)),'Invalid keys details')
      Object.assign(player,keys)
    }
    if (from==='keys') keysDetails(player,previous)
    score.players[from]=player
  } else check(!keys && !gesture,'Include the complete part for a musical edit')
  score.exchange.push([from,to,tick,message])
}

// These are observations from the score, never attributed player opinions.
function review(score) {
  const attacks=new Map(), changed=[], silent=[]
  for (const [role,p] of Object.entries(score.players)) {
    if (!same(p.draft,notes(p))) changed.push(role)
    if (!notes(p).length) silent.push(role)
    for (const [tick] of notes(p)) {
      if (!attacks.has(tick)) attacks.set(tick,new Set())
      attacks.get(tick).add(role)
    }
  }
  const sharedAttacks=[...attacks].filter(([,roles])=>roles.size>1)
    .sort(([a],[b])=>a-b).map(([tick,roles])=>[tick,...roles])
  return {changed,silent:[...silent,...specialistsIn(score).filter(role=>score.specialists[role]?.status==='rest')],sharedAttacks,
    missingParts:[...musicians.filter(role=>!score.players[role]),...specialistsIn(score).filter(role=>!score.specialists[role])],
    missingVoices:people(score).filter(role=>!score.exchange.some(([from])=>from===role))}
}

export function rehearsal(song,opt,root) {
  check(id(song) && (opt.section===undefined || id(opt.section)),'Invalid song or section')
  check([opt.start,opt.post,opt.commit,opt.take].filter(x=>x!==undefined).length<=1,'Choose one operation')
  check(!opt.audio || (opt.commit && !opt.section),'Use audio on a band commit')
  const shared=library(root)
  function inspect(revision) {
    const take=shared.list(song).find(row=>row.revision===revision)
    check(take,'Unknown song take')
    return {take,notes:JSON.parse(shared.file(song,take.revision,'notes.json')),
      project:JSON.parse(shared.file(song,take.revision,'project.json'))}
  }

  if (opt.take!==undefined) return inspect(opt.take)
  const source=opt.section?songSession(song,{},root):band(song,{},root)
  const section=opt.section && source?.sections?.find(s=>s.id===opt.section)
  if (opt.section) check(section && ['rehearsal','comparison'].includes(source.phase),'Expected an open mapped section')
  const parent=source?.hash??null
  const previous=opt.section?section.score:source?.score
  const scope=sha(Buffer.from(JSON.stringify([song,opt.section??null,parent])))
  const db=store(scope,join(root??privateRoot,'rehearsals'))
  let head=db.head()
  let score
  if (head) score=JSON.parse(readFileSync(join(head.folder,'round.json')))
  else if (previous) {
    score=begin(previous)
    for (const [role,p] of Object.entries(previous.players)) {
      const {reply,...rest}=p
      score.players[role]={...rest,draft:notes(p)}
    }
  } else if (section) {
    score=begin({brief:source.brief+' · '+section.cue,bpm:source.bpm,meter:source.meter,bars:section.bars,locked:section.locked})
  }
  if (opt.start!==undefined) {
    check(!score,'Resume the existing rehearsal')
    score=begin(parse(opt.start))
  }
  const version=()=>head?.hash??scope
  if (opt.post!==undefined) {
    check(score,'Start a rehearsal first')
    const entry=parse(opt.post)
    check(entry.version===version(),'Stale review. Read the latest round before replying.')
    if (entry.use!==undefined) {
      check(text(entry.message),'Describe the musical choice')
      const {take,project,notes:clip}=inspect(entry.use)
      check(entry.from===take.role && entry.part===undefined,'Start from your own take or submit a new part')
      check(clip.endTick===score.bars*3840 && clip.sourcePpq===960 &&
        clip.tempos.every(t=>Math.abs(t.bpm-score.bpm)<0.001) &&
        clip.meters.every(m=>m.numerator===4 && m.denominator===4),'Take clock differs from rehearsal')
      if (take.role==='bass' && take.editor!=='rehearsal')
        check(project.rig?.profile===2 && project.rig.offset===0,'Use sounding bass notes without keyswitches')
      entry.part=clip.tracks.flatMap(track=>track.notes.map(n=>[n.tick,n.tick+n.duration,n.pitch,n.velocity]))
        .sort((a,b)=>a[0]-b[0]||a[2]-b[2])
      entry.message='['+entry.use+'] '+entry.message
    }
    post(score,entry)
  }
  if (opt.post!==undefined || opt.start!==undefined) {
    head=db.commit(head?.hash??null,({write})=>{
      write('round.json',score)
      return {song,section:opt.section,parent,status:'proposal'}
    })
  }
  if (opt.commit!==undefined) {
    check(head && opt.commit===version(),'Stale round. Review the current parts first.')
    prepareRehearsal(score,previous)
    const request={...score,parent}
    if (section) return songSession(song,{},root,undefined,{...request,action:'rehearse',section:section.id,take:source.take})
    return band(song,{audio:opt.audio},root,request)
  }
  const learningRoot=root===undefined?fileURLToPath(new URL('../artist/learning',import.meta.url)):join(root,'learning')
  const knowledgeBrief=rehearsalKnowledge(learningRoot,{song,section:opt.section,score,cue:section?.cue})
  const fullLearning=fullRosterLearning(learningRoot,{song,section:opt.section,score,cue:section?.cue})
  return {song,section:opt.section,version:version(),parent,status:'proposal',score,specialistRoster,knowledgeBrief,fullLearning,
    review:score && review(score),previousExchange:previous?.exchange??[],
    context:section && {chords:section.chords,startBar:section.startBar,cue:section.cue,key:source.key},
    takes:shared.list(song)}
}

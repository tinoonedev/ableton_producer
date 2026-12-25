import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual as same } from 'node:util'
import { requireThat as check } from './contracts/index.mjs'
import { store } from './store.mjs'
import { clock } from './timeline.mjs'
import { pitchedMidi } from './theory/archive.mjs'
import { specialistsIn } from './specialists.mjs'

const coreRoles = ['drums','bass','guitar']
const bandRoles = [...coreRoles,'keys']
export const musicians = Object.freeze(bandRoles)
const vocabularyKinds = ['motif','texture','accent','voicing','rhythm','silence']
const text = s => typeof s === 'string' && s.trim()
const score = r => JSON.parse(readFileSync(join(r.folder,'score.json')))
const agreed = p => Object.hasOwn(p,'reply') ? p.reply : p.draft
const activeRoles = q => {
  check(q.players && typeof q.players === 'object' && !Array.isArray(q.players),'Expected players')
  const names = Object.keys(q.players)
  check(coreRoles.every(role=>names.includes(role)) && names.every(role=>bandRoles.includes(role)) &&
    names.length === (names.includes('keys') ? 4 : 3),'Expected a legacy trio or the four-member band')
  return bandRoles.filter(role=>names.includes(role))
}

export function keysDetails(player,previous) {
  const handoff = player.handoff
  const source = player.source
  check(source === undefined || source && typeof source === 'object' && !Array.isArray(source) &&
    Object.keys(source).every(key=>['kind','file','performance'].includes(key)) &&
    source.kind === 'scaler3-performance' && text(source.file) && text(source.performance),
  'Invalid Scaler 3 source')
  const sounds = [player.draft,...(Object.hasOwn(player,'reply') ? [player.reply] : [])]
    .some(notes=>Array.isArray(notes) && notes.length)
  check(!sounds && !source && handoff === undefined || handoff && typeof handoff === 'object' && !Array.isArray(handoff) &&
    Object.keys(handoff).every(key=>['platform','instrument','preset','channel','transpose','routing','notes'].includes(key)) &&
    text(handoff.platform) && text(handoff.instrument) && text(handoff.preset) && text(handoff.routing) &&
    Number.isInteger(handoff.channel) && handoff.channel >= 1 && handoff.channel <= 16 &&
    (handoff.transpose === undefined || Number.isInteger(handoff.transpose) && handoff.transpose >= -48 && handoff.transpose <= 48) &&
    (handoff.notes === undefined || text(handoff.notes)),'Expected keys instrument handoff when keys sound')
  const vocabulary = player.vocabulary
  check(Array.isArray(vocabulary) && vocabulary.length <= 128 && vocabulary.every(item=>
    item && typeof item === 'object' && !Array.isArray(item) &&
    Object.keys(item).every(key=>['id','kind','phrase','tags'].includes(key)) &&
    /^[a-z0-9][a-z0-9_-]*$/i.test(item.id) && vocabularyKinds.includes(item.kind) && text(item.phrase) &&
    (item.tags === undefined || Array.isArray(item.tags) && item.tags.length <= 12 && item.tags.every(text))) &&
    new Set(vocabulary.map(item=>item.id)).size === vocabulary.length,'Invalid keys vocabulary')
  check(text(player.lesson),'Expected a scoped keys lesson')
  if (previous) {
    check(!previous.source || source,'Keep the archived Scaler 3 source in later revisions')
    for (const item of previous.vocabulary)
      check(same(vocabulary.find(next=>next.id===item.id),item),'Preserve the keys vocabulary')
  }
}

export function rehearsalNotes(q,role,notes) {
  const end=q.bars*3840
  const tick=t=>Number.isInteger(t) && t>=0 && t<end
  check(Array.isArray(notes) && notes.length <= 2048,'Expected note list')
  const releases = new Map()
  return notes.map(row=>{
    const [a,b,p,v] = row
    check(Array.isArray(row) && row.length === 4 && row.every(Number.isInteger) &&
      tick(a) && a<b && b<=end && p>=0 && p<=127 && v>=1 && v<=127,'Invalid note for '+role)
    check(!q.rests.some(([x,y])=>a<y && b>x),'Protected rest crossed by '+role)
    return {startTick:a,endTickExclusive:b,pitch:p,velocity:v}
  }).sort((a,b)=>a.startTick-b.startTick || a.pitch-b.pitch).map(n=>{
    const key = role === 'bass' ? role : n.pitch
    check(!(releases.get(key)>n.startTick),'Overlapping '+role)
    releases.set(key,n.endTickExclusive)
    return n
  })
}

export function prepareRehearsal(q,previous) {
  check(text(q.brief) && Number.isInteger(q.bars) && q.bars >= 1 && q.bars <= 16,'Expected brief and 1–16 bars')
  const roles = activeRoles(q)
  check(roles.length === bandRoles.length,
    'Keys is a permanent band member. Use an empty part when the song needs no keys.')
  const specialists=specialistsIn(q,true)
  const people = [...roles,...specialists,'producer']
  const end = q.bars*3840
  const ref = {ppq:960,tempoMap:[{tick:0,bpm:q.bpm}],meterMap:[{tick:0,meter:q.meter}],
    endTickExclusive:end,sampleRate:48000,tailFrames:48000}
  const timing = clock(ref)
  const tick = t => Number.isInteger(t) && t >= 0 && t < end
  check(Array.isArray(q.exchange) && q.exchange.every(([from,to,t,line]) =>
    people.includes(from) && people.includes(to) && from !== to && tick(t) && text(line)) &&
    people.every(name => q.exchange.some(([from]) => name === from)) &&
    q.exchange.some(([from,to]) => [...roles,...specialists].includes(from) && [...roles,...specialists].includes(to)), 'Include producer and player exchange')
  check(Array.isArray(q.rests) && q.rests.every(([a,b]) => tick(a) && tick(b-1) && a<b),'Invalid rest')
  check(Array.isArray(q.locked) && q.locked.every(role=>roles.includes(role)) &&
    Object.keys(q.players).length === roles.length && roles.every(role=>text(q.players[role]?.gesture)),
    'Expected active players, gestures and valid locks')
  if (roles.includes('keys')) keysDetails(q.players.keys,previous?.players.keys)
  if (previous) {
    const previousRoles = activeRoles(previous)
    check(previous.bpm === q.bpm && previous.bars === q.bars && same(previous.rests,q.rests),
      'Use a new rehearsal for a different clock or protected rests')
    check(previousRoles.every(role=>roles.includes(role)),
      'Keep the existing players and add keys to a legacy trio')
    check(previous.locked.every(role=>q.locked.includes(role)) && previousRoles.every(role=>
      same(q.players[role].draft,agreed(previous.players[role]))),
      'Preserve locks and start from the last agreed score')
    if (previous.locked.includes('keys'))
      check(same(q.players.keys.source,previous.players.keys.source) &&
        same(q.players.keys.handoff,previous.players.keys.handoff),'Changed locked keys source or handoff')
  }
  const A = {}, B = {}, changed = []
  for (const role of roles) {
    const p = q.players[role]
    A[role] = rehearsalNotes(q,role,p.draft)
    B[role] = rehearsalNotes(q,role,agreed(p))
    if (!same(A[role],B[role])) {
      check(!q.locked.includes(role),'Changed locked '+role)
      changed.push(role)
    }
  }
  check(Array.isArray(q.anchors) && q.anchors.every(([t,role,p]) =>
    roles.includes(role) && B[role].some(n=>n.startTick===t && n.pitch===p)),'Missing agreed attack')
  return {ref,timing,takes:{A,B},changed,roles}
}

function preview(stage,{timing,takes,roles}) {
  const path = name => fileURLToPath(new URL('../'+name,import.meta.url))
  const job = {frames:timing.frames}
  for (const [label,parts] of Object.entries(takes))
    job[label] = roles.flatMap(role=>parts[role].map(n=>({role,pitch:n.pitch,velocity:n.velocity,
      start:timing.frame(n.startTick),end:timing.frame(n.endTickExclusive)})))
  const result = spawnSync(path('.venv/bin/python'),[path('workers/audio/band.py')],{
    cwd:stage,input:JSON.stringify(job),encoding:'utf8',timeout:120000
  })
  if (result.error) throw result.error
  check(result.status === 0,result.stderr || 'Rehearsal preview failed')
  return JSON.parse(result.stdout)
}

export function band(song,opt,root,round) {
  const db = store('band-'+song,root)
  let current = db.head()
  if (opt['compare-keys'] !== undefined) {
    check(!opt.request && current,'Compare an existing rehearsal separately from --request')
    return compareKeys(song,current,JSON.parse(readFileSync(opt['compare-keys'])),opt.audio,root)
  }
  check(!opt.audio || opt.request || round,'Supply a request to render')
  if (opt.request || round) {
    const q = round ?? JSON.parse(readFileSync(opt.request))
    check(q.parent === (current?.hash ?? null),'Stale rehearsal')
    const previous = current && score(current)
    const plan = prepareRehearsal(q,previous)
    let keysSource = null
    if (q.players.keys?.source) {
      try {
        if (round) {
          check(current?.files['keys-source.mid'] && same(q.players.keys.source,previous.players.keys.source),'Missing archived Scaler source')
          keysSource = readFileSync(join(current.folder,'keys-source.mid'))
        } else keysSource = readFileSync(resolve(dirname(resolve(opt.request)),q.players.keys.source.file))
      }
      catch (error) {
        if (current?.files['keys-source.mid'] && same(q.players.keys.source,previous?.players.keys.source))
          keysSource = readFileSync(join(current.folder,'keys-source.mid'))
        else throw error
      }
      check(keysSource.length >= 14 && keysSource.length <= 16*1024*1024 &&
        keysSource.toString('ascii',0,4) === 'MThd','Expected Scaler 3 MIDI source up to 16 MiB')
      if (previous?.locked.includes('keys'))
        check(keysSource.equals(readFileSync(join(current.folder,'keys-source.mid'))),'Changed locked keys source')
    }
    current = db.commit(q.parent,({stage,write})=>{
      write('score.json',q)
      if (keysSource) write('keys-source.mid',keysSource)
      for (const [label,parts] of Object.entries(plan.takes))
        for (const role of plan.roles) if (parts[role].length) {
          const channel = role === 'drums' ? 9 : role === 'keys' ? q.players.keys.handoff.channel-1 : 0
          write(label+'-'+role+'.mid',pitchedMidi(parts[role],plan.ref,channel))
        }
      const qc = opt.audio ? preview(stage,plan) : null
      return {kind:'band',status:'proposal',roles:plan.roles,changed:plan.changed,qc}
    })
  }
  if (!current) return null
  const history = []
  for (let r=current; r; r=r.parentRevision && db.load(r.parentRevision)) {
    const {brief,exchange,players,specialists} = score(r)
    const roles = activeRoles({players})
    history.push({revision:r.revision,brief,exchange,roles,
      ...(specialists ? {specialists} : {}),
      gestures:roles.map(role=>[role,players[role].gesture]),
      ...(players.keys ? {keys:{vocabulary:players.keys.vocabulary,lesson:players.keys.lesson,
        source:players.keys.source ?? null,sourceHash:r.files['keys-source.mid'] ?? null,
        handoff:players.keys.handoff ?? null}} : {})})
  }
  const {revision,hash,folder,data} = current
  return {revision,hash,folder,...data,score:score(current),history}
}

// Derive both passes from B. The original rehearsal A may contain unrelated edits.
function compareKeys(song,current,placement,audio,root) {
  const q = score(current)
  check(q.players.keys && agreed(q.players.keys).length,'Choose a rehearsal with sounding B keys')
  const {source,startBar,startSeconds,entranceBar,bpm,question} = placement ?? {}
  check(text(source) && text(question) && Number.isSafeInteger(startBar) && startBar > 0 &&
    Number.isSafeInteger(startBar+q.bars) && Number.isFinite(startSeconds) && startSeconds >= 0,
    'Expected source, question and valid placement')
  check(bpm === q.bpm,'Source tempo differs from rehearsal')
  const endBarExclusive = startBar+q.bars
  check(Number.isInteger(entranceBar) && entranceBar >= startBar && entranceBar < endBarExclusive,
    'Place the entrance inside the passage')
  const plan = prepareRehearsal(q)
  const backing = coreRoles.filter(role=>plan.takes.B[role].length)
  check(backing.length,'The comparison needs backing')
  const secondsAt = bar => startSeconds+(bar-startBar)*240/bpm
  const handoff = {
    source,sourceHash:current.hash,rehearsal:current.revision,question,
    bpm,meter:q.meter,startBar,startSeconds,entranceBar,entranceSeconds:secondsAt(entranceBar),
    endBarExclusive,endSeconds:secondsAt(endBarExclusive),
    fixedBacking:backing.map(role=>'B-'+role+'.mid'),locked:q.locked,rests960PPQ:q.rests,
    keys:{file:'B-keys.mid',handoff:q.players.keys.handoff,gesture:q.players.keys.gesture,
      scaler:q.players.keys.source ? {file:'keys-source.mid',performance:q.players.keys.source.performance} : null},
    passes:{A:'Fixed backing with keys muted',B:'Same backing with B-keys.mid'},
    bridge:'Export isolated keys from Live. Compare the return over the same backing through the entrance. Check pitches, accents, rests and final release.',
    status:'Proposal awaiting Live playback, Bridge comparison and artist decision'
  }
  const db = store('keys-'+song,root)
  const previous = db.head()
  if (previous && same(previous.data.handoff,handoff) && (!audio || previous.data.qc))
    return {...handoff,folder:previous.folder,qc:previous.data.qc}
  const result = db.commit(previous?.hash ?? null,({write,stage})=>{
    write('handoff.json',handoff)
    const files = [...handoff.fixedBacking,handoff.keys.file]
    if (handoff.keys.scaler) files.push(handoff.keys.scaler.file)
    for (const name of files) {
      check(current.files[name],'Missing rehearsal file '+name)
      write(name,readFileSync(join(current.folder,name)))
    }
    plan.takes.A = {...plan.takes.B,keys:[]}
    const qc = audio ? preview(stage,plan) : null
    return {handoff,qc}
  })
  return {...handoff,folder:result.folder,qc:result.data.qc}
}

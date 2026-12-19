import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual as same } from 'node:util'
import { requireThat as check } from './contracts/index.mjs'
import { store } from './store.mjs'
import { clock } from './timeline.mjs'
import { pitchedMidi } from './theory/archive.mjs'

const roles = ['drums','bass','guitar']
const people = [...roles,'producer']
const text = s => typeof s === 'string' && s.trim()
const score = r => JSON.parse(readFileSync(join(r.folder,'score.json')))
const agreed = p => Object.hasOwn(p,'reply') ? p.reply : p.draft

function prepare(q,previous) {
  check(text(q.brief) && Number.isInteger(q.bars) && q.bars >= 1 && q.bars <= 16,'Expected brief and 1–16 bars')
  const end = q.bars*3840
  const ref = {ppq:960,tempoMap:[{tick:0,bpm:q.bpm}],meterMap:[{tick:0,meter:q.meter}],
    endTickExclusive:end,sampleRate:48000,tailFrames:48000}
  const timing = clock(ref)
  const tick = t => Number.isInteger(t) && t >= 0 && t < end
  check(Array.isArray(q.exchange) && q.exchange.every(([from,to,t,line]) =>
    people.includes(from) && people.includes(to) && from !== to && tick(t) && text(line)) &&
    people.every(name => q.exchange.some(([from]) => name === from)) &&
    q.exchange.some(([from,to]) => roles.includes(from) && roles.includes(to)), 'Include producer and player exchange')
  check(Array.isArray(q.rests) && q.rests.every(([a,b]) => tick(a) && tick(b-1) && a<b),'Invalid rest')
  check(Array.isArray(q.locked) && q.locked.every(role=>roles.includes(role)) &&
    Object.keys(q.players).length === roles.length && roles.every(role=>text(q.players[role]?.gesture)),
    'Expected three players, gestures and valid locks')
  if (previous) {
    check(previous.bpm === q.bpm && previous.bars === q.bars && same(previous.rests,q.rests),
      'Use a new rehearsal for a different clock or protected rests')
    check(previous.locked.every(role=>q.locked.includes(role)) &&
      roles.every(role=>same(q.players[role].draft,agreed(previous.players[role]))),
      'Preserve locks and start from the last agreed score')
  }
  function events(role,notes) {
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
  const A = {}, B = {}, changed = []
  for (const role of roles) {
    const p = q.players[role]
    A[role] = events(role,p.draft)
    B[role] = events(role,agreed(p))
    if (!same(A[role],B[role])) {
      check(!q.locked.includes(role),'Changed locked '+role)
      changed.push(role)
    }
  }
  check(Array.isArray(q.anchors) && q.anchors.every(([t,role,p]) =>
    roles.includes(role) && B[role].some(n=>n.startTick===t && n.pitch===p)),'Missing agreed attack')
  return {ref,timing,takes:{A,B},changed}
}

function preview(stage,{timing,takes}) {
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

export function band(song,opt,root) {
  const db = store('band-'+song,root)
  let current = db.head()
  check(!opt.audio || opt.request,'Supply a request to render')
  if (opt.request) {
    const q = JSON.parse(readFileSync(opt.request))
    check(q.parent === (current?.hash ?? null),'Stale rehearsal')
    const plan = prepare(q,current && score(current))
    current = db.commit(q.parent,({stage,write})=>{
      write('score.json',q)
      for (const [label,parts] of Object.entries(plan.takes))
        for (const role of roles) if (parts[role].length)
          write(label+'-'+role+'.mid',pitchedMidi(parts[role],plan.ref,role==='drums'?9:0))
      const qc = opt.audio ? preview(stage,plan) : null
      return {kind:'band',status:'proposal',changed:plan.changed,qc}
    })
  }
  if (!current) return null
  const history = []
  for (let r=current; r; r=r.parentRevision && db.load(r.parentRevision)) {
    const {brief,exchange,players} = score(r)
    history.push({revision:r.revision,brief,exchange,gestures:roles.map(role=>[role,players[role].gesture])})
  }
  const {revision,hash,folder,data} = current
  return {revision,hash,folder,...data,score:score(current),history}
}

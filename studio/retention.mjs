// Local, append-only assessments layered on the existing evidence ledger.
import { createHash, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, linkSync, unlinkSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { list, get, propose } from './learning.mjs'

export const roles = ['drums','bass','guitar','keys','electronics','lead','producer']
const rootDefault = fileURLToPath(new URL('../artist/learning',import.meta.url))
const DAY = 86400000, gaps = [1,2,4,7,16,30]
const check = (v,m) => { if(!v) throw Error(m) }
const str = (v,m) => { check(typeof v==='string' && v.trim(),m); return v.trim() }
const norm = v => v.trim().toLowerCase()
const iso = n => new Date(n).toISOString()
const timestamp = v => { const n=Date.parse(v); check(Number.isFinite(n),'Invalid timestamp'); return n }
const idCheck = id => { check(typeof id==='string' && /^[a-f0-9]{24}$/.test(id),'Invalid ID'); return id }
const hash = v => createHash('sha256').update(JSON.stringify(v)).digest('hex').slice(0,24)
const dir = root => join(root,'retention')
const path = (root,id,kind) => join(dir(root),idCheck(id)+'.'+kind+'.json')
const read = p => JSON.parse(readFileSync(p,'utf8'))
const optional = p => existsSync(p)?read(p):null
function write(root,id,kind,value) {
  mkdirSync(dir(root),{recursive:true,mode:0o700})
  const dest=path(root,id,kind), tmp=join(dir(root),'.'+randomUUID()+'.tmp')
  try { writeFileSync(tmp,JSON.stringify(value,null,2)+'\n',{flag:'wx',mode:0o600}); linkSync(tmp,dest) }
  finally { if(existsSync(tmp)) unlinkSync(tmp) }
}
function records(root,kind) {
  if(!existsSync(dir(root))) return []
  return readdirSync(dir(root)).filter(f=>new RegExp('^[a-f0-9]{24}\\.'+kind+'\\.json$').test(f)).map(f=>{
    const r=read(join(dir(root),f)); check(r.id===f.split('.')[0],'Retention record ID mismatch'); return r
  })
}
const roleCheck = role => { check(roles.includes(role),'Unknown musician'); return role }
const applicable = (l,role) => l.role===role||l.role==='band'
const contexts = l => new Set([...l.evidence,...(l.verification?.evidence??[]),...(l.verification?.comparisons??[])].map(e=>norm(e.context)))
function mode(l,stage) { return stage%2===0||l.kind==='preference'?'recall':l.verification.transferable?'transfer':'application' }
function schedule(lesson,role,issues,results) {
  let stage=0, due=timestamp(lesson.verification.recordedAt)+DAY, last=null
  const relevant=issues.filter(c=>c.lessonId===lesson.id&&c.role===role).sort((a,b)=>a.issuedAt.localeCompare(b.issuedAt))
  let pending=null
  for(const c of relevant) {
    const a=results.get(c.id)
    if(!a) { pending=c; continue }
    last=a.outcome
    if(a.outcome==='pass') stage=Math.min(stage+1,5)
    else if(a.outcome==='fail') stage=0
    const gap=a.outcome==='pass'?gaps[stage]*DAY:a.outcome==='fail'?3600000:DAY
    due=timestamp(a.recordedAt)+gap
  }
  return {lessonId:lesson.id,role,stage,kind:mode(lesson,stage),dueAt:iso(due),last,pending:pending?.id??null}
}
function state(root) {
  const lessons=list(root), issues=records(root,'challenge'), results=new Map(records(root,'assessment').map(a=>[a.id,a]))
  const rows=lessons.filter(l=>l.status==='verified').flatMap(l=>roles.filter(r=>applicable(l,r)).map(r=>schedule(l,r,issues,results)))
  return {lessons,issues,results,rows}
}
export function due(root,now=Date.now()) {
  return state(root).rows.filter(r=>!r.pending&&timestamp(r.dueAt)<=now).sort((a,b)=>a.dueAt.localeCompare(b.dueAt)||a.lessonId.localeCompare(b.lessonId)||a.role.localeCompare(b.role))
}
export function dashboard(root,now=Date.now()) {
  const s=state(root)
  return roles.map(role=>{
    const lessons=s.lessons.filter(l=>applicable(l,role)), rows=s.rows.filter(r=>r.role===role)
    const ids=new Set(rows.map(r=>r.lessonId))
    const results=s.issues.filter(c=>c.role===role&&ids.has(c.lessonId)).map(c=>({kind:c.kind,outcome:s.results.get(c.id)?.outcome})).filter(c=>c.outcome)
    const counts=kind=>{const a=results.filter(x=>x.kind===kind);return {pass:a.filter(x=>x.outcome==='pass').length,fail:a.filter(x=>x.outcome==='fail').length,untested:a.filter(x=>x.outcome==='untested').length}}
    return {role,verified:rows.length,candidates:lessons.filter(l=>l.status==='proposed').length,due:rows.filter(r=>!r.pending&&timestamp(r.dueAt)<=now).length,pending:rows.filter(r=>r.pending).length,maintaining:rows.filter(r=>r.stage===5).length,recall:counts('recall'),application:counts('application'),transfer:counts('transfer')}
  })
}
// Conservative lexical fallback: exact tags always outrank expansion. Only
// explicit musical anchors and curated aliases qualify for partial matches;
// avoid arbitrary overlap on words such as space, section, and variation.
const anchorAliases = new Map(Object.entries({arrangement:'arrangement',arrangements:'arrangement',
  vocal:'vocals',vocals:'vocals',vocalist:'vocals',motif:'motif',motifs:'motif',
  sampler:'sampler',samplers:'sampler',synth:'synth',synths:'synth',synthesizer:'synth',synthesizers:'synth',
  phrasing:'phrasing',harmony:'harmony',harmonic:'harmony',polyrhythm:'polyrhythm',polyrhythms:'polyrhythm',
  articulation:'articulation',articulations:'articulation'}))
const words = tag => norm(tag).normalize('NFKC').match(/[\p{L}\p{N}]+/gu)??[]
const normalizedCompound = tag => words(tag).join(' ')
function expandedMatch(a,b) {
  const x=words(a), y=words(b)
  if(!x.length||!y.length) return false
  if(normalizedCompound(a)===normalizedCompound(b)) return true
  // Do not match two different compound phrases just because one word overlaps.
  const single=x.length===1?x:y.length===1?y:null
  if(!single) return false
  const other=single===x?y:x, anchor=anchorAliases.get(single[0])
  return Boolean(anchor&&other.some(w=>anchorAliases.get(w)===anchor))
}
// Pure recommendation: no model calls, no writes. Narrow lessons stay in their evidenced context.
export function recommend(root,input) {
  const role=roleCheck(input.role), context=norm(str(input.context,'Context required'))
  check(Array.isArray(input.tags)&&input.tags.length&&input.tags.every(x=>typeof x==='string'&&x.trim()),'Tags required')
  const tags=new Set(input.tags.map(norm)), limit=input.limit??5
  check(Number.isInteger(limit)&&limit>0&&limit<=30,'Limit must be 1–30')
  return list(root).filter(l=>l.status==='verified'&&applicable(l,role)&&(l.verification.transferable||contexts(l).has(context)))
    .map(l=>{
      const distinct=[...new Set(l.tags.map(norm))], exactMatches=distinct.filter(t=>tags.has(t)).length
      const expandedMatches=distinct.filter(t=>!tags.has(t)&&[...tags].some(q=>expandedMatch(t,q))).length
      return {id:l.id,role:l.role,kind:l.kind,scope:l.scope,cue:l.cue,action:l.action,guard:l.guard,
        transferable:l.verification.transferable,matches:exactMatches+expandedMatches,exactMatches,expandedMatches}
    })
    .filter(l=>l.matches).sort((a,b)=>b.exactMatches-a.exactMatches||b.expandedMatches-a.expandedMatches||a.id.localeCompare(b.id)).slice(0,limit)
}
export function issue(root,input,now=Date.now()) {
  const role=roleCheck(input.role), lesson=get(root,idCheck(input.lessonId)), s=state(root)
  check(lesson.status==='verified'&&applicable(lesson,role),'Verified applicable lesson required')
  const row=s.rows.find(r=>r.lessonId===lesson.id&&r.role===role)
  check(row&&!row.pending&&timestamp(row.dueAt)<=now,'Lesson not due or challenge already open')
  const context=str(input.context,'Context required'), prompt=str(input.prompt,'Unseen musical task required')
  check(input.blind===true,'Host must attest prompt does not reveal lesson or solution')
  check(!norm(prompt).includes(norm(lesson.action))&&!norm(prompt).includes(lesson.id),'Prompt reveals target')
  if(row.kind==='transfer') {
    check(input.independent===true&&!contexts(lesson).has(norm(context))&&!s.issues.some(c=>c.lessonId===lesson.id&&c.kind==='transfer'&&norm(c.context)===norm(context)),'Transfer requires unused independent context')
  } else if(!lesson.verification.transferable) check(contexts(lesson).has(norm(context)),'Scoped lesson requires evidenced context')
  const baseline=row.kind==='recall'?null:str(input.baseline,'Protected baseline required')
  const passage=row.kind==='recall'?null:str(input.passage,'Passage required')
  const id=hash([lesson.id,role,row.stage,row.dueAt])
  const challenge={id,lessonId:lesson.id,role,kind:row.kind,stage:row.stage,context,prompt,baseline,passage,host:str(input.host,'Host required'),issuedAt:iso(now)}
  write(root,id,'challenge',challenge)
  return challenge
}
export function player(root,id) {
  const c=read(path(root,id,'challenge')); check(!optional(path(root,id,'assessment')),'Challenge closed')
  check(get(root,c.lessonId).status==='verified','Lesson no longer verified')
  return {challengeId:c.id,role:c.role,context:c.context,prompt:c.prompt}
}
export function retrieve(root,input,now=Date.now()) {
  const c=input.challengeId?read(path(root,input.challengeId,'challenge')):null
  if(c) check(!optional(path(root,c.id,'assessment'))&&c.role===input.role&&norm(c.context)===norm(str(input.context,'Context required'))&&timestamp(c.issuedAt)<=now,'Invalid challenge retrieval')
  // A challenge has one scored retrieval attempt; ordinary lookups are independent.
  const candidates=recommend(root,input), id=c?hash(['challenge-trace',c.id]):randomUUID().replaceAll('-','').slice(0,24)
  check(!existsSync(path(root,id,'trace')),'Challenge retrieval already recorded')
  write(root,id,'trace',{id,challengeId:c?.id??null,role:input.role,context:input.context,tags:input.tags,lessonIds:candidates.map(x=>x.id),recordedAt:iso(now)})
  return {traceId:id,candidates}
}
export function assess(root,id,input,now=Date.now()) {
  const c=read(path(root,id,'challenge')), l=get(root,c.lessonId)
  check(!optional(path(root,id,'assessment')),'Challenge already closed')
  check(timestamp(c.issuedAt)<=now,'Assessment precedes challenge')
  const reviewer=str(input.reviewer,'Reviewer required'), observation=str(input.observation,'Observation required')
  let outcome='untested', traceId=null, comparison=null, evidence=null
  if(input.untested!==true) {
    check(l.status==='verified','Retired lesson cannot be assessed as passed')
    if(c.kind==='recall') {
      traceId=idCheck(input.traceId); const trace=read(path(root,traceId,'trace'))
      check(trace.challengeId===id&&trace.role===c.role&&norm(trace.context)===norm(c.context)&&timestamp(trace.recordedAt)>=timestamp(c.issuedAt)&&timestamp(trace.recordedAt)<=now,'Trace must belong to this challenge')
      outcome=trace.lessonIds.includes(c.lessonId)?'pass':'fail'
    } else {
      const v=input.comparison??{}, e=input.evidence??{}
      check(v.baseline===c.baseline&&v.passage===c.passage&&str(v.candidate,'Candidate required')!==v.baseline,'Comparison must match protected baseline and passage')
      check(['improved','unchanged','regressed'].includes(v.verdict),'Invalid verdict')
      check(e.type==='listening'&&norm(str(e.context,'Evidence context required'))===norm(c.context),'Actual listening evidence required')
      evidence={type:e.type,context:e.context,observer:str(e.observer,'Listener required'),reference:str(e.reference,'Evidence reference required'),observation:str(e.observation,'Listening observation required')}
      check(typeof v.matchedLevel==='boolean'&&typeof v.protectedIntact==='boolean','Explicit comparison checks required')
      comparison={baseline:v.baseline,candidate:v.candidate,passage:v.passage,verdict:v.verdict,matchedLevel:v.matchedLevel,protectedIntact:v.protectedIntact}
      outcome=!v.matchedLevel?'untested':v.verdict==='improved'&&v.protectedIntact?'pass':'fail'
    }
  }
  const result={id,lessonId:c.lessonId,role:c.role,kind:c.kind,outcome,reviewer,observation,traceId,comparison,evidence,recordedAt:iso(now)}
  write(root,id,'assessment',result); return result
}
// Import explicit structured historical proposals only; never infer approval.
export function recover(root,items) {
  check(Array.isArray(items),'Expected proposal array')
  return items.map(item=>({id:propose(root,item).id}))
}
export function run(args,root=rootDefault) {
  const [cmd,a,b]=args, json=p=>JSON.parse(readFileSync(p==='-'?0:p,'utf8'))
  if(cmd==='due') return due(root)
  if(cmd==='dashboard') return dashboard(root)
  if(cmd==='recommend') return recommend(root,json(a))
  if(cmd==='retrieve') return retrieve(root,json(a))
  if(cmd==='issue') return issue(root,json(a))
  if(cmd==='player') return player(root,a)
  if(cmd==='assess') return assess(root,a,json(b))
  if(cmd==='recover') return recover(root,json(a))
  throw Error('Usage: retention.mjs due | dashboard | recommend FILE | retrieve FILE | issue FILE | player ID | assess ID FILE | recover FILE')
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  try { console.log(JSON.stringify(run(process.argv.slice(2)),null,2)) } catch(e) { console.error(e.message); process.exitCode=1 }
}

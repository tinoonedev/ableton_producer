// Evidence ledger for the rehearsal room. Actual listening and owner choices are human/host attestations.
import { createHash, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, linkSync, unlinkSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { specialistRoles } from './specialists.mjs'
const roles = ['drums','bass','guitar','keys',...specialistRoles,'guitar-ruby','guitar-acoustics','guitar-storm','producer','engineer','band']
const kinds = ['technique','instrument','interplay','preference']
const levels = ['hypothesis','measurement','listening','owner-feedback','owner-approval','peer-review']
const defaultRoot = fileURLToPath(new URL('../artist/learning',import.meta.url))
function requireThat(ok,msg) { if (!ok) throw new Error(msg) }
function str(x,msg) { requireThat(typeof x === 'string' && x.trim().length>0,msg); return x.trim() }
function choice(x,values,msg) { requireThat(values.includes(x),msg); return x }
function scope(x) { return str(x,'Specify the context where this lesson applies') }
function tags(x) { requireThat(Array.isArray(x)&&x.length>0&&x.every(v=>typeof v==='string'&&v.trim()),'Include contextual tags'); return [...new Set(x.map(v=>v.trim().toLowerCase()))].sort() }
function evidence(x) {
  requireThat(Array.isArray(x)&&x.length>0,'Include evidence or an explicitly labelled hypothesis')
  return x.map(e=>({
    type:choice(e.type,levels,'Invalid evidence type'),
    context:str(e.context,'Name the song or test context'),
    reference:str(e.reference,'Give a private source locator, cue or test reference'),
    observer:str(e.observer,'Identify the actual observer; no simulated reviews'),
    observation:str(e.observation,'Record the observation or hypothesis')
  }))
}
function proposal(input) {
  return {
    role:choice(input.role,roles,'Unknown role'),
    kind:choice(input.kind,kinds,'Unknown lesson kind'),
    scope:scope(input.scope),
    tags:tags(input.tags),
    cue:str(input.cue,'Describe the musical or technical cue'),
    action:str(input.action,'Describe the proposed action'),
    guard:str(input.guard,'Say when to avoid or reverse it'),
    evidence:evidence(input.evidence)
  }
}
function digest(p) { return createHash('sha256').update(JSON.stringify(p)).digest('hex').slice(0,24) }
function lessonPath(root,id,state) {
  requireThat(/^[a-f0-9]{24}$/.test(id),'Invalid lesson ID')
  return join(root,'events',id+'.'+state+'.json')
}
function read(path) { return JSON.parse(readFileSync(path,'utf8')) }
function immutable(path,data) {
  const dir=resolve(path,'..'); mkdirSync(dir,{recursive:true})
  // Same-directory atomic install with no overwrite; never expose a partial event.
  const temp=join(dir,'.'+randomUUID()+'.tmp')
  try { writeFileSync(temp,JSON.stringify(data,null,2)+'\n',{flag:'wx'}); linkSync(temp,path) }
  finally { if(existsSync(temp)) unlinkSync(temp) }
}
export function propose(root,input) {
  const p=proposal(input), id=digest(p), path=lessonPath(root,id,'proposed')
  if(!existsSync(path)) {
    try { immutable(path,{schemaVersion:1,id,status:'proposed',...p}) }
    catch(e) { if(e.code!=='EEXIST') throw e }
  }
  return get(root,id)
}
export function get(root,id) {
  const p=read(lessonPath(root,id,'proposed'))
  requireThat(p.id===id && digest(proposal(p))===id,'Proposal integrity check failed')
  const verified=lessonPath(root,id,'verified'), retired=lessonPath(root,id,'retired')
  const v=existsSync(verified)?read(verified):null, r=existsSync(retired)?read(retired):null
  for(const e of [v,r].filter(Boolean)) requireThat(e.id===id,'Mismatched decision')
  return {...p,status:r?'retired':v?'verified':'proposed',verification:v,retirement:r}
}
function comparisons(x) {
  requireThat(Array.isArray(x)&&x.length>0,'Provide protected baseline and candidate comparisons')
  return x.map(c=>({
    context:str(c.context,'Comparison context missing'),
    baseline:str(c.baseline,'Protected baseline revision required'),
    candidate:str(c.candidate,'Candidate revision required'),
    passage:str(c.passage,'Exact bar or timestamp required'),
    verdict:choice(c.verdict,['improved','unchanged','regressed'],'Record verdict'),
    matchedLevel:c.matchedLevel===true,
    protectedIntact:c.protectedIntact===true,
    observation:str(c.observation,'Explain what the comparison showed')
  }))
}
export function verify(root,id,input) {
  const p=get(root,id)
  requireThat(p.status==='proposed','Only an unverified, non-retired lesson can be promoted')
  const ev=evidence(input.evidence), reviewer=str(input.reviewer,'Name the reviewer')
  let cs=[]
  if(p.kind==='preference') {
    requireThat(ev.some(e=>e.type==='owner-approval'&&e.observer==='Tino'),'Only explicit Tino approval can set a standing preference')
  } else {
    cs=comparisons(input.comparisons)
    requireThat(cs.every(c=>c.verdict==='improved'&&c.matchedLevel&&c.protectedIntact),'A/B must improve at matched loudness without violating protected material')
    requireThat(cs.every(c=>ev.some(e=>e.type==='listening'&&e.context===c.context)),'Actual listening required for each comparison; measurements alone do not qualify')
    if(p.kind==='interplay') requireThat(ev.some(e=>e.type==='peer-review'),'Actual peer exchange required for interplay')
    if(p.kind==='instrument') str(input.instrumentProfile,'Exact instrument, patch/version, mapping and routing required')
    if(input.transferable===true) requireThat(new Set(cs.map(c=>c.context)).size>=2,'Transferable techniques require two independent contexts')
  }
  const decision={schemaVersion:1,id,status:'verified',reviewer,scope:p.scope,transferable:p.kind==='preference'||input.transferable===true,
    evidence:ev,comparisons:cs,...(p.kind==='instrument'?{instrumentProfile:input.instrumentProfile}:{}),recordedAt:new Date().toISOString()}
  immutable(lessonPath(root,id,'verified'),decision)
  return get(root,id)
}
export function retire(root,id,input) {
  const p=get(root,id); requireThat(p.status!=='retired','Lesson already retired')
  immutable(lessonPath(root,id,'retired'),{schemaVersion:1,id,status:'retired',reason:str(input.reason,'Explain why it is retired'),evidence:evidence(input.evidence),recordedAt:new Date().toISOString()})
  return get(root,id)
}
export function list(root) {
  const dir=join(root,'events')
  if(!existsSync(dir)) return []
  return readdirSync(dir).filter(f=>/^[a-f0-9]{24}\.proposed\.json$/.test(f)).sort().map(f=>get(root,f.split('.')[0]))
}
export function brief(root,role,contextTags) {
  choice(role,roles,'Unknown role'); const wanted=tags(contextTags)
  return list(root).filter(p=>p.status==='verified'&&(p.role===role||p.role==='band')&&p.tags.some(t=>wanted.includes(t)))
    .map(({id,role,kind,scope,tags,cue,action,guard,verification})=>({id,role,kind,scope,tags,cue,action,guard,transferable:verification.transferable}))
}
export function run(args,root=defaultRoot) {
  const [command,a,b]=args
  const json=path=>JSON.parse(readFileSync(path==='-'?0:path,'utf8'))
  if(command==='propose') return propose(root,json(a))
  if(command==='verify') return verify(root,a,json(b))
  if(command==='retire') return retire(root,a,json(b))
  if(command==='list') return list(root)
  if(command==='brief') return brief(root,a,(b||'').split(',').filter(Boolean))
  if(command==='show') return get(root,a)
  throw new Error('Usage: learning.mjs propose FILE | verify ID FILE | retire ID FILE | list | show ID | brief ROLE TAG,TAG')
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  try { console.log(JSON.stringify(run(process.argv.slice(2)),null,2)) }
  catch(e) { console.error(e.message); process.exitCode=1 }
}

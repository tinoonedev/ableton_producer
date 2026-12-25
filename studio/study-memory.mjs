// Read-only, local conservatory knowledge retrieval. Written studies are not ledger verification.
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { roles, recommend } from './retention.mjs'
import { homeworkSearch } from './homework-search.mjs'
import { dashboard as homeworkRecallDashboard } from './homework-recall.mjs'
import { publicManualWorkflow } from './manual-preflight.mjs'
const defaultRoot=fileURLToPath(new URL('../artist/learning',import.meta.url))
// Display identities are mutable, but archived names must resolve to the same stable roles.
const roleMap={'León':'drums','Luna':'bass','Simón':'bass','Dante':'guitar','Boro':'keys','Lucio':'keys','Berlin':'electronics','Nilo':'electronics','Evo':'lead','Producer/engineer':'producer','Producer':'producer'}
const stop=new Set('a an the and or to for of in with on from at as by versus vs through into across using without between study lesson recall retrieve compared comparison existing actual written role musical music instrument player native source evidence contextual'.split(' '))
const normalize=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase()
const terms=s=>[...new Set(normalize(s).match(/[a-z][a-z0-9-]{2,}/g)??[])].filter(x=>!stop.has(x))
const canon=s=>({driving:'drive',driven:'drive',phrasing:'phrase',articulation:'articulate',articulations:'articulate',polyrhythmic:'polyrhythm',polyrhythms:'polyrhythm',grooving:'groove',modulation:'modulate',modulators:'modulate'}[s]??s.replace(/(?:ingly|ing|s)$/,''))
const hash=v=>createHash('sha256').update(v).digest('hex')
const digest=v=>hash(JSON.stringify(v)).slice(0,24)
const validCard=/^cards\/[0-9]{4}-[a-z0-9-]+\.md$/i
function cardPath(base,row) {
 if(!validCard.test(row.card??''))return null
 const path=join(base,row.card)
 try {
  const stat=lstatSync(path)
  if(!stat.isFile()||stat.isSymbolicLink()||stat.size>1024*1024||dirname(realpathSync(path))!==realpathSync(join(base,'cards'))||realpathSync(join(base,'cards'))!==join(realpathSync(base),'cards'))return null
  return path
 } catch {return null}
}
function readCard(base,row) {
 const path=cardPath(base,row);if(!path)return null
 try {
  const body=readFileSync(path,'utf8')
  return {id:row.id,topic:row.topic,classification:'written-study',status:'not-verified-technique',reference:'conservatory-homework/'+row.card,sha256:hash(body),excerpt:body.slice(0,1400),source:String(row.source??'').slice(0,700)}
 } catch {return null}
}
function corpus(root) {
 const base=join(root,'conservatory-homework'), q=join(base,'queue.json')
 if(!existsSync(q))return {base,status:'missing',rows:[]}
 try {
  if(lstatSync(base).isSymbolicLink()||lstatSync(q).isSymbolicLink())throw Error('symlink not allowed')
  const rows=JSON.parse(readFileSync(q,'utf8'))
  if(!Array.isArray(rows)||new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('Malformed queue')
  return {base,status:'ready',rows:rows.filter(r=>r.status==='completed'&&/^HW\d+$/.test(r.id)&&roleMap[r.role]&&typeof r.topic==='string'&&cardPath(base,r))}
 } catch {return {base,status:'unavailable',rows:[]}}
}
function makeBrief(root,input,data) {
 const context=String(input.context??'').trim(), role=input.role, query=String(input.query??'').slice(0,4000), limit=input.limit??3
 if(!context||!roles.includes(role)||!Number.isInteger(limit)||limit<1||limit>10)throw Error('Valid context, role and limit required')
 const tags=terms(query), tokens=new Set(tags.map(canon)), {base,status,rows}=data
 const ranked=rows.filter(r=>roleMap[r.role]===role).map(r=>{
  const matches=terms(r.topic).filter(t=>tokens.has(canon(t))).length
  return {r,matches}
 }).filter(x=>x.matches>0).sort((a,b)=>b.matches-a.matches||a.r.id.localeCompare(b.r.id))
 const studies=[]
 for(const {r} of ranked){const c=readCard(base,r); if(c)studies.push(c); if(studies.length===limit)break}
 const verified=tags.length?recommend(root,{role,context,tags,limit}):[]
 const record={context,role,query,tags,studies:studies.map(({id,sha256})=>({id,sha256})),verified:verified.map(x=>x.id)}
 return {context,role,corpus:status,availableWritten:rows.filter(r=>roleMap[r.role]===role).length,traceId:digest(record),classification:'advisory-only; no mastery credit',studies,verified}
}
export function studyBrief(root=defaultRoot,input={}) {return makeBrief(root,input,corpus(root))}
export function rehearsalKnowledge(root,{song,section,score,cue}) {
 if(!score)return null
 const query=[section,cue,score.brief,...Object.values(score.setup??{}).filter(v=>typeof v==='string')].filter(Boolean).join(' ')
 const participants=['drums','bass','guitar','keys',...Object.keys(score.specialists??{}).filter(x=>['electronics','lead'].includes(x)),'producer']
 const data=corpus(root)
 return participants.map(role=>makeBrief(root,{role,context:song,query,limit:3},data))
}
export function studyCounts(root=defaultRoot) {
 const {status,rows}=corpus(root)
 return {corpus:status,roles:roles.map(role=>({role,written:rows.filter(r=>roleMap[r.role]===role).length}))}
}
export function publicKnowledge(briefs) {
 return briefs?.map(({context,role,corpus,availableWritten,traceId,studies,verified})=>({context,role,corpus,availableWritten,traceId,studies:studies.map(({id,topic,classification})=>({id,topic,classification})),verified:verified.map(({id,kind,scope,guard})=>({id,kind,scope,guard}))}))??[]
}
// Full creative roster is a read-only learning lens, not the four technical MIDI
// chairs or the optional specialists contract. Preserve legacy brief exactly.
export const learningRoster=Object.freeze([
 {name:'León',role:'drums',retentionRole:'drums'}, {name:'Luna',role:'bass',retentionRole:'bass'},
 {name:'Dante',role:'acoustic-guitar',retentionRole:'guitar'}, {name:'Boro',role:'keys',retentionRole:'keys'},
 {name:'Ruby',role:'ruby',retentionRole:'guitar',sharedOnly:true}, {name:'Storm',role:'storm',retentionRole:'guitar',sharedOnly:true},
 {name:'Berlin',role:'electronics',retentionRole:'electronics'}, {name:'Evo',role:'lead',retentionRole:'lead'},
 {name:'Producer',role:'producer',retentionRole:'producer'}
])
export function fullRosterLearning(root=defaultRoot,{song,section,score,cue}) {
 const context=String(song??'').trim();if(!context)throw Error('Song context required')
 const query=[section,cue,score?.brief,...Object.values(score?.setup??{}).filter(v=>typeof v==='string')].filter(Boolean).join(' ').slice(0,4000)
 const tags=terms(query)
 // The separate assessment dashboard has private cohort IDs; only public counts
 // are projected. Malformed written records must not stop a rehearsal.
 let recall
 try{recall=homeworkRecallDashboard(root)}catch{recall=null}
 const blank=()=>({attempted:0,pass:0,partial:0,fail:0,untested:0,open:0,scheduledCards:0,due:0,ready:0})
 const roster=learningRoster.map(r=>{
  const s=homeworkSearch(root,{role:r.role,query:query||'no-rehearsal-context',limit:3})
  const v=tags.length?recommend(root,{role:r.retentionRole,context,tags,limit:r.sharedOnly?30:5}).filter(x=>!r.sharedOnly||x.role==='band').slice(0,5):[]
  const written=s.availableWritten??0, coverage=s.corpus!=='ready'?'Written study corpus unavailable':written===0?'No individually assigned completed cards':`${written} individually assigned completed written cards; not verified mastery`
  return {name:r.name,role:r.role,legacyRetentionRole:r.retentionRole,individualVerificationSupported:!r.sharedOnly,corpus:s.corpus,written,coverage,
    studies:query?s.results.map(({id,topic,status})=>({id,topic,status})):[],
    verified:v.map(({id,kind,scope,guard,role})=>({id,kind,scope,guard,classification:role==='band'?'shared-band-verified':'individual-verified'})),
    manualWorkflow:publicManualWorkflow(root,r.role),
    writtenRecall:recall?{status:recall.status,...(recall.roleCounts[r.role]??blank())}:{status:'unavailable'}}
 })
 const writtenRecall=recall?{status:recall.status,attempted:recall.attempted,pass:recall.pass,partial:recall.partial,fail:recall.fail,untested:recall.untested,open:recall.open,scheduledCards:recall.cohort.length,due:recall.cohort.filter(r=>r.due).length,ready:recall.cohort.filter(r=>r.due&&r.promptReady).length}:{status:'unavailable'}
 return {classification:'advisory-only; written recall is not musical mastery',roster,writtenRecall}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 try { const input=JSON.parse(readFileSync(process.argv[2]==='-'?0:process.argv[2],'utf8'));console.log(JSON.stringify(studyBrief(defaultRoot,input),null,2)) }catch(e){console.error(e.message);process.exitCode=1}
}

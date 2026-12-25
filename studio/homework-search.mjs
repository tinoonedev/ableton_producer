// Standalone read-only advisory retrieval from completed private conservatory cards.
// This does not read or modify the verified lesson/retention ledger.
import { createHash } from 'node:crypto'
import { lstatSync, readFileSync, realpathSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const defaultRoot=fileURLToPath(new URL('../artist/learning',import.meta.url))
const normalize=v=>String(v??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim()
const roleNames={leon:'drums',drums:'drums',drummer:'drums',luna:'bass',simon:'bass',bass:'bass',dante:'acoustic-guitar',guitar:'acoustic-guitar','acoustic-guitar':'acoustic-guitar',ruby:'ruby','electric ruby':'ruby',storm:'storm','electric storm':'storm',boro:'keys',lucio:'keys',keys:'keys',keyboard:'keys',berlin:'electronics',nilo:'electronics',electronics:'electronics',evo:'lead',lead:'lead',ivo:'lead','producer/engineer':'producer',producer:'producer',engineer:'producer',band:'band'}
// Archived 'Dante' cards stay Dante; broader 'guitar' role is legacy Dante only.
const roleOf=v=>roleNames[normalize(v)]??null
const stop=new Set('a an the and or to for of in with on from at as by versus vs through into across using without between study lesson recall retrieve compared comparison existing actual written role musical music instrument player native source evidence contextual check current local test new use no not after before about how what why role'.split(' '))
const aliases={phrasing:'phrase',phrases:'phrase',motifs:'motif',melodies:'melody',melodic:'melody',articulations:'articulation',syncopated:'syncopation',syncopating:'syncopation',grooving:'groove',grooves:'groove',polyrhythms:'polyrhythm',polyrhythmic:'polyrhythm',modulators:'modulation',modulate:'modulation',samplers:'sampler',sampling:'sampler',hihats:'hihat',hihatswitch:'hihat',rolls:'roll',synthesizers:'synth',synthesizer:'synth',synths:'synth',vocals:'vocal',repeated:'repeat',repetitions:'repeat'}
const canon=t=>aliases[t]??t
const terms=s=>[...new Set((normalize(s).replace(/hi[\s-]+hat(s)?\b/g,'hihat').match(/[\p{L}\p{N}]+/gu)??[]).filter(t=>t.length>=2&&!stop.has(t)).map(canon))]
const hash=b=>createHash('sha256').update(b).digest('hex')
const plain=v=>typeof v==='string'&&v.trim()
function safeRead(base,row) {
 if(!/^cards\/[0-9]{4}-[a-z0-9-]+\.md$/i.test(row.card??'')||Number(row.card.slice(6,10))!==Number(row.id.slice(2)))return null
 const cards=join(base,'cards'), path=join(base,row.card)
 try {
  const stat=lstatSync(path);if(!stat.isFile()||stat.size>1024*1024||lstatSync(cards).isSymbolicLink()||dirname(realpathSync(path))!==realpathSync(cards)||realpathSync(cards)!==join(realpathSync(base),'cards'))return null
  const bytes=readFileSync(path), body=bytes.toString('utf8');if(!new RegExp('^#\\s*'+row.id+'\\b').test(body)||body.includes('\u0000')||body.includes('\uFFFD')||body.split('\n').slice(1).join('').trim().length<12)return null
  return {body,sha256:hash(bytes),path}
 }catch{return null}
}
function countBy(rows,k){const m=new Map();for(const r of rows)if(r&&typeof r==='object'&&plain(r[k]))m.set(r[k],(m.get(r[k])??0)+1);return m}
export function homeworkSearch(root=defaultRoot,input={}) {
 const role=roleOf(input.role), query=[input.query,...(Array.isArray(input.tags)?input.tags:[])].filter(plain).join(' ').trim(),limit=input.limit??5
 if(!role||!query||query.length>4000||!Number.isInteger(limit)||limit<1||limit>10)throw Error('Valid role, query/tags, limit 1–10 required')
 if(input.includeProducer!==undefined&&typeof input.includeProducer!=='boolean')throw Error('includeProducer must be boolean')
 const base=join(root,'conservatory-homework'), q=join(base,'queue.json');let rows
 try{if(lstatSync(base).isSymbolicLink()||!lstatSync(q).isFile())throw Error('Unsafe queue');rows=JSON.parse(readFileSync(q,'utf8'));if(!Array.isArray(rows))throw Error('Invalid queue')}catch{return {status:'WRITTEN_STUDY_NOT_VERIFIED',corpus:'unavailable',role,query,results:[]}}
 const ids=countBy(rows,'id'),paths=countBy(rows,'card'),tokens=new Set(terms(query)),matches=s=>terms(s).filter(t=>tokens.has(t))
 const results=[];let available=0,excluded=0
 for(const r of rows){
  if(!r||r.status!=='completed')continue
  const cardRole=roleOf(r.role);if(cardRole!==role&&!(input.includeProducer===true&&cardRole==='producer'))continue
  if(!/^HW\d+$/.test(r.id??'')||ids.get(r.id)!==1||paths.get(r.card)!==1||!plain(r.topic)||!plain(r.source)){excluded++;continue}
  const card=safeRead(base,r);if(!card){excluded++;continue}available++
  const topic=matches(r.topic), source=matches(r.source), focus=matches(r.focus), body=matches(card.body)
  const exactId=normalize(query)===normalize(r.id), exactTopic=normalize(query)===normalize(r.topic)
  const score= (exactId||exactTopic?10000:0)+10*topic.length+4*source.length+2*focus.length+body.length
  if(!exactId&&!exactTopic&&!topic.length&&!source.length&&new Set([...focus,...body]).size<2)continue
  const snippets=card.body.split(/\n+/).slice(1).filter(plain).map(line=>({line:line.trim(),n:matches(line).length})).sort((a,b)=>b.n-a.n)
  // Return one short local extract, not the complete card. Source and hash support an exact audit.
  const excerpt=(snippets[0]?.line??'').slice(0,420)
  results.push({id:r.id,topic:r.topic,role:r.role,stableRole:cardRole,sharedProducer:cardRole!==role,status:'WRITTEN_STUDY_NOT_VERIFIED',source:r.source.slice(0,1000),reference:'conservatory-homework/'+r.card,sha256:card.sha256,excerpt,limitations:'Completed written study only. Check actual instrument mapping, listening and application evidence independently; no verification or mastery credit.',score,matchedTerms:[...new Set([...topic,...source,...focus,...body])].sort()})
 }
 return {status:'WRITTEN_STUDY_NOT_VERIFIED',corpus:'ready',role,query,availableWritten:available,excludedMalformed:excluded,results:results.sort((a,b)=>b.score-a.score||Number(a.sharedProducer)-Number(b.sharedProducer)||a.id.localeCompare(b.id)).slice(0,limit)}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const input=JSON.parse(readFileSync(process.argv[2]==='-'?0:process.argv[2],'utf8'));console.log(JSON.stringify(homeworkSearch(defaultRoot,input),null,2))}catch(e){console.error(e.message);process.exitCode=1}
}

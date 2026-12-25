import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, symlinkSync, readdirSync, realpathSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { studyBrief, rehearsalKnowledge, publicKnowledge } from './study-memory.mjs'
import { propose, verify } from './learning.mjs'
import { dashboard, due } from './retention.mjs'
import { rehearsal } from './rehearsal.mjs'
import { roomState } from './forge/room.mjs'
function fixture(t) {
 const root=realpathSync(mkdtempSync(join(tmpdir(),'astro-study-test-')));t.after(()=>rmSync(root,{recursive:true,force:true}))
 const learning=join(root,'learning'), base=join(learning,'conservatory-homework');mkdirSync(join(base,'cards'),{recursive:true})
 const rows=[
  {id:'HW001',role:'Simón',topic:'Bass drive and repeated rearticulation',status:'completed',card:'cards/0001-bass.md',source:'Fixture source'},
  {id:'HW002',role:'Simón',topic:'Drive and chorus',status:'queued',card:'cards/0002-bass.md'},
  {id:'HW003',role:'León',topic:'Bass drive',status:'completed',card:'cards/0003-drums.md'},
  {id:'HW004',role:'Nilo',topic:'Bass drive modulation',status:'completed',card:'cards/0004-nilo.md'},
  {id:'HW005',role:'Evo',topic:'Bass drive restraint',status:'completed',card:'cards/0005-evo.md'},
  {id:'HW006',role:'Producer/engineer',topic:'Bass drive and vocal space',status:'completed',card:'cards/0006-producer.md'},
  {id:'HW007',role:'Simón',topic:'Bass drive traversal',status:'completed',card:'../secret.md'},
  {id:'HW008',role:'Simón',topic:'Bass drive symlink',status:'completed',card:'cards/0008-link.md'}
 ]
 for(const row of rows.slice(0,6))writeFileSync(join(base,row.card),'Synthetic written study '+row.topic)
 const secret=join(learning,'secret.md');writeFileSync(secret,'secret fixture');symlinkSync(secret,join(base,'cards/0008-link.md'));writeFileSync(join(base,'queue.json'),JSON.stringify(rows));return {root,learning,base}
}
test('role-specific completed cards only, stable trace, no queuing or path escape',t=>{
 const {learning,base}=fixture(t), input={context:'song-a',role:'bass',query:'bass drive chorus'}
 const b=studyBrief(learning,input);assert.equal(b.studies.length,1);assert.equal(b.availableWritten,1);assert.equal(b.studies[0].id,'HW001');assert.equal(b.studies[0].classification,'written-study');assert.equal(b.studies[0].status,'not-verified-technique');assert.equal(b.verified.length,0);assert.equal(b.traceId,studyBrief(learning,input).traceId);assert.notEqual(b.traceId,studyBrief(learning,{...input,context:'song-b'}).traceId)
 assert.equal(studyBrief(learning,{...input,query:'unrelated'}).studies.length,0)
 assert.deepEqual(readdirSync(learning).sort(),['conservatory-homework','secret.md'])
 writeFileSync(join(base,'cards/0001-bass.md'),'Changed source fixture')
 assert.notEqual(b.traceId,studyBrief(learning,input).traceId)
})
test('new roles receive scoped written cards and shared verified preferences',t=>{
 const {learning}=fixture(t)
 const e={type:'owner-approval',context:'song-a',reference:'fixture',observer:'Tino',observation:'Synthetic only'}
 const lesson=propose(learning,{role:'band',kind:'preference',scope:'Fixture',tags:['drive'],cue:'Fixture',action:'Fixture',guard:'Protect vocals',evidence:[e]})
 verify(learning,lesson.id,{reviewer:'Fixture',evidence:[e]})
 const b=rehearsalKnowledge(learning,{song:'song-a',score:{brief:'Bass drive',specialists:{electronics:null,lead:null}}})
 assert.equal(b.length,7);assert.equal(b.find(x=>x.role==='electronics').studies[0].id,'HW004');assert.equal(b.find(x=>x.role==='lead').studies[0].id,'HW005');assert.equal(b.find(x=>x.role==='producer').studies[0].id,'HW006');assert.ok(b.every(x=>x.verified[0].id===lesson.id))
 assert.equal(dashboard(learning).length,7); assert.equal(due(learning,Date.now()+86400001).length,7)
 const pub=publicKnowledge(b);assert.ok(pub.every(x=>x.studies.every(s=>!('excerpt'in s)&&!('reference'in s)&&!('source'in s))))
})
test('rehearsal entry point returns relevant study brief without modifying score; room omits private sources',t=>{
 const {root}=fixture(t)
 const s=rehearsal('test-song',{start:JSON.stringify({brief:'Bass drive while protecting vocals',bpm:100,bars:4,specialists:['electronics','lead']})},root)
 assert.equal(s.knowledgeBrief.length,7);assert.equal(s.knowledgeBrief.find(x=>x.role==='bass').studies[0].id,'HW001')
 assert.equal('knowledgeBrief' in s.score,false);assert.deepEqual(s.score.players,{})
 const room=roomState('test-song',undefined,root);assert.equal(room.studyBrief.length,7);assert.equal(room.studyBrief.find(x=>x.role==='bass').studies[0].id,'HW001')
 assert.ok(!JSON.stringify(room.studyBrief).includes('Synthetic written study'))
})
test('missing or malformed study corpus does not pretend available knowledge or block rehearsal',t=>{
 const {root,learning,base}=fixture(t)
 writeFileSync(join(base,'queue.json'),'{bad')
 assert.equal(studyBrief(learning,{context:'x',role:'bass',query:'bass'}).corpus,'unavailable')
 assert.equal(studyBrief(join(root,'other'),{context:'x',role:'bass',query:'bass'}).corpus,'missing')
 assert.equal(rehearsal('song-a',{start:JSON.stringify({brief:'Bass drive',bpm:100,bars:4})},root).knowledgeBrief[0].corpus,'unavailable')
})

test('new display aliases retrieve existing historical and newly named card roles without loss',t=>{
 const {learning,base}=fixture(t)
 const q=JSON.parse(readFileSync(join(base,'queue.json'),'utf8'))
 for(const [id,role] of [['HW009','Luna'],['HW010','Boro'],['HW011','Berlin']]){
  const card='cards/'+id.slice(2).padStart(4,'0')+'-alias.md'
  q.push({id,role,topic:'Bass drive alias',status:'completed',card})
  writeFileSync(join(base,card),'Synthetic alias study')
 }
 writeFileSync(join(base,'queue.json'),JSON.stringify(q))
 assert.equal(studyBrief(learning,{context:'x',role:'bass',query:'bass drive'}).availableWritten,2)
 assert.equal(studyBrief(learning,{context:'x',role:'keys',query:'bass drive'}).availableWritten,1)
 assert.equal(studyBrief(learning,{context:'x',role:'electronics',query:'bass drive'}).availableWritten,2)
})

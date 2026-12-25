import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { propose, verify, retire, list } from './learning.mjs'
import { due, dashboard, recommend, issue, player, retrieve, assess, recover, run } from './retention.mjs'
const DAY=86400000
function fixture(t) {
  const root=mkdtempSync(join(tmpdir(),'astro-retention-'));t.after(()=>rmSync(root,{recursive:true,force:true}))
  const ev=(type,context='song-a')=>({type,context,reference:'synthetic only',observer:'Fixture',observation:'Synthetic evidence, never actual listening'})
  const base={role:'bass',kind:'technique',scope:'Test only',tags:['chorus','drive'],cue:'Build energy',action:'Develop continuous sixteenth-note motion',guard:'Protect vocal space',evidence:[ev('hypothesis')]}
  const cmp=context=>({context,baseline:'r1',candidate:'r2',passage:'1–4',verdict:'improved',matchedLevel:true,protectedIntact:true,observation:'Fixture'})
  function lesson(overrides={},transferable=true) {
    const p=propose(root,{...base,...overrides});return verify(root,p.id,{reviewer:'Fixture',transferable,evidence:[ev('listening'),...(transferable?[ev('listening','song-b')]:[])],comparisons:[cmp('song-a'),...(transferable?[cmp('song-b')]:[])]})
  }
  return {root,ev,base,lesson}
}
function open(root,l,now,overrides={}) {return issue(root,{lessonId:l.id,role:'bass',context:'song-c',prompt:'Write a contrasting chorus in D minor.',blind:true,host:'Fixture',...overrides},now)}
function recall(root,c,now,tags=['chorus']) {const tr=retrieve(root,{challengeId:c.id,role:c.role,context:c.context,tags},now);return assess(root,c.id,{reviewer:'Fixture',observation:'Synthetic trace',traceId:tr.traceId},now)}
function transfer(root,c,now,overrides={}) {return assess(root,c.id,{reviewer:'Fixture',observation:'Synthetic comparison',evidence:{type:'listening',context:c.context,observer:'Fixture',reference:'fixture',observation:'Synthetic only'},comparison:{baseline:c.baseline,candidate:'r2',passage:c.passage,verdict:'improved',matchedLevel:true,protectedIntact:true,...overrides}},now)}
test('empty ledger is untested, not a fictional score; dashboard does not write',t=>{
  const {root}=fixture(t);assert.equal(due(root).length,0);assert.equal(dashboard(root).length,7);assert.deepEqual(dashboard(root)[0].recall,{pass:0,fail:0,untested:0});assert.deepEqual(readdirSync(root),[])
})
test('recover deduplicates proposals and never promotes historical claims',t=>{
  const {root,base}=fixture(t);assert.deepEqual(recover(root,[base,base])[0],recover(root,[base])[0]);assert.equal(list(root).length,1);assert.equal(list(root)[0].status,'proposed');assert.equal(recommend(root,{role:'bass',context:'song-a',tags:['drive']}).length,0);assert.equal(due(root,Date.now()+100*DAY).length,0)
})
test('scoped, retired and unrelated lessons are excluded from retrieval; guards retained',t=>{
  const {root,lesson,ev}=fixture(t), narrow=lesson({},false), general=lesson({cue:'Another cue'});
  assert.deepEqual(recommend(root,{role:'bass',context:'song-c',tags:['drive']}).map(x=>x.id),[general.id]);assert.equal(recommend(root,{role:'bass',context:'SONG-A',tags:['drive']}).length,2);assert.equal(recommend(root,{role:'keys',context:'song-a',tags:['drive']}).length,0);assert.equal(recommend(root,{role:'bass',context:'song-a',tags:['drive']})[0].guard,'Protect vocal space');retire(root,general.id,{reason:'Fixture',evidence:[ev('measurement')]});assert.deepEqual(recommend(root,{role:'bass',context:'song-a',tags:['drive']}).map(x=>x.id),[narrow.id])
})
test('blind recall is scheduled, trace-backed, immutable and resumes after restart',t=>{
  const {root,lesson}=fixture(t), l=lesson(), verified=Date.parse(l.verification.recordedAt), now=verified+DAY;
  assert.equal(due(root,now-1).length,0);assert.equal(due(root,now)[0].kind,'recall');
  assert.throws(()=>open(root,l,now,{blind:false}),/attest/);assert.throws(()=>open(root,l,now,{prompt:l.action}),/reveals/);
  const c=open(root,l,now);assert.equal(due(root,now).length,0);assert.throws(()=>open(root,l,now),/open/);assert.deepEqual(Object.keys(player(root,c.id)),['challengeId','role','context','prompt']);
  const tr=retrieve(root,{role:'bass',context:'song-c',tags:['drive']},now);assert.throws(()=>assess(root,c.id,{reviewer:'Fixture',observation:'No challenge',traceId:tr.traceId},now),/belong/);
  assert.equal(recall(root,c,now).outcome,'pass');assert.throws(()=>recall(root,c,now),/Invalid challenge/);assert.throws(()=>player(root,c.id),/closed/);
  assert.equal(due(root,now+2*DAY-1).length,0);assert.equal(due(root,now+2*DAY)[0].kind,'transfer');assert.equal(dashboard(root,now)[1].recall.pass,1);assert.equal(run(['dashboard'],root)[1].recall.pass,1)
})
test('failed retrieval schedules reinforcement rather than increasing mastery',t=>{
  const {root,lesson}=fixture(t), l=lesson(), now=Date.parse(l.verification.recordedAt)+DAY,c=open(root,l,now);
  assert.equal(recall(root,c,now,['unrelated']).outcome,'fail');assert.equal(due(root,now+3599999).length,0);assert.equal(due(root,now+3600000)[0].stage,0);assert.equal(dashboard(root,now)[1].recall.fail,1)
})
test('transfer requires new context, distinct baseline, matched-level listening and protected material',t=>{
  const {root,lesson}=fixture(t), l=lesson(), now=Date.parse(l.verification.recordedAt)+DAY;recall(root,open(root,l,now),now);const later=now+2*DAY, opts={independent:true,baseline:'r1',passage:'5–8'};
  assert.throws(()=>open(root,l,later,{...opts,context:'song-a'}),/independent/);assert.throws(()=>open(root,l,later,{...opts,independent:false}),/independent/);
  const c=open(root,l,later,opts);assert.throws(()=>assess(root,c.id,{reviewer:'Fixture',observation:'No audio',comparison:{baseline:'r1',candidate:'r2',passage:'5–8',verdict:'improved'},evidence:{type:'measurement'}},later),/listening/);assert.throws(()=>transfer(root,c,later,{candidate:'r1'}),/baseline/);assert.equal(transfer(root,c,later,{protectedIntact:false}).outcome,'fail');assert.equal(dashboard(root,later)[1].transfer.fail,1)
})
test('unmatched listening is untested and never counts as a pass',t=>{
  const {root,lesson}=fixture(t),l=lesson(),now=Date.parse(l.verification.recordedAt)+DAY;recall(root,open(root,l,now),now);const later=now+2*DAY,c=open(root,l,later,{independent:true,baseline:'r1',passage:'5–8'});assert.equal(transfer(root,c,later,{matchedLevel:false}).outcome,'untested');assert.equal(dashboard(root,later)[1].transfer.untested,1);assert.equal(due(root,later+DAY)[0].stage,1)
})
test('shared lessons track each musician independently; retired lessons leave due queue',t=>{
  const {root,lesson,ev}=fixture(t),l=lesson({role:'band'}),now=Date.parse(l.verification.recordedAt)+DAY;assert.equal(due(root,now).length,7);const c=open(root,l,now);recall(root,c,now);assert.equal(due(root,now).length,6);assert.equal(dashboard(root,now)[0].recall.pass,0);retire(root,l.id,{reason:'Fixture',evidence:[ev('measurement')]});assert.equal(due(root,now).length,0)
})
test('missing audio can close a challenge as untested without touching verified lesson bytes',t=>{
  const {root,lesson}=fixture(t),l=lesson(),now=Date.parse(l.verification.recordedAt)+DAY,c=open(root,l,now);const before=readFileSync(join(root,'events',l.id+'.verified.json'));assert.equal(assess(root,c.id,{untested:true,reviewer:'Fixture',observation:'No actual render'},now).outcome,'untested');assert.deepEqual(readFileSync(join(root,'events',l.id+'.verified.json')),before);assert.equal(due(root,now+DAY)[0].stage,0);assert.throws(()=>player(root,'../../secret'),/Invalid ID/)
})
test('a blind challenge cannot cherry-pick multiple retrieval attempts',t=>{
  const {root,lesson}=fixture(t),l=lesson(),now=Date.parse(l.verification.recordedAt)+DAY,c=open(root,l,now);
  const input={role:'bass',context:'song-c',challengeId:c.id,tags:['unrelated']};const tr=retrieve(root,input,now);
  assert.throws(()=>retrieve(root,{...input,tags:['drive']},now),/already recorded/);
  assert.equal(assess(root,c.id,{reviewer:'Fixture',observation:'First attempt',traceId:tr.traceId},now).outcome,'fail')
})
test('natural compound tags retrieve conservative music anchors while exact matches rank first',t=>{
  const {root,lesson,base}=fixture(t), target=lesson({role:'band',tags:['arrangement','ensemble','motif','verse','vocals']}), exact=lesson({role:'electronics',tags:['sampler']}), narrow=lesson({role:'electronics',tags:['vocal','motif'],cue:'Narrow'},false), wrong=lesson({role:'keys',tags:['arrangement']});
  propose(root,{...base,role:'electronics',tags:['electronic textures'],cue:'Unverified'});
  const query={role:'electronics',context:'song-c',tags:['electronic textures','arrangement restraint','vocal space','motif variation','section transitions','sampler']};
  const result=recommend(root,query);assert.deepEqual(result.map(x=>x.id),[exact.id,target.id]);assert.equal(result[0].exactMatches,1);assert.equal(result[1].expandedMatches,3);
  assert.deepEqual(recommend(root,{...query,tags:['section space','texture variation','manual transition','travel']}),[]);
  assert.equal(recommend(root,{...query,context:'song-a'}).some(x=>x.id===narrow.id),true);assert.equal(result.some(x=>x.id===wrong.id),false);
  assert.deepEqual(recommend(root,{...query,tags:['vocal space','vocal-space','VOCALS','motifs']} ).find(x=>x.id===target.id).matches,2);
})
test('expanded lookup after a closed failed recall preserves exact query and immutable failed assessment',t=>{
  const {root,lesson}=fixture(t), l=lesson({role:'band',tags:['arrangement','motif','vocals']}),now=Date.parse(l.verification.recordedAt)+DAY,c=open(root,l,now,{role:'electronics'});
  const query={role:'electronics',context:'song-c',challengeId:c.id,tags:['unrelated space']}, tr=retrieve(root,query,now);
  assert.equal(assess(root,c.id,{reviewer:'Fixture',observation:'First failed attempt',traceId:tr.traceId},now).outcome,'fail');
  const assessment=join(root,'retention',c.id+'.assessment.json'), trace=join(root,'retention',tr.traceId+'.trace.json'), before=[readFileSync(assessment),readFileSync(trace)];
  const next={...query,tags:['vocal space','motif variation']};assert.equal(recommend(root,next)[0].id,l.id);assert.throws(()=>retrieve(root,next,now),/Invalid challenge/);
  assert.deepEqual([readFileSync(assessment),readFileSync(trace)],before);assert.deepEqual(JSON.parse(before[1]).tags,query.tags);
})

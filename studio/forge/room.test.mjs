import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, realpathSync, existsSync, mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { serve } from './server.mjs'
import { run } from '../cli.mjs'
import { roomState, roomIndex, startRoom, chairs } from './room.mjs'
import {propose,verify} from '../learning.mjs'
import {issue,attempt,record} from '../homework-recall.mjs'
function fixture(t){const root=realpathSync(mkdtempSync(join(tmpdir(),'astro-room-')));t.after(()=>rmSync(root,{recursive:true,force:true}));return root}
test('room uses fixed rig, shares the real existing rehearsal, and does not fake agent replies',t=>{
 const root=fixture(t),empty=roomState('practice',undefined,root)
 assert.equal(empty.brief,null); assert.equal(existsSync(join(root,'rehearsals')),false)
 const setup={style:'Psychedelic rock',key:'A Dorian',feel:'Behind the beat',form:'Verse into chorus',intensity:'Build',focus:'Bass phrasing and kick interplay',chords:'Am7 – D9',objective:'Leave space for the phrase'}
 const s=startRoom({song:'practice',brief:'Verse into chorus',bpm:95,bars:8,setup},root)
 assert.equal(s.setup.style,setup.style); assert.match(s.brief,/A Dorian/);assert.equal(s.setup.chords,setup.chords)
 assert.deepEqual(s.players.map(p=>p.instrument),chairs.map(c=>c.instrument))
 assert.match(s.brief,/Guitar Rig 7 Pro/);assert.equal(s.exchange.length,0);assert.equal(s.players.every(p=>p.status==='waiting'),true)
 assert.deepEqual(roomIndex(root),['practice'])
 const post={version:s.version,from:'drums',to:'bass',tick:0,message:'Synthetic example',part:[[0,120,36,95]],gesture:'Kick'}
 run('rehearsal','practice',null,['--post',JSON.stringify(post)],root)
 const next=roomState('practice',undefined,root)
 assert.equal(next.setup.style,setup.style); assert.equal(next.setup.key,setup.key); assert.equal(next.players[0].status,'draft');assert.deepEqual(next.players[0].draft,post.part);assert.equal(next.exchange[0][3],'Synthetic example')
 assert.throws(()=>startRoom({song:'practice',brief:'Do not overwrite',bpm:100,bars:4},root),/Resume/)
 assert.throws(()=>roomState('../bad',undefined,root),/Invalid/)
})
test('room server exposes only authorized loopback assets, read-only state and explicit room start',async t=>{
 const root=fixture(t),{server,url}=await serve(root);t.after(()=>server.close())
 const get=p=>fetch(url+p), post=(body,origin=new URL(url).origin)=>fetch(url+'room-start',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)})
 const html=await (await get('room.html')).text();assert.match(html,/Rehearsal Room/);assert.match(html,/Start metronome/);assert.match(html,/retention-progress/);assert.match(html,/study-brief/)
 assert.equal((await get('room-ui.js')).status,200);assert.match(html,/New practice/);assert.equal((await (await get('room-config')).json()).version,2)
 assert.deepEqual(await (await get('room-index')).json(),[])
 const data={song:'roomdemo',brief:'Synthetic rehearsal',bpm:90,bars:4}
 assert.equal((await post(data,'https://example.org')).status,403)
 assert.equal((await post({...data,bars:33})).status,400)
 assert.equal((await post({...data,setup:{style:123}})).status,400)
 assert.equal((await post({...data,setup:{instrument:'Other instrument'}})).status,400)
 assert.equal((await post(data)).status,201)
 const s=await (await get('room-state?song=roomdemo')).json();assert.equal(s.bars,4);assert.equal(s.players.length,4);assert.equal(s.retention.length,7);assert.equal(s.studyProgress.roles.length,7)
 assert.equal((await get('room-state?song=..%2fsecret')).status,400)
 assert.equal((await get('room.html/../../AGENTS.md')).status,403)
 assert.equal((await post(data)).status,400)
})

test('full creative learning roster via actual CLI and room endpoint preserves technical players and private evidence',async t=>{
 const root=fixture(t),learning=join(root,'learning'),base=join(learning,'conservatory-homework');mkdirSync(join(base,'cards'),{recursive:true});mkdirSync(join(base,'recall-challenges'));
 const rows=[{id:'HW201',role:'Dante',topic:'Guitar chord control',source:'private-source-SECRET',status:'completed',card:'cards/0201-test.md'},{id:'HW202',role:'Ruby',topic:'Guitar melody',source:'private-source-SECRET',status:'completed',card:'cards/0202-test.md'}];for(const r of rows)writeFileSync(join(base,r.card),`# ${r.id} — ${r.topic}\nWritten guidance body SECRET; not verified playback.`);const q=join(base,'queue.json');writeFileSync(q,JSON.stringify(rows));const queueBefore=readFileSync(q);
 writeFileSync(join(base,'recall-challenges/HW201-player.md'),'# HW201 blind\n\nHow do you preserve a changing chord window?\n\nIndependent answer.');writeFileSync(join(base,'recall-challenges/HW201-evaluator.md'),'# HW201 evaluator only\n\nReview separate actual input and audio behavior; hidden rubric SECRET.');
 const c=issue(learning,{lessonId:'HW201',context:'song-a',host:'Host',blind:true,newScenario:true});attempt(learning,c.id,{player:'Player',answer:'PRIVATE-INITIAL-ANSWER',query:'guitar chord',independent:true,evaluatorUnseen:true});record(learning,c.id,{outcome:'partial',reviewer:'Reviewer',criteria:'PRIVATE-CRITERIA',correction:'PRIVATE-CORRECTION',independentReview:true});
 const e={type:'owner-approval',context:'practice',reference:'PRIVATE-REFERENCE',observer:'Tino',observation:'Synthetic only'};
 const shared=propose(learning,{role:'band',kind:'preference',scope:'Fixture',tags:['guitar'],cue:'Fixture shared',action:'Preserve space',guard:'Protect vocals',evidence:[e]});verify(learning,shared.id,{reviewer:'Fixture',evidence:[e]});
 const individual=propose(learning,{role:'guitar',kind:'preference',scope:'Fixture',tags:['guitar'],cue:'Fixture Dante',action:'Specific guitar control',guard:'Protect notes',evidence:[e]});verify(learning,individual.id,{reviewer:'Fixture',evidence:[e]});
 const state=run('rehearsal','practice',null,['--start',JSON.stringify({brief:'Guitar chord melody',bpm:100,bars:4})],root);assert.equal(state.knowledgeBrief.length,5);assert.deepEqual(state.score.players,{});assert.equal('fullLearning'in state.score,false);
 const {server,url}=await serve(root);t.after(()=>server.close());const body=await(await fetch(url+'room-state?song=practice')).json();assert.equal(body.players.length,4);assert.equal(body.studyProgress.roles.length,7);assert.equal(body.fullLearning.roster.length,9);assert.deepEqual(body.fullLearning,state.fullLearning);const roster=Object.fromEntries(body.fullLearning.roster.map(x=>[x.name,x]));
 assert.equal(roster.Dante.written,1);assert.equal(roster.Ruby.written,1);assert.equal(roster.Storm.written,0);assert.equal(roster.Ruby.studies[0].id,'HW202');assert.equal(roster.Dante.studies[0].id,'HW201');assert.deepEqual(roster.Ruby.verified.map(x=>x.id),[shared.id]);assert.deepEqual(roster.Storm.verified.map(x=>x.id),[shared.id]);assert.equal(roster.Ruby.verified[0].classification,'shared-band-verified');assert.ok(roster.Dante.verified.some(x=>x.id===individual.id&&x.classification==='individual-verified'));assert.equal(roster.Dante.legacyRetentionRole,'guitar');assert.equal(roster.Dante.writtenRecall.partial,1);assert.equal(body.fullLearning.writtenRecall.attempted,1);assert.equal(roster.Storm.writtenRecall.attempted,0);
 const publicJson=JSON.stringify(body.fullLearning);for(const secret of ['private-source-SECRET','body SECRET','PRIVATE-INITIAL-ANSWER','PRIVATE-CRITERIA','PRIVATE-CORRECTION','PRIVATE-REFERENCE','cardSha256','promptSha256','evaluatorSha256','\"reference\":','\"excerpt\":','\"sha256\":','evaluatorFile'])assert.ok(!publicJson.includes(secret),secret);
 const snapshot=JSON.stringify(readdirSync(join(learning,'homework-recall')).sort());const readAgain=run('rehearsal','practice',null,[],root);assert.equal(readAgain.version,state.version);assert.deepEqual(readAgain.score,state.score);assert.deepEqual(readFileSync(q),queueBefore);assert.equal(JSON.stringify(readdirSync(join(learning,'homework-recall')).sort()),snapshot)
})

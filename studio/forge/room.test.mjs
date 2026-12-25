import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, realpathSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { serve } from './server.mjs'
import { run } from '../cli.mjs'
import { roomState, roomIndex, startRoom, chairs } from './room.mjs'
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

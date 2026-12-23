import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, realpathSync, rmSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { run } from './cli.mjs'

function setup(t) {
  const root=realpathSync(mkdtempSync(join(tmpdir(),'room-')))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const room=(...args)=>run('rehearsal','song',null,args,root)
  const post=(version,from,to,message,extra={})=>room('--post',JSON.stringify({version,from,to,tick:0,message,...extra}))
  return {room,post,root}
}

test('five participants review, revise, keep rests and resume a verified pass without transferring files',t=>{
  const {room,post,root}=setup(t)
  const start=room('--start',JSON.stringify({brief:'Fixture',bpm:100,bars:1,locked:['bass'],rests:[[3000,3840]],anchors:[[0,'bass',36]]}))
  const first=post(start.version,'producer','drums','Keep the opening clear')
  assert.throws(()=>post(start.version,'drums','bass','Old review'),/Stale/)
  assert.throws(()=>room('--commit',first.version),/permanent|players|band/)
  post(first.version,'drums','bass','Join my kick',{gesture:'Kick',part:[[0,80,36,100]]})
  post(room().version,'bass','guitar','Answer my release',{gesture:'Pluck',part:[[0,800,36,75]]})
  assert.throws(()=>post(room().version,'bass','producer','Move bass',{gesture:'Late',part:[]}),/locked/)
  post(room().version,'guitar','keys','This is my answer',{gesture:'Brush',part:[[900,2100,64,55]]})
  const all=post(room().version,'keys','guitar','Cut sooner',{gesture:'Rest',part:[],keys:{lesson:'Space',vocabulary:[]}})
  assert.deepEqual(all.review.sharedAttacks,[[0,'drums','bass']])
  assert.deepEqual(all.review.silent,['keys'])
  assert.throws(()=>post(all.version,'guitar','keys','Too long',{gesture:'Hold',part:[[900,3001,64,55]]}),/rest/)
  const answer=post(all.version,'guitar','keys','Shortened',{gesture:'Damp',part:[[900,1600,64,55]]})
  assert.deepEqual(answer.review.changed,['guitar'])
  assert.throws(()=>room('--commit',all.version),/Stale/)
  const saved=room('--commit',answer.version)
  assert.equal(saved.status,'proposal')
  assert.equal(room().takes.length,8)
  assert.equal(room().score.players.guitar.draft[0][1],1600)
  assert.equal(room().previousExchange.length,6)
  assert.throws(()=>room('--commit',answer.version),/Stale/)
  const original=room('--take','band-r01-A-guitar')
  assert.equal(original.notes.tracks[0].notes[0].duration,1200)
  assert.equal(room('--take','band-r01-B-guitar').notes.tracks[0].notes[0].duration,700)
  assert.deepEqual(run('band','song',null,[],root).score.players.keys.draft,[])
})

test('new rounds begin with the previous replies and keep the exact approved anchors',t=>{
  const {room,post,root}=setup(t)
  const example=new URL('./keys-example.json',import.meta.url).pathname
  run('band','song',null,['--request',example],root)
  const q=JSON.parse(readFileSync(example))
  assert.deepEqual(room().score.players.keys.draft,q.players.keys.reply)
  for(const [from,to] of [['producer','drums'],['drums','bass'],['bass','keys'],['guitar','producer'],['keys','producer']])
    post(room().version,from,to,'Fixture review')
  const next=room('--commit',room().version)
  assert.equal(next.revision,'r02')
  assert.deepEqual(next.score.anchors,q.anchors)
  assert.equal(next.history.length,2)
})

test('a player can start from a generated take by ID, with role and clock checks',t=>{
  const {room,post,root}=setup(t)
  run('guitar','song',null,['--request',new URL('./guitar-example.json',import.meta.url).pathname],root)
  const {version}=room('--start',JSON.stringify({brief:'Synthetic reply',bpm:110,bars:8}))
  const edit={gesture:'Pick',use:'guitar-r01-answer'}
  assert.throws(()=>post(version,'bass','producer','Take',edit),/own take/)
  const state=post(version,'guitar','producer','Keep this answer',edit)
  const notes=room('--take',edit.use).notes.tracks[0].notes
  assert.deepEqual(state.score.players.guitar.draft,notes.map(n=>[n.tick,n.tick+n.duration,n.pitch,n.velocity]))
  run('keys','song',null,['--request',new URL('./keys-song-example.json',import.meta.url).pathname],root)
  assert.throws(()=>post(state.version,'keys','guitar','Wrong clock',{gesture:'Roll',use:'keys-r01-keys'}),/clock/)
  assert.equal(room().version,state.version)
})

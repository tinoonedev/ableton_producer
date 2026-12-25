import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, realpathSync, rmSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { run } from './cli.mjs'
import { specialistDetails, inviteSpecialists } from './specialists.mjs'
import { propose, get } from './learning.mjs'

test('six-member rehearsal metadata supports silent specialists, existing-source handoffs and peer review',t=>{
  const root=realpathSync(mkdtempSync(join(tmpdir(),'specialists-')))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const room=(...args)=>run('rehearsal','metadata-room',null,args,root)
  room('--start',JSON.stringify({brief:'Metadata-only setup',bpm:100,bars:1,specialists:['electronics']}))
  const post=(from,to,extra={})=>room('--post',JSON.stringify({version:room().version,from,to,tick:0,message:'Review arrangement and routing',...extra}))
  assert.equal(room().specialistRoster.electronics.name,'Berlin')
  assert.equal(room().specialistRoster.lead.name,'Evo')
  post('producer','lead')
  assert.ok(room().review.missingParts.includes('lead'))
  assert.throws(()=>post('electronics','drums',{part:[],gesture:'Invalid score edit'}),/Only a player/)
  const rest={status:'rest',gesture:'Sit out',lesson:'Respect space'}
  post('electronics','drums',{specialist:rest})
  const existing={status:'existing',gesture:'Review previously approved source',lesson:'Check routing',source:{reference:'<existing reference>',passage:'1:1'},handoff:{platform:'Ableton',instrument:'Monark',preset:'<saved preset>',channel:2,routing:'Lead',notes:'Verify source and output'}}
  post('lead','guitar',{specialist:existing})
  for(const [role,to] of [['drums','bass'],['bass','guitar'],['guitar','keys']])
    post(role,to,{part:[],gesture:'Deliberate rest'})
  post('keys','lead',{part:[],gesture:'Rest',keys:{lesson:'Space',vocabulary:[]}})
  assert.deepEqual(room().review.missingParts,[])
  assert.deepEqual(room().review.missingVoices,[])
  assert.ok(room().review.silent.includes('electronics'))
  const committed=room('--commit',room().version)
  assert.deepEqual(committed.roles,['drums','bass','guitar','keys'])
  assert.deepEqual(committed.score.specialists,{electronics:rest,lead:existing})
  assert.deepEqual(committed.history[0].specialists,committed.score.specialists)
  assert.equal(readdirSync(committed.folder).filter(f=>/\.(mid|wav)$/.test(f)).length,0)
  assert.deepEqual(room().score.specialists,committed.score.specialists)
})

test('specialist validation rejects invented roles, invalid metadata and missing source handoff',()=>{
  assert.throws(()=>inviteSpecialists(['unknown']),/Unknown/)
  assert.throws(()=>inviteSpecialists(['lead','lead']),/duplicate/)
  assert.throws(()=>specialistDetails('lead',{status:'existing',gesture:'Test',lesson:'Test'}),/Reference existing/)
  assert.throws(()=>specialistDetails('electronics',{status:'rest',gesture:'Test',lesson:'Test',source:{}}),/Rest needs no/)
})

test('specialist lessons are accepted as proposals, not silently verified',t=>{
  const root=realpathSync(mkdtempSync(join(tmpdir(),'specialists-learning-')))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  for(const role of ['electronics','lead']){
    const result=propose(root,{role,kind:'instrument',scope:'Routing study',tags:['routing'],cue:'Handoff',action:'Check instrument mapping',guard:'Do not change source',evidence:[{type:'hypothesis',context:'Routing study',reference:'Metadata fixture',observer:'Test',observation:'Unverified hypothesis'}]})
    assert.equal(result.status,'proposed')
    assert.equal(get(root,result.id).role,role)
  }
})

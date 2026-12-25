import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { propose,verify,retire,list,brief,run } from './learning.mjs'
const fixture=(t)=>{
  const root=mkdtempSync(join(tmpdir(),'astro-learning-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const e=(type,context='fixture')=>({type,context,reference:'synthetic example only',observer:'Fixture reviewer',observation:'Synthetic evidence, not listening'})
  const p={role:'drums',kind:'technique',scope:'Only on sparse verses',tags:['verse','groove'],cue:'Gap',action:'Compare attack and decay',guard:'Preserve deliberate rests',evidence:[e('hypothesis')]}
  const c=(context='fixture')=>({context,baseline:'r01',candidate:'r02',passage:'bar 1',verdict:'improved',matchedLevel:true,protectedIntact:true,observation:'Simulated comparison'})
  return {root,e,p,c}
}
test('proposals are deduplicated and never retrieved as verified lessons',t=>{
  const {root,p}=fixture(t), a=propose(root,p)
  assert.equal(a.id,propose(root,p).id); assert.equal(list(root).length,1)
  assert.deepEqual(brief(root,'drums',['verse']),[])
  assert.equal(run(['show',a.id],root).status,'proposed')
})
test('measurement or regression cannot promote; original bytes remain intact',t=>{
  const {root,e,p,c}=fixture(t), {id}=propose(root,p), dir=join(root,'events')
  const file=join(dir,id+'.proposed.json'), prior=readFileSync(file)
  assert.throws(()=>verify(root,id,{reviewer:'fixture',evidence:[e('measurement')],comparisons:[c()]}),/Actual listening/)
  assert.throws(()=>verify(root,id,{reviewer:'fixture',evidence:[e('listening')],comparisons:[{...c(),protectedIntact:false}]}),/protected material/)
  assert.deepEqual(readFileSync(file),prior); assert.equal(readdirSync(dir).length,1)
})
test('a transferable lesson needs two contexts, retrieves by role and tag, and retires without deletion',t=>{
  const {root,e,p,c}=fixture(t), {id}=propose(root,p)
  const v={reviewer:'fixture',evidence:[e('listening')],comparisons:[c()],transferable:true}
  assert.throws(()=>verify(root,id,v),/two independent/)
  verify(root,id,{...v,evidence:[e('listening'),e('listening','other')],comparisons:[c(),c('other')]})
  assert.equal(brief(root,'drums',['verse'])[0].id,id)
  assert.equal(brief(root,'bass',['verse']).length,0)
  assert.equal(brief(root,'drums',['chorus']).length,0)
  assert.throws(()=>verify(root,id,v),/Only an unverified/)
  retire(root,id,{reason:'Fixture reversal',evidence:[e('measurement')]})
  assert.equal(list(root)[0].status,'retired'); assert.equal(brief(root,'drums',['verse']).length,0)
  assert.equal(readdirSync(join(root,'events')).length,3)
})
test('interplay, instrument and owner preference have distinct gates',t=>{
  const {root,e,p,c}=fixture(t), v={reviewer:'fixture',evidence:[e('listening')],comparisons:[c()]}
  let a=propose(root,{...p,kind:'interplay'}); assert.throws(()=>verify(root,a.id,v),/peer exchange/)
  verify(root,a.id,{...v,evidence:[...v.evidence,e('peer-review')]})
  a=propose(root,{...p,kind:'instrument'}); assert.throws(()=>verify(root,a.id,v),/Exact instrument/)
  verify(root,a.id,{...v,instrumentProfile:'Synthetic kit v1 mapping and routing'})
  a=propose(root,{...p,kind:'preference'}); assert.throws(()=>verify(root,a.id,v),/explicit Tino approval/)
  verify(root,a.id,{reviewer:'fixture',evidence:[{...e('owner-approval'),observer:'Tino'}]})
})
test('reject invalid IDs and malformed proposals',t=>{
  const {root,p}=fixture(t)
  assert.throws(()=>run(['show','../../etc/passwd'],root),/Invalid lesson ID/)
  assert.throws(()=>propose(root,{...p,evidence:[]}),/evidence/)
})

test('instrument-specific guitar experts use existing evidence ledger independent of band membership',t=>{
  const {root,p}=fixture(t)
  for(const role of ['guitar-ruby','guitar-acoustics','guitar-storm']){
    const lesson=propose(root,{...p,role,kind:'instrument'})
    assert.equal(lesson.role,role); assert.equal(lesson.status,'proposed')
    assert.deepEqual(brief(root,role,['verse']),[])
  }
})

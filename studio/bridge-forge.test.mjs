import test from 'node:test'
import assert from 'node:assert/strict'
import { editableBass } from './bridge-forge.mjs'
import { installed } from './theory/forge.mjs'

test('corrected bass survives a disposable Bassforge project reload',{skip:!installed},()=>{
  const session = {targetRole:'bass',section:'verse',songId:'trial',endTickExclusive:30720,bpm:110}
  const item = {kind:'corrected',id:'take',events:[0,1910,5780,26400].map((startTick,i)=>({
    channel:0,startTick,endTickExclusive:startTick+605,note:38+i,velocity:93-i
  }))}
  const chords = 'Dm | Bb | F | C | Dm | Bb | F | C'
  const {project,bytes} = editableBass(session,item,chords)
  assert.equal(project.rig.profile,2)
  assert.equal(bytes.toString('ascii',0,4),'MThd')
  assert.throws(()=>editableBass(session,item,'Dm'),/one chord/)
  assert.throws(()=>editableBass(session,{...item,kind:'performance'},chords),/corrected/)
})

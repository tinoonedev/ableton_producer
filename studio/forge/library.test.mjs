import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { pitchedTrack } from '../pitched-track.mjs'
import { library } from './library.mjs'

test('players exchange independent takes by song without losing earlier proposals',t=>{
  const root=realpathSync(mkdtempSync(join(tmpdir(),'band-library-')))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const producer=library(root)
  const midi=Buffer.from(pitchedTrack([{startTick:120,endTickExclusive:720,pitch:60,velocity:80}],
    {endTickExclusive:3840,tempoMap:[{bpm:100}]}))
  const take={song:'fixture',editor:'guitar',label:'Answer A',project:{section:'answer'},midi}
  assert.deepEqual(producer.list(),[])
  for (const editor of ['guitar','keys','drums','bass']) library(root).share({...take,editor})
  const rows=producer.list('fixture')
  assert.equal(rows.length,4)
  assert.deepEqual(producer.list('other'),[])
  assert.deepEqual(producer.file('fixture','r01','part.mid'),midi)
  assert.deepEqual(JSON.parse(producer.file('fixture','r01','project.json')),take.project)
  assert.equal(JSON.parse(readFileSync(join(root,'Band','fixture','r01','notes.json'))).tracks[0].notes[0].tick,120)
  assert.throws(()=>producer.file('fixture','r01','../other'))
  assert.throws(()=>producer.share({...take,song:'../bad'}))
  assert.throws(()=>producer.share({...take,midi:Buffer.from('broken')}))
  assert.equal(producer.list().length,4)
})

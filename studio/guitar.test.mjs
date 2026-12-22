import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { run } from './cli.mjs'
import { composeGuitars } from './guitar.mjs'

const example = () => JSON.parse(readFileSync(new URL('./guitar-example.json',import.meta.url)))
function lab(t) {
  const root = mkdtempSync(join(realpathSync(tmpdir()),'guitar-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const request = join(root,'request.json')
  return {root, generate(q,audio=false) {
    if (q) writeFileSync(request,JSON.stringify(q))
    return run('guitar','test',null,q ? ['--request',request,...(audio?['--audio']:[])] : [],root)
  }}
}

test('Guitar Forge preserves authored pickups, ringing strings, final space and source revisions',t=>{
  const {generate} = lab(t)
  const q = example()
  const first = generate(q)
  assert.deepEqual(generate(),first)
  const read = name=>readFileSync(join(first.folder,name))
  const {pulse,glass,answer} = JSON.parse(read('notes.json'))
  assert.deepEqual(answer.slice(-3).map(n=>n.pitch),[60,62,65])
  assert.equal(answer.at(-1).endTickExclusive,29760)
  assert.ok(glass[0].endTickExclusive>glass[1].startTick)
  assert.ok(pulse[0].string>pulse[1].string)
  assert.ok(pulse[0].startTick<pulse[1].startTick)
  for (const name of Object.keys(q.takes)) assert.equal(read(name+'.mid').toString('ascii',0,4),'MThd')
  assert.throws(()=>generate(q),/Stale/)
  q.parent = first.hash
  q.takes.answer.edits[1] = []
  const second = generate(q)
  assert.deepEqual(read('pulse.mid'),readFileSync(join(second.folder,'pulse.mid')))
  assert.notDeepEqual(read('answer.mid'),readFileSync(join(second.folder,'answer.mid')))
})

test('Guitar Forge refuses overlapping strings, excessive stretches and unsupported meter',()=>{
  const q = example()
  q.takes.answer.edits[1] = [[0,960,1,1,90,'down'],[480,960,1,3,92,'up']]
  assert.throws(()=>composeGuitars(q),/overlap/)
  q.takes.answer.edits[1][1] = [480,960,2,9,90,'up']
  assert.throws(()=>composeGuitars(q),/stretch/)
  q.meter = '7/8'
  assert.throws(()=>composeGuitars(q),/4\/4/)
})

test('Dry guides preserve frame boundaries and pass local Bridge preview only after simulated approval',async t=>{
  const {bridge} = await import('./bridge.mjs')
  const {generate,root} = lab(t)
  const q = example()
  q.takes.heavy = {pattern:'chug',tone:'electric'}
  q.takes.cut = {pattern:'offbeat',tone:'nylon'}
  const {folder,guides} = generate(q,true)
  const levels = Object.values(guides).map(g=>g.lufs)
  assert.ok(Math.max(...levels)-Math.min(...levels)<=.5)
  const file = join(folder,'bridge-answer.json')
  const draft = JSON.parse(readFileSync(file))
  assert.throws(()=>bridge('test',['preview',file],root),/approved/)
  const wav = readFileSync(draft.guides[0].file)
  const data = wav.indexOf('data')+8
  assert.equal(guides.answer.frames,837818)
  assert.equal(wav.length-data,837818*4)
  assert.ok(wav.subarray(data,data+39273*4).every(x=>x===0))
  assert.ok(wav.readFloatLE(data+39274*4)!==0)
  assert.ok(wav.subarray(data+811636*4).every(x=>x===0))
  const simulated = join(root,'simulated.json')
  draft.guides[0].rights = 'original'
  writeFileSync(simulated,JSON.stringify({...draft,set:'fixture',maxCredits:1,localOnly:false,approvedForUpload:true}))
  assert.equal(bridge('test',['preview',simulated],root)[0].track,'guitar-A')
})

test('A silent guide fails the worker without publishing a revision',t=>{
  const {generate} = lab(t)
  const q = example()
  q.takes = {silent:{pattern:'lead',tone:'clean',edits:{1:[[0,1,1,0,1,'down']]}}}
  q.bars = ['Dm']
  assert.throws(()=>generate(q,true),/Guitar guide failed/)
  assert.equal(generate(),null)
})

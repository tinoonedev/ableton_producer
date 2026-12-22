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

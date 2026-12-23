import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { storage } from './storage.mjs'

test('project-independent snapshots preserve original imports and reject stale saves', t => {
  const root = mkdtempSync(join(tmpdir(),'forge-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const a = storage(root), b = storage(root)
  const key = 'bassforge.v1'
  const raw = '{"sections":[{}]}'
  assert.deepEqual(a.read(key),{revision:0,value:null})
  assert.equal(a.write(key,0,raw),1)
  assert.equal(a.write(key,1,raw),1)
  assert.throws(()=>b.write(key,0,'{}'),/changed/)
  assert.throws(()=>a.write(key,1,'{'),SyntaxError)
  assert.throws(()=>a.read('../other'),/Unknown/)
  assert.throws(()=>a.write('unrelated',0,'[]'),/Unknown/)
  assert.deepEqual(b.read(key),{revision:1,value:raw})
  for(let i=1;i<17;i++) a.write(key,i,JSON.stringify({i}))
  assert.deepEqual(storage(root).read(key),{revision:17,value:'{"i":16}'})
  assert.ok(readdirSync(join(root,key)).includes('1.json'))
  assert.ok(readdirSync(join(root,key)).length<=11)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, realpathSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { run } from './cli.mjs'
import { store } from './store.mjs'

test('stem export requires a rendered arrangement and leaves missing sources alone', t => {
  const root = mkdtempSync(join(realpathSync(tmpdir()),'astro-stems-'))
  t.after(() => rmSync(root,{recursive:true,force:true}))
  const call = (id,args=[]) => run('stems',id,'',args,root)
  assert.throws(() => call('lab-riff'),/fui-yo/)
  assert.throws(() => call('fui-yo',['--audio']),/invalid flags/)
  assert.throws(() => call('fui-yo'),/arrange fui-yo --audio/)
  assert.equal(existsSync(join(root,'fui-yo-stems')),false)
  const db = store('fui-yo',root)
  const source = db.commit(null,({write}) => {
    write('score.json',{})
    return {kind:'arrangement'}
  })
  assert.throws(() => call('fui-yo'),/arrange fui-yo --audio/)
  assert.equal(db.head().hash,source.hash)
  writeFileSync(join(source.folder,'score.json'),'changed')
  assert.throws(() => call('fui-yo'),/checksum mismatch/)
  assert.equal(store('fui-yo-stems',root).head(),null)
})

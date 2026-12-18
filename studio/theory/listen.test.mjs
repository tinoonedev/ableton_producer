import test from 'node:test'
import assert from 'node:assert/strict'
import { realpathSync, mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { run } from '../cli.mjs'
import { store } from '../store.mjs'

for (const vote of ['1','2','3','original','none']) {
  test('recall scoped simulated T05 vote '+vote, t => {
    const root = mkdtempSync(join(realpathSync(tmpdir()),'astro-listen-'))
    t.after(() => rmSync(root,{recursive:true,force:true}))
    const db = store('theory-listen',root)
    const blind = ['B','C','A']
    db.commit(null,({write}) => {
      for (const key of ['original','1','2','3']) write(key+'.wav',Buffer.from(key))
      return { kind:'comparison', blind, gains:[0,-.1,-.2,-.3], question:'test' }
    })
    const call = (cmd,...args) => run(cmd,'theory-riff','',args,root)
    const before = call('listen')
    assert.equal(before.decision,undefined)
    assert.equal(readFileSync(before.previews[1],'utf8'),'1')
    const options = ['--vote',vote,'--revision','r01','--simulated']
    assert.throws(() => call('choose',...options),/review/)
    const result = call('choose',...options,'--reason','test')
    assert.deepEqual(call('listen'),result)
    assert.equal(result.decision.vote,blind[Number(vote)-1] ?? vote)
    assert.equal(result.decision.actor,'simulation')
    assert.equal(result.decision.startTick,23040)
    assert.equal(result.decision.endTickExclusive,30720)
    assert.throws(() => call('choose',...options,'--reason','retry'),/Stale/)
  })
}

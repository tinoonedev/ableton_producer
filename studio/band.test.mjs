import test from 'node:test'
import assert from 'node:assert/strict'
import { realpathSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { run } from './cli.mjs'

const example = () => JSON.parse(readFileSync(new URL('./band-example.json',import.meta.url)))
function room(t) {
  const root = mkdtempSync(join(realpathSync(tmpdir()),'rehearsal-'))
  t.after(() => rmSync(root,{recursive:true,force:true}))
  const path = join(root,'score.json')
  return (q,audio=false) => {
    if (q) writeFileSync(path,JSON.stringify(q))
    return run('band','test',null,q ? ['--request',path,...(audio ? ['--audio'] : [])] : [],root)
  }
}

test('rehearsal recalls the exchange and protects earlier parts across revisions', t => {
  const band = room(t), q = example()
  const a = band(q)
  assert.deepEqual(band().score,q)
  assert.deepEqual(a.changed,['drums','guitar'])
  assert.deepEqual(readFileSync(join(a.folder,'A-bass.mid')),readFileSync(join(a.folder,'B-bass.mid')))
  assert.throws(()=>band(q),/Stale/)
  q.parent = a.hash
  q.locked = []
  q.players.bass.draft[0][1]--
  assert.throws(()=>band(q),/lock/)
  assert.equal(band().hash,a.hash)
  q.players.bass.draft[0][1]++
  q.players.drums.draft = q.players.drums.reply
  q.players.guitar.draft = q.players.guitar.reply
  q.players.guitar.reply = q.players.guitar.reply.map(n=>[...n])
  q.players.guitar.reply[0][3]++
  q.locked = ['bass']
  assert.equal(band(q).revision,'r02')
  assert.equal(band().history.length,2)
})

test('reject collisions, lost accents, malformed exchanges and unsupported clocks', t => {
  const band = room(t)
  for (const edit of [
    q=>q.players.bass.draft[2][1]=6721, q=>q.players.bass.draft[0][0]=-1,
    q=>q.players.guitar.reply[0][1]=4321, q=>q.players.drums.reply.splice(5,1),
    q=>q.meter='7/8', q=>q.exchange=[], q=>q.players.bass.reply=[],
    q=>q.players.guitar.draft[0][3]=128
  ]) {
    const q = example()
    edit(q)
    assert.throws(()=>band(q))
  }
  assert.equal(band(),null)
})

test('matched synthetic previews share a frame origin, rest and tail, failed render leaves head intact', t => {
  const band = room(t), q = example()
  q.locked = []
  const a = band(q,true)
  const {A,B} = a.qc
  assert.ok(Math.abs(A.lufs-B.lufs)<.25)
  assert.equal(A.frames,257455)
  assert.equal(B.frames,A.frames)
  const audio = readFileSync(join(a.folder,'B.wav')).subarray(-B.frames*4)
  assert.ok(audio.subarray(104727*4,104800*4).some(Boolean))
  assert.ok(!audio.subarray(183273*4).some(Boolean))
  const silent = example()
  silent.anchors = []
  silent.locked = []
  for (const p of Object.values(silent.players)) p.reply = []
  silent.parent = a.hash
  for (const role of Object.keys(silent.players))
    silent.players[role].draft = q.players[role].reply ?? q.players[role].draft
  assert.throws(()=>band(silent,true),/silence/)
  assert.equal(band().hash,a.hash)
})

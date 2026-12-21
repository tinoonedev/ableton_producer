import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, rmSync, realpathSync, existsSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { bridge } from './bridge.mjs'
import { sha } from './inventory.mjs'

function lab(t) {
  const dir = mkdtempSync(join(realpathSync(tmpdir()),'bridge-test-'))
  t.after(() => rmSync(dir,{ recursive:true, force:true }))
  const root = join(dir,'sessions')
  const song = 'pilot'
  function wav(hz) {
    const frames = 837818
    const b = Buffer.alloc(44+2*frames)
    b.write('RIFF'); b.writeUInt32LE(b.length-8,4); b.write('WAVEfmt ',8)
    b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22)
    b.writeUInt32LE(48000,24); b.writeUInt32LE(96000,28); b.writeUInt16LE(2,32)
    b.writeUInt16LE(16,34); b.write('data',36); b.writeUInt32LE(2*frames,40)
    for (let i=0;i<frames;i++) b.writeInt16LE(9000*Math.sin(i*hz*2*Math.PI/48000),44+i*2)
    const file = join(dir,hz+'.wav')
    writeFileSync(file,b)
    return { file,sha256:sha(b) }
  }
  function midi(pitch) {
    const b = Buffer.from('4d546864000000060000000103c04d54726b0000000d00902b648740802b0000ff2f00','hex')
    b[24] = b[29] = pitch
    const file = join(dir,pitch+'.mid')
    writeFileSync(file,b)
    return file
  }
  const brief = { schemaVersion:1, songId:song, provider:'suno-bridge', set:'demo', section:'verse',
    localOnly:false, approvedForUpload:true, targetRole:'bass', intent:'space', feel:'slow', key:'Dm',
    bpm:110, bars:8, restTicks:960, maxCredits:10, guides:[{role:'guitar',rights:'original',...wav(220)}] }
  let hash
  function run(action,data) {
    const args = [action]
    if (data) {
      const file = join(dir,'input.json')
      writeFileSync(file,JSON.stringify({parentHash:hash,...data}))
      args.push(file)
    }
    const out = bridge(song,args,root)
    if (out.parentHash) hash = out.parentHash
    return out
  }
  return { root,brief,run,wav,midi }
}
const reserve = {id:'A',set:'demo',track:'bass-A',empty:true,focus:true,guidesVerified:true,
  loopStart:'1.1.1',loopEnd:'9.1.1',bpm:110,meter:'4/4',cost:10}

test('dry run, upload scope, wrong window, stale state and pending costs', t => {
  const {run,root,brief} = lab(t)
  assert.throws(() => run('init',{...brief,localOnly:true}),/approved/)
  assert.throws(() => run('init',{...brief,targetRole:'guitar',prompts:['a','b','c']}),/conflicting/)
  assert.equal(run('preview',brief).length,3)
  assert.ok(!existsSync(root))
  const first = run('init',brief)
  for (const change of [{empty:false},{focus:false},{set:'wrong'},{loopEnd:'8.1.1'},{guidesVerified:false},{cost:11}])
    assert.throws(() => run('reserve',{...reserve,...change}),/Wrong|limit/)
  run('reserve',reserve)
  assert.throws(() => run('reserve',{...reserve,parentHash:first.parentHash}),/Stale/)
  run('receipt',{id:'A',status:'unknown',note:'pending'})
  assert.equal(run('resume').credits.held,10)
  assert.throws(() => run('reserve',reserve),/unresolved/)
  run('receipt',{id:'A',status:'rejected',charged:10,note:'charged'})
  assert.throws(() => run('reserve',{...reserve,id:'B',track:'bass-B'}),/limit/)
  writeFileSync(join(first.guideFolder,'guitar.wav'),'changed')
  assert.throws(() => run('resume'),/checksum/)
})

test('WAV to transcribed MIDI to blind artist review and restore', t => {
  const {run,brief,wav,midi} = lab(t)
  run('init',brief)
  run('reserve',reserve)
  run('receipt',{id:'A',status:'returned',charged:10,note:'arrived'})
  const take = {kind:'take',sourceId:'A',id:'bass-a',file:wav(90).file,startTick:0}
  assert.throws(() => run('import',{...take,tailFrames:1}),/frames/)
  const a = run('import',take)
  assert.equal(run('import',take).revision,a.revision)
  const raw = {kind:'raw',sourceId:'bass-a',id:'raw',file:midi(43),startTick:0}
  run('import',raw)
  const corrected = {...raw,kind:'corrected',id:'clean',sourceId:'raw'}
  // Restrict the change to the last two bars.
  assert.throws(() => run('import',{...corrected,file:midi(44),editStart:23040}),/Frozen/)
  run('import',corrected)
  run('import',{...raw,kind:'performance',id:'play',sourceId:'clean',patch:'Prime Bass Melody'})
  run('import',{kind:'print',sourceId:'play',id:'print',startTick:0,patch:'Prime Bass',file:wav(110).file})
  const round = () => run('audition',{ids:['bass-a','print']})
  const first = round()
  assert.equal(run('resume').round,first.revision)
  assert.equal(first.choices.length,2)
  assert.ok(first.choices.every(c => existsSync(c.file) && c.gainDb <= 0))
  const pick = first.choices.find(c => readFileSync(c.file).equals(readFileSync(wav(110).file)))
  const vote = {actor:'artist',round:first.revision,choice:pick.choice,minutes:6,reason:'space'}
  const win = run('decide',vote)
  assert.match(run('library')[0].pattern,/play.mid$/)
  const simulated = round()
  run('decide',{...vote,actor:'simulation',round:simulated.revision,choice:0})
  assert.equal(run('resume').selection.selected,'print')
  const second = round()
  run('decide',{...vote,round:second.revision,choice:0})
  assert.deepEqual(run('library'),[])
  run('restore',{decisionRevision:win.revision})
  assert.equal(run('resume').selection.selected,'print')
  assert.equal(run('resume').credits.spent,10)
})

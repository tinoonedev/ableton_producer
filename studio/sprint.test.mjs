import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtempSync, realpathSync, rmSync, symlinkSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync, spawnSync } from 'node:child_process'
import { store } from './store.mjs'
import { initialize, request, validate, render, decide, restore } from './lab.mjs'
import { takeRequest, verifyEdit, asset } from './contracts/index.mjs'
import { clock } from './timeline.mjs'
import { inventory } from './inventory.mjs'

function temp(t) {
  const root = mkdtempSync(join(realpathSync(tmpdir()),'astro-store-'))
  t.after(() => rmSync(root,{recursive:true,force:true}))
  return root
}

test('constant clock preserves pickup, final rest and tail', () => {
  const config = { ppq:960, tempoMap:[{tick:0,bpm:110}], meterMap:[{tick:0,meter:'4/4'}],
    sampleRate:48000, pickupTicks:960, endTickExclusive:30720, tailFrames:48000 }
  const time = clock(config)
  assert.equal(time.start,-26182)
  assert.equal(time.frame(23040),628364)
  assert.equal(time.end,837818)
  assert.equal(time.frames,885818+26182)
  for (const tick of [-960,0,23040,29760,30720]) assert.equal(time.tick(time.frame(tick)),tick)
  for (const change of [{tempoMap:[{tick:0,bpm:110,ramp:true}]},{meterMap:[{tick:0,meter:'7/8'}]},
    {tempoMap:[...config.tempoMap,{tick:960,bpm:120}]}]) assert.throws(() => clock({...config,...change}),/constant/)
})

test('crossing notes survive and frozen parts cannot change', () => {
  const q = { startTick:10, endTickExclusive:20, targetRole:'bass' }
  const note = { role:'bass', startTick:10, endTickExclusive:20 }
  verifyEdit([], [note], q)
  for (const change of [{role:'drums'}, {startTick:9}, {endTickExclusive:21}, {startTick:20,endTickExclusive:30}]) {
    const locked = [{...note,...change}]
    verifyEdit(locked,[...locked,note],q)
    assert.throws(() => verifyEdit(locked,[],q),/Frozen/)
    assert.throws(() => verifyEdit([],locked,q),/Frozen/)
  }
})

test('failed staging, symlinks, cancellation and racing commits preserve prior bytes', t => {
  const root = temp(t)
  assert.throws(() => store('../escape',root))
  symlinkSync(root,join(root,'link'))
  assert.throws(() => store('link',root),/symlink/)
  assert.throws(() => inventory(root),/symlink/)
  const db = store('safe',root)
  const first = db.commit(null,({write}) => write('notes.json',[1]))
  const abort = new AbortController()
  for (const build of [
    ({write}) => write('../escape.json',{}),
    ({write}) => { write('notes.json',{}); write('notes.json',{}) },
    ({stage}) => symlinkSync(join(first.folder,'notes.json'),join(stage,'notes.json')),
    ({write}) => { write('partial.json',{}); throw Error('ENOSPC') },
    () => abort.abort()
  ]) {
    assert.throws(() => db.commit(first.hash,build,{signal:abort.signal}))
    assert.equal(store('safe',root).head().hash,first.hash)
  }
  assert.throws(() => db.commit(first.hash,()=>null,{reserve:Infinity}),/disk/)
  assert.throws(() => db.commit(first.hash,() => store('safe',root).commit(first.hash,()=> 'winner')),/Stale/)
  assert.equal(db.head().data,'winner')
  assert.equal(new Set(db.incomplete()).size,6)
  assert.equal(db.load('r01').hash,first.hash)
  writeFileSync(join(first.folder,'notes.json'),'corrupt')
  assert.throws(() => db.head(),/checksum/)
})

test('worker errors stay on stderr and fail the job', () => {
  const result = spawnSync('.venv/bin/python',['workers/audio/worker.py'],{input:'{}',encoding:'utf8'})
  assert.equal(result.status,1)
  assert.equal(result.stdout,'')
  assert.match(result.stderr,/Audio check failed/)
})

test('fixture through blind review, ending revision, none and restore', t => {
  const root = temp(t)
  const db = store('lab-riff',root)
  const original = initialize(db)
  const {plan,assets} = original.data
  const q = request(original)
  validate(db,q)
  for (const change of [{songId:'../bad'}, {targetRole:'banjo'}, {targetRole:'drums'},
    {lockedRoles:[]}, {startTick:31000}, {endTickExclusive:0}, {context:['missing']}, {localOnly:false}])
    assert.throws(() => takeRequest({...q,...change},{plan,assets,...original}))
  assert.throws(() => asset({...assets[0],path:'../private.wav'}))
  const first = render(db,q)
  assert.throws(() => render(db,q),/Stale/)
  const qc = JSON.parse(readFileSync(join(first.folder,'qc.json')))
  const levels = Object.values(qc).filter(a => 'lufs' in a).map(a => a.lufs)
  assert.equal(levels.length,4)
  assert.ok(Math.max(...levels)-Math.min(...levels) < .5)
  assert.deepEqual(qc.drums.landmarks,[0,628364])
  for (const [i,key] of first.data.order.entries()) {
    assert.equal(first.files['ABC'[i]+'.wav'],first.files['preview-'+key+'.wav'])
    const bytes = readFileSync(join(first.folder,key+'.wav'))
    assert.ok(bytes.subarray((clock(plan).frame(29760)-885818)*4).every(n => n===0))
  }
  assert.throws(() => decide(db,'r02','A','','simulation'))
  const chosen = decide(db,'r02','A','test phrasing','simulation')
  const second = render(db,request(chosen,true))
  const notes = pack => pack.filter(n => n.startTick < 23040)
  for (const track of Object.values(second.data.tracks))
    assert.deepEqual(notes(track), notes(first.data.tracks[first.data.order[0]]))
  decide(db,'r04','none','test rejection','simulation')
  restore(db,'r03')
  const resumed = JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',
    "import {run} from './studio/cli.mjs';console.log(JSON.stringify(run('resume','lab-riff','',[],process.argv[1])))",root]))
  assert.deepEqual(resumed.decision,chosen.data.decision)
  assert.equal(resumed.preview, join(first.folder,'A.wav'))
  assert.equal(db.load('r01').hash,original.hash)
  rmSync(join(second.folder,'A.wav'))
  assert.throws(() => db.head(),/ENOENT/)
})

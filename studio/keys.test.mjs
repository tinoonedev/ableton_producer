import { forgeCore } from './synthetic-song.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { run } from './cli.mjs'
import { bridge } from './bridge.mjs'
import { composeKeys, modes } from './keys/core.mjs'

const example = (name='keys-song')=>JSON.parse(readFileSync(new URL('./'+name+'-example.json',import.meta.url)))
test('Keys Forge follows the rhythm section chart, preserves manual bars and leaves room at the end',()=>{
  assert.equal(composeKeys(example('forge')).end,52*3840)
  const q = example()
  q.sections[0].edits = {1:[[120,720,72,83]],2:[]}
  const part = composeKeys(q)
  assert.deepEqual(part,composeKeys(q))
  assert.deepEqual(part.notes.filter(n=>n.startTick<7680),[{startTick:120,endTickExclusive:720,pitch:72,velocity:83}])
  assert.equal(part.end,36*3840)
  assert.ok(part.notes.every(n=>n.endTickExclusive<=part.end-960))
  for (const mode of Object.keys(modes)) {
    const {notes} = composeKeys({...q,sections:[{...q.sections[0],mode,edits:{}}]})
    if (mode==='rest') assert.equal(notes.length,0)
    else assert.ok(notes.length)
    if (mode==='lead') assert.ok(notes.every((n,i)=>!i || n.startTick>=notes[i-1].endTickExclusive))
  }
  for (const change of [{chords:'X'},{mode:'oops'},{edits:{5:[]}},{edits:{1:[[0,800,65,91],[799,960,65,88]]}}])
    assert.throws(()=>composeKeys({...q,sections:[{...q.sections[0],...change}]}))
})

test('Local keys pack survives recall, rejects stale requests and passes Bridge preview with simulated permission',t=>{
  const root = mkdtempSync(join(realpathSync(tmpdir()),'keys-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const file = join(root,'request.json')
  const q = example()
  q.sections = q.sections.slice(0,1)
  writeFileSync(file,JSON.stringify(q))
  const call = (...args)=>run('keys','fixture',null,args,root)
  const first = call('--request',file,'--audio')
  assert.throws(()=>call('--request',file),/Stale/)
  assert.deepEqual(call(),first)
  const read = name=>readFileSync(join(first.folder,name))
  const wav = read('guide.wav')
  assert.equal(wav.length,44+2*Math.round(16*60*48000/102))
  assert.ok(wav.subarray(-56000).every(x=>x===0))
  const draft = JSON.parse(read('bridge.json'))
  assert.equal(draft.approvedForUpload,false)
  assert.throws(()=>bridge('fixture',['preview',join(first.folder,'bridge.json')],root),/approved/)
  draft.guides[0].rights = 'original'
  writeFileSync(file,JSON.stringify({...draft,localOnly:false,approvedForUpload:true,set:'fixture',maxCredits:1}))
  assert.equal(bridge('fixture',['preview',file],root).length,3)
})

test('The instrument lanes reconstruct the complete MIDI on the same timeline',t=>{
  const root = mkdtempSync(join(realpathSync(tmpdir()),'keys-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const file = join(root,'input.json')
  const q = example()
  writeFileSync(file,JSON.stringify(q))
  const pack = run('keys','fixture',null,['--request',file],root)
  const parse = name=>forgeCore().parseMidiFile(readFileSync(join(pack.folder,name)))
  const song = parse('keys.mid')
  assert.equal(pack.instruments.length,6)
  const notes = pack.instruments.flatMap(({file})=>{
    const track = parse(file)
    assert.equal(track.endTick,song.endTick)
    return track.tracks[0].notes
  })
  assert.deepEqual(notes.sort((a,b)=>a.tick-b.tick),song.tracks[0].notes)
  assert.deepEqual(notes.filter(n=>n.tick<4*3840 && n.tick%3840===996).map(n=>n.pitch),[77,77,77,76])
})

import { scalerChords, readPerformance } from './keys/scaler.mjs'
import { pitchedTrack } from './pitched-track.mjs'
test('Scaler chord guide includes bass inversions and sevenths, repeats the chart and ignores gestures',()=>{
  const s = {chords:'C/E | Bbmaj7',bars:4,mode:'rest'}
  const notes = scalerChords(s)
  assert.deepEqual(notes.filter(n=>n.startTick===0).map(n=>n.pitch),[40,60,64,67])
  assert.deepEqual(notes.filter(n=>n.startTick===3840).map(n=>n.pitch),[46,70,74,77,81])
  assert.equal(notes.at(-1).endTickExclusive,15360)
})
test('Scaler MIDI preserves pickup silence, velocity, ties and A/B choices at 480 PPQ',()=>{
  const notes = [{startTick:1711,endTickExclusive:2067,pitch:65,velocity:87}]
  const bytes = pitchedTrack(notes,{endTickExclusive:3840,tempoMap:[{bpm:102}]})
  bytes.set([1,224],12)
  const q = example()
  const s = q.sections[0]
  s.bars = 2
  s.chords = 'Dm | Bb'
  q.sections = [s]
  const original = composeKeys(q)
  s.scaler = readPerformance(bytes,2,0)
  assert.deepEqual(s.scaler.edits,{1:[[3422,4134,65,87]],2:[]})
  assert.deepEqual(composeKeys(q),original)
  s.useScaler = true
  assert.deepEqual(composeKeys(q).notes,[{startTick:3422,endTickExclusive:4134,pitch:65,velocity:87}])
  assert.throws(()=>readPerformance(bytes,1,0),/length/)
  assert.throws(()=>readPerformance(bytes,2,4000),/rest/)
  assert.throws(()=>readPerformance(bytes.slice(0,-3),2,0))
  const cc = bytes.slice()
  cc[cc.indexOf(144)] = 176
  assert.throws(()=>readPerformance(cc,2,0),/controller/)
})

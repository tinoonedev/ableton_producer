import test from 'node:test'
import assert from 'node:assert/strict'
import { realpathSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { run } from './cli.mjs'
import { readPerformance } from './keys/scaler.mjs'

const micCheck={passage:'simulated fill',overheads:'mock stereo',room:'mock tail',mono:'mock check'}
const brief = 'Synthetic test. Leave the last beat clear.'
const take = 'fake-a'
const likes = [take]
const section = {id:'intro',bars:2,chords:'Dm9 | Bbmaj7',cue:'Leave the breath clear',locked:['bass']}
const map = {action:'map',take,likes,bpm:91.3,meter:'4/4',key:'Dm',offsetSeconds:0,
  source:'synthetic unwarped reference',alignment:'simulated start, middle and end',sections:[section]}
function session(t,initial=likes,template='band') {
  const root = mkdtempSync(join(realpathSync(tmpdir()),'hybrid-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const file = join(root,'input.json')
  const read = () => run('song','demo',null,[],root)
  function send(q) {
    writeFileSync(file,JSON.stringify({parent:read()?.hash ?? null,...q}))
    return run('song','demo',null,['--request',file],root)
  }
  send({action:'start',brief,form:'Intro into chorus',likes:initial,template})
  return {root,send,read,handoff:()=>run('song','demo',null,['--handoff'],root),sectionBrief:name=>run('song','demo',null,['--section',name],root)}
}
const archive = {action:'stem-archive',take,likes,inventory:'mock checksum list',instruments:[
  {part:'guitar',wav:'mock guitar.wav',midi:'mock guitar.mid'}
]}
function keepOriginal(send) {
  send(archive)
  send({action:'stem-choice',take,part:'guitar',choice:'original',approved:true,artistDecision:'simulated keep'})
}

test('full stem pass preserves separate choices and requires verified settings',t=>{
  const {send,read,handoff}=session(t)
  assert.match(read().next,/stem-archive/)
  assert.throws(()=>send({...archive,likes:[]}),/likes/)
  assert.throws(()=>send({...archive,instruments:[...archive.instruments,...archive.instruments]}),/distinct/)
  send({...archive,instruments:[...archive.instruments,{part:'strings',wav:'mock.wav',midiGap:'unavailable'}]})
  const batch={action:'stem-returns',take,part:'guitar',route:'chrome-suno.com',model:'v6.1',audioInfluence:100,
    fullLength:true,returns:['mock-a','mock-b']}
  const before=read().hash
  assert.throws(()=>send({...batch,route:'bridge'}),/Chrome/)
  assert.throws(()=>send({...batch,model:'v6'}),/v6.1/)
  assert.throws(()=>send({...batch,audioInfluence:99}),/100/)
  assert.throws(()=>send({...batch,fullLength:false}),/full/)
  assert.equal(read().hash,before)
  send(batch)
  assert.throws(()=>send(batch),/distinct/)
  const pick={action:'stem-choice',take,part:'guitar',choice:'mock-b',artistDecision:'simulated B'}
  assert.throws(()=>send(pick),/approval/)
  assert.throws(()=>send({...pick,approved:true,part:'strings'}),/return/)
  send({...pick,approved:true})
  assert.match(handoff().next,/strings/)
  assert.equal(handoff().stemPass.instruments[0].choice,'mock-b')
  send({...pick,part:'strings',choice:'original',artistDecision:'simulated keep',approved:true})
  assert.match(read().next,/reconstruct/)
  assert.equal(read().take,take)
})

function rehearsal() {
  const score = JSON.parse(readFileSync(new URL('./band-example.json',import.meta.url)))
  score.players.keys = {gesture:'Rest for the line',draft:[],vocabulary:[],lesson:'Leave the lyric alone'}
  score.exchange.push(['keys','bass',0,'Leave this register to you.'])
  const {players,exchange,anchors,locked,rests} = score
  return {action:'rehearse',take,section:'intro',players,exchange,anchors,locked,rests}
}

test('hybrid uses only the liked reference and refuses stale or mismatched maps',t=>{
  const {read,send} = session(t)
  const first = read()
  assert.equal(first.mode,'hybrid')
  assert.equal(first.take,take)
  for (const change of [{likes:[]},{take:'other'},{parent:null},{bpm:0},{sections:[]}])
    assert.throws(()=>send({...map,...change}))
  assert.deepEqual(read(),first)
  assert.throws(()=>send(rehearsal()))
  assert.equal(send(map).phase,'rehearsal')
})

test('no selection waits, multiple likes need a specific choice, and an unliked ID never wins',t=>{
  const {read,send} = session(t,[])
  assert.equal(read().phase,'selection')
  assert.throws(()=>send(map))
  const many = [take,'fake-b']
  assert.equal(send({action:'select',likes:many}).phase,'selection')
  assert.throws(()=>send({action:'select',likes:many,choice:'fake-c'}))
  assert.equal(send({action:'select',likes:many,choice:take}).take,take)
  assert.throws(()=>send({...map,likes:many,choice:'fake-b'}))
  assert.equal(send({...map,likes:many,choice:take}).phase,'rehearsal')
})

test('four players, Scaler MIDI, protected revisions and aligned full-song files',t=>{
  const {read,send} = session(t)
  const mapped = send({...map,sections:[section,{...section,id:'return',chords:'Gm9 A7 | Dm9'}]})
  const path = join(mapped.harmonyFolder,'scaler-return.mid')
  const q = rehearsal()
  delete q.players.keys
  assert.throws(()=>send(q),/four/)
  const a = send(rehearsal())
  assert.equal(a.midiFolder,null)
  const b = rehearsal()
  b.section = 'return'
  b.players.keys = {gesture:'Test synthetic Scaler export',draft:[],vocabulary:[],lesson:'Check the Scaler import',handoff:{platform:'Kontakt',instrument:'Test piano',preset:'default',channel:2,routing:'Keys MIDI track'}}
  b.scalerMidi = path
  assert.throws(()=>send(b),/Protected rest/)
  assert.equal(read().hash,a.hash)
  b.rests = []
  const result = send(b)
  assert.equal(result.phase,'comparison')
  assert.deepEqual(readFileSync(join(result.folder,'scaler-source.mid')),readFileSync(path))
  const keys = readPerformance(readFileSync(join(result.midiFolder,'song-keys.mid')),4)
  assert.equal(keys.edits[1].length+keys.edits[2].length,0)
  assert.deepEqual(keys.edits[3],readPerformance(readFileSync(path),2).edits[1])
  for (const role of result.musicians) assert.ok(existsSync(join(result.midiFolder,'song-'+role+'.mid')))
  assert.throws(()=>send({...rehearsal(),locked:[]}),/locks/)
  assert.throws(()=>send({...rehearsal(),take:'fake-b'}))
  assert.equal(read().hash,result.hash)
  assert.throws(()=>send({action:'mix',take}))
  send({action:'comparison',take,bridgeReturn:'mock',skydiveRevision:'mock',passage:'bar 2',result:'simulated pending'})
  const arrangement = {action:'arrangement',drumMics:micCheck,take,liveSet:'mock',routing:'mock',recall:'mock',artistDecision:'simulated'}
  assert.throws(()=>send(arrangement),/approval/)
  assert.throws(()=>send({...arrangement,approved:true}),/stem-archive/)
  keepOriginal(send)
  send({...arrangement,approved:true})
  send({action:'performance',take,liveSet:'mock',vocal:'mock',artistDecision:'simulated',approved:true})
  send({action:'mix',take,liveSet:'mock',mixPrint:'mock',listening:'mock',artistDecision:'simulated',approved:true})
  const done = send({action:'master',take,liveSet:'mock',masterPrint:'mock',verification:'mock',artistDecision:'simulated',approved:true})
  assert.equal(done.phase,'complete')
  const reopened = send({action:'revise',take,reason:'Shorten first chord'})
  assert.deepEqual(reopened.checks,{})
  assert.equal(reopened.midiFolder,null)
  const next = rehearsal()
  for (const p of Object.values(next.players)) p.draft = p.reply ?? p.draft
  next.players.guitar.reply = structuredClone(next.players.guitar.draft)
  next.players.guitar.reply[0][1]--
  assert.equal(send(next).phase,'comparison')
  assert.ok(existsSync(join(done.midiFolder,'song-keys.mid')))
})

test('a source MIDI remains byte-exact while the four players negotiate a separate proposal',t=>{
  const {read,send} = session(t)
  const mapped = send(map)
  const file = join(mapped.harmonyFolder,'scaler-intro.mid')
  const q = rehearsal()
  q.rests = []
  q.sourceMidi = {keys:file}
  q.players.keys = {gesture:'Drop out for the lyric',reply:[],vocabulary:[],lesson:'Drop out for the lyric',handoff:{platform:'Kontakt',instrument:'Test piano',preset:'default',channel:2,routing:'Keys MIDI track'}}
  const a = send(q)
  assert.deepEqual(readFileSync(join(a.folder,'original-keys.mid')),readFileSync(file))
  assert.ok(existsSync(join(a.folder,'first-keys.mid')))
  assert.ok(!existsSync(join(a.folder,'song-keys.mid')))
  assert.throws(()=>send(q),/first pass/)
  assert.equal(read().hash,a.hash)
})

test('one reusable section brief carries the reference, locks and last agreement',t=>{
  const {send,sectionBrief} = session(t)
  const a = send(map)
  const first = sectionBrief('intro')
  assert.equal(first.parent,a.hash)
  assert.equal(first.context.sourceBpm,map.bpm)
  assert.equal(first.context.bpm,95)
  assert.equal(first.players.keys.draft,null)
  assert.ok(existsSync(first.context.scalerGuide))
  assert.throws(()=>send(first))
  assert.throws(()=>send({...first,...rehearsal(),song:'another'}),/another song/)
  const q = {...first,...rehearsal()}
  send(q)
  const second = sectionBrief('intro')
  assert.deepEqual(second.players.drums.draft,q.players.drums.reply)
  assert.deepEqual(second.locked,q.locked)
  assert.deepEqual(second.anchors,q.anchors)
  assert.deepEqual(second.exchange,[])
  assert.throws(()=>send(first),/Stale/)
})

test('starter routes each drum once and preserves unmapped hits for manual identification',t=>{
  const {read,send} = session(t)
  assert.equal(read().template.variant,'band')
  send(map)
  const q = rehearsal()
  q.players.drums.reply.push([6000,6100,68,45],[6100,6200,99,80])
  const result = send(q)
  const midi = name=>readPerformance(readFileSync(join(result.folder,name)),2,0,'4/4',true).edits
  const hits = name=>Object.values(midi(name)).flat().length
  assert.deepEqual(result.kit.unmapped,[99])
  assert.equal(hits('kit-unmapped.mid'),1)
  assert.equal(result.kit.lanes.reduce((n,x)=>n+hits(x.file),0),hits('song-drums.mid'))
  assert.ok(midi('kit-hi-hat.mid')[2].some(row=>row[2]===68))
  assert.equal(result.template.devices.Kick.eqEightA[0].Freq,102)
})

test('rhythm template drops guitar racks and keeps all four musicians',t=>{
  const {read} = session(t,likes,'rhythm')
  const {template,musicians} = read()
  assert.deepEqual(Object.keys(template.rigs),['Prime Bass · Melody'])
  assert.ok(!template.devices['Piano · Uno'])
  assert.equal(musicians.length,4)
})

test('calibration retains strummers only in Band and keeps hat and snare families together',t=>{
  const {read,send} = session(t)
  const {template} = read()
  assert.equal(template.version,'v2')
  assert.equal(template.rigs['Mint · Arpeggios'].amp,'Twang Reverb')
  assert.equal(Object.keys(template.strummers).length,3)
  for (const name of Object.keys(template.strummers)) assert.ok(template.devices[name])
  const rhythm = session(t,likes,'rhythm').read().template
  assert.deepEqual(rhythm.strummers,{})
  assert.ok(Object.keys(rhythm.annotations).every(n=>rhythm.devices[n]))
  send(map)
  const q = rehearsal()
  const hats = [66,68,70,76,77,78,79,80,44,46]
  for (const [i,pitch] of [...hats,37,40].entries())
    q.players.drums.reply.push([6000+i*50,6040+i*50,pitch,80])
  const result = send(q)
  assert.deepEqual(result.kit.unmapped,[])
  assert.equal(result.kit.lanes.find(x=>x.lane==='Hi-Hat').count,hats.length+4)
  assert.equal(result.kit.lanes.find(x=>x.lane==='Snare').count,5)
})

test('Hybrid checks both native mic perspectives for sounding drums only',t=>{
  for (const variant of ['band','rhythm']) {
    const {read,send,sectionBrief}=session(t,likes,variant)
    send(map)
    const mics=sectionBrief('intro').context.drumMics
    assert.match(mics.overheads,/OH Mix/)
    assert.match(mics.room,/Room Mix/)
    assert.equal(Object.keys(read().template.drums).length,8)
    send(rehearsal())
    send({action:'comparison',take,bridgeReturn:'mock',skydiveRevision:'mock',passage:'bar 2',result:'simulated'})
    keepOriginal(send)
    const q={action:'arrangement',take,liveSet:'mock',routing:'mock',recall:'mock',artistDecision:'simulated',approved:true}
    const before=read()
    assert.throws(()=>send(q),/overheads/)
    assert.throws(()=>send({...q,drumMics:{...micCheck,room:''}}),/room/)
    assert.equal(read().hash,before.hash)
    const a=send({...q,drumMics:micCheck})
    assert.deepEqual(a.checks.arrangement.drumMics,micCheck)
    assert.deepEqual(send({action:'revise',take,reason:'synthetic edit'}).checks,{})
  }
})

test('an intentional drum rest needs no invented microphone evidence',t=>{
  const {send}=session(t)
  send(map)
  const q=rehearsal()
  q.players.drums={gesture:'Leave space',draft:[]}
  q.anchors=q.anchors.filter(a=>a[1]!=='drums')
  assert.deepEqual(send(q).kit.lanes,[])
  send({action:'comparison',take,bridgeReturn:'mock',skydiveRevision:'mock',passage:'bar 2',result:'simulated'})
  keepOriginal(send)
  assert.equal(send({action:'arrangement',take,liveSet:'mock',routing:'mock',recall:'mock',
    artistDecision:'simulated',approved:true}).phase,'performance')
})

function testWave(root) {
  const b=Buffer.alloc(44+80000*2)
  b.write('RIFF'); b.writeUInt32LE(b.length-8,4); b.write('WAVEfmt ',8)
  b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22)
  b.writeUInt32LE(8000,24); b.writeUInt32LE(16000,28); b.writeUInt16LE(2,32)
  b.writeUInt16LE(16,34); b.write('data',36); b.writeUInt32LE(b.length-44,40)
  b.writeInt16LE(9000,44+2000*2)
  const path=join(root,'synthetic.wav')
  writeFileSync(path,b)
  return path
}

test('handoff follows the liked WAV and exact clock across notes, edits and relinking',t=>{
  const {root,send,read,handoff}=session(t)
  const sourceWav=testWave(root)
  const mapped=send({...map,sourceWav,bpm:120,offsetSeconds:.25,sections:[section,{...section,id:'outro'}]})
  assert.equal(handoff().reference.status,'matched')
  assert.deepEqual(handoff().sections.map(x=>[x.startFrame,x.endFrameExclusive]),[[2000,34000],[34000,66000]])
  assert.equal(read().hash,mapped.hash)
  send(rehearsal())
  send({...rehearsal(),section:'outro'})
  const saved=send({action:'note',take,note:'synthetic'})
  const desk=handoff()
  assert.equal(desk.parent,saved.hash)
  assert.equal(desk.kit.length,saved.kit.lanes.length)
  assert.ok(desk.kit.every(x=>existsSync(x.path)))
  assert.ok(desk.parts.drums.muted)
  assert.equal(desk.parts.keys.current,null)
  assert.equal(desk.reference.warp,false)
  const copy=join(root,'copy.wav')
  const bytes=readFileSync(sourceWav)
  writeFileSync(copy,bytes)
  bytes[44]=1
  writeFileSync(sourceWav,bytes)
  assert.equal(handoff().reference.status,'changed')
  assert.throws(()=>send({action:'revise',take,reason:'test'}),/reference/)
  assert.throws(()=>send({action:'link',take,likes,sourceWav}),/different/)
  assert.equal(read().hash,saved.hash)
  rmSync(sourceWav)
  assert.equal(handoff().reference.status,'missing')
  send({action:'link',take,likes,sourceWav:copy})
  assert.equal(handoff().reference.status,'matched')
  send({action:'revise',take,reason:'test'})
  assert.deepEqual(handoff().kit,[])
  assert.equal(handoff().parts,null)
})

test('handoff never treats a label or unchecked likes as audio evidence',t=>{
  const {root,send,handoff,read}=session(t,[])
  const sourceWav=testWave(root)
  assert.equal(handoff().reference.status,'awaiting-selection')
  assert.throws(()=>send({action:'link',take,likes,sourceWav}))
  send({action:'select',likes})
  send(map)
  assert.equal(handoff().reference.status,'unlinked')
  assert.throws(()=>send({action:'link',take,likes:[],sourceWav}))
  const before=read()
  writeFileSync(sourceWav,'broken')
  assert.throws(()=>send({action:'link',take,likes,sourceWav}))
  assert.equal(read().hash,before.hash)
})

test('handoff preserves signed lead-in and flags a short reference without clipping the chart',t=>{
  const {root,send,handoff,read}=session(t)
  const sourceWav=testWave(root)
  send({action:'link',take,likes,sourceWav})
  const a=send({...map,bpm:120,offsetSeconds:-.125,sections:[{...section,bars:6}]})
  const h=handoff()
  assert.equal(h.sections[0].startFrame,-1000)
  assert.equal(h.sections[0].endFrameExclusive,95000)
  assert.match(h.warnings[0],/lead-in or tail/)
  assert.throws(()=>run('song','demo',null,['--handoff','--section','intro'],root),/separately/)
  assert.equal(read().hash,a.hash)
})

test('production rounds upward by five while source frames follow the recorded clock',t=>{
  for (const [source,target] of [[90,90],[90.01,95],[93.2,95],[95,95],[96,100],[104.9,105],[106,110]]) {
    const {root,send,handoff}=session(t)
    const out=send({...map,bpm:source,sourceWav:testWave(root)})
    assert.equal(out.bpm,target)
    assert.equal(out.sourceBpm,source)
    assert.equal(handoff().sections[0].endFrameExclusive,Math.round(480*8000/source))
    assert.ok(Math.abs(readPerformance(readFileSync(join(out.folder,'harmony.mid')),2).bpm-target)<.001)
  }
  const {send}=session(t)
  assert.throws(()=>send({...map,productionBpmOverride:0}),/BPM/)
  assert.equal(send({...map,productionBpmOverride:93.2}).bpm,93.2)
})

test('the shared room carries a Hybrid section through review and recall without a file exchange',t=>{
  const {root,send,read}=session(t)
  send(map)
  const room=(...args)=>run('rehearsal','demo',null,['--section','intro',...args],root)
  const q=rehearsal()
  assert.equal(room().context.chords,section.chords)
  for(const [from,to,tick,message] of q.exchange){
    const {version,score}=room()
    const p=q.players[from]
    const first=p && !score.players[from]
    const edit=first?{gesture:p.gesture,part:p.draft,...(from==='keys'?{keys:{lesson:p.lesson,vocabulary:[]}}:{})}:{}
    room('--post',JSON.stringify({version,from,to,tick,message,...edit}))
  }
  const state=room('--commit',room().version)
  assert.equal(state.phase,'comparison')
  assert.equal(read().take,take)
  const revision='song-'+state.revision+'-B-bass'
  assert.equal(room('--take',revision).project.role,'bass')
  assert.deepEqual(room().score.players.bass.draft,q.players.bass.draft)
  assert.deepEqual(room().score.locked,['bass'])
})

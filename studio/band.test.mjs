import { fileURLToPath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, realpathSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { run } from './cli.mjs'
import { forgeCore } from './synthetic-song.mjs'
import { store } from './store.mjs'

const example = () => JSON.parse(readFileSync(new URL('./band-example.json',import.meta.url)))
function room(t) {
  const root = mkdtempSync(join(realpathSync(tmpdir()),'rehearsal-'))
  t.after(() => rmSync(root,{recursive:true,force:true}))
  const path = join(root,'score.json')
  const rehearse = (q,audio=false) => {
    if (q) writeFileSync(path,JSON.stringify(q))
    return run('band','test',null,q ? ['--request',path,...(audio ? ['--audio'] : [])] : [],root)
  }
  rehearse.root = root
  return rehearse
}

function addSilentKeys(q) {
  q.players.keys = {
    gesture:'Listen through the whole passage and leave the keys chair silent.',
    lesson:'The arrangement already carries the harmony; silence keeps the vocal and guitar edges exposed.',
    vocabulary:[{id:'open-chair-01',kind:'silence',
      phrase:'The keys player marks the form and makes no attacks for the entire passage.',tags:['rest','subtraction']}],
    draft:[]
  }
  q.exchange.push(
    ['producer','keys',0,'Take the full passage off unless another player asks for a replacement accent.'],
    ['keys','producer',0,'I am sitting out; the harmony and texture are already complete.']
  )
  return q
}

function addKeys(q,file='scaler-performance.mid') {
  q.players.keys = {
    gesture:'Repeat a three-note upper cell, then let the filter movement answer the guitar cut.',
    lesson:'A short high-register answer can keep the harmony open while the bass owns the root.',
    vocabulary:[
      {id:'glass-cell-01',kind:'motif',phrase:'Three dry upper notes repeat, with the last note delayed on pass two.',tags:['jazzy','loop']},
      {id:'tape-breath-01',kind:'texture',phrase:'A filtered reverse swell ends before the vocal pickup.',tags:['experimental','space']}
    ],
    source:{kind:'scaler3-performance',file,performance:'User phrase · glass cell'},
    handoff:{platform:'Komplete 26 Ultimate',instrument:"Alicia's Keys",preset:'Concert Warm',channel:3,
      transpose:0,routing:'Kontakt stereo out to Keys group',notes:'Keep source timing; no global quantize.'},
    draft:[[240,720,74,66],[1200,1680,77,62],[2160,2640,81,70],[4080,4560,74,64]],
    reply:[[240,720,74,66],[1200,1680,77,62],[2280,2640,81,70],[4080,4560,74,64]]
  }
  q.anchors.push([2280,'keys',81])
  q.exchange.push(
    ['producer','keys',1920,'Keep the loop recognizable but leave the root to Simón.'],
    ['keys','guitar',2160,'Can your lift leave my delayed top note exposed?'],
    ['guitar','keys',2160,'I will stop before it; keep the texture out of the lyric pickup.']
  )
  return q
}

const scalerMidi = Buffer.from('4d546864000000060000000103c04d54726b0000000c00b0014000904a4000813c00ff2f00','hex')

function seedLegacy(band,q=example()) {
  const saved = store('band-test',band.root).commit(null,({write})=>{
    write('score.json',q)
    return {kind:'band',status:'proposal',roles:['drums','bass','guitar'],changed:[],qc:null}
  })
  return {saved,q}
}

test('rehearsal recalls the exchange and protects earlier parts across revisions', t => {
  const band = room(t), q = addSilentKeys(example())
  const a = band(q)
  assert.deepEqual(band().score,q)
  assert.deepEqual(a.changed,['drums','guitar'])
  assert.equal(existsSync(join(a.folder,'A-keys.mid')),false)
  assert.equal(a.history[0].keys.handoff,null)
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
    const q = addSilentKeys(example())
    edit(q)
    assert.throws(()=>band(q))
  }
  assert.equal(band(),null)
})

test('matched synthetic previews share a frame origin, rest and tail, failed render leaves head intact', t => {
  const band = room(t), q = addSilentKeys(example())
  q.locked = []
  const a = band(q,true)
  const {A,B} = a.qc
  assert.ok(Math.abs(A.lufs-B.lufs)<.25)
  assert.equal(A.frames,257455)
  assert.equal(B.frames,A.frames)
  const audio = readFileSync(join(a.folder,'B.wav')).subarray(-B.frames*4)
  assert.ok(audio.subarray(104727*4,104800*4).some(Boolean))
  assert.ok(!audio.subarray(183273*4).some(Boolean))
  const silent = addSilentKeys(example())
  silent.anchors = []
  silent.locked = []
  for (const p of Object.values(silent.players)) p.reply = []
  silent.parent = a.hash
  for (const role of Object.keys(silent.players))
    silent.players[role].draft = q.players[role].reply ?? q.players[role].draft
  assert.throws(()=>band(silent,true),/silence/)
  assert.equal(band().hash,a.hash)
})

test('Keys Forge archives Scaler 3, Komplete handoff, vocabulary, exports and history', t => {
  const band = room(t), q = addKeys(example())
  writeFileSync(join(band.root,'scaler-performance.mid'),scalerMidi)
  const a = band(q,true)
  assert.deepEqual(a.roles,['drums','bass','guitar','keys'])
  assert.deepEqual(a.changed,['drums','guitar','keys'])
  assert.equal(a.qc.A.frames,a.qc.B.frames)
  assert.deepEqual(readFileSync(join(a.folder,'keys-source.mid')),scalerMidi)
  assert.equal(readFileSync(join(a.folder,'A-keys.mid')).toString('ascii',0,4),'MThd')
  assert.equal(readFileSync(join(a.folder,'B-keys.mid')).toString('ascii',0,4),'MThd')
  assert.ok(forgeCore().parseMidiFile(readFileSync(join(a.folder,'B-keys.mid'))).tracks[0].notes
    .every(note=>note.channel===2))
  assert.equal(a.history[0].keys.handoff.instrument,"Alicia's Keys")
  assert.equal(a.history[0].keys.vocabulary.length,2)
  assert.match(a.history[0].keys.sourceHash,/^[a-f0-9]{64}$/)

  q.parent = a.hash
  for (const player of Object.values(q.players)) player.draft = player.reply ?? player.draft
  q.players.keys.reply = q.players.keys.draft.map(note=>[...note])
  q.players.keys.vocabulary.push({id:'mono-spark-01',kind:'accent',
    phrase:'One detuned mono-synth stab replaces a cymbal accent.',tags:['monark','subtraction']})
  q.players.keys.lesson = 'A single synth accent can replace, rather than double, the cymbal.'
  q.players.keys.handoff = {...q.players.keys.handoff,instrument:'Monark',preset:'Custom detuned spark'}
  rmSync(join(band.root,'scaler-performance.mid'))
  const b = band(q)
  assert.equal(b.revision,'r02')
  assert.deepEqual(readFileSync(join(b.folder,'keys-source.mid')),scalerMidi)
  assert.equal(b.history.length,2)
  assert.equal(b.history[0].keys.vocabulary.length,3)
  assert.equal(b.history[1].keys.vocabulary.length,2)
})

test('legacy three-player rooms recall, require keys on revision, then protect keys locks', t => {
  const band = room(t)
  assert.throws(()=>band(example()),/permanent band member/)
  const {saved:first,q:legacy} = seedLegacy(band)
  assert.deepEqual(band().score,legacy)
  assert.deepEqual(band().history[0].roles,['drums','bass','guitar'])
  const q = addKeys(example())
  writeFileSync(join(band.root,'scaler-performance.mid'),scalerMidi)
  q.parent = first.hash
  for (const role of ['drums','bass','guitar'])
    q.players[role].draft = q.players[role].reply ?? q.players[role].draft
  const joined = band(q)
  assert.deepEqual(joined.roles,['drums','bass','guitar','keys'])

  q.parent = joined.hash
  for (const player of Object.values(q.players)) player.draft = player.reply ?? player.draft
  q.locked = ['bass','keys']
  delete q.players.keys.reply
  const locked = band(q)
  q.parent = locked.hash
  q.players.keys.handoff = {...q.players.keys.handoff,preset:'Changed preset'}
  assert.throws(()=>band(q),/locked keys/)
  assert.equal(band().hash,locked.hash)
  q.players.keys.handoff = locked.score.players.keys.handoff
  writeFileSync(join(band.root,'scaler-performance.mid'),Buffer.concat([scalerMidi,Buffer.from([0])]))
  assert.throws(()=>band(q),/locked keys source/)
  assert.equal(band().hash,locked.hash)
})

test('reject malformed Keys Forge vocabulary without publishing a revision', t => {
  const band = room(t), q = addKeys(example())
  writeFileSync(join(band.root,'scaler-performance.mid'),scalerMidi)
  q.players.keys.vocabulary[1].id = q.players.keys.vocabulary[0].id
  assert.throws(()=>band(q),/keys vocabulary/)
  assert.equal(band(),null)
})

test('keys comparison uses the agreed backing, retains Scaler and refuses stale placement', t => {
  const band = room(t)
  const q = addKeys(example())
  writeFileSync(join(band.root,'scaler-performance.mid'),scalerMidi)
  const source = band(q)
  const path = join(band.root,'placement.json')
  const compare = changes => {
    writeFileSync(path,JSON.stringify({source:'Test Set 02',startBar:17,startSeconds:35,
      entranceBar:18,bpm:q.bpm,question:'Does the reply leave space?',...changes}))
    return run('band','test',null,['--compare-keys',path],band.root)
  }
  assert.throws(()=>compare({bpm:91.3}),/tempo/)
  assert.throws(()=>compare({entranceBar:19}),/entrance/)
  const result = compare({})
  assert.equal(result.sourceHash,source.hash)
  assert.equal(result.endBarExclusive,19)
  assert.equal(result.entranceSeconds,35+240/110)
  assert.deepEqual(result.keys.handoff,q.players.keys.handoff)
  for (const file of ['B-drums.mid','B-bass.mid','B-guitar.mid','B-keys.mid','keys-source.mid'])
    assert.deepEqual(readFileSync(join(result.folder,file)),readFileSync(join(source.folder,file)))
  assert.equal(compare({}).folder,result.folder)
  assert.equal(band().hash,source.hash)
  assert.throws(()=>compare({startBar:0}),/placement/)
})

test('eight-bar keys study renders matched passes with the chorus at bar five', t => {
  const band = room(t)
  const source = band(JSON.parse(readFileSync(new URL('./keys-example.json',import.meta.url))))
  const placement = new URL('./keys-placement.json',import.meta.url)
  const result = run('band','test',null,['--compare-keys',fileURLToPath(placement),'--audio'],band.root)
  assert.equal(result.entranceSeconds,9.6)
  assert.equal(result.endSeconds,19.2)
  assert.equal(result.qc.A.frames,969600)
  assert.equal(result.qc.B.frames,result.qc.A.frames)
  assert.ok(Math.abs(result.qc.A.lufs-result.qc.B.lufs)<0.25)
  assert.equal(source.score.players.keys.reply.length,8)
  const raw = label => readFileSync(join(result.folder,label+'-raw.wav'))
  assert.notDeepEqual(raw('A'),raw('B'))
})

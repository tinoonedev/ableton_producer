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

test('Dry guides preserve frame boundaries and pass local Bridge preview only after simulated approval',async t=>{
  const {bridge} = await import('./bridge.mjs')
  const {generate,root} = lab(t)
  const q = example()
  q.takes.heavy = {pattern:'chug',tone:'electric'}
  q.takes.cut = {pattern:'offbeat',tone:'nylon'}
  const {folder,guides} = generate(q,true)
  const levels = Object.values(guides).map(g=>g.lufs)
  assert.ok(Math.max(...levels)-Math.min(...levels)<=.5)
  const file = join(folder,'bridge-answer.json')
  const draft = JSON.parse(readFileSync(file))
  assert.throws(()=>bridge('test',['preview',file],root),/approved/)
  const wav = readFileSync(draft.guides[0].file)
  const data = wav.indexOf('data')+8
  assert.equal(guides.answer.frames,837818)
  assert.equal(wav.length-data,837818*4)
  assert.ok(wav.subarray(data,data+39273*4).every(x=>x===0))
  assert.ok(wav.readFloatLE(data+39274*4)!==0)
  assert.ok(wav.subarray(data+811636*4).every(x=>x===0))
  const simulated = join(root,'simulated.json')
  draft.guides[0].rights = 'original'
  writeFileSync(simulated,JSON.stringify({...draft,set:'fixture',maxCredits:1,localOnly:false,approvedForUpload:true}))
  assert.equal(bridge('test',['preview',simulated],root)[0].track,'guitar-A')
})

test('A silent guide fails the worker without publishing a revision',t=>{
  const {generate} = lab(t)
  const q = example()
  q.takes = {silent:{pattern:'lead',tone:'clean',edits:{1:[[0,1,1,0,1,'down']]}}}
  q.bars = ['Dm']
  assert.throws(()=>generate(q,true),/Guitar guide failed/)
  assert.equal(generate(),null)
})

test('Strumming changes direction, mutes, spacing and keeps skipped strings silent',()=>{
  const q = example()
  q.takes.sweep = {pattern:'strum',tone:'steel',steps:'d---u---x-------',spread:18}
  const {sweep} = composeGuitars(q)
  assert.deepEqual(sweep.slice(0,8).map(n=>n.string),[4,3,2,1,1,2,3,4])
  assert.equal(sweep[3].startTick,54)
  assert.equal(sweep[8].hand,'palm')
  assert.equal(sweep[8].endTickExclusive,2095)
  q.takes.sweep.spread = 31
  assert.throws(()=>composeGuitars(q),/spread/)
})

test('Independent pitch wheel and reset survive MIDI import, expressive guide renders',async t=>{
  const {spawnSync} = await import('node:child_process')
  const {generate} = lab(t)
  const q = example()
  q.takes = {answer:q.takes.answer}
  q.takes.answer.edits[1] = [[0,1920,2,3,90,'down',{bend:2,slide:3,vibrato:33}],[0,1920,1,1,78,'finger']]
  const {folder} = generate(q,true)
  const r = spawnSync('.venv/bin/python',['-c',`
import mido, sys
track = mido.MidiFile(sys.argv[1]).tracks[0]
assert sum(m.time for m in track)==30720
wheel = [m for m in track if m.type=='pitchwheel']
assert all(m.channel==1 for m in wheel)
assert wheel[-1].pitch==0 and max(m.pitch for m in wheel)>3500
assert any(m.type=='control_change' and m.control==6 and m.value==12 for m in track)
`,join(folder,'answer.mid')],{encoding:'utf8'})
  assert.equal(r.status,0,r.stderr)
  q.takes.answer.edits[1][0][6].slide = -4
  assert.throws(()=>composeGuitars(q),/slide/)
})

import { acousticBank } from './guitar/acoustic-bank.mjs'
import { acousticCatalogue, acousticPlan, acousticShortlist } from './guitar/acoustic.mjs'

test('Acoustic snapshots distinguish three instruments, shared patterns and Live evidence',()=>{
  assert.equal(acousticCatalogue.length,65)
  assert.equal(acousticCatalogue.flatMap(p=>p.slots).filter(s=>s.seconds!==undefined).length,12)
  for (const [bank,count] of Object.entries({sa1:102,six:102,twelve:49})) {
    const rows=acousticCatalogue.filter(p=>p.bank===bank)
    assert.ok(rows.every(p=>p.gesture && p.side>=0 && p.edge>0 && p.sound>0 &&
      p.slots.every((s,i)=>s.midi===36+i && s.midi<=43 && s.id>=0 && s.id<acousticBank[bank].count)))
    assert.equal(new Set(rows.flatMap(p=>p.slots.map(s=>s.id))).size,count)
  }
  assert.equal(acousticShortlist({section:'pre-chorus'}).role,'build')
  assert.equal(acousticShortlist({section:'chorus'}).options[0].midi,38)
  assert.equal(acousticShortlist({intent:'picked reply'}).options[0].name,'Arpeggios')
})

test('Kontakt companion preserves pitched takes, delay, switch changes, rests and recall',t=>{
  const {generate}=lab(t), q=example()
  q.bpm=120
  const before=generate(q)
  q.parent=before.hash
  q.acoustic={bank:'six',name:'Handmade',switches:[36,36,null,36,37,37,38,39]}
  const {folder}=generate(q)
  const {triggers}=JSON.parse(readFileSync(join(folder,'acoustic.json')))
  assert.deepEqual(triggers,acousticPlan(q))
  assert.deepEqual(readFileSync(join(folder,'answer.mid')),readFileSync(join(before.folder,'answer.mid')))
  assert.equal(readFileSync(join(folder,'Kontakt.mid')).toString('ascii',0,4),'MThd')
  assert.deepEqual(triggers.notes.filter(n=>n.pitch<57).map(n=>n.pitch),[36,36,37,38,39])
  assert.equal(triggers.notes[0].startTick,7680-134)
  assert.equal(triggers.notes[0].endTickExclusive,7680+134)
  assert.deepEqual(triggers.notes.filter(n=>n.startTick===7680).map(n=>n.pitch).sort(),[62,65,69])
  assert.equal(triggers.notes.at(-1).endTickExclusive,38400-960)
  q.acoustic.switches[0]=43
  assert.throws(()=>acousticPlan(q),/populated/)
  q.acoustic.name="John's Waltz"
  assert.throws(()=>acousticPlan(q),/meter/)
})

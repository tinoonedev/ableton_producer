import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { installed } from './theory/forge.mjs'
import { forgeCore } from './synthetic-song.mjs'
import { run } from './cli.mjs'

const plan = {title:'Fixture',bpm:108,seed:123,style:'alternative-rock',sections:[
  {id:'v',type:'Verse',bars:4,chords:'Am | F | C | G',energy:45},
  {id:'b',type:'Build',bars:2,chords:'Dm | E7',energy:65,meter:'7/8',group:'3+2+2'},
  {id:'c',type:'Chorus',bars:4,chords:'Am | F',energy:89,link:'v'}
]}
const read = (rev,file) => readFileSync(join(rev.folder,file))
const json = (rev,file) => JSON.parse(read(rev,file))
function setup(t) {
  const root = mkdtempSync(join(realpathSync(tmpdir()),'forge-song-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const path = join(root,'plan.json')
  return (p, ...args) => {
    if (p) writeFileSync(path,JSON.stringify(p))
    return run('forge','demo',null,p ? ['--request',path,...args] : args,root)
  }
}

test('full-song takes follow the exported kit, grouping and clock', {skip:!installed}, t=>{
  const generate = setup(t)
  const rev = generate(plan)
  for (const key of ['pocket','hook','melodic']) {
    const bass = json(rev,key+'-bass.json')
    const drum = forgeCore().parseMidiFile(read(rev,key+'-drums.mid'))
    assert.deepEqual(bass.guides.drums.notes,drum.tracks[0].notes)
    assert.equal(bass.sections[1].group,'3+2+2')
    assert.equal(bass.sections[2].link,'v')
    assert.equal(bass.rig.profile,2)
    for (const role of ['drums','bass']) {
      const clip = forgeCore().parseMidiFile(read(rev,key+'-'+role+'.mid'))
      assert.equal(clip.endTick,37440)
      assert.deepEqual(clip.meters.map(m=>m.tick),[0,15360,22080])
    }
  }
  assert.notDeepEqual(read(rev,'hook-bass.mid'),read(rev,'pocket-bass.mid'))
  assert.ok(rev.data.replies.length)
  assert.equal(generate().hash,rev.hash)
})

test('keep the chosen pair through a new seed and refuse stale or conflicting revisions',{skip:!installed},t=>{
  const generate = setup(t)
  const rev = generate(plan)
  const next = structuredClone(plan)
  next.parent = rev.hash
  next.seed++
  next.sections[0].keep = {take:'hook',reason:'Simulated pickup preference'}
  const result = generate(next)
  for (const role of ['drums','bass']) {
    const verse = (r,k)=>forgeCore().parseMidiFile(read(r,k+'-'+role+'.mid')).tracks[0].notes.filter(n=>n.tick<15360)
    assert.deepEqual(verse(result,'melodic'),verse(rev,'hook'))
  }
  assert.throws(()=>generate(next),/Stale/)
  next.parent = result.hash
  next.sections[0].chords = 'D'
  assert.throws(()=>generate(next),/Changed kept/)
  next.sections[1].group = '2+2'
  assert.throws(()=>generate(next),/grouping/)
  assert.equal(generate().hash,result.hash)
})

test('the duo leaves the fifth to bass and clears beat four in all eight chorus bars',{skip:!installed},t=>{
  const generate = setup(t)
  const q = JSON.parse(readFileSync(new URL('./forge-example.json',import.meta.url)))
  const rev = generate(q)
  const notes = key=>forgeCore().parseMidiFile(read(rev,'hook-'+key+'.mid')).tracks[0].notes
  const kicks = notes('drums').filter(n=>n.pitch===36)
  const bass = notes('bass')
  for (let bar=16; bar<24; bar++) {
    const at = bar*3840
    const local = rows=>rows.filter(n=>n.tick>=at && n.tick<at+3840)
    assert.deepEqual(local(kicks).map(n=>n.tick-at),[0,1920])
    const [root,fifth,last] = local(bass)
    assert.deepEqual(local(bass).map(n=>n.tick-at),[0,1440,1920])
    assert.equal(fifth.pitch-root.pitch,7)
    assert.equal(last.tick+last.duration-at,2700)
  }
})

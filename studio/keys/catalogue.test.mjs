import test from 'node:test'
import assert from 'node:assert/strict'
import { analyseTake, entryFor, shortlist, mergeEntries, applyEntry } from './catalogue.mjs'
import { composeKeys } from './core.mjs'

const section = {id:'verse',bars:2,chords:'Dm | Bb',energy:28,mode:'piano'}
const slow = {file:'Air.mid',edits:{1:[[0,4800,60,77],[10,600,64,80]],2:[]}}
const fast = {file:'Motor.mid',edits:{1:[],2:[]}}
for (const rows of Object.values(fast.edits))
  for (let t=0;t<3840;t+=480) rows.push([t,t+240,76,105])

test('Count rolled chords once, merge overlapping tails and preserve absolute silence',()=>{
  const stats = analyseTake(slow,2)
  assert.equal(stats.attacksPerBar,.5)
  assert.equal(stats.silencePct,37.5)
  assert.deepEqual(stats.range,[60,64])
  assert.equal(stats.longestGap,2880)
  assert.equal(stats.maxVoices,2)
  assert.equal(analyseTake(fast,2).offbeatPct,50)
})
test('Rank from the brief, flag stale harmony, reject clipped returns and leave sources unchanged',()=>{
  const a = entryFor(section,slow,{mood:'wistful',genre:'art rock'})
  const b = entryFor(section,fast,{mood:'urgent'})
  const bank = mergeEntries([b],[a,b])
  assert.equal(bank.length,2)
  assert.equal(shortlist(bank,section,{mood:'wistful',density:'sparse'})[0].name,'Air')
  assert.equal(shortlist(bank,section,{density:'busy',register:'high'})[0].name,'Motor')
  assert.equal(shortlist(bank,section,{vocal:true})[0].name,'Air')
  assert.equal(shortlist(bank,section,{},960).find(r=>r.name==='Motor').compatible,false)
  const changed = {...section,chords:'Em | C'}
  assert.throws(()=>applyEntry(changed,a),/chords/)
  assert.equal(shortlist(bank,changed)[0].compatible,false)
  const chosen = applyEntry(section,a)
  chosen.scaler.edits[1][0][2] = 72
  assert.equal(a.take.edits[1][0][2],60)
  assert.equal(section.scaler,undefined)
  assert.equal(composeKeys({sections:[chosen],bpm:100}).notes[0].pitch,72)
  assert.throws(()=>mergeEntries(bank,[{...a,take:{edits:{}}}]))
})

import { exampleBank, recommendations } from './catalogue.mjs'
import { build } from './build.mjs'
import { readFileSync, mkdtempSync, writeFileSync, rmSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { keys } from '../keys.mjs'

test('Each demo section has three independently playable proposals. The CLI records the same shortlist',t=>{
  const q = JSON.parse(readFileSync(new URL('../keys-song-example.json',import.meta.url)))
  q.catalogue = exampleBank(q)
  assert.equal(q.catalogue.length,21)
  q.sections[0].brief = {mood:'hypnotic',density:'busy'}
  const result = recommendations(q)
  assert.equal(result[0].matches[0].name,'Orbit · intro')
  for (const [i,r] of result.entries()) {
    assert.equal(r.matches.length,3)
    for (const {index} of r.matches) {
      const candidate = applyEntry(q.sections[i],q.catalogue[index])
      assert.equal(candidate.scaler.source,'forge-demo')
      assert.throws(()=>composeKeys({bpm:q.bpm,sections:[{...candidate,chords:'C'}]}),/harmony/)
      composeKeys({...q,sections:q.sections.with(i,candidate)})
    }
  }
  const root = mkdtempSync(join(realpathSync(tmpdir()),'keys-catalogue-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const request = join(root,'fixture.json')
  writeFileSync(request,JSON.stringify(q))
  const pack = keys('fixture',{request},root)
  assert.deepEqual(JSON.parse(readFileSync(join(pack.folder,'shortlist.json'))),result)
  const html = build()
  assert.ok(html.includes('id="cards"'))
  assert.doesNotThrow(()=>new Function(html.split('<script type="module">')[1].split('</script>')[0].replace(/^export /gm,'')))
})

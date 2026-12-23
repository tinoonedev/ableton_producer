import test from 'node:test'
import assert from 'node:assert/strict'
import { arrange, harmony, profiles, ensembleMidi, fromChart } from './ensemble.mjs'
const project = ()=>({format:'ensemble-1',bpm:96,seed:9,restTicks:120,motif:[69,72,76,74],sections:[
  {id:'one',bars:2,meter:'7/8',chords:'Dm9@4 G13@3 | Bbmaj7/F',layers:[{profile:'rhodes',top:[77,76,74]}]},
  {id:'two',bars:1,meter:'9/8',chords:'Em11 A7alt',layers:[{profile:'monark',motion:'reverse'}]}
]})
test('odd meter and chord weights preserve shared origin, top voice and final rest',()=>{
  const q=project(), a=arrange(q)
  assert.deepEqual(a,arrange(structuredClone(q)))
  assert.deepEqual(harmony(q.sections[0]).map(x=>x.start),[0,1920,3360])
  assert.equal(a.end,11040)
  assert.deepEqual(a.lanes[0].notes.filter(n=>n.hand==='top').map(n=>n.pitch),[77,76,74])
  assert.ok(a.lanes[1].notes.every(n=>n.startTick>=6720 && n.endTickExclusive<=10920))
  assert.equal(ensembleMidi(a)[9],1)
})

import { composeKeys } from './core.mjs'
import { readPerformance } from './scaler.mjs'
import { keys } from '../keys.mjs'
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { motions, shapes } from './ensemble.mjs'
import { build } from './build.mjs'

test('frozen sketch preserves manual rests and sounding note edges across reload',()=>{
  const chart=JSON.parse(readFileSync(new URL('../keys-song-example.json',import.meta.url)))
  chart.sections[0].edits={1:[],2:[[33,4300,68,101]]}
  const q=fromChart(chart)
  assert.deepEqual(arrange(JSON.parse(JSON.stringify(q))).lanes.filter(l=>!l.muted).flatMap(l=>l.notes),composeKeys(chart).notes)
  q.sections[0].chords='G'
  assert.throws(()=>arrange(q),/protected/)
})
test('all profiles and transformations yield bounded notes and monophonic lead',()=>{
  const q=project(),s=q.sections[0]
  for(const profile of Object.keys(profiles)) for(const motion of motions) for(const shape of shapes){
    s.layers=[{profile,motion,shape,source:[[125,850,61,100],[864,1800,72,91]]}]
    const ns=arrange(q).lanes[0].notes
    assert.ok(ns.length,profile+motion+shape)
    for(const [i,n] of ns.entries()){
      assert.ok(n.startTick<n.endTickExclusive&&n.endTickExclusive<=6720&&n.pitch>=21&&n.pitch<=108)
      if(i&&profile==='monark') assert.ok(ns[i-1].endTickExclusive<=n.startTick)
    }
  }
})
test('drum lock preserves ticks, replies respect vocal spans and context never exports',()=>{
  const q=project(),s=q.sections[0]
  s.band={drums:[[83,109,36,123],[1020,1100,38,86]],vocal:[[0,550,55,90],[800,2100,64,90]]}
  s.layers=[{profile:'piano',interaction:'lock'},{profile:'organ',interaction:'answer'}]
  const [lock,answer]=arrange(q).lanes
  assert.deepEqual([...new Set(lock.notes.map(n=>n.startTick))],[83,1020])
  assert.equal(answer.notes.length,2)
  assert.ok(answer.notes.every(n=>s.band.vocal.every(([a,b])=>n.endTickExclusive<=a||n.startTick>=b)))
  s.layers[1].solo=true
  assert.equal(arrange(q).lanes[0].muted,true)
})
test('fixed note overlap, final rest, controllers and broken shelf fail closed',()=>{
  const q=project(),l=q.sections[1].layers[0]
  Object.assign(l,{fixed:[[0,30,72,40],[29,400,72,60]],chart:q.sections[1].chords,length:4320})
  assert.throws(()=>arrange(q),/Overlap/)
  l.fixed=[[0,4201,72,90]]
  assert.throws(()=>arrange(q),/rest/)
  l.fixed=[]
  l.controls=[[4200,11,64]]
  assert.throws(()=>arrange(q),/outside/)
  l.controls=[[0,64,127],[20,'bend',-8192],[80,'pressure',37]]
  assert.deepEqual(arrange(q).lanes[1].events.slice(-3),[[10920,176,64,0],[10920,224,0,64],[10920,208,0]])
  q.shelf=[null]
  assert.throws(()=>arrange(q),/shelf/)
})
test('single meter MIDI round trip keeps 7/8 bar origins',()=>{
  const q=project()
  q.sections.pop()
  const a=arrange(q)
  const take=readPerformance(ensembleMidi(a,a.lanes[0]),2,120,'7/8')
  assert.deepEqual(Object.values(take.edits).flatMap((rs,i)=>rs.map(([a,b,p,v])=>[a+i*3360,b+i*3360,p,v])),
    a.lanes[0].notes.map(n=>[n.startTick,n.endTickExclusive,n.pitch,n.velocity]))
})
test('CLI revision saves aligned MIDI and dry PCM, preserves head after failure',t=>{
  const root=mkdtempSync(join(realpathSync(tmpdir()),'keys-mix-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const request=join(root,'request.json'),q=project()
  writeFileSync(request,JSON.stringify(q))
  const pack=keys('test',{request,audio:true},root)
  assert.equal(pack.instruments.length,2)
  assert.equal(readFileSync(join(pack.folder,'guide.wav')).length,44+2*345000)
  assert.deepEqual(readFileSync(join(pack.folder,'keys.mid')),Buffer.from(ensembleMidi(arrange(q))))
  assert.throws(()=>keys('test',{request},root),/Stale/)
  assert.deepEqual(keys('test',{},root),pack)
})
test('offline bundle has unique controls and both workspaces',()=>{
  const html=build(),ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
  assert.equal(ids.length,new Set(ids).size)
  for(const key of ['ensembleTab','mixCC','mixTransfer','proposalB','mixRollView','shelfItems','returns','bank']) assert.ok(ids.includes(key))
})

import { liveEvents } from './ensemble.mjs'
test('live audition uses section-relative time, sends note offs before retriggers',()=>{
  const q=project()
  Object.assign(q.sections[1].layers[0],{fixed:[[0,960,72,90],[960,1920,72,91]],length:4320,chart:'Em11 A7alt'})
  const a=arrange(q)
  assert.deepEqual(liveEvents(a,a.lanes[1]),[
    [0,[144,72,90]],[625,[128,72,0]],[625,[144,72,91]],[1250,[128,72,0]]
  ])
})
test('bundled controls copy a protected sketch, change layers, edit automation and undo',()=>{
  const html=build()
  class Control {
    constructor(text='',value=''){Object.assign(this,{textContent:text,value,options:[{},{}],clientWidth:800,clientHeight:220})}
    add(){}
    append(){}
    replaceChildren(...children){this.children=children}
    getContext(){return {scale(){},fillText(){},fillRect(){}}}
  }
  const nodes=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],new Control()]))
  const doc={getElementById:id=>nodes[id],createElement:()=>new Control()}
  const code=html.split('<script type="module">')[1].split('</script>')[0].replace(/^export /gm,'')
  new Function('document','window','Option',code)(doc,{addEventListener(){}},Control)
  nodes.ensembleTab.onclick()
  assert.equal(nodes.mixProfile.value,'rhodes')
  nodes.bring.onclick()
  assert.equal(nodes.mixProfile.disabled,true)
  nodes.mixChords.value='Em9'
  nodes.mixChords.onchange()
  assert.match(nodes.mixStatus.textContent,/protected/)
  const before=nodes.mixNotes.value
  nodes.freezeLayer.onclick()
  assert.equal(nodes.mixProfile.disabled,false)
  nodes.restoreNotes.onclick()
  assert.equal(nodes.mixNotes.value,before)
  nodes.addLayer.onclick()
  nodes.mixProfile.value='organ'
  nodes.mixProfile.onchange()
  nodes.swell.onclick()
  nodes.pedal.onclick()
  assert.match(nodes.mixCC.value,/64, 127/)
  assert.match(nodes.mixInfo.textContent,/Vintage Organs/)
  nodes.mixUndo.onclick()
  assert.doesNotMatch(nodes.mixCC.value,/64, 127/)
  nodes.classicTab.onclick()
  assert.equal(nodes.classic.hidden,false)
})

import { characters } from './ensemble.mjs'
test('character presets, contour transfer and shelf sources stay independent',()=>{
  const q=project(),s=q.sections[0]
  s.layers=Object.values(characters)
  assert.ok(arrange(q).lanes.every(l=>l.notes.length))
  const source=[[10,340,61,123],[11,340,68,67],[600,1320,71,92]]
  const original=structuredClone(source)
  for(const transfer of ['groove','rhythm','contour','simplify','dynamics','develop']){
    s.layers=[{profile:'piano',motion:'scaler',transfer,source}]
    const ns=arrange(q).lanes[0].notes
    assert.equal(ns[0].startTick,10)
    assert.ok(ns.some(n=>n.startTick===600))
    if(transfer==='simplify') assert.equal(ns.length,2)
    assert.deepEqual(source,original)
  }
})

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isDeepStrictEqual as same } from 'node:util'
import { id, requireThat as check } from './contracts/index.mjs'
import { store } from './store.mjs'
import { forgeCore } from './synthetic-song.mjs'
import { bassRuntime, exportProject } from './theory/forge.mjs'

const takes = {
  pocket:{role:'Foundation',density:32,kick:92,energy:-10},
  hook:{role:'Riff',density:58,kick:78,energy:6},
  melodic:{role:'Countermelody',density:55,kick:48,energy:0}
}
const read = file => JSON.parse(readFileSync(file,'utf8'))
const int = (n,a,b) => Number.isInteger(n) && n>=a && n<=b

function timeline(q) {
  const core = forgeCore()
  check(typeof q.title === 'string' && q.title.trim() && int(q.bpm,40,240) && int(q.seed,1,1e9) &&
    core.styles.some(s=>s.key === q.style),'Expected title, BPM, seed and Drumforge style')
  check(Array.isArray(q.sections) && int(q.sections.length,1,64),'Expected 1–64 sections')
  const ids = new Set()
  let end = 0
  const sections = q.sections.map(s=>{
    check(id(s.id) && !ids.has(s.id) && (!s.link || ids.has(s.link)) && int(s.bars,1,32) &&
      int(s.energy,0,100) && typeof s.chords === 'string' && typeof s.type === 'string','Invalid section '+s.id)
    if (s.agreement) check(Object.hasOwn(takes,s.agreement.take),'Unknown agreement take')
    ids.add(s.id)
    const meter = s.meter ?? '4/4'
    const preset = core.meterPresets.find(m=>m.key === meter)
    const group = s.group ?? (meter === '4/4' ? '2+2' : undefined)
    check(preset?.groupings.some(g=>g.join('+') === group),'Specify meter and grouping for '+s.id)
    const start = end, bar = 3840*preset.numerator/preset.denominator
    end += bar*s.bars
    return {id:s.id,start,end,bar,meter,group}
  })
  check(end <= 3840*256,'Limit the plan to 256 four-quarter bars')
  return {bpm:q.bpm,sections,end}
}

function kitFor(q,clock,key,index) {
  const seed = q.seed+index*100003
  const sections = q.sections.map((s,i)=>{
    const m = clock.sections[i]
    const [numerator,denominator] = m.meter.split('/').map(Number)
    return {id:s.id,type:s.type,bars:s.bars,steps:{},fill:s.fill ?? false,seed:seed+991*i,
      energy:Math.min(100,Math.max(0,s.energy+takes[key].energy)),
      meter:{numerator,denominator,grouping:m.group.split('+').map(Number)}}
  })
  return {version:4,title:q.title+' '+key,genre:q.style,drummer:'studio',personaId:'main',
    personas:[{id:'main',name:'León',style:q.style,feel:'studio',virtuoso:true}],
    drumMap:'gm',tempo:q.bpm,swing:0,humanize:0,fillIntensity:55,seed,meter:sections[0].meter,sections}
}

function bassFor(q,clock,key,kit,guide,locked) {
  const api = bassRuntime()
  const {role,density,kick} = takes[key]
  const sections = q.sections.map((s,i)=>{
    const m = clock.sections[i]
    return Object.assign(api.section(s.type,s.bars,s.chords,m.meter),{
      id:s.id,group:m.group,role,density,kick,energy:kit.sections[i].energy,low:28,high:52,
      ...(s.link ? {link:s.link} : {})
    })
  })
  const project = {version:1,title:kit.title,sections,players:api.roster,tempos:[{tick:0,bpm:q.bpm}],
    guides:{drums:guide},rig:{...api.defaultRig,profile:2,offset:0}}
  if (q.vocal) {
    check(Array.isArray(q.vocal) && q.vocal.every(([a,b])=>int(a,0,clock.end-1) && int(b,a+1,clock.end)),
      'Invalid vocal spans')
    project.guides.vocal = {name:'Phrasing only',end:clock.end,offset:0,loop:false,
      notes:q.vocal.map(([tick,end])=>({tick,duration:end-tick,pitch:60,velocity:64})).sort((a,b)=>a.tick-b.tick)}
  }
  for (const [i,s] of sections.entries()) {
    if (locked.has(i)) {
      sections[i] = locked.get(i)
      continue
    }
    const [take] = api.generate(project,s,1,kit.sections[i].seed)
    check(take,'No bass take for '+s.id)
    take.id = s.active = key+'-'+s.id
    take.notes.forEach((n,j)=>{ n.id = take.id+'-'+j })
    s.takes = [take]
    const section = q.sections[i]
    if (section.agreement?.take === key) agreement(section,s,kit.sections[i],clock.sections[i])
  }
  return structuredClone(project)
}

// A negotiated pattern replaces only the active take. Keep the generated draft in Bassforge.
function agreement(s,part,drums,m) {
  const {kick,bass,exchange} = s.agreement
  check(Array.isArray(exchange) && ['drums','bass'].every(role=>exchange.some(([from,line])=>
    from === role && typeof line === 'string' && line.trim())),'Include both players in the exchange')
  check(kick.every(step=>int(step,0,m.bar/240-1)) && bass.length && s.bars%bass.length === 0,
    'Invalid repeating agreement')
  for (let step=0; step<m.bar/240; step++) drums.steps['36:'+step] = kick.includes(step)
  const notes = []
  for (let bar=0; bar<s.bars; bar++) {
    let release = 0
    for (const [a,b,p,v] of bass[bar%bass.length]) {
      check(int(a,release,m.bar-1) && int(b,a+1,m.bar) && int(p,part.low,part.high) && int(v,1,127),
        'Invalid agreed bass note')
      notes.push({id:s.id+'-'+notes.length,t:bar*m.bar+a,d:b-a,p,v,fx:'Open',shift:0})
      release = b
    }
  }
  part.active = 'duo-'+s.id
  part.takes.push({id:part.active,name:'Duo',notes})
}

const inside = (events,m) => events.filter(n=>n.tick<m.end && n.tick+n.duration>m.start)
function build(q,clock,key,index,previous) {
  const kit = kitFor(q,clock,key,index)
  const replies = []
  const locked = new Map()
  for (const [i,s] of q.sections.entries()) {
    if (!s.keep) continue
    const {take,reason} = s.keep
    check(previous && Object.hasOwn(takes,take) && typeof reason === 'string' && reason.trim(),
      'Keep requires a prior take and reason')
    const old = previous.data.clock.sections[i]
    check(previous.data.clock.bpm === q.bpm && same(old,clock.sections[i]) &&
      previous.data.plan.sections[i].chords === s.chords && previous.data.plan.sections[i].type === s.type,
      'Changed kept section '+s.id)
    const load = role=>read(join(previous.folder,take+'-'+role+'.json'))
    kit.sections[i] = load('drums').sections[i]
    locked.set(i,load('bass').sections[i])
  }
  const draft = exportProject('drums',kit,clock)
  const guide = {name:'Drumforge',notes:draft.notes,end:clock.end,offset:0,loop:false,kick:36,snare:38,hat:42}
  const bass = bassFor(q,clock,key,kit,guide,locked)
  const line = exportProject('bass',bass,clock)
  for (const [i,m] of clock.sections.entries()) {
    const s = q.sections[i], drum = kit.sections[i]
    if (locked.has(i)) {
      continue
    } else if (s.agreement && key === s.agreement.take) {
      replies.push({section:s.id,exchange:s.agreement.exchange})
    } else if (key === 'hook') {
      // One extra kick per phrase at most. Stay inside the loader's reliable 64th-step range.
      const kicks = inside(draft.notes,m).filter(n=>n.pitch===36)
      for (const n of inside(line.notes,m)) {
        const t = Math.round((n.tick-m.start)/240)*240
        if (Math.abs(n.tick-m.start-t)>60 || t%m.bar<=0 || t%m.bar>=1440 ||
            kicks.some(k=>Math.abs(k.tick-m.start-t)<360)) continue
        drum.steps[Math.floor(t/m.bar)+':36:'+t%m.bar/60] = 86
        replies.push({section:s.id,source:'automatic',bassTick:n.tick,action:'reinforce bass with kick'})
        break
      }
    }
  }
  const drums = exportProject('drums',kit,clock)
  bass.guides.drums.notes = drums.notes
  for (const [role,clip] of [['bass',line],['drums',drums]]) {
    check(clip.notes.length && clip.notes.every(n=>n.tick>=0 && n.tick+n.duration<=clock.end),'Empty or late '+role)
    for (const i of locked.keys()) {
      const m = clock.sections[i]
      const file = q.sections[i].keep.take+'-'+role+'.mid'
      const prior = forgeCore().parseMidiFile(readFileSync(join(previous.folder,file)))
      check(same(inside(clip.notes,m),inside(prior.tracks[0].notes,m)),'Changed kept '+role+' in '+m.id)
    }
  }
  for (const reply of replies) {
    const m = clock.sections.find(s=>s.id === reply.section)
    const kicks = inside(drums.notes,m).filter(n=>n.pitch===36).map(n=>n.tick)
    if (reply.source === 'automatic') {
      const hit = kicks.find(t=>Math.abs(t-reply.bassTick)<120)
      check(hit !== undefined,'Missing drum reply in '+m.id)
      reply.kickTick = hit
      continue
    }
    const {kick} = q.sections.find(s=>s.id===m.id).agreement
    const expected = []
    for (let t=m.start; t<m.end; t+=m.bar) for (const step of kick) expected.push(t+step*240)
    check(same(kicks,expected),'Agreed kick changed in '+m.id)
    const part = bass.sections.find(s=>s.id===m.id)
    const notes = part.takes.find(t=>t.id===part.active).notes
    check(same(inside(line.notes,m).map(n=>[n.tick,n.duration,n.pitch,n.velocity]),
      notes.map(n=>[m.start+n.t,n.d,n.p,n.v])),'Agreed bass changed in '+m.id)
  }
  return {kit,bass,drums,line,replies,draft}
}

export function forgeSong(song,opt,root) {
  const db = store('forge-'+song,root)
  const previous = db.head()
  if (!opt.request) return previous
  const plan = read(opt.request)
  check((plan.parent ?? null) === (previous?.hash ?? null),'Stale parent. Recall the latest forge revision.')
  const clock = timeline(plan)
  const versions = Object.keys(takes).map((key,i)=>[key,build(plan,clock,key,i,previous)])
  return db.commit(previous?.hash ?? null,({write})=>{
    const replies = []
    write('plan.json',plan)
    for (const [key,v] of versions) {
      write(key+'-drums.json',v.kit)
      write(key+'-bass.json',v.bass)
      write(key+'-drums.mid',v.drums.bytes)
      write(key+'-bass.mid',v.line.bytes)
      write(key+'-draft.mid',v.draft.bytes)
      replies.push(...v.replies.map(r=>({take:key,...r})))
    }
    return {plan,clock,replies,status:'proposal'}
  })
}

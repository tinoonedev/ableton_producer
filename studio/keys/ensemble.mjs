import { chordTones, composeKeys } from './core.mjs'

// All performance decisions are local to a layer. Pitches are sounding MIDI notes.
export const profiles = {
  piano:['Alicia’s Keys','roll',.86,17],
  rhodes:['Scarbee Mark I','late',.71,10],
  wurli:['Scarbee A-200','chop',.39,6],
  organ:['Vintage Organs','hold',.99,0],
  clav:['Scarbee Clavinet','funk',.19,3],
  monark:['Monark','line',.97,0],
  pad:['Massive X','hold',.98,48],
  texture:['Absynth 6','drift',.94,107],
  cinema:['Erosia','roll',.98,135],
  tape:['Mellotron','drift',.76,32]
}
export const characters={
  intimate:{profile:'piano',shape:'close',energy:26,roll:'down',touch:12},
  bittersweet:{profile:'rhodes',shape:'rootless',energy:41,interaction:'float'},
  psychedelic:{profile:'texture',shape:'quartal',motion:'phase',cycle:7,energy:32},
  progressive:{profile:'clav',motion:'poly',pulses:5,cycle:7,energy:68},
  soulful:{profile:'wurli',shape:'rootless',ornament:'grace',energy:62},
  dark:{profile:'pad',shape:'close',octave:-1,energy:34},
  cinematic:{profile:'cinema',shape:'open',left:true,energy:46},
  minimalist:{profile:'tape',shape:'minimal',energy:28},
  vintage:{profile:'organ',shape:'drop-2',energy:72},
  experimental:{profile:'monark',motion:'euclidean',cycle:11,pulses:5,energy:52}
}
export const interactions=['free','lock','answer','interlock','float','support','counterpoint','withdraw']
export const shapes=['close','rootless','open','drop-2','quartal','minimal']
export const motions=['native','motif','reverse','invert','fragment','augment','diminish','displace','reharmonise','omit','euclidean','phase','poly','scaler']
const ensure=(v,msg)=>{if(!v) throw Error(msg)}
const whole=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const limitTo=(n,min,max)=>Math.max(min,Math.min(n,max))
function meterTicks(meter='4/4'){
  const m=/^([1-9]|1[0-6])\/(4|8|16)$/.exec(meter)
  ensure(m,'Use a meter such as 7/8')
  return +m[1]*3840/+m[2]
}
export function harmony(s){
  const size=meterTicks(s.meter), cycle=s.chords.split('|')
  ensure(whole(s.bars,1,256)&&cycle.length<=s.bars,'Check bars and chord cycle')
  return Array.from({length:s.bars},(_,i)=>{
    const parts=cycle[i%cycle.length].trim().split(/\s+/).map(x=>{
      const [symbol,w='1',...extra]=x.split('@')
      ensure(!extra.length&&whole(+w,1,32),'Use chord@weight')
      return {symbol,weight:+w,...chordTones(symbol)}
    })
    ensure(parts.length<=8,'Use up to eight chords per bar')
    const total=parts.reduce((a,b)=>a+b.weight,0)
    let sum=0
    const edge=()=>i*size+Math.round(size*sum/total)
    return parts.map(p=>{
      const start=edge()
      sum+=p.weight
      return {...p,start,end:edge(),bar:i}
    })
  }).flat()
}
function nearest(pcs,target,lo,hi){
  const pool=[]
  for(let p=lo;p<=hi;p++) if(pcs.includes(p%12)) pool.push(p)
  ensure(pool.length,'No playable voicing in range')
  return pool.sort((a,b)=>Math.abs(a-target)-Math.abs(b-target))[0]
}
function hand(h,shape,previous,top){
  const pcs=h.tones.map(n=>n%12)
  if(shape==='rootless') pcs.shift()
  if(h.tones.length>4&&shape!=='quartal'){
    // Prefer third, seventh and colour tone over a doubled bass or fifth.
    pcs.splice(0,pcs.length,...[h.tones[1],h.tones[3],h.tones.at(-1)].map(n=>n%12))
  }
  const high=top??nearest(pcs,previous.at(-1),60,84)
  ensure(whole(high,48,96),'Top voice range is 48–96')
  const notes=[high]
  for(let i=1;i<(shape==='minimal'?2:3);i++){
    const last=notes[0]
    const pitch=shape==='quartal'?last-5:nearest(pcs,previous.at(-i-1)??last-4,last-12,last-1)
    if(high-pitch>12) break
    notes.unshift(pitch)
  }
  if(shape==='open'||shape==='drop-2'){
    const idx=shape==='open'?0:notes.length-2
    notes[idx]-=12
    notes.sort((a,b)=>a-b)
  }
  return notes
}
function randomStream(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
function pattern(layer,h,keys,type,motif,source){
  const {motion='native',cycle=7,pulses=3}=layer
  const span=h.end-h.start, top=keys.at(-1)
  const sequence=[]
  const push=(at,pitches,duration,velocity)=>sequence.push({at,pitches,duration,velocity})
  if(motion==='scaler'){
    ensure(source?.length,'Capture or import a Scaler phrase first')
    const method=layer.transfer??'groove'
    ensure(['groove','rhythm','contour','simplify','dynamics','develop'].includes(method),'Unknown transfer')
    let last=-Infinity
    for(const [a,b,p,v] of source){
      if(a<h.start||a>=h.end) continue
      if(method==='simplify'&&a-last<480) continue
      const pitch=nearest(h.tones.map(n=>n%12),p,21,108)
      if(method==='rhythm'||method==='dynamics'){
        if(a-last<=48) continue
        push(a-h.start,keys,b-a,method==='dynamics'?v:undefined)
      }else{
        push(a-h.start,[pitch],b-a,method==='contour'?undefined:v)
        if(method==='develop'&&b-a>720) push(b-h.start-240,[keys.at(-1)],220,Math.max(1,v-12))
      }
      last=a
    }
  }else if(['euclidean','phase','poly'].includes(motion)){
    ensure(whole(cycle,2,32)&&whole(pulses,1,cycle),'Check cycle and pulses')
    const step=motion==='poly'?3840/pulses:480
    for(let j=Math.ceil(h.start/step);Math.round(j*step)<h.end;j++){
      if(motion==='euclidean'&&j*pulses%cycle>=pulses) continue
      const at=Math.round(j*step)-h.start+(motion==='phase'?j*13%240:0)
      push(at,[keys[j%cycle%keys.length]],Math.round(step*.7))
    }
  }else if(motion!=='native'||type==='line'){
    let line=motif.slice()
    if(motion==='reverse') line.reverse()
    if(motion==='fragment') line=line.slice(0,2)
    if(motion==='omit') line.pop()
    const step=motion==='augment'?960:motion==='diminish'?240:480
    for(let j=Math.ceil(h.start/step);j*step<h.end;j++){
      let p=line[j%motif.length]
      if(p===undefined) continue
      if(motion==='invert') p=2*motif[0]-p
      if(motion==='reharmonise'||motion==='native') p=nearest(h.tones.map(n=>n%12),p,36,96)
      push(j*step-h.start+(motion==='displace'?240:0),[p],step)
    }
  }else{
    const hits={roll:[0],late:[.125],chop:[0,.375,.75],funk:[.125,.3125,.625,.875],hold:[0],drift:[0]}[type]
    hits.forEach((f,i)=>push(Math.round(f*span),type==='drift'?[keys[0],top]:keys,
      Math.round(span*((hits[i+1]??1)-f))))
  }
  return sequence
}
function checkRows(rows,length,context=false){
  ensure(Array.isArray(rows)&&rows.length<=16384,'Use a list of note rows')
  for(const row of rows){
    ensure(Array.isArray(row)&&row.length===4,'Expected [start,end,pitch,velocity]')
    const [a,b,p,v]=row
    ensure(whole(a,0,length-1)&&whole(b,a+1,length)&&whole(p,context?0:21,context?127:108)&&whole(v,1,127),'Check note bounds, pitch and velocity')
  }
}
function perform(s,l,chords,length,motif,seed){
  const {profile,shape='close',interaction='free',motion='native',touch=8,energy=55,roll='up'}=l
  ensure(Object.hasOwn(profiles,profile)&&shapes.includes(shape)&&interactions.includes(interaction)&&motions.includes(motion),'Unknown player setting')
  ensure(whole(touch,0,60)&&whole(energy,0,100)&&whole(l.octave??0,-2,2),'Check touch, energy and octave')
  const [,type,gate,spread]=profiles[profile]
  const random=randomStream(seed)
  const notes=[], band=s.band??{}
  const rhythm=[...band.drums??[],...band.bass??[]].sort((a,b)=>a[0]-b[0])
  const busy=[...rhythm,...band.guitar??[]]
  const voice=band.vocal??[]
  let prior=[65,69,74]
  if(l.source) checkRows(l.source,length)
  if(l.top) ensure(Array.isArray(l.top)&&l.top.length<=chords.length,'Use one top pitch per chord')
  for(const [i,h] of chords.entries()){
    const keys=hand(h,shape,prior,l.top?.[i])
    prior=keys
    const attacks=pattern(l,h,keys,type,motif,l.source)
    if(l.ornament==='grace'&&attacks.length&&motion!=='scaler'){
      const first=attacks[0],p=first.pitches.at(-1)
      if(first.duration>240&&p>21){
        attacks.unshift({at:first.at,pitches:[p-1],duration:95,velocity:36})
        first.at+=110
        first.duration-=110
      }
    }
    if(interaction==='lock'){
      ensure(rhythm.length,'Lock needs drums or bass')
      attacks.length=0
      for(const a of new Set(rhythm.filter(r=>r[0]>=h.start&&r[0]<h.end).map(r=>r[0])))
        attacks.push({at:a-h.start,pitches:keys,duration:480})
    }
    if(interaction==='answer'){
      ensure(voice.length,'Answer needs vocal phrases')
      attacks.length=0
      for(const [,b] of voice) if(b+120>=h.start&&b+120<h.end)
        attacks.push({at:b+120-h.start,pitches:[keys.at(-1)],duration:720})
    }
    if(interaction==='support') attacks.splice(0,attacks.length,{at:0,pitches:keys.slice(-2),duration:h.end-h.start})
    if(l.left && profile!=='monark' && motion!=='scaler' && !['answer','lock'].includes(interaction)){
      const span=h.end-h.start
      const bass=l.pedalNote??h.low
      ensure(whole(bass,24,60),'Left pedal note range is 24–60')
      attacks.push({at:0,pitches:[bass],duration:Math.round(span*.6),left:true})
      if(l.walk&&span>=960) attacks.push({at:Math.round(span*.75),pitches:[bass+7],duration:Math.floor(span*.24),left:true})
    }
    for(const attack of attacks){
      let a=h.start+attack.at
      if(interaction==='interlock'){
        while(a<h.end&&busy.some(([x])=>Math.abs(x-a)<120)) a+=240
      }
      if(interaction==='float') a+=180
      if(a>=h.end) continue
      let pitches=attack.pitches.slice()
      if(interaction==='counterpoint'){
        const v=voice.find(([x,y])=>x<=a&&y>a)
        if(v) pitches=[nearest(h.tones.map(n=>n%12),132-v[2],52,84)]
      }
      if(profile==='monark') pitches=pitches.slice(-1)
      if(roll==='down') pitches.reverse()
      for(const [j,p] of pitches.entries()){
        const pitch=p+12*(l.octave??0)
        ensure(whole(pitch,21,108),'Pitch out of range')
        const exact=interaction==='lock'||motion==='scaler'||interaction==='answer'
        const startTick=a+(exact?0:Math.round(random()*touch)+j*(roll==='flat'?0:spread))
        let endTickExclusive=Math.min(h.end,a+Math.round(attack.duration*(motion==='scaler'?1:gate))-j*3)
        if(['answer','withdraw'].includes(interaction)){
          for(const [x,y] of voice) if(y>startTick) endTickExclusive=Math.min(endTickExclusive,x)
        }
        if(startTick>=endTickExclusive) continue
        const hand=attack.left||p<keys.at(-1)-12?'left':p===keys.at(-1)?'top':'right'
        const velocity=attack.velocity??limitTo(Math.round(34+energy*.67+(hand==='top'?9:-4)+
          Math.sin(Math.PI*startTick/length)*6+(random()-.5)*touch*.45),1,127)
        notes.push({startTick,endTickExclusive,pitch,velocity,hand})
      }
    }
  }
  return notes
}

function controls(layer,length){
  const rows=layer.controls??[]
  ensure(Array.isArray(rows)&&rows.length<=4096,'Invalid automation')
  const result=[]
  for(const row of rows){
    ensure(Array.isArray(row)&&row.length===3,'Expected [tick,controller,value]')
    const [at,cc,v]=row
    ensure(whole(at,0,length-1),'Controller outside section')
    if(cc==='bend'){
      ensure(whole(v,-8192,8191),'Invalid bend')
      result.push([at,224,(v+8192)&127,(v+8192)>>7])
    }else if(cc==='pressure'){
      ensure(whole(v,0,127),'Invalid pressure')
      result.push([at,208,v])
    }else{
      ensure(whole(cc,0,119)&&whole(v,0,127),'Invalid CC')
      result.push([at,176,cc,v])
    }
  }
  for(const cc of new Set(rows.map(r=>r[1]))){
    result.push(cc==='bend'?[length,224,0,64]:cc==='pressure'?[length,208,0]:
      [length,176,cc,cc===11||cc===7?127:0])
  }
  return result
}
function resolveNotes(notes,fixed,mono){
  const active=new Map()
  notes.sort((a,b)=>a.startTick-b.startTick||a.pitch-b.pitch)
  for(const n of notes){
    const key=mono?0:n.pitch,prev=active.get(key)
    if(prev&&prev.endTickExclusive>n.startTick){
      ensure(!fixed,'Overlap in fixed performance')
      prev.endTickExclusive=n.startTick
    }
    active.set(key,n)
  }
  return notes.filter(n=>n.startTick<n.endTickExclusive)
}
export function arrange(q){
  ensure(q.format==='ensemble-1'&&whole(q.bpm,40,240)&&whole(q.seed,0,2147483647),'Check format, BPM and seed')
  ensure(Array.isArray(q.motif)&&whole(q.motif.length,1,32)&&q.motif.every(n=>whole(n,21,108)),'Use 1–32 MIDI pitches')
  ensure(Array.isArray(q.sections)&&whole(q.sections.length,1,256),'Check sections')
  ensure(whole(q.restTicks??0,0,3932160),'Invalid final rest')
  if(q.shelf!==undefined){
    ensure(Array.isArray(q.shelf)&&q.shelf.length<=512,'Invalid performance shelf')
    for(const item of q.shelf){
      ensure(item&&whole(item.stars,0,5)&&Object.hasOwn(profiles,item.profile)&&whole(item.bars,1,256)&&typeof item.sound==='string'&&typeof item.name==='string','Invalid shelf entry')
      const span=meterTicks(item.meter)*item.bars
      checkRows(item.notes,span)
      controls(item,span)
    }
  }
  const lanes=[],sections=[],warnings=[],ids=new Set()
  let end=0,bars=0
  for(const [i,s] of q.sections.entries()){
    ensure(typeof s.id==='string'&&/^[a-z0-9][a-z0-9_-]{0,39}$/.test(s.id)&&!ids.has(s.id),'Use unique section IDs')
    ids.add(s.id)
    const chords=harmony(s),length=chords.at(-1).end,start=end
    bars+=s.bars
    ensure(bars<=256&&Array.isArray(s.layers)&&whole(s.layers.length,1,15),'Use up to 256 bars and 15 layers per section')
    end+=length
    const stop=length-(i===q.sections.length-1?q.restTicks??0:0)
    ensure(whole(stop,1,length),'Keep final rest inside the last section')
    sections.push({id:s.id,start,end,meter:s.meter??'4/4'})
    for(const rows of Object.values(s.band??{})) checkRows(rows,length,true)
    const solo=s.layers.some(l=>l.solo)
    const sounding=new Map()
    for(const [j,l] of s.layers.entries()){
      ensure(Object.hasOwn(profiles,l.profile)&&whole(l.seed??q.seed,0,2147483647),'Check profile and seed')
      const sound=l.sound||profiles[l.profile]?.[0]
      ensure(typeof sound==='string'&&sound.length<=120,'Check instrument name')
      let notes
      if(l.fixed){
        checkRows(l.fixed,length)
        ensure(l.chart===s.chords&&l.length===length,'Fixed take protected. Unfreeze before changing chart or length.')
        ensure(l.fixed.every(r=>r[1]<=stop),'Fixed take crosses final rest')
        notes=l.fixed.map(([startTick,endTickExclusive,pitch,velocity])=>({startTick,endTickExclusive,pitch,velocity}))
      }else{
        notes=perform(s,l,chords,length,q.motif,(l.seed??q.seed)+i*7919+j*131)
        for(const n of notes) n.endTickExclusive=Math.min(stop,n.endTickExclusive)
      }
      notes=resolveNotes(notes,!!l.fixed,!l.fixed&&l.profile==='monark')
      const muted=!!l.mute||solo&&!l.solo
      let overlap=0
      if(!muted) for(const n of notes){
        const others=sounding.get(n.pitch)??[]
        if(others.some(p=>p.endTickExclusive>n.startTick&&p.startTick<n.endTickExclusive)) overlap++
        others.push(n)
        sounding.set(n.pitch,others)
      }
      if(!muted && s.band){
        const clashes=notes.filter(n=>['bass','guitar'].some(role=>s.band[role]?.some(([a,b,p])=>n.pitch===p&&a<n.endTickExclusive&&b>n.startTick)))
        if(clashes.length) warnings.push(s.id+' · '+sound+' shares '+clashes.length+' notes with bass or guitar')
      }
      if(overlap) warnings.push(s.id+' · '+sound+' doubles '+overlap+' notes')
      lanes.push({section:i,layer:j,sound,muted,
        notes:notes.map(n=>({...n,startTick:n.startTick+start,endTickExclusive:n.endTickExclusive+start})),
        events:controls(l,stop).map(([t,...data])=>[t+start,...data])})
    }
  }
  return {bpm:q.bpm,end,lanes,sections,warnings}
}
export function fromChart(q){
  const part=composeKeys(q)
  return {format:'ensemble-1',title:q.title,bpm:q.bpm,seed:17,motif:[69,72,76,74],restTicks:q.restTicks??0,
    sections:q.sections.map((s,i)=>{
      const {start,end,sound}=part.sections[i]
      const fixed=part.notes.filter(n=>n.startTick>=start&&n.startTick<end)
        .map(n=>[n.startTick-start,n.endTickExclusive-start,n.pitch,n.velocity])
      return {id:s.id,bars:s.bars,chords:s.chords,meter:'4/4',layers:[
        {profile:'piano',sound,chart:s.chords,length:end-start,fixed},
        {profile:'rhodes',energy:s.energy??50,mute:true}
      ]}
    })}
}
function varInt(n){
  const data=[n&127]
  while((n>>=7)>0) data.unshift(128|(n&127))
  return data
}
function midiChunk(events,end){
  let tick=0
  const data=[]
  for(const [t,...bytes] of events.sort((a,b)=>a[0]-b[0])){
    data.push(...varInt(t-tick),...bytes)
    tick=t
  }
  data.push(...varInt(end-tick),255,47,0)
  const n=data.length
  return [77,84,114,107,n>>>24,n>>>16&255,n>>>8&255,n&255,...data]
}
export function ensembleMidi(part,selected){
  const us=Math.round(60000000/part.bpm)
  const conductor=[[0,255,81,3,us>>16,us>>8&255,us&255]]
  for(const s of part.sections){
    const [num,den]=s.meter.split('/').map(Number)
    conductor.push([s.start,255,88,4,num,Math.log2(den),24,8])
  }
  const tracks=new Map()
  for(const lane of part.lanes){
    if(selected?lane!==selected:lane.muted) continue
    const name=(lane.layer+1)+' '+lane.sound
    const events=tracks.get(name)??[]
    const channel=selected?0:lane.layer+(lane.layer>=9?1:0)
    for(const n of lane.notes) events.push([n.endTickExclusive,128+channel,n.pitch,0])
    for(const [t,status,...data] of lane.events) events.push([t,status+channel,...data])
    for(const n of lane.notes) events.push([n.startTick,144+channel,n.pitch,n.velocity])
    tracks.set(name,events)
  }
  const count=tracks.size+(selected?0:1)
  ensure(tracks.size,'No active layers')
  const chunks=[[77,84,104,100,0,0,0,6,0,selected?0:1,count>>8,count&255,3,192]]
  if(!selected) chunks.push(midiChunk(conductor,part.end))
  for(const [name,events] of tracks){
    const bytes=[...new TextEncoder().encode(name)]
    chunks.push(midiChunk([...(selected?conductor:[]),[0,255,3,...varInt(bytes.length),...bytes],...events],part.end))
  }
  return Uint8Array.from(chunks.flat())
}

// Single selected layer to a dedicated MIDI bus. Nothing is sent until the player starts it.
export function liveEvents(part,lane){
  const start=part.sections[lane.section].start
  const edges=[
    ...lane.notes.map(n=>[n.endTickExclusive,128,n.pitch,0]),
    ...lane.events,
    ...lane.notes.map(n=>[n.startTick,144,n.pitch,n.velocity])
  ]
  return edges.sort((a,b)=>a[0]-b[0]).map(([t,...data])=>[(t-start)*60000/(960*part.bpm),data])
}

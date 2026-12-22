function check(ok,message) { if (!ok) throw Error(message) }
const id = x=>typeof x==='string' && /^[a-z0-9][a-z0-9_-]{0,79}$/.test(x)
const bar = 3840
const int = (x,a,b)=>Number.isInteger(x) && x>=a && x<=b
const text = x=>typeof x==='string' && x.trim().length>0
const record = x=>x && typeof x==='object' && !Array.isArray(x)

// Indices run from the bass side of the grip to the treble side.
function gesture(shape,take,i) {
  const strings = shape.map((f,j)=>f===null ? null : 6-j).filter(Boolean)
  const top = strings.slice(-3)
  const rows = []
  function pick(start,end,s,v,hand) {
    rows.push([start,end,s,shape[6-s],v,hand])
  }
  function brush(start,end,group,v,hand) {
    const order = hand==='up' ? group.slice().reverse() : group
    order.forEach((s,j)=>pick(start+14*j,end,s,v-3*j,hand))
  }
  switch (take.pattern) {
    case 'strum': {
      const {steps,spread} = take
      for (let j=0;j<16;j++) {
        const hit = steps[j]
        if (hit==='-') continue
        const next = steps.slice(j+1).search(/[^-]/)
        const start = j*240
        const end = start+(hit==='x' ? 175 : (next<0 ? 16-j : next+1)*240-18)
        const order = hit==='u' ? [...strings].reverse() : strings
        order.forEach((s,k)=>pick(start+k*spread,end,s,(j%4 ? 84 : 106)-k*3,
          hit==='x' ? 'palm' : hit==='u' ? 'up' : 'down'))
      }
      break
    }
    case 'rhythm':
      brush(0,720,strings,102,'down')
      brush(1440,1680,top,80,'up')
      brush(1920,2640,strings,96,'down')
      if (i%2===0) brush(3360,3780,top,76,'up')
      break
    case 'chug':
      for (const t of [0,480,720,1440,1920,2400,2640,3360])
        if (t%1920===0) brush(t,t+400,strings.slice(0,3),112,'down')
        else pick(t,t+150,strings[0],t%480 ? 74 : 89,'palm')
      break
    case 'offbeat':
      for (const t of [480,1440,2160,3360]) brush(t,t+175,top,t===1440?98:82,'up')
      break
    case 'arpeggio': {
      const [a,b,c] = top
      const line = [strings[0],b,a,c,b,a,i%2 ? b : c,b]
      line.forEach((s,j)=>{
        const next = line.indexOf(s,j+1)
        pick(j*480,(next<0 ? bar : next*480)-36,s,[94,68,75,91,70,76,86,63][j],'finger')
      })
      break
    }
    case 'lead': {
      const [a,b,c] = top
      if (i%2===0) {
        pick(1440,1860,a,78,'up')
        pick(1920,2290,b,89,'down')
        pick(2400,3660,c,101,'up')
      } else {
        pick(0,1300,c,95,'down')
        pick(1440,1780,b,79,'up')
        pick(1920,2760,a,88,'down')
      }
      break
    }
  }
  return rows
}

export function composeGuitars(q) {
  check((q.meter ?? '4/4')==='4/4' && int(q.bpm,40,240) && Array.isArray(q.bars) &&
    int(q.bars.length,1,64) && int(q.restTicks,0,bar-1),'Use 1–64 bars of 4/4, 40–240 BPM and a final rest in ticks')
  check(id(q.section) && [q.key,q.intent,q.feel].every(text),'Supply section, key, intent and feel')
  check(Array.isArray(q.tuning) && q.tuning.length===6 &&
    q.tuning.every((p,i)=>int(p,24,96) && (!i || p>q.tuning[i-1])),'Use six ascending open pitches')
  const shapes = q.bars.map(name=>{
    const grip = q.shapes?.[name]
    check(text(name) && Array.isArray(grip) && grip.length===6 && grip.every(f=>f===null || int(f,0,24)) &&
      grip.filter(f=>f!==null).length>=3,'Invalid shape '+name)
    return grip
  })
  check(record(q.takes) && int(Object.keys(q.takes).length,1,12),'Expected 1–12 guitar takes')
  const stop = bar*q.bars.length-q.restTicks
  return Object.fromEntries(Object.entries(q.takes).map(([name,take])=>{
    const {pattern,tone,edits={}} = take
    check(id(name) && text(tone) && ['strum','rhythm','chug','offbeat','arpeggio','lead'].includes(pattern),
      'Invalid guitar take '+name)
    if (pattern==='strum') check(typeof take.steps==='string' && /^[dux-]{16}$/.test(take.steps) &&
      int(take.spread,0,30),'Use 16 strum steps and 0–30 ticks of spread')
    check(record(edits) && Object.keys(edits).every(k=>String(+k)===k && int(+k,1,shapes.length)),
      'Invalid edit bar')
    const notes = []
    for (const [i,shape] of shapes.entries()) {
      const manual = Object.hasOwn(edits,i+1)
      const rows = manual ? edits[i+1] : gesture(shape,take,i)
      check(Array.isArray(rows) && rows.length<=256,'Invalid bar edits')
      for (const row of rows) {
        check(Array.isArray(row) && [6,7].includes(row.length),'Invalid gesture')
        const [start,end,string,fret,velocity,hand,fx] = row
        check(int(start,0,bar-1) && int(end,start+1,bar) && int(string,1,6) && int(fret,0,24) &&
          int(velocity,1,127) && ['down','up','finger','palm'].includes(hand),'Invalid gesture in '+name)
        if (row.length===7) check(record(fx) && int(fx.bend,0,4) && int(fx.slide,-12,12) &&
          int(fret+fx.slide,0,24) && int(fx.vibrato,0,100) && Math.abs(fx.slide+fx.bend)+fx.vibrato/100<=12,
          'Check slide destination and ±12 semitone pitch range')
        const startTick = i*bar+start
        check(!manual || i*bar+end<=stop,'Edit crosses final rest')
        if (startTick>=stop) continue
        notes.push({startTick,endTickExclusive:Math.min(i*bar+end,stop),string,fret,hand,velocity,
          ...(fx ? {fx} : {}),pitch:q.tuning[6-string]+fret})
      }
    }
    check(notes.length,'Silent take '+name)
    notes.sort((a,b)=>a.startTick-b.startTick || a.pitch-b.pitch)
    let ringing = []
    for (const n of notes) {
      ringing = ringing.filter(p=>p.endTickExclusive>n.startTick)
      check(!ringing.some(p=>p.string===n.string || p.pitch===n.pitch),'String or pitch overlap in '+name)
      ringing.push(n)
      const frets = ringing.map(p=>p.fret).filter(Boolean)
      check(Math.max(...frets)-Math.min(...frets)<=4,'Excessive stretch in '+name)
    }
    return [name,notes]
  }))
}

// Sample a common envelope in relative ticks for the browser, WAV guides and MIDI.
export function pitchCurve(n,bpm) {
  if (!n.fx) return []
  const {bend,slide,vibrato} = n.fx
  const length = n.endTickExclusive-n.startTick
  const ramp = x=>Math.max(0,Math.min(1,x))
  const points = []
  for (let t=0;t<length;t+=Math.max(1,Math.round(bpm/10))) {
    const x = t/length
    const depth = ramp((x-.35)*5)*vibrato/100
    const pitch = slide*ramp((x-.08)/.33)+bend*ramp((x-.18)/.42)+
      depth*Math.sin(2*Math.PI*5.5*t*60/(960*bpm))
    points.push([t,pitch])
  }
  return points
}

function delta(ticks) {
  const bytes = [ticks&127]
  while ((ticks>>=7)>0) bytes.unshift(128 | (ticks&127))
  return bytes
}

// One channel per string keeps bends independent under ringing chord tones.
export function guitarMidi(notes,bpm,end) {
  const tempo = Math.round(60000000/bpm)
  const data = [0,255,81,3,tempo>>16,(tempo>>8)&255,tempo&255,0,255,88,4,4,2,24,8]
  const expressive = notes.some(n=>n.fx)
  const events = []
  if (expressive) for (let c=0;c<6;c++) {
    for (const [cc,v] of [[101,0],[100,0],[6,12],[38,0],[101,127],[100,127]])
      data.push(0,176+c,cc,v)
  }
  for (const n of notes) {
    const c = expressive ? n.string-1 : 0
    events.push([n.startTick,2,144+c,n.pitch,n.velocity],[n.endTickExclusive,0,128+c,n.pitch,0])
    if (!n.fx) continue
    for (const [t,p] of pitchCurve(n,bpm)) {
      const v = Math.min(16383,8192+Math.round(8192*p/12))
      events.push([n.startTick+t,1,224+c,v&127,v>>7])
    }
    events.push([n.endTickExclusive,0,224+c,0,64])
  }
  events.sort((a,b)=>a[0]-b[0] || a[1]-b[1])
  let tick = 0
  for (const [at,,status,p,v] of events) {
    data.push(...delta(at-tick),status,p,v)
    tick = at
  }
  data.push(...delta(end-tick),255,47,0)
  const size = data.length
  return Uint8Array.from([77,84,104,100,0,0,0,6,0,0,0,1,3,192,77,84,114,107,
    size>>>24,size>>>16,size>>>8,size,...data])
}

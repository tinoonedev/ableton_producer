export const modes = {
  piano:"Alicia’s Keys", rhythm:"Alicia’s Keys", organ:"Vintage Organs",
  arp:"Massive", lead:"Monark", cinematic:"Erosia", texture:"Absynth 6", rest:"Silence"
}
const bar = 3840
const int = (v,min,max)=>Number.isInteger(v) && v>=min && v<=max
function check(ok,message) { if (!ok) throw Error(message) }
const pc = n=>({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[n[0]]+(n[1]==='#'?1:n[1]==='b'?-1:0)+12)%12
const intervals = {
  6:[0,4,7,9],m6:[0,3,7,9],9:[0,4,7,10,14],m9:[0,3,7,10,14],maj9:[0,4,7,11,14],
  11:[0,4,7,10,14,17],m11:[0,3,7,10,14,17],maj11:[0,4,7,11,14,17],
  13:[0,4,7,10,14,21],m13:[0,3,7,10,14,21],maj13:[0,4,7,11,14,21],
  '7sus4':[0,5,7,10],'7alt':[0,4,8,10,13],'7b9':[0,4,7,10,13],'7#9':[0,4,7,10,15],
  '7#5':[0,4,8,10],'7b5':[0,4,6,10],'maj7#11':[0,4,7,11,18],m7b5:[0,3,6,10],dim7:[0,3,6,9],
  '':[0,4,7],m:[0,3,7],maj7:[0,4,7,11],m7:[0,3,7,10],7:[0,4,7,10],
  sus2:[0,2,7],sus4:[0,5,7],add9:[0,2,4,7],madd9:[0,2,3,7],dim:[0,3,6],5:[0,7]
}

// Search inversions for small finger movements. Keep the seventh when the bass supplies the root.
export function chordTones(symbol) {
  const match = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(symbol.replace(/[()]/g,''))
  check(match && Object.hasOwn(intervals,match[2]),'Unknown chord '+symbol)
  const [,root,quality,bass] = match
  const tones = intervals[quality].map(i=>pc(root)+i)
  return {tones,quality,low:36+pc(bass||root)}
}

function voice(symbol,prior) {
  const {tones,quality,low} = chordTones(symbol)
  if (tones.length>4) {
    const selected = [tones[1],tones[3],tones.at(-1)].map(n=>n%12)
    tones.splice(0,tones.length,...selected.sort((a,b)=>a-b))
  }
  if (tones.length===4) tones.splice(quality.endsWith('7')?0:3,1)
  if (tones.length===2) tones.push(tones[0]+12)
  const choices = []
  for (let i=0;i<3;i++) {
    for (const shift of [36,48,60,72]) {
      const keys = tones.map(n=>n+shift)
      if (keys[0]>=55 && keys[2]<=81 && keys[0]<keys[1] && keys[1]<keys[2])
        choices.push(keys)
    }
    tones.push(tones.shift()+12)
  }
  const cost = keys=>keys.reduce((sum,n,i)=>sum+Math.abs(n-prior[i])*(i===2?2:1),0)
  return {keys:choices.sort((a,b)=>cost(a)-cost(b))[0],low}
}

function gesture(mode,keys,low,i,energy,alt) {
  const rows = []
  const v = Math.round(43+energy*.58)
  const add = (t,end,p,d=0)=>rows.push([t,end,p,v+d])
  const chord = (t,end,spread)=>keys.forEach((p,j)=>add(t+j*spread,end-22*(2-j),p,5*j-10))
  const [a,b,c] = keys
  switch (mode) {
    case 'piano':
      chord(alt?480:960,2880,18)
      if (i%4===3) add(3120,3690,b,-9)
      break
    case 'rhythm':
      for (const t of alt?[480,1680,2400]:[0,1440,2640]) chord(t,t+310,7)
      if (energy>65 && i%2===0) chord(3360,3610,6)
      break
    case 'organ':
      chord(alt?0:480,energy>60?2640:3660,0)
      if (energy>60) chord(2880,3710,0)
      break
    case 'arp': {
      const line = alt?[c,a,b,a,c,b,a,b]:[a,b,c,b,a,c,b,c]
      line.forEach((p,j)=>{
        if (j===7 && i%4===3) return
        add(j*480,j*480+412,p,j%3===0?5:-8)
      })
      break
    }
    case 'lead':
      if (i%2===0) {
        add(alt?480:960,1650,alt?c:a)
        add(1680,1880,b,-12)
        add(1920,3170,alt?a:c,6)
      } else {
        add(240,920,b,-4)
        add(960,i%4===3?1920:2650,alt?c:a)
      }
      break
    case 'cinematic':
      add(0,3710,low,-6)
      chord(alt?960:240,3780,145)
      if (energy>70) add(1920,3690,low+12,-12)
      break
    case 'texture':
      add(0,3840,alt?b:a,-14)
      add(i%2?0:1440,3840,c,-6)
      break
  }
  return rows
}

export function composeKeys(q) {
  check(int(q.bpm,40,240) && Array.isArray(q.sections) && q.sections.length,'Use 40–240 BPM and at least one section')
  check(q.meter===undefined || q.meter==='4/4','Only 4/4 supported')
  const sections = [], notes = [], ids = new Set()
  const playableEnd = q.sections.reduce((sum,x)=>sum+x.bars*bar,0)-(q.restTicks??0)
  let end = 0
  for (const s of q.sections) {
    const mode = s.mode ?? 'piano'
    const energy = s.energy ?? 50
    const edits = s.useScaler ? s.scaler?.edits : s.edits ?? {}
    if (s.scaler || s.useScaler) {
      if (s.scaler?.chart) check(s.scaler.chart===s.chords,'Clear the fixed take before changing harmony')
      check(int(s.bars,1,256),'Invalid bar count')
      check(s.scaler?.edits && Object.keys(s.scaler.edits).length===s.bars &&
        Array.from({length:s.bars},(_,i)=>s.scaler.edits[i+1]).every(Array.isArray),
        'Keep the imported section length or clear the Scaler take first')
    }
    check(typeof s.id==='string' && /^[a-z0-9][a-z0-9_-]{0,39}$/.test(s.id) && !ids.has(s.id),'Use unique lowercase section IDs')
    ids.add(s.id)
    check(s.sound===undefined || typeof s.sound==='string' && s.sound.trim(),'Invalid instrument')
    check(s.alt===undefined || typeof s.alt==='boolean','Invalid variation')
    check(int(s.bars,1,256) && end+s.bars*bar<=256*bar && int(energy,0,100),'Use 1–256 total bars and energy 0–100')
    check(Object.hasOwn(modes,mode) && typeof mode==='string' && typeof s.chords==='string','Check mode and chords')
    check(typeof edits==='object' && !Array.isArray(edits) &&
      Object.keys(edits).every(k=>String(+k)===k && int(+k,1,s.bars) && Array.isArray(edits[k])),'Invalid bar edits')
    const symbols = s.chords.split('|').map(x=>x.trim())
    check(symbols.length<=s.bars,'Too many chords in '+s.id)
    const start = end
    let prior = [69,74,77]
    for (let i=0;i<s.bars;i++) {
      const {keys,low} = voice(symbols[i%symbols.length],prior)
      prior = keys
      const rows = edits[i+1] ?? gesture(mode,keys,low,i,energy,s.alt)
      check(rows.length<=64,'Too many notes in bar')
      for (const row of rows) {
        check(Array.isArray(row) && row.length===4,'Expected [start,end,pitch,velocity]')
        const [a,b,pitch,velocity] = row
        check(int(a,0,bar-1) && int(b,a+1,(s.bars-i)*bar) && int(pitch,21,108) && int(velocity,1,127),'Invalid note in '+s.id+' bar '+(i+1))
        if (s.useScaler) check(end+b<=playableEnd,
          'Scaler note crosses final rest')
        notes.push({startTick:end+a,endTickExclusive:end+b,pitch,velocity})
      }
      end += bar
    }
    sections.push({id:s.id,start,end,mode:s.useScaler?'scaler':mode,sound:s.sound || modes[mode]})
  }
  const rest = q.restTicks ?? 0
  check(int(rest,0,end-1),'Invalid final rest')
  const active = new Map()
  const result = notes.filter(n=>n.startTick<end-rest).sort((a,b)=>a.startTick-b.startTick || a.pitch-b.pitch)
  for (const n of result) {
    n.endTickExclusive = Math.min(end-rest,n.endTickExclusive)
    check((active.get(n.pitch)??0)<=n.startTick,'Overlapping pitch '+n.pitch)
    active.set(n.pitch,n.endTickExclusive)
  }
  return {notes:result,sections,end}
}

import { chordTones } from './core.mjs'

// Send harmony alone to Scaler Detect, independent of the active performance.
export function scalerChords(section) {
  const symbols = section.chords.split('|').map(s=>s.trim())
  const notes = []
  for (let i=0;i<section.bars;i++) {
    const {low,tones} = chordTones(symbols[i%symbols.length])
    for (const pitch of [low,...tones.map(n=>n+60)])
      notes.push({startTick:i*3840,endTickExclusive:(i+1)*3840,pitch,velocity:78})
  }
  return notes
}

// Read one isolated performance. Reject ambiguous files instead of dropping expressive events.
export function readPerformance(bytes,bars,rest=0,meter="4/4",bandInput=false) {
  const require = (ok,message)=>{ if (!ok) throw Error(message) }
  require(bytes.length<=4*1024*1024,'Use a section MIDI file under 4 MiB')
  const [beats,unit]=meter.split("/").map(Number)
  const sizeTicks=3840*beats/unit
  let pos = 0, limit = bytes.length
  function byte() {
    require(pos<limit,'Truncated MIDI')
    return bytes[pos++]
  }
  const word = ()=>byte()*256+byte()
  const size = ()=>word()*65536+word()
  function delta() {
    let result = 0
    for (let i=0;i<4;i++) {
      const v = byte()
      result = result*128+(v&127)
      if (v<128) return result
    }
    throw Error('Invalid MIDI delta')
  }
  require(size()===0x4d546864 && size()===6,'Expected a standard MIDI file')
  const type = word(), tracks = word(), ppq = word()
  require((type===0 && tracks===1 || type===1 && tracks>0) && ppq>0 && ppq<32768,'Use PPQ MIDI format 0 or 1')
  const edits = Object.fromEntries(Array.from({length:bars},(_,i)=>[i+1,[]]))
  let lane, tempo, count = 0
  for (let track=0;track<tracks;track++) {
    require(size()===0x4d54726b,'Missing MIDI track')
    const length = size()
    limit = pos+length
    require(limit<=bytes.length,'Truncated MIDI track')
    const active = new Map()
    let ticks = 0, running = 0, ended = false
    while (pos<limit) {
      ticks += delta()
      const at = Math.round(ticks*960/ppq)
      require(at<=bars*sizeTicks,'MIDI exceeds section length. Export the selected loop.')
      if (bytes[pos]>=128) running = byte()
      require(running,'Missing MIDI status')
      if (running===255) {
        running = 0
        const kind = byte(), len = delta()
        require(pos+len<=limit,'Truncated MIDI metadata')
        if (kind===88) require(len===4 && bytes[pos]===beats && 2**bytes[pos+1]===unit,'Expected '+meter+' MIDI')
        if (kind===81) {
          const us = bytes[pos]*65536+bytes[pos+1]*256+bytes[pos+2]
          require(len===3 && us && (!tempo || tempo===us),'Export a constant tempo')
          tempo = us
        }
        if (kind===47) {
          require(len===0 && pos===limit,'Invalid MIDI ending')
          ended = true
        }
        pos += len
        continue
      }
      const code = running>>4
      require(code===8 || code===9,'Export notes only. Remove controller, pedal, program and bend data from a copy.')
      const id = track*16+(running&15)
      require(lane===undefined || id===lane,'Export one Scaler track and channel at a time')
      lane = id
      const pitch = byte(), velocity = byte()
      require(pitch>=(bandInput?0:21) && pitch<=(bandInput?127:108) && velocity<128,'Invalid piano note')
      if (code===9 && velocity) {
        require(!active.has(pitch),'Overlapping MIDI pitch')
        active.set(pitch,[at,velocity])
      } else {
        const note = active.get(pitch)
        require(note && note[0]<at,'Unpaired or zero length MIDI note')
        require(at<=bars*sizeTicks-rest,'A note crosses the final rest')
        const [start,v] = note, i = Math.floor(start/sizeTicks)
        const rows = edits[i+1]
        require(rows.length<(bandInput?256:64),'Too many attacks in one bar')
        rows.push([start%sizeTicks,at-i*sizeTicks,pitch,v])
        active.delete(pitch)
        count++
      }
    }
    require(ended && !active.size,'Missing note-off or track ending')
    limit = bytes.length
  }
  require(pos===limit && count,'Empty MIDI or unexpected trailing data')
  for (const rows of Object.values(edits)) rows.sort((a,b)=>a[0]-b[0] || a[2]-b[2])
  return {edits,ppq,bpm:tempo?60000000/tempo:null}
}

function delta(ticks) {
  const bytes = [ticks & 127]
  while ((ticks >>= 7) > 0) bytes.unshift(128 | (ticks & 127))
  return bytes
}

// Format 0, 960 PPQ, constant 4/4. Shared by offline Forge editors and the CLI.
export function pitchedTrack(notes, reference, channel = 0) {
  const bpm = reference.tempoMap[0].bpm
  const tempo = Math.round(60000000/bpm)
  const track = [0,255,81,3,tempo>>16,(tempo>>8)&255,tempo&255, 0,255,88,4,4,2,24,8]
  const messages = notes.flatMap(n => [
    [n.startTick,144+channel,n.pitch,n.velocity], [n.endTickExclusive,128+channel,n.pitch,0]
  ]).sort((a,b) => a[0]-b[0] || a[1]-b[1])
  let tick = 0
  for (const [at,status,pitch,velocity] of messages) {
    if (!(at >= tick && at <= reference.endTickExclusive)) throw Error('Invalid MIDI time')
    track.push(...delta(at-tick),status,pitch,velocity)
    tick = at
  }
  track.push(...delta(reference.endTickExclusive-tick),255,47,0)
  const size = track.length
  return Uint8Array.from([77,84,104,100,0,0,0,6,0,0,0,1,3,192,77,84,114,107,
    size>>>24,size>>>16,size>>>8,size,...track])
}

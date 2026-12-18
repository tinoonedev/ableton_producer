export function events(role, pattern) {
  const notes = []
  for (let bar = 0; bar < 8; bar++) {
    for (const [offset,duration,interval] of pattern) {
      const startTick = bar*3840 + offset
      if (startTick >= 29760) continue
      const pitch = role === 'drums' ? 36 : [38,34,41,36][bar%4] + interval + (role === 'guitar' ? 12 : 0)
      notes.push({ role, pitch, startTick, endTickExclusive: Math.min(startTick + duration, 29760) })
    }
  }
  return notes
}

export function backing() {
  return { guitar: events('guitar', [[0,820,0],[1440,320,7],[1920,880,0]]),
    drums: events('drums', [[0,340,0],[960,220,0],[1920,340,0],[2880,220,0]]) }
}

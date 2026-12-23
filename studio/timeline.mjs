export function clock({ ppq, tempoMap, meterMap, sampleRate, endTickExclusive, pickupTicks = 0, tailFrames = 0 }) {
  const tempo = tempoMap?.[0]
  const meter = meterMap?.[0]
  if (ppq !== 960 || tempoMap?.length !== 1 || tempo?.tick !== 0 ||
      !Number.isFinite(tempo.bpm) || tempo.bpm < 20 || tempo.bpm > 400 ||
      Object.keys(tempo).some(k => !['tick','bpm'].includes(k)) ||
      meterMap?.length !== 1 || meter?.tick !== 0 || meter.meter !== '4/4')
    throw Error('Only constant tempo, 960 PPQ and 4/4 supported. Keep changing maps in Live.')
  if (![sampleRate, endTickExclusive, pickupTicks, tailFrames].every(Number.isSafeInteger) ||
      sampleRate < 8000 || sampleRate > 192000 || endTickExclusive <= 0 || pickupTicks < 0 || tailFrames < 0)
    throw Error('Invalid rate, duration, pickup or tail')
  const ratio = sampleRate * 60 / (tempo.bpm * ppq)
  // Math.round chooses the later frame on a tie, including for pickups.
  const frame = tick => Math.round(tick * 60 * sampleRate / (tempo.bpm * ppq))
  const start = frame(-pickupTicks)
  const end = frame(endTickExclusive)
  return { frame, tick: f => Math.round(f / ratio), start, end, frames: end - start + tailFrames }
}

// Apply at the song boundary only. Source measurements and past revisions stay exact.
export function productionBpm(sourceBpm,override) {
  const valid=n=>Number.isFinite(n) && n>=20 && n<=400
  if (!valid(sourceBpm) || (override!==undefined && !valid(override))) throw Error('Check BPM')
  return override ?? 5*Math.ceil(sourceBpm/5)
}

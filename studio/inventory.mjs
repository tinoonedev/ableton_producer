import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { createHash } from 'node:crypto'
import { asset, requireThat } from './contracts/index.mjs'

export const sha = bytes => createHash('sha256').update(bytes).digest('hex')

export function safePath(path) {
  let here = '/'
  for (const name of resolve(path).split(sep).filter(Boolean)) {
    here = join(here, name)
    requireThat(!lstatSync(here, { throwIfNoEntry: false })?.isSymbolicLink(), 'Refusing symlink ' + here)
  }
  return here
}

export function dimensions(b) {
  const tag = i => b.toString('latin1', i, i+4)
  requireThat(tag(0) === 'RIFF' && tag(8) === 'WAVE' && b.readUInt32LE(4) + 8 === b.length, 'Invalid RIFF/WAV length')
  let channels, sampleRate, stride, size
  for (let i = 12; i < b.length;) {
    const n = b.readUInt32LE(i+4)
    requireThat(i+8+n <= b.length, 'Truncated WAV chunk')
    if (tag(i) === 'fmt ') {
      requireThat(n >= 16 && [1,3,65534].includes(b.readUInt16LE(i+8)), 'Unsupported WAV format')
      channels = b.readUInt16LE(i+10)
      sampleRate = b.readUInt32LE(i+12)
      stride = b.readUInt16LE(i+20)
      requireThat(stride === channels * Math.ceil(b.readUInt16LE(i+22)/8), 'Invalid WAV stride')
    }
    if (tag(i) === 'data') size = n
    i += 8 + n + n%2
  }
  return { channels, sampleRate, frames: size / stride, tailFrames: 0 }
}

export function inventory(folder) {
  const result = []
  function scan(dir) {
    for (const name of readdirSync(join(folder, dir)).sort()) {
      if (name.startsWith('.')) continue
      const path = join(dir, name)
      const file = safePath(join(folder, path))
      const stat = lstatSync(file)
      if (stat.isDirectory()) scan(path)
      if (!stat.isFile() || !/\.(wav|mid|midi|als)$/i.test(name)) continue
      try {
        const bytes = readFileSync(file)
        result.push(asset({ schemaVersion: 1, id: 'source-' + sha(path).slice(0,16), path,
          sha256: sha(bytes), role: 'unknown', source: 'local', rights: 'unknown', origin: 'native',
          stage: 'unverified', startTick: 0, patch: null, bus: 'unknown', returns: 'unknown',
          ...(/\.wav$/i.test(name) ? dimensions(bytes) : {}) }))
      } catch (e) { throw Error(path + ' · ' + e.message + '. Verify the source file.') }
    }
  }
  safePath(folder)
  scan('')
  return result
}

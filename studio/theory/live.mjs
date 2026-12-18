import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { bassMidi, recall } from './archive.mjs'
import { forgeCore } from '../synthetic-song.mjs'
import { requireThat as check } from '../contracts/index.mjs'

const reference = { ppq:960, tempoMap:[{bpm:110}],endTickExclusive:30720 }
export const pitches = [34,36,38,40,41]
export const order = ['original','A','B','C']
export const stride = 9*3840

export function probe() {
  const notes = [0,12,24].flatMap(offset => pitches.map((pitch,i) => {
    const startTick = (offset/12*pitches.length+i)*1920
    return { role:'bass', pitch:pitch+offset, velocity:88, startTick, endTickExclusive:startTick+1200 }
  }))
  return bassMidi(notes,reference)
}

export function reel(offset,root) {
  check([0,12,24].includes(offset),'Choose a measured probe offset')
  const {folder} = recall(root)
  const notes = order.flatMap((key,i) => {
    const bytes = readFileSync(join(folder,key+'.mid'))
    const part = forgeCore().parseMidiFile(bytes)
    return part.tracks[0].notes.map(n => {
      check(pitches.includes(n.pitch),'Unprobed pitch')
      const startTick = i*stride+n.tick
      return { role:'bass', pitch:n.pitch+offset, velocity:n.velocity, startTick, endTickExclusive:startTick+n.duration }
    })
  })
  return bassMidi(notes,{...reference,endTickExclusive:order.length*stride})
}

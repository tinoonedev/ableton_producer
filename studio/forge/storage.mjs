import { linkSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { homedir } from 'node:os'
import { join } from 'node:path'

export const defaultRoot = join(homedir(),'Library','Application Support','AstroStudio','Forge')
export const keys = [
  'guitarforge.v1','keysforge.v1','keysforge.ensemble.v1',
  'bassforge.v1','bassforge.library.v1','bassforge.rigs.v1',
  'drumforgeProjectV1','drumforgeLibraryV1','drumforge-grooves-1','df-2-albums',
  'df-shelf-1','drumforge-v1',
  ...Array.from({length:9},(_,i)=>['working','library'].map(type=>'df-1.'+(i+1)+'-'+type)).flat()
]

export function storage(root=defaultRoot) {
  function directory(key) {
    if (!keys.includes(key)) throw Error('Unknown Forge key')
    const dir = join(root,key)
    mkdirSync(dir,{recursive:true,mode:0o700})
    return dir
  }
  function latest(dir) {
    const names = readdirSync(dir).filter(f=>/^[1-9]\d*\.json$/.test(f))
    return names.reduce((n,name)=>Math.max(n,parseInt(name,10)),0)
  }
  function read(key) {
    const dir = directory(key)
    const revision = latest(dir)
    const value = revision ? readFileSync(join(dir,revision+'.json'),'utf8') : null
    if (revision) JSON.parse(value)
    return {revision,value}
  }
  function write(key,revision,value) {
    const dir = directory(key)
    if (typeof value!=='string') throw Error('Expected JSON text')
    JSON.parse(value)
    if (latest(dir)!==revision) throw Error('Draft changed')
    if (revision && readFileSync(join(dir,revision+'.json'),'utf8')===value) return revision
    const next = revision+1
    // Publish complete bytes only. Racing tabs cannot replace the same revision.
    const temp = join(dir,randomUUID()+'.tmp')
    try {
      writeFileSync(temp,value,{flag:'wx',mode:0o600,flush:true})
      linkSync(temp,join(dir,next+'.json'))
    } finally {
      try { unlinkSync(temp) } catch {}
    }
    // Always retain the first snapshot, including the original browser import.
    if (next>11) {
      try { unlinkSync(join(dir,(next-10)+'.json')) } catch {}
    }
    return next
  }
  return {read,write}
}

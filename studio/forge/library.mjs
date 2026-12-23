import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { id, requireThat as check } from '../contracts/index.mjs'
import { generatedId, generatedFile, rehearsalId, rehearsals, rehearsalFile } from './rehearsals.mjs'
import { store, privateRoot } from '../store.mjs'
import core from '../drums/drumforge-core.js'
import { defaultRoot } from './storage.mjs'

const instruments = {drums:'drums',studio:'drums',bass:'bass',guitar:'guitar',keys:'keys',ensemble:'keys'}
const assets = ['part.mid','project.json','notes.json']

export function library(root=defaultRoot) {
  const sessions = root===defaultRoot ? privateRoot : root
  const dir = join(root,'Band')
  const summary = ({songId,revision,data})=>({song:songId,revision,...data})
  function share({song,editor,label,project,midi,take}) {
    check(Object.hasOwn(instruments,editor),'Unknown editor')
    check(typeof label==='string' && label.trim() && label.length<=100,'Name the take')
    check(project && typeof project==='object' && !Array.isArray(project),'Expected project JSON')
    const notes = core.parseMidiFile(midi)
    check(notes.tracks.length>0 && notes.endTick>0,'Expected a timed MIDI part')
    const db = store(song,dir)
    const saved = db.commit(db.head()?.hash??null,({write})=>{
      write('project.json',project)
      write('part.mid',midi)
      write('notes.json',notes)
      return {role:instruments[editor],editor,label:label.trim(),status:'proposal',
        take:typeof take==='string'?take:undefined,created:new Date().toISOString(),
        bpm:notes.tempos[0].bpm,endTick:notes.endTick,ppq:notes.ppq}
    })
    return summary(saved)
  }
  function list(song) {
    const songs = song!==undefined ? [song] : existsSync(dir)?readdirSync(dir).filter(id):[]
    const rows = rehearsals(sessions,song)
    for (const name of songs) {
      const db = store(name,dir)
      if (!existsSync(db.dir)) continue
      for (const rev of readdirSync(db.dir).filter(r=>/^r\d+$/.test(r)))
        rows.push(summary(db.load(rev)))
    }
    return rows.sort((a,b)=>b.created.localeCompare(a.created))
  }
  function file(song,revision,name) {
    check(assets.includes(name),'Unknown band file')
    if (generatedId.test(revision)) return generatedFile(sessions,song,revision,name)
    if (rehearsalId.test(revision)) return rehearsalFile(sessions,song,revision,name)
    return readFileSync(join(store(song,dir).load(revision).folder,name))
  }
  return {share,list,file,dir}
}

if (resolve(process.argv[1]??'')===fileURLToPath(import.meta.url)) {
  const [song,editor,label,json,mid,take] = process.argv.slice(2)
  const band = library()
  const rows = editor ? [band.share({song,editor,label,take,
    project:JSON.parse(readFileSync(json,'utf8')),midi:readFileSync(mid)})] : band.list(song)
  console.log(JSON.stringify(rows.map(row=>{
    const [kind,number]=row.revision.split('-')
    const folder=number?join(privateRoot,kind+'-'+row.song,number):join(band.dir,row.song,row.revision)
    return {...row,folder}
  }),null,2))
}

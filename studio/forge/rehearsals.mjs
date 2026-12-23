// Present verified scores directly. A failed commit cannot leave a second,
// partially published copy of the rehearsal in the browser library.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { store } from '../store.mjs'
import { id, requireThat as check } from '../contracts/index.mjs'
import { pitchedTrack } from '../pitched-track.mjs'
import core from '../drums/drumforge-core.js'

export const rehearsalId = /^(band|song)-(r\d+)-([AB])-(bass|drums|guitar|keys)$/
const read = (rev,file)=>readFileSync(join(rev.folder,file))
const scoreOf = rev=>JSON.parse(read(rev,'score.json'))
const rows = (player,pass)=>pass==='A'?player.draft:player.reply??player.draft

export function rehearsals(root,song) {
  const result=[]
  if (!existsSync(root)) return result
  for (const folder of readdirSync(root)) {
    const match=/^(band|song|guitar|keys|forge)-(.+)$/.exec(folder)
    if (!match || !id(folder) || !id(match[2]) || (song!==undefined && match[2]!==song)) continue
    const db=store(folder,root)
    for (const revision of readdirSync(db.dir)) {
      if (!/^r\d+$/.test(revision)) continue
      const kind=match[1]
      const marker=kind==='forge'?'plan.json':['keys','guitar'].includes(kind)?'project.json':'score.json'
      if (!existsSync(join(db.dir,revision,marker))) continue
      const rev=db.load(revision)
      if (!rev.files[marker]) continue
      const created=statSync(rev.folder).mtime.toISOString()
      if (marker!=='score.json') {
        for (const {take,editor,role} of cuts(kind,rev)) {
          check(rev.files[take+'.mid'],'Missing generated MIDI')
          const clip=core.parseMidiFile(read(rev,take+'.mid'))
          result.push({song:match[2],revision:[kind,revision,take].join('-'),editor,role,take,
            label:role+' · '+take,status:'proposal',created,bpm:clip.tempos[0].bpm,ppq:clip.ppq,endTick:clip.endTick})
        }
        continue
      }
      const score=scoreOf(rev)
      for (const [role,player] of Object.entries(score.players)) for (const pass of ['A','B']) {
        const rest=!rows(player,pass).length
        const label=[rev.data.section,pass==='A'?'Draft':'Reply',rest?'Rest':player.gesture].filter(Boolean).join(' · ')
        result.push({song:match[2],revision:[match[1],revision,pass,role].join('-'),editor:'rehearsal',
          role,status:'proposal',label,created,bpm:score.bpm,ppq:960,endTick:score.bars*3840,rest})
      }
    }
  }
  return result
}

export function rehearsalFile(root,song,revision,name) {
  const [,kind,number,pass,role]=rehearsalId.exec(revision)
  const rev=store(kind+'-'+song,root).load(number)
  check(rev.files['score.json'],'Missing rehearsal score')
  const score=scoreOf(rev)
  const player=score.players[role]
  check(player,'Missing player')
  const notes=rows(player,pass)
  if (name==='project.json') return Buffer.from(JSON.stringify({
    role,pass,notes,gesture:player.gesture,bpm:score.bpm,bars:score.bars,meter:score.meter,
    exchange:score.exchange,rests:score.rests,locked:score.locked,anchors:score.anchors
  }))
  const file=pass+'-'+role+'.mid'
  check(!notes.length || rev.files[file],'Missing rehearsal MIDI')
  const bytes=notes.length ? read(rev,file) : Buffer.from(pitchedTrack([],{
    endTickExclusive:score.bars*3840,tempoMap:[{bpm:score.bpm}]
  }))
  return name==='part.mid'?bytes:Buffer.from(JSON.stringify(core.parseMidiFile(bytes)))
}

// Only musical deliverables from the three instrument commands qualify.
// Never expose preview audio, Bridge configuration, paths or unrelated JSON.
export const generatedId=/^(guitar|keys|forge)-(r\d+)-([A-Za-z0-9_-]+)$/
function cuts(kind,rev) {
  const files=rev.files
  if (kind==='guitar' && rev.data.kind==='guitar')
    return rev.data.takes.map(take=>({take,role:'guitar',editor:'guitar',project:'project.json'}))
  if (kind==='keys' && rev.data.kind==='keys' && files['keys.mid'] && files['project.json'])
    return [{take:'keys',role:'keys',editor:files['ensemble.json']?'ensemble':'keys',project:'project.json'}]
  if (kind==='forge' && files['plan.json']) return Object.keys(files)
    .filter(file=>/^[a-z]+-(drums|bass)\.mid$/.test(file))
    .map(file=>{
      const take=file.slice(0,-4),role=take.split('-')[1]
      return {take,role,editor:role,project:take+'.json'}
    })
  return []
}

export function generatedFile(root,song,revision,name) {
  const [,kind,number,take]=generatedId.exec(revision)
  const rev=store(kind+'-'+song,root).load(number)
  const cut=cuts(kind,rev).find(item=>item.take===take)
  check(cut && rev.files[cut.project] && rev.files[take+'.mid'],'Unknown generated take')
  if (name==='project.json') return read(rev,cut.project)
  const bytes=read(rev,take+'.mid')
  return name==='part.mid'?bytes:Buffer.from(JSON.stringify(core.parseMidiFile(bytes)))
}

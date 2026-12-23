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
    const match=/^(band|song)-(.+)$/.exec(folder)
    if (!match || !id(folder) || !id(match[2]) || (song!==undefined && match[2]!==song)) continue
    const db=store(folder,root)
    for (const revision of readdirSync(db.dir)) {
      if (!/^r\d+$/.test(revision) || !existsSync(join(db.dir,revision,'score.json'))) continue
      const rev=db.load(revision)
      if (!rev.files['score.json']) continue
      const score=scoreOf(rev)
      const created=statSync(rev.folder).mtime.toISOString()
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

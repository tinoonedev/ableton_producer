import { spawnSync } from 'node:child_process'
import { randomInt } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inventory } from './inventory.mjs'
import { store } from './store.mjs'
import { pitchedMidi } from './theory/archive.mjs'
import { requireThat as check } from './contracts/index.mjs'

const pie = 151680
const order = (a,b) => a.startTick-b.startTick || a.pitch-b.pitch

export function variations({bass,drums,guide}) {
  check(guide.some(n => n.syllable === 'PIE' && n.startTick === pie),'Check bar 40 lyric')
  const [note,...others] = bass.filter(n => n.startTick < pie+1440 && n.endTickExclusive > pie)
  check(note?.pitch === 33 && note.startTick === pie && note.endTickExclusive === pie+780 &&
    !others.length,'Check the last bass attack and release')
  const [kick,...hits] = drums.filter(n => n.pitch === 36 && n.startTick < pie+630 && n.endTickExclusive > pie-480)
  check(kick?.startTick === pie && kick.endTickExclusive === pie+150 && !hits.length,'Check last kick')
  const change = patch => bass.map(n => n === note ? {...note,...patch} : n)
  const shift = delta => drums.map(n => n === kick ?
    {...kick,startTick:pie+delta,endTickExclusive:pie+delta+150} : n).sort(order)
  return {
    bass:{short:change({endTickExclusive:pie+300}),held:change({endTickExclusive:pie+1440}),
      octave:change({pitch:45})},
    drums:{early:shift(-480),late:shift(480),rest:drums.filter(n => n !== kick)}
  }
}

function shuffle(keys) {
  const result = []
  while (keys.length) result.push(keys.splice(randomInt(keys.length),1)[0])
  return result
}

export function players(root) {
  const db = store('fui-yo-players',root)
  const source = store('fui-yo-stems',root)
  const pack = source.head()
  check(pack?.data.kind === 'individual-tracks' &&
    ['score.json','bass.wav','drums.wav','guide.wav','space.wav'].every(f => pack.files[f]),
    'Run stems fui-yo first')
  if (!db.head()) db.commit(null,({stage,write}) => {
    const score = JSON.parse(readFileSync(join(pack.folder,'score.json')))
    const parts = variations(score.parts)
    const orders = {}
    for (const [role,options] of Object.entries(parts)) {
      orders[role] = shuffle(Object.keys(options))
      for (const [label,notes] of Object.entries(options))
        write(role+'-'+label+'.mid',pitchedMidi(notes,score,role === 'bass' ? 0 : 9))
    }
    const path = name => fileURLToPath(new URL('../'+name,import.meta.url))
    const result = spawnSync(path('.venv/bin/python'),[path('workers/audio/players.py')],{
      cwd:stage,input:JSON.stringify({folder:pack.folder,parts,orders}),encoding:'utf8',timeout:120000
    })
    if (result.error) throw result.error
    check(result.status === 0,result.stderr || 'Player comparison failed')
    const qc = JSON.parse(result.stdout)
    const files = inventory(stage)
    for (const [role,labels] of Object.entries(orders)) {
      for (const name of ['compare-'+role,...labels.map(k => role+'-'+k)]) {
        const f = files.find(item => item.path === name+'.wav')
        check(f?.sampleRate === 48000 && f.channels === 2 &&
          f.frames === (name.startsWith('compare-') ? 4*418909 : 4656000),'Invalid audio '+name)
      }
    }
    write('qc.json',qc)
    check(source.head().hash === pack.hash,'Stems changed during comparison')
    return {kind:'players',status:'proposal',sourceHash:pack.hash,orders,first:'original',bars:[39,42]}
  },{reserve:320*1024**2})
  const saved = db.head()
  check(saved.data.kind === 'players' && saved.data.sourceHash === pack.hash,'Stale player comparison')
  return {folder:saved.folder,order:'Original, A, B, C',bass:join(saved.folder,'compare-bass.wav'),
    drums:join(saved.folder,'compare-drums.wav'),fixed:'Original partner in each comparison'}
}

import { spawnSync } from 'node:child_process'
import { randomInt } from 'node:crypto'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import { store } from '../store.mjs'
import { requireThat as check, review } from '../contracts/index.mjs'
import { safePath, sha } from '../inventory.mjs'
import { recall } from './archive.mjs'
import { order } from './live.mjs'

const labels = ['1','2','3']
const question = 'Which bass ending leaves room for the last word without losing the pulse?'

export function prepare(print,root) {
  const db = store('theory-listen',root)
  const source = store('lab-riff',root).load('r01')
  const theory = recall(root)
  const raw = readFileSync(safePath(print))
  const printHash = sha(raw)
  const inputs = { printHash, backingHash:source.hash, theoryHash:theory.files['theory.json'] }
  if (db.head()) {
    const prior = db.load('r01').data
    check(Object.entries(inputs).every(([k,v]) => prior[k] === v),'Different source. Preserve the existing comparison.')
    return listen(root)
  }
  db.commit(null,({stage,write}) => {
    write('bass.wav',raw)
    const job = { print:'bass.wav', guitar:join(source.folder,'guitar.wav'), drums:join(source.folder,'drums.wav') }
    const path = name => fileURLToPath(new URL('../../'+name,import.meta.url))
    const result = spawnSync(path('.venv/bin/python'),[path('workers/audio/endings.py')],{
      cwd:stage, input:JSON.stringify(job), encoding:'utf8', timeout:60000
    })
    if (result.error) throw result.error
    check(result.status === 0,result.stderr || 'Bass comparison stopped')
    const qc = JSON.parse(result.stdout)
    const blind = order.slice(1)
    for (let i=blind.length-1;i>0;i--) {
      const j = randomInt(i+1)
      ;[blind[i],blind[j]] = [blind[j],blind[i]]
    }
    for (const [i,key] of blind.entries()) write(labels[i]+'.wav',readFileSync(join(stage,key+'.wav')))
    check(store('lab-riff',root).load('r01').hash === inputs.backingHash &&
      recall(root).files['theory.json'] === inputs.theoryHash,'Source changed during comparison')
    write('qc.json',qc)
    return { kind:'comparison', ...inputs, blind, gains:['original',...blind].map(key => qc.measurements[key].gainDb),
      question, patch:'Electric Bass Raw', offset:0 }
  })
  return listen(root)
}

export function listen(root) {
  const db = store('theory-listen',root)
  const head = db.head()
  check(head,'Prepare the T05 comparison first')
  const pack = db.load('r01')
  check(pack.data.kind === 'comparison','Missing T05 comparison')
  return { revision:head.revision, question:pack.data.question,
    previews:['original',...labels].map(name => join(pack.folder,name+'.wav')), decision:head.data.decision }
}

export function choose(opt,root) {
  const db = store('theory-listen',root)
  const pack = db.load('r01')
  const { vote,reason,revision,simulated } = opt
  check(revision === pack.revision && ['original','none',...labels].includes(vote),
    'Specify --revision r01 and --vote original, 1, 2, 3 or none')
  const { blind,gains } = pack.data
  const decision = review({ schemaVersion:1, songId:'theory-listen', revision, startTick:23040,
    endTickExclusive:30720, vote:blind[labels.indexOf(vote)] ?? vote, reason,
    blindLabel:vote, actor:simulated ? 'simulation' : 'artist', status:'reviewed',
    timestamp:new Date().toISOString(), order:blind.map(k => 'take-'+k.toLowerCase()), gains,
    measurementVersion:'pyloudnorm 0.1.1', next:'Check the last word against the selected ending.' })
  db.commit(pack.hash,() => ({ kind:'review', decision }))
  return listen(root)
}

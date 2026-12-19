import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual as same } from 'node:util'
import { requireThat as check } from './contracts/index.mjs'
import { inventory, sha } from './inventory.mjs'
import { store } from './store.mjs'
import { clock } from './timeline.mjs'

const roles = ['bass','drums','guide','keys','space']
const mixes = Object.fromEntries(['keys','space'].flatMap(piano => [
  [piano,['bass','drums',piano,'guide']], ['backing-'+piano,['bass','drums',piano]]
]))

function sources(root) {
  const db = store('fui-yo',root)
  const mix = db.head()
  check(mix?.revision === 'r02' && mix.data.kind === 'bridge-comparison','Run arrange fui-yo --audio first')
  const score = db.load('r01')
  const verse = store('theory-voice',root).load('r02')
  const bass = store('theory-listen',root).load('r01')
  check(score.data.kind === 'arrangement' && mix.data.voiceHash === verse.hash &&
    verse.parentHash === score.data.voiceHash && verse.data.bandHash === score.data.rhythmHash &&
    verse.data.printHash === bass.hash && bass.data.printHash === bass.files['bass.wav'],
    'Check the T09 score, archived verse and bass print')
  for (const [pack,files] of [[score,['score.json',...roles.map(r => r+'.mid')]],
    [mix,['qc.json',...Object.keys(mixes).map(k => k+'.wav')]],[bass,['bass.wav']]]) {
    for (const file of files) check(pack.files[file],'Missing source '+file)
  }
  return {score,mix,bass,hashes:{score:score.hash,mix:mix.hash,verse:verse.hash,bass:bass.hash}}
}

export function stems(root) {
  const db = store('fui-yo-stems',root)
  const {score,mix,bass,hashes} = sources(root)
  if (!db.head()) db.commit(null,({stage,write}) => {
    const original = name => {
      const file = readFileSync(join(score.folder,name))
      check(sha(file) === score.files[name],'Source changed during export: '+name)
      return file
    }
    const bytes = original('score.json')
    const plan = JSON.parse(bytes)
    const {frames} = clock({...plan,sampleRate:48000,tailFrames:48000})
    const path = name => fileURLToPath(new URL('../'+name,import.meta.url))
    const job = {parts:plan.parts,mixes:mix.folder,bass:join(bass.folder,'bass.wav')}
    const result = spawnSync(path('.venv/bin/python'),[path('workers/audio/stems.py')],{
      cwd:stage,input:JSON.stringify(job),encoding:'utf8',timeout:120000
    })
    if (result.error) throw result.error
    check(result.status === 0,result.stderr || 'Stem renderer stopped')
    const qc = JSON.parse(result.stdout)
    const files = inventory(stage)
    check(qc.frames === frames && qc.sampleRate === 48000 && qc.tailFrames === 48000 &&
      Object.keys(mixes).every(k => qc.maxAbsoluteError[k] >= 0 && qc.maxAbsoluteError[k] <= 1e-7),
      'Invalid stem reconstruction report')
    for (const role of roles) {
      const file = files.find(f => f.path === role+'.wav')
      check(file?.frames === frames && file.channels === 2 && file.sampleRate === 48000 &&
        qc.peak[role] > 0 && qc.peak[role] < 1,'Invalid stem '+role)
      write(role+'.mid',original(role+'.mid'))
    }
    write('score.json',bytes)
    write('qc.json',qc)
    check(same(sources(root).hashes,hashes),'Sources changed during stem export')
    return {kind:'individual-tracks',status:'proposal',hashes,mixes,gainDb:0,originTick:0}
  },{reserve:256*1024**2})
  const pack = db.head()
  check(pack.data.kind === 'individual-tracks' && same(pack.data.hashes,hashes) &&
    same(pack.data.mixes,mixes),'Stale stem pack')
  for (const file of ['qc.json',...roles.map(r => r+'.wav')]) check(pack.files[file],'Missing '+file)
  for (const file of ['score.json',...roles.map(r => r+'.mid')])
    check(pack.files[file] === score.files[file],'Source mismatch for '+file)
  return {folder:pack.folder,revision:pack.revision,mixes,report:join(pack.folder,'qc.json')}
}

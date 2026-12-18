import { spawnSync } from 'node:child_process'
import { randomInt } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { clock } from './timeline.mjs'
import { songPlan, takeRequest, verifyEdit, review, requireThat as check } from './contracts/index.mjs'
import { inventory } from './inventory.mjs'

const songId = 'lab-riff'
const plan = songPlan({
  schemaVersion: 1, songId, parentRevision: null, brief: 'D minor. Leave the last beat for the voice.',
  ppq: 960, sampleRate: 48000, tempoMap: [{ tick: 0, bpm: 110 }], meterMap: [{ tick: 0, meter: '4/4' }],
  pickupTicks: 0, tailFrames: 48000, endTickExclusive: 30720, roles: ['guitar','drums','bass'],
  protectedRoles: ['guitar','drums'], chordConfidence: 1, motifAnchors: [0,23040],
  voice: 'Unrecorded', referenceIntent: 'Synthetic timing test',
  sections: [{ id: 'riff', startTick: 0, endTickExclusive: 30720, group: '4' }]
})
const { frame, frames } = clock(plan)
const labels = ['A','B','C']
const keys = ['take1','take2','take3']
const meter = 'pyloudnorm 0.1.1'
const next = 'Does the final beat leave room for the singer?'

function worker(stage, job) {
  const python = fileURLToPath(new URL('../.venv/bin/python',import.meta.url))
  const script = fileURLToPath(new URL('../workers/audio/worker.py', import.meta.url))
  const result = spawnSync(python, ['-B',script], {
    cwd: stage, input: JSON.stringify({ ...job, frames }), encoding: 'utf8', timeout: 60000
  })
  if (result.error) throw result.error
  check(result.status === 0, result.stderr || 'Audio worker stopped')
  return JSON.parse(result.stdout)
}

function events(role, pattern) {
  const notes = []
  for (let bar = 0; bar < 8; bar++) {
    for (const [offset,duration,interval] of pattern) {
      const startTick = bar*3840 + offset
      if (startTick >= 29760) continue
      const pitch = role === 'drums' ? 36 : [38,34,41,36][bar%4] + interval + (role === 'guitar' ? 12 : 0)
      notes.push({ role, pitch, startTick, endTickExclusive: Math.min(startTick + duration, 29760) })
    }
  }
  return notes
}
const timed = notes => notes.map(n => ({ ...n, start: frame(n.startTick), end: frame(n.endTickExclusive) }))

export function request(parent, ending = false) {
  return { schemaVersion: 1, songId, parentRevision: parent.revision, parentHash: parent.hash,
    context: ['guitar-01','drums-01'], lockedRoles: ['guitar','drums'], targetRole: 'bass',
    startTick: ending ? 23040 : 0, endTickExclusive: 30720, intent: 'Let the singer enter alone on the last beat.',
    candidateCount: 3, provider: 'fixture', seed: 17, localOnly: true }
}

export function initialize(db) {
  check(db.dir.endsWith('/'+songId), 'Use fixture lab-riff')
  return db.commit(null, ({ stage, write }) => {
    const tracks = { guitar: events('guitar', [[0,820,0],[1440,320,7],[1920,880,0]]),
      drums: events('drums', [[0,340,0],[960,220,0],[1920,340,0],[2880,220,0]]) }
    const qc = worker(stage, { mode: 'source', tracks: { guitar: timed(tracks.guitar), drums: timed(tracks.drums) } })
    const assets = inventory(stage).map(a => {
      const role = a.path.split('.')[0]
      return { ...a, role, id: role+'-01', source: 'fixture', rights: 'synthetic', origin: 'generated',
        stage: 'dry', bus: 'main', returns: 'none', tailFrames: plan.tailFrames }
    })
    check(assets.length === 2, 'Missing backing')
    write('qc.json', qc)
    return { kind: 'source', plan, assets, tracks, next }
  })
}

function source(db) {
  const original = db.load('r01')
  check(isDeepStrictEqual(original.data.plan, plan), 'Unexpected lab plan')
  for (const role of plan.protectedRoles) {
    const a = original.data.assets.find(x => x.role === role)
    check(a?.path === role+'.wav' && a.sha256 === original.files[a.path], 'Missing or changed ' + role)
  }
  return original
}

export function validate(db, q) {
  const original = source(db)
  const parent = db.head()
  takeRequest(q, { plan, assets: original.data.assets, revision: parent.revision, hash: parent.hash })
  check(isDeepStrictEqual(q, request(parent, q.startTick === 23040)), 'Use the full or ending fixture request, seed 17')
  if (q.startTick) check(parent.data.selection?.key, 'Select a bass take before revising the ending')
  return { original, parent }
}

export function render(db,q) {
  const { original, parent } = validate(db,q)
  return db.commit(q.parentHash, ({ stage, write }) => {
    const patterns = [
      [[0,720,0],[1920,640,0]],
      [[0,2780,0]],
      [[960,620,0],[2400,420,7]]
    ]
    const selected = parent.data.selection
    const base = q.startTick ? db.load(selected.revision) : null
    const before = base ? base.data.tracks[selected.key] : []
    const tracks = {}, audio = {}
    for (const [i,key] of keys.entries()) {
      const phrase = events('bass', patterns[i]).filter(n => n.startTick >= q.startTick)
      const notes = [...before.filter(n => n.startTick < q.startTick), ...phrase]
      verifyEdit(before, notes, q)
      tracks[key] = notes
      audio[key] = timed(notes)
    }
    const qc = worker(stage, { mode: 'render', tracks: audio, landmarks: [0,frame(23040)],
      sources: plan.protectedRoles.map(r => join(original.folder,r+'.wav')) })
    const assets = inventory(stage).map(a => {
      const preview = a.path.startsWith('preview-')
      return { ...a, id: a.path.slice(0,-4), role: preview ? 'mix' : 'bass', source: 'fixture',
        rights: 'synthetic', origin: 'rendered', stage: preview ? 'preview' : 'dry',
        tailFrames: plan.tailFrames, bus: 'main', returns: 'none' }
    })
    for (const key of [...keys,...['original',...keys].map(k => 'preview-'+k)]) {
      check(assets.some(a => a.id === key && a.frames === frames && a.sampleRate === 48000 && a.channels === 1) &&
        qc[key], 'Missing or invalid output ' + key)
    }
    if (base) {
      const prefix = path => {
        const bytes = readFileSync(path)
        // The worker writes mono float32 WAVs with the samples in the final chunk.
        return bytes.subarray(-frames * 4, (frame(q.startTick) - frames) * 4)
      }
      const prior = prefix(join(base.folder,selected.key+'.wav'))
      for (const key of keys) check(prior.equals(prefix(join(stage,key+'.wav'))), 'Earlier bass changed')
    }
    const order = [...keys]
    for (let i = 2; i > 0; i--) {
      const j = randomInt(i+1)
      ;[order[i],order[j]] = [order[j],order[i]]
    }
    const gains = ['original',...order].map(k => qc['preview-'+k].gain)
    write('qc.json', qc)
    for (const [i,key] of order.entries()) write(labels[i]+'.wav', readFileSync(join(stage,'preview-'+key+'.wav')))
    check(source(db).hash === original.hash, 'Backing changed during render')
    return { kind: 'audition', sourceHash: original.hash, request: q, tracks, assets, order, gains, next }
  })
}

export function decide(db, revision, vote, reason, actor) {
  const pack = db.load(revision)
  check(pack.data.kind === 'audition' && pack.data.sourceHash === source(db).hash, 'Choose a verified audition')
  const { order,gains,request: q } = pack.data
  const decision = review({ schemaVersion: 1, songId, revision, vote, reason, actor, next,
    startTick: q.startTick, endTickExclusive: q.endTickExclusive, measurementVersion: meter,
    order, gains, timestamp: new Date().toISOString(), status: 'reviewed' })
  const key = order[labels.indexOf(vote)]
  return db.commit(pack.hash, () => ({ kind: 'decision', decision, selection: { revision, key, vote }, next }))
}

export function restore(db, revision) {
  const parent = db.head()
  const prior = db.load(revision)
  check(prior.data.kind === 'decision', 'Restore a decision revision')
  db.load(prior.data.selection.revision)
  return db.commit(parent.hash, () => ({ ...prior.data, kind: 'restore', restoredFrom: revision }))
}

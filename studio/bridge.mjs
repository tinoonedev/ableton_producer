import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { randomInt } from 'node:crypto'
import { store } from './store.mjs'
import { safePath, sha } from './inventory.mjs'
import { clock } from './timeline.mjs'
import { requireThat as check, asset, id, verifyEdit } from './contracts/index.mjs'

const labels = ['A','B','C']
const prompts = [
  'Solo dry electric bass. Lock to the main kick accents. Repeat a short warm two-bar pulse. Leave the last beat empty.',
  'Single dry fingerstyle bass. Answer the guitar with short rising phrases in bars four and seven. Leave the last beat empty.',
  'Solo electric bass. Enter after the downbeat. Sparse muted syncopation with more urgency on the second pass. Stop before the last beat.'
]
const text = x => typeof x === 'string' && x.trim().length > 0
const count = x => Number.isSafeInteger(x) && x >= 0
const now = () => new Date().toISOString()
const tool = name => fileURLToPath(new URL('../' + name, import.meta.url))
const read = path => {
  const file = safePath(path)
  const info = statSync(file)
  check(info.isFile() && info.size <= 128 * 1024 ** 2, 'Expected regular file up to 128 MiB')
  return readFileSync(file)
}
function inspect(bytes, kind, length, extra) {
  const r = spawnSync(tool('.venv/bin/python'),
    [tool('workers/audio/bridge_media.py'), kind, String(length), String(extra)],
    { input: bytes, timeout: 30000, maxBuffer: 8 * 1024 ** 2 })
  check(!r.error && r.status === 0, r.stderr?.toString().trim() || 'Check media worker and make audio-setup')
  return JSON.parse(r.stdout)
}
function audio(bytes, name, role, frames, tail, guide = false) {
  check(count(tail), 'Declare tail in frames')
  return asset({ schemaVersion: 1, id: name, role, path: name + '.wav', sha256: sha(bytes),
    source: guide ? 'Original guide' : 'Operator import', rights: guide ? 'original' : 'release review pending',
    origin: guide ? 'rendered' : 'generated', stage: 'original', bus: 'comparison', returns: 'none',
    patch: null, startTick: 0, ...inspect(bytes, 'wav', frames, tail) })
}
function prepare(song, q) {
  check(q.schemaVersion === 1 && q.songId === song && q.localOnly === false &&
    q.provider === 'suno-bridge' && q.approvedForUpload === true, 'Require a separate approved Bridge brief')
  check(id(q.section) && id(q.set) && text(q.key) && text(q.feel) && text(q.intent), 'Missing session details')
  check(count(q.bars) && q.bars > 0 && q.bars <= 64 && count(q.restTicks) &&
    q.restTicks < q.bars * 3840 && count(q.maxCredits) && q.maxCredits > 0, 'Invalid timing or budget')
  const end = q.bars * 3840
  const frames = clock({ ppq: 960, sampleRate: 48000, endTickExclusive: end,
    tempoMap: [{ tick: 0, bpm: q.bpm }], meterMap: [{ tick: 0, meter: '4/4' }] }).end
  const list = q.prompts ?? (q.targetRole === 'bass' && q.bars === 8 ? prompts : [])
  check(Array.isArray(list) && list.length === 3 && list.every(text), 'Supply three prompts')
  check(['bass','guitar','drums','keys','strings','texture','vocal'].includes(q.targetRole), 'Unknown target')
  check(Array.isArray(q.guides) && q.guides.length > 0, 'Missing guides')
  const files = new Map()
  const guides = q.guides.map(g => {
    check(id(g.role) && !['unknown','mix',q.targetRole].includes(g.role) && g.rights === 'original' &&
      !files.has(g.role), 'Duplicate, unapproved or conflicting guide')
    const bytes = read(g.file)
    const a = audio(bytes, g.role, g.role, frames, 0, true)
    check(g.sha256 === a.sha256, 'Guide checksum changed')
    files.set(g.role, bytes)
    return a
  })
  return { files, state: { schemaVersion: 1, songId: song, provider: 'suno-bridge', localOnly: false,
    approvedForUpload: true, set: q.set, section: q.section, key: q.key, feel: q.feel,
    intent: q.intent, targetRole: q.targetRole, lockedRoles: [...files.keys()], guides,
    bpm: q.bpm, ppq: 960, meter: '4/4', startTick: 0, endTickExclusive: end, frames,
    restFromTick: end - q.restTicks, prompts: list, maxCredits: q.maxCredits,
    attempts: [], media: [], reviews: [], checks: [] } }
}
function credits(s) {
  const spent = s.attempts.reduce((sum,a) => sum + (a.charged ?? 0), 0)
  const held = s.attempts.reduce((sum,a) => sum + (a.charged == null ? a.cost : 0), 0)
  return { spent, held, available: s.maxCredits - spent - held }
}
function sheet(s, label) {
  check(labels.includes(label), 'Choose A, B or C')
  return { set: s.set, guides: s.guides.map(g => [g.path,g.sha256]), bpm: s.bpm, meter: s.meter,
    track: s.targetRole + '-' + label, loop: ['1.1.1', (s.endTickExclusive / 3840 + 1) + '.1.1'],
    prompt: s.prompts[labels.indexOf(label)], credits: credits(s),
    instructions: 'Check exact Set and referenced files before connecting. Only the listed guides may be present. Verify empty audio destination, loop, focus and cost. Stop on mismatch. Reserve before one manual submission. Never retry an uncertain result.' }
}
function span(s, q) {
  const startTick = q.startTick ?? 0, endTickExclusive = q.endTickExclusive ?? s.endTickExclusive
  check(count(startTick) && count(endTickExclusive) && startTick < endTickExclusive &&
    endTickExclusive <= s.endTickExclusive, 'Invalid edit range')
  return { startTick, endTickExclusive }
}
function match(s, key) {
  const item = s.media.find(m => m.id === key)
  check(item, 'Missing source asset')
  return item
}
function ingest(s, q, revision, files) {
  check(id(q.id) && q.startTick === 0 && text(q.file), 'Provide an asset ID, file and shared origin 0')
  const bytes = read(q.file)
  const hash = sha(bytes)
  const duplicate = s.media.find(m => m.id === q.id)
  if (duplicate) {
    check(duplicate.sha256 === hash && duplicate.kind === q.kind && duplicate.sourceId === q.sourceId,
      'Asset ID already used')
    return false
  }
  const role = s.targetRole
  check(!s.guides.some(g => g.id === q.id), 'Guide ID reserved')
  let item
  if (['take','control','print'].includes(q.kind)) {
    item = audio(bytes, q.id, role, s.frames, q.tailFrames ?? 0)
    if (q.kind === 'take') {
      const attempt = s.attempts.find(a => a.id === q.sourceId)
      check(attempt?.status === 'returned' && !attempt.assetId, 'Reconcile attempt first')
      check(![...s.guides,...s.media].some(m => m.sha256 === hash), 'Duplicate audio')
      attempt.assetId = q.id
      item.source = 'Suno Bridge'
    } else {
      check(text(q.patch), 'Name the instrument and preset')
      if (q.kind === 'print') check(match(s,q.sourceId).kind === 'performance', 'Expected performance MIDI')
      item.origin = 'rendered'
      item.patch = q.patch
    }
  } else {
    const source = match(s,q.sourceId)
    const stages = { raw: ['take'], corrected: ['raw','corrected'], performance: ['corrected','performance'] }
    check(Object.hasOwn(stages,q.kind) && stages[q.kind].includes(source.kind), 'Invalid MIDI lineage')
    const events = inspect(bytes,'mid',s.endTickExclusive,q.kind === 'raw' ? s.endTickExclusive : s.restFromTick)
      .map(e => ({ ...e, role }))
    const region = span(s,{startTick:q.editStart,endTickExclusive:q.editEnd})
    if (source.events) verifyEdit(source.events,events,{ ...region,targetRole: role })
    else check(!region.startTick && region.endTickExclusive === s.endTickExclusive,'Transcribe full take first')
    if (q.kind === 'performance') check(text(q.patch), 'Name the patch and mapping')
    item = asset({ schemaVersion: 1, id: q.id, path: q.id + '.mid', role, sha256: hash, startTick: 0,
      source: source.id, rights: source.rights, origin: 'transcribed', stage: q.kind, events, region,
      bus: 'comparison', returns: 'none', patch: q.patch ?? null })
  }
  files.set(item.path,bytes)
  s.media.push({ ...item, kind: q.kind, sourceId: q.sourceId, revision })
  return true
}

function audition(s,q,files,db,revision) {
  check(Array.isArray(q.ids) && q.ids.length >= 2 && q.ids.length <= 4 &&
    new Set(q.ids).size === q.ids.length, 'Compare two to four distinct prints')
  const order = q.ids.map(key => match(s,key))
  check(order.every(m => Number.isFinite(m.lufs)), 'Audition audio only')
  for (let i = order.length - 1; i > 0; i--) {
    const j = randomInt(i+1)
    ;[order[i],order[j]] = [order[j],order[i]]
  }
  const target = Math.min(-18,...order.map(m => m.lufs))
  const gains = order.map((m,i) => {
    const bytes = read(join(db.load(m.revision).folder,m.path))
    check(sha(bytes) === m.sha256, 'Source changed')
    files.set('choice-' + (i+1) + '.wav',bytes)
    return target - m.lufs
  })
  s.round = { revision, order: order.map(m => m.id), gains, target, measurementVersion: 'pyloudnorm-0.1.1' }
}
function ballot(db,s) {
  check(s.round,'Start an audition first')
  const folder = db.load(s.round.revision).folder
  return s.round.gains.map((gainDb,i) => ({ choice: i+1, gainDb, file: join(folder,'choice-' + (i+1) + '.wav') }))
}
function mutate(action,s,q,files,db,revision) {
  const a = s.attempts.find(row => row.id === q.id)
  switch (action) {
    case 'reserve': {
      const card = sheet(s,q.id)
      check(!a && !s.attempts.some(x => x.charged == null), 'Duplicate or unresolved attempt')
      check(q.set === s.set && q.track === card.track && q.empty === true && q.focus === true &&
        q.guidesVerified === true && q.loopEnd === card.loop[1] && q.loopStart === card.loop[0] &&
        q.bpm === s.bpm && q.meter === s.meter, 'Wrong Set, guide scope, tempo, focus, destination or loop')
      check(count(q.cost) && q.cost > 0 && q.cost <= credits(s).available,'Credit limit')
      s.attempts.push({ id: q.id, at: now(), status: 'pending', cost: q.cost, card, parentHash: q.parentHash })
      break
    }
    case 'receipt':
      check(a && a.charged == null && ['unknown','returned','rejected'].includes(q.status) && text(q.note),
        'Invalid receipt')
      if (q.status !== 'unknown') {
        check(count(q.charged),'Report actual credit charge')
        a.charged = q.charged
      }
      Object.assign(a,{ status: q.status, note: q.note, updated: now() })
      break
    case 'import': return ingest(s,q,revision,files)
    case 'audition': audition(s,q,files,db,revision); break
    case 'decide': {
      const r = s.round
      check(r && q.round === r.revision && count(q.choice) && q.choice <= r.order.length &&
        text(q.reason) && count(q.minutes) && ['artist','simulation'].includes(q.actor), 'Invalid decision')
      const selected = q.choice ? r.order[q.choice-1] : null
      const review = { ...r, ...span(s,q), selected, actor: q.actor, minutes: q.minutes,
        reason: q.reason, timestamp: now(), decisionRevision: revision }
      s.reviews.push(review)
      if (q.actor === 'artist') s.selection = review
      delete s.round
      break
    }
    case 'restore': {
      const choice = s.reviews.find(row => row.decisionRevision === q.decisionRevision && row.actor === 'artist')
      check(choice,'Unknown artist decision')
      s.selection = choice
      break
    }
    case 'verify':
      check(text(q.note) && ['dry-run','reopen','forge','blocked'].includes(q.result),'Record observed result')
      s.checks.push({ at: now(), note: q.note, result: q.result, revision })
      break
    default: throw Error('Unknown Bridge action')
  }
  return true
}

// Every write is a new revision. The selected performance can roll back, the credit ledger cannot.
export function bridge(song,args,root) {
  const [action,arg] = args
  check(id(song) && args.length <= 2,'Use bridge <song> <action> [json-file or label]')
  const db = store('bridge-' + song, root)
  const head = db.head()
  const s = head?.data
  const result = h => ({ revision: h.revision, parentHash: h.hash, credits: credits(h.data),
    ...(h.data.round ? { round: h.data.round.revision, choices: ballot(db,h.data) } : { selection: h.data.selection ?? null }) })
  const input = () => JSON.parse(read(arg))
  if (action === 'init' || action === 'preview') {
    check(!head,'Use a new trial ID or resume')
    const {files,state} = prepare(song,input())
    if (action === 'preview') return labels.map(l => sheet(state,l))
    const first = db.commit(null,({ write }) => {
      for (const [key,bytes] of files) write(key + '.wav',bytes)
      return state
    })
    return { ...result(first), guideFolder: first.folder }
  }
  check(s?.provider === 'suno-bridge' && s.songId === song,'No Bridge trial here')
  if (action === 'sheet') return sheet(s,arg)
  if (action === 'resume') return { ...result(head), checks: s.checks,
    attempts: s.attempts.map(({id,status,charged,assetId}) => ({id,status,charged,assetId})),
    assets: s.media.map(({id,kind}) => ({id,kind})) }
  if (action === 'library') {
    if (!s.selection?.selected) return []
    const m = match(s,s.selection.selected)
    const source = m.kind === 'print' ? match(s,m.sourceId) : m
    return [{ song, section:s.section, role:s.targetRole, bpm:s.bpm, meter:s.meter, key:s.key,
      feel:s.feel, patch:m.patch, decision:s.selection, file:join(db.load(m.revision).folder,m.path),
      pattern:join(db.load(source.revision).folder,source.path) }]
  }
  const q = input()
  check(q.parentHash === head.hash, 'Stale parent. Resume before editing.')
  const files = new Map()
  const revision = 'r' + String(Number(head.revision.slice(1))+1).padStart(2,'0')
  if (!mutate(action,s,q,files,db,revision)) return result(head)
  return result(db.commit(q.parentHash,({ write }) => {
    for (const [name,bytes] of files) write(name,bytes)
    return s
  }))
}

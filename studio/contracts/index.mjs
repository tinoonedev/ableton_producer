import { clock } from '../timeline.mjs'
import { isDeepStrictEqual } from 'node:util'

export function requireThat(ok, message) {
  if (!ok) throw Error(message)
}
const check = requireThat
const str = x => typeof x === 'string' && !!x.trim()
const int = Number.isSafeInteger
const digest = x => str(x) && /^[a-f0-9]{64}$/.test(x)
export const id = x => str(x) && /^[a-z0-9][a-z0-9_-]{0,79}$/.test(x)
const roles = ['guitar','drums','bass','keys','vocal','strings','texture','guide','mix','unknown']
const unique = (xs, predicate) => Array.isArray(xs) && new Set(xs).size === xs.length && xs.every(predicate)
const version = x => check(x?.schemaVersion === 1, 'Expected schemaVersion 1')
const span = (x, start, end) => check(int(x.startTick) && int(x.endTickExclusive) &&
  x.startTick >= start && x.startTick < x.endTickExclusive && x.endTickExclusive <= end,
  'Invalid tick span or event outside requested range')

export function songPlan(p) {
  version(p)
  clock(p)
  check(id(p.songId) && (p.parentRevision === null || id(p.parentRevision)) && str(p.brief), 'Invalid song or parent')
  check(unique(p.roles, r => roles.includes(r) && r !== 'unknown') &&
    unique(p.protectedRoles, r => p.roles.includes(r)), 'Invalid roles')
  check(p.sections?.length && unique(p.sections.map(s => s.id), id), 'Invalid sections')
  let last = -p.pickupTicks
  for (const section of p.sections) {
    span(section, last, p.endTickExclusive)
    check(section.startTick === last && str(section.group), 'Check section boundaries and grouping')
    last = section.endTickExclusive
  }
  check(last === p.endTickExclusive && Array.isArray(p.motifAnchors) && str(p.voice) &&
    str(p.referenceIntent) && Number.isFinite(p.chordConfidence) && p.chordConfidence >= 0 &&
    p.chordConfidence <= 1, 'Missing plan context or final rest')
  return p
}

export function asset(a) {
  version(a)
  check(id(a.id) && str(a.path) && !a.path.includes('\\') &&
    a.path.split('/').every(x => x && x !== '.' && x !== '..') && digest(a.sha256), 'Invalid asset ID, path or checksum')
  check(roles.includes(a.role) && str(a.source) && str(a.rights) &&
    ['native','transcribed','generated','rendered','separated'].includes(a.origin) &&
    str(a.stage) && str(a.bus) && str(a.returns) && (a.patch === null || str(a.patch)) &&
    int(a.startTick), 'Invalid asset provenance or routing')
  if (/\.wav$/i.test(a.path)) check([a.frames,a.channels,a.sampleRate].every(n => int(n) && n > 0) &&
    int(a.tailFrames) && a.tailFrames >= 0 && a.tailFrames < a.frames, 'Invalid WAV dimensions')
  return a
}

export function takeRequest(q, { plan, assets, revision, hash }) {
  version(q)
  songPlan(plan)
  check(q.songId === plan.songId && id(q.parentRevision) && q.parentRevision === revision &&
    digest(q.parentHash) && q.parentHash === hash, 'Stale parent or wrong song. Refresh the request.')
  span(q, -plan.pickupTicks, plan.endTickExclusive)
  check(unique(q.lockedRoles, r => plan.roles.includes(r)) && plan.protectedRoles.every(r => q.lockedRoles.includes(r)) &&
    plan.roles.includes(q.targetRole) && !q.lockedRoles.includes(q.targetRole), 'Unknown or frozen target role, or missing lock')
  assets.forEach(asset)
  check(unique(assets.map(a => a.id), id) && unique(q.context, id) && q.context.length &&
    q.context.every(key => assets.some(a => a.id === key && a.rights !== 'unknown')) &&
    q.lockedRoles.every(r => assets.some(a => a.role === r && q.context.includes(a.id))), 'Missing source or rights for locked context')
  check(q.provider === 'fixture' && q.localOnly === true && int(q.seed) && int(q.candidateCount) &&
    q.candidateCount >= 1 && q.candidateCount <= 3 && str(q.intent), 'Invalid fixture parameters')
  return q
}

export function verifyEdit(before, after, q) {
  const outside = events => events.filter(e => {
    check(int(e.startTick) && int(e.endTickExclusive) && e.startTick < e.endTickExclusive, 'Invalid event')
    return e.role !== q.targetRole || e.startTick < q.startTick || e.endTickExclusive > q.endTickExclusive
  })
  check(isDeepStrictEqual(outside(before), outside(after)), 'Frozen role or event crossing edit boundary')
}

export function review(r) {
  version(r)
  span(r, 0, Number.MAX_SAFE_INTEGER)
  check(id(r.songId) && id(r.revision) && ['artist','simulation'].includes(r.actor) &&
    ['A','B','C','original','none'].includes(r.vote) && str(r.reason) && str(r.next) &&
    Number.isFinite(Date.parse(r.timestamp)) && r.status === 'reviewed' &&
    str(r.measurementVersion) && unique(r.order,id) && r.order.length === 3 &&
    Array.isArray(r.gains) && r.gains.length === 4 && r.gains.every(Number.isFinite), 'Invalid review')
  return r
}

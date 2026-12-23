import { mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, statfsSync, writeFileSync, lstatSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { safePath, sha } from './inventory.mjs'
import { id, requireThat as check } from './contracts/index.mjs'

const label = n => 'r' + String(n).padStart(2, '0')
const encode = data => JSON.stringify(data, null, 2) + '\n'
const filename = (name,songId) => check((songId.startsWith('song-') && name==='Hybrid.als') || /^[A-Za-z0-9_-]+\.(wav|json|mid)$/.test(name) && name !== 'manifest.json', 'Invalid pack filename')
export const privateRoot = join(homedir(), '.astrostudio', 'sessions')

export function store(songId, root = privateRoot) {
  check(id(songId), 'Invalid song ID')
  const dir = safePath(join(resolve(root), songId))
  for (let p = dir; p !== '/'; p = dirname(p))
    check(!lstatSync(join(p,'.git'), { throwIfNoEntry: false }), 'Private sessions must be outside Git')
  function entries() {
    safePath(dir)
    return lstatSync(dir, { throwIfNoEntry: false }) ? readdirSync(dir) : []
  }
  function load(revision) {
    check(/^r\d+$/.test(revision), 'Invalid revision')
    const folder = join(dir, revision)
    const raw = readFileSync(safePath(join(folder,'manifest.json')))
    const manifest = JSON.parse(raw)
    check(manifest.songId === songId && manifest.revision === revision, 'Mismatched revision')
    for (const [name, hash] of Object.entries(manifest.files)) {
      filename(name,songId)
      check(sha(readFileSync(safePath(join(folder,name)))) === hash,
        songId + '/' + revision + '/' + name + ' checksum mismatch. Recover from backup.')
    }
    return { ...manifest, folder, hash: sha(raw) }
  }
  function head() {
    const revisions = entries().filter(n => /^r\d+$/.test(n)).sort((a,b) => +b.slice(1) - +a.slice(1))
    if (!revisions.length) return null
    const latest = load(revisions[0])
    let child = latest
    for (let n = Number(latest.revision.slice(1)); n > 1; n--) {
      check(child.parentRevision === label(n-1), 'Broken revision chain')
      const parent = load(child.parentRevision)
      check(child.parentHash === parent.hash, 'Parent checksum mismatch')
      child = parent
    }
    return latest
  }
  function commit(expectedHash, build, { signal, reserve = 128 * 1024 ** 2 } = {}) {
    const parent = head()
    check((parent?.hash ?? null) === expectedHash, 'Stale parent. Resume and re-plan.')
    const revision = label(parent ? Number(parent.revision.slice(1)) + 1 : 1)
    mkdirSync(dir, { recursive: true, mode: 0o700 })
    const { bavail,bsize } = statfsSync(dir)
    check(bavail * bsize > reserve + 512 * 1024 ** 2, 'Insufficient free disk space')
    const stage = mkdtempSync(join(dir,'.incomplete-'))
    const write = (name, data) => {
      filename(name,songId)
      writeFileSync(join(stage,name), Buffer.isBuffer(data) ? data : encode(data), { flag: 'wx' })
    }
    signal?.throwIfAborted()
    const data = build({ stage, write, revision, parent })
    const files = {}
    for (const name of readdirSync(stage)) {
      filename(name,songId)
      const path = safePath(join(stage,name))
      check(lstatSync(path).isFile() && lstatSync(path).nlink === 1, 'Expected private regular file')
      files[name] = sha(readFileSync(path))
    }
    const manifest = { songId, revision, parentRevision: parent?.revision ?? null, parentHash: expectedHash, files, data }
    writeFileSync(join(stage,'manifest.json'), encode(manifest), { flag: 'wx' })
    check((head()?.hash ?? null) === expectedHash, 'Stale parent. Resume and re-plan.')
    signal?.throwIfAborted()
    // Competing writers derive the same destination. A nonempty directory cannot be replaced.
    const dest = safePath(join(dir,revision))
    check(!lstatSync(dest, { throwIfNoEntry: false }), 'Revision exists')
    renameSync(stage,dest)
    return load(revision)
  }
  return { dir, load, head, commit, incomplete: () => entries().filter(n => n.startsWith('.incomplete-')) }
}

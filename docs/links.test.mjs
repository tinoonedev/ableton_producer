import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Guards the documentation layout: a moved or renamed guide, a stale anchor or a
// machine-specific path fails here instead of leaving a dead link for the next session.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const scanned = ['README.md', 'AGENTS.md', 'DEVELOPMENT.md', 'docs', 'engineer', 'study/README.md']

function markdownFiles(path) {
  const full = join(root, path)
  if (statSync(full).isFile()) return full.endsWith('.md') ? [full] : []
  return readdirSync(full).flatMap(name => markdownFiles(join(path, name)))
}

const withoutFences = text => text.replace(/```[\s\S]*?```/g, block => block.replace(/[^\n]/g, ''))

// GitHub's heading anchors: lower-case, drop punctuation, spaces become hyphens, repeats get -1, -2.
const slug = heading => heading
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim().toLowerCase()
  .replace(/`|\*|_(?=\w)|<[^>]+>/g, '').replace(/[^\p{L}\p{M}\p{N}_\- ]/gu, '').replace(/ /g, '-')

const anchorCache = new Map()
function anchors(file) {
  if (anchorCache.has(file)) return anchorCache.get(file)
  const seen = new Map(), found = new Set(), text = readFileSync(file, 'utf8')
  for (const line of withoutFences(text).split('\n')) {
    const match = /^#{1,6}\s+(.*?)\s*#*\s*$/.exec(line)
    if (!match) continue
    const base = slug(match[1]), count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    found.add(count ? `${base}-${count}` : base)
  }
  for (const match of text.matchAll(/(?:id|name)="([^"]+)"/g)) found.add(match[1])
  anchorCache.set(file, found)
  return found
}

function ignoredByGit(file) {
  try { execFileSync('git', ['check-ignore', '-q', '--', relative(root, file)], { cwd: root, stdio: 'ignore' }); return true }
  catch { return false }
}

const decode = value => { try { return decodeURIComponent(value) } catch { return value } }

test('relative links and anchors in the guides resolve', () => {
  const failures = []
  for (const file of scanned.flatMap(markdownFiles)) {
    const where = relative(root, file)
    for (const match of withoutFences(readFileSync(file, 'utf8')).matchAll(/\]\(\s*(<[^>]+>|[^)\s]+)(?:\s+"[^"]*")?\s*\)/g)) {
      const target = match[1].replace(/^<|>$/g, '')
      if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('//')) continue
      const [path, ...rest] = target.split('#'), fragment = decode(rest.join('#'))
      // Links to Live Sets and captures outside the checkout have to be absolute. Links into it must not be.
      if (path.startsWith('/')) {
        if (path.startsWith(root + '/') || path.includes('/ableton_producer/')) failures.push(`${where}: ${target} points into this checkout by absolute path`)
        continue
      }
      const destination = path === '' ? file : resolve(dirname(file), decode(path))
      if (!existsSync(destination)) {
        // Private material such as artist/ and songs/ is Git-ignored and absent from a fresh checkout.
        if (!ignoredByGit(destination)) failures.push(`${where}: ${target} does not exist`)
        continue
      }
      if (fragment && destination.endsWith('.md') && !anchors(destination).has(fragment))
        failures.push(`${where}: ${target} has no matching heading`)
    }
  }
  assert.deepEqual(failures, [])
})

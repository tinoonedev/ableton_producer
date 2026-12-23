import test from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { forgePaths } from './forge-runtime.mjs'

test('Forge defaults are project-relative and trusted overrides are independent', () => {
  const core = fileURLToPath(new URL('./drums/drumforge-core.js', import.meta.url))
  const bassDir = fileURLToPath(new URL('./bass', import.meta.url))
  assert.deepEqual(forgePaths({}), {core, bassDir})
  assert.deepEqual(forgePaths({DRUMFORGE_CORE:'/other/core.js'}), {core:'/other/core.js', bassDir})
  assert.deepEqual(forgePaths({BASSFORGE_DIR:'/other/bass'}), {core, bassDir:'/other/bass'})
})

test('Drumforge Studio rebuilds the shipped app and passes its extended suite', t => {
  // verify.sh regenerates example MIDI and projects. Keep writes outside the checkout.
  const dir = mkdtempSync(join(tmpdir(), 'drumforge-'))
  t.after(() => rmSync(dir, {recursive:true, force:true}))
  const cwd = join(dir, 'studio')
  cpSync(new URL('./drums/drumforge-core.js', import.meta.url), join(dir, 'drumforge-core.js'))
  cpSync(new URL('./drums/studio', import.meta.url), cwd, {recursive:true})
  const app = join(cwd, 'Drumforge-2.0.0.html')
  const shipped = readFileSync(app, 'utf8')
  execFileSync('sh', ['verify.sh'], {cwd})
  assert.ok(readFileSync(app, 'utf8') === shipped, 'Rebuild with npm --prefix studio/drums run build')
})

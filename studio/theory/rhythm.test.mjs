import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, realpathSync, rmSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { run } from '../cli.mjs'
import { installed, exportProject } from './forge.mjs'
import { saveEndings } from './archive.mjs'
import { store } from '../store.mjs'

test('seven pairings share locked files and preserve every unedited event', {skip:!installed}, t => {
  const root = mkdtempSync(join(realpathSync(tmpdir()),'astro-partners-'))
  t.after(() => rmSync(root,{recursive:true,force:true}))
  saveEndings(root)
  const parent = store('theory-riff',root).head()
  const build = () => run('rhythm','theory-riff','',[],root)
  const pack = build()
  assert.deepEqual(build(),pack)
  assert.equal(pack.pairings.length,7)
  assert.equal(readdirSync(pack.folder).length,17)
  const read = file => readFileSync(join(pack.folder,file))
  const notes = {}
  for (const pair of pack.pairings) {
    for (const role of ['bass','drums']) {
      const file = role+'-'+pair[role]
      const exported = exportProject(role,JSON.parse(read(file+'.json')))
      assert.deepEqual(exported.bytes,read(file+'.mid'))
      notes[file] = exported.notes
      const intro = ns => ns.filter(n => n.tick < 23040)
      assert.deepEqual(intro(exported.notes),intro(notes[role+'-original']))
    }
  }
  assert.deepEqual(pack.pairings.slice(1,4).map(p => p.bass),Array(3).fill('original'))
  assert.deepEqual(pack.pairings.slice(4).map(p => p.drums),Array(3).fill('original'))
  for (const [key,tick,added] of [['pickup',26400,true],['delay',26880,false],['release',28800,false]]) {
    const original = notes['drums-original']
    const variant = notes['drums-'+key]
    const other = n => n.tick !== tick || n.pitch !== 36
    assert.deepEqual(variant.filter(other),original.filter(other))
    assert.equal(variant.length-original.length,added ? 1 : -1)
  }
  assert.equal(store('theory-riff',root).head().hash,parent.hash)
})

// Optional integration check with two fresh browsers, two paths and no real drafts.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { cpSync, mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { storage } from './storage.mjs'

const { chromium, webkit } = createRequire(import.meta.url)('playwright')
const temp = mkdtempSync(join(tmpdir(),'forge-move-'))
const root = join(realpathSync(temp),'drafts')
const db = storage(root)
try {
  for (const engine of [chromium,webkit]) {
    const first = engine===chromium
    const dir = join(temp,engine.name())
    for (const name of ['drums','bass','forge','guitar','keys','keys-song-example.json','guitar-example.json','pitched-track.mjs','contracts','store.mjs','inventory.mjs','timeline.mjs'])
      cpSync(new URL('../'+name,import.meta.url),join(dir,name),{recursive:true,filter:path=>!path.endsWith('/node_modules')})
    const {serve} = await import(pathToFileURL(join(dir,'forge/server.mjs')))
    const browser = await engine.launch()
    const {server,url} = await serve(root)
    try {
      const page = await browser.newPage()
      page.setDefaultTimeout(5000)
      const errors = []
      page.on('pageerror',error=>errors.push(error.message))
      async function exchange(editor) {
        await page.locator('#forgeBand').click()
        const dialog=page.getByRole('dialog',{name:'Band library'})
        const song=dialog.locator('[name=song]')
        await song.fill('demo-song')
        if(first){
          await dialog.locator('[name=label]').fill('Try '+editor)
          await dialog.getByText('Share take').click()
          await dialog.locator('output').filter({hasText:'Shared demo-song'}).waitFor()
        } else {
          await dialog.locator('article').nth(5).waitFor()
          assert.equal(await dialog.locator('article').count(),6)
          await dialog.getByText('Review',{exact:true}).first().click()
          await dialog.locator('pre').filter({hasText:'PPQ'}).waitFor()
          const href=await dialog.getByText('MIDI',{exact:true}).first().getAttribute('href')
          const bytes=await (await fetch(new URL(href,url))).arrayBuffer()
          assert.equal(Buffer.from(bytes).toString('ascii',0,4),'MThd')
        }
        await dialog.getByText('Close',{exact:true}).click()
      }
      await page.goto(url+'guitar/index.html')
      if (first) {
        await page.locator('#tempo').fill('127')
        await page.locator('#tempo').press('Tab')
        await page.locator('#takes button').last().click()
      }
      assert.equal(await page.locator('#tempo').inputValue(),'127')
      assert.equal(await page.locator('#takes button').last().getAttribute('class'),'active')
      await exchange('guitar')
      await page.goto(url+'keys/index.html')
      if (first) {
        await page.locator('#title').fill('Synthetic sketch')
        await page.locator('#title').press('Tab')
      }
      assert.equal(await page.locator('#title').inputValue(),'Synthetic sketch')
      await exchange('keys')
      await page.locator('#ensembleTab').click()
      if (first) {
        await page.locator('#mixTitle').fill('Synthetic ensemble')
        await page.locator('#mixTitle').press('Tab')
      }
      assert.equal(await page.locator('#mixTitle').inputValue(),'Synthetic ensemble')
      await exchange('ensemble')
      await page.goto(url+'bass/index.html')
      if (first) await page.evaluate(()=>{ project.title='Synthetic bass'; persist() })
      else assert.equal(await page.locator('h1').first().textContent(),'Synthetic bass')
      assert.equal(db.read('bassforge.v1').revision,1)
      await exchange('bass')
      await page.goto(url+'drums/index.html')
      if (first) await page.locator('#projectTitle').fill('Synthetic drums')
      else assert.equal(await page.locator('#projectTitle').inputValue(),'Synthetic drums')
      assert.equal(db.read('drumforgeProjectV1').revision,1)
      await exchange('drums')
      await page.goto(url+'drums/studio/Drumforge-2.0.0.html')
      if (first) await page.locator('#freeze').click()
      assert.equal(await page.evaluate(()=>sections[0].frozen),true)
      assert.match(await page.locator('#vStorage').textContent(),/Mac/)
      await exchange('studio')
      const rows=await (await fetch(url+'band')).json()
      assert.deepEqual(rows.map(r=>r.editor).sort(),['bass','drums','ensemble','guitar','keys','studio'])
      assert.deepEqual(errors,[])
    } finally {
      await browser.close()
      server.close()
      server.closeAllConnections()
    }
  }
  console.log('All four instruments restored across browser and checkout changes.')
} finally {
  rmSync(temp,{recursive:true,force:true})
}

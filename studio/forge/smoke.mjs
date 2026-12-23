// Optional integration check with two fresh browsers, two paths and no real drafts.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { cpSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { storage } from './storage.mjs'

const { chromium, webkit } = createRequire(import.meta.url)('playwright')
const temp = mkdtempSync(join(tmpdir(),'forge-move-'))
const root = join(temp,'drafts')
const db = storage(root)
try {
  for (const engine of [chromium,webkit]) {
    const first = engine===chromium
    const dir = join(temp,engine.name())
    for (const name of ['drums','bass','forge','guitar','keys','keys-song-example.json','guitar-example.json','pitched-track.mjs'])
      cpSync(new URL('../'+name,import.meta.url),join(dir,name),{recursive:true,filter:path=>!path.endsWith('/node_modules')})
    const {serve} = await import(pathToFileURL(join(dir,'forge/server.mjs')))
    const browser = await engine.launch()
    const {server,url} = await serve(root)
    try {
      const page = await browser.newPage()
      page.setDefaultTimeout(5000)
      const errors = []
      page.on('pageerror',error=>errors.push(error.message))
      await page.goto(url+'guitar/index.html')
      if (first) {
        await page.locator('#tempo').fill('127')
        await page.locator('#tempo').press('Tab')
        await page.locator('#takes button').last().click()
      }
      assert.equal(await page.locator('#tempo').inputValue(),'127')
      assert.equal(await page.locator('#takes button').last().getAttribute('class'),'active')
      await page.goto(url+'keys/index.html')
      if (first) {
        await page.locator('#title').fill('Synthetic sketch')
        await page.locator('#title').press('Tab')
      }
      assert.equal(await page.locator('#title').inputValue(),'Synthetic sketch')
      await page.locator('#ensembleTab').click()
      if (first) {
        await page.locator('#mixTitle').fill('Synthetic ensemble')
        await page.locator('#mixTitle').press('Tab')
      }
      assert.equal(await page.locator('#mixTitle').inputValue(),'Synthetic ensemble')
      await page.goto(url+'bass/index.html')
      if (first) await page.evaluate(()=>{ project.title='Synthetic bass'; persist() })
      else assert.equal(await page.locator('h1').first().textContent(),'Synthetic bass')
      assert.equal(db.read('bassforge.v1').revision,1)
      await page.goto(url+'drums/index.html')
      if (first) await page.locator('#projectTitle').fill('Synthetic drums')
      else assert.equal(await page.locator('#projectTitle').inputValue(),'Synthetic drums')
      assert.equal(db.read('drumforgeProjectV1').revision,1)
      await page.goto(url+'drums/studio/Drumforge-2.0.0.html')
      if (first) await page.locator('#freeze').click()
      assert.equal(await page.evaluate(()=>sections[0].frozen),true)
      assert.match(await page.locator('#vStorage').textContent(),/Mac/)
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

// Optional local Chrome check. Resolve Playwright from the developer environment.
import { createRequire } from 'node:module'
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { composeGuitars, guitarMidi } from './core.mjs'
import { build } from './build.mjs'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({channel:'chrome',headless:true})
const dir=mkdtempSync(join(tmpdir(),'guitar-ui-'))
try {
  const file=join(dir,'studio.html')
  writeFileSync(file,build())
  const p=await browser.newPage({viewport:{width:1360,height:900}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{ if (m.type()==='error') errors.push(m.text()) })
  // Tap the synthetic output without changing the user's audio settings.
  await p.addInitScript(()=>{
    const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(target,...args) {
      if (target===this.context.destination) {
        window.meter=this.context.createAnalyser()
        connect.call(this,window.meter)
      }
      return connect.call(this,target,...args)
    }
  })
  await p.goto(pathToFileURL(file).href)
  const click=q=>p.locator(q).first().click()
  const val=q=>p.locator(q).inputValue()
  const slide=(q,v)=>p.locator(q).evaluate((el,v)=>{
    el.value=v
    el.dispatchEvent(new Event('input'))
    el.dispatchEvent(new Event('change'))
  },v)
  const download=async(q,name)=>{
    const pending=p.waitForEvent('download')
    await click(q)
    await (await pending).saveAs(join(dir,name))
  }
  await click('#play')
  await p.waitForFunction(()=>{
    const samples=new Float32Array(2048)
    window.meter.getFloatTimeDomainData(samples)
    return samples.some(x=>Math.abs(x)>.001)
  })
  await p.waitForFunction(()=>document.querySelector('#count').textContent==='01.02')
  await click('#play')
  await click('#loop')
  await click('#steps button')
  await slide('#spread',20)
  await click('#apply')
  await p.waitForFunction(()=>document.querySelector('#count').textContent==='01.04')
  await p.waitForFunction(()=>document.querySelector('#count').textContent==='01.01')
  await click('#play')
  await click('#loop')
  await click('#takes button:last-child')
  await click('#n3t1440')
  await click('#s3f3')
  assert.equal(await val('#fret'),'3')
  await click('#undo')
  assert.equal(await val('#fret'),'2')
  await click('#redo')
  await slide('#bend',2)
  await slide('#slide',3)
  await slide('#vibrato',42)
  await click('#hear')
  await download('#save','project.json')
  await download('#export','take.mid')
  const q=JSON.parse(readFileSync(join(dir,'project.json')))
  assert.equal(q.takes.sweep.spread,20)
  assert.equal(q.takes.sweep.steps[0],'u')
  const {answer}=composeGuitars(q)
  assert.deepEqual(answer[0].fx,{bend:2,slide:3,vibrato:42})
  assert.deepEqual(readFileSync(join(dir,'take.mid')),Buffer.from(guitarMidi(answer,q.bpm,30720)))
  await click('#delete')
  await p.setInputFiles('#file',join(dir,'project.json'))
  await p.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Opened'))
  await click('#takes button:last-child')
  await click('#n3t1440')
  assert.equal(await val('#slide'),'3')
  await click('#reset')
  assert.equal(await val('#slide'),'0')
  await click('#new')
  await click('#form button.primary')
  assert.equal(await p.locator('#takes button').count(),5)
  await click('#project')
  await click('#start button.primary')
  assert.equal(await p.locator('#bars button').count(),4)
  await click('#takes button:last-child')
  await p.locator('.lane').first().click({position:{x:12,y:10}})
  await click('#s1f8')
  assert.equal(await val('#fret'),'8')
  await click('#acOpen')
  await p.selectOption('#acBank','six')
  await p.selectOption('#acPatch','Handmade')
  await p.locator('#acChart select').nth(1).selectOption('')
  await download('#acExport','Kontakt.mid')
  assert.equal(readFileSync(join(dir,'Kontakt.mid')).toString('ascii',0,4),'MThd')
  await click('#acApply')
  await download('#save','acoustic.json')
  assert.deepEqual(JSON.parse(readFileSync(join(dir,'acoustic.json'))).acoustic.switches,[36,null,36,36])
  await click('#acOpen')
  assert.equal(await p.locator('#acChart select').nth(1).inputValue(),'')
  await p.fill('#acSearch','waltz')
  assert.equal(await p.locator('#acExport').isDisabled(),true)
  await click('#acClose')
  assert.deepEqual(errors,[])
  console.log('Guitar Forge Chrome check passed')
} finally {
  await browser.close()
  rmSync(dir,{recursive:true,force:true})
}

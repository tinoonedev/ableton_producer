import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { serve } from './server.mjs'

test('only the launcher can save, and reopening finds the same disk revision', async t=>{
  const root = mkdtempSync(join(tmpdir(),'forge-server-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const start = async ()=>{
    const {server,url} = await serve(root)
    t.after(()=>server.close())
    const {origin} = new URL(url)
    const request = (body,source=origin)=>fetch(url+'data',{method:'POST',
      headers:{origin:source,'content-type':'application/json'},body:JSON.stringify(body)})
    return {url,origin,request}
  }
  const {url,origin,request} = await start()
  for (const path of ['guitar/index.html','keys/index.html','bass/index.html','drums/index.html','drums/studio/Drumforge-2.0.0.html']) {
    const html = await (await fetch(url+path)).text()
    assert.match(html,/window.forgeStorage = /)
  }
  assert.equal((await fetch(origin+'/bass/index.html')).status,403)
  assert.equal((await fetch(url+'bass/actions.js')).status,200)
  assert.equal((await fetch(url+'server.mjs')).status,404)
  const key = 'drumforgeProjectV1'
  const data = {key,revision:0,value:'{"sections":[{}]}'}
  assert.equal((await request(data,'https://example.org')).status,403)
  assert.equal((await request({...data,key:'../other'})).status,400)
  assert.equal((await request(data)).status,200)
  const other = await start()
  assert.notEqual(other.url,url)
  assert.equal((await other.request({...data,value:'{}'})).status,409)
  assert.deepEqual(await (await other.request({key})).json(),{revision:1,value:data.value})
})

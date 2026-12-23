import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { once } from 'node:events'
import { storage } from './storage.mjs'

const files = new Set([
  ...['index.html','style.css','midi.js','music.js','performance.js','composer.js',
    'intelligence.js','audio.js','studio.js','panels.js','actions.js'].map(name=>'bass/'+name),
  'drums/index.html','drums/drumforge-core.js','drums/drumforge-presets.js',
  'drums/studio/Drumforge-2.0.0.html'
])
const client = readFileSync(new URL('client.js',import.meta.url),'utf8')

// Each launcher gets a private loopback address. Only editor assets and known
// storage keys are served. No project directory or arbitrary filesystem routes.
export async function serve(root) {
  const db = storage(root)
  const prefix = '/'+randomUUID()+'/'
  const server = createServer(async (req,res)=>{
    function send(status,body='',type='text/plain') {
      res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
        'Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff'})
      res.end(body)
    }
    if (req.headers.host!==host || !req.url.startsWith(prefix)) return send(403)
    const file = req.url.slice(prefix.length)
    try {
      if (req.method==='GET' && files.has(file)) {
        let body = readFileSync(new URL('../'+file,import.meta.url),'utf8')
        if (file.endsWith('.html')) {
          body = body.replace('<head>',()=>'<head><script>'+client+'</script>')
          return send(200,body,'text/html')
        }
        return send(200,body,file.endsWith('.js')?'text/javascript':'text/css')
      }
      if (req.method==='GET' && file==='alive') {
        // A tab holds the server open even while timers are suspended.
        res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'})
        res.write(': connected\n\n')
        return
      }
      if (req.method!=='POST' || file!=='data') return send(404)
      if (req.headers.origin!=='http://'+host || req.headers['content-type']!=='application/json') return send(403)
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size>64*1024*1024) return send(413)
        chunks.push(chunk)
      }
      const {key,revision,value} = JSON.parse(Buffer.concat(chunks).toString())
      const result = revision===undefined ? db.read(key) : {revision:db.write(key,revision,value)}
      send(200,JSON.stringify(result),'application/json')
    } catch (error) {
      send(error.code==='EEXIST'||error.message==='Draft changed'?409:400)
    }
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const host = '127.0.0.1:'+server.address().port
  return {server,url:'http://'+host+prefix}
}

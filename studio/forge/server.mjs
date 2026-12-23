import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { createReadStream, readFileSync, statSync } from 'node:fs'
import { once } from 'node:events'
import { build as guitar } from '../guitar/build.mjs'
import { build as keys } from '../keys/build.mjs'
import { acousticBank } from '../guitar/acoustic-bank.mjs'
import { library } from './library.mjs'
import { storage } from './storage.mjs'
import { roomIndex, roomState, startRoom } from './room.mjs'
import { practiceOptions } from '../practice-setup.mjs'

const editors = new Map([['guitar/index.html',guitar],['keys/index.html',keys]])
const previews = new Set(['artist/calibration/Hybrid Test 03.wav'])
for (const [bank,{snapshots}] of Object.entries(acousticBank)) {
  for (const [name] of snapshots) previews.add('artist/guitar-previews/'+bank+'/'+name+'.nksn.ogg')
}

const files = new Set([
  ...editors.keys(),
  ...['index.html','style.css','midi.js','music.js','performance.js','composer.js',
    'intelligence.js','audio.js','studio.js','panels.js','actions.js'].map(name=>'bass/'+name),
  'drums/index.html','drums/drumforge-core.js','drums/drumforge-presets.js',
  'drums/studio/Drumforge-2.0.0.html'
])
const client = ['client.js','band-ui.js'].map(name=>readFileSync(new URL(name,import.meta.url),'utf8')).join('\n')

// Each launcher gets a private loopback address. Only editor assets and known
// storage keys are served. No project directory or arbitrary filesystem routes.
export async function serve(root) {
  const db = storage(root)
  const band = library(root)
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
      if (req.method==='GET' && file.startsWith('guitar/artist/')) {
        const path = decodeURIComponent(file.slice(7))
        if (!previews.has(path)) return send(404)
        const audio = new URL('../../'+path,import.meta.url)
        const {size} = statSync(audio)
        // Safari requests byte ranges when seeking to a calibration cue.
        const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range??'')
        const start = Number(range?.[1]||0)
        const end = Math.min(Number(range?.[2]||size-1),size-1)
        if (start>end) return send(416)
        res.writeHead(range?206:200,{'Content-Type':path.endsWith('.ogg')?'audio/ogg':'audio/wav',
          'Cache-Control':'no-store','Accept-Ranges':'bytes','Content-Length':end-start+1,
          ...(range?{'Content-Range':'bytes '+start+'-'+end+'/'+size}:{})})
        const stream = createReadStream(audio,{start,end})
        res.on('close',()=>stream.destroy())
        return stream.on('error',()=>res.destroy()).pipe(res)
      }
      if (req.method==='GET' && files.has(file)) {
        let body = editors.has(file) ? editors.get(file)() : readFileSync(new URL('../'+file,import.meta.url),'utf8')
        if (file.endsWith('.html')) {
          body = body.replace(/<meta charset=[^>]+>/i,meta=>meta+'<script>'+client+'</script>')
          return send(200,body,'text/html')
        }
        return send(200,body,file.endsWith('.js')?'text/javascript':'text/css')
      }
      if (req.method==='GET' && file==='room.html') return send(200,readFileSync(new URL('room.html',import.meta.url)),'text/html')
      if (req.method==='GET' && file==='room-ui.js') return send(200,readFileSync(new URL('room-ui.js',import.meta.url)),'text/javascript')
      if (req.method==='GET' && file==='room-config') return send(200,JSON.stringify({version:2,...practiceOptions}),'application/json')
      if (req.method==='GET' && file==='room-index') return send(200,JSON.stringify(roomIndex(root)),'application/json')
      if (req.method==='GET' && file.startsWith('room-state?')) {
        const query=new URL(req.url,'http://'+host).searchParams
        return send(200,JSON.stringify(roomState(query.get('song'),query.get('section')||undefined,root)),'application/json')
      }
      if (req.method==='GET' && file==='alive') {
        // A tab holds the server open even while timers are suspended.
        res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'})
        res.write(': connected\n\n')
        return
      }
      if (req.method==='GET' && file==='band') return send(200,JSON.stringify(band.list()),'application/json')
      if (req.method==='GET' && file.startsWith('band/')) {
        const [,song,revision,name] = file.split('/')
        const content = band.file(song,revision,name)
        res.setHeader('Content-Disposition','attachment')
        return send(200,content,name==='part.mid'?'audio/midi':'application/json')
      }
      if (req.method!=='POST' || !['data','band','room-start'].includes(file)) return send(404)
      if (req.headers.origin!=='http://'+host || req.headers['content-type']!=='application/json') return send(403)
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size>(file==='room-start'?16*1024:64*1024*1024)) return send(413)
        chunks.push(chunk)
      }
      const data = JSON.parse(Buffer.concat(chunks).toString())
      if (file==='room-start') return send(201,JSON.stringify(startRoom(data,root)),'application/json')
      if (file==='band') {
        const row = band.share({...data,midi:Buffer.from(data.midi,'base64')})
        return send(201,JSON.stringify(row),'application/json')
      }
      const {key,revision,value} = data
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

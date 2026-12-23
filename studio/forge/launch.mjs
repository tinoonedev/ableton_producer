import { fork, execFileSync } from 'node:child_process'
import { serve } from './server.mjs'

const instrument = process.argv[2]
if (!['drums','bass','guitar','keys','room'].includes(instrument)) throw Error('Choose drums, bass, guitar, keys or room')
if (process.send) {
  const {server,url} = await serve()
  process.send(url+(instrument==='room'?'room.html':instrument+'/index.html'))
  // Exit after the last editor closes, allowing time for reloads and navigation.
  let idle = Date.now()
  setInterval(()=>server.getConnections((error,count)=>{
    if (error || count) idle = Date.now()
    else if (Date.now()-idle>60000) server.close(()=>process.exit(0))
  }),10000)
} else {
  const child = fork(new URL(import.meta.url),[instrument],{detached:true,stdio:'ignore'})
  child.once('message',url=>{
    try { execFileSync('open',[url]) }
    finally { child.disconnect(); child.unref() }
  })
  child.once('exit',()=>{ throw Error('Forge could not start') })
}

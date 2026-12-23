import { fileURLToPath } from 'node:url'
import { acousticBank } from './acoustic-bank.mjs'
import { existsSync, mkdirSync, copyFileSync, constants, readFileSync, writeFileSync } from 'node:fs'
const read = file=>readFileSync(new URL(file,import.meta.url),'utf8')
export function build() {
  const example = JSON.parse(read('../guitar-example.json'))
  example.takes = {sweep:{pattern:'strum',steps:'d---d-u---u-d-u-',spread:14,tone:'steel string'},...example.takes}
  example.takes.answer.edits[8][0].push({slide:2,bend:0,vibrato:0})
  example.takes.answer.edits[8][2].push({slide:0,bend:2,vibrato:30})
  const acoustic=read('acoustic-bank.mjs')+'\n'+read('acoustic.mjs').replace(/^import .*\n/,'')
  return read('index.html').replace('/* STYLE */',()=>read('style.css'))
    .replace('/* SCRIPT */',()=>read('core.mjs')+'\n'+acoustic+'\nconst demo = '+JSON.stringify(example)+'\n'+read('app.js')+'\n'+read('acoustic-ui.js'))
}
if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const out = new URL('../../Guitar Forge.html',import.meta.url)
  writeFileSync(out,build())
  // Safari restricts playback outside the page directory. Keep the preview cache private.
  const cache=new URL('artist/guitar-previews/',out)
  for (const [key,bank] of Object.entries(acousticBank)) {
    const version=key==='sa1'?'':' 2'
    const source='/Users/Shared/Session Guitarist - Strummed Acoustic'+version+' Library/Snapshots/'+bank.instrument+'/.previews'
    if (!existsSync(source)) continue
    try {
      const folder=new URL(key+'/',cache)
      mkdirSync(folder,{recursive:true})
      for (const [name] of bank.snapshots) {
        const file=name+'.nksn.ogg', target=new URL(encodeURIComponent(file),folder)
        if (!existsSync(target) && existsSync(source+'/'+file))
          copyFileSync(source+'/'+file,target,constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE)
      }
    } catch(e) {
      if (e.code!=='EEXIST') console.warn('Preview unavailable',key,e.message)
    }
  }
  console.log(decodeURI(out.pathname))
}

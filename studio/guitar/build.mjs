import { fileURLToPath } from 'node:url'
import { readFileSync, writeFileSync } from 'node:fs'
const read = file=>readFileSync(new URL(file,import.meta.url),'utf8')
export function build() {
  const example = JSON.parse(read('../guitar-example.json'))
  example.takes = {sweep:{pattern:'strum',steps:'d---d-u---u-d-u-',spread:14,tone:'steel string'},...example.takes}
  example.takes.answer.edits[8][0].push({slide:2,bend:0,vibrato:0})
  example.takes.answer.edits[8][2].push({slide:0,bend:2,vibrato:30})
  return read('index.html').replace('/* STYLE */',()=>read('style.css'))
    .replace('/* SCRIPT */',()=>read('core.mjs')+'\nconst demo = '+JSON.stringify(example)+'\n'+read('app.js'))
}
if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const out = new URL('../../Guitar Forge.html',import.meta.url)
  writeFileSync(out,build())
  console.log(decodeURI(out.pathname))
}

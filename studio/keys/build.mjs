import { fileURLToPath } from 'node:url'
import { readFileSync, writeFileSync } from 'node:fs'
const read = file=>readFileSync(new URL(file,import.meta.url),'utf8')
export function build() {
  return read('index.html').replace('<!-- ENSEMBLE -->',()=>read('ensemble.html')).replace('/* SCRIPT */',()=>[
    read('../pitched-track.mjs'),read('core.mjs'),read('scaler.mjs').replace(/^import .*$/m,''),read('catalogue.mjs').replace(/^import .*$/m,''),
    'const demo = '+read('../keys-song-example.json'),read('catalogue-ui.js'),read('app.js'),read('ensemble.mjs').replace(/^import .*$/m,''),read('ensemble-ui.js')
  ].join('\n'))
}
if (process.argv[1]===fileURLToPath(import.meta.url))
  writeFileSync(new URL('../../Keys Forge.html',import.meta.url),build())

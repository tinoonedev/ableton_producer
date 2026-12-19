import { readFileSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { isDeepStrictEqual as same } from 'node:util'
import { requireThat as check } from '../contracts/index.mjs'
import { forgeCore } from '../synthetic-song.mjs'

const adjacent = fileURLToPath(new URL('../../../',import.meta.url))
const bassDir = resolve(process.env.BASSFORGE_DIR || join(adjacent,'midi_bass'))
const drumDir = process.env.DRUMFORGE_CORE ? dirname(resolve(process.env.DRUMFORGE_CORE)) : join(adjacent,'midi_drummer')
export const installed = existsSync(join(bassDir,'actions.js')) && existsSync(join(drumDir,'index.html'))
const read = path => readFileSync(path,'utf8')

// Only trusted local Forge code is evaluated. Project data is passed separately.
// Fail on changed source boundaries instead of silently imitating a different loader.
function between(code,start,end) {
  const a = code.indexOf(start)
  const b = code.indexOf(end,a+start.length)
  check(a >= 0 && b > a, 'Forge adapter needs an update at '+start)
  return code.slice(a,b)
}

export function bassRuntime() {
  const sources = ['midi','music','performance','composer','audio'].map(name => read(join(bassDir,name+'.js')))
  const actions = read(join(bassDir,'actions.js'))
  return runInNewContext([
    ...sources,
    between(actions,'function validate(p)', 'function saveLibrary('),
    between(actions,'function validGroup(', 'function addTakes('),
    between(actions,'function midiFor(', 'function exportFiles('),
    `let project
    ;({section, roster, defaultRig, generate, exportSong(json) {
      project = validate(JSON.parse(json))
      return midiFor(project.sections.map(s=>({s,t:active(s)})),project.rig)
    }})`
  ].join('\n'),{TextEncoder,TextDecoder,Uint8Array})
}

function drumExport(json) {
  const html = read(join(drumDir,'index.html'))
  return runInNewContext([
    'const window = globalThis;',
    read(join(drumDir,'drumforge-presets.js')),
    between(html,'const core = window.DrumforgeCore;', 'function renderPersonaPresetControls()'),
    between(html,'const makeId = function', '\n'),
    between(html,'function normalizePersonas(', 'function importedSectionType('),
    between(html,'function eventsForSong(', 'function safeName('),
    'function renderAllControls() {}',
    'loadProjectObject(JSON.parse(json),true); midiBytes()'
  ].join('\n'),{DrumforgeCore:forgeCore(),json,TextEncoder,TextDecoder,Uint8Array})
}

export function bassProject(key, events) {
  const api = bassRuntime()
  const s = api.section('Riff',8,'Dm | Bb | F | C | Dm | Bb | F | C')
  const notes = events.filter(n => n.role === 'bass').map(n => ({
    id:n.id, t:n.startTick, d:n.endTickExclusive-n.startTick, p:n.pitch, v:n.velocity, fx:'Open', shift:0
  }))
  Object.assign(s,{id:'riff', low:28, high:60, active:key, takes:[{id:key,name:key,notes}]})
  return structuredClone({version:1,title:'T06 Bass '+key,sections:[s],players:api.roster,
    tempos:[{tick:0,bpm:110}],guides:{},rig:{...api.defaultRig,profile:2,offset:0}})
}

export function exportProject(role, project, clock = {
  bpm:110, end:30720, sections:[{start:0,meter:'4/4'}]
}) {
  const core = forgeCore()
  const json = JSON.stringify(project)
  let midi
  if (role === 'drums') {
    const direct = core.encodeMidi(core.buildEvents(project),project.tempo)
    midi = drumExport(json)
    check(same(Buffer.from(direct),Buffer.from(midi)), 'Drumforge changed the MIDI on reopen. Check late grid edits.')
  } else {
    check(role === 'bass' && project.rig.profile === 2,'Use universal Bassforge output only')
    midi = bassRuntime().exportSong(json)
  }
  const clip = core.parseMidiFile(midi)
  check(clip.sourcePpq === 960 && clip.endTick === clock.end && clip.tempos.length === 1 &&
    clip.tempos[0].tick === 0 && Math.abs(clip.tempos[0].bpm-clock.bpm) < .001,'Unexpected Forge clock')
  const expected = new Map(clock.sections.map(s=>[s.start,s.meter]))
  const changes = new Map()
  for (const m of clip.meters) {
    const meter = m.numerator+'/'+m.denominator
    check(expected.get(m.tick) === meter,'Unexpected Forge meter at '+m.tick)
    changes.set(m.tick,meter)
  }
  let active
  for (const [tick,meter] of expected) {
    active = changes.get(tick) ?? active
    check(active === meter,'Missing Forge meter at '+tick)
  }
  return { bytes:Buffer.from(midi), notes:clip.tracks.flatMap(t => t.notes) }
}

// One section per bar allows the legacy sixteenth switches to address the
// last beat safely even on loaders that truncate numbered 64th-step edits.
export function drumProject() {
  const meter = {numerator:4, denominator:4, grouping:[2,2]}
  const sections = Array.from({length:8},(_,i) => {
    const steps = {}
    for (const [note, pattern] of [[36,[0,8]], [38,[4,12]], [42,[0,2,4,6,8,10,12,14]]]) {
      for (let step=0; step<16; step++) {
        steps[note+':'+step] = pattern.includes(step) && (i !== 7 || step < 12)
      }
    }
    return {id:'bar-'+(i+1), type:'Verse', bars:1,energy:20,fill:false,seed:i+17,steps,meter}
  })
  return {version:4,title:'T06 Drums',genre:'grunge',drummer:'studio',personaId:'main',
    personas:[{id:'main',name:'Band',style:'grunge',feel:'studio',virtuoso:true}],
    drumMap:'gm',tempo:110,swing:0,humanize:0,fillIntensity:0,seed:17,meter,sections}
}

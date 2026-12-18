import { spawnSync } from 'node:child_process'
import { randomInt } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { inventory } from '../inventory.mjs'
import { clock } from '../timeline.mjs'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isDeepStrictEqual as same } from 'node:util'
import { requireThat as check } from '../contracts/index.mjs'
import { store } from '../store.mjs'
import { forgeCore } from '../synthetic-song.mjs'
import { pitchedMidi } from './archive.mjs'
import { rhythm } from './rhythm.mjs'
import { voice, hearVoice } from './voice.mjs'

const bar = 3840
const form = [
  ['intro',1,'Dm Bb F C',''],
  ['verse',5,'Dm Bb F C Dm Bb F C',''],
  ['chorus',13,'Bb F C Dm Bb F Gm A','Fui yo. No fue el golpe. Fue el silencio que vino después. Fui yo. Puse la mesa para dos y comí de pie.'],
  ['verse2',21,'Dm Bb F C Dm Bb F C','Pegaste el asa con cinta azul. Me preguntaste si quedaba azúcar. Dije sí.'],
  ['bridge',29,'Gm Dm Bb A','Y vos, sin decir nada, corriste tu silla junto a mí.'],
  ['return',33,'Bb F C Dm Bb F Gm A',''],
  ['coda',41,'Dm Bb A Dm','Hoy me senté.']
]
const chords = {
  Dm:[38,65,69,74], Bb:[34,65,70,74], F:[41,65,69,72], C:[36,64,67,72],
  Gm:[31,62,67,70], A:[33,64,69,73]
}

// Quarter-beat offsets within each section. Capitals mark the stressed syllables.
const chorus = [
  [0,.7,58,'FUI'],[1,2.4,62,'YO'],[4,.6,60,'NO'],[5,.6,57,'fue_el'],[6,.8,60,'GOL'],[7,.5,57,'pe'],
  [8,.7,55,'fue_el'],[9,.45,57,'si'],[9.5,1,60,'LEN'],[10.5,.4,58,'cio'],[11,.45,57,'que'],
  [12,.65,57,'VI'],[12.75,.4,55,'no'],[13.25,.5,53,'des'],[14,1.3,53,'PUÉS'],
  [16,.7,58,'FUI'],[17,2,62,'YO'],[20,.6,60,'PU'],[20.75,.4,57,'se'],[21.25,.45,55,'la'],
  [22,.7,57,'ME'],[23,.4,53,'sa'],[24,.55,55,'PA'],[24.75,.4,57,'ra'],[25.25,1,58,'DOS'],
  [26.5,.4,57,'y'],[27,.5,55,'co'],[28,.8,57,'MÍ'],[29,.55,55,'de'],[30,1.4,52,'PIE']
]
const second = [
  [3.5,.4,53,'pe'],[4,.8,58,'GAS'],[5,.7,57,'te_el'],[6,1,58,'A'],[7.25,.45,53,'sa'],
  [8,.5,53,'con'],[9,.65,57,'CIN'],[10,.6,55,'ta_a'],[11,2,55,'ZUL'],
  [16,.4,53,'me'],[16.5,.4,55,'pre'],[17,.7,57,'gun'],[18,.9,62,'TAS'],[19,.5,60,'te'],
  [20,.4,58,'si'],[20.5,.4,57,'que'],[21,.8,58,'DA'],[22,.7,55,'ba_a'],[24,1.7,60,'ZÚ'],
  [26,.55,57,'car'],[28,.6,55,'DI'],[29,.4,53,'je'],[30,1.5,52,'SÍ']
]
const bridge = [
  [0,.45,55,'y'],[.5,1.9,58,'VOS'],[3,.45,55,'sin'],[3.5,.4,57,'de'],[4,1,62,'CIR'],
  [5.5,.85,60,'NA'],[6.5,.45,57,'da'],[7.5,.45,53,'co'],[8,.75,58,'RRIS'],[9,.4,57,'te'],
  [9.5,.35,55,'tu'],[10,.65,58,'SI'],[11,.4,57,'lla'],[12,.65,57,'JUN'],[13,.6,55,'to_a'],[14,1.65,57,'MÍ']
]
const coda = [[0,2,57,'HOY'],[10.5,.4,52,'me'],[11,.8,52,'sen'],[12,2.6,53,'TÉ']]
const note = (startTick,length,pitch,velocity) => ({startTick,endTickExclusive:startTick+length,pitch,velocity})
const move = (n,offset) => ({...n,startTick:n.startTick+offset,endTickExclusive:n.endTickExclusive+offset})

export function checkBridge(keys, space) {
  const protectedNote = n => n.startTick < 28*bar || n.endTickExclusive > 32*bar
  check(same(keys.filter(protectedNote),space.filter(protectedNote)),'Changed protected material')
  const answer = keys.filter(n => n.answer)
  check(answer.length === 3 && answer.every(n => n.startTick >= 31*bar+1920 && n.endTickExclusive <= 32*bar) &&
    same(keys.filter(n => !n.answer),space),'Expected only the bar 32 answer to change')
}

function compose(source, band) {
  const sections = form.map(([id,first,chart,lyric]) => ({
    id,first,chords:chart.split(' '),lyric:id === 'verse' ? source.lyric : id === 'return' ? form[2][3] : lyric
  }))
  const guide = [], keys = [], bass = [], drums = []
  for (const {id,first,chords:chart} of sections) {
    const offset = (first-1)*bar
    if (id === 'verse') {
      for (const [dest,part] of [[guide,source.parts.guide],[keys,source.parts.major],[bass,band.bass],[drums,band.drums]])
        dest.push(...part.map(n => move(n,offset)))
      continue
    }
    const melody = {chorus,return:chorus,verse2:second,bridge,coda}[id] ?? []
    for (const [beat,length,pitch,syllable] of melody)
      guide.push({...note(offset+beat*960,Math.round(length*960),pitch,syllable.toUpperCase() === syllable ? 86 : 65),syllable})
    chart.forEach((name,i) => {
      const start = offset+i*bar
      const [root,...hand] = chords[name]
      const open = id === 'intro' || id === 'coda'
      const spread = open ? 480 : id === 'verse2' ? 240 : 24
      hand.forEach((pitch,j) => keys.push(note(start+j*spread,3000-j*(spread+48),pitch,open ? 57 : 70)))
      if (id === 'bridge' && i === 3) {
        // Release the A chord before picking up to the final chorus.
        for (const n of keys.slice(-3)) n.endTickExclusive = start+1800
        hand.forEach((pitch,j) => keys.push({...note(start+1920+j*600,540,pitch,78),answer:true}))
      }
      if (open) return
      const bare = id === 'return' && i<2
      if (bare) return
      bass.push(note(start,1440,root,84))
      if (id !== 'bridge') bass.push(note(start+1920,780,root,73))
      for (const n of band.drums) {
        if (Math.floor(n.startTick/bar) !== i) continue
        if (id === 'bridge' && (i === 3 || n.pitch !== 42)) continue
        if (id === 'verse2' && i<4 && n.pitch === 38) continue
        drums.push(move(n,offset))
      }
    })
  }
  const space = keys.filter(n => !n.answer)
  checkBridge(keys,space)
  return {schemaVersion:1,title:'Fui yo',status:'proposal',ppq:960,tempoMap:[{tick:0,bpm:110}],
    meterMap:[{tick:0,meter:'4/4'}],endTickExclusive:44*bar,sections,parts:{guide,keys,space,bass,drums}}
}

export function arrange(root) {
  const lead = voice(root)
  const band = rhythm(root)
  const db = store('fui-yo',root)
  const source = JSON.parse(readFileSync(join(lead.folder,'score.json')))
  const notes = role => forgeCore().parseMidiFile(readFileSync(join(band.folder,role+'-original.mid')))
    .tracks[0].notes.map(n => note(n.tick,n.duration,n.pitch,n.velocity))
  const score = compose(source,{bass:notes('bass'),drums:notes('drums')})
  if (!db.head()) db.commit(null,({write}) => {
    write('score.json',score)
    for (const [role,part] of Object.entries(score.parts))
      write(role+'.mid',pitchedMidi(part,score,role === 'drums' ? 9 : 0))
    return {kind:'arrangement',voiceHash:lead.hash,rhythmHash:band.hash}
  })
  const saved = db.load('r01')
  check(saved.data.voiceHash === lead.hash && saved.data.rhythmHash === band.hash &&
    same(score,JSON.parse(readFileSync(join(saved.folder,'score.json')))),'Review archived arrangement')
  return {folder:saved.folder,hash:saved.hash,sections:score.sections}
}

export function hearArrangement(root) {
  const pack = arrange(root)
  const db = store('fui-yo',root)
  const source = hearVoice(root)
  const parent = store('theory-voice',root).head()
  if (db.head().hash === pack.hash) db.commit(pack.hash,({stage,write}) => {
    const score = JSON.parse(readFileSync(join(pack.folder,'score.json')))
    const order = randomInt(2) ? ['keys','space'] : ['space','keys']
    const job = {parts:score.parts,order,verse:join(source.folder,'reference.wav'),
      backing:join(source.folder,'backing-major.wav')}
    const path = name => fileURLToPath(new URL('../../'+name,import.meta.url))
    const result = spawnSync(path('.venv/bin/python'),[path('workers/audio/arrangement.py')],{
      cwd:stage,input:JSON.stringify(job),encoding:'utf8',timeout:120000
    })
    if (result.error) throw result.error
    check(result.status === 0,result.stderr || 'Arrangement worker stopped')
    const qc = JSON.parse(result.stdout)
    const {frame,frames} = clock({...score,sampleRate:48000,tailFrames:48000})
    const excerpt = frame(136*960)-frame(112*960)
    const files = inventory(stage)
    for (const key of ['keys','space','backing-keys','backing-space','compare']) {
      const file = files.find(f => f.path === key+'.wav')
      check(file?.frames === (key === 'compare' ? 2*excerpt+48000 : frames) &&
        file.channels === 2 && file.sampleRate === 48000,'Invalid arrangement '+key)
    }
    check(store('theory-voice',root).head().hash === parent.hash,'T07 source changed during render')
    write('qc.json',qc)
    return {kind:'bridge-comparison',order,voiceHash:parent.hash}
  })
  const head = db.head()
  check(head.data.kind === 'bridge-comparison' && head.parentHash === pack.hash &&
    head.data.voiceHash === parent.hash,'Stale bridge comparison')
  return {folder:head.folder,score:pack.folder,comparison:join(head.folder,'compare.wav')}
}

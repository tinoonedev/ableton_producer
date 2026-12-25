import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { store, privateRoot } from '../store.mjs'
import { rehearsal } from '../rehearsal.mjs'
import { practiceSetup, practiceBrief } from '../practice-setup.mjs'
import { list as lessons } from '../learning.mjs'
import { dashboard as retentionDashboard } from '../retention.mjs'
import { publicKnowledge, studyCounts } from '../study-memory.mjs'
import { id, requireThat as check } from '../contracts/index.mjs'

export const chairs = Object.freeze([
  {role:'drums',name:'León',instrument:'Abbey Road 70s Drummer',patch:'AR70s Tight Kit Full.nki',exercise:'Native groove variations, articulations, ghost notes, hat openness, rolls, velocity curves, routing, individual mic EQ and balance.'},
  {role:'bass',name:'Luna',instrument:'Session Bassist – Prime Bass',patch:'Prime Bass (Melody).nki',exercise:'Native articulations, pattern slots, rearticulation, damping, slides, duration, internal EQ; Guitar Rig 7 Pro amp/cab and kick/bass interplay.'},
  {role:'guitar',name:'Dante',instrument:'Session Guitarist – Strummed Acoustic',patch:'Strummed Acoustic.nki',exercise:'Native pattern switches, voicings, stroke timing, accents, endings, rests and EQ; Guitar Rig 7 Pro acoustic-appropriate amp/cab choices.'},
  {role:'keys',name:'Boro',instrument:'Alicia’s Keys',patch:'Alicias Keys.nki',exercise:'Native velocity/touch, pedal and release, resonance, voicings, repeated motifs, and instrument/track EQ.'}
])
const privateLearning=fileURLToPath(new URL('../../artist/learning',import.meta.url))
const entries=dir=>existsSync(dir)?readdirSync(dir,{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name):[]
export function roomIndex(root=privateRoot) {
  const songs=new Set()
  for(const name of entries(root)) {
    const match=/^(?:band|song|forge|guitar|keys)-(.+)$/.exec(name)
    if(match&&id(match[1])) songs.add(match[1])
  }
  for(const scope of entries(join(root,'rehearsals'))) {
    if(!id(scope)) continue
    const data=store(scope,join(root,'rehearsals')).head()?.data
    if(data&&id(data.song)) songs.add(data.song)
  }
  return [...songs].sort()
}
export function roomState(song,section,root) {
  check(id(song)&&(section===undefined||id(section)),'Invalid song or section')
  const state=rehearsal(song,section?{section}:{},root)
  const {score}=state
  const playerStates=chairs.map(chair=>{
    const p=score?.players?.[chair.role]
    return {...chair,status:!p?'waiting':!(p.reply??p.draft).length?'rest':p.reply?'reply':'draft',
      locked:score?.locked?.includes(chair.role)??false,
      gesture:p?.gesture??null,draft:p?.draft??[],reply:p?.reply??null,
      vocabulary:chair.role==='keys'?p?.vocabulary??[]:[]}
  })
  // Do not expose raw evidence references or source paths to the browser.
  const learningRoot=root===undefined?privateLearning:join(root,'learning')
  const learning=lessons(learningRoot).filter(
    l=>l.status!=='retired'&&(l.status==='verified'||l.evidence.some(e=>e.context===song)))
    .map(({id,role,kind,status,scope,cue,action,guard})=>({id,role,kind,status,scope,cue,action,guard}))
  return {song,section:state.section??null,version:state.version,context:state.context??null,
    brief:score?.brief??null,setup:score?.setup??null,bpm:score?.bpm??null,bars:score?.bars??null,meter:score?.meter??null,
    exchange:score?.exchange??[],previousExchange:state.previousExchange??[],review:state.review??null,
    rests:score?.rests??[],anchors:score?.anchors??[],players:playerStates,takes:state.takes,learning,retention:retentionDashboard(learningRoot),studyBrief:publicKnowledge(state.knowledgeBrief),studyProgress:studyCounts(learningRoot),fullLearning:state.fullLearning}
}
export function startRoom(input,root) {
  const {song,brief,bpm,bars}=input
  check(id(song)&&typeof brief==='string'&&brief.trim().length>0&&brief.length<=2000,'Invalid song or brief')
  check(Number.isFinite(bpm)&&bpm>=40&&bpm<=240&&Number.isInteger(bars)&&bars>=1&&bars<=16,'Choose 40–240 BPM and 1–16 bars')
  const rig='Fixed rehearsal rig: '+chairs.map(c=>c.name+' – '+c.instrument+' ('+c.patch+')').join('; ')+'. Luna and Dante also use Guitar Rig 7 Pro for separate tone practice. No instrument substitutions. '
  const setup=practiceSetup(input.setup,brief)
  rehearsal(song,{start:JSON.stringify({brief:rig+practiceBrief(setup),setup,bpm,bars,meter:'4/4'})},root)
  return roomState(song,undefined,root)
}

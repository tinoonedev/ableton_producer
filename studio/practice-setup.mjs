import { requireThat as check } from './contracts/index.mjs'
const field=(value,fallback,max,multiline=false)=>{const v=value===undefined?fallback:value;check(typeof v==='string'&&v.trim().length>0&&v.length<=max&&!(multiline?/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/:/[\u0000-\u001f]/).test(v),'Invalid practice setup field');return v.trim()}
export const practiceOptions=Object.freeze({
 styles:['Alternative rock','Grunge','Psychedelic rock','Progressive rock','Post-punk','Art rock','Blues rock','Funk rock','Trip-hop','Jazz-rock','Acoustic rock','Electronic art-rock','Acid / psychedelic trance'],
 feels:['Straight, relaxed','Straight, driving','Behind the beat','Shuffle / swing','Half-time','Double-time','Syncopated','Sparse / spacious'],
 intensities:['Quiet','Build','Moderate','Strong','Contrast / dynamic changes'],
 focuses:['Whole band','Drum feel and articulation','Bass phrasing and kick interplay','Acoustic guitar patterns and tone','Piano voicings and touch','Electronic rhythm and sound design','Lead phrasing and tone','Transitions and listening','Dynamics and space']
})
export function practiceSetup(input={},notes='Use the fixed instrument rig. Preserve the original draft and compare one change at a time.') {
  check(input&&typeof input==='object'&&!Array.isArray(input),'Invalid practice setup')
  const {style,key,feel,form,intensity,focus,chords,objective}=input
  const permitted=new Set(['style','key','feel','form','intensity','focus','chords','objective','notes'])
  check(Object.keys(input).every(k=>permitted.has(k)),'Unknown practice setup field')
  return {style:field(style,'Alternative rock',100),key:field(key,'D minor',80),feel:field(feel,'Straight, relaxed',100),
    form:field(form,'Verse into chorus',120),intensity:field(intensity,'Contrast / dynamic changes',80),
    focus:field(focus,'Whole band',120),chords:field(chords,'Player proposes harmony',200),
    objective:field(objective,'Improve ensemble groove and leave room for the singer',200),
    notes:field(input.notes??notes,'Use the fixed instrument rig',2000,true)}
}
export function practiceBrief(s) {
  return 'Style: '+s.style+'. Key: '+s.key+'. Feel: '+s.feel+'. Form: '+s.form+'. Intensity: '+s.intensity+
    '. Focus: '+s.focus+'. Harmony: '+s.chords+'. Objective: '+s.objective+'. '+s.notes
}

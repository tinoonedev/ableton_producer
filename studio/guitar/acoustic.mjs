import { acousticBank } from './acoustic-bank.mjs'

const gestures = {
  close:'Keep one low voicing under the line. Release before the breath and compare with silence.',
  pulse:'Repeat the two-bar figure against León’s kick. Change the release before changing the pattern.',
  lift:'Open the stroke on the refrain. Trade the high register with keys and check the vocal consonants.',
  build:'Try a single swell into the change. Stop early if León already plays a fill.',
  ghost:'Use a muted answer in the vocal gap. Remove it if the hats already carry that subdivision.',
  syncopation:'Answer Simón on the offbeats. Shorten the chord before the next bass attack.',
  answer:'Leave the rhythm bed to keys. Compare one picked response with Electric Mint, then choose one.',
  swing:'Match the reference swing by ear with the hats. Avoid applying a second groove.',
  triplet:'Test a short triplet reply where the vocal rests. Confirm the subdivision with León.',
  triple:'Count three beats with the bass. Check the pattern length in Kontakt before placing the pickup.',
  compound:'Follow the two large beats in six. Check the tempo relationship in Live before committing.'
}
const tests = {
  sa1:['Passengers',2,['Clipped, open pulse','Muted under a busy lyric','Ringing lift','More even pulse']],
  six:['Handmade',20,['Space at the change','Stronger attack, softer answer']],
  twelve:['Country',38,['Bright spread, check against the voice']]
}
export const acousticCatalogue = Object.entries(acousticBank).flatMap(([bank,b])=>
  b.snapshots.map(([name,role,ids,sound,wheel,side,edge])=>{
    const [patch,offset,cues]=tests[bank]
    const slots=ids.map((id,i)=>({
      midi:36+i,id,triple:b.triple.includes(id),
      ...(name===patch && i<4 ? {seconds:offset+i*4,cue:cues[i]??'Live test'} : {})
    }))
    return {bank,instrument:b.instrument,name,role,sound,wheel,side,edge,slots,
      gesture:gestures[role],preview:(side<25?'focused':side>=40?'wide':'moderate stereo')+
        ' · '+(edge<130?'softer top':edge>=200?'more high end':'middle brightness')}
  }))

export function acousticShortlist(q) {
  const cue=[q.section,q.feel,q.intent].join(' ').toLowerCase()
  const choices=[
    [/6\/8/,'compound'],[/3\/4|waltz/,'triple'],[/swing|shuffle/,'swing'],[/triplet/,'triplet'],
    [/offbeat|syncopat|reggae/,'syncopation'],[/scratch|dead note|percuss/,'ghost'],
    [/arpeggio|picked|reply|response/,'answer'],[/pre[-_ ]?chorus|build|crescendo/,'build'],
    [/chorus|lift|refrain/,'lift'],[/verse|intimate|sparse|quiet/,'close']
  ]
  const role=choices.find(([re])=>re.test(cue))?.[1]??'pulse'
  const pick=(bank,name)=>acousticCatalogue.find(p=>p.bank===bank && p.name===name)
  const first=({
    close:[pick('six','Handmade'),pick('sa1','Intimate')],
    pulse:[pick('sa1','Passengers'),pick('six','Handmade')],
    lift:[pick('sa1','Passengers'),pick('twelve','Country')],
    answer:[pick('six','Arpeggios'),pick('sa1','Octaves')]
  })[role]??[]
  const candidates=[...new Set([...first,...acousticCatalogue.filter(p=>p.role===role)])]
  return {role,gesture:gestures[role],options:candidates.slice(0,3).map(p=>({
    bank:p.bank,name:p.name,midi:role==='lift' && p.bank==='sa1' && p.name==='Passengers'?38:36
  }))}
}

// Called after composeGuitars validates the chord chart. Keep trigger notes out of pitched takes.
export function acousticPlan(q) {
  const {bank,name,switches}=q.acoustic??{}
  const patch=acousticCatalogue.find(p=>p.bank===bank && p.name===name)
  if (!patch || !Array.isArray(switches) || switches.length!==q.bars.length)
    throw Error('Choose one acoustic snapshot and one MIDI switch or rest per bar')
  if ((q.meter??'4/4')!=='4/4' || ['triple','compound'].includes(patch.role))
    throw Error('Audition this meter directly in Live. Trigger export supports 4/4 only.')
  const ticks=3840, lead=Math.round(q.bpm*960*.07/60), notes=[]
  const add=(pitch,velocity,startTick,endTickExclusive)=>notes.push({pitch,velocity,startTick,endTickExclusive})
  switches.forEach((midi,i)=>{
    if (midi===null) return
    const slot=patch.slots.find(s=>s.midi===midi)
    if (!slot || slot.triple) throw Error('Choose a populated 4/4 slot for bar '+(i+1))
    const start=(i+2)*ticks
    if (midi!==switches[i-1]) add(midi,90,start-lead,start+lead)
    const frets=q.shapes[q.bars[i]]
    const pitches=frets.flatMap((f,j)=>f===null?[]:[q.tuning[j]+f])
    const bass=Math.min(...pitches)
    // Compact upward from the lowest pitch class, away from all control keys.
    const low=57+(bass-57+120)%12
    const chord=new Set(pitches.map(p=>low+(p-bass)%12))
    if (chord.size<2) throw Error('Supply at least two distinct chord tones in bar '+(i+1))
    const stop=start+ticks-(i===switches.length-1?q.restTicks:0)
    for (const pitch of chord) add(pitch,85,start,stop)
  })
  if (!notes.length) throw Error('Choose at least one sounding bar')
  return {instrument:patch.instrument,name,switches,ppq:960,bpm:q.bpm,chartStartBar:3,
    endTickExclusive:(switches.length+2)*ticks,notes}
}

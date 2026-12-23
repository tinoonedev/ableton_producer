import { composeKeys } from './core.mjs'

// Suggested experiments only. Factory content is not bundled or assumed to have been heard.
// Observed under Arrange > Motions > Expressions on the studio Mac.
// Counts describe browser rows, not unique exports or listening judgements.
export const expressionGroups = {
  Performances:{'Common Performances':2,'Avant Garde':10,Adagio:21,Espressivo:21,Moderato:22,
    Vivace:22,Dynamic:13,'Jazz Movements':10,'Jazz Soft':26,'Jazz Swing Feel':14},
  Phrases:{'Common Phrases':3,'Avant Garde':10,'Con Amore':18,'Con Fuoco':16,'Con Moto':20,
    'Con Spirito':16,Emotive:28,'Jazz Colors':7,'Jazz Ostinato Phrases':7,'Jazz Phrases':8}
}
const paths = {
  piano:['Performances / Adagio / Adagietto','Phrases / Con Amore'],
  rhythm:['Performances / Moderato','Phrases / Con Moto'],
  arp:['Phrases / Jazz Ostinato Phrases','Performances / Vivace'],
  organ:['Phrases / Common Phrases / Chordal','Performances / Jazz Soft'],
  lead:['Phrases / Emotive','Phrases / Con Spirito'],
  cinematic:['Performances / Espressivo','Performances / Dynamic'],
  texture:['Performances / Avant Garde','Phrases / Avant Garde'],rest:[]
}
const routes = {
  piano:['Performances · Accento','Phrases','Passages · Passage 3','Compare a late entrance with a held top note.'],
  rhythm:['Rhythms','Chord Follow','Performances · Accento','Listen for attacks covering the snare or accented syllables.'],
  arp:['Arpeggio','Passages · Passage 3','Sequences','Compare one continuous figure with a restart on each chord.'],
  organ:['Chord Follow','Rhythms','Divisi','Release before the guitar answers. Try fewer chord attacks.'],
  lead:['Melody','Phrases','Passages · Passage 1','Keep one answer in the gap after the voice.'],
  cinematic:['Divisi','Passages · Passage 2','Performances','Test register separation before adding another layer.'],
  texture:['Chord Follow','Divisi','Arpeggio','Try a slow pulse over a common tone. Check the tail under the next word.'],
  rest:['Keep silence','Check the pickup and the decay of the previous section.']
}
export function motionPlan(s) {
  const route = routes[s.mode??'piano']
  const groups = [...paths[s.mode??'piano']]
  if (s.mode!=='rest' && (s.brief?.vocal || s.brief?.density==='sparse'))
    groups.unshift('Performances / Adagio / Adagietto')
  return {tryInScaler:[...new Set([...groups,...route.slice(0,-1)])],question:route.at(-1)}
}

const rounded = x=>Math.round(x*10)/10
const chartKey = s=>{
  const cycle = s.chords.split('|').map(x=>x.trim())
  return Array.from({length:s.bars},(_,i)=>cycle[i%cycle.length]).join('|')
}

export function analyseTake(take,bars) {
  const {notes,end} = composeKeys({bpm:100,sections:[{
    id:'measure',bars,chords:'C',scaler:take,useScaler:true
  }]})
  if (!notes.length) throw Error('Catalogue entries need sounding notes')
  let covered = 0, last = 0, gap = 0, voices = 0, peak = 0, off = 0
  const attacks = [], edges = []
  for (const {startTick:a,endTickExclusive:b} of notes) {
    // Count the keys in a lightly rolled chord as one gesture.
    if (!attacks.length || a-attacks.at(-1)>48) {
      attacks.push(a)
      if (Math.abs(a-960*Math.round(a/960))>60) off++
    }
    gap = Math.max(gap,a-last)
    covered += Math.max(0,b-Math.max(a,last))
    last = Math.max(last,b)
    edges.push([a,1],[b,-1])
  }
  for (const [,change] of edges.sort((a,b)=>a[0]-b[0] || a[1]-b[1])) {
    voices += change
    peak = Math.max(peak,voices)
  }
  const pitches = notes.map(n=>n.pitch).sort((a,b)=>a-b)
  const median = pitches[Math.floor(pitches.length/2)]
  const density = attacks.length/bars
  return {notes:notes.length,attacksPerBar:rounded(density),density:density<=2?'sparse':density<=5?'medium':'busy',
    register:median<55?'low':median<72?'middle':'high',range:[pitches[0],pitches.at(-1)],
    maxVoices:peak,offbeatPct:rounded(100*off/attacks.length),silencePct:rounded(100*(end-covered)/end),
    longestGap:Math.max(gap,end-last),lastRelease:last,
    meanVelocity:rounded(notes.reduce((sum,n)=>sum+n.velocity,0)/notes.length)}
}

export function entryFor(s,take,tags={}) {
  if (!take || typeof take.file!=='string') throw Error('Missing performance filename')
  const item = {bars:s.bars,chords:s.chords,take:structuredClone(take)}
  for (const field of ['name','family','mood','feel','genre','listening']) {
    const value = tags[field]??''
    if (typeof value!=='string') throw Error('Invalid catalogue '+field)
    item[field] = value.trim()
  }
  item.name ||= take.file.replace(/\.midi?$/i,'')
  if (!item.name) throw Error('Missing take name')
  composeKeys({bpm:100,sections:[{id:'check',bars:s.bars,chords:s.chords,useScaler:true,scaler:take}]})
  item.stats = analyseTake(take,s.bars)
  return item
}

export function mergeEntries(old,added) {
  if (!Array.isArray(added)) throw Error('Choose a Keys Forge catalogue')
  const all = [...old]
  const signature = e=>JSON.stringify([chartKey(e),e.name,e.take.edits])
  const seen = new Set(old.map(signature))
  for (const raw of added) {
    const item = entryFor(raw,raw.take,raw)
    if (seen.has(signature(item))) continue
    seen.add(signature(item))
    all.push(item)
  }
  return all
}

function mismatch(s,e,rest) {
  if (s.bars!==e.bars) return 'Different length'
  if (chartKey(s)!==chartKey(e)) return 'Different chords'
  if (e.stats.lastRelease>s.bars*3840-rest) return 'Crosses final rest'
  return ''
}
export function applyEntry(s,e,rest=0) {
  const checked = entryFor(e,e.take,e)
  const reason = mismatch(s,checked,rest)
  if (reason) throw Error(reason+'. Re-export from Scaler.')
  return {...s,scaler:{...checked.take,chart:s.chords},useScaler:true}
}

export function shortlist(bank,s,brief={},rest=0) {
  if (!brief || typeof brief!=='object' || ['mood','genre','feel','family'].some(key=>
    brief[key]!==undefined && typeof brief[key]!=='string')) throw Error('Invalid performance brief')
  const target = brief.density || ((s.energy??50)<36?'sparse':s.energy>70?'busy':'medium')
  return bank.map((item,index)=>{
    const {stats,name,family,mood,feel,genre,listening} = item
    const reason = mismatch(s,item,rest)
    let score = 0
    const why = []
    function match(label,points) { score+=points; why.push(label) }
    if (stats.density===target) match(target,3)
    if (stats.register===brief.register) match(stats.register,3)
    for (const field of ['mood','genre','feel','family']) {
      if (brief[field] && item[field].toLowerCase().includes(brief[field].toLowerCase()))
        match(field+' '+item[field],4)
    }
    if (brief.vocal) {
      score += stats.silencePct/20 + Math.min(3,stats.longestGap/960)
      why.push(stats.silencePct+'% silent')
    }
    return {index,name,family,mood,feel,genre,listening,stats,compatible:!reason,reason,why,score:rounded(score)}
  }).sort((a,b)=>Number(b.compatible)-Number(a.compatible) || b.score-a.score || a.index-b.index)
}

export function recommendations(q) {
  const bank = mergeEntries([],q.catalogue??[])
  const {sections,end} = composeKeys(q)
  return sections.map((p,i)=>{
    const s = q.sections[i]
    const ranked = shortlist(bank,s,s.brief,Math.max(0,p.end-end+(q.restTicks??0)))
    return {section:s.id,...motionPlan(s),matches:ranked.filter(r=>r.compatible).slice(0,3),
      reExport:ranked.filter(r=>!r.compatible).slice(0,3).map(({name,reason})=>({name,reason}))}
  })
}

// Original comparisons for the bundled example, never presented as Scaler exports.
export function exampleBank(q) {
  const items = []
  for (const [i,s] of q.sections.entries()) {
    for (const [mode,name,mood,feel,genre] of [
      ['piano','Low light','wistful','delayed chords','art rock'],
      ['rhythm','Counterweight','restless','syncopated','alternative rock'],
      ['arp','Orbit','hypnotic','eighth notes','psychedelic rock']
    ]) {
      const restTicks = i===q.sections.length-1?q.restTicks:0
      const {notes} = composeKeys({bpm:q.bpm,restTicks,sections:[{...s,mode,alt:true}]})
      const edits = Object.fromEntries(Array.from({length:s.bars},(_,j)=>[j+1,[]]))
      for (const n of notes) {
        const j = Math.floor(n.startTick/3840)
        edits[j+1].push([n.startTick%3840,n.endTickExclusive-j*3840,n.pitch,n.velocity])
      }
      const label = name+' · '+s.id
      items.push(entryFor(s,{file:label+'.mid',edits,bpm:q.bpm,ppq:960,source:'forge-demo'},
        {name:label,family:'Forge demo · '+mode,mood,feel,genre}))
    }
  }
  return items
}

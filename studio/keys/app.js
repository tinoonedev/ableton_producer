const $ = id=>document.getElementById(id)
demo.catalogue = exampleBank(demo)
let q = demo, index = 0, part, audio, timer, cursor, previewNotes
const sketchDraft = globalThis.forgeStorage?.draft('keysforge.v1',q,saved=>{
  composeKeys(saved)
  mergeEntries([],saved.catalogue??[])
})
if (sketchDraft) q = sketchDraft.current
const history = []
const section = ()=>q.sections[index]
const activeTake = ()=>section().useScaler?section().scaler:section()
const current = ()=>part.sections[index]
const report = message=>{ $('message').textContent = message }
for (const mode of Object.keys(modes)) $('mode').add(new Option(mode,mode))
for (const sound of new Set(Object.values(modes))) $('sounds').append(new Option(sound,sound))

function stop() {
  clearInterval(timer)
  if ($('message').textContent.startsWith('Preview ·')) report('')
  previewNotes = undefined
  cursor = undefined
  audio?.close()
  audio = null
  draw()
}
function update(change) {
  const prior = structuredClone({q,index})
  try {
    change()
    part = composeKeys(q)
    history.push(prior)
    if (history.length>40) history.shift()
    report('')
  } catch (error) {
    q = prior.q
    index = prior.index
    report(error.message)
  }
  refresh()
}
function refresh() {
  part = composeKeys(q)
  stop()
  const s = section()
  for (const field of ['title','key','bpm','restTicks']) $(field).value = q[field]??(field==='restTicks'?0:'')
  for (const field of ['id','bars','energy','chords','mode','sound'])
    $(field).value = s[field]??(field==='mode'?'piano':current()[field]??50)
  $('variation').selectedIndex = s.alt?1:0
  const seconds = Math.round(part.end*60/960/q.bpm)
  $('duration').textContent = part.end/bar+' bars · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
  $('sections').replaceChildren(...part.sections.map((p,i)=>{
    const b = document.createElement('button')
    const info = document.createElement('small')
    info.textContent = p.mode+' · '+(p.end-p.start)/bar
    b.append(p.id,document.createElement('br'),info)
    if (index===i) b.className = 'active'
    b.onclick = ()=>{ index=i; refresh(); report('') }
    return b
  }))
  $('source').disabled = $('clearTake').disabled = !s.scaler
  $('source').selectedIndex = s.useScaler?1:0
  for (const field of ['mode','variation','energy','reset']) $(field).disabled = !!s.useScaler
  $('source').options[1].textContent = s.scaler?.source==='forge-demo'?'Forge demo':'Scaler 3'
  $('origin').textContent = s.scaler
    ? [s.scaler.file,s.scaler.bpm?Number(s.scaler.bpm).toFixed(1)+' BPM':'No tempo','Fixed notes at project tempo'].join(' · ')
    : 'Export chords, then return one isolated MIDI phrase.'
  const at = $('which').value
  $('which').replaceChildren(...Array.from({length:s.bars},(_,i)=>new Option(i+1+(activeTake().edits?.[i+1]?' •':''),i+1)))
  $('which').value = +at<=s.bars && +at>0?at:1
  const count = clip().length
  $('count').textContent = count+(count===1?' note':' notes')
  edit()
  showBank()
  sketchDraft?.save(q)
}
function clip() {
  const {start,end} = current()
  return part.notes.filter(n=>n.startTick>=start && n.startTick<end)
    .map(n=>({...n,startTick:n.startTick-start,endTickExclusive:n.endTickExclusive-start}))
}
function edit() {
  const k = +$('which').value
  const offset = (k-1)*bar
  const rows = activeTake().edits?.[k] ?? clip().filter(n=>Math.floor(n.startTick/bar)===k-1)
    .map(n=>[n.startTick-offset,n.endTickExclusive-offset,n.pitch,n.velocity])
  $('rows').value = rows.map(row=>row.join(', ')).join('\n')
}
function draw() {
  if (!part) return
  const canvas = $('roll'), ctx = canvas.getContext('2d')
  const w = canvas.clientWidth, h = canvas.clientHeight
  canvas.width = w*2
  canvas.height = h*2
  ctx.scale(2,2)
  const notes = previewNotes??clip(), pitches = notes.map(n=>n.pitch)
  const high = Math.max(78,...pitches)+2, low = Math.min(60,...pitches)-2
  const step = (h-24)/(high-low+1), width = (w-38)/section().bars
  ctx.font = '11px monospace'
  for (let p=low;p<=high;p++) {
    const y = 22+(high-p)*step
    if (p%12===0) {
      ctx.fillStyle = '#82928f'
      ctx.fillText('C'+(p/12-1),6,y+6)
      ctx.fillStyle = '#21302f'
      ctx.fillRect(35,y,w,1)
    }
  }
  const symbols = section().chords.split('|')
  for (let i=0;i<section().bars;i++) {
    ctx.fillStyle = '#333d40'
    ctx.fillRect(36+i*width,20,1,h)
    ctx.fillStyle = '#bdcbc5'
    if (width>34) ctx.fillText(symbols[i%symbols.length].trim(),40+i*width,15)
  }
  for (const n of notes) {
    ctx.fillStyle = n.pitch<60?'#ffc675':'#94e2cb'
    ctx.globalAlpha = .35+n.velocity/200
    ctx.fillRect(37+n.startTick/bar*width,22+(high-n.pitch)*step,Math.max(1,(n.endTickExclusive-n.startTick)/bar*width-1),Math.max(2,step-1))
  }
  if (cursor!==undefined) {
    ctx.globalAlpha = 1
    ctx.fillStyle = '#fff2da'
    ctx.fillRect(36+cursor/bar*width,0,2,h)
  }
}
function play(full,preview) {
  stop()
  previewNotes = preview
  const notes = preview??(full?part.notes:clip())
  const ctx = audio = new AudioContext()
  const origin = ctx.currentTime+.08, seconds = 60/q.bpm/960
  const duration = full?part.end:section().bars*bar
  let i = 0
  function schedule() {
    const tick = (ctx.currentTime-origin)/seconds
    if (tick>=duration) return stop()
    while (i<notes.length && notes[i].startTick<tick+.4/seconds) {
      const n = notes[i++], osc = ctx.createOscillator(), gain = ctx.createGain()
      const a = origin+n.startTick*seconds, b = origin+n.endTickExclusive*seconds
      const ramp = Math.min(.008,(b-a)/3)
      osc.type = 'triangle'
      osc.frequency.value = 440*2**((n.pitch-69)/12)
      gain.gain.setValueAtTime(0,a).linearRampToValueAtTime(n.velocity/1200,a+ramp)
        .linearRampToValueAtTime(n.velocity/2400,b-ramp).linearRampToValueAtTime(0,b)
      osc.connect(gain).connect(ctx.destination)
      osc.start(a)
      osc.stop(b)
    }
    cursor = tick-(full?current().start:0)
    draw()
  }
  timer = setInterval(schedule,40)
  schedule()
}
function save(name,data) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([data]))
  link.download = name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}
function midi(full) {
  const notes = full?part.notes:clip()
  if (!notes.length) return report('This selection is silent.')
  save('keys-'+(full?'song':section().id)+'.mid',pitchedTrack(notes,{
    endTickExclusive:full?part.end:section().bars*bar,tempoMap:[{bpm:q.bpm}]
  }))
}
for (const field of ['title','key','bpm','restTicks','id','bars','chords','energy','mode','sound']) {
  $(field).onchange = e=>update(()=>{
    if (field==='chords' && section().scaler?.chart && e.target.value!==section().chords) throw Error('Clear the fixed take before changing harmony. Its catalogue entry stays available.')
    const target = ['title','key','bpm','restTicks'].includes(field)?q:section()
    target[field] = e.target.type==='number'?e.target.valueAsNumber:e.target.value
    if (field==='mode' || field==='sound' && !target.sound) delete target.sound
  })
}
$('variation').onchange = ()=>update(()=>{ section().alt = !!$('variation').selectedIndex })
$('which').onchange = edit
$('apply').onclick = ()=>update(()=>{
  const rows = $('rows').value.trim()
  const edits = activeTake().edits ??= {}
  edits[$('which').value] = rows?rows.split(/\n/).map(line=>line.split(',').map(x=>x.trim()?Number(x):NaN)):[]
})
$('reset').onclick = ()=>update(()=>{ delete section().edits?.[$('which').value] })
$('undo').onclick = ()=>{
  if (!history.length) return
  const prev = history.pop()
  q = prev.q
  index = prev.index
  refresh()
  report('')
}
$('add').onclick = ()=>update(()=>{
  let n = 1
  while (q.sections.some(s=>s.id==='part'+n)) n++
  const copy = {...structuredClone(section()),id:'part'+n}
  q.sections.splice(++index,0,copy)
})
$('remove').onclick = ()=>update(()=>{
  q.sections.splice(index,1)
  index = Math.max(0,index-1)
})
$('load').onclick = ()=>$('file').click()
$('file').onchange = async e=>{
  const file = e.target.files[0]
  if (!file) return
  const data = await file.text()
  e.target.value = ''
  update(()=>{ q=JSON.parse(data); q.catalogue=mergeEntries([],q.catalogue??[]); index=0 })
}
$('save').onclick = ()=>save('keys-project.json',JSON.stringify(q,null,2))
$('export').onclick = ()=>midi(true)
$('clip').onclick = ()=>midi(false)
$('play').onclick = ()=>play(false)
$('song').onclick = ()=>play(true)
$('stop').onclick = stop
$('guide').onclick = ()=>save('scaler-'+section().id+'.mid',pitchedTrack(scalerChords(section()),{
  endTickExclusive:section().bars*bar,tempoMap:[{bpm:q.bpm}]
}))
$('source').onchange = ()=>update(()=>{ section().useScaler = $('source').selectedIndex===1 })
$('clearTake').onclick = ()=>update(()=>{
  delete section().scaler
  delete section().useScaler
})
$('importTake').onclick = ()=>$('takeFile').click()
$('takeFile').onchange = async e=>{
  const file = e.target.files[0]
  if (!file) return
  e.target.value = ''
  if (file.size>4*1024*1024) return report('Use a section MIDI file under 4 MiB')
  const target = section()
  try {
    const bytes = new Uint8Array(await file.arrayBuffer())
    if (target!==section()) return report('Section changed. Choose the performance again.')
    update(()=>{
      const rest = Math.max(0,current().end-part.end+(q.restTicks??0))
      const performance = readPerformance(bytes,target.bars,rest)
      target.scaler = {...performance,file:file.name,chart:target.chords}
      q.catalogue = mergeEntries(q.catalogue??[],[entryFor(target,target.scaler)])
      target.useScaler = true
    })
  } catch (error) { report(error.message) }
}
bindBank()
window.onresize = draw
refresh()

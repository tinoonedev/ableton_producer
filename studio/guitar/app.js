const $ = id=>document.getElementById(id)
const icons = {
  back:'M5 5v14M19 5L8 12l11 7z',play:'M6 4l13 8-13 8z',stop:'M5 5h14v14H5z',
  loop:'M4 11V8a3 3 0 0 1 3-3h12m-3-3 3 3-3 3m4 5v3a3 3 0 0 1-3 3H5m3-3-3 3 3 3',
  undo:'M8 4 3 9l5 5M3 9h11a6 6 0 0 1 0 12',redo:'M16 4l5 5-5 5m5-5H10a6 6 0 0 0 0 12',
  folder:'M3 19V5h7l2 3h9v11z',save:'M4 4h13l3 3v13H4zM8 4v6h8V4M8 20v-6h8v6',
  export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  speaker:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'
}
const icon = k=>'<svg width="16" height="16" viewBox="0 0 24 24" fill="'+
  (['play','stop'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(b=>b.innerHTML=icon(b.dataset.icon)+b.textContent)
const presets = {'Island':'d---d-u---u-d-u-','Driving eighths':'d-u-d-u-d-u-d-u-','Backbeat':'d---x-u-d---x-u-','Sixteenths':'duxudu-uduxud-u-','Open quarters':'d---d---d---d---'}
const names = 'C C♯ D E♭ E F F♯ G A♭ A B♭ B'.split(' ')
const pitchName = p=>names[p%12]+(Math.floor(p/12)-1)
const pad = i=>String(i).padStart(2,'0')
const status = (s,error=false)=>{ $('status').textContent=s; $('status').style.color=error?'var(--amber)':'' }
const emptyFX = {bend:0,slide:0,vibrato:0}
let project = structuredClone(demo), take='sweep', parts, notes, selected, page=0, cursor=0, mode='move'
const guitarDraft = globalThis.forgeStorage?.draft('guitarforge.v1',{project,take},saved=>{
  const choices = composeGuitars(saved.project)
  check(Object.hasOwn(choices,saved.take),'Missing saved take')
  if (saved.project.acoustic!==undefined) acousticPlan(saved.project)
})
if (guitarDraft) ({project,take}=guitarDraft.current)
let steps=presets.Island, spread=14, looping=false
const past=[],future=[]
const activeBar = ()=>Math.floor(cursor/bar)
const endTick = ()=>project.bars.length*bar
const snapshot = ()=>({project,take,cursor,page,index:notes?.indexOf(selected)})
function restore(state) {
  stop()
  ;({project,take,cursor,page}=state)
  parts=composeGuitars(project)
  notes=parts[take]
  selected=notes[state.index] || notes.find(n=>Math.floor(n.startTick/bar)===activeBar())
  syncStrum()
  draw()
}
function historyMove(from,to) {
  if (!from.length) return
  to.push(snapshot())
  restore(from.pop())
}
function commit(change,next=take,locate) {
  stop()
  const q=structuredClone(project)
  try {
    change(q)
    const composed=composeGuitars(q)
    check(Object.hasOwn(composed,next),'Missing take')
    past.push(snapshot())
    if (past.length>80) past.shift()
    future.length=0
    project=q; parts=composed; take=next; notes=parts[take]
    selected=locate ? notes.find(locate) : notes.find(n=>Math.floor(n.startTick/bar)===activeBar())
    if (selected && locate) cursor=selected.startTick
    if (next!==past.at(-1).take) syncStrum()
    draw()
    status(guitarDraft?'Edited locally · Save exports JSON':'Edited locally · Save to keep this project')
    return true
  } catch (e) {
    draw()
    status(e.message,true)
    return false
  }
}
function changeBar(fn,locate) {
  const i=activeBar(), origin=i*bar
  return commit(q=>{
    const rows=notes.filter(n=>Math.floor(n.startTick/bar)===i)
    const result=fn(rows)
    const edits=q.takes[take].edits??={}
    edits[i+1]=result.map(n=>[n.startTick-origin,n.endTickExclusive-origin,n.string,n.fret,n.velocity,n.hand,...(n.fx?[n.fx]:[])])
  },take,locate)
}
function alter(patch,preview=true) {
  if (!selected) return
  const updated={...selected,...patch}
  if (updated.fx && !Object.values(updated.fx).some(Boolean)) delete updated.fx
  if (changeBar(rows=>rows.map(n=>n===selected ? updated : n),
    n=>n.startTick===updated.startTick && n.string===updated.string) && preview) audition(selected)
}
function remove() {
  if (!selected) return
  changeBar(rows=>rows.filter(n=>n!==selected),()=>false)
}
function insert(string,fret) {
  const limit=Math.min((activeBar()+1)*bar,endTick()-project.restTicks,
    notes.find(n=>n.string===string && n.startTick>cursor)?.startTick??Infinity)
  const n={startTick:cursor,endTickExclusive:Math.min(cursor+450,limit),string,fret,velocity:92,hand:'down'}
  if (changeBar(rows=>[...rows,n],x=>x.startTick===cursor && x.string===string)) audition(selected)
}

// Schedule a short lookahead against the audio clock. Rendering follows the same clock.
let ctx, bus, playing=false, origin, first, last, queue, pointer, animation, timer
function audio() {
  ctx??=new AudioContext()
  if (ctx.state==='suspended') ctx.resume()
  if (!bus) {
    bus=ctx.createGain()
    bus.gain.value=.13
    bus.connect(ctx.destination)
  }
}
function pluck(n,when,minimum=0) {
  const seconds=60/(960*project.bpm)
  const length=Math.max(minimum,(n.endTickExclusive-n.startTick)*seconds)
  const gain=ctx.createGain(), osc=ctx.createOscillator()
  const wave=ctx.createPeriodicWave(new Float32Array(9),new Float32Array([0,1,.47,.31,.18,.09,.12,.04,.02]))
  osc.setPeriodicWave(wave)
  osc.frequency.value=440*2**((n.pitch-69)/12)
  for (const [t,p] of pitchCurve(n,project.bpm)) osc.detune.linearRampToValueAtTime(p*100,when+t*seconds)
  const peak=n.velocity/127
  gain.gain.setValueAtTime(0,when)
  gain.gain.linearRampToValueAtTime(peak,when+Math.min(.003,length*.2))
  gain.gain.exponentialRampToValueAtTime(Math.max(.0001,peak*Math.exp(-length*(n.hand==='palm'?28:2.5))),when+length*.87)
  gain.gain.linearRampToValueAtTime(0,when+length)
  osc.connect(gain).connect(bus)
  osc.start(when); osc.stop(when+length)
}
function audition(n) {
  if (!n) return
  stop(); audio(); pluck(n,ctx.currentTime+.01)
}
function stop() {
  playing=false
  cancelAnimationFrame(animation)
  clearInterval(timer)
  if (bus) {
    const old=bus
    old.gain.setTargetAtTime(0,ctx.currentTime,.003)
    setTimeout(()=>old.disconnect(),25)
    bus=null
  }
  if (notes && (activeBar()<page || activeBar()>=page+2)) {
    page=activeBar()-activeBar()%2
    drawTab()
  }
  $('play').innerHTML=icon('play')
  if (notes) paint(cursor)
}
function play() {
  if (playing) return stop()
  stop(); audio()
  first=activeBar()*bar
  last=looping ? first+bar : endTick()
  queue=notes.filter(n=>n.startTick>=first && n.startTick<last)
  pointer=0; origin=ctx.currentTime+.04; playing=true
  $('play').innerHTML=icon('stop')
  const seconds=60/(960*project.bpm)
  const duration=(last-first)*seconds
  let cycle=0
  function schedule() {
    const now=ctx.currentTime
    if (!queue.length) return
    cycle=Math.max(cycle,Math.floor((now-origin)/duration))
    while (pointer<queue.length) {
      const n=queue[pointer], at=origin+cycle*duration+(n.startTick-first)*seconds
      if (at>now+.12) return
      if (at>=now-.04) pluck(n,Math.max(at,now))
      if (++pointer===queue.length && looping) { pointer=0; cycle++ }
    }
  }
  schedule()
  timer=setInterval(schedule,30)
  function frame() {
    const elapsed=Math.max(0,ctx.currentTime-origin)
    if (elapsed>=duration && !looping) return stop()
    const tick=first+(elapsed%duration)/seconds
    const i=Math.floor(tick/bar)
    if (i<page || i>=page+2) { page=i-i%2; drawTab() }
    paint(tick)
    animation=requestAnimationFrame(frame)
  }
  frame()
}
function paint(tick) {
  const i=Math.floor(tick/bar)
  $('count').textContent=pad(i+1)+'.'+pad(1+Math.floor(tick%bar/960))
  const barButton=$('bars').children[i]
  if (barButton && !barButton.classList.contains('active')) {
    $('bars').querySelector('.active')?.classList.remove('active')
    barButton.classList.add('active')
    $('bars').scrollLeft=Math.max(0,barButton.offsetLeft-$('bars').offsetLeft-$('bars').clientWidth/2)
  }
  $('cursor').style.left=(tick/bar-page)*50+'%'
  document.querySelectorAll('.hit,.current').forEach(b=>b.classList.remove('hit','current'))
  if (playing) $('steps').children[Math.floor(tick%bar/240)]?.classList.add('current')
  for (const n of notes) {
    if (n.startTick>tick) break
    if (n.endTickExclusive<=tick) continue
    $('s'+n.string+'f'+n.fret)?.classList.add('hit')
    $('n'+n.string+'t'+n.startTick)?.classList.add('hit')
  }
}
function go(i,n) {
  stop()
  cursor=n?.startTick??i*bar
  selected=n??notes.find(x=>Math.floor(x.startTick/bar)===i)
  page=i-i%2
  draw()
}
function drawNeck() {
  const neck=$('neck')
  neck.replaceChildren()
  for (let f=0;f<=24;f++) {
    const label=document.createElement('i')
    label.textContent=f||'○'; neck.append(label)
  }
  const grip=project.shapes[project.bars[activeBar()]]
  for (let s=1;s<=6;s++) for (let f=0;f<=24;f++) {
    const b=document.createElement('button')
    const pitch=project.tuning[6-s]+f
    b.id='s'+s+'f'+f
    b.title='String '+s+' · Fret '+f+' · '+pitchName(pitch)
    b.style.setProperty('--s',(.65+s*.36)+'px')
    b.innerHTML='<b>'+names[pitch%12]+'</b>'
    if (!f) b.classList.add('open')
    if ((s===3 && [3,5,7,9,15,17,19,21].includes(f)) || ([2,4].includes(s) && [12,24].includes(f))) b.classList.add('inlay')
    if (grip[6-s]===f) b.classList.add('ghost')
    if (selected?.string===s && selected.fret===f) b.classList.add('selected')
    b.onclick=()=>{
      if (mode==='listen') audition({pitch,startTick:0,endTickExclusive:1300,velocity:95})
      else if (mode==='add' || !selected) insert(s,f)
      else alter({string:s,fret:f})
    }
    neck.append(b)
  }
}
function drawTab() {
  $('reset').disabled=!Object.hasOwn(project.takes[take].edits??{},activeBar()+1)
  $('range').textContent='Bars '+(page+1)+'–'+Math.min(page+2,project.bars.length)+'  /  4⁄4'
  $('prev').disabled=!page; $('next').disabled=page+2>=project.bars.length
  $('tab').innerHTML='<div id="grid"><div id="cursor"></div></div>'
  const grid=$('grid')
  for (let j=0;j<8;j++) {
    if (page+Math.floor(j/4)>=project.bars.length) break
    const mark=document.createElement('i')
    mark.style.left=j*12.5+'%'
    mark.textContent=j%4 ? j%4+1 : (page+1+j/4)+' · '+project.bars[page+j/4]
    grid.append(mark)
  }
  for (let s=1;s<=6;s++) {
    const lane=document.createElement('div')
    lane.className='lane'; lane.style.top=26*s+'px'
    lane.innerHTML='<span>'+names[project.tuning[6-s]%12]+'</span>'
    lane.onclick=e=>{
      const box=lane.getBoundingClientRect()
      const t=page*bar+240*Math.floor((e.clientX-box.left)/box.width*32)
      if (t<page*bar || t>=endTick()) return
      stop(); cursor=t; selected=null; mode='add'; draw()
      status('Choose a fret to add at tick '+(cursor%bar)+' in bar '+(activeBar()+1))
    }
    for (const n of notes) {
      if (n.string!==s || n.startTick<page*bar || n.startTick>=(page+2)*bar) continue
      const b=document.createElement('button')
      b.id='n'+s+'t'+n.startTick
      b.style.left=(n.startTick/bar-page)*50+'%'
      b.style.width='calc('+((n.endTickExclusive-n.startTick)/bar*50)+'% - 2px)'
      b.classList.toggle('selected',n===selected)
      b.textContent=n.fret+(n.fx?.slide?' /':'')+(n.fx?.bend?' ↗':'')+(n.fx?.vibrato?' 〜':'')
      b.title=pitchName(n.pitch)+' · '+n.hand+' · '+(n.endTickExclusive-n.startTick)+' ticks'
      b.onclick=e=>{
        e.stopPropagation()
        mode='move'; go(Math.floor(n.startTick/bar),n); audition(n)
      }
      lane.append(b)
    }
    grid.append(lane)
  }
}
function drawNote() {
  const n=selected, panel=$('note')
  panel.replaceChildren()
  $('hear').disabled=$('delete').disabled=!n
  if (!n) {
    panel.textContent='Choose a fret to add a note, or select a note in the tab.'
    return
  }
  const fx={...emptyFX,...n.fx}
  panel.innerHTML='<div class="row"><strong>'+pitchName(n.pitch)+'</strong><small>STRING '+n.string+' · FRET '+n.fret+'</small></div><div class="fields"></div>'
  const fields=panel.querySelector('.fields')
  for (const [key,label,value,min,max] of [
    ['string','String',n.string,1,6],['fret','Fret',n.fret,0,24],['start','Start · ticks',n.startTick%bar,0,3839],
    ['length','Length · ticks',n.endTickExclusive-n.startTick,1,3840],['velocity','Velocity',n.velocity,1,127]]) {
    const wrap=document.createElement('label')
    wrap.innerHTML=label+'<input type="number" id="'+key+'" min="'+min+'" max="'+max+'" value="'+value+'">'
    const input=wrap.lastChild
    input.onchange=()=>{
      const v=input.valueAsNumber
      if (key==='start') {
        const offset=v-n.startTick%bar
        if (!int(v,0,3839)) { drawNote(); return }
        alter({startTick:n.startTick+offset,endTickExclusive:n.endTickExclusive+offset})
      } else if (key==='length') alter({endTickExclusive:n.startTick+v})
      else alter({[key]:v})
    }
    fields.append(wrap)
  }
  fields.insertAdjacentHTML('beforeend','<label>Attack<select id="hand"><option>down</option><option>up</option><option>finger</option><option>palm</option></select></label>')
  $('hand').value=n.hand
  $('hand').onchange=()=>alter({hand:$('hand').value})
  for (const [key,label,min,max,unit] of [
    ['bend','Bend',0,4,' st'],['slide','Slide',-12,12,' st'],['vibrato','Vibrato',0,100,' ¢']]) {
    const wrap=document.createElement('label')
    wrap.className='row'
    wrap.innerHTML=label+'<input id="'+key+'" type="range" min="'+min+'" max="'+max+'" value="'+fx[key]+'"><output>'+fx[key]+unit+'</output>'
    panel.append(wrap)
    $(key).oninput=()=>{
      fx[key]=Number($(key).value)
      wrap.lastChild.textContent=fx[key]+unit
      curve()
    }
    $(key).onchange=()=>alter({fx})
  }
  panel.insertAdjacentHTML('beforeend','<svg id="curve" aria-label="Pitch over time" viewBox="0 0 220 50" preserveAspectRatio="none"></svg>')
  function curve() {
    const values=pitchCurve({...n,fx},project.bpm)
    const lo=Math.min(0,...values.map(v=>v[1]))-.2,hi=Math.max(0,...values.map(v=>v[1]))+.2
    const y=p=>44-38*(p-lo)/(hi-lo)
    const points=values.map(([t,p])=>[4+212*t/(n.endTickExclusive-n.startTick),y(p)].join(',')).join(' ')
    $('curve').innerHTML='<path d="M0 '+y(0)+'h220" stroke="#42484d" stroke-dasharray="4 4"/><polyline points="'+points+'" stroke="#ffb377" fill="none" stroke-width="2"/>'
  }
  curve()
}
function syncStrum() {
  const t=project.takes[take]
  if (t.pattern==='strum') {steps=t.steps;spread=t.spread}
}
function drawSteps() {
  $('steps').replaceChildren()
  $('preset').value=Object.keys(presets).find(k=>presets[k]===steps)??'Custom'
  $('spread').value=spread; $('ticks').textContent=spread+' ticks'
  const t=project.takes[take]
  const editing=t.pattern==='strum'
  $('apply').textContent=editing?'Apply pattern':'New strum take'
  $('apply').disabled=editing && steps===t.steps && spread===t.spread
  for (let j=0;j<16;j++) {
    const b=document.createElement('button')
    const symbol=steps[j]
    b.dataset.hit=symbol
    b.title='Step '+(j+1)+' · Click to cycle down, up, mute, rest'
    b.innerHTML='<i>'+([1+Math.floor(j/4),'e','&','a'][j%4])+'</i>'+({d:'↓',u:'↑',x:'×','-':'·'})[symbol]
    b.onclick=()=>{
      const next='dux-'[('dux-'.indexOf(symbol)+1)%4]
      steps=steps.slice(0,j)+next+steps.slice(j+1)
      drawSteps()
      status('Pattern draft · '+$('apply').textContent+' to hear changes')
    }
    $('steps').append(b)
  }
}
function draw() {
  guitarDraft?.save({project,take})
  $('acOpen').textContent=project.acoustic ? 'Acoustic · '+project.acoustic.name : 'Acoustic rhythm'
  $('undo').disabled=!past.length; $('redo').disabled=!future.length
  $('tempo').value=project.bpm
  $('title').textContent=project.section+' · '+project.key
  $('title').title=project.intent
  $('tuning').textContent=project.tuning.map(p=>names[p%12]).join('  ')+'  /  24 frets'
  $('takes').replaceChildren()
  for (const [k,t] of Object.entries(project.takes)) {
    const b=document.createElement('button')
    b.classList.toggle('active',k===take)
    b.title=t.pattern+' · '+t.tone
    const levels=Array(16).fill(0)
    for (const n of parts[k]) levels[Math.floor((n.startTick%bar)/240)]+=n.velocity
    const max=Math.max(...levels)
    b.innerHTML='<svg width="46" height="18" viewBox="0 0 48 18">'+levels.map((v,i)=>{
      const h=2+Math.round(16*v/max)
      return '<rect x="'+i*3+'" y="'+(18-h)/2+'" width="2" height="'+h+'" fill="currentColor"/>'
    }).join('')+'</svg>'
    b.append(k)
    b.onclick=()=>{
      stop(); take=k; notes=parts[k]; guitarDraft?.save({project,take}); syncStrum(); go(activeBar())
      status(t.pattern+' · '+t.tone)
    }
    $('takes').append(b)
  }
  $('bars').replaceChildren()
  project.bars.forEach((name,i)=>{
    const b=document.createElement('button')
    b.innerHTML='<i>'+pad(i+1)+'</i>'
    b.append(name)
    b.onclick=()=>go(i)
    $('bars').append(b)
  })
  for (const k of ['move','listen','add']) $(k).classList.toggle('active',mode===k)
  drawNeck(); drawTab(); drawNote(); drawSteps(); paint(cursor)
}
function download(name,data,type) {
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([data],{type}))
  link.download=name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
globalThis.forgeBand?.('#save',()=>({editor:'guitar',project,take,midi:guitarMidi(notes,project.bpm,endTick())}))
$('save').onclick=()=>download(project.section+'.json',JSON.stringify(project,null,2),'application/json')
$('export').onclick=()=>download(project.section+'-'+take+'.mid',guitarMidi(notes,project.bpm,endTick()),'audio/midi')
$('open').onclick=()=>$('file').click()
$('file').onchange=async()=>{
  const file=$('file').files[0]
  if (!file) return
  $('file').value=''
  try {
    const data=JSON.parse(await file.text())
    const q=data.project??data
    const chosen=data.project?data.take:Object.keys(q.takes)[0]
    check(Object.hasOwn(composeGuitars(q),chosen),'Missing take')
    if (q.acoustic!==undefined) acousticPlan(q)
    past.push(snapshot()); future.length=0
    restore({project:q,take:chosen,cursor:0,page:0})
    status('Opened '+file.name)
  } catch(e) {status(e.message,true)}
}
$('play').onclick=play
$('back').onclick=()=>go(0)
$('loop').onclick=()=>{
  stop(); looping=!looping
  $('loop').classList.toggle('active',looping)
  status(looping?'Looping current bar':'Play from current bar to end')
}
$('reset').onclick=()=>commit(q=>delete q.takes[take].edits[activeBar()+1])
$('prev').onclick=()=>go(page-2)
$('next').onclick=()=>go(page+2)
$('tempo').onchange=()=>commit(q=>q.bpm=$('tempo').valueAsNumber,take,n=>n.startTick===selected?.startTick && n.string===selected.string)
$('undo').onclick=()=>historyMove(past,future)
$('redo').onclick=()=>historyMove(future,past)
$('hear').onclick=()=>audition(selected)
$('delete').onclick=remove
for (const k of ['move','listen','add']) $(k).onclick=()=>{ mode=k;draw() }
for (const k of [...Object.keys(presets),'Custom']) $('preset').add(new Option(k,k))
$('preset').lastChild.disabled=true
$('preset').onchange=()=>{steps=presets[$('preset').value];drawSteps()}
$('spread').oninput=()=>{spread=Number($('spread').value);drawSteps()}
function newTake(pattern) {
  stop()
  $('pattern').value=pattern
  $('name').value=pattern+'-'+(Object.keys(parts).length+1)
  $('create').showModal()
}
$('new').onclick=()=>newTake('arpeggio')
$('cancel').onclick=()=>$('create').close()
$('form').onsubmit=e=>{
  e.preventDefault()
  const k=$('name').value, pattern=$('pattern').value
  $('create').close()
  if (commit(q=>{
    check(!Object.hasOwn(q.takes,k),'Choose a unique name')
    q.takes[k]={pattern,tone:$('tone').value,...(pattern==='strum'?{steps,spread}:{})}
  },k)) go(activeBar())
}
$('apply').onclick=()=>{
  if (project.takes[take].pattern!=='strum') return newTake('strum')
  if (commit(q=>Object.assign(q.takes[take],{steps,spread}))) {
    status('Strum updated · Hand-edited bars are preserved. Use Reset bar to follow the pattern.')
    go(activeBar()); play()
  }
}
document.addEventListener('keydown',e=>{
  if ($('acoustics').open || $('setup').open || $('create').open || e.target.matches('input,select,textarea')) return
  if (e.code==='Space') { e.preventDefault(); play() }
  if (['Backspace','Delete'].includes(e.key)) {e.preventDefault();remove()}
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase()==='z') {
    e.preventDefault(); $(e.shiftKey?'redo':'undo').click()
  }
})
const grips={
  C:'x32010',Cm:'x35543',Cmaj7:'x32000',Csus4:'x33011',D:'xx0232',Dm:'xx0231',D7:'xx0212',
  Dsus4:'xx0233',E:'022100',Em:'022000',E7:'020100',Em7:'022030',F:'133211',Fmaj7:'xx3210',
  'F#m':'244222',G:'320003',G7:'320001',Gm:'355333',A:'x02220',Am:'x02210',A7:'x02020',
  Am7:'x02010',Asus2:'x02200',Bb:'x13331',Bbmaj7:'x13231',B:'x24442',Bm:'x24432',B7:'x21202'
}
for (const k of Object.keys(grips)) {
  const button=document.createElement('button')
  button.type='button'; button.textContent=k
  button.onclick=()=>{
    const input=$('chords')
    input.value=[input.value.trim(),k].filter(Boolean).join(' | ')
    input.scrollLeft=input.scrollWidth
  }
  $('library').append(button)
}
$('project').onclick=()=>{stop(); $('warning').textContent=''; $('setup').showModal()}
$('dismiss').onclick=()=>$('setup').close()
$('start').onsubmit=e=>{
  e.preventDefault()
  try {
    const bars=$('chords').value.trim().split(/(?:\s*\|\s*|\s+)/)
    const shapes=Object.fromEntries(bars.map(k=>{
      check(Object.hasOwn(grips,k),'Unknown shape “'+k+'”')
      return [k,[...grips[k]].map(x=>x==='x'?null:Number(x))]
    }))
    const q={...structuredClone(demo),section:$('section').value,key:$('key').value,bpm:$('bpm').valueAsNumber,
      feel:'Straight',intent:'Explore the progression',bars,shapes,restTicks:0}
    delete q.takes.answer.edits
    composeGuitars(q)
    past.push(snapshot()); future.length=0
    restore({project:q,take:'sweep',cursor:0,page:0})
    $('setup').close()
    status('New project · Undo to return to the previous project')
  } catch(e) { $('warning').textContent=e.message }
}
parts=composeGuitars(project); notes=parts[take]; selected=notes[0]
syncStrum()
draw()
status('Select a tab note, then click a fret to move it. Click empty tab space to add.')

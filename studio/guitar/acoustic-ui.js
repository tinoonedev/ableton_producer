// The browser plays installed previews or the local test reel. No Kontakt emulation.
let acPlayer, acRow, acDraft
const acMessage=msg=>$('acMessage').textContent=msg
function acStop() {
  acPlayer?.pause()
  acPlayer=null
}
async function acListen(path,seconds) {
  acStop()
  const audio=acPlayer=new Audio(path)
  if (seconds!==undefined) {
    audio.currentTime=seconds
    audio.ontimeupdate=()=>{ if (audio.currentTime>=seconds+4) audio.pause() }
  }
  acMessage(seconds===undefined?'Factory demo · independent of your chart':'Hybrid Test 03 · C to Am')
  try {await audio.play()} catch {
    if (audio===acPlayer) acMessage('Local audio unavailable here. Audition this snapshot in Kontakt.')
  }
}
function acButton(label,action) {
  const b=document.createElement('button')
  b.textContent=label
  b.onclick=action
  return b
}
function acBars() {
  $('acChart').replaceChildren(...project.bars.map((name,i)=>{
    const label=document.createElement('label'), select=document.createElement('select')
    label.textContent=(i+1)+' · '+name
    select.add(new Option('Rest',''))
    for (const s of acRow.slots) if (!s.triple) select.add(new Option('MIDI '+s.midi,s.midi))
    select.value=acDraft.switches[i]??''
    select.onchange=()=>acDraft.switches[i]=select.value===''?null:Number(select.value)
    label.append(select)
    return label
  }))
}
function acShow(row,midi=36) {
  acStop()
  acMessage(row?'':'No matching snapshots')
  $('acDetail').hidden=!row
  if (!row) return
  acRow=row
  const {bank,name,slots,role}=row
  const blocked=['triple','compound'].includes(role)
  acDraft={bank,name,switches:project.bars.map(()=>midi)}
  $('acName').textContent=name+' · '+role
  $('acGesture').textContent=row.gesture
  $('acTone').textContent=row.preview+' · side '+row.side+'% · sound ID '+row.sound+' · wheel '+row.wheel
  $('acHelp').textContent=blocked?'Alternate meter · audition in Live only':
    'Numbers after # are internal pattern IDs. CC1 blends voicings. Pitch wheel shapes accents.'
  $('acSlots').replaceChildren(...slots.map(s=>{
    const box=document.createElement('div')
    const b=acButton('MIDI '+s.midi+' · #'+s.id+(s.triple?' · 3/4':''),()=>{
      acDraft.switches.fill(s.midi)
      acBars()
    })
    b.disabled=blocked || s.triple
    box.append(b)
    if (s.seconds!==undefined) box.append(acButton('▶ '+s.cue,()=>acListen('artist/calibration/Hybrid Test 03.wav',s.seconds)))
    return box
  }))
  $('acApply').disabled=$('acExport').disabled=blocked
  if (blocked) $('acChart').replaceChildren()
  else acBars()
}
function acFilter(choice) {
  const bank=$('acBank').value, term=$('acSearch').value.trim().toLowerCase()
  const rows=acousticCatalogue.filter(p=>p.bank===bank &&
    (term.startsWith('#') ? p.slots.some(s=>'#'+s.id===term) :
      [p.name,p.role,p.preview].join(' ').toLowerCase().includes(term)))
  $('acPatch').replaceChildren(...rows.map(p=>new Option(p.name,p.name)))
  if (choice) $('acPatch').value=choice.name
  acShow(rows.find(p=>p.name===$('acPatch').value),choice?.midi)
}
function acChoose(choice) {
  $('acBank').value=choice.bank
  $('acSearch').value=''
  acFilter(choice)
}
for (const [key,b] of Object.entries(acousticBank)) $('acBank').add(new Option(b.instrument,key))
$('acBank').onchange=()=>{$('acSearch').value=''; acFilter()}
$('acSearch').oninput=()=>acFilter()
$('acPatch').onchange=()=>acFilter({name:$('acPatch').value})
$('acOpen').onclick=()=>{
  stop()
  const {gesture,options}=acousticShortlist(project)
  $('acIdea').textContent='Dante · '+gesture
  $('acPicks').replaceChildren(...options.map(o=>acButton(o.bank+' · '+o.name+' / '+o.midi,()=>acChoose(o))))
  acChoose(project.acoustic??options[0])
  if (project.acoustic) {acDraft=structuredClone(project.acoustic); acBars()}
  $('acoustics').showModal()
}
$('acHear').onclick=()=>{
  acListen('artist/guitar-previews/'+acRow.bank+'/'+encodeURIComponent(acRow.name)+'.nksn.ogg')
}
$('acStop').onclick=acStop
$('acoustics').onclose=acStop
$('acClose').onclick=()=>$('acoustics').close()
$('acApply').onclick=()=>{
  try {
    acousticPlan({...project,acoustic:acDraft})
    if (commit(q=>q.acoustic=structuredClone(acDraft))) $('acoustics').close()
  } catch(e) {acMessage(e.message)}
}
$('acExport').onclick=()=>{
  try {
    const plan=acousticPlan({...project,acoustic:acDraft})
    download(project.section+'-'+acRow.bank+'-'+acRow.name+'.mid',guitarMidi(plan.notes,project.bpm,plan.endTickExclusive),'audio/midi')
    acMessage('Exported the current draft. Choose Keep in project, then Save to recall it.')
  } catch(e) {acMessage(e.message)}
}

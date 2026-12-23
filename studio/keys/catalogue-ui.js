const criteria = ['density','register','mood','feel','genre','vocal']
const remainingRest = ()=>Math.max(0,current().end-part.end+(q.restTicks??0))
function element(type,text) {
  const node = document.createElement(type)
  node.textContent = text
  return node
}
function action(text,fn) {
  const button = element('button',text)
  button.onclick = fn
  return button
}
function showBank() {
  const s = section(), bank = q.catalogue??[]
  const plan = motionPlan(s)
  $('plan').textContent = 'Try in Scaler · '+plan.tryInScaler.join(' / ')+' — '+plan.question
  $('capture').disabled = !s.useScaler
  for (const key of criteria) {
    if (key==='vocal') $(key).checked = !!s.brief?.vocal
    else $(key).value = s.brief?.[key]??''
  }
  const query = $('search').value.toLowerCase().trim()
  const ranked = shortlist(bank,s,s.brief,remainingRest()).filter(r=>
    [r.name,r.family,r.mood,r.feel,r.genre,r.listening].join(' ').toLowerCase().includes(query))
  const matches = ranked.filter(r=>r.compatible)
  $('bankTitle').textContent = 'Performance catalogue · '+matches.length+' fit this section / '+bank.length+' saved'
  const cards = $('cards')
  cards.replaceChildren()
  if (!ranked.length) cards.append(element('small','Add isolated MIDI files for this section or clear search.'))
  const list = query?ranked:matches
  for (const r of list) {
    const item = bank[r.index], m = r.stats
    const card = document.createElement('article')
    const top = document.createElement('div')
    top.className = 'row'
    const name = element('strong',r.name)
    name.className = 'grow'
    top.append(name)
    if (r.compatible) {
      top.append(action('▶ Preview',()=>{
        const candidate = applyEntry(s,item,remainingRest())
        play(false,composeKeys({bpm:q.bpm,sections:[candidate]}).notes)
        report('Preview · '+item.name+' · active part unchanged')
      }),action('Use copy',()=>update(()=>{ q.sections[index]=applyEntry(s,item,remainingRest()) })))
    } else top.append(element('small',r.reason+' · re-export for this chart'))
    card.append(top,element('small',[r.family,r.mood,r.genre,r.feel].filter(Boolean).join(' · ')),
      element('small',[m.attacksPerBar+' attacks/bar',m.offbeatPct+'% off beat','MIDI '+m.range.join('–'),
        m.maxVoices+' voices max',m.silencePct+'% silent',rounded(m.longestGap/960)+' beats longest gap'].join(' · ')))
    if (r.why.length) card.append(element('small','Matches · '+r.why.join(' / ')))
    if (r.listening) card.append(element('small','Listening note · '+r.listening))
    const form = document.createElement('details')
    form.append(element('summary','Tags and listening notes'))
    const fields = document.createElement('div')
    fields.className = 'row'
    const values = {}
    for (const field of ['name','family','mood','feel','genre','listening']) {
      const label = element('label',field.toUpperCase())
      label.className = 'grow'
      const input = values[field] = document.createElement('input')
      input.value = item[field]
      label.append(input)
      fields.append(label)
    }
    form.append(fields,action('Save tags',()=>update(()=>{
      const tags = Object.fromEntries(Object.entries(values).map(([k,v])=>[k,v.value]))
      bank[r.index] = entryFor(item,item.take,tags)
    })),action('Remove from catalogue',()=>update(()=>bank.splice(r.index,1))))
    card.append(form)
    cards.append(card)
  }
  if (!query && bank.length>matches.length)
    cards.append(element('small','Search by name or tag to see takes from other charts.'))
}
function bindBank() {
  for (const [family,groups] of Object.entries(expressionGroups)) {
    $('factory').append(element('h3',family),element('small',
      Object.entries(groups).map(([name,n])=>name+' ('+n+')').join(' · ')))
  }
  for (const key of criteria) $(key).onchange = ()=>update(()=>{
    const brief = section().brief ??= {}
    brief[key] = key==='vocal'?$(key).checked:$(key).value.trim()
  })
  $('search').oninput = showBank
  $('saveBank').onclick = ()=>save('keys-catalogue.json',JSON.stringify({version:1,entries:q.catalogue??[]},null,2))
  $('capture').onclick = ()=>update(()=>{
    const s = section()
    q.catalogue = mergeEntries(q.catalogue??[],[entryFor(s,s.scaler)])
  })
  $('batch').onclick = ()=>$('batchFiles').click()
  $('openBank').onclick = ()=>$('bankFile').click()
  async function ingest(e) {
    const files = Array.from(e.target.files)
    e.target.value = ''
    const target = section(), rest = remainingRest(), incoming = [], errors = []
    for (const file of files) {
      try {
        if (file.size>16*1024*1024) throw Error('File exceeds 16 MiB')
        if (e.target.id==='bankFile') {
          const data = JSON.parse(await file.text())
          if (data.version!==1) throw Error('Expected a version 1 catalogue')
          incoming.push(...mergeEntries([],data.entries))
        } else {
          const take = readPerformance(new Uint8Array(await file.arrayBuffer()),target.bars,rest)
          incoming.push(entryFor(target,{...take,file:file.name}))
        }
      } catch (error) { errors.push(file.name+' · '+error.message) }
    }
    if (target!==section()) return report('Section changed. Import again.')
    const before = q.catalogue?.length??0
    if (incoming.length) update(()=>{
      q.catalogue = mergeEntries(q.catalogue??[],incoming)
      $('search').value = ''
    })
    $('bankStatus').textContent = ['Added '+((q.catalogue?.length??0)-before)+' unique takes',...errors].join(' / ')
  }
  $('bankFile').onchange = $('batchFiles').onchange = ingest
}

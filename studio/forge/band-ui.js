// Render in a shadow root so the six editor layouts keep their own controls.
window.forgeBand = (anchor,capture)=>{
  const base = location.pathname.split('/').slice(0,2).join('/')+'/band'
  const button = document.createElement('button')
  button.type='button'
  button.textContent='Band library'
  button.id='forgeBand'
  button.style.cssText='white-space:nowrap;padding:8px 12px;border-radius:7px;background:#203c36;color:#bcf5de;border:1px solid #50746a;cursor:pointer;font:600 13px system-ui'
  document.querySelector(anchor).after(button)
  const host=document.createElement('div')
  document.body.append(host)
  const root=host.attachShadow({mode:'open'})
  root.innerHTML=`
    <style>
      dialog{width:min(620px,85vw);color:#f3f4ec;background:#16201f;border:1px solid #47665d;
        border-radius:16px;padding:24px;font:14px/1.5 system-ui;color-scheme:dark}
      dialog::backdrop{background:#0009}
      h2{margin:0;font-size:22px}p,small{color:#bdd0c9}button,input{font:inherit;padding:8px;border-radius:6px;border:1px solid #527068}
      input{color:inherit;background:#101615;width:100%;box-sizing:border-box}button{cursor:pointer}
      form,article,header{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
      form{align-items:end}label,section,h2{flex:1;min-width:135px}
      article{padding:14px 0;border-bottom:1px solid #344844}a{color:#a4e9d1}
      pre{flex-basis:100%;max-height:210px;overflow:auto;white-space:pre-wrap;font:13px/1.6 ui-monospace,monospace;color:#d0e7de}
      strong{display:block;overflow-wrap:anywhere}output{display:block;padding:12px 0;color:#f2d399}
      button{color:#caf4e5;background:#203c36}form button{background:#acf1ce;color:#152320;font-weight:600}
    </style>
    <dialog aria-label="Band library">
      <header><h2>Band library</h2><button id="refresh">Refresh</button><button id="close">Close</button></header>
      <p>Rehearsal passes and generated parts appear here automatically. Review a take or share an extra editor draft.</p>
      <form>
        <label>Song ID<input name="song" list="songs" placeholder="song-id" required maxlength="80" pattern="[a-z0-9][a-z0-9_\\-]{0,79}"></label>
        <datalist id="songs"></datalist>
        <label>Take name<input name="label" required maxlength="100" placeholder="Verse · late entry"></label>
        <button>Share take</button>
      </form>
      <output role="status"></output><div id="takes"></div>
    </dialog>`
  const find = selector=>root.querySelector(selector)
  const dialog=find('dialog'), form=find('form'), message=find('output')
  const song=form.elements.song
  dialog.onkeydown=event=>event.stopPropagation()
  find('#close').onclick=()=>dialog.close()
  let rows=[]
  function display(){
    const matches=rows.filter(row=>!song.value || row.song===song.value)
    const target=find('#takes')
    target.replaceChildren()
    if (!matches.length) target.textContent='No proposals yet.'
    for (const row of matches) {
      const item=document.createElement('article')
      const text=document.createElement('section')
      const title=document.createElement('strong')
      title.textContent=row.label
      const detail=document.createElement('small')
      detail.textContent=[row.song,row.revision,row.role,row.editor===row.role?'':row.editor,row.take,
        Number(row.bpm.toFixed(2))+' BPM start'].filter(Boolean).join(' · ')
      text.append(title,detail)
      const review=document.createElement('button')
      review.textContent='Review'
      review.onclick=async()=>{
        const current=item.querySelector('pre')
        if (current) { current.remove();review.textContent='Review';return }
        const part=document.createElement('pre')
        item.append(part)
        review.textContent='Hide'
        part.textContent='Reading notes…'
        try {
          const read=async file=>{
            const response=await fetch([base,row.song,row.revision,file].join('/'))
            if (!response.ok) throw Error()
            return response.json()
          }
          const clip=await read('notes.json')
          const lines=[clip.ppq+' PPQ · end tick '+clip.endTick]
          if (row.editor==='rehearsal') {
            const {exchange}=await read('project.json')
            for(const [from,to,tick,line] of exchange) lines.push(tick+' · '+from+' → '+to+' · '+line)
          }
          const events=clip.tracks.flatMap(t=>t.notes).sort((a,b)=>a.tick-b.tick)
          lines.push(events.length?'Start → release · pitch · velocity':'Rest for the full passage')
          for (const n of events) lines.push(n.tick+' → '+(n.tick+n.duration)+' · '+n.pitch+' · '+n.velocity)
          part.textContent=lines.join('\n')
        }catch{part.textContent='Could not read this revision. Refresh the library.'}
      }
      item.append(text,review)
      for(const [file,name] of [['part.mid','MIDI'],['project.json','Project'],['notes.json','Notes']]){
        const link=document.createElement('a')
        link.textContent=name
        link.href=[base,row.song,row.revision,file].join('/')
        link.download=[row.song,row.revision,row.role,file].join('-')
        item.append(link)
      }
      target.append(item)
    }
  }
  async function refresh(){
    try {
      const response=await fetch(base)
      if (!response.ok) throw Error()
      rows=await response.json()
      find('#songs').replaceChildren(...Array.from(new Set(rows.map(r=>r.song)),name=>new Option(name,name)))
      display()
    } catch {message.textContent='Library unavailable. Reopen through the launcher and check the saved revisions.'}
  }
  window.addEventListener('focus',()=>{
    if (dialog.open && !find('pre')) refresh()
  })
  song.oninput=display
  button.onclick=()=>{message.textContent='';dialog.showModal();refresh()}
  find('#refresh').onclick=()=>{message.textContent='';refresh()}
  form.onsubmit=async event=>{
    event.preventDefault()
    const submit=find('form button')
    submit.disabled=true
    try{
      const {midi,...part}=capture()
      let bytes=''
      for(let i=0;i<midi.length;i+=16384) bytes+=String.fromCharCode(...midi.slice(i,i+16384))
      const response=await fetch(base,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...part,song:song.value,label:form.elements.label.value,midi:btoa(bytes)})})
      if(!response.ok) throw Error('Check the song ID, take name and project, then refresh before retrying.')
      const row=await response.json()
      message.textContent='Shared '+row.song+' · '+row.revision+' · '+row.role
      await refresh()
    }catch(error){message.textContent=error.message}
    finally{submit.disabled=false}
  }
}

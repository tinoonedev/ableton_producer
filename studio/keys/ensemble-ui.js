function bindEnsemble(){
  let song={format:'ensemble-1',title:'Afterimage · variations',bpm:102,seed:17,motif:[69,72,76,74],restTicks:240,
    sections:[
      {id:'intro',bars:4,meter:'4/4',chords:'Dm9 | Bbmaj7 | Fmaj7/A | G6',layers:[
        {profile:'rhodes',top:[77,77,77,76],energy:38},{profile:'texture',energy:20,shape:'minimal',octave:-1}]},
      {id:'turn',bars:2,meter:'7/8',chords:'Gm9@4 A7b9@3 | Dm9',layers:[
        {profile:'rhodes',motion:'euclidean'},{profile:'monark',motion:'omit'}]}]}
  const ensembleDraft=globalThis.forgeStorage?.draft('keysforge.ensemble.v1',song,arrange)
  if (ensembleDraft) song=ensembleDraft.current
  let si=0,li=0,mix,ctx,playing,offset=0,started=0,returns=[]
  globalThis.forgeBand?.('#ensembleTab',()=>$('ensemble').hidden
    ? {editor:'keys',project:q,midi:pitchedTrack(part.notes,{endTickExclusive:part.end,tempoMap:[{bpm:q.bpm}]})}
    : {editor:'ensemble',project:song,midi:ensembleMidi(mix)})
  const undo=[],sec=()=>song.sections[si],layer=()=>sec().layers[li]
  const lane=()=>mix.lanes.find(l=>l.section===si&&l.layer===li)
  const length=()=>sec().bars*meterTicks(sec().meter)
  const status=message=>$('mixStatus').textContent=message
  const label=k=>'mix'+k[0].toUpperCase()+k.slice(1)
  const csv=s=>s.trim()?s.split(',').map(x=>x.trim()?Number(x):NaN):[]
  const rows=id=>$(id).value.trim().split(/\n/).filter(x=>x.trim()).map(x=>
    x.split(',').map(v=>['bend','pressure'].includes(v.trim())?v.trim():v.trim()?Number(v):NaN))
  const displayRows=data=>data.map(r=>r.join(', ')).join('\n')
  const localRows=()=>lane().notes.map(n=>[n.startTick-mix.sections[si].start,n.endTickExclusive-mix.sections[si].start,n.pitch,n.velocity])
  const project={title:'',bpm:100,seed:17,restTicks:0,motif:[]}
  const segment={id:'',bars:4,meter:'4/4',chords:'C'}
  const player={transfer:'groove',ornament:'none',profile:'piano',sound:'',motion:'native',interaction:'free',shape:'close',roll:'up',energy:55,
    touch:8,left:false,walk:false,top:[],octave:0,cycle:7,pulses:3,mute:false,solo:false}
  const fields=[[project,()=>song],[segment,sec],[player,layer]]
  for(const [k,values] of Object.entries({profile:Object.keys(profiles),interaction:interactions,shape:shapes,motion:motions}))
    for(const value of values) $(label(k)).add(new Option(value,value))
  for(const name of Object.keys(characters)) $('character').add(new Option(name,name))
  $('addCharacter').onclick=()=>change(()=>{
    li=sec().layers.push({...characters[$('character').value]})-1
  })
  let access,port,midiTimer
  const held=new Set()
  function stopPort(){
    clearInterval(midiTimer)
    if(!port) return
    try{
      port.clear()
      for(const pitch of held) port.send([128,pitch,0])
      for(const event of laneSentResets) port.send(event)
      $('portStatus').textContent='Stopped'
    }catch(err){$('portStatus').textContent=err.message}
    held.clear()
    port=null
  }
  let laneSentResets=[]
  $('ports').onclick=async()=>{
    try{
      ensure(navigator.requestMIDIAccess,'Web MIDI unavailable. Use Layer MIDI instead.')
      access=await navigator.requestMIDIAccess({sysex:false})
      $('outPort').replaceChildren(new Option('Choose a bus',''),...Array.from(access.outputs.values(),o=>new Option(o.name,o.id)))
      $('portStatus').textContent=access.outputs.size+' outputs'
    }catch(e){$('portStatus').textContent=e.message}
  }
  $('sendKeys').onclick=()=>{
    halt()
    const events=liveEvents(mix,lane())
    port=access?.outputs.get($('outPort').value)
    if(!port||!events.length){port=null;$('portStatus').textContent='Choose an available output and a sounding layer.';return}
    laneSentResets=controls(layer(),length()).filter(([at])=>at===length()).map(([, ...data])=>data)
    const origin=performance.now()+80
    let cursor=0
    $('portStatus').textContent='Playing '+lane().sound+' · '+port.name
    midiTimer=setInterval(()=>{
      try{
        const now=performance.now()-origin
        while(cursor<events.length&&events[cursor][0]<=now+100){
          const [ms,data]=events[cursor++]
          if(data[0]===144) held.add(data[1])
          port.send(data,origin+ms)
        }
        if(now>events.at(-1)[0]+50) stopPort()
      }catch(e){stopPort();$('portStatus').textContent=e.message}
    },20)
  }
  $('stopKeys').onclick=stopPort
  window.addEventListener('pagehide',stopPort)
  function halt(){
    stopPort()
    if(playing){playing.stop();playing=null}
    ctx?.close()
    ctx=null
    offset=0
  }
  function change(fn){
    const prev=structuredClone({song,si,li})
    try{
      fn()
      mix=arrange(song)
      undo.push(prev)
      if(undo.length>32) undo.shift()
      refreshMix()
    }catch(e){
      ;({song,si,li}=prev)
      refreshMix()
      status(e.message)
    }
  }
  for(const [defaults,target] of fields) for(const [k,v] of Object.entries(defaults)){
    const input=$(label(k))
    input.onchange=()=>change(()=>{
      target()[k]=Array.isArray(v)?csv(input.value):typeof v==='number'?input.valueAsNumber:typeof v==='boolean'?input.checked:input.value
      if(k==='profile') delete layer().sound
    })
  }
  function plot(){
    const canvas=$('mixRollView'),g=canvas.getContext('2d')
    const w=canvas.clientWidth,h=canvas.clientHeight
    canvas.width=w*2
    canvas.height=h*2
    g.scale(2,2)
    const x=t=>t*w/length()
    g.fillStyle='#344541'
    for(let i=0;i<sec().bars;i++) g.fillRect(w*i/sec().bars,0,1,h)
    g.fillStyle='#abbeb8'
    for(const c of harmony(sec())) if(x(c.end-c.start)>34) g.fillText(c.symbol,x(c.start)+5,16)
    g.fillStyle='#813f463d'
    for(const [a,b] of sec().band?.vocal??[]) g.fillRect(x(a),20,x(b-a),h-20)
    for(const l of mix.lanes.filter(l=>l.section===si&&(!l.muted||l.layer===li)).sort((a,b)=>(a.layer===li)-(b.layer===li))){
      g.fillStyle=l.layer===li?'#ffc675':'#94e2cb'
      g.globalAlpha=l.muted?.3:.9
      for(const n of l.notes) g.fillRect(x(n.startTick-mix.sections[si].start),21+(108-n.pitch)*(h-27)/87,Math.max(1,x(n.endTickExclusive-n.startTick)-1),4)
    }
  }
  function tabs(id,list,selected,choose){
    $(id).replaceChildren(...list.map((text,i)=>{
      const button=action(text,()=>{choose(i);refreshMix()})
      if(i===selected) button.className='active'
      return button
    }))
  }
  function shelf(){
    const query=$('shelfSearch').value.toLowerCase()
    const items=(song.shelf??[]).map((r,i)=>({r,i})).filter(({r})=>JSON.stringify([r.name,r.sound,r.section,r.chords]).toLowerCase().includes(query))
    items.sort((a,b)=>b.r.stars-a.r.stars)
    $('shelfItems').replaceChildren(...items.map(({r,i})=>new Option(r.stars+'★ '+r.name+' · '+r.sound+' · '+r.section,i)))
  }
  let proposal
  function refreshMix(){
    proposal=null
    $('playerReport').textContent=''
    $('playerBrief').textContent=sec().band?.vocal?.length?'Does the answer leave the next vocal entrance clear?':'Compare a held pair with a moving line and a silent layer. Import vocal phrases for timed replies.'
    halt()
    mix=arrange(song)
    tabs('mixSections',song.sections.map(s=>s.id+' · '+(s.meter??'4/4')),si,i=>{si=i;li=0})
    tabs('mixLayers',sec().layers.map((l,i)=>(i+1)+' '+(l.sound||profiles[l.profile][0])+(l.mute?' · M':'')+(l.solo?' · S':'')+(l.fixed?' · fixed':'')),li,i=>li=i)
    for(const [defaults,target] of fields) for(const [k,v] of Object.entries(defaults)){
      const input=$(label(k)),value=target()[k]??v
      if(typeof v==='boolean') input.checked=value
      else input.value=Array.isArray(v)?value.join(', '):value
      input.disabled=defaults===player&&!!layer().fixed&&!['mute','solo','sound'].includes(k)
    }
    $('mixSound').placeholder=lane().sound
    $('mixSeedNext').disabled=!!layer().fixed
    $('restoreNotes').disabled=!layer().original
    $('freezeLayer').textContent=layer().fixed?'Unfreeze':'Freeze notes'
    $('mixCC').value=displayRows(layer().controls??[])
    $('mixNotes').value=displayRows(localRows())
    $('mixInfo').textContent=lane().notes.length+' notes · '+(lane().muted?'muted':lane().sound)
    $('mixSummary').textContent=length()+' ticks per section · '+(mix.end*60/960/song.bpm).toFixed(1)+' s total'
    $('bandInfo').textContent=Object.entries({...sec().band,scaler:layer().source??[]}).map(([k,v])=>k+' '+v.length).join(' · ')
    status(mix.warnings.join(' / '))
    plot()
    shelf()
    ensembleDraft?.save(song)
  }
  $('ensembleTab').onclick=()=>{
    stop()
    $('classic').hidden=true
    $('ensemble').hidden=false
    $('classicTab').className=''
    $('ensembleTab').className='active'
    refreshMix()
  }
  $('classicTab').onclick=()=>{
    halt()
    $('classic').hidden=false
    $('ensemble').hidden=true
    $('classicTab').className='active'
    $('ensembleTab').className=''
    draw()
  }
  window.addEventListener('resize',()=>{if(!$('ensemble').hidden)plot()})
  $('mixUndo').onclick=()=>{if(undo.length){({song,si,li}=undo.pop());refreshMix()}}
  $('bring').onclick=()=>change(()=>{song={...fromChart(q),shelf:song.shelf??[]};si=li=0})
  $('mixAdd').onclick=()=>change(()=>{
    let n=1
    while(song.sections.some(s=>s.id==='part'+n)) n++
    song.sections.splice(si+1,0,{...structuredClone(sec()),id:'part'+n})
    si++
  })
  $('mixDelete').onclick=()=>change(()=>{song.sections.splice(si,1);si=li=0})
  $('addLayer').onclick=()=>change(()=>{li=sec().layers.push({profile:'piano'})-1})
  $('dropLayer').onclick=()=>change(()=>{sec().layers.splice(li,1);li=0})
  $('mixSeedNext').onclick=()=>change(()=>{layer().seed=((layer().seed??song.seed)+1)%2147483648})
  function freeze(data){
    if(layer().fixed&&!layer().original) Object.assign(layer(),{original:layer().fixed,originalChart:layer().chart,originalLength:layer().length,originalSound:lane().sound})
    Object.assign(layer(),{fixed:data,chart:sec().chords,length:length()})
  }
  $('freezeLayer').onclick=()=>change(()=>{
    if(layer().fixed){layer().original??=layer().fixed;layer().originalChart??=layer().chart;layer().originalLength??=layer().length;layer().originalSound??=lane().sound;delete layer().fixed;delete layer().sound}
    else freeze(localRows())
  })
  $('restoreNotes').onclick=()=>change(()=>{
    ensure(layer().originalChart===sec().chords&&layer().originalLength===length(),'Restore the original chart and length first')
    layer().sound=layer().originalSound
    freeze(layer().original)
  })
  $('applyNotes').onclick=()=>change(()=>freeze(rows('mixNotes')))
  $('applyCC').onclick=()=>change(()=>layer().controls=rows('mixCC'))
  $('pedal').onclick=()=>change(()=>{
    layer().controls=[...(layer().controls??[]).filter(r=>r[1]!==64),...harmony(sec()).flatMap(c=>[[c.start,64,127],[c.end-1,64,0]])]
  })
  $('swell').onclick=()=>change(()=>{
    const end=Math.min(length(),mix.end-(song.restTicks??0)-mix.sections[si].start)
    layer().controls=[...(layer().controls??[]).filter(r=>r[1]!==11),...Array.from({length:16},(_,i)=>[Math.floor(i*end/16),11,46+i*5])]
  })
  $('saveMix').onclick=()=>save('keys-ensemble.json',JSON.stringify(song,null,2))
  $('exportMix').onclick=()=>{try{save('ensemble.mid',ensembleMidi(mix))}catch(e){status(e.message)}}
  $('oneMidi').onclick=()=>save(sec().id+'-'+(li+1)+'.mid',ensembleMidi(mix,lane()))
  function inputFile(button,id,fn){
    $(button).onclick=()=>$(id).click()
    $(id).onchange=async e=>{
      const file=e.target.files[0],before=mix
      e.target.value=''
      if(!file) return
      try{
        ensure(file.size<=16*1024*1024,'File too large')
        const data=await file.arrayBuffer()
        ensure(before===mix,'Selection changed. Choose file again.')
        change(()=>fn(id==='bandFile'?new Uint8Array(data):JSON.parse(new TextDecoder().decode(data))))
      }catch(err){status(err.message)}
    }
  }
  inputFile('openMix','mixFile',data=>{song=data;si=li=0})
  function useSource(data){
    ensure(!layer().fixed,'Select a generated layer')
    layer().source=data
    layer().motion='scaler'
  }
  inputFile('bandLoad','bandFile',data=>{
    const role=$('bandRole').value
    const take=readPerformance(data,sec().bars,0,sec().meter,role!=='scaler')
    const notes=Object.values(take.edits).flatMap((list,i)=>list.map(([a,b,p,v])=>[i*meterTicks(sec().meter)+a,i*meterTicks(sec().meter)+b,p,v]))
    if(role==='scaler') useSource(notes)
    else (sec().band??={})[role]=notes
  })
  $('bankLoad').onclick=()=>change(()=>useSource(clip().map(n=>[n.startTick,n.endTickExclusive,n.pitch,n.velocity])))
  $('bandClear').onclick=()=>change(()=>{
    if($('bandRole').value==='scaler'){delete layer().source;layer().motion='native'}
    else delete sec().band?.[$('bandRole').value]
  })
  $('archiveLayer').onclick=()=>change(()=>{
    const stars=$('shelfStars').valueAsNumber
    ensure(whole(stars,0,5),'Use 0–5 stars')
    ;(song.shelf??=[]).push({name:$('shelfName').value||song.title,stars,sound:lane().sound,section:sec().id,
      profile:layer().profile,chords:sec().chords,meter:sec().meter,bars:sec().bars,bpm:song.bpm,notes:localRows(),controls:layer().controls??[]})
  })
  $('shelfSearch').oninput=shelf
  $('shelfSave').onclick=()=>save('keys-shelf.json',JSON.stringify(song.shelf??[]))
  inputFile('shelfOpen','shelfFile',items=>{song.shelf=[...song.shelf??[],...items]})
  for(const id of ['recallLayer','adaptLayer']) $(id).onclick=()=>change(()=>{
    const r=song.shelf?.[$('shelfItems').value]
    ensure(r&&r.bars===sec().bars&&r.meter===sec().meter,'Select a take with matching meter and length')
    li=sec().layers.push({profile:r.profile,sound:r.sound})-1
    if(id==='adaptLayer') useSource(r.notes)
    else{
      ensure(r.chords===sec().chords,'Harmony changed. Try Adapt rhythm.')
      layer().controls=structuredClone(r.controls)
      freeze(structuredClone(r.notes))
    }
  })
  for(const [id,setting] of Object.entries({
    proposalA:{interaction:'support',shape:'minimal',energy:36},
    proposalB:{interaction:'answer',motion:'motif',energy:60},
    proposalC:{motion:'omit',interaction:'withdraw',energy:28}
  })) $(id).onclick=()=>{
    try{
      const trial=structuredClone(song)
      const candidate={profile:layer().profile,...setting}
      if(!sec().band?.vocal?.length){
        if(id==='proposalB') candidate.interaction='free'
        if(id==='proposalC') Object.assign(candidate,{fixed:[],chart:sec().chords,length:length()})
      }
      trial.sections[si].layers[li]=candidate
      for(const l of trial.sections[si].layers) l.solo=false
      const result=arrange(trial)
      const rows=result.lanes.find(l=>l.section===si&&l.layer===li).notes
      proposal={...candidate,fixed:rows.map(n=>[n.startTick-result.sections[si].start,n.endTickExclusive-result.sections[si].start,n.pitch,n.velocity]),chart:sec().chords,length:length()}
      $('playerReport').textContent=id.slice(-1)+' · '+rows.length+' notes · '+(result.warnings.join(' / ')||'preview only')
      hear(false,result)
    }catch(e){status(e.message)}
  }
  $('keepProposal').onclick=()=>change(()=>{
    ensure(proposal,'Preview a proposal first')
    li=sec().layers.push({...proposal,mute:true})-1
  })
  function hear(full,previewMix=mix){
    halt()
    ctx=new AudioContext()
    const origin=ctx.currentTime+.08,seconds=60/song.bpm/960
    const start=full?0:mix.sections[si].start
    const lanes=previewMix.lanes.filter(l=>!l.muted&&(full||l.section===si))
    const master=ctx.createDynamicsCompressor()
    master.connect(ctx.destination)
    for(const l of lanes) for(const n of l.notes){
      const osc=ctx.createOscillator(),gain=ctx.createGain()
      const a=origin+(n.startTick-start)*seconds,b=origin+(n.endTickExclusive-start)*seconds
      const ramp=Math.min(.01,(b-a)/3)
      osc.type='triangle'
      osc.frequency.value=440*2**((n.pitch-69)/12)
      gain.gain.setValueAtTime(0,a).linearRampToValueAtTime(n.velocity/1900,a+ramp)
        .linearRampToValueAtTime(n.velocity/3800,b-ramp).linearRampToValueAtTime(0,b)
      osc.connect(gain).connect(master)
      osc.start(a)
      osc.stop(b)
    }
  }
  $('hearSection').onclick=()=>hear(false)
  $('hearMix').onclick=()=>hear(true)
  $('mixStop').onclick=halt
  function audition(r){
    if(playing){
      offset=(offset+ctx.currentTime-started)%r.buffer.duration
      playing.stop()
    }else{
      halt()
      ctx=new AudioContext({sampleRate:r.buffer.sampleRate})
    }
    const gain=ctx.createGain()
    gain.gain.value=r.gain
    playing=ctx.createBufferSource()
    playing.buffer=r.buffer
    playing.loop=true
    playing.connect(gain).connect(ctx.destination)
    started=ctx.currentTime
    playing.start(started,offset)
    $('returnInfo').textContent=r.name+' · '+(20*Math.log10(r.gain)).toFixed(2)+' dB · looping'
  }
  $('returns').onchange=async e=>{
    halt()
    const files=[...e.target.files]
    e.target.value=''
    $('returnChoices').replaceChildren()
    returns=[]
    try{
      ensure(files.length>=2&&files.length<=3&&files.every(f=>f.size<=128*1024*1024),'Choose 2–3 WAVs up to 128 MiB each')
      const decoder=new OfflineAudioContext(2,1,48000)
      for(const f of files){
        const buffer=await decoder.decodeAudioData(await f.arrayBuffer())
        ensure(!returns.length||buffer.length===returns[0].buffer.length&&buffer.numberOfChannels===returns[0].buffer.numberOfChannels,'Match duration and channels')
        let sum=0,peak=0
        for(let c=0;c<buffer.numberOfChannels;c++){
          const samples=buffer.getChannelData(c)
          for(const x of samples){sum+=x*x;peak=Math.max(peak,Math.abs(x))}
        }
        ensure(Number.isFinite(sum)&&sum>0&&peak<=1,'Silent or overloaded return')
        returns.push({buffer,peak,name:f.name,rms:Math.sqrt(sum/buffer.length/buffer.numberOfChannels)})
      }
      const level=Math.min(...returns.map(r=>Math.min(r.rms,.89*r.rms/r.peak)))
      for(const r of returns){
        r.gain=level/r.rms
        $('returnChoices').append(action('▶ '+r.name,()=>audition(r)))
      }
      $('returnChoices').append(action('Stop',halt))
      $('returnInfo').textContent='RMS matched · 48 kHz playback · verify alignment by ear'
    }catch(err){$('returnInfo').textContent=err.message}
  }
}
bindEnsemble()

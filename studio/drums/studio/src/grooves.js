// Patterns are independent copies. Their source arrangement is never modified.
const grooves=(()=>{
  const kinds=['Section','Kick','Snare','Hats','Fill','Transition'];
  function extract(s,kind='Section'){
    const end=kind==='Fill'||kind==='Transition';
    const bars=end?1:s.bars;
    const accepts=n=>end?n.bar===s.bars-1:
      kind==='Section'||family(n.voice)===kind.toLowerCase();
    const events=s.events.filter(accepts).map(n=>({...n,bar:end?0:n.bar}));
    if(!events.length)throw Error('No matching hits in this part.');
    return {...makeSection(kind==='Fill'?'Fill':s.type,bars,'pattern'),energy:s.energy,
      frozen:true,events,fill:'none'};
  }
  function metrics(part){
    const hits=part.events,avg=hits.reduce((t,n)=>t+n.velocity,0)/hits.length;
    return {hits:hits.length,perBar:rounded(hits.length/part.bars),meanVelocity:rounded(avg),
      energy:clamp(Math.round(avg*.55+hits.length/part.bars*1.8-12),0,100)};
  }
  function capture(s,cfg,meta,id){
    const kind=meta.kind||'Section';
    const part=extract(s,kind),m=metrics(part);
    return {id,title:meta.title,collection:meta.collection||'My grooves',tags:meta.tags||'',
      kind,genre:meta.genre||cfg.genre,feel:meta.feel||s.feel?.profile?.name||'',
      energy:meta.energy??m.energy,rating:0,favourite:false,approved:false,
      kit:meta.kit||'',origin:meta.origin||'',cfg:structuredClone(cfg),part};
  }
  function readMidi(bytes,cfg,meta,id){
    const f=parseSMF(bytes);
    const pairs=new Set(f.notes.map(n=>n.track+'/'+n.ch));
    if(pairs.size!==1)throw Error('Multiple tracks or channels with notes. Isolate drums in Groove analyser.');
    if(f.tempos.length!==1)throw Error('Tempo changes. Review in Groove analyser.');
    const {track,ch}=f.notes[0];
    const r=analyse(f,{track,ch,mapping:cfg.mapping,maps:cfg.maps,name:meta.title});
    const bpm=f.explicitTempo?r.bpm:cfg.bpm;
    if(bpm<40||bpm>240)throw Error('Tempo outside 40–240 BPM.');
    const unknown=r.stats.filter(t=>!t.voice).map(t=>t.note);
    if(unknown.length)throw Error('Unassigned notes '+unknown.join(', ')+'. Check the source map.');
    const inferred=Object.keys(types).sort((a,b)=>b.length-a.length)
      .find(t=>meta.title.toLowerCase().includes(t.toLowerCase()));
    const part=importPart(r,meta.type||inferred||'Verse',id);
    const item=capture(part,{...cfg,bpm}, {...meta,kind:'Section'},id);
    item.importInfo={track,ch,cc:r.controllers.length,assumedTempo:!f.explicitTempo,assumedMeter:!f.explicitMeter,inferred:!meta.type};
    return item;
  }
  // Weighted overlap of per-bar onset frequencies, folded onto one 16-step bar.
  function fingerprint(s){
    const bins=Array(64).fill(0);
    for(const n of s.events){
      const offset=({kick:0,snare:16,hats:32,kit:48})[lane(n.voice)];
      bins[offset+Math.round(atTick(n)/240)%16]+=1/s.bars;
    }
    return bins;
  }
  function match(a,b){
    let shared=0,all=0;
    const groups=[];
    for(const [i,w] of [4,3,2,1].entries()){
      let x=0,y=0;
      for(let j=i*16;j<i*16+16;j++){
        x+=Math.min(a[j],b[j]);y+=Math.max(a[j],b[j]);
      }
      shared+=w*x;all+=w*y;
      if(y)groups.push({label:['Kick','Snare','Hats','Kit'][i],score:Math.round(100*x/y)});
    }
    return {score:all?Math.round(100*shared/all):0,groups};
  }
  function search(list,q={},similar=null){
    const normal=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    const words=normal(q.text||'').trim().split(/\s+/);
    const ref=similar&&fingerprint(similar.part);
    const rows=[];
    for(const x of list){
      if(similar?.id===x.id)continue;
      if(q.genre&&q.genre!==x.genre||q.kind&&q.kind!==x.kind||q.type&&q.type!==x.part.type)continue;
      if(q.collection&&q.collection!==x.collection||q.min&&x.cfg.bpm<q.min||q.max&&x.cfg.bpm>q.max)continue;
      if(q.energy&&q.energy!==(x.energy<40?'low':x.energy<70?'mid':'high'))continue;
      if(q.rating&&x.rating<q.rating||q.favourite&&!x.favourite||q.approved&&!x.approved)continue;
      const text=normal([x.title,x.kit,x.tags,x.origin,x.collection,x.feel,x.kind,x.part.type,genres[x.genre].name].join(' '));
      if(!words.every(w=>text.includes(w)))continue;
      rows.push({item:x,similarity:ref?match(ref,fingerprint(x.part)):null});
    }
    if(ref)rows.sort((a,b)=>b.similarity.score-a.similarity.score||b.item.rating-a.item.rating);
    return rows;
  }
  function borrow(s,item){
    if(s.frozen)throw Error('Unlock the destination section first.');
    const key=item.kind.toLowerCase();
    if(key==='fill'||key==='transition'){
      const last=s.bars-1;
      const events=s.events.filter(n=>n.bar!==last||n.voice==='kick'||protectedHit(s,n));
      let added=0;
      for(const src of item.part.events){
        if(src.bar!==item.part.bars-1||src.voice==='kick')continue;
        const n={...src,bar:last};
        if(protectedHit(s,n))continue;
        events.push(n);added++;
      }
      if(!added)throw Error('No unlocked ending strokes available.');
      return {...s,events:events.sort((a,b)=>a.bar-b.bar||atTick(a)-atTick(b)),
        borrowed:{...s.borrowed,ending:{id:item.id,title:item.title,bpm:item.cfg.bpm}}};
    }
    if(!['kick','snare','hats'].includes(key))throw Error('Choose a kick, snare or hats motif.');
    if(s.locks?.includes(key))throw Error('This drum family is locked.');
    const events=s.events.filter(n=>family(n.voice)!==key||protectedHit(s,n));
    for(let b=0;b<s.bars;b+=item.part.bars){
      for(const src of item.part.events){
        const n={...src,bar:b+src.bar};
        if(n.bar<s.bars&&family(n.voice)===key&&!protectedHit(s,n))events.push(n);
      }
    }
    return {...s,events:events.sort((a,b)=>a.bar-b.bar||atTick(a)-atTick(b)),
      locks:[...(s.locks||[]),key],borrowed:{...s.borrowed,[key]:{id:item.id,title:item.title,bpm:item.cfg.bpm}}};
  }
  function profile(items,name){
    const approved=items.filter(x=>x.approved);
    if(!approved.length)throw Error('Approve at least one visible groove first.');
    const rows=[];
    for(const item of approved){
      const bpm=item.cfg.bpm;
      for(const n of item.part.events){
        const t=atTick(n)+n.offset*960*bpm/60000;
        const i=Math.round(t/240),offsetMs=(t-i*240)*60000/(960*bpm);
        if(Math.abs(offsetMs)<=Math.min(30,5250/bpm)){
          rows.push({voice:n.voice,velocity:n.velocity,near:true,offsetMs,onBeat:i%4===0});
        }
      }
    }
    const result=learnFeel({rows,name,grid:16});
    result.source={grid:16,approvedPatterns:approved.length};
    return result;
  }
  // Deduplicate performances within a collection while keeping different names and kits.
  function signature(x){
    return JSON.stringify([x.collection,x.title,x.kind,x.part.type,x.part.bars,x.cfg.bpm,x.cfg.mapping,x.kit,x.cfg.maps,
      x.part.events.map(n=>[n.bar,atTick(n),n.voice,n.velocity,n.offset,n.stroke,n.lengthTicks,n.art])]);
  }
  function merge(old,added){
    const ids=new Map(old.map(x=>[x.id,signature(x)])),keys=new Set(ids.values());
    const fresh=[];
    for(const x of added){
      const sig=signature(x);
      if(ids.has(x.id)&&ids.get(x.id)!==sig)throw Error('Conflicting pattern identity. No changes written.');
      if(keys.has(sig))continue;
      ids.set(x.id,sig);keys.add(sig);fresh.push(x);
    }
    return {all:[...fresh,...old],count:fresh.length};
  }
  return {lane,kinds,capture,extract,metrics,readMidi,search,borrow,profile,merge};
})();

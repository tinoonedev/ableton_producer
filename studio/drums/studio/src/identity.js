// One saved player per arrangement. All transformations operate on copies.
const identity=(()=>{
  const presets={
    stone:{name:'Piedra',profile:stockFeels.grunge,amount:78,freedom:18,signature:'floor',memory:2},
    tide:{name:'Marea',profile:stockFeels.psych,amount:70,freedom:38,signature:'answer',memory:4},
    wire:{name:'Cable',profile:stockFeels.tight,amount:90,freedom:8,signature:'pickup',memory:1}
  };
  const fills=['floor','answer','climb','pickup','keep'];
  const feel=p=>({profile:p.profile,timing:p.amount,dynamics:p.amount,ghosts:false,hats:false});
  function valid(p){
    return !!p&&typeof p.name==='string'&&!!p.name.trim()&&p.name.length<=60&&
      [0,1,2,4].includes(p.memory)&&fills.includes(p.signature)&&Number.isInteger(p.variant)&&
      p.variant>=1&&p.variant<=999&&Number.isInteger(p.freedom)&&p.freedom>=0&&p.freedom<=100&&
      validFeel(feel(p))&&Object.keys(p.profile.lanes).length>0;
  }
  function performSong(song,cfg,p){
    if(!valid(p))throw Error('Check the drummer name, feel, variation and take number.');
    const motifs=new Map(),plan=[];
    const sort=(a,b)=>a.bar-b.bar||atTick(a)-atTick(b);
    const sections=song.map((s,i)=>{
      const next=song[i+1],type=s.type==='Final chorus'?'Chorus':s.type;
      const row={section:i+1,type:s.type,next:next?.type||'End',recalls:[],ending:'Keep',accents:0};
      plan.push(row);
      const kicks=s.events.filter(n=>n.voice==='kick');
      if(['Verse','Chorus'].includes(type)&&!motifs.has(type)&&kicks.some(n=>n.bar===0))
        motifs.set(type,{index:i,notes:kicks.filter(n=>n.bar===0)});
      if(s.frozen){row.ending='Locked';return s}
      const noise=rng(hash([p.name,cfg.seed,p.variant,s.id,type].join('/')));
      let events=s.events.map(n=>({...n}));
      const motif=motifs.get(type);
      // A section with no kick is an intentional rest. Respect manual rests too.
      if(motif&&p.memory&&!s.locks?.includes('kick')){
        for(let b=0;b<s.bars;b+=p.memory){
          if(i===motif.index&&b===0||!kicks.some(n=>n.bar===b)||
            Object.keys(s.edits||{}).some(k=>k.startsWith(b+'/')&&k.endsWith('/kick')))continue;
          events=events.filter(n=>n.bar!==b||n.voice!=='kick');
          events.push(...motif.notes.map(n=>({...n,bar:b})));
          row.recalls.push({bar:b+1,source:motif.index+1});
        }
      }
      const lift=next&&(next.energy-s.energy>=16||['Chorus','Final chorus','Solo'].includes(next.type)&&next.type!==s.type);
      const drop=next&&next.energy<=s.energy-16;
      const last=s.bars-1,tail=n=>n.bar===last&&atTick(n)>=2880&&!['kick','pedal'].includes(n.voice);
      if(next&&p.signature!=='keep'&&(lift||drop)&&events.some(tail)){
        const fill=drop?'breath':p.signature;
        const hits=turnarounds[fill].map(([step,voice,velocity])=>({bar:last,step,voice,velocity,offset:0}));
        // Preserve the backbeat when the pickup starts after beat four.
        const begin=drop?3120:hits[0].step*240;
        const replace=n=>tail(n)&&atTick(n)>=begin;
        if(events.some(n=>replace(n)&&protectedHit(s,n))||hits.some(n=>protectedHit(s,n)))
          row.ending='Protected';
        else{
          events=events.filter(n=>!replace(n)).concat(hits);
          row.ending=fill;
        }
      }
      events=shapeFeel({...s,events},cfg,feel(p));
      for(const n of events){
        if(protectedHit(s,n)||!['hat','ride','snare','rim','ghost'].includes(n.voice))continue;
        const t=atTick(n),cym=n.voice==='hat'||n.voice==='ride';
        const strong=type==='Chorus'||s.type==='Solo';
        const offbeat=['funk','reggae','postpunk'].includes(cfg.genre);
        const accent=cym&&t%960===(offbeat?480:0);
        const phrase=(n.bar%4===3?2:0)+(strong?3:0);
        const delta=Math.round((noise()-.5)*p.freedom*.20+(phrase+(cym?(accent?5:-3):0))*p.amount/100);
        if(delta){n.velocity=clamp(n.velocity+delta,1,127);row.accents++}
      }
      return {...s,events:events.sort(sort)};
    });
    const check=inspectPlaying(sections,cfg);
    return {sections,plan,issues:check.issues,load:expression.workload(check),strokes:check.strokes};
  }
  return {presets,valid,performSong};
})();

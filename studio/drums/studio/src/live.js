const live=(()=>{
  function room(song){
    let bar=1,verse=0;
    const rows=['Section,Start bar,End bar,Room delta dB'];
    for(const s of song){
      const db=s.type==='Verse'?(++verse===1?-3:-2):({Intro:-2,'Pre-chorus':-1,Chorus:2,Bridge:-4,Solo:3,'Final chorus':3,Outro:4})[s.type]??0;
      rows.push([s.type,bar,bar+s.bars-1,db].join(','));
      bar+=s.bars;
    }
    return rows.join('\r\n')+'\r\n';
  }
  function take(s,cfg){
    if(s.frozen)throw Error('Unlock this section first.');
    const events=s.events.map(n=>({...n}));
    const held=n=>protectedHit(s,n);
    const rand=rng(hash([s.id,s.take,cfg.seed,'room'].join('/')));
    const rows=Array.from({length:s.bars},()=>[]);
    for(const n of events)rows[n.bar].push(n);
    let ghosts=0,opens=0,pickups=0;
    for(const [bar,notes] of rows.entries()){
      const phase=bar%8;
      const motion=rand()*2-1;
      const kicks=new Map(notes.filter(n=>n.voice==='kick').map(n=>[atTick(n),n]));
      const snareAt=t=>notes.some(n=>atTick(n)===t&&['snare','rim'].includes(n.voice)&&!n.stroke&&n.velocity>=70);
      const roomFor=t=>!notes.some(n=>!['kick','pedal'].includes(n.voice)&&Math.abs(atTick(n)-t)<180);
      for(const n of notes){
        if(held(n)||n.stroke)continue;
        const t=atTick(n),beat=t%960===0;
        // Keep intentional swing and residual offsets on off-grid strokes.
        if(t%240!==0)continue;
        const shape=(lo,hi,ms,emphasis=0)=>{
          const center=(lo+hi)/2;
          n.velocity=clamp(Math.round(center+.36*(n.velocity-center)+motion*2+emphasis),lo,hi);
          n.offset=rounded(ms+(t%480===240&&!s.source?cfg.swing*150/cfg.bpm:0));
        };
        if(n.voice==='kick')beat?shape(100,115,motion*2):shape(78,98,1+motion*4);
        if(n.voice==='snare'&&n.velocity>=70&&(t===960||t===2880))shape(100,115,9.5+3*motion,phase===5?5:0);
        if(n.voice==='ghost')shape(20,42,motion*6);
        if(n.voice==='hat'){
          const soften=phase===1?-4:0;
          beat?shape(78,95,-3+motion,soften):shape(48,72,2+motion,soften);
          n.art=beat?'shank':'tightTip';
          if((phase===3||phase===6)&&t===3360&&!notes.some(h=>family(h.voice)==='hats'&&atTick(h)>t)&&
            rows[bar+1]?.some(h=>['pedal','hat'].includes(h.voice)&&atTick(h)===0)){
            n.voice='open';n.art=phase===3?'quarter':'half';n.velocity=phase===3?84:94;opens++;
          }
        }
      }
      for(const n of notes)if(n.voice==='crash'&&!held(n)&&kicks.has(atTick(n)))n.offset=kicks.get(atTick(n)).offset;
      if(cfg.bpm>180||!snareAt(2880))continue;
      if(phase===2&&roomFor(2640)&&!notes.some(n=>n.voice==='ghost')){
        const ghost={bar,tick:2640,voice:'ghost',velocity:30,offset:rounded(4*motion)};
        if(!held(ghost)){events.push(ghost);ghosts++}
      }
      if(phase===7&&roomFor(3600)){
        const pickup={bar,tick:3600,voice:'snare',velocity:68,offset:rounded(2*motion)};
        if(!held(pickup)){events.push(pickup);pickups++}
      }
    }
    return {take:{...s,events:events.sort((a,b)=>a.bar-b.bar||atTick(a)-atTick(b))},ghosts,opens,pickups};
  }
  return {room,take};
})();

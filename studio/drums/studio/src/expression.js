// The base voice is always playable. Additional note numbers require explicit
// project assignments. Diagnostic labels carry no implicit routing.
const expression=(()=>{
  const arts={
    tightTip:['hat','Tight tip','T'],shank:['hat','Closed shank','S'],
    quarter:['open','Quarter open','¼'],half:['open','Half open','½'],
    wide:['open','Three-quarter open','¾'],loose:['open','Loose open (custom)','L'],
    bell:['ride','Ride bell','B'],
    rideEdge:['ride','Ride edge','E'],crashTip:['crash','Crash tip','t'],
    centerL:['snare','Centre left','L'],centerR:['snare','Centre right','R'],
    softL:['ghost','Soft left','L'],softR:['ghost','Soft right','R'],
    kickOpen:['kick','Open kick','O'],kickHalf:['kick','Half-open kick','H'],towel:['snare','Towel snare','T']
  };
  const handFor=art=>({centerL:'LH',centerR:'RH',softL:'LH',softR:'RH'})[art];
  const artFor=n=>arts[n.art]?.[0]===n.voice?n.art:undefined;
  const mapped=(cfg,art)=>['open','tight'].includes(cfg.mapping)&&Number.isInteger(cfg.maps?.[cfg.mapping]?.[art]);
  const pitch=(n,v,cfg)=>mapped(cfg,artFor(n))?cfg.maps[cfg.mapping][n.art]:noteFor(v,cfg);
  const names={double:'Double',flam:'Flam',drag:'Drag',five:'Five-stroke roll',para:'Paradiddle',roll:'Alternating roll'};
  const patterns={double:'RR',flam:'R',drag:'R',five:'RRLLR',para:'RLRRLRLL',roll:'RLRLRLRL'};
  const startOf=n=>n.bar*3840+atTick(n);
  function rudiment(kind,bar,end,cfg,left){
    const hands=patterns[kind];
    if(!hands)throw Error('Choose a rudiment.');
    // Doubles require time on the same hand. Keep them at sixteenths above 125 BPM.
    const spacing=cfg.bpm>125?240:120;
    const final=end-240;
    return Array.from(hands,(symbol,i)=>{
      const right=(symbol==='R')!==left;
      const accent=i===hands.length-1||i%4===0;
      const note={bar,tick:final-(hands.length-1-i)*spacing,velocity:accent?Math.min(118,96+i*3):54+i*3,
        offset:rounded((i%2?2:-1)*cfg.human/100),voice:'snare',art:right?'centerR':'centerL'};
      if(kind==='flam'||kind==='drag')note.stroke=kind;
      if(kind==='double')note.velocity=i===0?94:69;
      if(kind==='five')note.velocity=[63,45,75,56,110][i];
      return note;
    });
  }
  function decorate(s,cfg,options={}){
    if(options.endBar!==undefined&&(!Number.isInteger(options.endBar)||options.endBar<0||options.endBar>=s.bars))throw Error("Invalid ending bar.");
    if(s.frozen)throw Error('Unlock this section before changing its performance.');
    const {hats='keep',ghosts='keep',ride=false,kind='none',left=false,endBar=s.bars-1}=options;
    const warnings=[];
    const held=n=>protectedHit(s,n);
    let events=s.events.map(n=>({...n}));
    const noise=rng(hash([s.id,s.take,cfg.seed,'expression'].join('/')));
    let zone=Infinity;
    if(kind!=='none'){
      const seq=rudiment(kind,endBar,3840,cfg,left);
      const begin=seq[0].tick;
      const inside=n=>n.bar===endBar&&atTick(n)>=begin&&!['kick','pedal'].includes(n.voice);
      if(seq.some(held)||events.some(n=>inside(n)&&held(n))){
        throw Error('A locked part or manual edit overlaps the ending. Choose a different bar or a shorter rudiment.');
      }
      zone=begin;
      events=events.filter(n=>!inside(n)).concat(seq);
    }
    const rows=Array.from({length:s.bars},()=>[]);
    for(const n of events)rows[n.bar].push(n);
    for(let b=0;b<s.bars;b++){
      const notes=rows[b];
      const inside=t=>b===endBar&&t>=zone;
      for(const n of notes){
        if(held(n)||inside(atTick(n)))continue;
        const t=atTick(n);
        if(hats!=='keep'&&n.voice==='hat'){
          const accent=t%960===0;
          n.art=accent?'shank':'tightTip';
          n.velocity=clamp(n.velocity+(accent?5:-4),1,127);
          const length=hats==='bark'?2:4;
          if(b%length===length-1&&t===3360&&
            !notes.some(h=>family(h.voice)==='hats'&&atTick(h)>t)){
            const pedal={bar:b,tick:3600,voice:'pedal',velocity:62,offset:0};
            if(!held(pedal)&&!inside(3600)){
              n.voice='open';n.art=hats==='bark'?'half':b%8===7?'wide':'quarter';
              events.push(pedal);
            }
          }
        }
        if(ride&&n.voice==='ride'&&t%1920===0)n.art=t===0?'bell':'rideEdge';
      }
      if(ghosts==='keep'||s.locks?.includes('snare'))continue;
      if(cfg.bpm>180){if(b===0)warnings.push('Ghost additions skipped above 180 BPM.');continue}
      const anchors=notes.filter(n=>['rim','snare'].includes(n.voice)&&n.velocity>=75&&!n.stroke&&!inside(atTick(n)));
      for(const n of anchors){
        const beat=atTick(n);
        const ahead=beat===2880&&b%2===0;
        const after=beat===960&&b%2===1;
        if(!ahead&&!after)continue;
        const offsets=ghosts==='double'&&cfg.bpm<=120?(ahead?[-360,-240]:[240,360]):[ahead?-240:240];
        for(const [i,d] of offsets.entries()){
          const t=beat+d;
          const soft={bar:b,tick:t,offset:rounded(n.offset*.5+noise()*3),velocity:Math.round((i?23:33)+noise()*6),
            voice:'ghost',art:(i===0)!==left?'softL':'softR'};
          if(held(soft)||inside(t)||notes.some(h=>!['kick','hat','open','pedal'].includes(h.voice)&&Math.abs(atTick(h)-t)<110))continue;
          events.push(soft);
        }
      }
    }
    events.sort((a,b)=>startOf(a)-startOf(b));
    return {take:{...s,events},warnings};
  }
  // Estimate workload over short windows. This describes modelled demand,
  // not a medical assessment or a universal maximum playing speed.
  function workload(check){
    const recent={LH:[],RH:[],LF:[],RF:[]},peaks={LH:0,RH:0,LF:0,RF:0};
    const strain={LH:0,RH:0,LF:0,RF:0},previous={},maxLoad={...strain};
    const flags=[];
    for(const h of check.assigned){
      const k=h.limb,ms=h.tick*60000/(check.bpm*960),a=recent[k];
      while(a.length&&ms-a[0]>=1000)a.shift();
      a.push(ms);peaks[k]=Math.max(peaks[k],a.length);
      const dt=ms-(previous[k]??ms);previous[k]=ms;
      const old=strain[k];
      strain[k]=old*Math.exp(-dt/1200)+(.45+.55*h.velocity/127);
      maxLoad[k]=Math.max(maxLoad[k],rounded(strain[k]));
      const limit=k.endsWith('H')?10:8;
      if(old<limit&&strain[k]>=limit)flags.push({limb:k,tick:h.tick,section:h.si+1});
    }
    return {peaks,maxLoad,flags};
  }
  function summary(rows){
    const stats={};
    for(const h of rows){
      if(!h.voice||h.voice==='skip')continue;
      const k=feelRole(h);
      const g=stats[k]??={vel:[],ms:[]};
      g.vel.push(h.velocity);if(h.near)g.ms.push(h.offsetMs);
    }
    return Object.fromEntries(Object.entries(stats).map(([k,g])=>[k,{
      hits:g.vel.length,near:g.ms.length,medianVelocity:percentiles(g.vel)[1],medianMs:g.ms.length?percentiles(g.ms)[1]:null
    }]));
  }
  function evaluate(song,index,cfg,ref=null,left=false){
    const s=song[index],check=inspectPlaying(song,cfg,{left});
    const demand=workload(check);
    const issues=check.issues.filter(h=>h.section===index+1);
    const total=check.assigned.filter(h=>h.si===index).length;
    const grid=ref?.grid||16;
    const time=60000/(cfg.bpm*960),stride=3840/grid;
    const rows=strokes([s],cfg).hits.map(h=>{
      const ms=(h.tick-Math.round(h.tick/stride)*stride)*time;
      return {...h,offsetMs:ms,near:Math.abs(ms)<=Math.min(30,stride*time*.35)};
    });
    const extra={},fallback={};
    for(const n of s.events){
      const a=artFor(n);
      if(!a)continue;
      const dest=mapped(cfg,a)?extra:fallback;
      dest[a]=(dest[a]||0)+1;
    }
    const performance=summary(rows),reference=ref?summary(ref.rows):null;
    const comparison=[];
    if(reference)for(const [role,a] of Object.entries(performance)){
      const b=reference[role];if(!b)continue;
      comparison.push({role,timing:a.near>=4&&b.near>=4?rounded(a.medianMs-b.medianMs):null,
        velocity:a.hits>=4&&b.hits>=4?rounded(a.medianVelocity-b.medianVelocity):null});
    }
    return {section:index+1,grid,assigned:total,strokes:rows.length,
      allocationPct:rows.length?rounded(100*total/rows.length):null,
      issues,allWarnings:check.issues.length,demand,performance,reference,referenceName:ref?.name,comparison,extra,fallback};
  }
  return {arts,artFor,handFor,mapped,pitch,names,decorate,evaluate,workload};
})();

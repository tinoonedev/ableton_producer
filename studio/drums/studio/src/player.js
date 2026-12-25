// A heuristic single-pedal kit. Each source event (including its grace notes)
// is tried as one unit. Reserve authored or locked events before ornaments.
const protectedHit=(s,n)=>!!(s.frozen||s.locks?.includes(family(n.voice))||
  Object.hasOwn(s.edits||{},position(n)));
const xKit={hat:-2,open:-2,crash:-1.6,snare:-1,rim:-1,ghost:-1,stick:-1,high:0,mid:1,low:2,ride:2.4};
function inspectPlaying(sections,cfg,{left=false,protectedBy=protectedHit}={}){
  const {hits,perMs}=strokes(sections,cfg,true);
  // Inspect the performed clock before limb assignment can suppress a stroke.
  // A change of articulation may be a single pedal gesture or an intentional double.
  const hatTransitions=[];
  let previousHat;
  for(const h of hits){
    if(family(h.voice)!=='hats')continue;
    const prev=previousHat;
    previousHat=h;
    if(!prev||prev.grace||h.grace||prev.voice!=='open'||h.voice!=='open'||prev.note===h.note)continue;
    const gapMs=(h.tick-prev.tick)/perMs;
    if(gapMs>50)continue;
    const fixed=x=>protectedBy(sections[x.si],sections[x.si].events[x.ei],x.si);
    hatTransitions.push({tick:h.tick,previousTick:prev.tick,section:h.si+1,from:prev.note,to:h.note,
      gapMs:rounded(gapMs),protected:!!(fixed(prev)||fixed(h)),
      cue:'Check for a second stick attack in the stem. Compare one opening through the next closure and match room triggers.'});
  }
  const groups=new Map();
  for(const h of hits){
    const key=h.si+'/'+h.ei;
    if(!groups.has(key)){
      const s=sections[h.si],n=s.events[h.ei];
      const fixed=protectedBy(s,n,h.si);
      const rank=({kick:0,snare:1,rim:1,stick:1,pedal:2,crash:3,high:4,mid:4,low:4,ride:5,open:6,hat:7,ghost:8})[n.voice];
      groups.set(key,{si:h.si,ei:h.ei,fixed,rank,hits:[]});
    }
    groups.get(key).hits.push(h);
  }
  const lead=left?'LH':'RH',other=left?'RH':'LH';
  const bins=new Map(),assigned=[],issues=[];
  const binsize=220;
  const bucket=h=>Math.floor(h.tick/perMs/binsize);
  function near(h){
    const b=bucket(h);
    return [...(bins.get(b-1)||[]),...(bins.get(b)||[]),...(bins.get(b+1)||[])];
  }
  function place(h,prior){
    const v=h.voice;
    const foot=v==='kick'?'RF':v==='pedal'?'LF':null;
    const hand=family(v)==='snare'?other:lead;
    const neighbors=near(h).concat(prior);
    for(const a of neighbors){
      const dt=Math.abs(h.tick-a.tick)/perMs;
      if(h.note===a.note&&h.tick===a.tick)return {reason:'Duplicate mapped note'};
      if(dt<18&&family(v)==='hats'&&family(a.voice)==='hats'&&
        (v==='open'||a.voice==='open'))return {reason:'Conflicting hi-hat states'};
      if(dt<12&&family(v)==='snare'&&family(a.voice)==='snare')return {reason:'Simultaneous snare articulations'};
    }
    const requested=h.forcedHand||expression.handFor(h.art);
    const choices=[];
    for(const limb of foot?[foot]:requested?[requested]:[hand,hand===lead?other:lead]){
      let cost=limb===hand?0:1,ok=true;
      for(const a of neighbors){
        if(a.limb!==limb)continue;
        const dt=Math.abs(h.tick-a.tick)/perMs;
        const travel=foot?0:Math.abs(xKit[v]-xKit[a.voice]);
        const recovery=foot?(limb==='RF'?68:80):52+travel*11;
        if(dt+.01<recovery){ok=false;break}
        const tomOrSnare=x=>['high','mid','low','snare','rim'].includes(x);
        if(!foot&&(dt<110||(dt<205&&tomOrSnare(v)&&tomOrSnare(a.voice))))cost+=2+travel*.3;
      }
      if(ok)choices.push({limb,cost});
    }
    return choices.sort((a,b)=>a.cost-b.cost)[0]||{reason:foot?'Foot recovery':'Hand recovery or travel'};
  }
  const queue=[...groups.values()].sort((a,b)=>Number(b.fixed)-Number(a.fixed)||a.rank-b.rank||a.hits[0].tick-b.hits[0].tick);
  for(const g of queue){
    const staged=[];
    for(const h of g.hits){
      const pick=place(h,staged);
      if(!pick.limb){
        const n=sections[g.si].events[g.ei];
        issues.push({section:g.si+1,bar:n.bar+1,beat:rounded(1+atTick(n)/960),voice:n.voice,
          event:g.ei,protected:g.fixed,reason:pick.reason,tick:h.tick});
        break;
      }
      staged.push({...h,limb:pick.limb});
    }
    if(staged.length!==g.hits.length)continue;
    for(const h of staged){
      const b=bucket(h);
      if(!bins.has(b))bins.set(b,[]);
      bins.get(b).push(h);assigned.push(h);
    }
  }
  assigned.sort((a,b)=>a.tick-b.tick);
  let hat='closed';
  const pedal=[];
  for(const h of assigned){
    if(family(h.voice)!=='hats')continue;
    const next=h.voice==='open'?(h.art||'open'):'closed';
    if(next!==hat||h.voice==='pedal')pedal.push({tick:h.tick,section:h.si+1,state:next,trigger:h.voice});
    hat=next;
  }
  return {bpm:cfg.bpm,preferredHand:lead,ppq:960,issues:issues.sort((a,b)=>a.tick-b.tick),
    assigned,pedal,hatTransitions,finalHat:hat,strokes:hits.length};
}

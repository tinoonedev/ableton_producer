// The profile contains summary statistics only. No source pattern is replayed.
function feelRole(n){
  if(n.voice==='hat')return 'hats';
  if(['rim','snare'].includes(n.voice))return n.velocity<48?'ghost':'snare';
  return n.voice;
}
const rounded=x=>Math.round(x*100)/100;
function percentiles(values){
  const a=values.slice().sort((x,y)=>x-y);
  return [.15,.5,.85].map(q=>{
    const i=q*(a.length-1),lo=Math.floor(i);
    return rounded(a[lo]+(a[Math.ceil(i)]-a[lo])*(i-lo));
  });
}
function learnFeel(report){
  if(!report?.rows?.length||report.rows.some(n=>!n.voice))throw Error('Resolve unknown notes in the analyser first.');
  const groups=new Map();
  for(const n of report.rows){
    if(n.voice==='skip'||!n.near)continue;
    const role=feelRole(n);
    if(!groups.has(role))groups.set(role,[]);
    groups.get(role).push(n);
  }
  const lanes={};
  for(const [role,rows] of groups){
    if(rows.length<4)continue;
    const timing=rows.map(n=>n.offsetMs);
    const lane={count:rows.length,velocity:percentiles(rows.map(n=>n.velocity)),
      timing:timing.every(t=>t===0)?null:percentiles(timing)};
    for(const beat of [true,false]){
      const group=rows.filter(n=>n.onBeat===beat);
      if(group.length>=3){
        const tag=beat?'beat':'between';
        lane[tag]=percentiles(group.map(n=>n.velocity));
        if(lane.timing)lane[tag+'Timing']=percentiles(group.map(n=>n.offsetMs));
      }
    }
    lanes[role]=lane;
  }
  if(!Object.keys(lanes).length)throw Error('Need four near-grid hits on at least one drum. Try another subdivision or a longer clip.');
  return {name:report.name.slice(0,120),origin:'reference',source:{bpm:report.bpm,grid:report.grid,track:report.track,channel:report.ch,mapping:report.mapping},lanes};
}
function stockFeel(name,k,s,h,accent,off){
  const lane=(ms,v)=>({timing:[ms-3,ms,ms+3],velocity:[v-6,v,v+5]});
  return {name,origin:'preset',lanes:{
    kick:{...lane(k,100),beat:[98,106,113],between:[80,88,96]},
    snare:lane(s,106),ghost:lane(s-4,32),
    hats:{...lane(h,69),beat:[accent-7,accent,accent+6],between:[off-7,off,off+5]},
    ride:lane(h,83)
  }};
}
const stockFeels={
  grunge:stockFeel('Laid-back grunge',2,12,-2,86,54),
  tight:stockFeel('Tight alternative',0,3,-1,79,64),
  psych:stockFeel('Psychedelic drift',4,15,3,78,49)
};
function validFeel(f){
  if(f===undefined)return true;
  const triple=(a,lo,hi)=>Array.isArray(a)&&a.length===3&&a.every((x,i)=>Number.isFinite(x)&&x>=lo&&x<=hi&&(!i||x>=a[i-1]));
  return !!f&&typeof f.profile?.name==='string'&&f.profile.name.length<=120&&
    [f.timing,f.dynamics].every(x=>Number.isFinite(x)&&x>=0&&x<=100)&&
    typeof f.ghosts==='boolean'&&typeof f.hats==='boolean'&&
    !!f.profile.lanes&&typeof f.profile.lanes==='object'&&Object.values(f.profile.lanes).every(l=>l&&
      triple(l.velocity,1,127)&&(l.timing===null||triple(l.timing,-30,30))&&
      [l.beatTiming,l.betweenTiming].every(a=>a===undefined||triple(a,-30,30))&&
      [l.beat,l.between].every(a=>a===undefined||triple(a,1,127)));
}
function shapeFeel(s,cfg,f){
  if(!f||s.frozen)return s.events;
  if(!validFeel(f))throw Error('Invalid performance profile.');
  const locked=v=>s.locks?.includes(family(v));
  const held=n=>locked(n.voice)||Object.hasOwn(s.edits||{},position(n));
  const key=[cfg.seed,s.id,s.take,'feel-v1'].join(':');
  const noise=tag=>rng(hash(key+':'+tag))()*2-1;
  const blend=(a,b,w)=>a+(b-a)*w/100;
  const pick=(a,x)=>a[1]+(x<0?a[1]-a[0]:a[2]-a[1])*x;
  const lanes=f.profile.lanes;
  const out=[];
  const bars=Array.from({length:s.bars},()=>[]);
  for(const n of s.events)bars[n.bar].push(n);
  for(let b=0;b<s.bars;b++){
    const notes=bars[b];
    // Time and intensity share a smooth bar-level movement across instruments.
    const motion=.45*noise('phrase'+Math.floor(b/2))+.25*noise('bar'+b);
    const crowded=t=>notes.some(n=>Math.abs(atTick(n)-t)<120&&
      !['kick','hat','open','pedal','ride'].includes(n.voice));
    for(const n of notes){
      if(held(n)){out.push(n);continue}
      const tick=atTick(n),role=feelRole(n),lane=lanes[role];
      const next={...n};
      const pulse=motion+.15*noise('beat'+b+'/'+Math.floor(tick/960));
      const residual=noise(b+'/'+tick+'/'+role);
      if(lane){
        if(f.timing&&lane.timing){
          const swing=!s.source&&Number.isInteger(n.step)&&n.step%2 ? cfg.swing/100*15000/cfg.bpm : 0;
          const dist=(tick%960===0?lane.beatTiming:lane.betweenTiming)||lane.timing;
          const pocket=pick(dist,pulse+.15*residual);
          next.offset=rounded(blend(n.offset,swing+pocket,f.timing));
        }
        if(f.dynamics){
          const dist=(tick%960===0?lane.beat:lane.between)||lane.velocity;
          const intent=clamp((n.velocity-dist[1])/24,-1,1);
          const target=pick(dist,.45*intent+.35*pulse+.2*residual);
          next.velocity=clamp(Math.round(blend(n.velocity,target,f.dynamics)),1,127);
        }
      }
      // A short opening only when an existing closed stroke can end it.
      if(f.hats&&n.voice==='hat'&&tick===3360&&b%2===1&&b+1<s.bars&&
         !crowded(tick)&&bars[b+1].some(h=>atTick(h)===0&&h.voice==='hat')&&
         !notes.some(h=>atTick(h)>tick&&family(h.voice)==='hats')){
        next.voice='open';
      }
      out.push(next);
    }
    if(!f.ghosts||locked('ghost')||cfg.bpm>180||notes.some(n=>feelRole(n)==='ghost'))continue;
    const tick=b%2===0?2640:720;
    const ghost={bar:b,tick,voice:'ghost',velocity:clamp(Math.round(lanes.ghost?.velocity[1]??32),16,44),
      offset:rounded(lanes.ghost?.timing?.[1]??4)};
    const anchor=notes.find(n=>atTick(n)===tick+240&&['snare','rim'].includes(n.voice));
    if(!anchor||anchor.stroke||held(ghost)||crowded(tick))continue;
    if(notes.some(n=>atTick(n)===tick&&['crash','ride'].includes(n.voice)))continue;
    out.push(ghost);
  }
  return out.sort((a,b)=>a.bar-b.bar||atTick(a)-atTick(b));
}

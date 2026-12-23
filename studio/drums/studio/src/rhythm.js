// Quarter note = 960 ticks. Legacy 1/16 slots remain readable without rounding.
const atTick = n => n.tick ?? n.step * 240;
const noteFor = (v,cfg) => cfg.maps?.[cfg.mapping]?.[v.id] ??
  v[cfg.mapping==='gm'?'gm':'abbey'];

function hatTake(section,cfg,events,count) {
  // Change only existing timekeeping passages. Respect ride bars, rests and fills.
  const out=events.filter(n=>!['hat','open'].includes(n.voice));
  const random=rng(hash([cfg.seed,section.id,section.take,'hats',count].join(':')));
  const stride=3840/count;
  for(let bar=0;bar<section.bars;bar++){
    const hits=events.filter(n=>n.bar===bar);
    const hats=hits.filter(n=>['hat','open'].includes(n.voice));
    if(!hats.length)continue;
    const end=Math.min(3840,Math.max(...hats.map(atTick))+480);
    for(let i=0;i<count;i++){
      const tick=i*stride;
      if(tick>=end || hits.some(n=>atTick(n)===tick&&['crash','ride','high','mid','low','pedal'].includes(n.voice)))continue;
      if(Object.hasOwn(section.edits||{},position({bar,tick,voice:'hat'})))continue;
      const accent=tick%960===0;
      const velocity=clamp(Math.round((accent?84:tick%480===0?62:51)+(section.energy-50)*.29+
        (random()-.5)*cfg.human*.11),1,127);
      const offset=Number((((random()-.5)*7-2)*cfg.human/100).toFixed(2));
      out.push({bar,tick,voice:'hat',velocity,offset});
    }
  }
  return out;
}

// Resolve grace notes and cap same-note lengths before retriggers.
// Preview and file export consume the same ordered list.
function strokes(sections,cfg,trace=false){
  const perMs=960*cfg.bpm/60000;
  const total=sections.reduce((t,s)=>t+s.bars*3840,0);
  const hits=[];
  let start=0;
  for(const [si,s] of sections.entries()){
    for(const [ei,n] of s.events.entries()){
      const origin=trace?{si,ei}:null;
      const voice=voices.find(v=>v.id===n.voice);
      if(!voice)throw Error('Unknown voice '+n.voice);
      const note=expression.pitch(n,voice,cfg);
      const base=start+n.bar*3840+atTick(n);
      const tick=clamp(Math.round(base+n.offset*perMs),0,total-2);
      const grace=n.stroke==='flam'?[[-26,.48]]:n.stroke==='drag'?[[-56,.31],[-28,.43]]:[];
      // At clip start move the principal stroke just enough to hear the grace.
      const main=grace.length?Math.max(tick,Math.round(-grace[0][0]*perMs)):tick;
      for(const [ms,scale] of grace){
        hits.push({...origin,tick:main+Math.round(ms*perMs),note:noteFor(voice,cfg),forcedHand:expression.handFor(n.art)?(ms===-56?expression.handFor(n.art):expression.handFor(n.art)==="RH"?"LH":"RH"):undefined,voice:n.voice,velocity:Math.max(1,Math.round(n.velocity*scale)),grace:true});
      }
      hits.push({...origin,tick:main,note,art:expression.artFor(n),voice:n.voice,velocity:n.velocity,lengthTicks:n.lengthTicks});
    }
    start+=s.bars*3840;
  }
  hits.sort((a,b)=>a.tick-b.tick || Number(!!a.grace)-Number(!!b.grace));
  return {hits,total,perMs};
}
function schedule(sections,cfg){
  const {hits,total,perMs}=strokes(sections,cfg);
  const previous=new Map(),output=[];
  for(const h of hits){
    const prior=previous.get(h.note);
    if(prior?.tick===h.tick){
      if(!h.grace)prior.velocity=Math.max(prior.velocity,h.velocity);
      continue;
    }
    if(prior)prior.end=Math.min(prior.end,h.tick);
    h.end=Math.min(total-1,h.tick+(Number.isInteger(h.lengthTicks)&&h.lengthTicks>0?h.lengthTicks:Math.max(1,Math.round(45*perMs))));
    previous.set(h.note,h);output.push(h);
  }
  return output;
}

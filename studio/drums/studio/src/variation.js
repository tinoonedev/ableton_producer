// Preservation is sampled per beat and group, never independently per hit.
// At 100% retain every event and rest, including its timing and articulation.
function lane(v){
  if(v==='kick')return 'kick';
  if(family(v)==='snare')return 'snare';
  if(family(v)==='hats')return 'hats';
  return 'kit';
}
function playerTake(song,cfg,index,options={}){
  const s=song[index];
  if(s.frozen)throw Error('Unlock this section before changing its performance.');
  const {left=false,repair=false,variant=1,fill='keep',snare='keep',close=false,reroll=false}=options;
  const keep={kick:100,snare:100,hats:65,kit:50,...options.keep};
  const seed=[cfg.seed,s.id,s.take,variant,'player'].join('/');
  const busy=(bar,beat,group)=>rng(hash([seed,bar,beat,group].join('/')))()*100<keep[group];
  const held=n=>protectedHit(s,n)||busy(n.bar,Math.floor(atTick(n)/960),lane(n.voice));
  let events=s.events.slice();
  if(reroll){
    const fresh={...s,events:[],take:(s.take||0)+variant};
    perform(fresh,cfg,index);
    events=events.filter(held).concat(fresh.events.filter(n=>!held(n)));
  }
  const last=s.bars-1,next=song[index+1];
  const loud=next?next.energy>=70:s.energy>=70;
  if(fill!=='keep'){
    const start=fill==='two'?1920:2880;
    // Keep the kick running. A shorter pickup leaves space before a quiet section.
    events=events.filter(n=>n.bar!==last||atTick(n)<start||n.voice==='kick'||n.voice==='pedal'||held(n));
    const stride=cfg.bpm>=175?480:240;
    const shapes=loud?[
      ['snare','snare','high','high','mid','mid','low','low'],
      ['snare',null,'snare','high','mid',null,'low','snare'],
      ['high','snare','mid',null,'snare','high','mid','low']
    ]:[
      ['snare',null,'high',null,'mid',null,'low',null],
      [null,'snare','snare',null,'low',null,null,null],
      ['high',null,null,'mid',null,null,'low',null]
    ];
    const pattern=shapes[variant-1]||shapes[0];
    const human=cfg.human/100;
    const random=rng(hash(seed+'/fill'));
    for(let t=start;t<3840;t+=stride){
      const j=(t-start)/stride,count=(3840-start)/stride;
      const voice=!loud&&j===count-1?null:pattern[Math.floor(8*j/count)];
      if(!voice)continue;
      // Lean into a louder section. Relax towards a quieter landing.
      const phrase=(loud?4-7*j/count:2+5*j/count);
      const swing=(t/240%2)*cfg.swing/100*15000/cfg.bpm;
      const offset=rounded(swing+(phrase+(random()-.5)*5)*human);
      const velocity=Math.round((loud?88:69)+j*26/count-(j%2)*8+(random()-.5)*5*human);
      const note={bar:last,tick:t,voice,offset,velocity};
      if(!held(note)&&!events.some(n=>n.bar===last&&atTick(n)===t&&family(n.voice)===family(voice)))events.push(note);
    }
  }
  if(snare!=='keep')events=events.map(n=>{
    if(held(n)||!['rim','snare'].includes(n.voice)||n.velocity<60||n.stroke)return n;
    const backbeat=[960,2880].includes(atTick(n));
    const rim=snare==='rim'||(snare==='auto'&&backbeat&&s.energy>=70&&n.velocity>=98);
    return {...n,voice:rim?'rim':'snare'};
  });
  const absolute=n=>n.bar*3840+atTick(n);
  if(close){
    const hats=events.filter(n=>family(n.voice)==='hats').sort((a,b)=>absolute(a)-absolute(b));
    hats.forEach((n,i)=>{
      if(n.voice!=='open'||held(n))return;
      const t=absolute(n)+480;
      if(t>=s.bars*3840||hats[i+1]&&absolute(hats[i+1])<=t+120)return;
      const pedal={bar:Math.floor(t/3840),tick:t%3840,voice:'pedal',velocity:68,offset:0};
      if(!held(pedal))events.push(pedal);
    });
  }
  events.sort((a,b)=>absolute(a)-absolute(b));
  const take={...s,events};
  const arrangement=song.slice();arrangement[index]=take;
  const check=()=>inspectPlaying(arrangement,cfg,{left,protectedBy:(section,n,i)=>i!==index||held(n)});
  let report=check();
  const removed=[];
  if(repair){
    // Refuse to discard kick and backbeat anchors. Remove low-priority ornaments first.
    for(let pass=0;pass<3;pass++){
      const eligible=report.issues.filter(x=>x.section===index+1&&!x.protected&&
        ['ghost','hat','open','pedal','ride','high','mid','low'].includes(x.voice));
      if(!eligible.length)break;
      const drop=new Set(eligible.map(x=>x.event));
      removed.push(...eligible);
      take.events=take.events.filter((n,i)=>!drop.has(i));
      report=check();
    }
  }
  const signatures=items=>{
    const counts=new Map();
    for(const n of items){
      const key=[n.bar,atTick(n),n.voice,n.velocity,n.offset,n.stroke,n.lengthTicks].join('|');
      counts.set(key,(counts.get(key)||0)+1);
    }
    return counts;
  };
  const old=signatures(s.events),now=signatures(take.events);
  let unchanged=0;
  for(const [key,n] of old)unchanged+=Math.min(n,now.get(key)||0);
  return {take,report,removed,changed:{from:s.events.length-unchanged,to:take.events.length-unchanged}};
}

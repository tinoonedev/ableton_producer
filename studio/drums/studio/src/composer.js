// Alternate performances share the same arrangement length. Each take uses
// independent deterministic seeds. No edits to the source timeline.
const arrangements={
  pulse:{name:'Pulse',lift:0,ride:6,open:2,accent:0},
  swell:{name:'Swell',lift:6,ride:4,open:1,accent:3},
  surge:{name:'Surge',lift:10,ride:2,open:0,accent:6}
};
const turnarounds={
  breath:[], pickup:[[14,'snare',76],[15,'snare',95]],
  floor:[[12,'snare',91],[14,'low',94]],
  climb:[[12,'snare',86],[13,'high',88],[14,'mid',96],[15,'low',106]],
  answer:[[12,'snare',92],[14,'high',85],[15,'low',100]],
  rolling:[[8,'snare',85],[9,'snare',72],[10,'high',91],[11,'high',80],
    [12,'mid',95],[13,'mid',83],[14,'low',107],[15,'low',94]],
  full:[[0,'snare',78],[2,'high',76],[4,'snare',88],[6,'mid',83],
    [8,'snare',90],[9,'high',89],[10,'mid',93],[12,'low',105],[14,'low',98]]
};
function composeSong(input,cfg,options={},choice='pulse'){
  const take=arrangements[choice];
  if(!take)throw Error('Choose a known arrangement.');
  const styles={};
  for(const key of ['kick','snare','cymbals']){
    const genre=options[key]||cfg.genre;
    if(!Object.hasOwn(genres,genre))throw Error('Unknown style');
    styles[key]=genre;
  }
  const k=genres[styles.kick],sn=genres[styles.snare],cy=genres[styles.cymbals];
  const memory=options.memory||'evolve',source=options.source||'generate';
  const density=options.fills||'auto';
  const verseIndex=input.findIndex(s=>s.type==='Verse');
  if(source==='verse'&&verseIndex<0)throw Error('Add a verse or select a generated motif.');
  const sections=[],plan=[],seen=new Map();
  const seed=cfg.seed+'|'+choice;
  const jitter=cfg.human/100;
  const sort=(a,b)=>a.bar-b.bar||atTick(a)-atTick(b);
  const verseOf=s=>s.type==='Verse', chorusOf=s=>['Chorus','Final chorus'].includes(s.type);
  function composePart(s,index){
    const kind=chorusOf(s)?'Chorus':s.type;
    const history=seen.get(kind)||[];
    const first=history[0],iteration=history.length;
    const isVerse=verseOf(s),isChorus=chorusOf(s);
    const ref=source==='verse'&&index===verseIndex;
    const intact=s.frozen||ref;
    const copy=!!first&&isVerse&&memory==='repeat';
    const inherit=!!first&&((isVerse&&memory==='evolve')||isChorus);
    const next=input[index+1],rise=next&&next.energy>=70;
    const barEnergy=[];
    let ending='none',events=[],method='New phrase';
    const anchors=first?.events.filter(n=>n.voice==='kick')||[];
    const byBar=new Map();
    for(const n of anchors){
      if(!byBar.has(n.bar))byBar.set(n.bar,[]);
      byBar.get(n.bar).push(n);
    }
    const length=s.bars;
    const atEnd=s.type==='Outro';
    const lift=s.type==='Final chorus'?10:Math.min(10,iteration*4);
    const rolls=options.fills!=='none'&&s.fill!=='none';
    if(intact||copy){
      if(intact){
        method=s.frozen?'Locked':'Verse source';
        events=s.events.slice();
      }else{
        method='Verse repeat';
        for(let base=0;base<length;base+=first.bars){
          for(const n of first.events)if(n.bar+base<length)events.push({...n,bar:base+n.bar});
        }
      }
      for(let b=0;b<length;b++)barEnergy.push(intact?s.energy:first.composition?.barEnergy?.[b%first.bars]??first.energy);
    }else{
      if(inherit)method=isVerse?'Verse variation':'Chorus lift';
      const rand=rng(hash([seed,s.id,kind,iteration].join('/')));
      const motif=rng(hash([seed,kind,isVerse&&memory==='new'?iteration:0,styles.kick].join('/')));
      const baseKicks=k.kick.slice();
      const secondKicks=baseKicks.slice();
      // Two-bar answer; the first kick and defining rhythm are retained.
      const additions=[14,11,7,3,6,9,15].filter(x=>!baseKicks.includes(x));
      if(additions.length&&cfg.variation>0&&styles.kick!=='reggae'){
        secondKicks.push(additions[Math.floor(motif()*additions.length)]);
      }
      const twoBar=[baseKicks,secondKicks];
      if(isVerse&&memory==='new'&&iteration&&secondKicks.length>baseKicks.length)twoBar.reverse();
      for(let b=0;b<length;b++){
        const phase=b%8,last=b===length-1,progress=length===1?1:b/(length-1);
        const contour=[-4,-3,0,2,-2,0,4,7][phase];
        const e=clamp(Math.round(s.energy+lift+contour+
          (isChorus?take.lift/2:0)+(s.type==='Pre-chorus'||s.type==='Intro'?progress*(10+take.lift):0)-
          (atEnd?progress*18:0)),0,100);
        barEnergy.push(e);
        const notes=[];
        function add(voice,step,velocity){
          const group=family(voice);
          if(notes.some(n=>n.step===step&&family(n.voice)===group))return;
          const pocket=voice==='kick'?k.pocket[0]:group==='snare'?sn.pocket[1]:cy.pocket[2];
          const swing=step%2*cfg.swing/100*15000/cfg.bpm;
          const offset=rounded(swing+(pocket+(rand()-.5)*7)*jitter);
          notes.push({voice,bar:b,step,offset,velocity:clamp(Math.round(velocity+(e-50)*.29+(rand()-.5)*10*jitter),1,125)});
        }
        if(atEnd&&last){
          add('kick',0,114);add('crash',0,107);ending='stop';
        }else{
          const bridge=s.type==='Bridge',pre=s.type==='Pre-chorus';
          // Thin the bridge to a half-time backbeat, then walk back to the chorus.
          const space=bridge&&progress<.65;
          const sparse=space||s.type==='Breakdown'||(s.type==='Intro'&&progress<.5);
          if(inherit){
            for(const h of byBar.get(b%first.bars)||[])notes.push({...h,bar:b});
          }else{
            for(const st of twoBar[b%2]){
              if(!sparse||st===k.kick[0]||st===8)add('kick',st,st%4?87:104);
            }
          }
          if(s.type!=='Intro'||progress>=.5){
            const voice=s.type==='Breakdown'||styles.snare==='reggae'?'stick':isChorus&&e>78?'rim':'snare';
            for(const st of space?[8]:sn.snare)add(voice,st,100);
            if(!sparse&&cfg.bpm<180&&(phase===2||phase===6||iteration>0&&phase===1)){
              for(const st of sn.ghost)add('ghost',st,27);
            }
          }
          const ride=s.type==='Solo'||isChorus&&phase>=Math.max(0,take.ride-2*iteration);
          const stride=sparse?4:(cfg.bpm>=165||choice==='pulse'&&e<55?Math.max(2,cy.hat):cy.hat);
          for(let st=0;st<16;st+=stride){
            const crash=st===0&&(isChorus||s.type==='Solo')&&(b===0||phase===4&&iteration>0);
            const swell=pre&&progress>=.33&&st%4===2&&(st>=10||choice==='surge')&&st!==14;
            const open=swell||st===14&&!last&&(phase===3||phase===6||isChorus&&phase%3===take.open||isVerse&&iteration>0&&phase===1);
            const tom=space&&st%8===0;
            const voice=tom?'low':crash?'crash':ride?'ride':open?'open':'hat';
            const accent=styles.cymbals==='reggae'?st%4===2:st%4===0;
            add(voice,st,tom?88:crash?105:(accent?82+take.accent:st%2?44:57)+(ride?5:0));
          }
          let fill='none';
          if(s.type==='Fill')fill='full';
          else if(last&&rolls){
            if(s.fill==='full')fill='full';
            else if(s.fill==='half')fill='rolling';
            else if(s.fill==='short')fill='answer';
            else if(density==='sparse')fill=rise?'pickup':'none';
            else if(!next)fill='none';
            else if(!rise)fill=choice==='pulse'?'breath':'floor';
            else if(choice==='pulse')fill='pickup';
            else if(choice==='surge'&&cfg.fill>=45)fill='rolling';
            else fill=iteration?'answer':'climb';
          }else if(!last&&rolls&&phase===7&&density==='auto')fill='floor';
          if(fill!=='none'){
            if(last)ending=fill;
            const from=fill==='full'?0:fill==='rolling'?8:fill==='pickup'?14:12;
            for(let j=notes.length-1;j>=0;j--)if(notes[j].voice!=='kick'&&notes[j].step>=from)notes.splice(j,1);
            for(const [st,v,velocity] of turnarounds[fill]){
              if(cfg.bpm>175&&st%2)continue;
              add(v,st,velocity);
            }
          }
        }
        events.push(...notes);
      }
    }
    let out=s;
    if(!intact){
      const held=s.events.filter(n=>protectedHit(s,n));
      events=events.filter(n=>!protectedHit(s,n)).concat(held).sort(sort);
      out={...s,events,composition:{choice,styles,memory,source,density,barEnergy,method,ending}};
      if(s.feel&&!copy){
        const shaped=shapeFeel(out,cfg,s.feel);
        // Keep inherited kicks bit-for-bit, even with a separate section feel.
        out.events=inherit?shaped.filter(n=>n.voice!=='kick').concat(events.filter(n=>n.voice==='kick')).sort(sort):shaped;
      }
    }
    history.push(out);seen.set(kind,history);
    plan.push({part:index+1,type:s.type,bars:length,method,ending,barEnergy,hits:out.events.length});
    return out;
  }
  input.forEach((s,i)=>sections.push(composePart(s,i)));
  const report=inspectPlaying(sections,cfg);
  return {choice,title:take.name,sections,plan,options:{...options},warnings:report.issues};
}

// NI Abbey Road 70s Drummer manual, sections 6.1 and 6.2, pages 43–49.
// Use the discrete full-open hit, and the primary alternating low tom.
const production=(()=>{
  const common={kick:36,snare:38,rim:39,ghost:40,stick:37,hat:42,open:80,pedal:44,
    ride:51,crash:49,high:47,mid:45,low:41,tightTip:66,shank:68,quarter:76,
    half:77,wide:78,bell:53,rideEdge:52,crashTip:48,centerL:81,centerR:83,
    softL:84,softR:86,kickOpen:60};
  const factory={open:{...common,kickHalf:82},tight:{...common,towel:101}};
  const factoryActive=cfg=>Object.hasOwn(factory,cfg.mapping)&&
    Object.entries(factory[cfg.mapping]).every(([id,n])=>cfg.maps?.[cfg.mapping]?.[id]===n)&&
    Object.keys(cfg.maps[cfg.mapping]).length===Object.keys(factory[cfg.mapping]).length;

  // Sixteenth-note positions. Fills replace the hands on beats three and four.
  const grooves={
    'Half-time swell':[[0,6,10,15],[8],'ride',2],
    'Broken backbeat':[[0,3,7,10,14],[4,12],'hat',2],
    'Motor drive':[[0,4,8,12],[4,12],'ride',2],
    'Island one-drop':[[8],[8],'hat',2,'stick'],
    'Disco lift':[[0,4,8,12],[4,12],'open',4],
    'Slow burn':[[0,7,10],[4,12],'ride',4,'stick'],
    'Sixteenth funk':[[0,3,6,10,13],[4,12],'hat',1],
    'Punk gallop':[[0,2,6,8,10,14],[4,12],'hat',2]
  };
  const fills={
    'Descending pairs':'snare snare high high mid mid low low',
    'Floor answer':'snare - ghost - low - low -',
    'Snare crescendo':'ghost snare snare snare snare snare rim -',
    'Triplet cascade':'snare high high mid mid low',
    'Cross-stick pickup':'stick - - stick - - snare -',
    'Reverse climb':'low - mid - high - rim snare',
    'Stop on four':'snare high mid low crash - - -',
    'Ghost pickup':'- - ghost ghost snare - ghost snare'
  };
  function pattern(s,bar,title){
    if(s.frozen)throw Error('Unlock this section first.');
    const groove=grooves[title],fill=fills[title];
    if(!groove&&!fill)throw Error('Choose a pattern.');
    const affected=n=>n.bar===bar&&(groove||atTick(n)>=1920&&!['kick','pedal'].includes(n.voice));
    const events=s.events.filter(n=>!affected(n)||protectedHit(s,n));
    function add(voice,tick,velocity){
      const hit={voice,bar,tick,velocity,offset:0};
      if(voice!=='-'&&!protectedHit(s,hit))events.push(hit);
    }
    if(groove){
      const [kicks,snares,hand,stride,snare='snare']=groove;
      kicks.forEach(t=>add('kick',240*t,t%4?92:108));
      snares.forEach(t=>add(snare,240*t,104));
      for(let t=hand==='open'?2:0;t<16;t+=stride)add(hand,240*t,t%4?61:86);
    }else{
      const notes=fill.split(' ');
      notes.forEach((v,i)=>add(v,1920+i*1920/notes.length,v==='ghost'?35:76+6*i));
    }
    return {...s,events:events.sort((a,b)=>a.bar-b.bar||atTick(a)-atTick(b))};
  }
  const groups={Kick:['kick'],Snare:['rim','snare','ghost','stick'],Hats:['hat','open','pedal'],
    Toms:['high','mid','low'],Cymbals:['ride','crash']};
  function testMidi(target){
    const clips=probe().map((s,i)=>({...s,type:voices[i].label+' '+noteFor(voices[i],target)}));
    for(const [art,[voice,label]] of Object.entries(expression.arts)){
      if(!expression.mapped(target,art))continue;
      clips.push({type:label+' '+target.maps[target.mapping][art],bars:1,
        events:clips[0].events.map(n=>({...n,voice,art}))});
    }
    return midi(clips,target);
  }
  function files(project){
    const {sections,cfg}=project;
    const result=[],encode=t=>new TextEncoder().encode(t);
    const put=(name,data)=>result.push({name,data:typeof data==='string'?encode(data):data});
    const seq=schedule(sections,cfg);
    if(!seq.length)throw Error('Add some hits before exporting.');
    const check=inspectPlaying(sections,cfg);
    const fallback=[...new Set(seq.filter(n=>n.art&&!expression.mapped(cfg,n.art)).map(n=>n.art))];
    const report={bpm:cfg.bpm,channel:+cfg.channel+1,mapping:cfg.mapping,factory:factoryActive(cfg),
      strokes:check.strokes,notes:seq.length,merged:check.strokes-seq.length,baseVoiceFallbacks:fallback,
      warnings:check.issues,hatTransitions:check.hatTransitions,workload:expression.workload(check).flags};
    put('Full Song.mid',midi(sections,cfg,seq));
    if(Object.hasOwn(factory,cfg.mapping)){
      put('Calibration/'+cfg.mapping+'-check.mid',testMidi({...cfg,bpm:90,channel:0}));
      const rows=voices.map(v=>[v.label,noteFor(v,cfg)]);
      for(const [art,[,label]] of Object.entries(expression.arts)){
        if(expression.mapped(cfg,art))rows.push([label,cfg.maps[cfg.mapping][art]]);
      }
      put('Calibration/Checklist.csv',['Bar,Articulation,MIDI,Observed',...rows.map(([label,n],i)=>[i+1,label,n,''].join(','))].join('\n'));
    }
    // Split after scheduling so anticipations and grace notes stay sample-aligned in Live.
    for(const [group,ids] of Object.entries(groups)){
      const hits=seq.filter(h=>ids.includes(h.voice));
      if(hits.length)put('Parts/'+group+'.mid',midi(sections,cfg,hits));
    }
    let bar=1;
    const cues=['Start bar,Bars,Section,Energy'];
    sections.forEach((s,i)=>{
      cues.push([bar,s.bars,s.type,s.energy].join(','));
      put('Clips/'+String(i+1).padStart(2,'0')+' '+s.type+'.mid',midi([s],cfg));
      bar+=s.bars;
    });
    put('Arrangement.csv',cues.join('\n'));
    put('Room.csv',live.room(sections));
    put('Quality.json',JSON.stringify(report,null,2));
    put('Project.json',JSON.stringify(project,null,2));
    put('Readme.txt',[
      'Ableton Live • '+cfg.bpm+' BPM • 4/4 • '+cfg.mapping+' • MIDI channel '+report.channel,
      'Set the tempo. Drop Full Song.mid at 1.1.1 or align all Parts on separate tracks at 1.1.1.',
      'Use only one version. Route to your drum instrument and check its note assignments.',
      'Clips are standalone sections. Early hits at clip boundaries may shift. Room.csv gives manual dB moves.',
      report.warnings.length+' playability warnings, '+report.workload.length+' workload alerts, '+report.merged+' merged notes.',
      report.hatTransitions.length+' rapid opening changes to audition. See hatTransitions in Quality.json.',
      'Articulations using base voices: '+(fallback.join(', ')||'none')+'. See Quality.json.'
    ].join('\n'));
    return {result,report};
  }
  return {testMidi,factory,factoryActive,grooves,fills,pattern,files};
})();

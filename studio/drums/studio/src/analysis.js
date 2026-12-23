// Local Standard MIDI File reader. Keep source ticks until the user imports.
function parseSMF(input){
  const bytes=new Uint8Array(input);
  let p=0,limit=bytes.length,events=0;
  function expect(ok,message){if(!ok)throw Error(message)}
  function take(n){
    expect(p+n<=limit,'Truncated MIDI data.');
    const data=bytes.subarray(p,p+n);p+=n;return data;
  }
  function byte(){expect(p<limit,'Unexpected end of track.');return bytes[p++]}
  function uint(n){let v=0;while(n--)v=v*256+byte();return v}
  function delta(){
    let v=0;
    for(let i=0;i<4;i++){const b=byte();v=v*128+(b&127);if(b<128)return v}
    throw Error('Invalid MIDI variable length.');
  }
  function chunk(name){
    expect(String.fromCharCode(...take(4))===name,'Expected '+name+' MIDI chunk.');
    const n=uint(4);expect(n<=limit-p,'Incomplete MIDI chunk.');return p+n;
  }
  expect(limit<=8388608,'Choose a MIDI clip under 8 MiB.');
  const header=chunk('MThd');
  expect(header>=14,'Short MIDI header.');
  const format=uint(2),tracks=uint(2),ppq=uint(2);
  expect(format<=1 && tracks>=1 && tracks<=512 && (format===1||tracks===1),'Use a format 0 or 1 MIDI file.');
  expect(ppq>0&&ppq<32768,'Use beat-based MIDI timing. SMPTE is unsupported.');
  p=header;
  const notes=[],controllers=[],tempos=[],names=[],ends=[],markers=[];
  let explicitMeter=false;
  for(let track=0;track<tracks;track++){
    limit=chunk('MTrk');
    let t=0,running=0,ended=false;
    const active=new Map();
    while(p<limit){
      expect(++events<=250000,'Select a shorter MIDI excerpt.');
      t+=delta();
      let status=byte();
      if(status<128){expect(running,'Missing MIDI status.');p--;status=running}
      running=status<240?status:0;
      if(status===255){
        const type=byte(),data=take(delta());
        if(type===47){expect(!data.length,'Invalid track ending.');ended=true;break}
        if(type===81){
          const us=data[0]*65536+data[1]*256+data[2];
          expect(data.length===3&&us>0,'Invalid tempo.');
          tempos.push({t,us});
        }
        if(type===88){
          expect(data.length===4&&data[0]===4&&data[1]===2,'This clip changes meter or uses a meter other than 4/4.');
          explicitMeter=true;
        }
        if(type===3||type===6){
          const label=new TextDecoder().decode(data.subarray(0,120));
          if(type===3)names[track]=label;else markers.push({t,label});
        }
        continue;
      }
      if(status===240||status===247){take(delta());continue}
      expect(status<240,'Unsupported system event.');
      const kind=status>>4,ch=(status&15)+1,a=byte(),b=kind===12||kind===13?0:byte();
      expect(a<=127&&b<=127,'Invalid MIDI data byte.');
      const key=ch*128+a;
      if(kind===9&&b){
        const hit={track,ch,t,note:a,velocity:b};
        notes.push(hit);
        if(!active.has(key))active.set(key,{items:[],index:0});
        active.get(key).items.push(hit);
      }else if(kind===8||kind===9){
        const q=active.get(key);
        if(q&&q.index<q.items.length){const hit=q.items[q.index++];hit.duration=t-hit.t}
      }else if(kind===11)controllers.push({track,ch,t,cc:a,value:b});
    }
    expect(ended,'Missing end-of-track marker.');
    ends.push(t);p=limit;limit=bytes.length;
  }
  expect(notes.length,'No MIDI notes found.');
  notes.sort((a,b)=>a.t-b.t);
  const changes=[{t:0,us:500000}];
  for(const x of tempos.sort((a,b)=>a.t-b.t)){
    if(x.t===changes.at(-1).t)changes.pop();
    if(x.us!==changes.at(-1)?.us)changes.push(x);
  }
  return {format,tracks,ppq,notes,controllers,names,ends,markers,explicitMeter,tempos:changes,explicitTempo:!!tempos.length};
}
function analyse(file,{track=-1,ch=0,grid=16,mapping='gm',maps={},overrides={},name='Clip'}={}){
  const {ppq}=file;
  const selected=h=>(track<0||track===h.track)&&(!ch||ch===h.ch);
  const notes=file.notes.filter(selected);
  if(!notes.length)throw Error('No notes on this track and channel.');
  const lookup={};
  for(const v of voices)lookup[noteFor(v,{mapping,maps})]??=v.id;
  const articulations={};
  if(['open','tight'].includes(mapping))for(const [id,note] of Object.entries(maps[mapping]||{})){
    if(!Object.hasOwn(expression.arts,id))continue;
    lookup[note]=expression.arts[id][0];articulations[note]=id;
  }
  Object.assign(lookup,overrides);
  const bars=Math.max(1,Math.floor(notes.at(-1).t/(4*ppq))+1,
    Math.ceil((track<0?Math.max(...file.ends):file.ends[track])/(4*ppq)));
  const groups=new Map(),stride=ppq*4/grid;
  let tempoIndex=0;
  const rows=notes.map(n=>{
    while(file.tempos[tempoIndex+1]?.t<=n.t)tempoIndex++;
    const us=file.tempos[tempoIndex].us;
    const nearest=Math.round(n.t/stride);
    const diff=n.t-nearest*stride;
    const ms=diff*us/(1000*ppq);
    const voice=lookup[n.note]||null;
    const art=articulations[n.note];
    const hit={...n,voice,...(art&&expression.arts[art][0]===voice?{art}:{}),offsetMs:Number(ms.toFixed(3)),onBeat:nearest%(grid/4)===0,
      near:Math.abs(ms)<=Math.min(30,stride*us/ppq/1000*.35)};
    if(!groups.has(n.note))groups.set(n.note,[]);
    groups.get(n.note).push(hit);
    return hit;
  });
  const average=a=>a.length?Number((a.reduce((x,y)=>x+y,0)/a.length).toFixed(2)):null;
  const median=a=>{
    if(!a.length)return null;
    a.sort((a,b)=>a-b);
    return Number(((a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2).toFixed(2));
  };
  const stats=[...groups].sort(([a],[b])=>a-b).map(([note,h])=>{
    const near=h.filter(x=>x.near);
    const velocities=h.map(x=>x.velocity);
    return {note,voice:h[0].voice,count:h.length,mean:average(velocities),
      min:velocities.reduce((a,b)=>Math.min(a,b)),max:velocities.reduce((a,b)=>Math.max(a,b)),
      beat:average(near.filter(n=>n.onBeat).map(n=>n.velocity)),
      between:average(near.filter(n=>!n.onBeat).map(n=>n.velocity)),
      medianMs:median(near.map(n=>n.offsetMs)),near:near.length};
  });
  return {name,track,ch,grid,mapping,ppq,bars,stats,rows,tempos:file.tempos,
    bpm:Number((60000000/file.tempos[0].us).toFixed(3)),explicitMeter:file.explicitMeter,
    explicitTempo:file.explicitTempo,markers:file.markers,controllers:file.controllers.filter(selected),
    quantized:rows.every(r=>Math.abs(r.offsetMs)<.001)};
}
function importPart(report,type,id){
  if(report.bars>64)throw Error('Import up to 64 bars at a time. Export a shorter selection in your DAW.');
  const s=makeSection(type,report.bars,id);
  const seen=new Set(),perBar=new Map();
  for(const h of report.rows){
    if(!h.voice)throw Error('Assign or explicitly skip every unknown note.');
    if(h.voice==='skip')continue;
    const pos=Math.min(s.bars*3840-1,Math.round(h.t*960/report.ppq));
    const key=h.voice+'/'+pos;
    if(seen.has(key))throw Error('Two hits share one voice and tick. Select a single track or adjust note assignments.');
    seen.add(key);
    const bar=Math.floor(pos/3840),tick=pos%3840;
    if(!perBar.has(bar))perBar.set(bar,new Set());
    perBar.get(bar).add(tick);
    if(perBar.get(bar).size>128)throw Error('Over 128 distinct positions in one bar. Isolate the drums first.');
    const hit={bar,tick,offset:0,voice:h.voice,velocity:h.velocity};
    if(h.art)hit.art=h.art;
    if(h.duration>0)hit.lengthTicks=Math.max(1,Math.round(h.duration*960/report.ppq));
    s.events.push(hit);
  }
  if(!s.events.length)throw Error('No drum hits selected.');
  s.frozen=true;
  s.source={name:report.name,track:report.track,channel:report.ch,ppq:report.ppq,
    mapping:report.mapping,assignments:report.stats.map(({note,voice})=>({note,voice})),tempos:report.tempos};
  return s;
}

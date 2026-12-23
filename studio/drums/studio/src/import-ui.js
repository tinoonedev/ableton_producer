let sourceFile,sourceName,report,overrides={},requestNumber=0;
const labMessage=text=>$('labStatus').textContent=text;
for(const kind of Object.keys(E.types))$('partPick').append(option(kind,kind));
$('partPick').value='Verse';
function populateChannels(){
  const track=+$('trackPick').value;
  const channels=[...new Set(sourceFile.notes.filter(n=>track<0||track===n.track).map(n=>n.ch))].sort((a,b)=>a-b);
  $('channelPick').replaceChildren(...channels.map(c=>option(c,'Channel '+c)));
  $('channelPick').value=String(channels.includes(10)?10:channels[0]);
}
function readReport(){
  return E.analyse(sourceFile,{name:sourceName,track:+$('trackPick').value,ch:+$('channelPick').value,
    mapping:$('mapPick').value,grid:+$('refPick').value,maps:cfg.maps,overrides});
}
function refreshReport(){
  report=null;
  $('insertMidi').disabled=$('saveAnalysis').disabled=true;
  $('labRows').replaceChildren();
  $('labSummary').textContent='';
  try{
    report=readReport();
    const r=report;
    $('labSummary').textContent=[r.name,r.bars+' bars',r.rows.length+' hits',r.ppq+' PPQ',
      r.explicitTempo?r.bpm+' BPM at start':'120 BPM assumed',r.explicitMeter?'4/4':'4/4 assumed',
      r.tempos.length>1?'Variable tempo':'',r.controllers.length+' controller events'].filter(Boolean).join(' · ');
    const warnings=[];
    if(r.quantized)warnings.push('All hits align with this grid. No microtiming detected.');
    if(r.mapping!=='gm')warnings.push('Check candidate notes against the source kit.');
    if(r.stats.some(x=>!x.voice))warnings.push('Resolve unassigned notes or choose Skip.');
    if(r.stats.some(x=>x.voice==='skip'))warnings.push('Skipped notes are excluded from insertion.');
    if(r.bars>64)warnings.push('Analysis only for files longer than 64 bars.');
    if(r.tempos.length>1)warnings.push('Insertion uses a single song tempo.');
    for(const x of r.stats){
      const tr=create('tr'),assignment=create('td'),pick=create('select');
      pick.setAttribute('aria-label','MIDI '+x.note+' assignment');
      pick.append(option('','Unassigned'),...E.voices.map(v=>option(v.id,v.label)),option('skip','Skip'));
      pick.value=x.voice||'';
      pick.onchange=()=>{overrides[x.note]=pick.value;refreshReport()};
      assignment.append(pick);
      tr.append(create('td','',String(x.note)),assignment);
      for(const value of [x.count,x.min+'–'+x.max,x.mean,x.beat,x.between,x.near+'/'+x.count,x.medianMs])
        tr.append(create('td','',String(value??'—')));
      $('labRows').append(tr);
    }
    $('insertMidi').disabled=r.bars>64||r.stats.some(x=>!x.voice)||r.stats.every(x=>x.voice==='skip');
    $('saveAnalysis').disabled=false;
    labMessage(warnings.join(' '));
  }catch(e){labMessage(e.message)}
  syncFeel();expReset();
}
$('midiFile').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  const serial=++requestNumber;
  $('labBody').hidden=true;sourceFile=null;report=null;overrides={};syncFeel();expReset();labMessage('Reading MIDI…');
  e.target.value='';
  try{
    if(file.size>8388608)throw Error('Choose a MIDI clip under 8 MiB.');
    const data=await file.arrayBuffer();if(serial!==requestNumber)return;
    sourceFile=E.parseSMF(data);sourceName=file.name;
    const tracks=[...new Set(sourceFile.notes.map(h=>h.track))].sort((a,b)=>a-b);
    $('trackPick').replaceChildren(option(-1,'All tracks'),...tracks.map(i=>option(i,(i+1)+' · '+(sourceFile.names[i]||'Track '+(i+1)))));
    $('trackPick').value=String(tracks.find(i=>/drum|percussion/i.test(sourceFile.names[i]||''))??sourceFile.notes.find(h=>h.ch===10)?.track??tracks[0]);
    $('mapPick').value=cfg.mapping;
    populateChannels();$('labBody').hidden=false;refreshReport();
  }catch(err){if(serial===requestNumber)labMessage(err.message)}
};
$('trackPick').onchange=()=>{populateChannels();refreshReport()};
$('mapPick').onchange=()=>{overrides={};refreshReport()};
$('channelPick').onchange=$('refPick').onchange=refreshReport;
$('saveAnalysis').onclick=()=>{
  if(report)download(JSON.stringify(report,null,2),(filename(sourceName)||'clip')+'-analysis.json','application/json');
};
$('insertMidi').onclick=()=>{
  if(!report)return;
  if(sections.length>=64)return labMessage('Maximum 64 sections.');
  try{
    const part=E.importPart(report,$('partPick').value,counter);
    stop();counter++;sections.splice(++selected,0,part);bar=0;render();
    labMessage('Inserted '+part.events.length+' hits at '+cfg.bpm+' BPM. Section locked. Undo to remove.');
  }catch(e){labMessage(e.message)}
  syncFeel();expReset();
};

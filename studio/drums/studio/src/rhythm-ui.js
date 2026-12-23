function division(){return Number($('division').value)||16}
function drawSteps(grid,s){
  const count=division(),stride=3840/count;
  const ticks=new Set(Array.from({length:count},(_,i)=>i*stride));
  for(const n of s.events)if(n.bar===bar)ticks.add(E.atTick(n));
  const columns=[...ticks].sort((a,b)=>a-b);
  grid.style.setProperty('--cols',ticks.size);grid.style.gridTemplateColumns='134px repeat('+columns.length+',minmax(28px,1fr))';
  grid.style.minWidth=(140+columns.length*34)+'px';
  for(const t of columns){
    const text=t%stride?'·':t%960===0?String(1+t/960):count===16?['','e','&','a'][t%960/240]:String(1+(t%960)/stride);
    const header=create('div','stepnum'+(t%960===0?' beat':''),text);
    header.title='Tick '+t+(t%stride?' · existing off-grid position':'');
    grid.append(header);
  }
  $('hatTake').disabled=!!s.frozen||!!s.locks?.includes('hats');
  $('hatMode').textContent=s.hatGrid?'Hats · '+s.hatGrid+' per bar':'Hats · genre';
  return columns;
}
$('division').onchange=()=>{stop();renderGrid()};
$('hatTake').onclick=()=>{
  stop();
  const s=sections[selected];
  if(s.frozen||s.locks?.includes('hats'))return;
  if(!s.events.some(n=>['open','hat'].includes(n.voice)))return toast('No hi-hat passage in this section.');
  s.hatGrid=division();
  const manual=s.events.filter(n=>['hat','open'].includes(n.voice)&&s.edits?.[[n.bar,E.atTick(n)/240,'hats'].join('/')]);
  s.events=E.hatTake(s,cfg,s.events,s.hatGrid).concat(manual);
  render();
};
$('hatClear').onclick=()=>{
  const s=sections[selected];if(!s.hatGrid)return;
  delete s.hatGrid;render();toast('Genre hats will return on the next regeneration.');
};
function kitLabel(cfg){
  return ({gm:'General MIDI',abbey:'Abbey Road legacy',open:'Open Kit',tight:'Tight Kit'})[cfg.mapping];
}
function mapMessage(cfg){
  if(E.production.factoryActive(cfg))return kitLabel(cfg)+' · NI factory map. Check your Kontakt preset.';
  return cfg.mapping==='gm'?'General MIDI drum notes.':kitLabel(cfg)+' · '+Object.keys(cfg.maps?.[cfg.mapping]||{}).length+' custom assignments. Use Kit map for NI defaults.';
}
const extraNotes=Object.entries(E.expression.arts).map(([id,a])=>({id,label:a[1],abbey:null}));
function drawMap(){
  const target=cfg.mapping;
  const editable=['open','tight'].includes(target);
  $('assignments').replaceChildren();
  $('factoryMap').disabled=$('saveMap').disabled=!editable;
  $('mapStatus').textContent=editable?'Edit MIDI numbers for this project. Empty fields use the candidate note.':'Choose Open Kit or Tight Kit under Drum mapping to edit its notes.';
  if(!editable)return;
  for(const v of [...E.voices,...extraNotes]){
    const label=create('label','',v.label);
    const input=create('input');
    input.type='number';input.min=0;input.max=127;input.placeholder=v.abbey??'Base note';
    input.value=cfg.maps?.[target]?.[v.id]??'';
    input.id='map-'+v.id;label.append(input);$('assignments').append(label);
  }
}
$('saveMap').onclick=()=>{
  const target=cfg.mapping;if(!['open','tight'].includes(target))return;
  const notes={},used=new Set();
  for(const v of [...E.voices,...extraNotes]){
    const field=$('map-'+v.id),raw=field.value;
    if(v.abbey===null&&raw===''&&!field.validity?.badInput)continue;
    const value=raw===''?v.abbey:Number(raw);
    if(!Number.isInteger(value)||value<0||value>127||field.validity?.badInput)return toast('Use MIDI numbers from 0 to 127.');
    if(used.has(value))return toast('Choose a distinct MIDI note for each voice.');
    used.add(value);if(raw!=='')notes[v.id]=value;
  }
  cfg.maps={...cfg.maps,[target]:notes};
  render();if(sourceFile)refreshReport();toast(kitLabel(cfg)+' assignments saved in project');
};
$('calibration').ontoggle=()=>{if($('calibration').open)drawMap()};
function uniqueMap(notes){
  const values=E.voices.map(v=>notes[v.id]??v.abbey);
  for(const {id} of extraNotes)if(Object.hasOwn(notes,id))values.push(notes[id]);
  return new Set(values).size===values.length;
}
function validMaps(m){
  if(m===undefined)return true;
  return !!m&&typeof m==='object'&&Object.entries(m).every(([kit,notes])=>
    // The Arranger uses GM low tom 45, while native Studio projects use floor tom 43.
    kit === 'gm' ? notes?.low === 45 && Object.keys(notes).length === 1 :
    ['open','tight'].includes(kit)&&notes&&typeof notes==='object'&&!Array.isArray(notes)&&uniqueMap(notes)&&
    Object.entries(notes).every(([id,n])=>(E.voices.some(v=>v.id===id)||Object.hasOwn(E.expression.arts,id))&&Number.isInteger(n)&&n>=0&&n<=127));
}
$('probe').onclick=()=>{
  const target={channel:0,bpm:90,mapping:cfg.mapping==='gm'?'abbey':cfg.mapping,maps:cfg.maps};
  download(E.production.testMidi(target),'Abbey-70s-'+target.mapping+'-check.mid','audio/midi');
};

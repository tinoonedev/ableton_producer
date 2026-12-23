// Audition a disposable copy. Only Apply writes to the editor and undo history.
let loadedFeel;
const sayFeel=text=>$('feelStatus').textContent=text;
function requestedFeel(){
  const choice=$('feelSource').value||'grunge';
  let profile=E.stockFeels[choice];
  if(choice==='reference'){
    if(!report)throw Error('Choose a MIDI clip in the analyser first.');
    profile=E.learnFeel(report);
  }
  if(choice==='loaded')profile=loadedFeel;
  if(choice==='saved')profile=sections[selected]?.feel?.profile;
  if(!profile)throw Error('Select an available profile or load a profile JSON.');
  return {profile,timing:Number($('pocketAmount').value),dynamics:Number($('accentAmount').value),
    ghosts:!!$('ghostOption').checked,hats:!!$('openOption').checked};
}
function syncFeel(){
  const s=sections[selected];if(!s)return;
  $('timePct').textContent=$('pocketAmount').value+'%';
  $('accentPct').textContent=$('accentAmount').value+'%';
  $('feelContext').textContent='Section '+(selected+1)+' · '+s.type+' · '+s.bars+' bars · '+
    (s.frozen?'Locked. Unlock the section to try B.':s.feel?'Active rule · '+s.feel.profile.name:'No rule applied');
  $('clearFeel').disabled=!s.feel||!!s.frozen;
  let valid=false;
  try{
    const f=requestedFeel();
    $('feelInfo').textContent=f.profile.name+'  /  '+Object.entries(f.profile.lanes).map(([v,l])=>
      v+' '+(l.timing?(l.timing[1]>0?'+':'')+l.timing[1]+' ms':'velocity only')+
      (l.count?' ('+l.count+' hits)':'')).join('  ·  ');
    valid=true;
  }catch(e){$('feelInfo').textContent=e.message}
  $('saveFeel').disabled=!valid;
  for(const id of ['listenB','pair','commitB'])$(id).disabled=!!s.frozen||!valid;
}
function compareFeel(action){
  try{
    const a=sections[selected];
    if(a.frozen)throw Error('Unlock this section first.');
    const f=requestedFeel();
    const b={...a,feel:f,events:E.shapeFeel(a,cfg,f)};
    const original=E.midi([a],cfg),comparisonBytes=E.midi([b],cfg);
    if(original.length===comparisonBytes.length&&original.every((v,i)=>v===comparisonBytes[i]))return sayFeel('No audible change. Check locks, profile coverage and amounts.');
    action(a,b);
  }catch(e){sayFeel(e.message)}
}
$('listenA').onclick=()=>{play('section');sayFeel('A · current performance')};
$('listenB').onclick=()=>compareFeel((a,b)=>{play('section',b);sayFeel('B · '+b.feel.profile.name+' · '+b.events.length+' hits')});
$('endAB').onclick=()=>{stop();sayFeel('Stopped')};
$('pair').onclick=()=>compareFeel((a,b)=>{
  const files=[{name:'A-current.mid',data:E.midi([a],cfg)},{name:'B-performance.mid',data:E.midi([b],cfg)},
    {name:'Performance.json',data:new TextEncoder().encode(JSON.stringify(b.feel,null,2))}];
  download(E.zip(files),name()+'-section-'+(selected+1)+'-AB.zip','application/zip');
  sayFeel('Both takes exported at '+cfg.bpm+' BPM. Use the same kit for each.');
});
$('commitB').onclick=()=>compareFeel((a,b)=>{
  stop();sections[selected]=b;render();sayFeel('B applied. Undo to return to A.');
});
$('clearFeel').onclick=()=>{
  if(sections[selected].frozen)return;
  delete sections[selected].feel;
  if($('feelSource').value==='saved')$('feelSource').value='grunge';
  render();sayFeel('Rule removed. Current notes retained.');
};
function fillSettings(f){
  $('pocketAmount').value=f.timing;$('accentAmount').value=f.dynamics;
  $('ghostOption').checked=f.ghosts;$('openOption').checked=f.hats;
}
for(const id of ['feelSource','pocketAmount','accentAmount','ghostOption','openOption']){
  $(id).oninput=()=>{
    stop();sayFeel('');
    if(id==='feelSource'&&$('feelSource').value==='saved'&&sections[selected].feel)fillSettings(sections[selected].feel);
    syncFeel();
  };
}
$('useFeel').onclick=()=>{
  $('feelSource').value='reference';$('feel').open=true;syncFeel();
  phoneGo('Feel','feel');$('feel').scrollIntoView?.({block:'center'});
};
$('saveFeel').onclick=()=>{
  try{const f=requestedFeel();download(JSON.stringify(f,null,2),(filename(f.profile.name)||'drummer')+'-feel.json','application/json')}
  catch(e){sayFeel(e.message)}
};
$('readFeel').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    if(file.size>65536)throw Error();
    const f=JSON.parse(await file.text());
    if(!E.validFeel(f))throw Error();
    loadedFeel=f.profile;
    $('feelSource').value='loaded';fillSettings(f);syncFeel();sayFeel('Loaded '+loadedFeel.name);
  }catch{sayFeel('Choose a valid Drumforge performance profile JSON.')}
  e.target.value='';
};

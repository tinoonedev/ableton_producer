let candidates=null,activeChoice='pulse';
const composerControls=['songKick','songSnare','songCymbals','songOrigin','songRecall','songTurns'];
const compositionStatus=text=>$('composeStatus').textContent=text;
function resetComposer(){
  candidates=null;
  $('songOptions').hidden=true;
  compositionStatus('');
}
function syncComposer(){
  if(candidates&&candidates.original!==last)resetComposer();
  if(candidates)$('songPart').textContent='▶ '+(selected+1)+' · '+sections[selected].type;
}
for(const id of composerControls.slice(0,3)){
  $(id).append(option('','Session style'));
  for(const [key,g] of Object.entries(E.genres))$(id).append(option(key,g.name));
}
for(const id of composerControls)$(id).onchange=()=>{stop();resetComposer()};
$('songPreset').onclick=()=>{
  stop();resetComposer();
  $('songKick').value='hiphop';$('songSnare').value='grunge';$('songCymbals').value='psychedelic';
  compositionStatus('Hip-hop kick · grunge snare · psychedelic cymbals. Compose when ready.');
};
function songSettings(){
  return {kick:$('songKick').value||cfg.genre,snare:$('songSnare').value||cfg.genre,
    cymbals:$('songCymbals').value||cfg.genre,source:$('songOrigin').value||'generate',
    memory:$('songRecall').value||'evolve',fills:$('songTurns').value||'auto'};
}
function showChoice(key){
  stop();
  activeChoice=key;
  const result=candidates.takes[key];
  const map=$('songMap'),tabs=$('songTabs');
  tabs.replaceChildren();map.replaceChildren();
  for(const [id,take] of Object.entries(candidates.takes)){
    const tab=create('button','quiet',take.title+' · '+take.plan.reduce((sum,p)=>sum+p.hits,0)+' hits');
    tab.setAttribute('aria-pressed',String(id===key));
    tab.onclick=()=>showChoice(id);tabs.append(tab);
  }
  let start=1;
  for(const p of result.plan){
    const row=create('div','phraseRow');
    const part=create('button','quiet',p.part+' · '+p.type);
    part.title='Select section '+p.part+' · bars '+start+'–'+(start+p.bars-1);
    part.onclick=()=>choose(p.part-1);
    const strip=create('div','energyStrip');
    for(const level of p.barEnergy){
      const stick=create('span');stick.style.height=Math.max(2,level)+'%';
      stick.style.background=E.types[p.type][1];
      stick.title='Bar ' + (start++) +' · '+level+'%';strip.append(stick);
    }
    row.append(part,strip,create('span','',p.method),create('span','',p.ending));
    map.append(row);
  }
  const warnings=result.warnings;
  compositionStatus(result.title+' · '+(start-1)+' bars · '+warnings.length+' playability warnings.'+
    (warnings.length?' First warning in section '+warnings[0].section+', bar '+warnings[0].bar+' · '+warnings[0].reason:''));
  syncComposer();
}
$('composeNow').onclick=()=>{
  stop();resetComposer();
  try{
    if(sections.every(s=>s.frozen))throw Error('Unlock at least one section to compose.');
    const settings=songSettings(),takes={};
    for(const key of Object.keys(E.arrangements))takes[key]=E.composeSong(sections,cfg,settings,key);
    candidates={original:last,takes};
    $('songOptions').hidden=false;
    showChoice('pulse');
  }catch(error){resetComposer();compositionStatus(error.message)}
};
function withSong(fn){
  if(!candidates||candidates.original!==last)return compositionStatus('Compose fresh takes after editing.');
  fn(candidates.takes[activeChoice]);
}
$('songOriginal').onclick=()=>withSong(()=>play('composition',sections));
$('songListen').onclick=()=>withSong(t=>play('composition',t.sections));
$('songPart').onclick=()=>withSong(t=>play('section',t.sections[selected]));
$('songEnd').onclick=stop;
$('songCommit').onclick=()=>withSong(t=>{
  if(t.warnings.length&&!confirm('This take has '+t.warnings.length+' playability warnings. Apply it for editing?'))return;
  stop();sections=structuredClone(t.sections);resetComposer();render();
  compositionStatus('Applied '+t.title+'. Save a version to keep this song. Undo restores the previous take.');
});
$('songDownload').onclick=()=>withSong(()=>{
  const files=[{name:'Original.mid',data:E.midi(sections,cfg)}];
  const enc=x=>new TextEncoder().encode(JSON.stringify(x));
  for(const t of Object.values(candidates.takes)){
    const folder=t.title+'/';
    labels(t).forEach((label,i)=>files.push({name:folder+'Patterns/'+label+'.mid',data:E.midi([t.sections[i]],cfg)}));
    files.push({name:folder+'Full Song.mid',data:E.midi(t.sections,cfg)},
      {name:folder+'Project.json',data:enc({...snapshot(),sections:t.sections})},
      {name:folder+'Arrangement.json',data:enc({settings:t.options,plan:t.plan,warnings:t.warnings})});
  }
  download(E.zip(files),name()+'-three-takes.zip','application/zip');
});

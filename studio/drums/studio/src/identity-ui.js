const I=E.identity;
let drummer=null,idFeel,idPreview=null,idKey='',idSaved;
const idSay=t=>$('idReviewText').textContent=t;
function clearIdentity(){
  idPreview=null;idSay('');
  for(const id of ['idApply','idPack','idB'])$(id).disabled=true;
}
function idSetFeel(profile){
  clearIdentity();idFeel=profile;
  $('idSource').textContent='Feel · '+profile.name+' · '+Object.keys(profile.lanes).join(', ');
}
function idPopulate(p){
  idSetFeel(p.profile);
  $('idName').value=p.name;$('idAmount').value=String(p.amount);
  $('idFreedom').value=String(p.freedom);$('idMemory').value=String(p.memory);
  $('idFill').value=p.signature;$('idVariant').value=String(p.variant||1);
}
function idRead(){
  const p={name:$('idName').value.trim(),profile:idFeel,amount:parseFloat($('idAmount').value),
    freedom:parseFloat($('idFreedom').value),memory:+$('idMemory').value,
    signature:$('idFill').value,variant:parseFloat($('idVariant').value)};
  if(!I.valid(p))throw Error('Use a name, percentages from 0 to 100 and a take from 1 to 999.');
  return p;
}
function syncIdentity(){
  if(idKey!==last){idKey=last;clearIdentity()}
  if(idSaved!==drummer){
    idSaved=drummer;
    idPopulate(drummer||I.presets.stone);
    $('idPreset').value=drummer?'':'stone';
  }
  $('idRestore').disabled=!drummer;
  $('idCurrent').textContent=(drummer?'Song drummer · '+drummer.name+' · Take '+drummer.variant:'No drummer saved with this song')+
    ' · '+sections.filter(s=>!s.frozen).length+' unlocked sections';
}
$('idPreset').onchange=()=>{stop();idPopulate(I.presets[$('idPreset').value])};
$('idRestore').onclick=()=>{if(drummer){idPopulate(drummer);$('idPreset').value=''}};
for(const id of ['idName','idAmount','idFreedom','idMemory','idFill','idVariant']){
  $(id).oninput=()=>{if(idPreview)stop();clearIdentity()};
}
function idAction(id,fn){
  $(id).onclick=()=>{try{fn()}catch(e){idSay(e.message)}};
}
idAction('idLearn',()=>{
  const approved=results.map(x=>x.item).filter(x=>x.approved);
  idSetFeel(E.grooves.profile(approved,approved.length+' approved patterns'));
});
idAction('idRef',()=>{
  if(!report)throw Error('Open a drum clip in Groove analyser first.');
  idSetFeel(E.learnFeel(report));
});
idAction('idSave',()=>download(JSON.stringify(idRead(),null,2),name()+'-drummer.json','application/json'));
$('idImport').onchange=async()=>{
  const file=$('idImport').files[0];if(!file)return;
  try{
    if(file.size>500000)throw Error('Choose a drummer JSON under 500 KB.');
    const p=JSON.parse(await file.text());
    if(!I.valid(p))throw Error('Invalid 1.9 drummer profile.');
    idPopulate(p);$('idPreset').value='';idSay('Profile loaded. Review before applying.');
  }catch(e){idSay(e.message)}
  finally{$('idImport').value=''}
};
idAction('idReview',()=>{
  stop();clearIdentity();
  if(sections.every(s=>s.frozen))throw Error('Unlock a section to try a drummer.');
  const p=idRead(),b=I.performSong(sections,cfg,p),a=E.inspectPlaying(sections,cfg);
  const lines=[p.name+' · '+a.strokes+' → '+b.strokes+' strokes · '+a.issues.length+' → '+b.issues.length+' playability warnings · '+b.load.flags.length+' workload alerts'];
  for(const r of b.plan)lines.push(r.section+' · '+r.type+' → '+r.next+' · '+r.ending+
    (r.recalls.length?' · Kick from section '+r.recalls[0].source+' in bars '+r.recalls.map(x=>x.bar).join(', '):''));
  for(const x of b.issues.slice(0,6))lines.push('Section '+x.section+', bar '+x.bar+' · '+x.reason);
  idSay(lines.join('\n'));idPreview={p,b};
  for(const id of ['idApply','idPack','idB'])$(id).disabled=false;
});
$('idStop').onclick=stop;
$('idA').onclick=()=>play('song');
$('idB').onclick=()=>{if(idPreview)play('composition',idPreview.b.sections)};
idAction('idApply',()=>{
  if(!idPreview)return;
  const {p,b}=idPreview;
  if(b.issues.length&&!confirm('Apply with '+b.issues.length+' remaining playability warnings?'))return;
  stop();drummer=p;sections=b.sections;clearIdentity();render();idSay('Applied. Undo restores the previous performance.');
});
idAction('idPack',()=>{
  if(!idPreview)return;
  const {p,b}=idPreview,enc=x=>new TextEncoder().encode(JSON.stringify(x,null,2));
  const files=[{name:'Drummer.json',data:enc(p)},{name:'Review.json',data:enc({plan:b.plan,issues:b.issues,load:b.load})}];
  for(const [folder,project] of [['A/',snapshot()],['B/',{...snapshot(),sections:b.sections,drummer:p}]]){
    files.push({name:folder+'Project.json',data:enc(project)},{name:folder+'Song.mid',data:E.midi(project.sections,cfg)});
    project.sections.forEach((s,i)=>files.push({name:folder+'Patterns/'+String(i+1).padStart(2,'0')+'-'+s.type+'.mid',data:E.midi([s],cfg)}));
  }
  download(E.zip(files),name()+'-song-drummer.zip','application/zip');
});

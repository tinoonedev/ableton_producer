let proposal=null,playerKey='';
const ranges={keepK:'kick',keepS:'snare',keepH:'hats',keepT:'kit'};
function playerOptions(){
  const keep={};
  for(const [id,key] of Object.entries(ranges))keep[key]=Number($(id).value);
  return {keep,left:$('lead').value==='L',variant:Number($('variant').value)||1,
    fill:$('finish').value||'keep',snare:$('snareMode').value||'keep',
    close:!!$('closeHats').checked,repair:!!$('repairParts').checked,reroll:!!$('rerollParts').checked};
}
const playerMessage=text=>$('playerState').textContent=text;
function invalidatePlayer(){
  proposal=null;
  for(const id of ['newPlay','playerSave','playerApply'])$(id).disabled=true;
  $('playerResults').replaceChildren();
  playerMessage('Check the full song or review a section take.');
}
function syncPlayer(){
  const s=sections[selected];
  if(!s)return;
  const target=sections[selected+1];
  $('whichPart').textContent='Section '+(selected+1)+' · '+s.type+' → '+(target?.type||'End')+(s.frozen?' · Locked. Unlock to change this section.':'');
  $('planTake').disabled=!!s.frozen;
  const key=selected+'|'+last;
  if(key!==playerKey){playerKey=key;invalidatePlayer()}
}
for(const id of [...Object.keys(ranges),'lead','finish','snareMode','variant','closeHats','repairParts','rerollParts']){
  $(id).oninput=()=>{
    if(id in ranges)$(id+'Val').textContent=$(id).value+'%';
    stop();invalidatePlayer();
  };
}
function showInspection(r,removed=[]){
  const box=$('playerResults');box.replaceChildren();
  const write=text=>box.append(create('div','',text));
  const names={LH:'Left hand',RH:'Right hand',LF:'Hat foot',RF:'Kick foot'};
  const counts={LH:0,RH:0,LF:0,RF:0};
  for(const h of r.assigned)counts[h.limb]++;
  write(Object.entries(names).map(([k,v])=>v+' '+counts[k]).join(' · '));
  const load=E.expression.workload(r);
  write('Peak strokes per second · '+Object.entries(load.peaks).map(([k,n])=>k+' '+n).join(' · ')+' · '+load.flags.length+' workload alerts');
  write(r.pedal.length+' hat state or pedal events · Ending '+r.finalHat);
  for(const h of r.hatTransitions.slice(0,12)){
    write('Hat · section '+h.section+' · tick '+h.tick+' · '+h.from+' → '+h.to+' in '+h.gapMs+' ms'+(h.protected?' (protected)':'')+' · '+h.cue);
  }
  if(r.hatTransitions.length>12)write('Export the report for all '+r.hatTransitions.length+' rapid opening changes.');
  const describe=(x,label)=>label+' · Section '+x.section+', bar '+x.bar+', beat '+x.beat+' · '+x.voice+' · '+x.reason+(x.protected?' (protected)':'');
  for(const x of removed)write(describe(x,'Proposed removal'));
  for(const x of r.issues.slice(0,100))write(describe(x,'Review'));
  if(r.issues.length>100)write('Showing the first 100 warnings. Export the report for the full list.');
  const part=r.assigned.filter(h=>h.si===selected);
  write('First strokes in section '+(selected+1)+' · '+part.slice(0,16).map(h=>h.voice+(h.grace?'*':'')+' '+h.limb).join(' / '));
}
function currentCheck(){return E.inspectPlaying(sections,cfg,{left:playerOptions().left})}
$('checkSong').onclick=()=>{
  invalidatePlayer();
  const r=currentCheck();
  showInspection(r);
  playerMessage('Current song · '+r.assigned.length+' of '+r.strokes+' strokes assigned · '+r.issues.length+' warnings.');
};
$('limbExport').onclick=()=>download(JSON.stringify(currentCheck(),null,2),name()+'-sticking.json','application/json');
$('planTake').onclick=()=>{
  stop();invalidatePlayer();
  if(sections[selected].frozen)return;
  const options=playerOptions();
  const result=E.playerTake(sections,cfg,selected,options);
  const {changed,removed,report:r}=result;
  showInspection(r,removed);
  if(!changed.from&&!changed.to)return playerMessage('No change. Lower preservation or select a variation option. '+r.issues.length+' song warnings.');
  proposal={...result,options,key:playerKey};
  for(const id of ['newPlay','playerSave','playerApply'])$(id).disabled=false;
  playerMessage('Proposed · '+changed.from+' original hits replaced or removed · '+changed.to+' new or changed · '+removed.length+' repair omissions · '+r.issues.length+' remaining song warnings.');
};
function reviewed(fn){
  if(!proposal||proposal.key!==playerKey||JSON.stringify(playerOptions())!==JSON.stringify(proposal.options)){
    invalidatePlayer();return playerMessage('Review the updated take first.');
  }
  fn(proposal);
}
$('oldPlay').onclick=()=>play('section');
$('newPlay').onclick=()=>reviewed(p=>play('section',p.take));
$('playerStop').onclick=stop;
$('playerApply').onclick=()=>reviewed(p=>{
  const count=p.report.issues.filter(x=>x.section===selected+1).length;
  if(count&&!confirm('This section still has '+count+' playability warnings. Keep this take anyway?'))return;
  stop();sections[selected]=p.take;render();playerMessage('Applied. Use Undo to restore the previous section.');
});
$('playerSave').onclick=()=>reviewed(p=>{
  const files=[{name:'A-current.mid',data:E.midi([sections[selected]],cfg)},
    {name:'B-proposed.mid',data:E.midi([p.take],cfg)},
    {name:'Review.json',data:new TextEncoder().encode(JSON.stringify({section:selected+1,options:p.options,removed:p.removed,fullSong:p.report},null,2))}];
  download(E.zip(files),name()+'-drummer.zip','application/zip');
});

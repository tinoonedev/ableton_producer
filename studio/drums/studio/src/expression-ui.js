let expKey='',expTake=null;
const X=E.expression;
for(const [id,[voice,label]] of Object.entries(X.arts))$('stroke').append(option('art-'+id,voice+' · '+label));
$('stroke').append(option('art-reset','Use base sound'));
for(const [id,label] of Object.entries(X.names))$('expKind').append(option(id,label));
function expReset(){
  expTake=null;
  for(const id of ['expApply','expZip','expB'])$(id).disabled=true;
  $('expResult').textContent='';
}
function syncExpression(){
  const s=sections[selected];
  if(!s)return;
  $('expTarget').textContent=(selected+1)+' · '+s.type+' · Editor bar '+(bar+1)+' of '+s.bars+(s.frozen?' · Unlock to edit':'');
  $('expReview').disabled=!!s.frozen;
  const key=selected+'|'+bar+'|'+last;
  if(expKey!==key){expKey=key;expReset()}
}
for(const id of ['expHat','expGhost','expKind','expBar','expLead','expRide'])$(id).onchange=()=>{stop();expReset()};
$('expReview').onclick=()=>{
  stop();expReset();
  const s=sections[selected],options={hats:$('expHat').value||'keep',ghosts:$('expGhost').value||'keep',
    kind:$('expKind').value||'none',endBar:$('expBar').value==='this'?bar:s.bars-1,
    left:$('expLead').value==='L',ride:!!$('expRide').checked};
  try{
    const {take,warnings}=X.decorate(s,cfg,options);
    const song=sections.slice();song[selected]=take;
    const a=X.evaluate(sections,selected,cfg,report,options.left),b=X.evaluate(song,selected,cfg,report,options.left);
    const describe=r=>r.assigned+'/'+r.strokes+' strokes assigned ('+(r.allocationPct??'—')+'%) · '+r.issues.length+' warnings';
    const list=o=>Object.entries(o).map(([id,count])=>X.arts[id][1]+' ×'+count).join(', ')||'none';
    const lines=['A · '+describe(a),'B · '+describe(b),'B · Separate notes — '+list(b.extra),'B · Base sounds — '+list(b.fallback),
      'Whole song B · '+b.allWarnings+' warnings · '+b.demand.flags.length+' workload alerts',...warnings];
    for(const i of b.issues.slice(0,5))lines.push('Bar '+i.bar+' · '+i.voice+' · '+i.reason);
    if(report){
      lines.push('B minus '+report.name+' · median differences (minimum 4 hits per role)');
      for(const d of b.comparison)lines.push(d.role+' · '+(d.timing??'—')+' ms · '+(d.velocity??'—')+' velocity');
      if(!b.comparison.length)lines.push('No shared roles.');
    }
    $('expResult').textContent=lines.join('\n');
    expTake={take,a,b,options,warnings};
    for(const id of ['expApply','expZip','expB'])$(id).disabled=false;
  }catch(e){$('expResult').textContent=e.message}
};
$('expA').onclick=()=>play('section');
$('expB').onclick=()=>{if(expTake)play('section',expTake.take)};
$('expStop').onclick=stop;
$('expApply').onclick=()=>{
  if(!expTake||expTake.b.allWarnings&& !confirm('The song has '+expTake.b.allWarnings+' warnings. Apply this take?'))return;
  stop();sections[selected]=expTake.take;expReset();render();toast('Applied B. Undo restores A.');
};
$('expZip').onclick=()=>{
  if(!expTake)return;
  download(E.zip([{name:'A-original.mid',data:E.midi([sections[selected]],cfg)},
    {name:'B-proposed.mid',data:E.midi([expTake.take],cfg)},
    {name:'Review.json',data:new TextEncoder().encode(JSON.stringify({...expTake,cfg},null,2))}]),name()+'-expression.zip','application/zip');
};

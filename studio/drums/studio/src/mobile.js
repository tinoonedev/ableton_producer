const phoneQuery=typeof matchMedia==='function'?matchMedia('(max-width:950px)'):null;
let phoneView='Grid',inspectHit=false,editingNote=null;
function phoneGo(view,focus){
  if(!phoneQuery?.matches)return;
  phoneView=view;document.body.dataset.view=view;
  for(const key of ['Grid','Song','Feel','Files','Setup']){
    $('tab'+key).setAttribute('aria-current',key===view?'page':'false');
  }
  if(focus){$(focus).open=true;$(focus).scrollIntoView({block:'start'})}
  else window.scrollTo(0,0);
}
function phoneLayout(){
  $('gridOptions').open=!phoneQuery.matches;
  if(phoneQuery.matches){
    for(const id of ['composer','vault','lab','feel','player','identityPanel','expressionPanel'])$(id).open=false;
    $('liveRoom').open=true;phoneGo(phoneView);
  }else{
    for(const id of ['composer','vault','lab','feel','player','identityPanel','expressionPanel'])$(id).open=true;
  }
}
if(phoneQuery){
  if(phoneQuery.matches)phoneLayout();
  phoneQuery.addEventListener?.('change',phoneLayout);
}
for(const key of ['Grid','Song','Feel','Files','Setup'])$('tab'+key).onclick=()=>phoneGo(key);
for(const [id,target] of Object.entries({phonePlay:'play',phoneSong:'songPlay',phoneStop:'stop',phoneUndo:'undo',phoneRedo:'redo',phoneExport:'export'})){
  $(id).onclick=()=>$(target).onclick();
}
$('phoneBpm').onchange=()=>{
  const val=Number($('phoneBpm').value);
  if(!val||!Number.isFinite(val))return syncPhone();
  stop();cfg.bpm=E.clamp(Math.round(val),40,240);render();
};
$('phoneSection').onchange=()=>choose(+$('phoneSection').value);
function syncPhone(){
  $('phoneBpm').value=String(cfg.bpm);
  $('phoneUndo').disabled=$('undo').disabled;$('phoneRedo').disabled=$('redo').disabled;
  $('phoneSection').replaceChildren(...sections.map((s,i)=>option(i,(i+1)+' · '+s.type)));
  $('phoneSection').value=String(selected);
}
for(let i=0;i<4;i++)$('jump'+i).onclick=()=>{
  const wrap=$('gridScroll'),cell=$('grid').querySelector('[data-step="'+i*960+'"]');
  if(cell)wrap.scrollLeft+=cell.getBoundingClientRect().left-wrap.getBoundingClientRect().left-98;
};
$('hitMode').onclick=()=>{
  inspectHit=!inspectHit;$('hitMode').setAttribute('aria-pressed',String(inspectHit));
  $('hitMode').textContent=inspectHit?'✓ Edit hits':'Edit hits';
  $('phoneHint').textContent=inspectHit?'Tap a lit pad to set velocity and timing. Tap Edit hits to return to drawing.':'Swipe across the grid. Tap pads to draw. Tap drum names to protect a part.';
};
function hitReadout(){
  $('hitVelText').textContent=$('hitVel').value;
  const ms=+$('hitTime').value;
  $('hitTimeText').textContent=(ms>0?'+':'')+ms+' ms';
}
function openHit(s,n,voice,st){
  if(!n)return toast('Select a lit pad or switch off Edit hits.');
  editingNote={s,n,st};
  $('hitCaption').textContent=voice.label+' · Bar '+(n.bar+1)+' · Beat '+(1+st/960).toFixed(2);
  $('hitVel').value=n.velocity;
  $('hitTime').min=Math.min(-100,Math.floor(n.offset));$('hitTime').max=Math.max(100,Math.ceil(n.offset));
  $('hitTime').value=n.offset;hitReadout();$('hitSheet').showModal();
}
$('hitVel').oninput=$('hitTime').oninput=hitReadout;
$('hitZero').onclick=()=>{$('hitTime').value=0;hitReadout()};
$('hitListen').onclick=()=>preview(editingNote.n.voice,+$('hitVel').value);
$('hitCancel').onclick=()=>$('hitSheet').close();
$('hitForm').onsubmit=e=>{
  e.preventDefault();$('hitSheet').close();
  const {s,n,st}=editingNote;
  if(sections[selected]!==s||!s.events.includes(n))return;
  E.edit(s,n.voice,n.bar,st);
  n.velocity=E.clamp(Math.round(+$('hitVel').value),1,127);
  if(+$('hitTime').value!==Math.round(n.offset*10)/10)n.offset=+$('hitTime').value;
  renderGrid();persist();
};

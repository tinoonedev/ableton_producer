const draftStorage = () => globalThis.forgeStorage || localStorage;
// Keep the original application stores intact. A failed read must never overwrite a draft.
const DRAFT='df-1.9-working', SHELF='df-1.9-library';
let songId=crypto.randomUUID(),last='',past=[],future=[],restoring=false;
let draftBlocked=false,shelfBlocked=false;
function snapshot(){
  return {version:3,drummer,songId,cfg,sections,counter,meta:metadata()};
}
globalThis.forgeBand?.('#undo',()=>({editor:'studio',project:snapshot(),midi:E.midi(sections,cfg)}));
function persist(){
  const data=JSON.stringify(snapshot());
  if(data!==last){
    if(last&&!restoring){
      past.push({data:last,selected,bar});
      if(past.length>32)past.shift();
      future=[];
    }
    last=data;
    try{
      if(!draftBlocked)draftStorage().setItem(DRAFT,data);
      $('storage').textContent=draftBlocked?'Draft protected. Download JSON to keep new edits.':globalThis.forgeStorage?'Draft saved on this Mac':'Draft saved in this browser';
    }catch{
      $('storage').textContent='Autosave failed. Download project JSON now.';
    }
  }
  $('undo').disabled=!past.length;
  $('redo').disabled=!future.length;
  syncPlayer();syncComposer();syncExpression();syncIdentity();syncPhone();syncLive();
}
function travel(from,to){
  if(!from.length)return;
  const entry=from.pop();
  to.push({data:last,selected,bar});
  restoring=true;
  try{openProject(JSON.parse(entry.data),entry.selected,entry.bar)}
  finally{restoring=false}
}
$('undo').onclick=()=>travel(past,future);
$('redo').onclick=()=>travel(future,past);
$('freeze').onclick=()=>{
  const s=sections[selected];
  s.frozen=!s.frozen;
  render();
};
$('release').onclick=()=>{
  const s=sections[selected];
  if(confirm('Allow the next regeneration to replace all manual edits and locked parts in this section?')){
    s.edits={};s.locks=[];s.frozen=false;render();
  }
};
function startDraft(){
  try{
    const raw=draftStorage().getItem(DRAFT)??draftStorage().getItem('df-1.8-working')??draftStorage().getItem('df-1.7-working')??draftStorage().getItem('df-1.6-working')??draftStorage().getItem('df-1.5-working')??draftStorage().getItem('df-1.4-working')??draftStorage().getItem('df-1.3-working')??draftStorage().getItem('df-1.2-working')??draftStorage().getItem('df-1.1-working')??draftStorage().getItem('drumforge-v1');
    if(raw!==null){openProject(JSON.parse(raw));return}
  }catch{draftBlocked=true;msg('Could not read the previous draft. It remains untouched.')}
  template('full');
}

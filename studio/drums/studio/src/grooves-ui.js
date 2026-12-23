// One atomic snapshot per library change. Refuse stale writes from another tab.
const V=E.grooves;
const vMessage=t=>$('vStatus').textContent=t;
const vaultKey='drumforge-grooves-1';
let bank=[],results=[],similar=null,vDB=null,vRev=0,vBusy=false,vReady=false,staged=[];
function initVault(){
  const init=data=>{
    if(data&&!Array.isArray(data.items))throw Error('Invalid collection');
    bank=data?.items||[];vRev=data?.rev||0;
    if(!bank.every(validItem))throw Error('Invalid pattern in collection');
    vReady=true;
    $('vStorage').textContent=globalThis.forgeStorage?'Saved on this Mac.':'Saved locally in '+(vDB?'IndexedDB':'browser storage')+'. Back up before changing browser or file location.';
    refreshVault();
  };
  const failed=()=>{$('vStorage').textContent='Could not open the pattern store. Existing data was left untouched.'};
  if(globalThis.forgeStorage || typeof indexedDB==='undefined'){
    try{init(JSON.parse(draftStorage().getItem(vaultKey)||'null'))}catch{failed()}
    return;
  }
  try{
    const req=indexedDB.open(vaultKey,1);
    req.onupgradeneeded=()=>req.result.createObjectStore('patterns');
    req.onerror=failed;req.onblocked=failed;
    req.onsuccess=()=>{
      vDB=req.result;
      const get=vDB.transaction('patterns').objectStore('patterns').get('library');
      get.onerror=failed;get.onsuccess=()=>{try{init(get.result)}catch{failed()}};
    };
  }catch{failed()}
}
function validItem(x){
  return x&&typeof x.id==='string'&&x.id.length>0&&V.kinds.includes(x.kind)&&
    [x.title,x.kit,x.collection,x.feel,x.tags,x.origin].every(t=>typeof t==='string')&&
    Object.hasOwn(E.genres,x.genre)&&Number.isInteger(x.rating)&&x.rating>=0&&x.rating<=5&&
    Number.isFinite(x.energy)&&x.energy>=0&&x.energy<=100&&
    typeof x.approved==='boolean'&&typeof x.favourite==='boolean'&&
    validProject({cfg:x.cfg,sections:[x.part]})&&x.part.events.length>0;
}
async function storeBank(items){
  if(!vReady||vBusy)throw Error('Wait for the collection to finish opening or saving.');
  if(!items.every(validItem))throw Error('Invalid pattern. Nothing was saved.');
  vBusy=true;
  const data={rev:vRev+1,items};
  try{
    if(vDB)await new Promise((resolve,reject)=>{
      const tx=vDB.transaction('patterns','readwrite'),store=tx.objectStore('patterns');
      let reason='Storage write failed. Keep the existing backup.';
      tx.oncomplete=resolve;tx.onabort=()=>reject(Error(reason));
      const read=store.get('library');
      read.onsuccess=()=>{
        if((read.result?.rev||0)!==vRev){reason='Collection changed in another tab. Reload before saving.';tx.abort();return}
        store.put(data,'library');
      };
    });
    else{
      if((JSON.parse(draftStorage().getItem(vaultKey)||'null')?.rev||0)!==vRev)throw Error('Collection changed. Reload first.');
      draftStorage().setItem(vaultKey,JSON.stringify(data));
    }
    bank=items;vRev=data.rev;
  }finally{vBusy=false}
}
const filters=['vQuery','vGroup','vGenre','vType','vKind','vEnergy','vMin','vMax','vStars','vFav','vApproved'];
const enums=(id,list,all)=>{
  if(all)$(id).append(option('',all));
  for(const name of list)$(id).append(option(name,name));
};
enums('vType',Object.keys(E.types),'All sections');
enums('vSection',Object.keys(E.types));
enums('vInputType',Object.keys(E.types),'From name or Verse');
enums('vCapture',V.kinds);enums('vKind',V.kinds,'All parts');
for(const id of ['vInputGenre','vGenre']){
  $(id).append(option('',id==='vGenre'?'All styles':'Session style'));
  for(const [key,v] of Object.entries(E.genres))$(id).append(option(key,v.name));
}
for(const id of ['vRate','vStars'])for(let i=0;i<=5;i++)$(id).append(option(i,i?'★'.repeat(i):id==='vRate'?'Unrated':'Any rating'));
const picked=()=>results.find(r=>r.item.id===$('vList').value)?.item;
function refreshVault(focus){
  const keep=$('vGroup').value;
  const groups=[...new Set(bank.map(x=>x.collection))].sort();
  $('vGroup').replaceChildren(option('','All collections'),...groups.map(g=>option(g,g)));
  $('vGroup').value=groups.includes(keep)?keep:'';
  $('vTotal').textContent=' · '+bank.length;
  listVault(focus);
}
function listVault(focus){
  const q={text:$('vQuery').value,collection:$('vGroup').value,genre:$('vGenre').value,type:$('vType').value,
    kind:$('vKind').value,energy:$('vEnergy').value,min:+$('vMin').value,max:+$('vMax').value,
    rating:+$('vStars').value,favourite:$('vFav').checked,approved:$('vApproved').checked};
  results=V.search(bank,q,similar);
  const items=results.map(({item:x,similarity:score})=>option(x.id,
    (score?score.score+'% · ':'')+(x.favourite?'★ ':'')+x.title+' · '+x.kind+' · '+x.cfg.bpm+' BPM · '+x.part.bars+' bars'+(x.approved?' · Approved':'')));
  $('vList').replaceChildren(...items);
  $('vList').value=results.some(r=>r.item.id===focus)?focus:results[0]?.item.id||'';
  $('vCount').textContent=results.length+' matches · '+results.filter(x=>x.item.approved).length+' approved'+(similar?' · Compared with '+similar.title:'');
  showItem();
}
function showItem(){
  const x=picked();$('vDetail').hidden=!x;if(!x)return;
  const score=results.find(r=>r.item===x).similarity;
  const m=V.metrics(x.part);
  $('vSummary').textContent=[x.title,x.collection,E.genres[x.genre].name,x.part.type,x.kit,x.origin,
    m.hits+' hits',m.perBar+' per bar','Mean velocity '+m.meanVelocity,
    score?.groups.map(g=>g.label+' '+g.score+'%').join(' / ')].filter(Boolean).join(' · ');
  $('vMini').replaceChildren();
  for(const [key,title,colour] of [['kick','Kick','#eca151'],['snare','Snare','#f47d82'],['hats','Hats','#58cbbb'],['kit','Kit','#94a6ed']]){
    $('vMini').append(create('span','',title));
    for(let i=0;i<16;i++){
      const box=create('i');
      if(x.part.events.some(n=>n.bar===0&&V.lane(n.voice)===key&&Math.round(E.atTick(n)/240)%16===i))box.style.background=colour;
      $('vMini').append(box);
    }
  }
  $('vRate').value=x.rating;$('vTags').value=x.tags;$('vFeel').value=x.feel;$('vMove').value=x.collection;
  $('vStar').checked=x.favourite;$('vAccept').checked=x.approved;$('vLevel').value=x.energy;$('vSection').value=x.part.type;
  $('vReplace').disabled=x.kind==='Section';
  $('vReplace').textContent=['Fill','Transition'].includes(x.kind)?'Replace ending':'Replace matching part';
}
$('vList').onchange=showItem;
for(const id of filters)$(id).oninput=()=>listVault();
function resetFilters(){
  similar=null;
  for(const id of filters){$(id).value=id==='vStars'?'0':'';$(id).checked=false}
}
$('vReset').onclick=()=>{resetFilters();listVault()};
$('vSimilar').onclick=()=>{const item=picked();resetFilters();similar=item;listVault()};
$('vLike').onclick=()=>{similar={title:'Current section '+(selected+1),part:structuredClone(sections[selected])};listVault()};
function action(id,fn){
  $(id).onclick=async()=>{try{await fn()}catch(e){vMessage(e.message)}};
}
const groupName=()=>$('vBatch').value.trim()||'My grooves';
function stage(items,failures=[]){
  staged=items;
  const target=$('vReview');
  target.replaceChildren(create('strong','',items.length+' ready · '+failures.length+' need review'));
  for(const text of failures)target.append(create('div','','Skipped · '+text));
  for(const x of items){
    const info=x.importInfo;
    const desc=[x.title,x.collection,x.part.type,x.kind,x.cfg.bpm+' BPM',x.part.bars+' bars',x.part.events.length+' hits',
      info?.assumedTempo?'Session BPM assumed':'',info?.assumedMeter?'4/4 assumed':'',info?.cc?info.cc+' CC omitted':''].filter(Boolean).join(' · ');
    target.append(create('div','',desc));
  }
  $('vStage').hidden=false;$('vCommit').disabled=!items.length;
  vMessage('Review the batch before adding. Existing copies keep their ratings.');
}
let generation=0;
function clearBatch(){generation++;staged=[];$('vStage').hidden=true}
action('vDiscard',()=>{clearBatch();vMessage('Batch discarded.')});
action('vCommit',async()=>{
  if(!staged.length)return;
  const serial=generation;
  const merged=V.merge(bank,staged),skipped=staged.length-merged.count;
  if(merged.count)await storeBank(merged.all);
  if(generation===serial)clearBatch();
  resetFilters();refreshVault();
  vMessage('Added '+merged.count+' patterns · '+skipped+' duplicates skipped.');
});
function fromProject(p,i,kind,name){
  const origin=(p.meta.songTitle||'Untitled')+(p.rev?' v'+p.rev:'');
  return V.capture(p.sections[i],p.cfg,{title:name||origin+' · '+labels(p)[i],collection:groupName(),
    kind,kit:p.meta.kitName||kitLabel(p.cfg),origin,tags:p.meta.notes},crypto.randomUUID());
}
action('vOne',()=>{
  clearBatch();stage([fromProject(snapshot(),selected,$('vCapture').value||'Section',$('vName').value.trim())]);
});
function collect(projects){
  clearBatch();const items=[],errors=[];
  for(const p of projects)p.sections.forEach((s,i)=>{
    try{items.push(fromProject(p,i,'Section'))}catch(e){errors.push(s.type+' · '+e.message)}
  });
  stage(items,errors);
}
action('vSong',()=>collect([snapshot()]));
action('vShelf',()=>collect(library));
$('vFiles').onchange=async e=>{
  const files=Array.from(e.target.files);e.target.value='';if(!files.length)return;
  clearBatch();const serial=generation;
  if(files.length>100)return vMessage('Choose up to 100 MIDI files in one batch.');
  const config=structuredClone(cfg);config.mapping=$('vMap').value||'gm';
  config.genre=$('vInputGenre').value||cfg.genre;
  const meta={collection:groupName(),type:$('vInputType').value,kit:kitLabel(config)};
  const items=[],errors=[];
  for(const file of files){
    vMessage('Analysing '+file.name);
    try{
      if(file.size>8388608)throw Error('Over 8 MiB');
      const data=await file.arrayBuffer();if(serial!==generation)return;
      items.push(V.readMidi(data,config,{...meta,title:file.name.replace(/\.midi?$/i,''),origin:file.name},crypto.randomUUID()));
    }catch(error){errors.push(file.name+' · '+error.message)}
  }
  if(serial===generation)stage(items,errors);
};
action('vUpdate',async()=>{
  const x=picked();if(!x)return;
  const next={...x,rating:Number($('vRate').value),tags:$('vTags').value.trim(),feel:$('vFeel').value.trim(),
    collection:$('vMove').value.trim()||x.collection,energy:Math.round(Number($('vLevel').value)),favourite:!!$('vStar').checked,
    approved:!!$('vAccept').checked,part:{...x.part,type:$('vSection').value}};
  await storeBank(bank.map(item=>item===x?next:item));refreshVault(x.id);vMessage('Saved details for '+x.title);
});
action('vPlay',()=>{const x=picked();if(x)return play('composition',[x.part])});
action('vStop',()=>stop());
action('vMidi',()=>{const x=picked();download(E.midi([x.part],x.cfg),clean(x.title)+'-'+x.kind+'.mid','audio/midi')});
action('vInsert',()=>{
  if(sections.length>=64)throw Error('Maximum 64 sections.');
  const x=picked();const s=structuredClone(x.part);
  s.id=String(counter++);s.frozen=true;s.patternSource={id:x.id,title:x.title,bpm:x.cfg.bpm};
  stop();sections.splice(++selected,0,s);bar=0;render();vMessage('Inserted a locked copy of '+x.title);
});
action('vReplace',()=>{
  const x=picked(),s=sections[selected];
  const next=V.borrow(s,x);
  const ending=['Fill','Transition'].includes(x.kind);
  const target=ending?'the final bar except the kick and protected hits':'the unlocked '+x.kind.toLowerCase()+' part';
  if(!confirm('Replace '+target+' in section '+(selected+1)+' with '+x.title+'?'))return;
  stop();sections[selected]=next;render();vMessage(ending?'Ending replaced. Save a version before regenerating.':'Replaced and locked the '+x.kind.toLowerCase()+' part. Undo restores the previous groove.');
});
action('vProfile',()=>{
  const name=$('vGroup').value||'Astropolaris';
  loadedFeel=V.profile(results.map(r=>r.item),name+' · Approved');
  $('feelSource').value='loaded';$('feel').open=true;syncFeel();
  vMessage('Loaded '+loadedFeel.source.approvedPatterns+' approved patterns into Performance. Preview B before applying.');
  phoneGo('Feel','feel');$('feel').scrollIntoView?.({block:'center'});
});
action('vZip',()=>{
  if(!results.length)throw Error('No matching patterns to export.');
  const items=results.map(r=>r.item);
  const files=items.map((x,i)=>({
    name:clean(x.collection)+'/'+String(i+1).padStart(3,'0')+' - '+clean(x.title)+' - '+x.kind+'.mid',
    data:E.midi([x.part],x.cfg)
  }));
  files.push({name:'Patterns.json',data:new TextEncoder().encode(JSON.stringify({format:'drumforge-patterns-v1',items}))});
  download(E.zip(files),'Drumforge-matches.zip','application/zip');
});
action('vExport',()=>{
  if(!vReady)throw Error('Pattern store unavailable.');
  download(JSON.stringify({format:'drumforge-patterns-v1',items:bank}),'Drumforge-patterns.json','application/json');
});
$('vRestore').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  clearBatch();const serial=generation;
  try{
    const b=JSON.parse(await file.text());
    if(serial!==generation)return;
    if(b.format!=='drumforge-patterns-v1'||!Array.isArray(b.items)||!b.items.every(validItem))throw Error();
    stage(b.items);
  }catch{vMessage('Invalid pattern backup. Existing collection unchanged.')}
};
initVault();

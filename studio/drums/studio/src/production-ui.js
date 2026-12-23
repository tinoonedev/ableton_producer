const studio=E.production;
$('factoryMap').onclick=()=>{
  const kit=cfg.mapping;
  if(!Object.hasOwn(studio.factory,kit))return;
  if(Object.keys(cfg.maps[kit]||{}).length&&!confirm('Replace this kit’s assignments with the NI defaults?'))return;
  stop();cfg.maps={...cfg.maps,[kit]:{...studio.factory[kit]}};
  drawMap();render();if(sourceFile)refreshReport();
  toast(kitLabel(cfg)+' factory assignments applied');
};
$('productionZip').onclick=()=>{
  try{
    const {result,report}=studio.files(snapshot());
    download(E.zip(result),clean(metadata().songTitle||name())+' - Ableton.zip','application/zip');
    toast(report.notes+' notes · '+report.warnings.length+' warnings · See Quality.json');
  }catch(e){toast(e.message)}
};

let draggedSection=null;
function wireSegment(button,i){
  button.draggable=true;
  button.title='Select or drag to reorder · '+sections[i].energy+'% energy';
  button.ondragstart=e=>{stop();draggedSection=i;e.dataTransfer.setData('text/plain',String(i))};
  button.ondragover=e=>{if(draggedSection!==null){e.preventDefault();button.classList.add('over')}};
  button.ondragleave=()=>button.classList.remove('over');
  button.ondragend=()=>{draggedSection=null;button.classList.remove('over')};
  button.ondrop=e=>{
    e.preventDefault();
    if(draggedSection===null)return;
    const [s]=sections.splice(draggedSection,1);
    sections.splice(i,0,s);draggedSection=null;choose(i);
  };
}
$('showSections').onclick=()=>{
  const open=$('sections').classList.toggle('expanded');
  $('showSections').setAttribute('aria-expanded',String(open));
};
$('duplicate').onclick=()=>{
  if(sections.length>=64)return toast('Maximum 64 sections');
  const copy=structuredClone(sections[selected]);copy.id=String(counter++);
  sections.splice(selected+1,0,copy);choose(selected+1);
};
for(const [kind,bank] of [['Groove',studio.grooves],['Fill',studio.fills]]){
  for(const key of Object.keys(bank))$('patternPick').append(option(key,kind+' · '+key));
}
function usePattern(apply){
  try{
    const s=studio.pattern(sections[selected],bar,$('patternPick').value);
    if(!apply)return play('composition',[{...s,bars:1,events:s.events.filter(n=>n.bar===bar).map(n=>({...n,bar:0}))}]);
    stop();sections[selected]=s;render();toast('Bar updated · Undo to restore');
  }catch(e){toast(e.message)}
}
$('patternPlay').onclick=()=>usePattern(false);
$('patternUse').onclick=()=>usePattern(true);

let rollActive=false,selectedNote=null;
$('rollToggle').onclick=()=>{
  rollActive=!rollActive;
  $('rollToggle').setAttribute('aria-pressed',String(rollActive));
  $('rollToggle').textContent=rollActive?'Step grid':'Piano roll';
  $('rollPanel').hidden=!rollActive;
  $('gridScroll').hidden=$('hitMode').hidden=rollActive;
  $('beatJump').style.display=rollActive?'none':'';
  $('phoneHint').style.display=rollActive?'none':'';
  drawRoll(sections[selected]);
};
function readouts(velocity,offset){
  $('velocityValue').textContent=velocity;
  $('timingValue').textContent=(offset>0?'+':'')+offset+' ms';
}
function selectNote(n){
  selectedNote=n;
  for(const id of ['velocityEdit','timingEdit','removeNote'])$(id).disabled=!n;
  $('noteLabel').textContent=n?E.voices.find(v=>v.id===n.voice).label:'Select a hit';
  if(!n)return readouts('—',0);
  $('velocityEdit').value=n.velocity;
  $('timingEdit').min=Math.min(-100,Math.floor(n.offset));
  $('timingEdit').max=Math.max(100,Math.ceil(n.offset));
  $('timingEdit').value=n.offset;
  readouts(n.velocity,n.offset);
}
function commitNote(n,changes){
  const s=sections[selected];
  if(!n||!s.events.includes(n)||n.bar!==bar)return;
  stop();E.edit(s,n.voice,n.bar,E.atTick(n));
  if(changes){Object.assign(n,changes);preview(n.voice,n.velocity)}
  else s.events.splice(s.events.indexOf(n),1);
  renderGrid();updateHits();persist();
}
$('removeNote').onclick=()=>commitNote(selectedNote,null);
for(const [id,key] of [['velocityEdit','velocity'],['timingEdit','offset']]){
  $(id).oninput=()=>readouts(+$('velocityEdit').value,+$('timingEdit').value);
  $(id).onchange=()=>commitNote(selectedNote,{[key]:+$(id).value});
}
function drawRoll(s){
  if(!rollActive)return;
  const roll=$('roll'),stride=3840/division();
  roll.replaceChildren();roll.style.setProperty('--stride',100/division()+'%');
  selectNote(selectedNote?.bar===bar&&s.events.includes(selectedNote)?selectedNote:null);
  function lane(title){
    const row=create('div','rollRow'),track=create('div','rollTrack');
    row.append(create('span','',title),track);roll.append(row);return track;
  }
  const ruler=lane('MIDI / Voice');
  for(let i=0;i<4;i++){
    const beat=create('b','',String(i+1));beat.style.left=i*25+'%';ruler.append(beat);
  }
  const notes=s.events.filter(n=>n.bar===bar);
  for(const v of [...E.voices].sort((a,b)=>E.noteFor(b,cfg)-E.noteFor(a,cfg))){
    const track=lane(E.noteFor(v,cfg)+' · '+v.label);
    track.onclick=e=>{
      if(e.target!==track)return;
      const tick=E.clamp(Math.round(e.offsetX/track.clientWidth*division())*stride,0,3840-stride);
      const found=notes.find(n=>n.voice===v.id&&E.atTick(n)===tick);
      if(found){selectNote(found);drawRoll(s);return}
      selectedNote={bar,tick,voice:v.id,velocity:90,offset:0};
      s.events.push(selectedNote);commitNote(selectedNote,{});
    };
    for(const n of notes.filter(n=>n.voice===v.id)){
      const marker=create('i'),hit=create('button','rollHit');
      marker.style.left=E.atTick(n)/38.4+'%';
      hit.style.setProperty('--tone',v.c);
      hit.title=v.label+' · tick '+E.atTick(n)+' · velocity '+n.velocity+' · '+n.offset+' ms';
      hit.setAttribute('aria-label',hit.title);hit.setAttribute('aria-pressed',String(selectedNote===n));
      function paint(velocity,offset){
        const width=Math.min(stride*.78,n.lengthTicks||160)/38.4;
        hit.style.width=width+'%';
        hit.style.left=E.clamp((E.atTick(n)+offset*cfg.bpm*960/60000)/38.4,0,100-width)+'%';
        hit.style.opacity=.3+.7*velocity/127;
      }
      paint(n.velocity,n.offset);track.append(marker,hit);
      function focus(){
        stop();selectNote(n);
        for(const b of roll.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===hit));
      }
      hit.onclick=()=>{focus();preview(n.voice,n.velocity)};
      hit.onpointerdown=e=>{
        if(e.button!==0)return;
        focus();hit.setPointerCapture(e.pointerId);
        let velocity=n.velocity,offset=n.offset;
        hit.onpointermove=m=>{
          velocity=E.clamp(n.velocity+Math.round(e.clientY-m.clientY),1,127);
          const dx=m.clientX-e.clientX;
          offset=dx?E.clamp(Math.round((n.offset+dx*240000/cfg.bpm/track.clientWidth)*10)/10,-100,100):n.offset;
          paint(velocity,offset);readouts(velocity,offset);
        };
        hit.onpointercancel=()=>drawRoll(s);
        hit.onpointerup=()=>{
          hit.onpointermove=null;
          if(velocity!==n.velocity||offset!==n.offset)commitNote(n,{velocity,offset});
        };
      };
    }
  }
}

// Review copies of the latest saved revisions. Never write over library entries.
let albumSelection=[],albumTake=null;
function invalidateAlbum(){
  albumTake=null;$('albumZip').disabled=true;$('albumReport').textContent='';
}
function listAlbum(){
  invalidateAlbum();
  const latest=new Map();
  for(const p of library)if(!latest.has(p.songId)||latest.get(p.songId).rev<p.rev)latest.set(p.songId,p);
  const checked=new Set(albumSelection.filter(a=>a.input.checked).map(a=>a.p.songId));
  albumSelection=[];
  $('albumSongs').replaceChildren();
  if(!latest.size)$('albumSongs').textContent='Save a version in the song library to start.';
  for(const p of latest.values()){
    const label=create('label'),input=create('input');input.type="checkbox";input.checked=checked.has(p.songId);input.onchange=invalidateAlbum;
    label.append(input,create('span','',caption(p)));$('albumSongs').append(label);
    albumSelection.push({input,p});
  }
}
$('albumReview').onclick=()=>{
  invalidateAlbum();
  try{
    const profile=idRead(),rows=[],projects=[];
    for(const {input,p} of albumSelection){
      if(!input.checked)continue;
      const copy=structuredClone(p);
      if(![2,3].includes(copy.version))copy.sections.forEach(s=>s.frozen=true);
      const take=I.performSong(copy.sections,copy.cfg,profile);
      const unlocked=copy.sections.filter(s=>!s.frozen).length;
      rows.push(copy.meta.songTitle+' · '+unlocked+' unlocked · '+take.strokes+' strokes · '+take.issues.length+' warnings · '+take.load.flags.length+' workload alerts');
      projects.push({...copy,version:3,sections:take.sections,drummer:profile});
    }
    if(!projects.length)throw Error('Select at least one saved song.');
    albumTake={profile,projects};$('albumZip').disabled=false;
    $('albumReport').textContent=profile.name+' · Take '+profile.variant+'\n'+rows.join('\n');
  }catch(e){$('albumReport').textContent=e.message}
};
$('albumZip').onclick=()=>{
  try{
    if(!albumTake||JSON.stringify(albumTake.profile)!==JSON.stringify(idRead())){
      invalidateAlbum();throw Error('Drummer settings changed. Review the album again.');
    }
    const files=[{name:'Drummer.json',data:new TextEncoder().encode(JSON.stringify(albumTake.profile,null,2))}];
    albumTake.projects.forEach((p,i)=>{
      const dir=pad(i+1)+' '+clean(p.meta.songTitle)+'/';
      for(const file of studio.files(p).result)files.push({...file,name:dir+file.name});
    });
    download(E.zip(files),clean(albumTake.profile.name)+' - Album.zip','application/zip');
  }catch(e){$('albumReport').textContent=e.message}
};

const albumsKey='df-2-albums';
function readAlbums(){
  const albums=JSON.parse(draftStorage().getItem(albumsKey)||'[]');
  if(!Array.isArray(albums)||!albums.every(a=>typeof a.name==='string'&&Array.isArray(a.ids)&&I.valid(a.profile)))
    throw Error('Cannot read album library. Saved data was left untouched.');
  return albums;
}
function showAlbums(){
  const items=readAlbums().map(a=>option(a.name,a.name+' · '+a.profile.name));
  $('albumList').replaceChildren(...(items.length?items:[option('','No saved albums')]));
  $('loadAlbum').disabled=!items.length;
}
try{showAlbums()}catch(e){$('albumReport').textContent=e.message}
$('saveAlbum').onclick=()=>{
  try{
    const name=$('albumName').value.trim(),profile=idRead();
    const ids=albumSelection.filter(a=>a.input.checked).map(a=>a.p.songId);
    if(!name||!ids.length)throw Error('Enter an album name and choose songs.');
    const albums=readAlbums(),others=albums.filter(a=>a.name!==name);
    if(others.length!==albums.length&&!confirm('Replace the saved album selection and drummer?'))return;
    draftStorage().setItem(albumsKey,JSON.stringify([{name,ids,profile},...others]));
    showAlbums();invalidateAlbum();$('albumReport').textContent='Saved '+name+' · '+profile.name;
  }catch(e){$('albumReport').textContent=e.message}
};
$('loadAlbum').onclick=()=>{
  try{
    const a=readAlbums().find(a=>a.name===$('albumList').value);
    if(!a)throw Error('Choose an available album.');
    stop();invalidateAlbum();idPopulate(a.profile);$('idPreset').value='';$('albumName').value=a.name;
    let found=0;
    for(const {input,p} of albumSelection){
      input.checked=a.ids.includes(p.songId);
      if(input.checked)found++;
    }
    $('albumReport').textContent=found+' of '+a.ids.length+' songs available · '+a.profile.name;
  }catch(e){$('albumReport').textContent=e.message}
};

let library=[];
try{const all=JSON.parse(draftStorage().getItem(SHELF)??draftStorage().getItem('df-1.8-library')??draftStorage().getItem('df-1.7-library')??draftStorage().getItem('df-1.6-library')??draftStorage().getItem('df-1.5-library')??draftStorage().getItem('df-1.4-library')??draftStorage().getItem('df-1.3-library')??draftStorage().getItem('df-1.2-library')??draftStorage().getItem('df-1.1-library')??draftStorage().getItem('df-shelf-1')??'[]');
if(!Array.isArray(all)||!all.every(validProject))throw Error('Invalid archive');
library=all.map(p=>({...p,songId:p.songId||crypto.randomUUID()}))}catch{shelfBlocked=true;msg('Library storage unavailable. Use Song folder ZIP.')}
function current(){
const meta=metadata();if(!meta.songTitle){msg('Give this song or groove a name first.');$('songTitle').focus();return}
meta.kitName ||= 'Unspecified';
const same=library.filter(p=>p.songId===songId);
return structuredClone({version:3,drummer,songId,cfg,sections,counter,meta,rev:1+Math.max(0,...same.map(p=>p.rev)),saved:new Date().toISOString()})}
const chosen=()=>library[$('versions').value];
function listPatterns(){
const p=chosen();$('patterns').replaceChildren(...(p?labels(p).map((l,i)=>option(i,l+' · '+p.sections[i].bars+' bars')):[option('','No patterns')]));
for(const id of ['recall','insert','clip'])$(id).disabled=!p}
function listSongs(){
listAlbum();
const q=$('findSong').value.toLowerCase().trim().split(/\s+/);
const items=library.flatMap((p,i)=>q.every(w=>(caption(p)+' '+p.meta.notes).toLowerCase().includes(w))?[option(i,caption(p))]:[]);
$('versions').replaceChildren(...(items.length?items:[option('','No saved matches')]));listPatterns();$('backup').disabled=!library.length}
$('versions').onchange=listPatterns;$('findSong').oninput=listSongs;listSongs();
$('archive').onclick=()=>{const p=current();if(!p)return;
try{if(shelfBlocked)throw Error();draftStorage().setItem(SHELF,JSON.stringify([p,...library]))}catch{msg('Browser storage full or unavailable. Download the song ZIP instead.');return}
library.unshift(p);$('findSong').value='';listSongs();msg('Saved '+caption(p))};
$('recall').onclick=()=>{if(confirm('Replace the working arrangement with this saved version?')){openProject(structuredClone(chosen()));msg('Opened '+caption(chosen()))}};
$('insert').onclick=()=>{if(sections.length>=64)return msg('Maximum 64 sections.');stop();const p=chosen(),s=structuredClone(p.sections[$('patterns').value]);s.id=String(counter++);s.frozen=true;sections.splice(++selected,0,s);bar=0;render();msg('Inserted '+s.type+' at the current tempo and mapping.')};
$('clip').onclick=()=>{const p=chosen(),i=+$('patterns').value;download(E.midi([p.sections[i]],p.cfg),folder(p)+' - '+labels(p)[i]+'.mid','audio/midi')};
function pack(arr,title){
const files=[],enc=t=>new TextEncoder().encode(t),index=[];
arr.forEach((p,j)=>{
const root='Drumforge Library/'+(arr.length>1?pad(j+1)+' - ':'')+folder(p)+'/';
const put=(name,data)=>files.push({name:root+name,data});
put('Project.json',enc(JSON.stringify(p)));put('Full Song.mid',E.midi(p.sections,p.cfg));
let start=1;const tracks=labels(p).map((l,i)=>{const s=p.sections[i],path='Patterns/'+l+'.mid';put(path,E.midi([s],p.cfg));const line=path+' | bars '+start+'–'+(start+s.bars-1);start+=s.bars;return line});
const info=[caption(p),p.meta.notes,p.saved,'4/4 | Channel '+(+p.cfg.channel+1)+' | '+kitLabel(p.cfg),'Seed '+p.cfg.seed,'',...tracks].join('\n');
put('Song.txt',enc(info));index.push(info)});
files.push({name:'Drumforge Library/Index.txt',data:enc(index.join('\n\n'))});
download(E.zip(files),title+'.zip','application/zip');msg('ZIP prepared. Reopen Project.json to edit a song.')};
$('bundle').onclick=()=>{let p=current();if(!p)return;const prev=library.find(x=>x.songId===p.songId&&['cfg','sections','meta'].every(k=>JSON.stringify(x[k])===JSON.stringify(p[k])));if(prev)p=prev;
pack([p],folder(p))};
$('backup').onclick=()=>pack(library,'Drumforge Library');

startDraft();
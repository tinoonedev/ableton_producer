const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('Drumforge-2.0.0.html','utf8');
const ids=new Set([...html.matchAll(/ id="([^"]+)"/g)].map(x=>x[1]));
class Control{
 constructor(){this.style={setProperty(){}};this.classList={add(){},remove(){}};this.dataset={};this.children=[];this.value=''}
 append(...a){this.children.push(...a)}
 replaceChildren(...a){this.children=a;this.value=String(a[0]?.value??'')}
 addEventListener(name,fn){this[name]=fn}
 setAttribute(k,v){this[k]=v}
}
function launch(storage={},mobile=false){
 const el={},ctx=vm.createContext({crypto,structuredClone,TextEncoder,TextDecoder,clearInterval,setTimeout(){},clearTimeout(){},confirm:()=>true,prompt:()=>92,localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>storage[k]=v},document:{querySelectorAll:()=>[],createElement:()=>new Control,getElementById(id){assert(ids.has(id)||id.startsWith('map-'),id);return el[id]??=new Control}}});
 if(mobile){
   ctx.matchMedia=()=>({matches:true});ctx.document.body={dataset:{}};ctx.window={scrollTo(){}};
 }
 const run=s=>vm.runInContext(s,ctx);
 for(const [,script] of html.matchAll(/<script>(.*?)<\/script>/gs))run(script);
 return {el,run};
}
const storage={};
const {run,el}=launch(storage);
const snap=()=>run('JSON.stringify(sections)');
const initial=snap();
const cell=()=>el.grid.children.find(c=>c['aria-label']?.startsWith('Kick step 1 '));
cell().onclick();
const edited=snap();assert.notEqual(initial,edited);
el.undo.onclick();assert.equal(initial,snap());el.redo.onclick();assert.equal(edited,snap());
for(const [id,value] of [['channel','0'],['mapping','abbey'],['bpm','100']]){
 el[id].value=value;el[id].change();assert.equal(edited,snap());
}
el.randomize.onclick();assert.equal(cell()['aria-pressed'],false);
cell().onclick();cell().oncontextmenu({preventDefault(){}});
el.randomize.onclick();assert.match(cell()['aria-label'],/velocity 92/);
el.grid.children.find(c=>c.title?.includes('Toggle kick')).onclick();
const kicks=()=>run("JSON.stringify(sections[0].events.filter(n=>n.voice==='kick'))");
const held=kicks();el.randomize.onclick();assert.equal(held,kicks());
el.freeze.onclick();const frozen=run('JSON.stringify(sections[0])');el.randomize.onclick();assert.equal(frozen,run('JSON.stringify(sections[0])'));
assert.equal(launch(storage).run('JSON.stringify(sections)'),snap());
console.log('PASS edits, routing, undo, redo, locks, rests, velocity, reload');
el.songTitle.value='Mi Montaña';el.archive.onclick();el.insert.onclick();el.archive.onclick();
assert.equal(run('library[0].rev'),2);
el.reset.onclick();el.songTitle.value='Mi Montaña';el.archive.onclick();assert.equal(run('library[0].rev'),1);
run("while(sections.length<64)$('add').onclick()");
el.add.onclick();assert.equal(run('sections.length'),64);assert(run('validProject(snapshot())'));
const bad={'df-1.9-working':'bad'};launch(bad);assert.equal(bad['df-1.9-working'],'bad');
run('localStorage.setItem=()=>{throw Error()};$("freeze").onclick()');
assert.match(el.storage.textContent,/failed/);
console.log('PASS version isolation, section limit, invalid draft protection, storage failure');
function parse(data){
 const b=Buffer.from(data);assert.equal(b.toString('ascii',0,4),'MThd');assert.equal(b.readUInt16BE(12),960);assert.equal(b.readUInt32BE(18),b.length-22);
 let t=0,i=22;const ons=[],offs=[];
 function vlq(){let n=0,v;do{v=b[i++];n=n*128+(v&127)}while(v&128);return n}
 while(i<b.length){
  t+=vlq();const status=b[i++];
  if(status===255){i++;const length=vlq();i+=length;continue}
  const note=b[i++],velocity=b[i++];assert(note<128&&velocity<128);
  (status>>4===9?ons:offs).push({t,note,velocity});
 }
 assert.equal(ons.length,offs.length);return {ons,t};
}
const E=run('E'),cfg={...run('cfg'),bpm:100};
const verse=E.makeSection('Verse',1,1);
const result=parse(E.midi([verse,{...verse,events:[{bar:0,step:0,offset:-10,voice:'kick',velocity:90}]}],cfg));
assert.equal(result.ons[0].t,3824);assert.equal(result.t,7680);
const probe=E.midi(E.probe(),{...cfg,bpm:90,channel:0,mapping:'abbey'});
assert.equal(parse(probe).ons.length,52);
fs.writeFileSync('probes/Abbey-70s-candidate-check.mid',probe);
fs.writeFileSync('probes/Checklist.csv','Bar,Stroke,Candidate MIDI,Open observed,Tight observed,Notes\n'+E.voices.map((v,i)=>[i+1,v.label,v.abbey,'','',''].join(',')).join('\n'));
let count=0;
for(const genre of Object.keys(E.genres))for(const bpm of [40,82,100,165,240])for(let seed=0;seed<10;seed++)for(const mapping of ['gm','abbey']){
 const c={...cfg,bpm,genre,seed,mapping},s=E.makeSection('Chorus',8,2);
 E.perform(s,c,0);const bytes=E.midi([s],c);const {ons,t}=parse(bytes);
 assert.equal(t,30720);assert.equal(ons.length,s.events.length);
 E.perform(s,{...c,mapping:mapping==='gm'?'abbey':'gm'},0);
 assert.deepEqual(E.midi([s],c),bytes);count++;
}
console.log('PASS boundary timing, 52 calibration notes and',count,'deterministic MIDI cases');
const legacy=JSON.parse(initial);
const oldProject={cfg:{...cfg,channel:0},sections:legacy,version:1};
const legacyApp=launch({'drumforge-v1':JSON.stringify(oldProject)});
assert(legacyApp.run('sections.every(s=>s.frozen)'));
legacyApp.el.randomize.onclick();
assert.deepEqual(JSON.parse(legacyApp.run('JSON.stringify(sections.map(s=>s.events))')),legacy.map(s=>s.events));
const archive=launch(storage);
archive.run('download=(bytes)=>{globalThis.exported=bytes};$("backup").onclick()');
const bytes=Buffer.from(archive.run('exported'));
assert.equal(bytes.readUInt32LE(0),0x04034b50);
assert.equal(bytes.readUInt32LE(bytes.length-22),0x06054b50);
assert(bytes.includes(Buffer.from('Verse 2.mid')));
console.log('PASS legacy imports, frozen legacy events, archive structure');
const project=JSON.parse(fs.readFileSync('examples/Ashfall.json'));
const example=launch({'df-1.9-working':JSON.stringify(project)});
const demo=parse(fs.readFileSync('examples/Ashfall.mid'));
assert.equal(demo.t,30720);
assert.equal(demo.ons.length,project.sections[0].events.length+3);
assert.equal(example.run('sections[0].bars'),8);
for(const count of [8,12,16,24,32]){
 const state={};const {run,el}=launch(state);
 run("template('full');choose(1)");
 const other=()=>run("JSON.stringify(sections[1].events.filter(n=>E.family(n.voice)!=='hats'))");
 const before=other();
 el.division.value=String(count);el.division.onchange();el.hatTake.onclick();
 assert.equal(other(),before);
 const hats=run("sections[1].events.filter(n=>n.voice==='hat'&&n.bar===0)");
 assert.equal(hats.length,count);
 hats.forEach((n,i)=>assert.equal(n.tick,i*3840/count));
 const target=el.grid.children.find(c=>c.dataset.step===3840/count&&c['aria-label']?.startsWith('High tom step'));
 run("$('stroke').value='flam'");target.onclick();
 el.division.value='16';el.division.onchange();
 assert(el.grid.children.find(c=>c.textContent==='F'));
 el.randomize.onclick();
 const reopened=launch(state);
 assert(reopened.run("sections[1].events.some(n=>n.stroke==='flam'&&n.tick==="+3840/count+")"));
}
for(const bpm of [40,100,240])for(const stroke of ['flam','drag']){
 const events=[{voice:'snare',bar:0,tick:960,stroke,offset:0,velocity:113}];
 const c={...cfg,bpm};const seq=E.schedule([{bars:1,events}],c);
 const midi=parse(E.midi([{bars:1,type:'Verse',events}],c));
 assert.equal(seq.length,stroke==='flam'?2:3);
 assert.equal(seq.at(-1).tick,960);
 seq.forEach((n,i)=>{
   assert.equal(midi.ons[i].t,n.tick);
   if(i)assert(seq[i-1].end<=n.tick);
 });
}
const maps={open:{kick:60},tight:{kick:82}};
for(const [mapping,note] of [['open',60],['tight',82],['gm',36]]){
 const c={...cfg,maps,mapping};
 assert.equal(parse(E.midi(E.probe(),c)).ons[0].note,note);
}
console.log('PASS five grids, hat isolation, off-grid retention, grace strokes, map isolation, 8-bar example');
async function testImport(){
 const storage={};
 const {run,el}=launch(storage);
 const raw=fs.readFileSync('examples/Ashfall.mid');
 const clip={name:'Ashfall.mid',size:raw.length,arrayBuffer:async()=>raw};
 const previous=run('JSON.stringify(sections)');
 run("$('mapPick').value='open';$('refPick').value='16';$('mapping').value='open';$('mapping').change()");
 await el.midiFile.onchange({target:{files:[clip]}});
 assert.match(el.labSummary.textContent,/120 hits/);
 assert.equal(el.insertMidi.disabled,false);
 assert.equal(run('JSON.stringify(sections)'),previous);
 el.insertMidi.onclick();
 assert.equal(run('sections[1].events.length'),120);
 assert.equal(launch(storage).run('sections[1].source.name'),'Ashfall.mid');
 el.undo.onclick();assert.equal(run('JSON.stringify(sections)'),previous);
 el.redo.onclick();assert.equal(run('sections[1].events.length'),120);
 const before=run('JSON.stringify(sections)');
 await el.midiFile.onchange({target:{files:[{...clip,arrayBuffer:async()=>raw.slice(0,7)}]}});
 assert(el.labBody.hidden);assert.equal(run('JSON.stringify(sections)'),before);
 console.log('PASS simulated file picker, review, insertion, reload, undo, redo and failed import isolation');
}
testImport().catch(e=>{console.error(e);process.exitCode=1});
async function feelControls(){
  const local={},app=launch(local);
  const {run,el}=app;
  run("choose(1);$('pocketAmount').value=80;$('accentAmount').value=70;$('feelSource').value='grunge';syncFeel()");
  const snapshot=()=>run('JSON.stringify(sections)');
  const original=snapshot();
  run('download=(bytes)=>{globalThis.zipPair=bytes}');
  el.pair.onclick();
  assert.equal(snapshot(),original);
  assert(Buffer.from(run('zipPair')).includes(Buffer.from('B-performance.mid')));
  el.commitB.onclick();
  const after=snapshot();
  assert.notEqual(after,original);
  assert.equal(launch(local).run('JSON.stringify(sections)'),after);
  el.undo.onclick();assert.equal(snapshot(),original);
  el.redo.onclick();assert.equal(snapshot(),after);
  el.clearFeel.onclick();assert.equal(run('sections[1].feel'),undefined);
  await el.readFeel.onchange({target:{files:[{size:1024,text:async()=>fs.readFileSync('examples/Strata/Ashfall-feel.json','utf8')}]}});
  assert.equal(el.feelSource.value,'loaded');
  assert.equal(el.commitB.disabled,false);
  el.commitB.onclick();
  assert.equal(run('sections[1].feel.profile.name'),'Ashfall.mid');
  el.freeze.onclick();assert(el.commitB.disabled);
  console.log('PASS A/B export keeps A, application, profile import, history, persistence and frozen controls');
}
feelControls().catch(e=>{console.error(e);process.exitCode=1});
function playerControls(){
 const storage={},app=launch(storage);
 const {run,el}=app;
 run("choose(1);$('keepK').value='100';$('keepS').value='0';$('keepT').value='0';$('keepH').value='0';$('finish').value='two';$('snareMode').value='rim';$('repairParts').checked=true");
 const snap=()=>run('JSON.stringify(sections)');
 const before=snap();
 el.checkSong.onclick();assert.match(el.playerState.textContent,/assigned/);
 el.planTake.onclick();assert.equal(el.playerApply.disabled,false);
 assert.equal(snap(),before);
 run("download=data=>globalThis.playerZip=data");
 el.playerSave.onclick();
 assert(Buffer.from(run('playerZip')).includes(Buffer.from('Review.json')));
 assert.equal(snap(),before);
 el.playerApply.onclick();const after=snap();
 assert.notEqual(after,before);assert.equal(el.playerApply.disabled,true);
 assert.equal(launch(storage).run('JSON.stringify(sections)'),after);
 el.undo.onclick();assert.equal(snap(),before);
 el.redo.onclick();assert.equal(snap(),after);
 el.planTake.onclick();el.keepK.oninput();
 assert.equal(el.playerApply.disabled,true);
 el.freeze.onclick();assert.equal(el.planTake.disabled,true);
 console.log('PASS simulated drummer controls, review isolation, export, undo, redo, reload and invalidation');
}
playerControls();
function compositionControls(){
  const local={},app=launch(local);
  const {run,el}=app;
  const snap=()=>run('JSON.stringify(sections)');
  const original=snap();
  el.songPreset.onclick();
  el.composeNow.onclick();
  assert.equal(el.songTabs.children.length,3);
  assert.equal(el.songOptions.hidden,false);
  el.songTabs.children[1].onclick();
  assert.equal(snap(),original);
  run('download=bytes=>globalThis.composerZip=bytes');
  el.songDownload.onclick();
  const data=Buffer.from(run('composerZip'));
  for(const name of ['Swell/Patterns/02 - Verse 1.mid','Pulse/Project.json','Surge/Arrangement.json'])assert(data.includes(Buffer.from(name)));
  assert.equal(snap(),original);
  el.songCommit.onclick();
  assert(el.songOptions.hidden);
  const after=snap();
  assert.notEqual(after,original);
  assert.equal(run('sections[1].composition.choice'),'swell');
  assert.equal(launch(local).run('JSON.stringify(sections)'),after);
  el.undo.onclick();assert.equal(snap(),original);
  el.redo.onclick();assert.equal(snap(),after);
  el.composeNow.onclick();el.add.onclick();
  assert(el.songOptions.hidden);
  console.log('PASS three-way comparison, ZIP patterns, preview isolation, commit, undo, redo, reload and stale take invalidation');
}
compositionControls();
async function testVault(){
 const store={},app=launch(store);
 const {run,el}=app;
 const before=run('JSON.stringify(sections)');
 const backup=fs.readFileSync('examples/La-Deriva-Patterns.json','utf8');
 const file=text=>({target:{files:[{text:async()=>text}]}});
 await el.vRestore.onchange(file(backup));
 assert.equal(run('bank.length'),0);
 assert.equal(run('staged.length'),45);
 await el.vCommit.onclick();
 assert.equal(run('bank.length'),45);
 await el.vRestore.onchange(file(backup));await el.vCommit.onclick();
 assert.equal(run('bank.length'),45);
 assert.equal(run('JSON.stringify(sections)'),before);
 el.vStar.checked=true;el.vAccept.checked=true;el.vRate.value='5';el.vFeel.value='Hypnotic';
 await el.vUpdate.onclick();
 assert.equal(launch(store).run('bank[0].rating'),5);
 el.vApproved.checked=true;el.vApproved.oninput();assert.equal(run('results.length'),1);
 await el.vProfile.onclick();assert.equal(run('loadedFeel.source.approvedPatterns'),1);
 run('download=bytes=>globalThis.zipBundle=bytes');
 await el.vZip.onclick();assert(Buffer.from(run('zipBundle')).includes(Buffer.from('Patterns.json')));
 el.vReset.onclick();el.vKind.value='Kick';el.vKind.oninput();assert.equal(run('results.length'),3);
 await el.vReplace.onclick();assert(run("sections[0].locks.includes('kick')"));
 el.undo.onclick();assert.equal(run('JSON.stringify(sections)'),before);
 await el.vInsert.onclick();assert(run("sections[1].frozen"));
 el.undo.onclick();assert.equal(run('JSON.stringify(sections)'),before);
 await el.vRestore.onchange(file('{"bad":1}'));assert.equal(run('bank.length'),45);
 const stale=launch(store);
 await el.vOne.onclick();await el.vCommit.onclick();
 await stale.el.vUpdate.onclick();
 assert.match(stale.el.vStatus.textContent,/changed/);
 const fresh=launch({});
 const bytes=fs.readFileSync('examples/Ashfall.mid');
 fresh.run("$('vMap').value='open'");
 await fresh.el.vFiles.onchange({target:{files:[{name:'bad.mid',arrayBuffer:async()=>bytes.slice(0,7)},{name:'Ashfall.mid',arrayBuffer:async()=>bytes}]}});
 assert.equal(fresh.run('staged.length'),1);
 await fresh.el.vCommit.onclick();
 assert.equal(fresh.run('bank[0].part.events.length'),120);
 fresh.run('localStorage.setItem=()=>{throw Error("full")}');
 await fresh.el.vOne.onclick();await fresh.el.vCommit.onclick();
 assert.equal(fresh.run('bank.length'),1);assert.equal(fresh.run('staged.length'),1);
 console.log('PASS simulated batch import, backup, duplicate handling, approval, profile, filtered ZIP, insertion, undo, stale write and storage failure');
}
testVault().catch(e=>{console.error(e);process.exitCode=1});
function testExpression(){
 const storage={}, {run,el}=launch(storage);
 run('sections[0].frozen=false; render(); download=(data)=>globalThis.pack=data');
 el.expKind.value='five';el.expHat.value='bark';el.expGhost.value='single';
 const a=run('JSON.stringify(sections)');
 el.expReview.onclick();
 assert.equal(el.expApply.disabled,false,el.expResult.textContent);
 el.expZip.onclick();assert.equal(run('pack[0]'),80);
 assert.equal(a,run('JSON.stringify(sections)'));
 el.expApply.onclick();
 const b=run('JSON.stringify(sections)');assert.notEqual(a,b);
 assert.equal(launch(storage).run('JSON.stringify(sections)'),b);
 el.undo.onclick();assert.equal(run('JSON.stringify(sections)'),a);
 el.redo.onclick();assert.equal(run('JSON.stringify(sections)'),b);
 el.expReview.onclick();el.next.onclick();assert.ok(el.expApply.disabled);
 run('cfg.mapping="open";cfg.maps.open={centerL:81};drawMap()');
 el.probe.onclick();assert.equal(run('E.parseSMF(pack).notes.length'),56);
 console.log('PASS simulated expression review, ZIP, apply, reload, undo, redo, bar change and extended probe');
}
testExpression();
function testIdentity(){
 const storage={}, {run,el}=launch(storage);
 run('download=(data)=>globalThis.pack=data');
 const a=run('JSON.stringify(snapshot())');
 el.idReview.onclick();
 assert.equal(el.idApply.disabled,false,el.idReviewText.textContent);
 el.idPack.onclick();
 assert.equal(run('pack[0]'),80);
 assert.equal(a,run('JSON.stringify(snapshot())'));
 el.idFreedom.value='31';el.idFreedom.oninput();assert.ok(el.idApply.disabled);
 el.idReview.onclick();el.idApply.onclick();
 assert.equal(run('drummer.freedom'),31);
 const b=run('JSON.stringify(snapshot())');
 assert.equal(launch(storage).run('JSON.stringify(snapshot())'),b);
 el.undo.onclick();assert.equal(run('JSON.stringify(snapshot())'),a);
 el.redo.onclick();assert.equal(run('JSON.stringify(snapshot())'),b);
 el.idReview.onclick();el.freeze.onclick();assert.ok(el.idApply.disabled);
 const migrated=launch({'df-1.8-working':a});
 assert.equal(migrated.run('JSON.stringify(snapshot())'),a);
 console.log('PASS song drummer A/B, apply, undo, redo, reload, stale preview and migration');
}
testIdentity();
function testMobile(){
 const storage={}, {run,el}=launch(storage,true);
 assert.equal(el.gridOptions.open,false);
 for(const key of ['Grid','Feel','Song','Files','Setup','Grid']){
  el['tab'+key].onclick();assert.equal(run('document.body.dataset.view'),key);
 }
 run('document.body={dataset:{}};globalThis.window={scrollTo(){}};globalThis.download=data=>globalThis.pack=data');

 el.phoneSection.value='1';el.phoneSection.onchange();
 assert.equal(run('selected'),1);
 el.phoneBpm.value='104';el.phoneBpm.onchange();
 assert.equal(run('cfg.bpm'),104);
 const hit=()=>el.grid.children.find(c=>c['aria-label']?.startsWith('Kick step 1 '));
 if(!hit()['aria-pressed'])hit().onclick();
 const before=run('JSON.stringify(snapshot())');
 run("$('hitSheet').showModal=()=>{};$('hitSheet').close=()=>{}");
 el.hitMode.onclick();hit().onclick();
 el.hitVel.value='45';el.hitTime.value='-5';el.hitCancel.onclick();
 assert.equal(before,run('JSON.stringify(snapshot())'));
 hit().onclick();el.hitVel.value='88';el.hitTime.value='7.5';el.hitForm.onsubmit({preventDefault(){}});
 assert.equal(run('editingNote.n.offset'),7.5);assert.equal(run('editingNote.n.velocity'),88);
 el.phoneUndo.onclick();assert.equal(before,run('JSON.stringify(snapshot())'));
 el.phoneRedo.onclick();assert.match(hit()['aria-label'],/velocity 88/);
 el.phoneExport.onclick();assert.ok(run('E.parseSMF(pack).notes.length')>100);
 el.liveTry.onclick();assert.equal(el.liveApply.disabled,false);
 el.livePack.onclick();assert.equal(run('pack[0]'),80);
 el.liveApply.onclick();assert.match(hit()['aria-label'],/velocity 88/);
 assert.equal(launch(storage).run('JSON.stringify(snapshot())'),run('JSON.stringify(snapshot())'));
 console.log('PASS mobile section, BPM, velocity, timing, cancel, undo, redo, MIDI, Live Room ZIP, protection and persistence');
}
testMobile();

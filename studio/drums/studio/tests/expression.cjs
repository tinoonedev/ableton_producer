const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('Drumforge-2.0.0.html','utf8');
const env=vm.createContext({TextEncoder,TextDecoder});
vm.runInContext(html.split('<script>')[1].split('</script>')[0],env);
const E=env.Engine;
const cfg={maps:{},genre:'grunge',bpm:100,channel:0,mapping:'open',seed:1504,human:68,swing:0,variation:35,fill:38};
const X=E.expression;
cfg.seed=1804;
const s=E.makeSection('Verse',8,1);
s.fill='none';
for(let bar=0;bar<8;bar++){
  const add=(voice,tick,velocity,offset)=>s.events.push({voice,tick,velocity,bar,offset});
  for(const t of [0,1440,1920,2640])add('kick',t,t%1920?89:109,t===0?0:2);
  for(const t of [960,2880])add('snare',t,104+bar%3,10);
  for(let i=0;i<8;i++)add('hat',480*i,(i%2?61:84)+bar%4,i%2?2:-2);
}
const before=JSON.stringify(s),kick=n=>n.voice==='kick';
const options={hats:'bark',ghosts:'single',kind:'five'};
const b=X.decorate(s,cfg,options).take;
assert.equal(JSON.stringify(s),before);
assert.equal(JSON.stringify(s.events.filter(kick)),JSON.stringify(b.events.filter(kick)));
assert.equal(b.events.filter(n=>n.voice==='pedal').length,3);
assert.equal(b.events.filter(n=>n.voice==='ghost').length,8);
const file=(part,c=cfg)=>E.parseSMF(E.midi([part],c));
const ref=E.analyse(file(s),{mapping:'open',name:'Contratiempo A'});
const r=X.evaluate([b],0,cfg,ref);
assert.equal(r.allocationPct,100,JSON.stringify(r.issues));
assert.equal(r.comparison.find(d=>d.role==='kick').timing,0);
assert.equal(r.fallback.centerR,3);
assert.ok(file(b).notes.every(n=>E.voices.some(v=>v.abbey===n.note)));
for(const mapping of ['open','tight','gm']){
  const c={...cfg,mapping,maps:{open:{centerR:81,centerL:83},tight:{centerR:88,centerL:89}}};
  const scan=E.analyse(file(b,c),c);
  if(mapping==='gm'){assert.ok(scan.rows.every(h=>h.note<80));continue}
  assert.equal(scan.rows.filter(n=>n.note===c.maps[mapping].centerR).length,3);
  assert.equal(E.importPart(scan,'Verse',1).events.filter(n=>n.art==='centerL').length,2);
}
assert.throws(()=>X.decorate({...s,frozen:true},cfg,options),/Unlock/);
assert.throws(()=>X.decorate({...s,locks:['snare']},cfg,options),/locked/);
const manual=structuredClone(s);E.edit(manual,'snare',7,3600);
assert.throws(()=>X.decorate(manual,cfg,options),/manual/);
for(const bpm of [40,100,125,145,180,240])for(const kind of Object.keys(X.names))for(const left of [true,false]){
  const c={...cfg,bpm},o={...options,kind,left,ghosts:'double',endBar:3};
  const t=X.decorate(s,c,o).take;
  assert.equal(JSON.stringify(t),JSON.stringify(X.decorate(s,c,o).take));
  assert.equal(JSON.stringify(t.events.filter(kick)),JSON.stringify(s.events.filter(kick)));
  assert.equal(t.events.find(n=>n.bar===3&&n.art?.startsWith('center')).art,left?'centerL':'centerR');
  const check=X.evaluate([t],0,c);
  assert.ok(check.allocationPct<=100&&check.allocationPct>0);
  assert.equal(file(t,c).notes.length,check.strokes);
}
const load=X.workload({bpm:125,assigned:Array.from({length:32},(_,i)=>({tick:i*100,limb:'RH',velocity:120,si:0}))});
assert.ok(load.flags.length&&load.peaks.RH===20);
const dir='examples/Contratiempo/';
fs.mkdirSync(dir,{recursive:true});
for(const [id,take] of [['A',s],['B',b]]){
 fs.writeFileSync(dir+id+'.mid',E.midi([take],cfg));
 fs.writeFileSync(dir+id+'-Project.json',JSON.stringify({version:3,songId:'contratiempo-'+id,counter:2,cfg,sections:[take],meta:{songTitle:'Contratiempo '+id,kitName:'Abbey Road 70s Open · candidate',notes:'8-bar grunge verse'}},null,2));
}
fs.writeFileSync(dir+'Review.json',JSON.stringify({options,review:r,sticking:E.inspectPlaying([b],cfg)},null,2));
fs.writeFileSync(dir+'README.txt','Contratiempo • 100 BPM • 4/4 • 8 bars\nPlay A then B on the same drum track at bar 1, channel 1. Both use the provisional Open Kit base map. B adds alternating hat accents, openings with pedal closes, eight ghosts and a five-stroke ending. The kick is identical. Open either project in Drumforge to adjust assignments and export again. No samples included.\n');
console.log('PASS 72 expression variants, locks, MIDI routing, hand tags, reference timing and workload. Contratiempo A/B',ref.rows.length,r.strokes,r.allWarnings,'warnings');

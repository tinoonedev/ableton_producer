const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const core = require('../drumforge-core.js');
require('../drumforge-presets.js');

const html = fs.readFileSync(require('node:path').join(__dirname, '../studio/Drumforge-2.0.0.html'), 'utf8');
const context = vm.createContext({TextEncoder, TextDecoder});
vm.runInContext(html.split('<script>')[1].split('</script>')[0], context);
const studio = context.Engine;
const project = {
  version:4, title:'Test', tempo:110, seed:42, genre:'grunge', swing:12, humanize:25, fillIntensity:60,
  sections:[{type:'Verse', bars:4, energy:65, steps:{'1:45:7':117, '1:36:0':0}}]
};

test('preserves the full Arranger catalogue and renders every groove in Studio', () => {
  assert.equal(DrumforgePresets.forms.length, 27);
  assert.equal(core.styles.length, 28);
  for (const {key} of core.styles) {
    const source = {...project, genre:key};
    const copy = studio.importArrangement(source);
    assert.ok(copy.sections[0].frozen);
    assert.ok(studio.genres[copy.cfg.genre]);
    assert.equal(copy.sections[0].events.length, core.buildEvents(source).filter(e => e.type === 'on').length);
    assert.ok(studio.midi(copy.sections, copy.cfg).length > 50);
  }
});

test('keeps 64th-note timing, velocity and low tom pitch across the two engines', () => {
  const {sections,cfg} = studio.importArrangement(project);
  const note = core.buildEvents(project).find(e => e.type === 'on' && e.note === 45 && e.velocity === 117);
  const copy = studio.schedule(sections,cfg).find(e => e.note === 45 && e.velocity === 117);
  assert.equal(copy.tick, Math.round(note.tick));
  assert.equal(sections[0].events.find(e => e.voice === 'low' && e.velocity === 117).tick, 420);
});

test('keeps manual hits and rests when regenerating an unlocked copy', () => {
  const {sections:[part], cfg} = studio.importArrangement(project);
  part.frozen = false;
  studio.perform(part, cfg, 0);
  assert.ok(part.events.some(n => n.bar === 1 && n.voice === 'low' && n.velocity === 117));
  assert.ok(!part.events.some(n => n.bar === 1 && n.voice === 'kick' && studio.atTick(n) === 0));
});

test('rejects mixed meters without changing the arrangement', () => {
  const mixed = {...project, sections:[...project.sections, {...project.sections[0], meter:'7/8'}]};
  const before = JSON.stringify(mixed);
  assert.throws(() => studio.importArrangement(mixed), /4\/4/);
  assert.equal(JSON.stringify(mixed), before);
});

test('rejects sections beyond Studio limits before rendering', () => {
  assert.throws(() => studio.importArrangement({...project, sections:[{bars:65}]}), /64 bars/);
});

test('NI factory maps route each articulation through MIDI and back', () => {
  const {factory}=studio.production;
  for (const mapping of ['open','tight']) {
    const cfg={mapping,maps:factory,bpm:110,channel:0};
    const notes=factory[mapping];
    assert.equal(new Set(Object.values(notes)).size,27);
    assert.deepEqual(Object.values(notes),[36,38,39,40,37,42,80,44,51,49,47,45,41,66,68,76,77,78,53,52,48,81,83,84,86,60,mapping==='open'?82:101]);
    const events=Object.keys(notes).map((id,i)=>{
      const art=studio.expression.arts[id];
      return {voice:art?art[0]:id,art:art?id:undefined,bar:i,tick:0,velocity:90,offset:0};
    });
    const bytes=studio.midi([{type:'Verse',bars:events.length,events}],cfg);
    const parsed=studio.parseSMF(bytes);
    assert.deepEqual(Array.from(parsed.notes,h=>h.note),Object.values(notes));
    assert.ok(studio.production.factoryActive(cfg));
    assert.equal(studio.production.factoryActive({...cfg,maps:{}}),false);
  }
});

test('all factory patterns preserve protected positions and leave other bars intact',()=>{
  const {pattern,grooves,fills}=studio.production;
  const s=studio.makeSection('Verse',2,1);
  s.events=[{voice:'kick',bar:0,tick:0,velocity:84,offset:2},{voice:'ride',bar:1,tick:0,velocity:90,offset:3}];
  s.locks=['kick'];
  studio.edit(s,'snare',0,2880);
  for(const title of [...Object.keys(grooves),...Object.keys(fills)]){
    const copy=pattern(s,0,title);
    assert.ok(copy.events.length>2);
    assert.ok(s.events.every(n=>copy.events.includes(n)));
    assert.ok(!copy.events.some(n=>n.tick===2880&&studio.family(n.voice)==='snare'));
    assert.equal(s.events.length,2);
    assert.throws(()=>pattern({...s,frozen:true},0,title),/Unlock/);
  }
});

test('Ableton parts reconstruct every full-song note across section boundaries',()=>{
  const p=studio.importArrangement(project);
  const s=studio.makeSection('Chorus',1,2);
  s.events=[{voice:'snare',bar:0,tick:0,velocity:110,stroke:'drag',offset:-8},
    {voice:'crash',bar:0,tick:0,velocity:120,offset:-3}];
  p.sections.push(s);
  const {result,report}=studio.production.files(p);
  const get=name=>result.find(f=>f.name===name).data;
  const full=studio.parseSMF(get('Full Song.mid'));
  const rows=file=>Array.from(file.notes,h=>[h.t,h.duration,h.note,h.velocity,h.ch].join('/'));
  const parts=result.filter(f=>f.name.startsWith('Parts/')).flatMap(f=>{
    const track=studio.parseSMF(f.data);
    assert.deepEqual(track.ends,full.ends);
    assert.equal(track.ppq,960);
    assert.equal(track.markers.length,2);
    return rows(track);
  });
  assert.equal(report.notes,full.notes.length);
  assert.deepEqual(Array.from(parts).sort(),rows(full).sort());
  const saved=JSON.parse(new TextDecoder().decode(get('Project.json')));
  assert.deepEqual(studio.midi(saved.sections,saved.cfg),get('Full Song.mid'));
});

test('hat review finds rapid changes across sections without rewriting a locked performance',()=>{
  const cfg={bpm:100,channel:0,mapping:'tight',maps:{tight:{...studio.production.factory.tight,loose:79}}};
  const hit=(tick,voice,art)=>({tick,bar:0,voice,art,velocity:95,offset:0});
  const sections=[[hit(3776,'open','wide')],[hit(0,'open','loose'),hit(200,'pedal'),hit(216,'open','half')]]
    .map(events=>({type:'Verse',bars:1,energy:65,events,frozen:true}));
  const before=JSON.stringify(sections);
  const {report,result}=studio.production.files({sections,cfg});
  assert.equal(report.hatTransitions.length,1);
  const cue=report.hatTransitions[0];
  assert.deepEqual([cue.tick,cue.from,cue.to,cue.gapMs,cue.protected],[3840,78,79,40,true]);
  assert.equal(JSON.stringify(sections),before);
  const notes=studio.parseSMF(result.find(f=>f.name==='Full Song.mid').data).notes;
  assert.deepEqual(Array.from(notes,n=>n.note),[78,79,44,77]);
  const saved=JSON.parse(new TextDecoder().decode(result.find(f=>f.name==='Quality.json').data));
  assert.equal(saved.hatTransitions[0].tick,3840);
  assert.equal(studio.inspectPlaying(sections,{...cfg,bpm:60}).hatTransitions.length,0);
});

test('hat review respects mapped pitches, grace notes and the 50 ms boundary',()=>{
  const cfg={bpm:100,mapping:'tight',maps:studio.production.factory};
  const check=(tick,art,stroke)=>studio.inspectPlaying([{bars:1,events:[
    {bar:0,tick:0,voice:'open',art:'quarter',velocity:90,offset:0},
    {bar:0,tick,voice:'open',art,velocity:88,offset:0,stroke}
  ]}],cfg).hatTransitions;
  assert.equal(check(80,'wide').length,1);
  assert.equal(check(81,'wide').length,0);
  assert.equal(check(64,'quarter').length,0);
  assert.equal(check(120,'half','flam').length,0);
});

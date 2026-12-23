// A lock holds the resolved performance. Manual overrides include rests.
const family = v => ['snare','rim','stick','ghost'].includes(v) ? 'snare'
  : ['hat','open','pedal'].includes(v) ? 'hats' : v;
const position = n => [n.bar,atTick(n)/240,family(n.voice)].join('/');
function edit(section, voice, bar, step) {
  const key = position({voice,bar,tick:step});
  section.edits ??= {};
  section.edits[key] = true;
}
function perform(section,cfg,index) {
  if (section.frozen) return;
  const keep = n => section.locks?.includes(family(n.voice)) ||
    Object.hasOwn(section.edits || {},position(n));
  const held = section.events.filter(n=>n.bar<section.bars && keep(n));
  let generated = buildSection(section,cfg,index);
  if(section.hatGrid) generated=hatTake(section,cfg,generated,section.hatGrid);
  const fresh = generated.filter(n=>!keep(n));
  section.events = held.concat(fresh).sort((a,b)=>a.bar-b.bar||atTick(a)-atTick(b));
  if(section.feel)section.events=shapeFeel(section,cfg,section.feel);
}
function probe() {
  return voices.map(v=>({
    type:v.label+' '+v.abbey, bars:1,
    events:[35,65,95,120].map((velocity,i)=>({bar:0,step:i*4,voice:v.id,velocity,offset:0}))
  }));
}

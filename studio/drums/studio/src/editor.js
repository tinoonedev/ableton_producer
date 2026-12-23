const E=Engine,$=id=>document.getElementById(id);
let cfg={maps:{},genre:'grunge',bpm:110,seed:42,mapping:'gm',channel:9,human:55,variation:45,fill:50,swing:0},sections=[],selected=0,bar=0,counter=Date.now(),audio=null,playing=false,playTimer=null,playStart=0,playLen=0,playMode='section',lastStep=-1,noise=null,activeNodes=[];
function option(value,label){const x=document.createElement('option');x.value=value;x.textContent=label;return x}
for(const [id,g] of Object.entries(E.genres))$('genre').append(option(id,g.name));
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('show'),3500)}
function gen(s,i){E.perform(s,cfg,i)}
function regenerate(){stop();sections.forEach(gen);render()}
function template(name){stop();songId=crypto.randomUUID();counter=1;sections=E.templates[name].map(([t,b])=>E.makeSection(t,b,counter++));selected=0;bar=0;regenerate()}
function syncControls(){for(const k of Object.keys(cfg))if(k!=='maps'&&$(k))$(k).value=cfg[k];['human','variation','fill','swing'].forEach(k=>$(k==='variation'?'varVal':k+'Val').textContent=cfg[k]+'%');$('mappinghint').textContent=mapMessage(cfg)}
function setCfg(k){cfg[k]=['genre','mapping'].includes(k)?$(k).value:Number($(k).value);if(k==='bpm')cfg[k]=E.clamp(cfg[k]||110,40,240);if(k==='seed')cfg[k]=Math.max(0,Math.floor(cfg[k]||0));syncControls()}
for(const k of Object.keys(cfg))if(k!=='maps'&&$(k)){
  $(k).addEventListener('change',()=>{
    stop();setCfg(k);render();if(k==="mapping")drawMap();
    if(!['bpm','channel','mapping'].includes(k))toast('Settings ready. Apply to regenerate unlocked parts.');
  });
}
function create(tag,cls,txt){let e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function choose(i){stop();selected=i;bar=0;render()}
function changed(s,i){stop();gen(s,i);bar=Math.min(bar,sections[selected].bars-1);render()}
function render(){syncControls();syncFeel();const total=sections.reduce((t,s)=>t+s.bars,0),dur=Math.round(total*240/cfg.bpm);$('bars').textContent=total;$('duration').textContent=Math.floor(dur/60)+':'+String(dur%60).padStart(2,'0');$('hits').textContent=sections.reduce((t,s)=>t+s.events.length,0).toLocaleString();const timeline=$('timeline'),list=$('sections');timeline.replaceChildren();list.replaceChildren();let head=create('div','sectionrow header');['#','Section','Bars','Energy','End fill','Order'].forEach(t=>head.append(create('span','',t)));list.append(head);
let start=1;sections.forEach((s,i)=>{const segment=create('button','segment'+(i===selected?' selected':''),s.type);segment.style.setProperty('--c',E.types[s.type][1]);segment.style.flex=s.bars+' 0 0';segment.append(create('small','',start+'–'+(start+s.bars-1)));start+=s.bars;segment.onclick=()=>{choose(i);phoneGo('Grid')};wireSegment(segment,i);timeline.append(segment);
let row=create('div','sectionrow'+(i===selected?' selected':''));let num=create('button','quiet',String(i+1));num.title='Select section';num.onclick=()=>choose(i);row.append(num);let type=create('select');type.setAttribute('aria-label','Section '+(i+1)+' type');Object.keys(E.types).forEach(t=>type.append(option(t,t)));type.value=s.type;type.onchange=()=>{s.type=type.value;s.energy=E.types[s.type][0];s.fill=s.type==='Outro'?'none':s.type==='Fill'?'full':'auto';changed(s,i)};type.disabled=!!s.frozen;row.append(type);
let bars=create('input');bars.type='number';bars.min=1;bars.max=64;bars.value=s.bars;bars.setAttribute('aria-label','Section bars');bars.onchange=()=>{if(+bars.value<s.bars && !confirm('Trim this section? Hits beyond its end will be removed.')){bars.value=s.bars;return}
s.bars=E.clamp(Math.floor(Number(bars.value)||1),1,64);changed(s,i)};row.append(bars);let energy=create('div','energy');let range=create('input');range.type='range';range.min=0;range.max=100;range.value=s.energy;range.setAttribute('aria-label','Section energy');let val=create('span','',s.energy+'%');range.oninput=()=>val.textContent=range.value+'%';range.onchange=()=>{s.energy=+range.value;changed(s,i)};energy.append(range,val);row.append(energy);let fill=create('select');fill.setAttribute('aria-label','End fill');[['auto','Auto'],['none','None'],['short','1 beat'],['half','2 beats'],['full','1 bar']].forEach(([v,l])=>fill.append(option(v,l)));fill.value=s.fill;fill.onchange=()=>{s.fill=fill.value;changed(s,i)};bars.disabled=range.disabled=fill.disabled=!!s.frozen;row.append(fill);
let actions=create('div','actions');let up=create('button','quiet','↑'),down=create('button','quiet','↓'),del=create('button','quiet','×');up.title='Move section up';down.title='Move section down';del.title='Remove section';up.disabled=i===0;down.disabled=i===sections.length-1;del.disabled=sections.length<=1;function move(to){stop();[sections[i],sections[to]]=[sections[to],sections[i]];selected=to;bar=0;render()}up.onclick=()=>move(i-1);down.onclick=()=>move(i+1);del.onclick=()=>{if(phoneQuery?.matches&&!confirm('Remove '+s.type+' from the arrangement?'))return;stop();sections.splice(i,1);selected=Math.min(selected,sections.length-1);bar=0;render()};actions.append(up,down,del);row.append(actions);list.append(row)});renderGrid();persist()}
function renderGrid(){const s=sections[selected];if(!s)return;const grid=$('grid');grid.replaceChildren();drawRoll(s);
$('freeze').textContent=s.frozen?'Unlock section':'Lock section';
$('freeze').setAttribute('aria-pressed',String(!!s.frozen));
$('regenSection').disabled=!!s.frozen;
$('editcount').textContent=Object.keys(s.edits||{}).length+' manual positions · '+(s.locks||[]).length+' locked parts';
$('editTitle').textContent=s.type+' pattern';$('editSub').textContent=E.genres[cfg.genre].name+' · '+s.bars+' bars · '+s.energy+'% energy';$('barLabel').textContent='Bar '+(bar+1)+' / '+s.bars;$('previous').disabled=bar===0;$('next').disabled=bar===s.bars-1;grid.append(create('span','rowlabel','DRUM / STEP'));const columns=drawSteps(grid,s);
for(const voice of E.voices){
  const family=E.family(voice.id),locked=s.locks?.includes(family)||false;
  let label=create('button','rowlabel',(locked?'◆ ':'')+voice.label);
  label.title='MIDI '+E.noteFor(voice,cfg)+' · Toggle '+family+' lock';
  label.setAttribute('aria-pressed',String(locked));
  label.onclick=()=>{
    s.locks=locked?s.locks.filter(v=>v!==family):[...(s.locks||[]),family];
    renderGrid();persist();
  };
grid.append(label);for(const st of columns){let n=s.events.find(n=>n.bar===bar&&E.atTick(n)===st&&n.voice===voice.id);let cell=create('button','cell'+(st%960===0?' beat':'')+(n?' on':''));cell.style.setProperty('--voice',voice.c);cell.style.setProperty('--vel',n?.velocity||0);cell.dataset.step=st;cell.setAttribute('aria-label',voice.label+' step '+(1+columns.indexOf(st))+(n?' velocity '+n.velocity:' off'));cell.setAttribute('aria-pressed',!!n);cell.title='Tick '+st+(n?' · Velocity '+n.velocity:' · Add hit');
const art=n&&E.expression.artFor(n);
if(art)cell.title+=' · '+E.expression.arts[art][1]+' · MIDI '+E.expression.pitch(n,voice,cfg);
cell.textContent=n?.stroke==='flam'?'F':n?.stroke==='drag'?'D':art?E.expression.arts[art][2]:'';
cell.onclick=()=>{
  stop();
  if(inspectHit)return openHit(s,n,voice,st);
  const mode=$('stroke').value||'single';
  if(mode.startsWith('art-')){
    const code=mode.slice(4);
    if(code!=='reset'&&E.expression.arts[code][0]!==voice.id)return toast('Use the '+E.expression.arts[code][0]+' row.');
    if(!n&&code==='reset')return;
    E.edit(s,voice.id,bar,st);
    if(!n){n={bar,tick:st,voice:voice.id,velocity:85,offset:0};s.events.push(n)}
    if(code==='reset')delete n.art;else n.art=code;
    renderGrid();updateHits();persist();return;
  }
  if(mode!=='single'&&!['snare','rim','high','mid','low'].includes(voice.id))return toast('Choose a snare or tom row for grace notes.');
  if(mode==='plain'&&!n)return;
  E.edit(s,voice.id,bar,st);
  if(n&&mode==='single')s.events.splice(s.events.indexOf(n),1);
  else{
    if(!n){n={bar,voice:voice.id,tick:st,velocity:85,offset:0};s.events.push(n)}
    if(mode==='flam'||mode==='drag')n.stroke=mode;else delete n.stroke;
    preview(voice.id,n.velocity);
  }
  renderGrid();updateHits();persist();
};
cell.oncontextmenu=e=>{e.preventDefault();if(!n)return;stop();const value=prompt('Velocity (1–127)',n.velocity);if(value!==null&&Number.isFinite(Number(value))){E.edit(s,voice.id,bar,st);n.velocity=E.clamp(Math.round(Number(value)),1,127);preview(voice.id,n.velocity);renderGrid();persist()}};grid.append(cell)}}}
function updateHits(){$('hits').textContent=sections.reduce((t,s)=>t+s.events.length,0).toLocaleString()}
const fields=['songTitle','kitName','notes'];
const metadata=()=>Object.fromEntries(fields.map(k=>[k,$(k).value.trim()]));
function setMeta(m){for(const k of fields)$(k).value=String(m?.[k]||'')}
fields.forEach(k=>$(k).onchange=()=>persist());
function validProject(p){if(!p||(p.drummer!=null&&!E.identity.valid(p.drummer))||![undefined,1,2,3].includes(p.version)||!p.cfg||!Array.isArray(p.sections)||p.sections.length<1||p.sections.length>64)return false;if(!E.genres[p.cfg.genre]||!validMaps(p.cfg.maps)||!['gm','abbey','tight','open'].includes(p.cfg.mapping)||![0,9].includes(+p.cfg.channel)||!Number.isFinite(+p.cfg.bpm)||p.cfg.bpm<40||p.cfg.bpm>240)return false;return p.sections.every(s=>s&&E.validFeel(s.feel)&&[undefined,8,12,16,24,32].includes(s.hatGrid)&&Object.hasOwn(E.types,s.type)&&(!s.locks||Array.isArray(s.locks))&&Number.isInteger(s.bars)&&s.bars>=1&&s.bars<=64&&Number.isFinite(s.energy)&&s.energy>=0&&s.energy<=100&&Array.isArray(s.events)&&s.events.every(n=>n&&(n.art===undefined||typeof n.art==="string"&&E.expression.artFor(n)===n.art)&&E.voices.some(v=>v.id===n.voice)&&Number.isInteger(n.bar)&&n.bar>=0&&n.bar<s.bars&&Number.isInteger(E.atTick(n))&&E.atTick(n)>=0&&E.atTick(n)<3840&&Number.isInteger(n.velocity)&&n.velocity>=1&&n.velocity<=127&&Number.isFinite(n.offset)))}
function openProject(p,focus=0,at=0){if(!validProject(p))throw Error('Invalid Drumforge project');stop();setMeta(p.meta);
drummer=p.drummer||null;cfg.maps={};songId=p.songId||crypto.randomUUID();
for(const k of Object.keys(cfg))if(Object.hasOwn(p.cfg,k))cfg[k]=p.cfg[k];
sections=p.sections;
if(![2,3].includes(p.version))sections.forEach(s=>s.frozen=true);
counter=Math.max(Number(p.counter)||1,...sections.map(s=>(Number(s.id)||0)+1));
drawMap();if(sourceFile)refreshReport();selected=E.clamp(focus,0,sections.length-1);bar=E.clamp(at,0,sections[selected].bars-1);render()}
function download(data,name,type){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
const filename=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-');
function name(){return 'drumforge-'+cfg.genre+'-'+cfg.bpm+'bpm'}
$('generate').onclick=()=>{regenerate();toast('Arrangement regenerated')};$('randomize').onclick=()=>{cfg.seed=Math.floor(Math.random()*1e9);regenerate();toast('New take created')};$('reset').onclick=()=>{if(confirm('Replace the current arrangement?')){setMeta();template('full')}};$('applyTemplate').onclick=()=>{if(confirm('Replace arrangement with this template?'))template($('template').value)};
$('add').onclick=()=>{if(sections.length>=64)return toast('Maximum 64 sections');stop();let s=E.makeSection('Verse',4,counter++);sections.splice(selected+1,0,s);selected++;bar=0;gen(s,selected);render()};
$('regenSection').onclick=()=>{let s=sections[selected];s.take=(s.take||0)+1;changed(s,selected);toast('Section regenerated')};
$('previous').onclick=()=>{stop();bar--;renderGrid();syncExpression()};$('next').onclick=()=>{stop();bar++;renderGrid();syncExpression()};
$('export').onclick=()=>{download(E.midi(sections,cfg),name()+'.mid','audio/midi');toast('Song MIDI exported')};
$('sectionExport').onclick=()=>{const s=sections[selected];download(E.midi([s],cfg),name()+'-'+String(selected+1).padStart(2,'0')+'-'+filename(s.type)+'.mid','audio/midi');toast('Section MIDI exported')};
$('exportAll').onclick=()=>{const files=sections.map((s,i)=>({name:String(i+1).padStart(2,'0')+'-'+filename(s.type)+'.mid',data:E.midi([s],cfg)}));download(E.zip(files),name()+'-sections.zip','application/zip');toast('Section MIDI files exported')};
$('save').onclick=()=>download(JSON.stringify(snapshot(),null,2),name()+'.json','application/json');
$('load').onchange = async e => {
  try {
    const data = JSON.parse(await e.target.files[0].text());
    const arranger = data.version === 4 && !data.cfg;
    const project = arranger ? E.importArrangement(data) : data;
    openProject(project);
    toast(arranger ? 'Arranger copy loaded. Unlock a section to use Live Room.' : 'Project loaded');
  } catch (error) {
    toast(error instanceof SyntaxError ? 'Invalid project JSON' : error.message);
  } finally {
    e.target.value = '';
  }
};
async function ensureAudio(){if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);let d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(audio.state==='suspended')await audio.resume()}
function hit(voice,velocity,when){if(!audio)return;const vol=velocity/127*.32, dur=voice==='open'?.24:voice==='crash'?.55:voice==='ride'?.3:voice==='hat'||voice==='pedal'?.055:voice==='kick'?.17:['high','mid','low'].includes(voice)?.23:.11;let gain=audio.createGain();gain.gain.setValueAtTime(Math.max(.001,vol),when);gain.gain.exponentialRampToValueAtTime(.001,when+dur);gain.connect(audio.destination);
if(['kick','low','mid','high'].includes(voice)){const o=audio.createOscillator(),freq={kick:130,low:145,mid:190,high:246}[voice];o.frequency.setValueAtTime(freq,when);o.frequency.exponentialRampToValueAtTime(freq*.43,when+.09);o.connect(gain);o.start(when);o.stop(when+dur);activeNodes.push(o);o.onended=()=>activeNodes=activeNodes.filter(x=>x!==o)}else{const n=audio.createBufferSource(),f=audio.createBiquadFilter();n.buffer=noise;f.type=['hat','open','pedal','crash','ride'].includes(voice)?'highpass':'bandpass';f.frequency.value=({hat:7800,open:6600,pedal:6100,ride:4800,crash:3900,snare:1900,rim:2600,ghost:1400,stick:3300})[voice]||1800;f.Q.value=voice==='stick'?5:.7;n.connect(f);f.connect(gain);n.start(when);n.stop(when+dur);activeNodes.push(n);n.onended=()=>activeNodes=activeNodes.filter(x=>x!==n)}}
async function preview(v,vel){try{await ensureAudio();hit(v,vel,audio.currentTime+.01)}catch{}}
function stop(){if(rollActive)$('roll').style.setProperty('--cursor','-2px');playing=false;$('phonePlay').setAttribute('aria-pressed','false');$('phoneSong').setAttribute('aria-pressed','false');clearInterval(playTimer);playTimer=null;for(const n of activeNodes)try{n.stop()}catch{}activeNodes=[];document.querySelectorAll('.playing').forEach(x=>x.classList.remove('playing'));$('play').textContent='▶ Play';$('playstate').textContent='Ready · synthesized preview'}
async function play(mode,audition){stop();try{await ensureAudio()}catch{toast('Audio preview unavailable');return}playing=true;$(mode==='section'?'phonePlay':'phoneSong').setAttribute('aria-pressed','true');playMode=mode;const beats=60/cfg.bpm,stepDur=beats/4;const playingSections=mode==='composition'?audition:mode==='song'?sections:[audition||sections[selected]];
const seq=E.schedule(playingSections,cfg),span=playingSections.reduce((t,s)=>t+s.bars*16,0);
playStart=audio.currentTime+.1;playLen=span*stepDur;lastStep=-1;let cycle=0,nextEvent=0;const lookahead=.13;const run=()=>{if(!playing)return;const now=audio.currentTime,loop=mode==='section'&&$('loop').checked;while(cycle*playLen+playStart<now+lookahead){while(nextEvent<seq.length){const n=seq[nextEvent],t=playStart+cycle*playLen+Math.max(0,n.tick*stepDur/240);if(t>now+lookahead)break;hit(n.voice,n.velocity,Math.max(now+.002,t));nextEvent++}if(nextEvent===seq.length&&loop&&seq.length&&playStart+(cycle+1)*playLen<now+lookahead){cycle++;nextEvent=0}else break}let elapsed=now-playStart;if(elapsed<0)return;if(!loop&&elapsed>=playLen){stop();return}
if(mode==='composition'){
  $('playstate').textContent='Take · bar '+(1+Math.floor(elapsed/(stepDur*16)));
  return;
}
let abs=Math.floor((elapsed%playLen)/stepDur*240);const local=abs%3840;
if(rollActive)$('roll').style.setProperty('--cursor',local/38.4+'%');
const actual=[...document.querySelectorAll('[data-step]')].reduce((best,c)=>+c.dataset.step<=local?Math.max(best,+c.dataset.step):best,0);abs=abs-local+actual;if(abs!==lastStep){lastStep=abs;let nextBar=Math.floor(abs/3840);if(mode==='song'){let i=0;while(i<sections.length-1&&nextBar>=sections[i].bars){nextBar-=sections[i].bars;i++}if(i!==selected){selected=i;bar=nextBar;render()}else if(nextBar!==bar){bar=nextBar;renderGrid()}}else if(nextBar!==bar){bar=nextBar;renderGrid()}document.querySelectorAll('.playing').forEach(x=>x.classList.remove('playing'));document.querySelectorAll('[data-step="'+abs%3840+'"]').forEach(x=>x.classList.add('playing'));$('playstate').textContent=(mode==='song'?'Song':'Section')+' · '+(Math.floor(elapsed/60))+':'+String(Math.floor(elapsed%60)).padStart(2,'0')}};playTimer=setInterval(run,25);$('play').textContent='❚❚ Pause';run()}
$('play').onclick=()=>playing?stop():play('section');$('songPlay').onclick=()=>play('song');$('stop').onclick=stop;

const msg=t=>$('notice').textContent=t;
const pad=n=>String(n).padStart(2,'0');
const clean=t=>t.replace(/[^\p{L}\p{M}\p{N} _-]/gu,' ').trim().replace(/ +/g,' ').slice(0,42)||'Untitled';
function labels(p){const count={};return p.sections.map((s,i)=>{
const n=count[s.type]=(count[s.type]||0)+1;
return pad(i+1)+' - '+s.type+(p.sections.filter(x=>x.type===s.type).length>1?' '+n:'')})}
const caption=p=>[p.meta.songTitle,E.genres[p.cfg.genre].name,p.cfg.bpm+' BPM',p.meta.kitName,'v'+pad(p.rev)].join(' - ');
const folder=p=>[clean(p.meta.songTitle),clean(E.genres[p.cfg.genre].name),p.cfg.bpm+' BPM',clean(p.meta.kitName),'v'+pad(p.rev)].join(' - ');


const voices=[
{id:'kick',label:'Kick',gm:36,abbey:36,c:'#ec9a48'},{id:'snare',label:'Snare',gm:38,abbey:38,c:'#e86674'},{id:'rim',label:'Rimshot / accent',gm:40,abbey:39,c:'#e86674'},{id:'ghost',label:'Ghost snare',gm:38,abbey:40,c:'#d58b98'},{id:'stick',label:'Sidestick',gm:37,abbey:37,c:'#d58b98'},{id:'hat',label:'Closed hi-hat',gm:42,abbey:42,c:'#57c3ac'},{id:'open',label:'Open hi-hat',gm:46,abbey:46,c:'#57c3ac'},{id:'pedal',label:'Pedal hi-hat',gm:44,abbey:44,c:'#57c3ac'},{id:'ride',label:'Ride',gm:51,abbey:51,c:'#70a9dc'},{id:'crash',label:'Crash',gm:49,abbey:49,c:'#e9cf69'},{id:'high',label:'High tom',gm:50,abbey:47,c:'#b199e9'},{id:'mid',label:'Mid tom',gm:47,abbey:45,c:'#b199e9'},{id:'low',label:'Floor tom',gm:43,abbey:43,c:'#b199e9'}];
const genres={
grunge:{name:'Grunge',kick:[0,6,8,10],snare:[4,12],hat:2,ghost:[11],pocket:[2,9,-3],bpm:110},
alternative:{name:'Alternative rock',kick:[0,2,7,8,14],snare:[4,12],hat:2,ghost:[11],pocket:[0,5,-2],bpm:120},
classic:{name:'Classic rock',kick:[0,2,8,10],snare:[4,12],hat:2,ghost:[15],pocket:[0,4,0],bpm:116},
punk:{name:'Punk rock',kick:[0,2,6,8,10,14],snare:[4,12],hat:2,ghost:[],pocket:[0,2,-1],bpm:165},
postpunk:{name:'Post-punk',kick:[0,4,8,12],snare:[4,12],hat:2,ghost:[],pocket:[0,2,-2],bpm:135},
metal:{name:'Heavy rock / metal',kick:[0,2,5,7,8,10,13,14],snare:[4,12],hat:2,ghost:[],pocket:[0,2,0],bpm:130},
funk:{name:'Funk rock',kick:[0,3,6,8,11,14],snare:[4,12],hat:1,ghost:[2,7,9,14],pocket:[2,10,-3],bpm:105},
reggae:{name:'Reggae / dub',kick:[8],snare:[8],hat:2,ghost:[],pocket:[4,12,1],bpm:82},
progressive:{name:'Progressive rock',kick:[0,3,6,8,11,14],snare:[4,12],hat:2,ghost:[6,15],pocket:[0,2,0],bpm:108},
psychedelic:{name:'Psychedelic rock',kick:[0,7,8,14],snare:[4,12],hat:2,ghost:[10],pocket:[3,8,2],bpm:95},
indie:{name:'Indie rock',kick:[0,6,8,14],snare:[4,12],hat:2,ghost:[15],pocket:[2,6,0],bpm:115},
ballad:{name:'Rock ballad',kick:[0,8,10],snare:[4,12],hat:2,ghost:[],pocket:[3,12,4],bpm:74},
blues:{name:'Blues rock',kick:[0,8,10],snare:[4,12],hat:2,ghost:[7,15],pocket:[2,9,1],bpm:100},
hiphop:{name:'Hip-hop / boom bap',kick:[0,3,8,10],snare:[4,12],hat:2,ghost:[15],pocket:[0,13,-1],bpm:90},
pop:{name:'Pop rock',kick:[0,6,8,10],snare:[4,12],hat:2,ghost:[],pocket:[0,3,0],bpm:125},
disco:{name:'Disco / dance rock',kick:[0,4,8,12],snare:[4,12],hat:2,ghost:[],pocket:[0,2,0],bpm:122}};
const types={Intro:[35,'#c7a86a'],Verse:[45,'#6ca3dc'],'Pre-chorus':[68,'#b08be1'],Chorus:[86,'#ef9066'],Bridge:[48,'#70b5a3'],Solo:[80,'#dc9bcd'],Breakdown:[30,'#8e92a1'],Fill:[80,'#e0c269'],'Final chorus':[98,'#ea645a'],Outro:[45,'#c7a86a']};
const templates={full:[['Intro',4],['Verse',8],['Pre-chorus',4],['Chorus',8],['Verse',8],['Pre-chorus',4],['Chorus',8],['Bridge',8],['Final chorus',8],['Outro',4]],short:[['Intro',4],['Verse',8],['Chorus',8],['Outro',4]],jam:[['Intro',4],['Verse',16],['Solo',16],['Breakdown',8],['Chorus',16],['Outro',4]],single:[['Verse',4]]};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function rng(seed){let n=seed>>>0;return()=>{n=(n+0x6D2B79F5)|0;let t=Math.imul(n^(n>>>15),1|n);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0}
function makeSection(type,bars,id){return {id:String(id),type,bars,energy:types[type][0],fill:type==='Fill'?'full':type==='Outro'?'none':'auto',take:0,events:[]}}
function buildSection(s,cfg,index){const g=genres[cfg.genre]||genres.grunge, r=rng(hash([cfg.seed,s.id,s.take,cfg.genre].join(':'))),result=[],e=s.energy/100,v=cfg.variation/100,complex=cfg.fill/100,h=cfg.human/100;const strong=s.type==='Chorus'||s.type==='Final chorus'||s.type==='Solo',low=s.type==='Intro'||s.type==='Breakdown',pre=s.type==='Pre-chorus';
for(let b=0;b<s.bars;b++){const events=[];const add=(voice,step,base)=>{if(!events.some(n=>n.voice===voice&&n.step===step))events.push({bar:b,voice,step,velocity:clamp(Math.round(base+(e-.5)*36+(r()-.5)*15*h),1,127),offset:0})};
let kicks=g.kick.slice();if(low&&e<.4)kicks=kicks.filter((st,i)=>i%2===0||st===8);if(strong&&r()<v*.8&&g!==genres.reggae)kicks.push(14);if(b%4===2&&r()<v&&g!==genres.disco)kicks.push([3,6,11,15][Math.floor(r()*4)]);for(const k of [...new Set(kicks)])add('kick',k,k%4===0?102:88);
let sna=cfg.genre==='reggae'?'stick':strong?'rim':'snare';if(s.type==='Breakdown')sna='stick';for(const st of g.snare)add(sna,st,100);
if(!low)for(const st of g.ghost)if(r()<.4+v*.45)add('ghost',st,31);
let spacing=g.hat;if(low&&e<.35)spacing=4;
for(let st=0;st<16;st+=spacing){const accent=st%4===0;let voice='hat';if(s.type==='Solo' || (strong&&cfg.genre!=='funk'&&b%4>=2))voice='ride';else if((strong||pre)&&st%4===2&&r()<(.18+e*.6))voice='open';if(cfg.genre==='disco'&&st%4===2)voice='open';if(st%2&&cfg.bpm>=175)continue;let base=accent?80:st%2===0?59:43;if(cfg.genre==='reggae')base=accent?58:82;add(voice,st,base);}
if((strong||pre||s.type==='Intro')&&b===0&&e>.45){for(let i=events.length-1;i>=0;i--)if(events[i].step===0&&['hat','open','ride'].includes(events[i].voice))events.splice(i,1);add('crash',0,108)}
let len=0;if(s.type==='Fill')len=16;else if(b===s.bars-1){if(s.fill==='full')len=16;if(s.fill==='half')len=8;if(s.fill==='short')len=4;if(s.fill==='auto')len=pre||strong?8:low?4:complex>.65?8:4;}else if(s.fill==='auto'&&b%4===3&&r()<v*.8)len=4;
if(len){const start=16-len;for(let i=events.length-1;i>=0;i--)if(events[i].step>=start&&events[i].voice!=='kick')events.splice(i,1);const seq=complex<.25?['snare',null,'low',null]:complex<.7?['snare','snare','high','high','mid','mid','low','low']:['snare','high','kick','mid','snare','low','kick','low'];for(let j=0;j<len;j++){if(cfg.bpm>175&&j%2&&complex<.75)continue;let voice=seq[Math.floor(j*seq.length/len)]||null;if(len===4&&complex>=.25)voice=['snare','high','mid','low'][j];if(voice)add(voice,start+j,Math.round(68+j/Math.max(1,len-1)*34));}}
if(s.type==='Outro'&&b===s.bars-1){events.length=0;add('kick',0,106);add('crash',0,105);if(e>.5)add('snare',0,102);}
const fam=vv=>vv==='kick'?0:['snare','rim','ghost','stick'].includes(vv)?1:2;
for(const n of events){const swing=(n.step%2)*cfg.swing/100*15000/cfg.bpm;const pocket=g.pocket[fam(n.voice)]*h; n.offset=Math.round((swing+pocket+(r()-.5)*10*h)*100)/100}
result.push(...events);}
return result}

const fs=require('node:fs'),vm=require('node:vm');
const context=vm.createContext({TextEncoder});
vm.runInContext(fs.readFileSync('Drumforge-2.0.0.html','utf8').split('<script>')[1].split('</script>')[0],context);
const E=context.Engine;
const cfg={maps:{},genre:'grunge',bpm:100,seed:2201,mapping:'open',channel:0,human:68,variation:35,fill:35,swing:0};
const s=E.makeSection('Verse',8,1);
s.locks=['kick','snare','hats','high','mid','low','crash','ride'];
s.frozen=true;
const hit=(bar,voice,tick,velocity,offset,stroke)=>s.events.push({bar,voice,tick,velocity,offset,stroke});
for(let b=0;b<8;b++){
 const lift=b>=6?5:0;
 for(const [t,v] of [[0,108],[1440,84],[1920,101],[2640,90]])hit(b,'kick',t,v+b%3,2);
 for(const t of [960,2880]){
   hit(b,'snare',t,104+lift+(t===2880?3:0),10+b%3,b===3&&t===2880?'flam':b===7&&t===2880?'drag':undefined);
 }
 if([1,4,6].includes(b))hit(b,'ghost',720,29+b,6);
 for(let i=0;i<8;i++){
   if(b===7&&i>=6)break;
   if(b===6&&i===5)continue;
   hit(b,(b===3||b===5)&&i===7?'open':'hat',i*480,[83,54,76,51,86,57,79,63][i]+lift+b%3,[-3,1,-1,2][i%4]);
 }
 if(b===6){hit(b,'hat',2240,47,1);hit(b,'hat',2560,59,2)}
 if(b===7){hit(b,'high',3200,92,0);hit(b,'mid',3520,99,1);hit(b,'low',3720,109,0)}
}
s.events.sort((a,b)=>a.bar-b.bar||a.tick-b.tick);
const project={version:3,songId:'astropolaris-ashfall-01',cfg,sections:[s],counter:2,meta:{songTitle:'Ashfall',kitName:'Abbey Road 70s Open Kit (candidate)',notes:'Eight-bar grunge study. Unlock and release protections to regenerate. Channel 1.'}};
fs.writeFileSync('examples/Ashfall.json',JSON.stringify(project,null,2));
fs.writeFileSync('examples/Ashfall.mid',E.midi([s],cfg));

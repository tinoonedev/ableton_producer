function midi(sections,cfg,sequence=schedule(sections,cfg)){const total=sections.reduce((sum,s)=>sum+s.bars,0)*3840;const ppq=960,bpm=cfg.bpm,ev=[],enc=new TextEncoder(),meta=(tick,type,data)=>ev.push({tick,priority:0,bytes:[255,type,...vlq(data.length),...data]});let us=Math.round(60000000/bpm);meta(0,81,[(us>>16)&255,(us>>8)&255,us&255]);meta(0,88,[4,2,24,8]);meta(0,3,[...enc.encode('Drumforge')]);let bar=0;for(const s of sections){meta(bar*4*ppq,6,[...enc.encode(s.type)]);bar+=s.bars}
const ch=+cfg.channel;
for(const h of sequence){
  ev.push({tick:h.tick,priority:2,bytes:[144+ch,h.note,h.velocity]},
          {tick:h.end,priority:1,bytes:[128+ch,h.note,0]});
}
ev.sort((a,b)=>a.tick-b.tick||a.priority-b.priority);let prev=0,track=[];for(const e of ev){track.push(...vlq(e.tick-prev),...e.bytes);prev=e.tick}track.push(...vlq(bar*4*ppq-prev),255,47,0);const be=(n,k)=>Array.from({length:k},(_,i)=>(n>>>(8*(k-i-1)))&255);return new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,...be(ppq,2),77,84,114,107,...be(track.length,4),...track])}
function vlq(n){let out=[n&127];while(n>>=7)out.unshift((n&127)|128);return out}

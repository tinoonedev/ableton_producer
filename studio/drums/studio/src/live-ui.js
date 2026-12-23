let roomReview=null,roomKey='';
function clearLive(){
  roomReview=null;$('liveReport').textContent='';
  for(const id of ['liveApply','liveB','livePack'])$(id).disabled=true;
}
function syncLive(){
  const s=sections[selected];
  if(!s)return;
  $('livePart').textContent=(selected+1)+' · '+s.type+' · '+s.bars+' bars · '+cfg.bpm+' BPM'+(s.frozen?' · Locked':'');
  $('liveTry').disabled=!!s.frozen;
  const key=selected+'|'+last;
  if(roomKey!==key){roomKey=key;clearLive()}
}
$('liveTry').onclick=()=>{
  stop();clearLive();
  try{
    const b=E.live.take(sections[selected],cfg),song=sections.slice();
    song[selected]=b.take;
    const review=E.expression.evaluate(song,selected,cfg);
    const fallback=Object.values(review.fallback).reduce((a,b)=>a+b,0);
    $('liveReport').textContent=b.ghosts+' added ghosts · '+b.opens+' hat openings · '+b.pickups+' pickups · '+fallback+' base-note fallbacks · '+review.allWarnings+' song warnings';
    roomReview={...b,review};
    for(const id of ['liveApply','liveB','livePack'])$(id).disabled=false;
  }catch(e){$('liveReport').textContent=e.message}
};
$('liveA').onclick=()=>play('section');
$('liveB').onclick=()=>{if(roomReview)play('section',roomReview.take)};
$('liveStop').onclick=stop;
$('roomCSV').onclick=()=>download(E.live.room(sections),name()+'-room.csv','text/csv');
$('liveApply').onclick=()=>{
  if(!roomReview||roomReview.review.allWarnings&&!confirm('Apply with outstanding song warnings?'))return;
  stop();sections[selected]=roomReview.take;clearLive();render();toast('Live Room applied. Undo restores A.');
};
$('livePack').onclick=()=>{
  if(!roomReview)return;
  const enc=t=>new TextEncoder().encode(t);
  const files=[{name:'A-section.mid',data:E.midi([sections[selected]],cfg)},
    {name:'B-section.mid',data:E.midi([roomReview.take],cfg)},
    {name:'B-project.json',data:enc(JSON.stringify({...snapshot(),sections:sections.map((s,i)=>i===selected?roomReview.take:s)},null,2))},
    {name:'Song-room.csv',data:enc(E.live.room(sections))},
    {name:'Review.json',data:enc(JSON.stringify(roomReview.review,null,2))},
    {name:'Mix-notes.txt',data:enc('Astropolaris / Live Room\nAudition A then B on the same drum track at '+cfg.bpm+' BPM. Section '+(selected+1)+' only. Check MIDI assignments in Kontakt.\nTry the Open Kit Glyn Johns mix. For a multichannel mix start with overheads at -3 dB and room at -6 dB, then add kick at -4 and snare at -5. Keep artificial reverb off at first. Try a little snare bleed.\nOptional room compression in Ableton: 6:1, attack 15 ms, release 150 ms. Lower the blend if cymbals pump. These are starting points. Match levels by ear. Apply the full-song CSV offsets manually relative to the chosen room level. No mixer settings are embedded in MIDI.\n')}];
  download(E.zip(files),name()+'-live-room.zip','application/zip');
};

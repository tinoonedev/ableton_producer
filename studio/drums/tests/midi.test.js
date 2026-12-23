const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../drumforge-core.js");

function readVlq(bytes, state) {
  let value = 0, byte;
  do {
    byte = bytes[state.offset++];
    value = (value << 7) | (byte & 0x7f);
  } while (byte & 0x80);
  return value;
}

function parseMidi(bytes) {
  assert.equal(Buffer.from(bytes.slice(0, 4)).toString("ascii"), "MThd");
  const headerLength = Buffer.from(bytes.slice(4, 8)).readUInt32BE(0);
  const format = Buffer.from(bytes.slice(8, 10)).readUInt16BE(0);
  const trackCount = Buffer.from(bytes.slice(10, 12)).readUInt16BE(0);
  const ppq = Buffer.from(bytes.slice(12, 14)).readUInt16BE(0);
  const trackStart = 8 + headerLength;
  assert.equal(Buffer.from(bytes.slice(trackStart, trackStart + 4)).toString("ascii"), "MTrk");
  const trackLength = Buffer.from(bytes.slice(trackStart + 4, trackStart + 8)).readUInt32BE(0);
  const trackEnd = trackStart + 8 + trackLength;
  const state = {offset:trackStart + 8};
  const events = [];
  let tick = 0;
  while (state.offset < trackEnd) {
    tick += readVlq(bytes, state);
    const status = bytes[state.offset++];
    if (status === 0xff) {
      const metaType = bytes[state.offset++];
      const length = readVlq(bytes, state);
      const data = bytes.slice(state.offset, state.offset + length);
      state.offset += length;
      events.push({tick,type:"meta",metaType,data});
      if (metaType === 0x2f) break;
    } else if ((status & 0xf0) === 0x90 || (status & 0xf0) === 0x80) {
      const note = bytes[state.offset++], velocity = bytes[state.offset++];
      events.push({tick,type:(status & 0xf0) === 0x90 ? "on" : "off",channel:status & 0x0f,note,velocity});
    } else {
      throw new Error("Unexpected MIDI status byte 0x" + status.toString(16));
    }
  }
  return {format,trackCount,ppq,events,trackEndTick:events[events.length - 1].tick};
}

function projectFixture() {
  return {
    title:"Regression Fixture",
    genre:"grunge",
    drummer:"studio",
    drumMap:"gm",
    tempo:120,
    swing:0,
    humanize:0,
    fillIntensity:55,
    seed:9173,
    sections:[
      {id:"verse",type:"Verse",bars:2,energy:50,fill:false},
      {id:"chorus",type:"Chorus",bars:1,energy:90,fill:true}
    ]
  };
}

test("full-song MIDI keeps tempo, 4/4, GM drum channel, markers, and exact bar length", function () {
  const project = projectFixture();
  const events = core.buildEvents(project);
  const midi = parseMidi(core.encodeMidi(events, project.tempo));
  const tempo = midi.events.find(function (event) { return event.metaType === 0x51; });
  const meter = midi.events.find(function (event) { return event.metaType === 0x58; });
  const markers = midi.events.filter(function (event) { return event.metaType === 0x06; });
  const noteOns = midi.events.filter(function (event) { return event.type === "on"; });
  const noteOffs = midi.events.filter(function (event) { return event.type === "off"; });

  assert.equal(midi.format, 0);
  assert.equal(midi.trackCount, 1);
  assert.equal(midi.ppq, 960);
  assert.equal(Buffer.from(tempo.data).readUIntBE(0, 3), 500000);
  assert.deepEqual(Array.from(meter.data), [4,2,24,8]);
  assert.deepEqual(markers.map(function (event) { return [event.tick,Buffer.from(event.data).toString("utf8")]; }), [
    [0,"Verse"],
    [2 * core.TICKS_PER_BAR,"Chorus"]
  ]);
  assert.equal(noteOns.length, noteOffs.length);
  assert.ok(noteOns.some(function (event) { return event.note === 36; }), "kick uses GM Bass Drum 1");
  assert.ok(noteOns.every(function (event) { return event.channel === 9; }), "drums use MIDI channel 10");
  assert.equal(midi.trackEndTick, 3 * core.TICKS_PER_BAR);
});

test("single-section MIDI resets its marker to bar one and preserves that section length", function () {
  const project = projectFixture();
  const section = project.sections[1];
  const events = core.buildEvents(project, section);
  const midi = parseMidi(core.encodeMidi(events, project.tempo));
  const marker = midi.events.find(function (event) { return event.metaType === 0x06; });

  assert.equal(marker.tick, 0);
  assert.equal(Buffer.from(marker.data).toString("utf8"), "Chorus");
  assert.equal(midi.trackEndTick, section.bars * core.TICKS_PER_BAR);
  assert.ok(midi.events.some(function (event) { return event.type === "on" && event.note === 36; }));
});

test("repeated bars vary deterministically while fill density follows section energy", function () {
  const project = projectFixture();
  const section = {id:"long",type:"Verse",bars:8,energy:82,fill:false};
  const signatures = [];
  for (let bar = 0; bar < section.bars; bar++) {
    const events = core.generateBar(section,project,0,bar,{});
    signatures.push(events.filter(function (event) { return event.note === 36; }).map(function (event) { return event.step; }).join(","));
  }
  assert.ok(new Set(signatures).size > 1, "kick placement should change across repeated bars");
  assert.deepEqual(
    core.generateBar(section,project,0,3,{}),
    core.generateBar(section,project,0,3,{})
  );

  const hatSignatures = [];
  for (let bar = 0; bar < section.bars; bar++) {
    hatSignatures.push(core.generateBar(section,project,0,bar,{}).filter(function (event) { return event.instrument === "closedHat"; }).map(function (event) { return event.step+":"+event.velocity; }).join(","));
  }
  assert.ok(new Set(hatSignatures).size > 1, "hat subdivisions and accents should vary across repeated bars");

  const low = core.generateBar({id:"low",type:"Verse",bars:4,energy:15,fill:true},project,0,3,{}).filter(function (event) { return event.kind === "fill"; }).length;
  const high = core.generateBar({id:"high",type:"Verse",bars:4,energy:95,fill:true},project,0,3,{}).filter(function (event) { return event.kind === "fill"; }).length;
  assert.ok(high > low, "higher energy should produce a fuller transition fill");
});

test("an energy lift into a chorus adds a fill and crash at the section boundary", function () {
  const project = projectFixture();
  const verse = project.sections[0];
  const chorus = project.sections[1];
  const lastBar = core.generateBar(verse,project,0,verse.bars-1,{nextSection:chorus});

  assert.ok(lastBar.some(function (event) { return event.kind === "fill"; }));
  assert.ok(lastBar.some(function (event) { return event.kind === "transition-crash" && event.note === 49; }));
});

test("drummer profiles and drum-map presets are selectable in the generator", function () {
  const section = {id:"chorus",type:"Chorus",bars:2,energy:75,fill:false};
  const studioProject = projectFixture();
  const powerProject = Object.assign({},studioProject,{drummer:"powerhouse",drumMap:"maschine"});
  const studio = core.buildEvents(Object.assign({},studioProject,{sections:[section]}));
  const power = core.buildEvents(Object.assign({},powerProject,{sections:[section]}));
  const studioKick = studio.find(function (event) { return event.type === "on" && event.sourceNote === 36; });
  const powerKick = power.find(function (event) { return event.type === "on" && event.sourceNote === 36; });

  assert.equal(core.getDrumMap("maschine").key,"maschine");
  assert.equal(core.getDrumMap("abbey70").key,"abbey70");
  assert.ok(powerKick.velocity > studioKick.velocity);
  assert.equal(powerKick.note,36);
  const expectedNotes = {kick:36,crossStick:37,snare:38,closedHat:42,lowTom:45,openHat:46,midTom:47,crash:49,highTom:50,ride:51};
  ["gm","maschine","abbey70"].forEach(function (mapKey) {
    assert.deepEqual(core.getDrumMap(mapKey).notes, expectedNotes, mapKey+" exposes every instrument-to-pitch mapping");
    const mapped = core.buildEvents(Object.assign({},powerProject,{drumMap:mapKey,sections:[section]}));
    mapped.filter(function (event) { return event.type === "on"; }).forEach(function (event) {
      const role = core.roleForNote(event.sourceNote);
      assert.equal(event.note, expectedNotes[role], mapKey+" should export "+role+" on its target pitch");
    });
  });
});

test("project drummer personas resolve per-section style and always use virtuoso subdivisions", function () {
  const project = Object.assign({},projectFixture(),{
    personaId:"session",
    personas:[
      {id:"session",name:"Session Virtuoso",style:"grunge",feel:"studio",virtuoso:true},
      {id:"architect",name:"The Architect",style:"progressive-rock",feel:"powerhouse",virtuoso:true}
    ],
    sections:[{id:"verse",type:"Verse",bars:8,energy:88,fill:false,seed:771}]
  });
  const section=project.sections[0];
  const inherited=core.getPersona(project,section);
  assert.equal(inherited.id,"session","sections without an override inherit the project drummer");

  section.personaId="architect";
  const assigned=core.getPersona(project,section);
  const bar=core.generateBar(section,project,0,1,{});
  const phrase=Array.from({length:section.bars},function(_,index){return core.generateBar(section,project,0,index,{});}).flat();
  assert.equal(assigned.style,"progressive-rock","section assignment resolves the persona's style");
  assert.ok(bar.some(function(event){return event.kind==="hat"&&Number.isInteger(event.step)&&event.step%2===1;}),"virtuoso personas use driving 16th-note hats");
  assert.ok(bar.some(function(event){return event.kind==="hat-32nd"&&event.step%1===.5;}),"virtuoso personas can generate 32nd-note hat ornaments");
  assert.ok(phrase.some(function(event){return event.kind==="snare-32nd"&&event.step%1===.5;}),"virtuoso personas can generate 32nd-note snare grace hits across a phrase");
  assert.ok(bar.some(function(event){return event.kind==="ride";}),"the assigned progressive-rock style shapes the part");

  section.personaId=null;
  const sessionBar=core.generateBar(section,project,0,1,{});
  const sessionPhrase=Array.from({length:section.bars},function(_,index){return core.generateBar(section,project,0,index,{});}).flat();
  assert.equal(core.getPersona(project,section).style,"grunge");
  assert.ok(sessionPhrase.some(function(event){return event.kind==="hat-32nd";}),"every project persona gets virtuoso subdivision behavior");
  const architectKick=bar.find(function(event){return event.kind==="kick"&&event.step===0;});
  const sessionKick=sessionBar.find(function(event){return event.kind==="kick"&&event.step===0;});
  assert.ok(architectKick.velocity>sessionKick.velocity,"the persona's playing feel changes its performance dynamics");
});

test("the selected drum map translates instrument roles to target pitches", function () {
  const map = core.getDrumMap("maschine");
  const originalKick = map.notes.kick;
  try {
    map.notes.kick = 60;
    const project = Object.assign({},projectFixture(),{drumMap:"maschine",sections:[{id:"kick-test",type:"Verse",bars:1,energy:50,fill:false}]});
    const kick = core.buildEvents(project).find(function (event) { return event.type === "on" && event.sourceNote === 36; });
    assert.equal(kick.note,60);
  } finally {
    map.notes.kick = originalKick;
  }
});

test("fill intensity controls fill size and responds to section energy", function () {
  const section = {id:"fill",type:"Verse",bars:1,energy:82,fill:true};
  const sparseProject = Object.assign({},projectFixture(),{fillIntensity:0});
  const busyProject = Object.assign({},projectFixture(),{fillIntensity:100});
  const sparse = core.generateBar(section,sparseProject,0,0,{}).filter(function (event) { return event.kind === "fill"; });
  const busy = core.generateBar(section,busyProject,0,0,{}).filter(function (event) { return event.kind === "fill"; });
  assert.equal(sparse.length,1,"0% keeps an enabled fill to a single hit");
  assert.equal(busy.length,4,"100% produces the fullest four-hit fill at high energy");

  const quiet = core.generateBar(Object.assign({},section,{energy:15}),busyProject,0,0,{}).filter(function (event) { return event.kind === "fill"; });
  assert.ok(quiet.length < busy.length,"lower energy should produce a sparser fill at the same intensity");
});

test("odd-meter MIDI encodes its time signature and ends on the exact meter barline", function () {
  const project = Object.assign({},projectFixture(),{
    meter:{numerator:7,denominator:8,grouping:[2,2,3]},
    sections:[{id:"seven",type:"Verse",bars:3,energy:72,fill:false}]
  });
  const events = core.buildEvents(project);
  const midi = parseMidi(core.encodeMidi(events,project.tempo));
  const meter = midi.events.find(function (event) { return event.metaType === 0x58; });
  const expectedBarTicks = 7 * core.TICKS_PER_QUARTER / 2;

  assert.deepEqual(Array.from(meter.data),[7,3,24,8],"7/8 uses denominator exponent 3");
  assert.equal(core.getMeter(project).stepsPerBar,14,"7/8 presents fourteen sixteenth-note steps");
  assert.equal(events.endTick,3 * expectedBarTicks);
  assert.equal(midi.trackEndTick,3 * expectedBarTicks);
  assert.ok(midi.events.filter(function (event) { return event.type === "on"; }).every(function (event) { return event.tick < events.endTick; }));
});

test("every exposed meter preset has a valid grouping and exact MIDI bar length", function () {
  core.meterPresets.forEach(function (preset) {
    const grouping=preset.groupings[0];
    const project=Object.assign({},projectFixture(),{
      meter:{numerator:preset.numerator,denominator:preset.denominator,grouping:grouping},
      sections:[{id:preset.key,type:"Verse",bars:1,energy:64,fill:false}]
    });
    const events=core.buildEvents(project);
    const midi=parseMidi(core.encodeMidi(events,project.tempo));
    const signature=midi.events.find(function (event) { return event.metaType === 0x58; });
    const barTicks=core.TICKS_PER_QUARTER*preset.numerator*4/preset.denominator;

    assert.equal(grouping.reduce(function (sum,n) { return sum+n; },0),preset.numerator,preset.key+" grouping spans its numerator");
    assert.equal(events.endTick,barTicks,preset.key+" generator bar length");
    assert.equal(midi.trackEndTick,barTicks,preset.key+" encoded MIDI bar length");
    assert.deepEqual(Array.from(signature.data),[preset.numerator,Math.round(Math.log(preset.denominator)/Math.log(2)),24,8],preset.key+" time signature metadata");
  });
});

test("beat grouping moves backbeat accents to the selected group boundaries", function () {
  const section = {id:"seven",type:"Verse",bars:1,energy:75,fill:false};
  const first = Object.assign({},projectFixture(),{genre:"progressive-rock",meter:{numerator:7,denominator:8,grouping:[2,2,3]}});
  const second = Object.assign({},first,{meter:{numerator:7,denominator:8,grouping:[3,2,2]}});
  const firstSnare = core.generateBar(section,first,0,0,{}).filter(function (event) { return event.kind === "snare"; }).map(function (event) { return event.step; });
  const secondSnare = core.generateBar(section,second,0,0,{}).filter(function (event) { return event.kind === "snare"; }).map(function (event) { return event.step; });

  assert.deepEqual(firstSnare,[4]);
  assert.deepEqual(secondSnare,[6]);
});

test("eight-bar phrases restate a motif, develop it, and cadence with a fill", function () {
  const project = Object.assign({},projectFixture(),{genre:"progressive-rock",meter:{numerator:7,denominator:8,grouping:[2,2,3]}});
  const section = {id:"prog-phrase",type:"Verse",bars:16,energy:82,fill:false};
  const phrase = core.generatePhrase(section,project,0,0,{});
  const backbone = function (bar,kind) {
    return bar.filter(function (event) { return kind ? event.kind === kind : event.kind === "kick" || event.kind === "kick-variation" || event.kind === "snare"; })
      .map(function (event) { return [event.note,event.step]; }).sort(function (a,b) { return a[1]-b[1] || a[0]-b[0]; });
  };

  assert.equal(phrase.length,8);
  assert.deepEqual(backbone(phrase[1],"phrase-motif"),backbone(phrase[0]),"bar two echoes the opening kick/snare motif");
  assert.deepEqual(backbone(phrase[4],"phrase-motif"),backbone(phrase[0]),"bar five brings the motif back");
  assert.ok(phrase[6].some(function (event) { return event.kind === "phrase-ride"; }),"the peak adds grouped ride accents");
  assert.ok(phrase[7].some(function (event) { return event.kind === "fill"; }),"the phrase cadence leads into its next phrase");
  assert.deepEqual(phrase,core.generatePhrase(section,project,0,0,{}),"phrase generation is deterministic");
});

test("section meter overrides preserve mixed-meter bar lengths and export signature changes", function () {
  const project=Object.assign({},projectFixture(),{
    meter:{numerator:4,denominator:4,grouping:[4]},
    sections:[
      {id:"verse",type:"Verse",bars:2,energy:55,fill:false},
      {id:"seven",type:"Chorus",bars:3,energy:82,fill:false,meter:{numerator:7,denominator:8,grouping:[2,2,3]}}
    ]
  });
  const events=core.buildEvents(project);
  const midi=parseMidi(core.encodeMidi(events,project.tempo));
  const signatures=midi.events.filter(function(event){return event.metaType===0x58;});
  const markers=midi.events.filter(function(event){return event.metaType===0x06;});
  const second=core.buildEvents(project,project.sections[1]);
  const secondMidi=parseMidi(core.encodeMidi(second,project.tempo));
  const secondSignature=secondMidi.events.find(function(event){return event.metaType===0x58;});

  assert.equal(events.endTick,2*3840+3*3360);
  assert.equal(midi.trackEndTick,17760);
  assert.deepEqual(signatures.map(function(event){return [event.tick,Array.from(event.data)];}),[
    [0,[4,2,24,8]],
    [7680,[7,3,24,8]]
  ]);
  assert.equal(markers[1].tick,7680);
  assert.equal(second.endTick,3*3360,"section-only export starts at its own meter and length");
  assert.deepEqual(Array.from(secondSignature.data),[7,3,24,8]);
  assert.equal(secondMidi.trackEndTick,10080);
});

test("guide MIDI follow and answer modes use the selected track's note timing", function () {
  const section={id:"guide",type:"Verse",bars:2,energy:54,fill:false};
  const guideMidi={tracks:[{
    index:1,name:"Guitar",noteCount:2,endTick:1920,
    notes:[{tick:0,duration:480,pitch:60,velocity:120,channel:0},{tick:960,duration:480,pitch:64,velocity:118,channel:0}]
  }]};
  const base=Object.assign({},projectFixture(),{guideMidi:guideMidi,guideTrack:1,guideStrength:100,sections:[section]});
  const follow=core.buildEvents(Object.assign({},base,{guideMode:"follow"}));
  const answer=core.buildEvents(Object.assign({},base,{guideMode:"answer"}));
  const independent=core.buildEvents(Object.assign({},base,{guideMode:"off"}));
  const guideHits=function(events,kind){return events.filter(function(event){return event.type==="on"&&event.kind===kind;}).map(function(event){return [event.tick,event.note];});};

  assert.deepEqual(guideHits(follow,"guide-follow"),[[0,36],[960,36]]);
  assert.deepEqual(guideHits(answer,"guide-answer"),[[240,38],[1200,38]]);
  assert.equal(guideHits(independent,"guide-follow").length,0);
  assert.equal(guideHits(independent,"guide-answer").length,0);
});

test("guide MIDI parser reads format-1 tracks, metadata, running status, and PPQ scaling", function () {
  const vlq=function(value){
    const bytes=[value&0x7f];
    while((value>>=7)){bytes.unshift((value&0x7f)|0x80);}
    return bytes;
  };
  const u32=function(value){return [(value>>>24)&255,(value>>>16)&255,(value>>>8)&255,value&255];};
  const chunk=function(tag,data){return Array.from(Buffer.from(tag,"ascii")).concat(u32(data.length),data);};
  const meta=function(delta,type,data){return vlq(delta).concat([0xff,type],vlq(data.length),data);};
  const track0=[];
  track0.push(...meta(0,0x51,[7,0xa1,0x20]));
  track0.push(...meta(0,0x58,[7,3,24,8]));
  track0.push(...meta(0,0x06,Array.from(Buffer.from("Verse","utf8"))));
  track0.push(...meta(3360,0x06,Array.from(Buffer.from("Chorus","utf8"))));
  track0.push(...meta(0,0x2f,[]));
  const track1=[];
  track1.push(...meta(0,0x03,Array.from(Buffer.from("Guitar","utf8"))));
  track1.push(...vlq(0),0x90,60,100);
  track1.push(...vlq(480),64,90); // Running status repeats note-on on channel 1.
  track1.push(...vlq(480),60,0); // Velocity zero closes the first note.
  track1.push(...vlq(0),64,0);
  track1.push(...meta(480,0x2f,[]));
  const bytes=new Uint8Array([0x4d,0x54,0x68,0x64,0,0,0,6,0,1,0,2,1,0xe0]
    .concat(chunk("MTrk",track0),chunk("MTrk",track1)));
  const parsed=core.parseMidiFile(bytes);

  assert.equal(parsed.format,1);
  assert.equal(parsed.sourcePpq,480);
  assert.equal(parsed.endTick,6720);
  assert.deepEqual(parsed.tempos,[{tick:0,bpm:120}]);
  assert.deepEqual(parsed.meters,[{tick:0,numerator:7,denominator:8}]);
  assert.deepEqual(parsed.markers,[{tick:0,text:"Verse"},{tick:6720,text:"Chorus"}]);
  assert.equal(parsed.tracks[0].name,"Track 1");
  assert.equal(parsed.tracks[1].name,"Guitar");
  assert.deepEqual(parsed.tracks[1].notes,[
    {tick:0,duration:1920,pitch:60,velocity:100,channel:0},
    {tick:960,duration:960,pitch:64,velocity:90,channel:0}
  ]);
});

test("phrase edits store per-bar velocity, suppress motif hits, and reach MIDI export", function () {
  const section={id:"edited-phrase",type:"Verse",bars:8,energy:65,fill:false,steps:{
    "0:36:0":118,
    "0:36:12":38,
    "1:36:0":0,
    "2:36:12":118
  }};
  const project=Object.assign({},projectFixture(),{sections:[section]});
  const events=core.buildEvents(project);
  const midi=parseMidi(core.encodeMidi(events,project.tempo));
  const onAt=function(tick,note){return events.find(function(event){return event.type==="on"&&event.tick===tick&&event.sourceNote===note;});};
  const midiOnAt=function(tick,note){return midi.events.find(function(event){return event.type==="on"&&event.tick===tick&&event.note===note;});};

  assert.equal(onAt(0,36).velocity,118,"custom accent velocity updates an existing generated kick");
  assert.equal(onAt(720,36).velocity,38,"an added ghost kick keeps its low velocity");
  assert.equal(onAt(8400,36).velocity,118,"the same step can have a different velocity in another bar");
  assert.equal(onAt(3840,36),undefined,"a bar-specific removal suppresses the echoed motif hit");
  assert.equal(midiOnAt(720,36).velocity,38,"the exported MIDI retains the manually authored velocity");
});

test("phrase preview exports the selected four bars with their exact song groove", function () {
  const section={id:"preview-phrase",type:"Verse",bars:8,energy:71,fill:false,steps:{"4:36:12":42,"6:38:20":116}};
  const project=Object.assign({},projectFixture(),{sections:[section]});
  const full=core.buildEvents(project).filter(function(event){return event.type==="on"&&event.tick>=4*3840&&event.tick<8*3840;})
    .map(function(event){return [event.tick-4*3840,event.sourceNote,event.velocity];}).sort(function(a,b){return a[0]-b[0]||a[1]-b[1]||a[2]-b[2];});
  const preview=core.buildPhraseEvents(project,section,4,4);
  const previewHits=preview.filter(function(event){return event.type==="on";})
    .map(function(event){return [event.tick,event.sourceNote,event.velocity];}).sort(function(a,b){return a[0]-b[0]||a[1]-b[1]||a[2]-b[2];});

  assert.equal(preview.endTick,4*3840);
  assert.deepEqual(previewHits,full,"phrase preview uses the same generation and edits as the full song");
  assert.equal(previewHits.find(function(hit){return hit[0]===720&&hit[1]===36;})[2],42);

  const oddSection={id:"odd-preview",type:"Verse",bars:4,energy:64,fill:false,meter:{numerator:7,denominator:8,grouping:[2,2,3]}};
  const oddPreview=core.buildPhraseEvents(Object.assign({},projectFixture(),{sections:[oddSection]}),oddSection,0,4);
  assert.equal(oddPreview.endTick,4*3360,"phrase preview duration follows the selected section's meter");
  assert.equal(oddPreview.meter.key,"7/8");
});

test("64th-note manual hits land between the generated 16th-note positions", function () {
  const section={id:"fine-grid",type:"Verse",bars:1,energy:55,fill:false,steps:{
    "0:36:1":38,
    "0:36:2":88,
    "0:36:3":118
  }};
  const events=core.buildEvents(Object.assign({},projectFixture(),{sections:[section]}));
  const manual=events.filter(function(event){return event.type==="on"&&event.kind==="manual"&&event.sourceNote===36;})
    .map(function(event){return [event.tick,event.velocity];}).sort(function(a,b){return a[0]-b[0];});

  assert.deepEqual(manual,[[60,38],[120,88],[180,118]]);
  assert.ok(events.some(function(event){return event.type==="off"&&event.tick===105;}),"64th-note drum hits use a short 45-tick MIDI note length");
  assert.equal(core.getMeter("4/4").stepsPerBar64,64);
  assert.equal(core.getMeter("7/8").stepsPerBar64,56);
});

test("progressive-rock phrases use varied 16th hats, snare ghosts, and occasional 32nd-note flourishes", function () {
  const project=Object.assign({},projectFixture(),{genre:"progressive-rock",drummer:"loose",humanize:0,seed:4063});
  const section={id:"prog-subdivisions",type:"Verse",bars:8,energy:84,fill:false};
  const phrase=core.generatePhrase(section,project,0,0,{});
  const all=phrase.flat();
  const hats16=all.filter(function(event){return event.kind==="hat"&&Number.isInteger(event.step)&&event.step%2===1;});
  const hats32=all.filter(function(event){return event.kind==="hat-32nd";});
  const snareGhosts=all.filter(function(event){return event.kind==="ghost";});
  const snares32=all.filter(function(event){return event.kind==="snare-32nd";});

  assert.ok(hats16.length>12,"driving progressive phrases include offbeat 16th-note hats");
  assert.ok(hats32.length>0&&hats32.every(function(event){return event.step%1===.5;}),"hat bursts fall on 32nd-note positions");
  assert.ok(snareGhosts.length>4,"snare ghost notes vary through the phrase");
  assert.ok(snares32.length>0&&snares32.every(function(event){return event.step%1===.5;}),"snare flams add 32nd-note grace hits");
  assert.ok(new Set(hats32.map(function(event){return event.step;})).size>1,"32nd-note hat placements change across bars");
  const exported=core.buildEvents(Object.assign({},project,{sections:[section]}));
  assert.ok(exported.some(function(event){return event.type==="on"&&(event.kind==="hat-32nd"||event.kind==="snare-32nd")&&event.tick%240===120;}),"32nd-note ornaments export between 16th-note ticks");
});

test("legacy one-bar manual steps still repeat after upgrading to phrase edits", function () {
  const section={id:"legacy-steps",type:"Verse",bars:2,energy:50,fill:false,steps:{"36:3":true}};
  const events=core.buildEvents(Object.assign({},projectFixture(),{sections:[section]}));
  const manualHits=events.filter(function(event){return event.type==="on"&&event.kind==="manual"&&event.sourceNote===36;}).map(function(event){return event.tick;});

  assert.deepEqual(manualHits,[720,4560]);
});

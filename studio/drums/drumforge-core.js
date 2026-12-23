(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.DrumforgeCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const TICKS_PER_QUARTER = 960;
  const TICKS_PER_BAR = TICKS_PER_QUARTER * 4;
  const TICKS_PER_STEP = TICKS_PER_QUARTER / 4;
  const TICKS_PER_64TH = TICKS_PER_QUARTER / 16;
  const meterPresets = [
    {key:"4/4",numerator:4,denominator:4,groupings:[[4],[2,2]]},
    {key:"3/4",numerator:3,denominator:4,groupings:[[3]]},
    {key:"5/4",numerator:5,denominator:4,groupings:[[3,2],[2,3]]},
    {key:"6/8",numerator:6,denominator:8,groupings:[[3,3],[2,2,2]]},
    {key:"7/8",numerator:7,denominator:8,groupings:[[2,2,3],[3,2,2],[2,3,2]]},
    {key:"9/8",numerator:9,denominator:8,groupings:[[3,3,3],[2,2,2,3]]},
    {key:"11/8",numerator:11,denominator:8,groupings:[[3,3,3,2],[2,3,3,3]]},
    {key:"12/8",numerator:12,denominator:8,groupings:[[3,3,3,3],[2,2,2,2,2,2]]}
  ];
  const styles = [
    {name:"Grunge", key:"grunge", kick:[0,8], snare:[4,12], hat:2, open:14, swing:0, extra:[10]},
    {name:"Alternative rock", key:"alternative-rock", kick:[0,6,8], snare:[4,12], hat:2, open:14, swing:0, extra:[14]},
    {name:"Classic rock", key:"classic-rock", kick:[0,8], snare:[4,12], hat:2, open:14, swing:2, extra:[6]},
    {name:"Progressive rock", key:"progressive-rock", kick:[0,7,10], snare:[4,12], hat:2, open:14, swing:0, extra:[15]},
    {name:"Psychedelic rock", key:"psychedelic-rock", kick:[0,8], snare:[4,12], hat:4, open:14, swing:4, extra:[11]},
    {name:"Post-punk", key:"post-punk", kick:[0,8], snare:[4,12], hat:2, open:14, swing:0, extra:[10]},
    {name:"Punk rock", key:"punk-rock", kick:[0,4,8,12], snare:[4,12], hat:2, open:14, swing:0, extra:[6,14]},
    {name:"Heavy rock / metal", key:"metal", kick:[0,6,8,14], snare:[4,12], hat:2, open:14, swing:0, extra:[2,10]},
    {name:"Funk rock", key:"funk-rock", kick:[0,7,10], snare:[4,12], hat:2, open:14, swing:3, extra:[15]},
    {name:"Reggae / dub", key:"reggae-dub", kick:[0,8], snare:[4,12], hat:4, open:14, swing:7, extra:[10], percussionSteps:[12], percussionNote:37, percussionChance:.7, percussionMaxDensity:.6},
    {name:"Indie rock", key:"indie-rock", kick:[0,8], snare:[4,12], hat:2, open:14, swing:2, extra:[6]},
    {name:"Blues rock", key:"blues-rock", kick:[0,8], snare:[4,12], hat:2, open:14, swing:10, extra:[10]},
    {name:"Rock ballad", key:"rock-ballad", kick:[0,8], snare:[4,12], hat:4, open:14, swing:5, extra:[10]},
    {name:"Hip-hop / boom bap", key:"hip-hop", kick:[0,6,10], snare:[4,12], hat:4, open:14, swing:9, extra:[14]},
    {name:"Pop rock", key:"pop-rock", kick:[0,8], snare:[4,12], hat:2, open:14, swing:0, extra:[6,14]},
    {name:"Disco / dance rock", key:"disco", kick:[0,4,8,12], snare:[4,12], hat:2, open:6, swing:0, extra:[10], extraOpen:[6,14]},
    {name:"Soul / funk", key:"soul-funk", kick:[0,6,10,14], snare:[4,12], hat:1, open:14, swing:4, extra:[3,10,15], ghostMultiplier:1.35},
    {name:"Neo-soul / R&B", key:"neo-soul", kick:[0,7,10], snare:[4,12], hat:2, open:14, swing:8, extra:[6,11,15], ghostMultiplier:1.5},
    {name:"Jazz swing", key:"jazz-swing", kick:[0,8], snare:[4,12], hat:4, open:14, swing:16, extra:[10], rideSteps:[0,2,4,6,8,10,12,14], rideChance:.95, ghostMultiplier:.65},
    {name:"Shuffle blues", key:"shuffle-blues", kick:[0,8], snare:[4,12], hat:2, open:14, swing:15, extra:[6,10,14], rideSteps:[0,4,8,12], rideChance:.55, ghostMultiplier:1.15},
    {name:"Country / Americana", key:"country", kick:[0,8], snare:[4,12], hat:2, open:14, swing:3, extra:[6,14], rideSteps:[0,4,8,12], rideChance:.28},
    {name:"Bossa nova", key:"bossa-nova", kick:[0,6,8,14], snare:[4,12], snareNote:37, hat:2, open:14, swing:2, extra:[10], ghostMultiplier:.7},
    {name:"Reggaeton", key:"reggaeton", kick:[0,6,10,14], snare:[4,12], snareNote:37, hat:2, open:14, swing:0, extra:[3,11], ghostMultiplier:.8},
    {name:"House", key:"house", kick:[0,4,8,12], snare:[4,12], hat:2, open:6, swing:0, extra:[10], extraOpen:[2,6,10,14]},
    {name:"Drum & bass", key:"drum-and-bass", kick:[0,6,10], snare:[4,12], hat:1, open:14, swing:1, extra:[3,7,14], ghostMultiplier:.8},
    {name:"Trap", key:"trap", kick:[0,6,10,14], snare:[8], hat:1, open:14, swing:2, extra:[3,7,11,15], ghostMultiplier:.45},
    {name:"Thrash metal", key:"thrash-metal", kick:[0,4,8,12], snare:[4,12], hat:1, open:14, swing:0, extra:[2,6,10,14], ghostMultiplier:.65},
    {name:"Doom metal", key:"doom-metal", kick:[0,8], snare:[4,12], hat:4, open:14, swing:0, extra:[10], rideSteps:[0,4,8,12], rideChance:.45, ghostMultiplier:.55}
  ];
  const styleDetails = {
    "grunge": ["Rock", "Heavy backbeats with a broad dynamic range.", ["rock","90s","guitar"]],
    "alternative-rock": ["Rock", "Syncopated rock pulse with a direct backbeat.", ["rock","alternative","guitar"]],
    "classic-rock": ["Rock", "Steady kick and snare with a roomy, swinging edge.", ["rock","classic","guitar"]],
    "progressive-rock": ["Rock", "Changing accents, extended phrases, and busy cymbal work.", ["rock","progressive","odd meter"]],
    "psychedelic-rock": ["Rock", "Spacious patterns with a relaxed, drifting pulse.", ["rock","psychedelic","spacious"]],
    "post-punk": ["Rock", "Straight, economical patterns with a firm pulse.", ["rock","post-punk","straight"]],
    "punk-rock": ["Rock", "Fast, driving kick patterns and emphatic backbeats.", ["rock","punk","driving"]],
    "metal": ["Metal", "Heavy syncopation and forceful kick accents.", ["metal","heavy","driving"]],
    "funk-rock": ["Funk", "Syncopated kick with a touch-sensitive backbeat.", ["funk","rock","syncopated"]],
    "reggae-dub": ["Reggae", "Relaxed offbeat feel with room around the groove.", ["reggae","dub","spacious"]],
    "indie-rock": ["Rock", "Open, steady patterns with moderate dynamics.", ["rock","indie","open"]],
    "blues-rock": ["Blues", "A swung rock pulse with a strong backbeat.", ["blues","rock","shuffle"]],
    "rock-ballad": ["Rock", "Spacious patterns shaped for gradual builds.", ["rock","ballad","spacious"]],
    "hip-hop": ["Hip-hop", "Laid-back kick and snare with a swung subdivision.", ["hip-hop","boom bap","laid back"]],
    "pop-rock": ["Pop", "Straight eighth-note drive with a clear chorus lift.", ["pop","rock","anthem"]],
    "disco": ["Dance", "Four-on-the-floor kick with bright open-hat accents.", ["dance","disco","four on the floor"]],
    "soul-funk": ["Funk / Soul", "Busy hats, syncopated kick, and lively snare detail.", ["funk","soul","syncopated"]],
    "neo-soul": ["R&B", "Relaxed, syncopated pulse with expressive ghost notes.", ["r&b","neo-soul","laid back"]],
    "jazz-swing": ["Jazz", "Swinging ride pattern with a light kick and brush-like snare detail.", ["jazz","swing","ride"]],
    "shuffle-blues": ["Blues", "Shuffling subdivision with blues-oriented fills.", ["blues","shuffle","swing"]],
    "country": ["Country", "Steady two-and-four backbeat with restrained cymbal color.", ["country","americana","straight"]],
    "bossa-nova": ["Latin", "Light cross-stick pulse with a gently syncopated kick.", ["latin","bossa nova","cross-stick"]],
    "reggaeton": ["Latin", "A syncopated, dance-oriented kick and rim pattern.", ["latin","reggaeton","dance"]],
    "house": ["Electronic", "Four-on-the-floor pulse with consistent hat motion.", ["electronic","house","four on the floor"]],
    "drum-and-bass": ["Electronic", "Fast subdivision with a broken, syncopated kick.", ["electronic","breakbeat","fast"]],
    "trap": ["Hip-hop", "Sparse backbeat with quick hat subdivisions and syncopated kick.", ["hip-hop","trap","hat rolls"]],
    "thrash-metal": ["Metal", "Fast kick drive and sharp cymbal subdivisions.", ["metal","thrash","fast"]],
    "doom-metal": ["Metal", "Slow, spacious weight with deliberate cymbal accents.", ["metal","doom","slow"]]
  };
  styles.forEach(function (style) {
    const detail = styleDetails[style.key] || ["Other", style.name + " groove profile.", [style.name.toLowerCase()]];
    style.category = detail[0];
    style.description = detail[1];
    style.tags = detail[2].slice();
    style.ghostMultiplier = style.ghostMultiplier == null ? 1 : style.ghostMultiplier;
  });
  const fillPresets = [
    {key:"auto",name:"Auto cycle",description:"Rotate among the arranger's built-in tom and snare fills.",notes:null,tags:["automatic","varied"]},
    {key:"toms-to-snare",name:"Toms into snare",description:"A rising low-to-high tom run that lands on snare.",notes:[45,47,50,38],tags:["toms","rising","rock"]},
    {key:"snare-to-toms",name:"Snare into toms",description:"Start with snare, then climb through the toms.",notes:[38,45,47,50],tags:["snare","toms","climbing"]},
    {key:"snare-accent",name:"Snare accents",description:"Alternate tom notes with a strong snare landing.",notes:[45,38,47,38],tags:["snare","accent","compact"]},
    {key:"low-tom-drive",name:"Low-tom drive",description:"A low, weighty run with a clear snare arrival.",notes:[45,45,47,38],tags:["low tom","heavy","grounded"]},
    {key:"snare-roll",name:"Snare roll",description:"Four even snare hits for a direct, punchy turnaround.",notes:[38,38,38,38],tags:["snare","roll","direct"]}
  ];
  const drummers = [
    {key:"studio", name:"Studio", description:"Balanced and controlled", kick:1, ghost:1, velocity:0, looseness:1, hats:1, fills:1, swing:0},
    {key:"pocket", name:"Pocket", description:"Relaxed, steady backbeat", kick:.75, ghost:.65, velocity:-5, looseness:.55, hats:.9, fills:.7, swing:5},
    {key:"powerhouse", name:"Powerhouse", description:"Harder accents and bigger fills", kick:1.5, ghost:.75, velocity:12, looseness:.8, hats:1, fills:1.35, swing:0},
    {key:"loose", name:"Loose session", description:"More ghost notes and human feel", kick:1.15, ghost:1.45, velocity:0, looseness:1.65, hats:1.1, fills:1.15, swing:4}
  ];
  const GM_NOTES = {
    kick:36,
    crossStick:37,
    snare:38,
    lowTom:45,
    closedHat:42,
    openHat:46,
    midTom:47,
    highTom:50,
    crash:49,
    ride:51
  };
  const drumMaps = [
    {key:"gm", name:"General MIDI", description:"GM pitches: kick 36, snare 38, closed hat 42, open hat 46.", notes:Object.assign({},GM_NOTES)},
    {key:"maschine", name:"Maschine · GM-compatible kit", description:"GM pitches for a Maschine Group loaded with a GM-compatible kit.", notes:Object.assign({},GM_NOTES)},
    {key:"abbey70", name:"Abbey Road 70s · GM preset", description:"Uses the Abbey Road library's General MIDI mapping preset.", notes:Object.assign({},GM_NOTES)}
  ];

  function getStyle(key) {
    return styles.find(function (style) { return style.key === key; }) || styles[0];
  }
  function getDrummer(key) {
    return drummers.find(function (drummer) { return drummer.key === key; }) || drummers[0];
  }
  function getPersona(project, section) {
    const personas=project&&Array.isArray(project.personas)?project.personas:[];
    const sectionPersona=section&&section.personaId?personas.find(function(persona){return persona.id===section.personaId;}):null;
    return sectionPersona||personas.find(function(persona){return persona.id===(project&&project.personaId);})||null;
  }
  function getDrumMap(key) {
    return drumMaps.find(function (map) { return map.key === key; }) || drumMaps[0];
  }
  function getMeterPreset(key) {
    return meterPresets.find(function (meter) { return meter.key === key; }) || meterPresets[0];
  }
  function getMeter(projectOrMeter) {
    let value = projectOrMeter && projectOrMeter.meter !== undefined ? projectOrMeter.meter : projectOrMeter;
    if (typeof value === "string") {
      const preset = getMeterPreset(value);
      value = {numerator:preset.numerator,denominator:preset.denominator};
    }
    value = value || {};
    const key = Number(value.numerator) + "/" + Number(value.denominator);
    const preset = getMeterPreset(key);
    const numerator = Number(value.numerator) === preset.numerator ? preset.numerator : 4;
    const denominator = Number(value.denominator) === preset.denominator ? preset.denominator : 4;
    const rawGrouping = Array.isArray(value.grouping) ? value.grouping.map(Number) : preset.groupings[0].slice();
    const validGrouping = rawGrouping.length > 0 && rawGrouping.length <= 8 && rawGrouping.every(function (n) { return Number.isInteger(n) && n > 0; }) && rawGrouping.reduce(function (sum,n) { return sum+n; },0) === numerator;
    const grouping = validGrouping ? rawGrouping : preset.groupings[0].slice();
    const stepsPerUnit = 16 / denominator;
    const groupStarts = [];
    let unitCursor = 0;
    grouping.forEach(function (size) { groupStarts.push(unitCursor * stepsPerUnit); unitCursor += size; });
    return {
      key:numerator+"/"+denominator,
      numerator:numerator,
      denominator:denominator,
      grouping:grouping,
      groupStarts:groupStarts,
      stepsPerUnit:stepsPerUnit,
      stepsPerBar:numerator * stepsPerUnit,
      stepsPerBar64:numerator * stepsPerUnit * 4,
      quarterNotes:numerator * 4 / denominator,
      ticksPerBar:TICKS_PER_QUARTER * numerator * 4 / denominator
    };
  }
  function getBarTicks(projectOrMeter) {
    return getMeter(projectOrMeter).ticksPerBar;
  }
  function getSectionMeter(project, section) {
    return getMeter(section && section.meter ? section.meter : project);
  }
  function roleForNote(note) {
    return Object.keys(GM_NOTES).find(function (role) { return GM_NOTES[role] === note; }) || null;
  }
  function makeRandom(seed) {
    let state = seed >>> 0;
    return function () {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }
  function generateBar(section, project, sectionIndex, barIndex, context) {
    const persona=getPersona(project,section);
    const style = getStyle(persona?persona.style:project.genre);
    const drummer = getDrummer(persona?persona.feel:project.drummer);
    const virtuoso=Boolean(persona);
    const meter = getSectionMeter(project,section);
    const stepsPerBar = meter.stepsPerBar;
    const patternStep = function (step) { return Math.max(0, Math.min(stepsPerBar - 1, Math.round(step * stepsPerBar / 16))); };
    const energy = Math.max(0, Math.min(100, Number(section.energy) || 0));
    const density = energy / 100;
    const fillIntensity = Math.max(0, Math.min(100, project.fillIntensity == null ? 55 : Number(project.fillIntensity) || 0)) / 100;
    const random = makeRandom((section.seed || project.seed + sectionIndex * 991) + barIndex * 17);
    const phraseRole = context && context.phraseRole || "statement";
    const events = [];
    const add = function (step, note, velocity, kind) {
      if (step < 0 || step >= stepsPerBar) return;
      const humanize = Math.max(0, Math.min(100, Number(project.humanize) || 0));
      const velocityJitter = (random() - .5) * humanize * .35 * drummer.looseness;
      const timingScale = step === 0 ? .25 : 1;
      const timingJitter = (random() - .5) * humanize * .12 * drummer.looseness * timingScale;
      events.push({
        step:step,
        note:note,
        instrument:roleForNote(note),
        velocity:Math.max(28, Math.min(127, Math.round(velocity + drummer.velocity + velocityJitter))),
        kind:kind || "",
        timing:timingJitter,
        duration:Number.isInteger(step)?150:(Number.isInteger(step*2)?90:45)
      });
    };
    const chorus = /chorus/i.test(section.type);
    const bridge = /bridge|breakdown/i.test(section.type);
    const fillSection = /fill/i.test(section.type);
    const next = context && context.nextSection;
    const previous = context && context.previousSection;
    const nextEnergy = next ? Math.max(0, Math.min(100, Number(next.energy) || 0)) / 100 : density;
    const nextChorus = next && /chorus/i.test(next.type);
    const energyRise = Math.max(0, nextEnergy - density);

    const guideMode = project.guideMode || "off";
    const guideStrength = Math.max(0,Math.min(100,Number(project.guideStrength == null ? 65 : project.guideStrength)||0))/100;
    const guideNotes = context && Array.isArray(context.guideNotes) ? context.guideNotes : [];
    if (guideMode !== "off" && guideStrength > 0) guideNotes.forEach(function (guide) {
      const step = Math.max(0,Math.min(stepsPerBar-1,Number(guide.step)||0));
      const accented = Number(guide.velocity) >= 88 || meter.groupStarts.indexOf(step) >= 0;
      const salience = accented ? 1 : .58;
      if (random() > guideStrength * salience) return;
      const answerStep = guideMode === "answer" ? step + 1 : step;
      if (answerStep >= stepsPerBar) return;
      const note = guideMode === "answer" ? 38 : 36;
      const alreadyThere = events.some(function (event) { return event.note === note && event.step === answerStep; });
      if (!alreadyThere) add(answerStep,note,Math.min(112,58 + Number(guide.velocity||72)*.32 + guideStrength*16),guideMode === "answer" ? "guide-answer" : "guide-follow");
    });

    style.kick.forEach(function (sourceStep, index) {
      const step = patternStep(sourceStep);
      const roleLift = phraseRole === "peak" ? 1.12 : (phraseRole === "develop" ? 1.06 : 1);
      if (index === 0 || random() < Math.min(.95, (.28 + density * .45) * drummer.kick * roleLift)) {
        add(step, 36, 72 + density * 48 + (index === 0 ? 8 : 0), "kick");
      }
    });
    if (density > .56 || style.key === "funk-rock" || style.key === "metal") {
      style.extra.forEach(function (sourceStep) {
        const step = patternStep(sourceStep);
        const roleLift = phraseRole === "peak" ? 1.18 : (phraseRole === "develop" ? 1.12 : 1);
        if (random() < Math.min(.95, (.12 + density * .55) * drummer.kick * roleLift)) add(step, 36, 52 + density * 42, "kick");
      });
    }
    if (barIndex % 4 === 3 && density > .28 && style.extra.length && random() < (.25 + density * .45) * drummer.kick) {
      const variation = patternStep(style.extra[(Math.floor(barIndex / 4) + sectionIndex) % style.extra.length]);
      if (!events.some(function (event) { return event.note === 36 && event.step === variation; })) {
        add(variation, 36, 58 + density * 43, "kick-variation");
      }
    }
    let snareSteps = style.snare.map(patternStep);
    if (meter.key !== "4/4") {
      const groupedBackbeats = meter.groupStarts.filter(function (step, groupIndex) { return groupIndex > 0 && groupIndex % 2 === 1; });
      if (groupedBackbeats.length) snareSteps = groupedBackbeats;
      else if (meter.numerator >= 3) snareSteps = [meter.stepsPerUnit * Math.floor(meter.numerator / 2)];
    }
    snareSteps.forEach(function (step, index) {
      add(step, style.snareNote || 38, 75 + density * 43 + (index === 1 ? 4 : 0) + (chorus ? 4 : 0) + (phraseRole === "peak" ? 7 : 0) + (barIndex % 4 === 3 && index === 1 ? 4 : 0), "snare");
    });
    const ghostLift = phraseRole === "develop" || phraseRole === "peak" ? 1.2 : 1;
    const ghostChance = Math.min(.9, density * .38 * drummer.ghost * ghostLift * style.ghostMultiplier);
    const progressiveRock = style.key === "progressive-rock";
    const ghostSourceSteps = progressiveRock||virtuoso
      ? (barIndex % 4 === 1 ? [2,3,6,7,10,11,14,15] : (barIndex % 4 === 3 ? [3,6,7,11,14,15] : [2,3,10,11]))
      : (barIndex % 4 === 1 ? [3,7,11] : (barIndex % 4 === 3 ? [3,11,15] : [3,11]));
    const ghostSteps = ghostSourceSteps.map(patternStep);
    if (density > .22 && style.key !== "reggae-dub") ghostSteps.forEach(function (step) {
      const stepChance = (step === 3 || step === 11 ? ghostChance : ghostChance * .62) * (progressiveRock ? .72 : 1);
      if (random() < stepChance) add(step, 38, 29 + density * 28 + (barIndex % 4 === 3 ? 4 : 0), "ghost");
    });
    const phraseHatLift = phraseRole === "develop" || phraseRole === "turnaround" || phraseRole === "peak";
    const sixteenHatDrive = density * drummer.hats > .70 || (virtuoso && density > .38) || (progressiveRock && (density > .36 || phraseHatLift)) || (phraseHatLift && density > .5) || (chorus && density > .64);
    const hatStride = sixteenHatDrive ? 1 : style.hat;
    const variedHatStride = barIndex % 4 === 2 && density > .45 && hatStride > 1 ? Math.max(1, Math.floor(hatStride / 2)) : hatStride;
    for (let step = 0; step < stepsPerBar; step += variedHatStride) {
      if (variedHatStride === 1 && step % 4 === 2 && barIndex % 4 !== 3 && random() < .18) continue;
      const onBeat = step % meter.stepsPerUnit === 0;
      const groupStart = meter.groupStarts.indexOf(step) >= 0;
      const everyFourthBarAccent = barIndex % 4 === 3 && step === stepsPerBar - 2;
      const subdivisionAccent = step % 4 === 0 ? 11 : (step % 2 === 0 ? 4 : 0);
      add(step, 42, 34 + density * 38 + (onBeat ? 10 : 0) + (groupStart ? 8 : 0) + subdivisionAccent + (everyFourthBarAccent ? 10 : 0) + (phraseRole === "peak" && groupStart ? 7 : 0), "hat");
    }
    const hat32Chance=virtuoso
      ? (density>.32 ? .05+density*.24 : 0)
      : (progressiveRock
      ? (density>.32 ? .05+density*.24 : 0)
      : (density>.62 ? .035+density*.12 : 0));
    const hat32Lift=phraseRole==="cadence"||phraseRole==="turnaround"||phraseRole==="peak"?1.45:1;
    if(hat32Chance>0)for(let step=1;step<stepsPerBar;step+=2){
      if(random()<Math.min(.75,hat32Chance*hat32Lift))add(step+.5,42,31+density*31+(phraseRole==="peak"?5:0),"hat-32nd");
    }
    const snare32Chance=virtuoso
      ? (density>.35 ? .04+density*.23 : 0)
      : (progressiveRock
      ? (density>.35 ? .04+density*.23 : 0)
      : (density>.58 ? .02+density*.08 : 0));
    const snare32Lift=phraseRole==="develop"||phraseRole==="turnaround"||phraseRole==="cadence"?1.3:1;
    if(snare32Chance>0)snareSteps.forEach(function(step){
      if(step>=.5&&random()<Math.min(.7,snare32Chance*snare32Lift*drummer.ghost))add(step-.5,38,28+density*25,"snare-32nd");
    });
    if (density > .32 && (barIndex % 2 === 1 || chorus)) {
      const openStep = patternStep(barIndex % 4 === 1 ? style.open : (barIndex % 4 === 3 ? 6 : style.open));
      if (random() < Math.min(.95, .3 + density * .55 * drummer.hats)) add(openStep, 46, 46 + density * 41 + (chorus ? 6 : 0), "open");
    }
    if (Array.isArray(style.percussionSteps) && (style.percussionMaxDensity == null || density < style.percussionMaxDensity)) style.percussionSteps.forEach(function (sourceStep) {
      const chance = style.percussionChance == null ? .65 : style.percussionChance;
      if (random() < chance) add(patternStep(sourceStep), style.percussionNote || 37, 44 + density * 24, "percussion");
    });
    if (Array.isArray(style.extraOpen) && density > .4) style.extraOpen.forEach(function (sourceStep) {
      if (random() < .4 && !events.some(function(event){return event.note===46&&event.step===patternStep(sourceStep);})) add(patternStep(sourceStep), 46, 47 + density * 28, "open");
    });
    if (Array.isArray(style.rideSteps)) style.rideSteps.forEach(function (sourceStep) {
      const chance = style.rideChance == null ? .7 : style.rideChance;
      if (random() < chance) add(patternStep(sourceStep), 51, 42 + density * 36 + (sourceStep % 4 === 0 ? 9 : 0), "ride");
    });
    if (barIndex === 0 && (chorus || (previous && section.energy - previous.energy >= 20))) add(0, 49, 82 + density * 38, "crash");
    if (style.key === "progressive-rock" && barIndex % 2 === 1 && density > .5) add(patternStep(14), 51, 50 + density * 30, "ride");
    if (phraseRole === "turnaround" && density > .32 && random() < .72) add(stepsPerBar - 2, 36, 58 + density * 34, "phrase-pickup");
    if (phraseRole === "peak" && density > .48 && style.key === "progressive-rock") {
      meter.groupStarts.forEach(function (step, groupIndex) {
        if (groupIndex > 0) add(step, 51, 58 + density * 35 + (groupIndex % 2 ? 5 : 0), "phrase-ride");
      });
    }
    if (bridge && barIndex % 2 === 0 && density < .7) {
      for (let i = events.length - 1; i >= 0; i--) if (events[i].note === 42) events.splice(i, 1);
    }

    const lastBar = barIndex === section.bars - 1;
    const requestedFill = Boolean(section.fill) || fillSection;
    const transitionFill = Boolean(next) && (nextChorus || energyRise >= .22);
    const phraseCadence = phraseRole === "cadence" && context && context.phraseLength >= 8 && !lastBar && fillIntensity > 0;
    if ((lastBar && (requestedFill || transitionFill)) || phraseCadence) {
      const fillEnergy = Math.max(density, nextEnergy, energyRise);
      const fillResponse = .3 + fillEnergy * .7;
      const hitCount = Math.max(1, Math.min(4, Math.round((1 + fillResponse * fillIntensity * 3) * drummer.fills * (virtuoso?1.12:1))));
      const fillSteps = [stepsPerBar-4,stepsPerBar-3,stepsPerBar-2,stepsPerBar-1];
      const autoPatterns = [[45,47,50,38],[38,45,47,50],[45,38,47,38]];
      const patternIndex = (barIndex + sectionIndex + Math.floor(fillIntensity * 3)) % autoPatterns.length;
      const selectedFill=fillPresets.find(function(preset){return preset.key===project.fillPattern;});
      const fillNotes = selectedFill&&selectedFill.notes?selectedFill.notes:autoPatterns[patternIndex];
      for (let i = 4 - hitCount; i < 4; i++) {
        add(fillSteps[i], fillNotes[i], 48 + fillEnergy * 38 + fillIntensity * 24 + i * 4, "fill");
      }
      if (nextChorus || energyRise >= .22) add(0, 49, 88 + nextEnergy * 35, "transition-crash");
    }

    if (section.steps) {
      Object.keys(section.steps).forEach(function (key) {
        const parts = key.split(":"), note = Number(parts[0]), step = Number(parts[1]);
        if (parts.length === 2) {
          const matching = events.some(function (event) { return event.note === note && event.step === step; });
          if (section.steps[key] === false) {
            for (let i = events.length - 1; i >= 0; i--) if (events[i].note === note && events[i].step === step) events.splice(i, 1);
          } else if (section.steps[key] === true && !matching) {
            add(step, note, note === 36 ? 78 : (note === 38 ? 84 : 58), "manual");
          }
          return;
        }
        const editBar = Number(parts[0]), editNote = Number(parts[1]), editStep64 = Number(parts[2]);
        if (parts.length !== 3 || editBar !== barIndex || !Number.isInteger(editStep64)) return;
        const editStep=editStep64/4;
        const velocity = Number(section.steps[key]);
        const matchingEvents = events.filter(function (event) { return event.note === editNote && Math.round(event.step*4) === editStep64; });
        if (section.steps[key] === false || velocity === 0) {
          for (let i = events.length - 1; i >= 0; i--) if (events[i].note === editNote && Math.round(events[i].step*4) === editStep64) events.splice(i, 1);
        } else if (Number.isFinite(velocity) && velocity >= 1 && velocity <= 127) {
          if (matchingEvents.length) {
            const chosen=matchingEvents.reduce(function(best,event){return event.velocity>best.velocity?event:best;},matchingEvents[0]);
            chosen.velocity=velocity;chosen.sourceKind=chosen.sourceKind||chosen.kind;chosen.kind="manual-edit";
            for(let i=events.length-1;i>=0;i--)if(events[i]!==chosen&&events[i].note===editNote&&Math.round(events[i].step*4)===editStep64)events.splice(i,1);
          }
          else add(editStep, editNote, velocity, "manual");
        }
      });
    }

    const swing = Math.max(Number(project.swing) || 0, style.swing) + drummer.swing;
    return events.map(function (event) {
      const sixteenth = event.step % 4;
      const swingOffset = sixteenth === 2 ? Math.round(swing * 2.4) : (sixteenth === 1 ? Math.round(swing * .6) : 0);
      return Object.assign({}, event, {offset: swingOffset + event.timing});
    });
  }
  const phraseRoles = ["statement","echo","develop","turnaround","restatement","develop","peak","cadence"];
  function generatePhrase(section, project, sectionIndex, phraseIndex, context) {
    const phraseStart = phraseIndex * phraseRoles.length;
    const phraseLength = Math.max(0, Math.min(phraseRoles.length, section.bars - phraseStart));
    if (!phraseLength) return [];
    const roleForPosition = function (position) {
      if (phraseLength === 4) return [0,1,6,7][position];
      if (phraseLength === 1) return 0;
      return Math.round(position * (phraseRoles.length - 1) / (phraseLength - 1));
    };
    const contextForPosition = function (position,roleIndex) {
      const barContext=Object.assign({},context || {},{phrasePosition:roleIndex,phraseLength:phraseLength,phraseRole:phraseRoles[roleIndex]});
      if(context && context.guideTrack && Array.isArray(context.guideTrack.notes)){
        const start=context.guideStartTick+(phraseStart+position)*context.barTicks;
        const end=start+context.barTicks;
        barContext.guideNotes=context.guideTrack.notes.filter(function(note){return note.tick>=start&&note.tick<end;}).map(function(note){return {step:Math.round((note.tick-start)/TICKS_PER_STEP),velocity:note.velocity,pitch:note.pitch};});
      }
      return barContext;
    };
    const motifContext = contextForPosition(0,0);
    const motif = generateBar(section,project,sectionIndex,phraseStart,motifContext);
    const motifBackbone = motif.filter(function (event) { const role=event.sourceKind||event.kind;return role === "kick" || role === "kick-variation" || role === "snare"; });
    const bars = [motif];
    for (let position = 1; position < phraseLength; position++) {
      const roleIndex = roleForPosition(position);
      const role = phraseRoles[roleIndex];
      let events = generateBar(section,project,sectionIndex,phraseStart + position,contextForPosition(position,roleIndex));
      if ((role === "echo" || role === "restatement") && motifBackbone.length) {
        events = events.filter(function (event) { return event.kind !== "kick" && event.kind !== "kick-variation" && event.kind !== "snare"; });
        const velocityChange = role === "restatement" ? 3 : -2;
        motifBackbone.forEach(function (event) {
          const barIndex = phraseStart + position;
          const editKey = barIndex + ":" + event.note + ":" + Math.round(event.step*4);
          if (section.steps && Number(section.steps[editKey]) === 0) return;
          if (events.some(function (existing) { return existing.note === event.note && existing.step === event.step && (existing.kind === "manual" || existing.kind === "manual-edit"); })) return;
          events.push(Object.assign({},event,{
            kind:"phrase-motif",
            velocity:Math.max(28,Math.min(127,event.velocity + velocityChange))
          }));
        });
        events.sort(function (a,b) { return a.step - b.step; });
      }
      bars.push(events);
    }
    return bars;
  }
  function generateSectionBars(project, section, startBar, barCount) {
    const allSections=project.sections||[];
    const sectionIndex=Math.max(0,allSections.indexOf(section));
    const previousSection=allSections[sectionIndex-1]||null;
    const nextSection=allSections[sectionIndex+1]||null;
    const meter=getSectionMeter(project,section), barTicks=meter.ticksPerBar;
    const firstBar=Math.max(0,Math.floor(Number(startBar)||0));
    const endBar=Math.min(section.bars,firstBar+Math.max(0,Math.floor(Number(barCount)||0)));
    let guideStartTick=0;
    if(sectionIndex>0)allSections.slice(0,sectionIndex).forEach(function(previous){guideStartTick+=previous.bars*getSectionMeter(project,previous).ticksPerBar;});
    const guideTrack=project.guideMode!=="off"&&project.guideMidi&&Array.isArray(project.guideMidi.tracks)?project.guideMidi.tracks.find(function(track){return Number(track.index)===Number(project.guideTrack);})||null:null;
    const context={previousSection:previousSection,nextSection:nextSection,guideTrack:guideTrack,guideStartTick:guideStartTick,barTicks:barTicks};
    const result=[];
    let cachedPhraseIndex=-1,cachedPhrase=[];
    for(let bar=firstBar;bar<endBar;bar++){
      const phraseIndex=Math.floor(bar/phraseRoles.length);
      if(phraseIndex!==cachedPhraseIndex){cachedPhrase=generatePhrase(section,project,sectionIndex,phraseIndex,context);cachedPhraseIndex=phraseIndex;}
      result.push({bar:bar,events:cachedPhrase[bar%phraseRoles.length]||[]});
    }
    return result;
  }
  function buildEvents(project, onlySection) {
    const allSections = project.sections || [];
    const sections = onlySection ? [onlySection] : allSections;
    const map = getDrumMap(project.drumMap);
    const events = [];
    let outputTickCursor = 0, firstMeter = null, previousMeter = null;
    sections.forEach(function (section) {
      const meter = getSectionMeter(project,section), barTicks = meter.ticksPerBar;
      if (!firstMeter) { firstMeter=meter; events.meter=meter; }
      else if (previousMeter && (meter.numerator !== previousMeter.numerator || meter.denominator !== previousMeter.denominator)) {
        events.push({tick:outputTickCursor,type:"timeSignature",meter:meter});
      }
      events.push({tick:outputTickCursor, type:"marker", text:section.type});
      generateSectionBars(project,section,0,section.bars).forEach(function(barEntry){
        barEntry.events.forEach(function(event){
          const note=event.instrument&&Object.prototype.hasOwnProperty.call(map.notes,event.instrument)?map.notes[event.instrument]:event.note;
          const tick=Math.max(0,outputTickCursor+barEntry.bar*barTicks+Math.round(event.step*4)*TICKS_PER_64TH+event.offset);
          events.push({tick:tick,type:"on",note:note,sourceNote:event.note,velocity:event.velocity,kind:event.kind});
          events.push({tick:tick+(event.duration||150),type:"off",note:note,sourceNote:event.note,velocity:0,kind:event.kind});
        });
      });
      outputTickCursor += section.bars * barTicks;
      previousMeter=meter;
    });
    if (!events.meter) events.meter=getMeter(project);
    events.endTick = outputTickCursor;
    return events;
  }
  function buildPhraseEvents(project, section, startBar, barCount) {
    const meter=getSectionMeter(project,section), barTicks=meter.ticksPerBar, map=getDrumMap(project.drumMap);
    const bars=generateSectionBars(project,section,startBar,barCount), events=[];
    bars.forEach(function(barEntry,relativeBar){barEntry.events.forEach(function(event){
      const note=event.instrument&&Object.prototype.hasOwnProperty.call(map.notes,event.instrument)?map.notes[event.instrument]:event.note;
      const tick=Math.max(0,relativeBar*barTicks+Math.round(event.step*4)*TICKS_PER_64TH+event.offset);
      events.push({tick:tick,type:"on",note:note,sourceNote:event.note,velocity:event.velocity,kind:event.kind});
      events.push({tick:tick+(event.duration||150),type:"off",note:note,sourceNote:event.note,velocity:0,kind:event.kind});
    });});
    events.meter=meter;events.endTick=bars.length*barTicks;
    return events;
  }
  function variableLength(value) {
    let buffer = value & 0x7f;
    const bytes = [];
    while ((value >>= 7)) {
      buffer <<= 8;
      buffer |= (value & 0x7f) | 0x80;
    }
    while (true) {
      bytes.push(buffer & 0xff);
      if (buffer & 0x80) buffer >>= 8;
      else break;
    }
    return bytes;
  }
  function encodeMidi(events, tempo, meterSpec) {
    const bpm = Math.max(40, Math.min(240, Number(tempo) || 110));
    const meter = getMeter(meterSpec || events.meter);
    const denominatorPower = Math.round(Math.log(meter.denominator) / Math.log(2));
    const microseconds = Math.round(60000000 / bpm);
    const prefix = [0,0xff,0x51,3,(microseconds>>16)&255,(microseconds>>8)&255,microseconds&255,0,0xff,0x58,4,meter.numerator,denominatorPower,24,8];
    const sorted = events.slice().sort(function (a,b) {
      if (a.tick !== b.tick) return a.tick - b.tick;
      const rank = {timeSignature:0,marker:1,off:2,on:3};
      return rank[a.type] - rank[b.type];
    });
    let track = prefix, last = 0;
    sorted.forEach(function (event) {
      const tick = Math.max(last, Math.round(event.tick));
      track = track.concat(variableLength(tick - last));
      last = tick;
      if (event.type === "marker") {
        const data = Array.from(new TextEncoder().encode(event.text || ""));
        track.push(0xff,0x06);
        track = track.concat(variableLength(data.length), data);
      } else if (event.type === "timeSignature") {
        const denominator = Math.round(Math.log(event.meter.denominator) / Math.log(2));
        track.push(0xff,0x58,4,event.meter.numerator,denominator,24,8);
      } else if (event.type === "on") {
        track.push(0x99,event.note,event.velocity);
      } else if (event.type === "off") {
        track.push(0x89,event.note,0);
      }
    });
    const endTick = Math.max(last, Number(events.endTick) || last);
    track = track.concat(variableLength(endTick - last), [0xff,0x2f,0]);
    const length = track.length;
    return new Uint8Array(
      [0x4d,0x54,0x68,0x64,0,0,0,6,0,0,0,1,3,0xc0,0x4d,0x54,0x72,0x6b,
        (length>>>24)&255,(length>>>16)&255,(length>>>8)&255,length&255].concat(track)
    );
  }
  function parseMidiFile(input) {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    const ascii = function (start,length) { return String.fromCharCode.apply(null,Array.from(bytes.slice(start,start+length))); };
    const uint16 = function (offset) { return (bytes[offset] << 8) | bytes[offset+1]; };
    const uint32 = function (offset) { return ((bytes[offset] << 24) | (bytes[offset+1] << 16) | (bytes[offset+2] << 8) | bytes[offset+3]) >>> 0; };
    if (ascii(0,4) !== "MThd") throw new Error("This file is not a Standard MIDI File.");
    const headerLength=uint32(4);
    if (headerLength < 6 || bytes.length < 8 + headerLength) throw new Error("The MIDI header is incomplete.");
    const format=uint16(8), trackCount=uint16(10), division=uint16(12);
    if (format > 1) throw new Error("Format 2 MIDI files contain independent patterns and are not supported as guide tracks.");
    if (division & 0x8000) throw new Error("SMPTE-timed MIDI files are not supported. Export the guide using musical PPQ timing.");
    const ppq=division & 0x7fff;
    if (!ppq) throw new Error("The MIDI file has an invalid PPQ resolution.");
    let offset=8+headerLength;
    const tracks=[], tempos=[], meters=[], markers=[];
    let rawEndTick=0;
    const decoder=new TextDecoder();
    for(let trackIndex=0;trackIndex<trackCount;trackIndex++){
      if(ascii(offset,4)!=="MTrk")throw new Error("MIDI track "+(trackIndex+1)+" is missing or damaged.");
      const trackLength=uint32(offset+4), trackStart=offset+8, trackEnd=trackStart+trackLength;
      if(trackEnd>bytes.length)throw new Error("MIDI track "+(trackIndex+1)+" is truncated.");
      let cursor=trackStart,tick=0,runningStatus=0,name="",trackEndTick=0;
      const notes=[],active=Object.create(null);
      const readVlq=function(){let value=0,byte=0,count=0;do{if(cursor>=trackEnd||count++>=4)throw new Error("A MIDI variable-length value is invalid.");byte=bytes[cursor++];value=(value<<7)|(byte&0x7f);}while(byte&0x80);return value;};
      while(cursor<trackEnd){
        tick+=readVlq();
        if(cursor>=trackEnd)throw new Error("A MIDI event is incomplete.");
        let status=bytes[cursor];
        if(status<0x80){if(!runningStatus)throw new Error("A MIDI event has no running status.");status=runningStatus;}
        else{
          cursor++;
          if(status>=0x80&&status<=0xef)runningStatus=status;
          else runningStatus=0;
        }
        if(status===0xff){
          if(cursor>=trackEnd)throw new Error("A MIDI meta event is incomplete.");
          const metaType=bytes[cursor++],length=readVlq();
          if(cursor+length>trackEnd)throw new Error("A MIDI meta event exceeds its track.");
          const data=bytes.slice(cursor,cursor+length);cursor+=length;
          if(metaType===0x03)name=decoder.decode(data);
          else if(metaType===0x06)markers.push({tick:Math.round(tick*TICKS_PER_QUARTER/ppq),text:decoder.decode(data)});
          else if(metaType===0x51&&data.length>=3){const micros=(data[0]<<16)|(data[1]<<8)|data[2];if(micros>0)tempos.push({tick:Math.round(tick*TICKS_PER_QUARTER/ppq),bpm:60000000/micros});}
          else if(metaType===0x58&&data.length>=2){meters.push({tick:Math.round(tick*TICKS_PER_QUARTER/ppq),numerator:data[0],denominator:Math.pow(2,data[1])});}
          if(metaType===0x2f){trackEndTick=tick;break;}
        }else if(status===0xf0||status===0xf7){const length=readVlq();cursor+=length;if(cursor>trackEnd)throw new Error("A MIDI system-exclusive event exceeds its track.");}
        else if(status>=0x80&&status<=0xef){
          const command=status&0xf0,channel=status&0x0f,dataCount=command===0xc0||command===0xd0?1:2;
          if(cursor+dataCount>trackEnd)throw new Error("A MIDI channel event is incomplete.");
          const data1=bytes[cursor++],data2=dataCount===2?bytes[cursor++]:0;
          if(command===0x90&&data2>0){const key=channel+":"+data1,note={tick:tick,pitch:data1,velocity:data2,channel:channel,duration:0};(active[key]||(active[key]=[])).push(note);notes.push(note);}
          else if(command===0x80||command===0x90&&data2===0){const key=channel+":"+data1,queue=active[key];if(queue&&queue.length){const note=queue.shift();note.duration=Math.max(1,tick-note.tick);}}
        }else throw new Error("The MIDI file contains an unsupported event.");
        trackEndTick=Math.max(trackEndTick,tick);
      }
      rawEndTick=Math.max(rawEndTick,trackEndTick);
      Object.keys(active).forEach(function(key){active[key].forEach(function(note){note.duration=Math.max(1,trackEndTick-note.tick);});});
      const scale=TICKS_PER_QUARTER/ppq;
      tracks.push({
        index:trackIndex,
        name:name||"Track "+(trackIndex+1),
        channel:notes.length?notes[0].channel:null,
        noteCount:notes.length,
        notes:notes.map(function(note){return {tick:Math.round(note.tick*scale),duration:Math.round(note.duration*scale),pitch:note.pitch,velocity:note.velocity,channel:note.channel};}).sort(function(a,b){return a.tick-b.tick||a.pitch-b.pitch;}),
        endTick:Math.round(trackEndTick*scale)
      });
      offset=trackEnd;
    }
    const normalizeTimeline=function(events,fallback){
      events.sort(function(a,b){return a.tick-b.tick;});
      const unique=[];events.forEach(function(event){if(unique.length&&unique[unique.length-1].tick===event.tick)unique[unique.length-1]=event;else unique.push(event);});
      if(!unique.length||unique[0].tick>0)unique.unshift(Object.assign({tick:0},fallback));
      return unique;
    };
    return {
      format:format,
      ppq:TICKS_PER_QUARTER,
      sourcePpq:ppq,
      endTick:Math.round(rawEndTick*TICKS_PER_QUARTER/ppq),
      tracks:tracks,
      tempos:normalizeTimeline(tempos,{bpm:120}),
      meters:normalizeTimeline(meters,{numerator:4,denominator:4}),
      markers:markers.sort(function(a,b){return a.tick-b.tick;})
    };
  }

  return {
    TICKS_PER_QUARTER:TICKS_PER_QUARTER,
    TICKS_PER_BAR:TICKS_PER_BAR,
    TICKS_PER_STEP:TICKS_PER_STEP,
    TICKS_PER_64TH:TICKS_PER_64TH,
    meterPresets:meterPresets,
    styles:styles,
    fillPresets:fillPresets,
    drummers:drummers,
    drumMaps:drumMaps,
    getStyle:getStyle,
    getFillPreset:function(key){return fillPresets.find(function(preset){return preset.key===key;})||fillPresets[0];},
    getDrummer:getDrummer,
    getPersona:getPersona,
    getDrumMap:getDrumMap,
    getMeter:getMeter,
    getSectionMeter:getSectionMeter,
    getMeterPreset:getMeterPreset,
    getBarTicks:getBarTicks,
    roleForNote:roleForNote,
    generateBar:generateBar,
    generatePhrase:generatePhrase,
    generateSectionBars:generateSectionBars,
    buildEvents:buildEvents,
    buildPhraseEvents:buildPhraseEvents,
    encodeMidi:encodeMidi,
    parseMidiFile:parseMidiFile
  };
});

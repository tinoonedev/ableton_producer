// Render the Arranger's native project with its own engine before editing in Studio.
function importArrangement(project) {
  const core = root.DrumforgeCore;
  const parts = project.sections;
  if (!Array.isArray(parts) || !parts.length || parts.length > 64 ||
      !Number.isFinite(project.tempo) || project.tempo < 40 || project.tempo > 240 ||
      parts.some(s => !s || !Number.isInteger(s.bars) || s.bars < 1 || s.bars > 64)) {
    throw Error('Studio supports 40–240 BPM, up to 64 sections and 64 bars per section.');
  }
  for (const part of parts) {
    const meter = core.getSectionMeter(project, part);
    if (meter.numerator !== 4 || meter.denominator !== 4) {
      throw Error('Studio requires 4/4 throughout. Open this project in Arranger.');
    }
  }

  const aliases = {'A section':'Verse', 'B section':'Chorus', Build:'Pre-chorus', Drop:'Chorus', Hook:'Chorus'};
  const instruments = {crossStick:'stick', lowTom:'low', midTom:'mid', highTom:'high', closedHat:'hat', openHat:'open'};
  const sections = parts.map((part, index) => {
    const type = Object.hasOwn(types, part.type) ? part.type : (aliases[part.type] || 'Verse');
    const section = makeSection(type, part.bars, index + 1);
    section.energy = part.energy;
    section.fill = part.fill ? 'auto' : 'none';
    section.frozen = true;
    // Protect both painted hits and explicit rests after unlocking the section.
    for (const key of Object.keys(part.steps || {})) {
      const fields = key.split(':').map(Number);
      const legacy = fields.length === 2;
      const [first, note, step] = legacy ? [0, fields[0], fields[1] * 4] : fields;
      const role = core.roleForNote(note);
      if (!role || !Number.isInteger(first) || first < 0 || !Number.isInteger(step) || step < 0 || step >= 64) continue;
      for (let bar = first; bar < (legacy ? part.bars : first + 1) && bar < part.bars; bar++) {
        edit(section, instruments[role] || role, bar, step * core.TICKS_PER_64TH);
      }
    }
    for (const {bar, events} of core.generateSectionBars(project, part, 0, part.bars)) {
      for (const hit of events) {
        const voice = hit.kind === 'ghost' ? 'ghost' : (instruments[hit.instrument] || hit.instrument);
        section.events.push({
          bar, voice, velocity:hit.velocity, lengthTicks:hit.duration,
          tick:Math.round(hit.step * 4) * core.TICKS_PER_64TH,
          offset:hit.offset * 60000 / (project.tempo * core.TICKS_PER_QUARTER)
        });
      }
    }
    return section;
  });
  const style = String(project.genre).replace(/-rock$/, '').replace(/-/g, '');
  const alternatives = {reggaedub:'reggae', rockballad:'ballad', soulfunk:'funk', neosoul:'funk',
    shuffleblues:'blues', thrashmetal:'metal', doommetal:'metal', trap:'hiphop'};
  const genre = Object.hasOwn(genres, style) ? style : (alternatives[style] || 'pop');
  return {
    version:3, sections,
    meta:{songTitle:project.title, notes:'Imported from Arranger · ' + project.genre},
    cfg:{maps:{gm:{low:45}}, genre, bpm:project.tempo, seed:project.seed, mapping:'gm', channel:9,
      human:project.humanize, variation:45, fill:project.fillIntensity, swing:project.swing}
  };
}

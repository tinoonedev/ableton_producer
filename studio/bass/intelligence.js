"use strict";

// Evaluate sustained pitch classes, discounting quick ornaments and doubled octaves.
function identifyChord(notes, start, end) {
  const weights = Array(12).fill(0);
  const sounding = [];
  for (const n of notes) {
    const overlap = Math.min(end, n.t + n.duration) - Math.max(start, n.t);
    if (overlap <= 0) continue;
    weights[n.pitch % 12] = Math.max(weights[n.pitch % 12], overlap);
    sounding.push({ pitch: n.pitch, overlap });
  }
  const peak = Math.max(...weights);
  if (!peak) return { label: "-", confidence: "Rest" };
  const pcs = weights.flatMap((w, i) => (w >= peak * 0.22 ? [i] : []));
  const bass =
    sounding.reduce((low, n) => (n.overlap >= peak * 0.35 ? Math.min(low, n.pitch) : low), Infinity) % 12;
  if (pcs.length === 1) return { label: names[bass], confidence: "Low" };
  const options = [];
  for (const root of pcs) {
    for (const quality of [
      "",
      "m",
      "7",
      "maj7",
      "m7",
      "dim",
      "aug",
      "sus4",
      "sus2",
      "5",
      "6",
      "m6",
      "m7b5",
      "add9",
    ]) {
      const c = chord(names[root] + quality);
      const tones = c.tones.map((x) => mod(x + root, 12));
      const missing = tones.filter((x) => !pcs.includes(x)).length;
      const extra = pcs.filter((x) => !tones.includes(x)).reduce((sum, x) => sum + weights[x] / peak, 0);
      const score = (root === bass ? 0.55 : 0) - 1.2 * missing - 1.6 * extra;
      options.push({
        score,
        label: c.symbol + (root === bass ? "" : "/" + names[bass]),
        exact: !missing && !extra,
      });
    }
  }
  options.sort((a, b) => b.score - a.score);
  const best = options[0];
  const confidence =
    pcs.length < 3 || best.score < -1
      ? "Low"
      : best.exact && best.score - options[1].score > 0.6
        ? "High"
        : "Medium";
  return { label: best.label, confidence };
}

function harmonicReport(p, s) {
  const notes = guideSlice(p, s, "harmony", true);
  const bar = barTicks(s),
    beat = 3840 / Number(s.meter.split("/")[1]);
  const bars = Array.from({ length: s.bars }, (_, i) => {
    const start = i * bar,
      end = start + bar;
    const heard = notes.filter((n) => n.t < end && n.t + n.duration > start);
    // Cluster strums around a sixteenth grid. A lone passing tone never splits a chord.
    const attacks = new Map();
    for (const n of heard) {
      const t = start + Math.round((n.t - start) / 240) * 240;
      if (t <= start || t >= end || n.duration < 100) continue;
      if (!attacks.has(t)) attacks.set(t, new Set());
      attacks.get(t).add(n.pitch % 12);
    }
    const cuts = [start];
    for (const [t, pcs] of attacks) {
      if (
        pcs.size >= 2 ||
        (pcs.size === 1 &&
          heard.some((n) => n.t < t - 120 && n.t + n.duration > t + 120) &&
          heard.some((n) => Math.abs(n.t + n.duration - t) < 90 && n.t < t - 120))
      )
        cuts.push(t);
    }
    const events = [];
    for (const [j, t] of cuts.entries()) {
      const until = cuts[j + 1] ?? end;
      const detected = identifyChord(heard, t, until);
      const prev = events.at(-1);
      if (prev?.label === detected.label) continue;
      events.push({ ...detected, beat: 1 + (t - start) / beat });
    }
    return events;
  });
  const chart = bars
    .map((events) => events.map((e) => e.label + (e.beat === 1 ? "" : "@" + e.beat)).join(" "))
    .join(" | ");
  return { bars, chart };
}

function estimateKey(notes, end) {
  const weights = Array(12).fill(0);
  for (const n of notes) weights[n.pitch % 12] += Math.max(0, Math.min(n.duration, end - n.t));
  const total = weights.reduce((a, b) => a + b, 0);
  if (weights.filter(Boolean).length < 3) return null;
  const options = [];
  for (let root = 0; root < 12; root++) {
    for (const [mode, degrees] of [
      ["major", [0, 2, 4, 5, 7, 9, 11]],
      ["natural minor", [0, 2, 3, 5, 7, 8, 10]],
    ]) {
      const scale = degrees.map((d) => mod(root + d, 12));
      const inside = scale.reduce((sum, k) => sum + weights[k], 0);
      const tonic = weights[root] + 0.55 * weights[scale[4]] + 0.35 * weights[scale[2]];
      const score = (inside + 0.32 * tonic) / total + (notes[0]?.pitch % 12 === root ? 0.045 : 0);
      options.push({ name: names[root] + " " + mode, scale: scale.map((k) => names[k]), score });
    }
  }
  options.sort((a, b) => b.score - a.score);
  return options.slice(0, 2);
}

// Compare relative pitches and quantised attacks so a transposed figure still matches.
function repeatedRiffs(p, s) {
  const notes = guideSlice(p, s, "guitar"),
    bar = barTicks(s);
  const byBar = Array.from({ length: s.bars }, () => new Map());
  for (const n of notes) {
    const i = Math.floor(n.t / bar),
      t = Math.min(bar - 120, Math.round((n.t % bar) / 120) * 120);
    const row = byBar[i];
    if (!row.has(t) || row.get(t).pitch > n.pitch) row.set(t, { ...n, t });
  }
  const found = [];
  for (const width of [1, 2]) {
    const seen = new Map();
    for (let i = 0; i + width <= s.bars; i++) {
      const line = byBar
        .slice(i, i + width)
        .flatMap((row, j) => Array.from(row.values(), (n) => ({ ...n, t: n.t + j * bar })));
      if (line.length < 3 || (width === 2 && (!byBar[i].size || !byBar[i + 1].size))) continue;
      const key = line.map((n) => [n.t, n.pitch - line[0].pitch].join(":")).join(",");
      if (!seen.has(key)) seen.set(key, { line, width, starts: [] });
      const riff = seen.get(key);
      if (!riff.starts.length || i >= riff.starts.at(-1) + width) riff.starts.push(i);
    }
    for (const riff of seen.values()) if (riff.starts.length > 1) found.push(riff);
  }
  return found.sort((a, b) => b.starts.length - a.starts.length || b.width - a.width).slice(0, 4);
}

function riffTake(p, s, riff) {
  if (!riff) throw Error("No repeated riff in this section.");
  const start = riff.starts[0],
    bar = barTicks(s);
  const notes = riff.line.map((n) => ({
    t: start * bar + n.t,
    p: fit(n.pitch, s.low + 6, s),
    v: n.velocity,
    d: clamp(n.duration, 1, bar * riff.width - n.t),
    fx: "Open",
  }));
  const hook = captureHook(s, { notes }, [start, start + riff.width - 1], "Repeat");
  const target = { ...s, hook };
  const songCopy = { ...p, sections: p.sections.map((x) => (x === s ? target : x)) };
  const take = generate(songCopy, target, 1)[0];
  take.name = "Guitar riff · " + (start + 1);
  return take;
}

function grooveReport(p, s) {
  const drums = drumFeel(p, s),
    bar = barTicks(s);
  const offsets = Array.from(drums.kicks.values(), (n) => n.delta);
  const patterns = new Map();
  const fills = [];
  for (const [i, b] of drums.bars.entries()) {
    if (b.fill) fills.push(i + 1);
    const steps = b.kicks.map((n) => n.t % bar);
    if (!steps.length) continue;
    const key = steps.join(",");
    if (!patterns.has(key)) patterns.set(key, { steps, count: 0 });
    patterns.get(key).count++;
  }
  return {
    fills,
    pattern: [...patterns.values()].sort((a, b) => b.count - a.count)[0],
    shift: median(offsets),
    swing: drums.swing,
    kicks: offsets.length,
  };
}

// Markers take precedence. Without markers, require a sustained change across
// adjacent bars so a single drum fill does not become a new section.
function adoptedSections(m, chart, guide, infer = false) {
  const rows = [];
  let cursor = 0;
  for (let tick = 0; tick < m.endTick;) {
    if (rows.length >= 2048) throw Error("Guide is longer than 2,048 bars.");
    const at = m.meters.findLast((x) => x.tick <= tick);
    const meter = at.numerator + "/" + at.denominator;
    if (!meters.includes(meter))
      throw Error("Unsupported meter " + meter + ". Load without adopting its timeline.");
    const bar = barTicks({ meter });
    const marker = m.markers.find((x) => x.tick >= tick - bar / 2 && x.tick < tick + bar / 2);
    const features = new Set();
    let tail = 0,
      firstPitch = null;
    while (cursor < guide.notes.length && guide.notes[cursor].tick < tick + bar) {
      const n = guide.notes[cursor++],
        pos = Math.round((n.tick - tick) / 240);
      const role =
        guide.kick == null
          ? "note"
          : n.pitch === guide.kick
            ? "kick"
            : n.pitch === guide.snare
              ? "snare"
              : n.pitch === guide.hat
                ? "hat"
                : "kit" + n.pitch;
      features.add(role + ":" + pos);
      if (guide.kick == null) {
        firstPitch ??= n.pitch;
        features.add("interval:" + pos + ":" + (n.pitch - firstPitch));
        features.add("length:" + pos + ":" + Math.round(n.duration / 480));
      }
      if (n.tick >= tick + bar - 960 && (role === "snare" || role.startsWith("kit"))) tail++;
    }
    rows.push({ meter, marker, features, fill: tail >= 3 });
    tick += bar;
  }
  const distance = (a, b) => {
    if (!a.size && !b.size) return 0;
    let common = 0;
    for (const k of a) if (b.has(k)) common++;
    return 1 - common / Math.max(1, a.size + b.size - common);
  };
  const sections = [],
    themes = [];
  for (const [i, row] of rows.entries()) {
    const last = sections.at(-1);
    let split = false;
    if (infer && !m.markers.length && last?.bars >= 2 && rows[i + 1]?.meter === row.meter) {
      const before = rows[i - 1].fill ? rows[i - 2] : rows[i - 1];
      const change = Math.min(
        distance(before.features, row.features),
        distance(before.features, rows[i + 1].features),
      );
      const stable = distance(row.features, rows[i + 1].features) < 0.35;
      const previousStable = rows[i - 1].fill || distance(rows[i - 2].features, before.features) < 0.35;
      split =
        stable &&
        previousStable &&
        (change >= 0.38 ||
          (rows[i - 1].fill && last.bars >= 4) ||
          (last.bars >= 4 && last.bars % 4 === 0 && change >= 0.23));
    }
    if (!last || row.marker || row.meter !== last.meter || last.bars >= 64 || split) {
      if (sections.length >= 512) throw Error("Too many sections. Load without adopting the timeline.");
      let name = row.marker?.text || "Part " + (sections.length + 1);
      if (infer && !m.markers.length) {
        let k = themes.findIndex((x) => x.meter === row.meter && distance(x.features, row.features) < 0.2);
        if (k < 0) k = themes.push(row) - 1;
        name = "Part " + (k < 26 ? String.fromCharCode(65 + k) : k + 1);
      }
      sections.push(section(name, 1, chart, row.meter));
    } else last.bars++;
  }
  return sections;
}

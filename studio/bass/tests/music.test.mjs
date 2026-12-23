import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

// Load the same offline scripts, without starting the browser or a package server.
const scripts = ["midi", "music", "performance", "composer", "intelligence", "audio"].map((file) =>
  readFileSync(new URL("../" + file + ".js", import.meta.url), "utf8"),
);
const lib = runInNewContext(
  scripts.join("\n") +
    `
  let project,selection;
  const current=()=>selection,$=()=>({value:"Transition"});
  ({song, composite, section, active, lengthOf, barTicks, generate, arrange, captureHook,
     learnFeel, composition, directTake, creativeDirections, stringPath, changeLanding, vocalPhrases, performed,
     harmonicReport, estimateKey, repeatedRiffs, riffTake, grooveReport, adoptedSections, validateEvents, renderMidi, calibration, parseMidiFile, encodeSong, meters, defaultRig, roster, fingerings, movement, forms,
     preview: (p,s) => {
       project=p; selection=s;
       return audioPlan();
     }})
`,
  { TextEncoder, TextDecoder, Uint8Array },
);
const { song, section, active, generate, lengthOf, barTicks, composition, performed, changeLanding } = lib;
function setup(s = section("Verse", 4, "Am7 | Fmaj7 | C | G"), next = section("Bridge", 1, "A")) {
  const p = { sections: [s, next], guides: {}, players: lib.roster, rig: lib.defaultRig };
  return { s, p, next };
}
function write(s, rows) {
  const take = {
    id: "base",
    name: "Base",
    notes: rows.map(([t, p, d = 200, v = 90, shift = 0], i) => ({
      id: String(i),
      t,
      p,
      d,
      v,
      fx: "Open",
      shift,
    })),
  };
  s.takes = [take];
  s.active = take.id;
  return take;
}
const line = (t) => Array.from(t.notes, (n) => [n.t, n.p]);
const times = (t) => Array.from(t.notes, (n) => n.t);
const normalise = (x) => JSON.parse(JSON.stringify(x));
const guide = (rows, end = 3840) => ({
  kick: 36,
  snare: 38,
  hat: 42,
  loop: true,
  offset: 0,
  end,
  notes: rows.map(([tick, pitch, duration = 120, velocity = 106]) => ({ tick, pitch, velocity, duration })),
});

test("four distinct, reproducible directions and a recurring phrase", () => {
  const { p, s } = setup();
  const a = generate(p, s, 4, 125),
    b = generate(p, s, 4, 125);
  assert.deepEqual(
    Array.from(a, (t) => t.name),
    ["Pocket", "Hook", "Melodic", "Adventurous"],
  );
  assert.equal(new Set(a.map((t) => JSON.stringify(line(t)))).size, 4);
  const performance = (ts) =>
    Array.from(ts, (t) => Array.from(t.notes, (n) => [n.t, n.p, n.v, n.d, n.shift, n.fx]));
  assert.deepEqual(performance(a), performance(b));
  const hook = times(a[1]);
  assert.deepEqual(
    hook.filter((t) => t < 3840),
    hook.filter((t) => t >= 7680 && t < 11520).map((t) => t - 7680),
  );
  s.human = 0;
  s.expression = 0;
  const c = generate(p, s, 4, 125);
  assert.deepEqual(Array.from(a, line), Array.from(c, line));
  assert.ok(c.every((t) => t.notes.every((n) => n.fx === "Open")));
});

test("arrangement resolves to the actual next octave and retains previous takes", () => {
  const p = song();
  const [intro, , build, chorus, final] = p.sections;
  assert.equal(active(build).notes.at(-1).p, active(chorus).notes[0].p - 1);
  assert.equal(active(build).notes.at(-1).p % 12, 8);
  assert.equal(active(chorus).notes[0].p, active(intro).notes[0].p + 12);
  assert.equal(active(final).notes.at(-1).p % 12, 7);
  assert.ok(active(final).notes.at(-1).d >= 1900);
  const original = JSON.stringify(build.takes);
  lib.arrange(p, 1, 55);
  assert.equal(JSON.stringify(build.takes.slice(0, -1)), original);
  assert.equal(active(build).notes.at(-1).p, active(chorus).notes[0].p - 1);
  const plan = lib.preview(p, build);
  assert.equal(plan.begin, 52800);
  assert.equal(plan.end, 63360);
});

test("hook snapshots preserve rests, adapt chord degrees, respect inversions and scale to odd meters", () => {
  const { s, p } = setup(section("Verse", 4, "C/E | - | Dm | G", "7/8"));
  const source = section("Intro", 1, "Am");
  const a = write(source, [
    [0, 45],
    [960, 48],
    [1920, 52],
  ]);
  s.hook = normalise(lib.captureHook(source, a, [0, 0], "Repeat"));
  a.notes[0].p = 47;
  s.density = 100;
  s.fills = 100;
  const t = generate(p, s, 1, 98)[0];
  assert.deepEqual(times(t), [0, 840, 1680, 6720, 7560, 8400, 10080, 10920, 11760]);
  assert.deepEqual(
    line(t)
      .slice(0, 3)
      .map(([, pitch]) => pitch % 12),
    [4, 4, 7],
  );
  assert.equal(t.notes[4].p % 12, 5);
  s.hook.mode = "Answer";
  assert.notEqual(generate(p, s, 1, 98)[0].notes.at(-1).p, t.notes.at(-1).p);
});

test("follow the actual kick and swung hat offsets once while preserving the written score", () => {
  const { p, s } = setup();
  s.human = 0;
  s.expression = 0;
  p.guides.drums = guide([
    [12, 36],
    [640, 42],
    [960, 38],
    [1600, 42],
    [1920, 36],
  ]);
  const a = write(s, [
    [0, 45],
    [480, 45],
    [1920, 45],
  ]);
  const play = () => generate(p, s, 1, 20, "performance")[0];
  const tight = play();
  assert.deepEqual(line(tight), line(a));
  assert.equal(tight.notes[0].shift, 12);
  assert.equal(tight.notes[1].shift, 160);
  assert.ok(tight.notes[1].d + 640 < 960);
  s.touch = "Behind";
  assert.equal(play().notes[1].shift, 189);
  assert.equal(play().notes[0].shift, 12);
  s.touch = "Let ring";
  assert.ok(play().notes[1].d > tight.notes[1].d);
  s.relation = "Unison";
  assert.deepEqual(
    Array.from(performed(generate(p, s, 1, 20)[0].notes, lengthOf(s), p.rig), (n) => n.start),
    [12, 1920, 3852, 5760, 7692, 9600, 11532, 13440],
  );
});

test("learned feel transfers only selected traits and keeps a separate melody", () => {
  const { s, p } = setup();
  const src = section("Source", 1, "D");
  write(src, [
    [0, 38, 120, 105],
    [480, 42, 240, 64, 28],
    [960, 45, 300, 91],
  ]);
  s.expression = 0;
  s.human = 0;
  const orig = write(s, [
    [0, 45],
    [480, 48],
    [960, 52],
  ]);
  s.feelMap = normalise(lib.learnFeel(src, [0, 0], "saved", ["timing", "lengths", "accents"]));
  const a = generate(p, s, 1, 11, "performance")[0];
  assert.deepEqual(line(a), line(orig));
  assert.equal(a.notes[1].shift, 28);
  assert.equal(a.notes[0].d, 120);
  assert.equal(a.notes[1].d, 240);
  assert.equal(a.notes[0].v - a.notes[1].v, 41);
  s.feelMap.traits = ["accents"];
  assert.equal(generate(p, s, 1, 11, "performance")[0].notes[1].shift, 0);
});

test("vocal spaces, optional answers and sustained vocals crossing a section boundary", () => {
  const { s, p, next } = setup(section("Verse", 1, "Am"));
  p.guides.vocal = {
    ...guide(
      [
        [0, 64, 1220],
        [3400, 65, 880],
      ],
      7680,
    ),
    loop: false,
  };
  const t = generate(p, s, 1, 4)[0];
  assert.ok(!times(t).some((t) => t > 0 && t < 1220));
  assert.ok(times(t).includes(1440) && times(t).includes(1680));
  assert.deepEqual(normalise(lib.vocalPhrases(p, next)), [{ t: 0, end: 440 }]);
  const orig = write(s, [
    [0, 45],
    [240, 48],
    [1440, 47],
    [1920, 48],
  ]);
  const reduced = generate(p, s, 1, 12, "vocals")[0];
  assert.deepEqual(times(reduced), [0, 1440, 1920]);
  assert.deepEqual(normalise(reduced.notes.at(-1)), orig.notes.at(-1));
});

test("tail edits preserve earlier notes and respect breaks, bar locks and note locks", () => {
  const { p, s, next } = setup(section("Build", 1, "E7"));
  const t = write(s, [
    [0, 40],
    [1440, 43],
    [2880, 47],
    [3360, 40],
  ]);
  const ctx = composition(p, s);
  const edit = (style) => changeLanding(ctx, t.notes, style, true);
  assert.deepEqual(edit("Leave space"), t.notes.slice(0, 2));
  assert.equal(edit("Stop together").at(-1).d, 360);
  assert.equal(edit("Lead in").at(-1).p, 44);
  assert.deepEqual(
    edit("Walk up")
      .slice(-3)
      .map((n) => n.p),
    [40, 43, 44],
  );
  assert.equal(t.notes.at(-1).p, 40);
  t.notes.at(-1).fxLock = true;
  assert.throws(() => edit("Lead in"), /Unlock/);
  s.locks = [0];
  assert.throws(() => edit("Ring out"), /locked/);
  s.locks = [];
  next.chords = "-";
  assert.throws(() => changeLanding(composition(p, s), t.notes, "Walk up", true), /sounding entry/);
});

test("every development command preserves locked notes, expressions and bars", () => {
  const { s, p } = setup();
  const t = write(s, [
    [0, 45],
    [240, 47],
    [1440, 49],
    [3840, 41],
    [4080, 41],
    [7680, 48],
    [11520, 43],
  ]);
  t.notes[1].fxLock = true;
  t.notes[2].lock = true;
  s.locks = [1];
  for (const mode of ["new", "performance", "similar", "notes", "rhythm", "space", "heavy", "build"]) {
    const out = generate(p, s, 1, 15, mode)[0];
    assert.deepEqual(
      normalise(out.notes.filter((n) => n.t >= 240 && n.t < 7680 && (n.t >= 3840 || n.lock || n.fxLock))),
      t.notes.slice(1, 5),
      mode,
    );
  }
  assert.deepEqual(times(generate(p, s, 1, 15, "rhythm")[0]), times(t));
  assert.deepEqual(
    line(generate(p, s, 1, 15, "notes")[0]).map((x) => x[1]),
    line(t).map((x) => x[1]),
  );
});

test("all meters honor slash bass, hard silence, range and the per-bar gesture limit", () => {
  for (const meter of lib.meters) {
    const { s, p } = setup(section("Verse", 4, "C/E | - | D/G | Am", meter));
    s.low = 39;
    s.high = 50;
    s.density = 95;
    s.expression = 100;
    const bar = barTicks(s);
    for (const t of generate(p, s, 4, 17)) {
      assert.equal(t.notes[0].p % 12, 4);
      assert.equal(t.notes.find((n) => n.t === bar * 2).p % 12, 7);
      const played = performed(t.notes, lengthOf(s), p.rig);
      assert.ok(played.every((n) => n.start >= bar * 2 || n.stop <= bar));
      assert.ok(played.every((n) => n.p >= s.low && n.p <= s.high && n.stop > n.start));
      for (let b = 0; b < s.bars; b++)
        assert.ok(t.notes.filter((n) => Math.floor(n.t / bar) === b && n.fx !== "Open").length <= 2);
    }
  }
});

test("all song forms can export all three profiles and read back with intact timing", () => {
  for (let form = -1; form < lib.forms.length; form++) {
    const p = song(form);
    const parts = p.sections.map((s) => ({
      name: s.name,
      meter: s.meter,
      end: lengthOf(s),
      notes: active(s).notes,
    }));
    for (const profile of [0, 1, 2]) {
      const file = lib.encodeSong(parts, p.tempos, { ...p.rig, profile });
      const read = lib.parseMidiFile(file);
      assert.equal(
        read.endTick,
        parts.reduce((sum, s) => sum + s.end, 0),
      );
      if (form === -1)
        assert.deepEqual(
          Array.from(read.markers, (x) => x.tick),
          [0, 15360, 46080, 59520, 90240],
        );
      assert.equal(
        read.tracks[0].notes.filter((n) => profile === 2 || n.pitch >= 48).length,
        parts.flatMap((part) => part.notes.filter((n) => profile !== 2 || n.fx !== "Dead")).length,
      );
    }
  }
});

test("fret movement favours staying close, and energy curves lift the same phrase", () => {
  assert.ok(lib.fingerings(45).some((x) => x.key === 43 && x.fret === 2));
  const low = { key: 33, fret: 2 };
  assert.ok(lib.movement(low, { key: 38, fret: 4 }) < lib.movement(low, { key: 43, fret: 10 }));
  const { p, s } = setup();
  s.human = 0;
  s.expression = 0;
  write(s, [
    [0, 45],
    [3840, 41],
    [7680, 36],
    [11520, 43],
  ]);
  for (const [arc, sign] of [
    ["Build", 1],
    ["Steady", 0],
    ["Ease back", -1],
  ]) {
    s.arc = arc;
    const notes = generate(p, s, 1, 7, "performance")[0].notes;
    assert.equal(Math.sign(notes.at(-1).v - notes[0].v), sign);
  }
});

test("interlocking avoids shared attacks and guitar unison retains guide pitch classes", () => {
  const { p, s } = setup(section("Verse", 1, "Am"));
  s.relation = "Interlocking";
  s.density = 100;
  s.kick = 100;
  for (const t of generate(p, s, 4, 91))
    assert.ok(times(t).every((tick) => ![960, 1440, 1920, 2880].includes(tick)));
  s.role = "Guitar unison";
  p.guides.guitar = guide([
    [0, 69],
    [360, 67],
    [1200, 64],
    [2304, 66],
  ]);
  const take = generate(p, s, 1, 28)[0];
  assert.deepEqual(
    line(take).map(([tick, pitch]) => [tick, pitch % 12]),
    [
      [0, 9],
      [360, 7],
      [1200, 4],
      [2304, 6],
    ],
  );
});

test("direction edits are local, non-destructive and preserve every kind of lock", () => {
  const { p, s } = setup();
  const base = write(s, [
    [0, 45],
    [3840, 41],
    [4080, 45],
    [4320, 45],
    [4560, 48],
    [5040, 48],
    [5760, 41],
    [6000, 45],
    [6480, 45],
    [7200, 41],
    [7680, 36],
    [11520, 43],
  ]);
  base.notes[2].lock = true;
  base.notes[3].fxLock = true;
  s.locks = [2];
  p.guides.vocal = { ...guide([[4560, 67, 540]]), loop: false };
  const original = JSON.stringify(base);
  for (const mode of Object.keys(lib.creativeDirections)) {
    const takes = lib.directTake(p, s, [1, 1], mode, 71);
    assert.equal(takes.length, mode === "endings" ? 3 : 1, mode);
    for (const take of takes) {
      assert.equal(take.parent, base.id);
      const keep = (n) => n.t < 3840 || n.t >= 7680 || n.lock || n.fxLock;
      assert.deepEqual(normalise(take.notes.filter(keep)), base.notes.filter(keep), mode);
      assert.notDeepEqual(normalise(take.notes), base.notes, mode);
      assert.ok(
        take.notes.every((n, i) => n.d > 0 && n.v > 0 && n.v <= 127 && (!i || take.notes[i - 1].t < n.t)),
        mode,
      );
      if (mode === "turn") assert.equal(take.notes.find((n) => n.t === 7440).p, 37);
      if (mode === "connect") assert.deepEqual(times(take), times(base));
      if (mode === "behind") assert.equal(take.notes.find((n) => n.t === 6000).shift, 32);
    }
    assert.equal(JSON.stringify(base), original);
  }
  assert.throws(() => lib.directTake(p, s, [2, 2], "endings"), /locked/);
  const extended = lib.directTake(p, s, [1, 3], "groove")[0];
  assert.deepEqual(normalise(extended.notes.find((n) => n.t === 7680)), base.notes[10]);
});

test("arrangement recalls an opening, follows the new slash bass and respects explicit choices", () => {
  const { p, s, next } = setup(section("Verse 1", 6, "Am"), section("Verse 2", 6, "G/B"));
  lib.arrange(p, 1, 7);
  assert.equal(active(next).recalledFrom, s.name);
  assert.deepEqual(
    times(active(next)).filter((t) => t < 7680),
    times(active(s)).filter((t) => t < 7680),
  );
  assert.equal(active(next).notes[0].p % 12, 11);
  next.phrase = 2;
  lib.arrange(p, 1, 42);
  assert.equal(active(next).recalledFrom, undefined);
});

test("sparse adaptive writing leaves drum fills clear and directs kicks around rests in 7/8", () => {
  const { p, s } = setup(section("Verse", 2, "Am | -", "7/8"));
  const bar = barTicks(s);
  s.density = 12;
  s.fills = 100;
  p.guides.drums = guide(
    [
      [0, 36],
      [985, 36],
      [2400, 38],
      [2640, 38],
      [2880, 38],
    ],
    bar,
  );
  const takes = generate(p, s, 4, 42);
  for (const take of takes) assert.deepEqual(times(take), [0]);
  write(s, [[0, 45]]);
  const kick = lib.directTake(p, s, [0, 1], "kick")[0];
  assert.deepEqual(times(kick), [0, 960]);
  assert.equal(kick.notes[1].shift, 25);
  assert.throws(() => lib.directTake(p, s, [0, 0], "turn"), /sounding entry/);
  assert.throws(() => lib.directTake(p, s, [1, 1], "endings"), /rest/);
});

test("fingering paths choose playable positions across a phrase", () => {
  const notes = [28, 30, 32, 33, 43, 55].map((p, i) => ({ t: 240 * i, p }));
  const path = lib.stringPath(notes);
  assert.equal(path.length, notes.length);
  assert.ok(path.every((pos, i) => pos.key + pos.fret === notes[i].p && pos.fret >= 0 && pos.fret <= 24));
  assert.equal(path[0].key, path[2].key);
});

test("chord suggestions separate Am and G within a bar and flag sparse evidence", () => {
  const { p, s } = setup(section("Verse", 4, "Am"));
  const block = (t, pitches, d) => pitches.map((pitch) => [t, pitch, d]);
  p.guides.harmony = {
    ...guide([
      ...block(0, [45, 48, 52], 1920),
      [800, 46, 80],
      ...block(1920, [43, 47, 50], 1920),
      ...block(3840, [40, 48, 55], 3840),
      [7680, 45, 960],
    ]),
    loop: false,
  };
  const { chart, bars } = lib.harmonicReport(p, s);
  assert.equal(chart, "Am G@3 | C/E | A | -");
  assert.equal(bars[0][0].confidence, "High");
  assert.equal(bars[2][0].confidence, "Low");
  s.chords = chart;
  assert.deepEqual(
    Array.from(composition(p, s).chart, (c) => c.t),
    [0, 1920, 3840, 7680, 11520],
  );
});

test("strums, held notes, guide offsets and offbeat changes follow the meter", () => {
  const { p, s } = setup(section("Build", 2, "C", "7/8"));
  p.guides.harmony = {
    ...guide([
      [0, 48, 2040],
      [24, 52, 2040],
      [54, 55, 2040],
      [2040, 50, 5000],
      [2040, 53, 5000],
      [2040, 57, 5000],
    ]),
    loop: false,
    offset: -360,
  };
  const { chart } = lib.harmonicReport(p, s);
  assert.equal(chart, "C Dm@4.5 | Dm");
  s.chords = chart;
  assert.equal(composition(p, s).chart[1].t, 1680);
});

test("key analysis gives a relative alternative and declines a lone pitch", () => {
  const notes = [45, 48, 52, 53, 55, 57, 59, 62, 57].map((pitch, i) => ({
    pitch,
    t: i * 240,
    duration: 240,
  }));
  const keys = lib.estimateKey(notes, 3000);
  assert.equal(keys[0].name, "A natural minor");
  assert.equal(keys[1].name, "C major");
  assert.equal(lib.estimateKey(notes.slice(0, 1), 3000), null);
});

test("transposed guitar motifs can drive a new take without changing the guide or locks", () => {
  const { p, s } = setup(section("Verse", 2, "Am | G"));
  p.guides.guitar = {
    ...guide([
      [0, 57],
      [480, 60],
      [960, 64],
      [3840, 55],
      [4320, 58],
      [4800, 62],
    ]),
    loop: false,
  };
  s.locks = [1];
  const base = write(s, [
    [0, 45],
    [3840, 43],
  ]);
  const original = JSON.stringify(p);
  const [riff] = lib.repeatedRiffs(p, s);
  assert.deepEqual(normalise(riff.starts), [0, 1]);
  const t = lib.riffTake(p, s, riff);
  assert.deepEqual(times(t), [0, 480, 960, 3840]);
  assert.deepEqual(normalise(t.notes.at(-1)), base.notes.at(-1));
  assert.equal(JSON.stringify(p), original);
});

test("groove report measures repeated kicks, swung hats and a busy snare ending", () => {
  const { p, s } = setup(section("Verse", 2, "Am"));
  p.guides.drums = guide([
    [12, 36],
    [600, 42],
    [1560, 42],
    [1920, 36],
    [2880, 38],
    [3120, 38],
    [3360, 38],
  ]);
  const report = lib.grooveReport(p, s);
  assert.deepEqual(normalise(report.fills), [1, 2]);
  assert.equal(report.swing, 120);
  assert.equal(report.pattern.count, 2);
  assert.deepEqual(normalise(report.pattern.steps), [0, 1920]);
});

test("unmarked arrangements recognise returning patterns and defer to markers and meter changes", () => {
  const m = { endTick: 3840 * 12, meters: [{ tick: 0, numerator: 4, denominator: 4 }], markers: [] };
  const g = guide(
    Array.from({ length: 12 }, (_, i) =>
      (i >= 4 && i < 8 ? [0, 480, 960, 1440, 1920, 2400] : [0, 1920]).map((t) => [i * 3840 + t, 36]),
    ).flat(),
  );
  const parts = () => normalise(lib.adoptedSections(m, "Am", g, true).map((x) => [x.name, x.bars]));
  assert.deepEqual(parts(), [
    ["Part A", 4],
    ["Part B", 4],
    ["Part A", 4],
  ]);
  assert.equal(lib.adoptedSections(m, "Am", g, false).length, 1);
  m.markers = [
    { tick: 0, text: "Verse" },
    { tick: 3840 * 6, text: "Bridge" },
  ];
  assert.deepEqual(parts(), [
    ["Verse", 6],
    ["Bridge", 6],
  ]);
  m.meters.push({ tick: 3840 * 9, numerator: 3, denominator: 4 });
  assert.deepEqual(parts(), [
    ["Verse", 6],
    ["Bridge", 3],
    ["Part 3", 4],
  ]);
});

const attack = (t, p, fx = "Open", d = 360, v = 95) => ({ t, p, d, v, fx });
const render = (notes, rig = lib.defaultRig, warn) => lib.renderMidi(notes, 3840, rig, warn);
const atKey = (events, key) =>
  Array.from(
    events.filter((e) => e.bytes[1] === key && [128, 144].includes(e.bytes[0])),
    (e) => [e.t, ...e.bytes],
  );

test("slap taps finish before attacks, pop holds, and tick zero degrades safely", () => {
  const warnings = [];
  const events = render(
    [attack(0, 40, "Slap", 475), attack(480, 42, "Slap"), attack(960, 45, "Pop"), attack(1440, 40)],
    undefined,
    (n, m) => warnings.push(m),
  );
  assert.match(warnings[0], /slap/);
  assert.deepEqual(atKey(events, 39), [
    [475, 144, 39, 80],
    [479, 128, 39, 0],
    [936, 144, 39, 75],
    [1320, 128, 39, 0],
  ]);
  assert.ok(atKey(events, 36).some(([t, op]) => op === 144 && t === 1416));
});

test("legato uses actual shifted onsets and never overlaps a third attack", () => {
  const notes = [
    attack(0, 40, "Open", 470),
    attack(480, 42, "Legato", 150),
    { ...attack(600, 40), shift: -100 },
  ];
  const played = performed(notes, 3840, lib.defaultRig);
  assert.equal(played[0].stop, 499);
  assert.equal(played[1].v, 63);
  assert.equal(played[2].start, 500);
  assert.doesNotThrow(() => render(notes));
  const bad = performed([attack(0, 40, "Legato"), attack(480, 47, "Legato")], 3840, lib.defaultRig);
  assert.ok(bad.every((n) => n.fx === "Open"));
});

test("slide controls, harmonic compensation and calibrated high keys survive rendering", () => {
  const events = render([
    { ...attack(0, 40, "Slide down", 800), slideAt: 75, slideSpeed: 115 },
    attack(960, 50, "Harmonic"),
  ]);
  assert.deepEqual(atKey(events, 45)[0], [600, 144, 45, 115]);
  assert.equal(atKey(events, 50)[0][0], 960);
  assert.throws(() => render([attack(0, 60)]), /72 outside/);
  assert.doesNotThrow(() => render([attack(0, 60)], { ...lib.defaultRig, highKey: 72 }));
  assert.throws(() => render([attack(0, 28)]), /40 outside/);
});

test("every calibration clip round-trips in every profile and expressive controllers reset", () => {
  for (const part of lib.calibration(lib.defaultRig))
    for (const profile of [0, 1, 2]) {
      const rig = { ...lib.defaultRig, profile };
      const data = lib.encodeSong([part], [{ tick: 0, bpm: 100 }], rig);
      assert.equal(lib.parseMidiFile(data).endTick, part.end);
      const events = lib.renderMidi(part.notes, part.end, rig);
      if (profile !== 0) assert.ok(events.every((e) => [128, 144].includes(e.bytes[0])));
    }
  const events = render([attack(0, 40, "High fret"), attack(960, 42, "Vibrato"), attack(1920, 44, "Bend")]);
  assert.deepEqual(Array.from(events.findLast((e) => e.bytes[0] === 224).bytes), [224, 0, 64]);
  for (const key of [1, 114])
    assert.equal(events.findLast((e) => e.bytes[0] === 176 && e.bytes[1] === key).bytes[2], 0);
});

test("event audit rejects forbidden triggers, hanging keys, malformed values and leaked automation", () => {
  const audit = (...rows) =>
    lib.validateEvents(
      rows.map(([t, ...bytes]) => ({ t, bytes, order: 0 })),
      3840,
      lib.defaultRig,
    );
  assert.throws(() => audit([0, 144, 41, 80]), /Unsafe/);
  assert.throws(() => audit([0, 144, 46, 80]), /Missing release/);
  assert.throws(() => audit([0, 144, 55, 128]), /Invalid channel/);
  assert.throws(() => audit([0, 144, 45, 80]), /without a sounding/);
  assert.throws(() => audit([0, 176, 1, 64]), /left active/);
  assert.throws(() => audit([0, 224, 0, 65]), /left active/);
  assert.throws(() => audit([0, 176, 114, 50], [0, 176, 114, 0]), /Conflicting/);
  assert.throws(() => audit([0, 128, 48, 0]), /Unmatched/);
  assert.throws(() => audit([-1, 144, 48, 80]), /outside clip/);
});

test("review identifies section, take and unsupported gestures without mutating source notes", () => {
  const part = {
    name: "Bridge",
    take: "Hook",
    end: 3840,
    meter: "4/4",
    notes: [attack(0, 40, "Slide in"), attack(1440, 40, "Vibrato")],
  };
  const original = JSON.stringify(part);
  const report = { warnings: [], notes: 0, switches: 0, automation: 0 };
  lib.encodeSong([part], [{ tick: 0, bpm: 120 }], { ...lib.defaultRig, profile: 1 }, report);
  assert.equal(report.notes, 2);
  assert.equal(report.automation, 0);
  assert.match(report.warnings[0], /Bridge · Hook · tick 0 · Slide in/);
  assert.match(report.warnings[1], /Vibrato/);
  assert.equal(JSON.stringify(part), original);
  part.notes.push(attack(0, 39));
  assert.throws(
    () => lib.encodeSong([part], [{ tick: 0, bpm: 120 }], lib.defaultRig),
    /Bridge · Hook · Tick 0/,
  );
});

test("measured Melody setup maps sounding notes to calibrated keys for new songs", () => {
  const p = song();
  assert.equal(p.rig.offset, 24);
  assert.equal(p.rig.profile, 1);
  for (const s of p.sections) {
    assert.equal(s.low, 24);
    assert.equal(s.high, 47);
    assert.ok(active(s).notes.every((n) => n.p >= 24 && n.p <= 47));
  }
});

test("multi-source comp respects locked bars, held locked notes and silent source bars", () => {
  const s = section("Verse", 4);
  const base = write(s, [
    [0, 40],
    [3600, 43, 600],
    [4320, 41],
    [7680, 42],
    [11520, 46],
  ]);
  base.notes[1].fxLock = true;
  s.locks = [2];
  s.takes.push({ id: "B", notes: [attack(3840, 44), attack(4320, 45), attack(7680, 46)] });
  const before = JSON.stringify(s);
  const v = lib.composite(s, [0, 1, 1, 1]);
  assert.deepEqual(line(v), [
    [0, 40],
    [3600, 43],
    [4320, 45],
    [7680, 42],
  ]);
  assert.equal(JSON.stringify(s), before);
  assert.equal(v.parent, base.id);
});

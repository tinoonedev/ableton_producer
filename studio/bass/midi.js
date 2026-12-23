"use strict";
// Reader and ZIP helpers adapted from Drumforge.
const TICKS_PER_QUARTER = 960;
function parseMidiFile(input, audit = null) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const ascii = function (start, length) {
    return String.fromCharCode.apply(null, Array.from(bytes.slice(start, start + length)));
  };
  const uint16 = function (offset) {
    return (bytes[offset] << 8) | bytes[offset + 1];
  };
  const uint32 = function (offset) {
    return (
      ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0
    );
  };
  if (ascii(0, 4) !== "MThd") throw new Error("This file is not a Standard MIDI File.");
  const headerLength = uint32(4);
  if (headerLength < 6 || bytes.length < 8 + headerLength) throw new Error("The MIDI header is incomplete.");
  const format = uint16(8),
    trackCount = uint16(10),
    division = uint16(12);
  if (format > 1)
    throw new Error(
      "Format 2 MIDI files contain independent patterns and are not supported as guide tracks.",
    );
  if (division & 0x8000)
    throw new Error("SMPTE-timed MIDI files are not supported. Export the guide using musical PPQ timing.");
  const ppq = division & 0x7fff;
  if (!ppq) throw new Error("The MIDI file has an invalid PPQ resolution.");
  let offset = 8 + headerLength;
  const tracks = [],
    tempos = [],
    meters = [],
    markers = [];
  let rawEndTick = 0;
  const decoder = new TextDecoder();
  for (let trackIndex = 0; trackIndex < trackCount; trackIndex++) {
    if (ascii(offset, 4) !== "MTrk")
      throw new Error("MIDI track " + (trackIndex + 1) + " is missing or damaged.");
    const trackLength = uint32(offset + 4),
      trackStart = offset + 8,
      trackEnd = trackStart + trackLength;
    if (trackEnd > bytes.length) throw new Error("MIDI track " + (trackIndex + 1) + " is truncated.");
    let cursor = trackStart,
      tick = 0,
      runningStatus = 0,
      name = "",
      trackEndTick = 0;
    const notes = [],
      active = Object.create(null);
    const readVlq = function () {
      let value = 0,
        byte = 0,
        count = 0;
      do {
        if (cursor >= trackEnd || count++ >= 4) throw new Error("A MIDI variable-length value is invalid.");
        byte = bytes[cursor++];
        value = (value << 7) | (byte & 0x7f);
      } while (byte & 0x80);
      return value;
    };
    while (cursor < trackEnd) {
      tick += readVlq();
      if (cursor >= trackEnd) throw new Error("A MIDI event is incomplete.");
      let status = bytes[cursor];
      if (status < 0x80) {
        if (!runningStatus) throw new Error("A MIDI event has no running status.");
        status = runningStatus;
      } else {
        cursor++;
        if (status >= 0x80 && status <= 0xef) runningStatus = status;
        else runningStatus = 0;
      }
      if (status === 0xff) {
        if (cursor >= trackEnd) throw new Error("A MIDI meta event is incomplete.");
        const metaType = bytes[cursor++],
          length = readVlq();
        if (cursor + length > trackEnd) throw new Error("A MIDI meta event exceeds its track.");
        const data = bytes.slice(cursor, cursor + length);
        cursor += length;
        if (metaType === 0x03) name = decoder.decode(data);
        else if (metaType === 0x06)
          markers.push({ tick: Math.round((tick * TICKS_PER_QUARTER) / ppq), text: decoder.decode(data) });
        else if (metaType === 0x51 && data.length >= 3) {
          const micros = (data[0] << 16) | (data[1] << 8) | data[2];
          if (micros > 0)
            tempos.push({ tick: Math.round((tick * TICKS_PER_QUARTER) / ppq), bpm: 60000000 / micros });
        } else if (metaType === 0x58 && data.length >= 2) {
          meters.push({
            tick: Math.round((tick * TICKS_PER_QUARTER) / ppq),
            numerator: data[0],
            denominator: Math.pow(2, data[1]),
          });
        }
        if (metaType === 0x2f) {
          if (audit) audit.end = tick;
          trackEndTick = tick;
          break;
        }
      } else if (status === 0xf0 || status === 0xf7) {
        const length = readVlq();
        cursor += length;
        if (cursor > trackEnd) throw new Error("A MIDI system-exclusive event exceeds its track.");
      } else if (status >= 0x80 && status <= 0xef) {
        const command = status & 0xf0,
          channel = status & 0x0f,
          dataCount = command === 0xc0 || command === 0xd0 ? 1 : 2;
        if (cursor + dataCount > trackEnd) throw new Error("A MIDI channel event is incomplete.");
        const data1 = bytes[cursor++],
          data2 = dataCount === 2 ? bytes[cursor++] : 0;
        if (audit) audit.events.push([tick, status, data1, data2]);
        if (command === 0x90 && data2 > 0) {
          const key = channel + ":" + data1,
            note = { tick: tick, pitch: data1, velocity: data2, channel: channel, duration: 0 };
          (active[key] || (active[key] = [])).push(note);
          notes.push(note);
        } else if (command === 0x80 || (command === 0x90 && data2 === 0)) {
          const key = channel + ":" + data1,
            queue = active[key];
          if (queue && queue.length) {
            const note = queue.shift();
            note.duration = Math.max(1, tick - note.tick);
          }
        }
      } else throw new Error("The MIDI file contains an unsupported event.");
      trackEndTick = Math.max(trackEndTick, tick);
    }
    rawEndTick = Math.max(rawEndTick, trackEndTick);
    Object.keys(active).forEach(function (key) {
      active[key].forEach(function (note) {
        note.duration = Math.max(1, trackEndTick - note.tick);
      });
    });
    const scale = TICKS_PER_QUARTER / ppq;
    tracks.push({
      index: trackIndex,
      name: name || "Track " + (trackIndex + 1),
      channel: notes.length ? notes[0].channel : null,
      noteCount: notes.length,
      notes: notes
        .map(function (note) {
          return {
            tick: Math.round(note.tick * scale),
            duration: Math.round(note.duration * scale),
            pitch: note.pitch,
            velocity: note.velocity,
            channel: note.channel,
          };
        })
        .sort(function (a, b) {
          return a.tick - b.tick || a.pitch - b.pitch;
        }),
      endTick: Math.round(trackEndTick * scale),
    });
    offset = trackEnd;
  }
  const normalizeTimeline = function (events, fallback) {
    events.sort(function (a, b) {
      return a.tick - b.tick;
    });
    const unique = [];
    events.forEach(function (event) {
      if (unique.length && unique[unique.length - 1].tick === event.tick) unique[unique.length - 1] = event;
      else unique.push(event);
    });
    if (!unique.length || unique[0].tick > 0) unique.unshift(Object.assign({ tick: 0 }, fallback));
    return unique;
  };
  return {
    format: format,
    ppq: TICKS_PER_QUARTER,
    sourcePpq: ppq,
    endTick: Math.round((rawEndTick * TICKS_PER_QUARTER) / ppq),
    tracks: tracks,
    hasTempo: tempos.length > 0,
    hasMeter: meters.length > 0,
    tempos: normalizeTimeline(tempos, { bpm: 120 }),
    meters: normalizeTimeline(meters, { numerator: 4, denominator: 4 }),
    markers: markers.sort(function (a, b) {
      return a.tick - b.tick;
    }),
  };
}

const crcTable = (function () {
  const table = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function u16(n) {
  return [n & 255, (n >>> 8) & 255];
}
function u32(n) {
  return [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
}
function zipStore(files) {
  let local = [],
    central = [],
    offset = 0;
  files.forEach(function (file) {
    const name = new TextEncoder().encode(file.name),
      data = file.data instanceof Uint8Array ? file.data : new TextEncoder().encode(file.data),
      crc = crc32(data);
    const head = [0x50, 0x4b, 3, 4].concat(
      u16(20),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(crc),
      u32(data.length),
      u32(data.length),
      u16(name.length),
      u16(0),
      Array.from(name),
    );
    local.push(new Uint8Array(head), data);
    const chead = [0x50, 0x4b, 1, 2].concat(
      u16(20),
      u16(20),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(crc),
      u32(data.length),
      u32(data.length),
      u16(name.length),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(0),
      u32(offset),
      Array.from(name),
    );
    central = central.concat(chead);
    offset += head.length + data.length;
  });
  const end = [0x50, 0x4b, 5, 6].concat(
    u16(0),
    u16(0),
    u16(files.length),
    u16(files.length),
    u32(central.length),
    u32(offset),
    u16(0),
  );
  return new Blob([...local, new Uint8Array(central.concat(end))], { type: "application/zip" });
}
const clamp = (v, l, h) => Math.max(l, Math.min(h, v)),
  copy = (o) => JSON.parse(JSON.stringify(o));
const techniques = [
  "Open",
  "Muted",
  "Harmonic",
  "Slap",
  "Pop",
  "Dead",
  "Slide in",
  "Slide up",
  "Slide down",
  "Legato",
  "Vibrato",
  "Bend",
  "High fret",
];
const profiles = ["Prime Bass Expressive", "Prime Bass Basic", "Universal MIDI"];
const defaultRig = {
  profile: 0,
  offset: 12,
  highKey: 71,
  bendDepth: 3100,
  vibratoDepth: 70,
  vibratoSpeed: 64,
  lead: 24,
  overlap: 45,
  drop: 32,
  disabled: [],
  status: "Unverified",
};
function performed(notes, end, rig, warn = () => {}) {
  const out = notes
    .filter((n) => n.t >= 0 && n.t < end)
    .map((n) => ({ ...n }))
    .sort((a, b) => a.t - b.t);
  // Establish every attack before computing overlaps. A humanised third note
  // can arrive well before its written position.
  for (const [i, n] of out.entries()) {
    const prev = out[i - 1];
    n.start = clamp(n.t + (n.shift || 0), prev ? prev.start + 1 : 0, (out[i + 1]?.t ?? end) - 1);
    n.stop = Math.min(end, n.start + n.d);
    if (prev) prev.stop = Math.min(prev.stop, n.start);
    if (rig.disabled.includes(n.fx) && !(n.fx === "Dead" && rig.profile === 2)) {
      warn(n, "Disabled in this setup. Using Open.");
      n.fx = "Open";
    }
  }
  for (const [i, n] of out.entries()) {
    const prev = out[i - 1],
      next = out[i + 1];
    if (n.fx === "Slide in" && (!prev || prev.fx === "Dead" || prev.p === n.p || n.start - prev.stop > 480)) {
      warn(n, "No nearby pitched source. Using Open.");
      n.fx = "Open";
    }
    if (n.fx !== "Legato") continue;
    const overlap = Math.min(rig.overlap, n.stop - n.start - 1, (next?.start ?? end) - n.start - 1);
    if (
      prev &&
      ["Open", "Legato"].includes(prev.fx) &&
      prev.p !== n.p &&
      Math.abs(prev.p - n.p) <= 3 &&
      n.start - prev.stop < 100 &&
      prev.v > rig.drop &&
      overlap > 0
    ) {
      prev.stop = n.start + overlap;
      n.v = prev.v - rig.drop;
    } else {
      warn(n, "Needs a close, connected open note and room for a softer overlap. Using Open.");
      n.fx = "Open";
    }
  }
  return out;
}

const switchKeys = [36, 37, 38, 39, 44, 45, 46, 47];
const eventOrder = (a, b) => a.t - b.t || a.order - b.order;
function validateEvents(events, end, rig) {
  const held = new Map(),
    controls = new Map();
  let wheel = 8192;
  for (const { t, bytes } of events.slice().sort(eventOrder)) {
    const [op, key, value] = bytes;
    const fail = (message) => {
      throw Error("Tick " + t + " · " + message);
    };
    if (!Number.isInteger(t) || t < 0 || t > end) fail("Event outside clip.");
    if (
      bytes.length !== 3 ||
      ![128, 144, 176, 224].includes(op) ||
      ![key, value].every((x) => Number.isInteger(x) && x >= 0 && x <= 127)
    )
      fail("Invalid channel event.");
    if (op === 176 || op === 224) {
      if (rig.profile !== 0) fail("Automation outside Expressive mode.");
      if (op === 224) wheel = key + 128 * value;
      else {
        if (![1, 112, 114].includes(key)) fail("Unexpected CC " + key);
        const prev = controls.get(key);
        if (prev?.t === t && prev.value !== value) fail("Conflicting CC " + key);
        controls.set(key, { t, value });
      }
      continue;
    }
    if (rig.profile !== 2 && !switchKeys.includes(key) && (key < 48 || key > (rig.highKey ?? 71)))
      fail("Unsafe Prime Bass key " + key);
    if (op === 144 && value) {
      if (held.has(key)) fail("Overlapping retrigger on key " + key);
      if (rig.profile !== 2 && [44, 45].includes(key) && !Array.from(held.keys()).some((k) => k >= 48))
        fail("Slide exit without a sounding note.");
      held.set(key, t);
    } else {
      if (!held.has(key) || held.get(key) >= t) fail("Unmatched release on key " + key);
      held.delete(key);
    }
  }
  if (held.size) throw Error("Missing release for key " + Array.from(held.keys()).join(", "));
  if (wheel !== 8192 || controls.get(1)?.value || controls.get(114)?.value)
    throw Error("Pitch bend, modulation or fret position left active.");
}

function renderMidi(notes, end, rig, warn = () => {}, rangeProbe = false) {
  const events = [],
    full = rig.profile === 0,
    prime = rig.profile !== 2;
  const emit = (t, order, ...bytes) => events.push({ t, order, bytes });
  const note = (t, stop, p, v, sw = false) => {
    emit(t, sw ? 3 : 5, 144, p, v);
    emit(stop, 1, 128, p, 0);
  };
  const cc = (t, num, v) => emit(t, 2, 176, num, v);
  const bend = (t, v) => emit(t, 2, 224, v & 127, v >> 7);
  if (![0, 1, 2].includes(rig.profile)) throw Error("Unknown export profile.");
  const ticks = new Set();
  for (const n of notes) {
    if (
      ![n.t, n.d, n.p, n.v, n.shift ?? 0].every(Number.isInteger) ||
      n.t < 0 ||
      n.t >= end ||
      n.d < 1 ||
      n.t + n.d > end ||
      n.v < 1 ||
      n.v > 127 ||
      n.p < 0 ||
      n.p > 127 ||
      !techniques.includes(n.fx)
    )
      throw Error("Tick " + n.t + " · Invalid note, length, velocity or articulation.");
    if (
      ["Slide up", "Slide down"].includes(n.fx) &&
      (![n.slideAt ?? 68, n.slideSpeed ?? n.v].every(Number.isInteger) ||
        n.slideAt < 10 ||
        n.slideAt > 90 ||
        n.slideSpeed < 1 ||
        n.slideSpeed > 127)
    )
      throw Error("Tick " + n.t + " · Check slide start and velocity.");
    if (ticks.has(n.t)) throw Error("Tick " + n.t + " · Two bass attacks coincide. Move or remove one.");
    ticks.add(n.t);
  }
  const list = performed(notes, end, rig, warn);
  if (full) {
    if (list.some((n) => n.fx === "Bend")) bend(0, 8192);
    if (list.some((n) => n.fx === "Vibrato")) cc(0, 1, 0);
    if (list.some((n) => n.fx === "High fret" && n.start > 0) && list[0]?.fx !== "High fret") cc(0, 114, 0);
  }
  let art = rangeProbe ? 36 : -1,
    last = 0;
  for (const [i, n] of list.entries()) {
    const { start: t, stop: b, fx, v } = n,
      span = b - t;
    let p = n.p;
    if (!prime && fx === "Dead") {
      warn(n, "Omitted from Universal MIDI.");
      continue;
    }
    if (prime) {
      p += rig.offset;
      let key = { Muted: 37, Harmonic: 38, Slap: 39, Pop: 39 }[fx] || 36;
      if (key === 38) {
        if (p >= 60) p -= 12;
        else {
          key = 36;
          warn(n, "Harmonic would enter the switch range. Using Open.");
        }
      }
      if (p < 48 || p > (rig.highKey ?? 71))
        throw Error(
          "Tick " +
            n.t +
            " · " +
            n.fx +
            " · Input key " +
            p +
            " outside 48–" +
            (rig.highKey ?? 71) +
            ". Check pitch, offset or calibrated range.",
        );
      const lead = Math.max(last, t - rig.lead);
      const tap = lead + Math.max(1, Math.floor(rig.lead / 2));
      if (fx === "Pop") note(lead, b, 39, 75, true);
      else if (key !== art) {
        if (key === 39 && t - lead < 2) {
          warn(n, "No time to release the slap switch before the attack. Using Open.");
          key = 36;
        }
        if (key !== art) note(lead, Math.min(b, tap, key === 39 ? t - 1 : b), key, 80, true);
      }
      art = key;
      if (fx === "Dead" || fx === "Slide in") note(lead, b, fx === "Dead" ? 46 : 47, v, true);
      if (fx === "Slide up" || fx === "Slide down") {
        if (span < 5) warn(n, "Too short for a slide exit. Using Open.");
        else
          note(
            t + clamp(Math.floor((span * (n.slideAt ?? 68)) / 100), 1, span - 1),
            b,
            fx === "Slide up" ? 44 : 45,
            n.slideSpeed ?? v,
            true,
          );
      }
      if (["Bend", "Vibrato", "High fret"].includes(fx)) {
        if (!full || span <= 12)
          warn(n, !full ? "Automation omitted in Basic mode." : "Too short for automation.");
        else if (fx === "Vibrato") {
          cc(t, 112, rig.vibratoSpeed ?? 64);
          for (const [at, amount] of [
            [0.4, 0.3],
            [0.56, 0.65],
            [0.72, 1],
            [0.9, 0.72],
          ])
            cc(t + Math.floor(span * at), 1, Math.round((rig.vibratoDepth ?? 70) * amount));
          cc(b - 1, 1, 0);
        } else if (fx === "Bend") {
          for (let j = 1; j <= 8; j++)
            bend(
              t + Math.floor((span * j) / 10),
              8192 + Math.round(Math.sin((Math.PI * j) / 8) * (rig.bendDepth ?? 3100)),
            );
          bend(b - 1, 8192);
        } else {
          cc(t, 114, 75);
          cc(b - 1, 114, 0);
        }
      }
    }
    note(t, b, p, v);
    last = Math.min(b, list[i + 1]?.start ?? b);
  }
  validateEvents(events, end, rig);
  return events;
}
function encodeSong(parts, tempos, rig, report = null) {
  if (!parts.length || !tempos.length || tempos[0].tick !== 0) throw Error("Missing parts or initial tempo.");
  const events = [],
    utf = new TextEncoder(),
    vlq = (n) => {
      const a = [n & 127];
      while ((n >>>= 7)) a.unshift(128 | (n & 127));
      return a;
    };
  let end = 0;
  for (const part of parts) {
    const [num, den] = part.meter.split("/").map(Number),
      label = utf.encode(part.name);
    events.push(
      { t: end, order: 0, bytes: [255, 88, 4, num, Math.log2(den), 24, 8] },
      { t: end, order: 0, bytes: [255, 6, ...vlq(label.length), ...label] },
    );
    if (
      !Number.isInteger(part.end) ||
      part.end <= 0 ||
      !Number.isInteger(num) ||
      num < 1 ||
      num > 127 ||
      !Number.isInteger(Math.log2(den)) ||
      den < 1 ||
      den > 128
    )
      throw Error(part.name + " · Invalid length or meter.");
    const where = part.name + (part.take ? " · " + part.take : "");
    try {
      const warn = (n, message) =>
        report?.warnings.push(where + " · tick " + n.t + " · " + n.fx + " · " + message);
      const rendered = renderMidi(part.notes, part.end, rig, warn, part.rangeProbe);
      const attacks = rendered.filter((e) => e.bytes[0] === 144 && (rig.profile === 2 || e.bytes[1] >= 48));
      if (report) {
        report.notes += attacks.length;
        report.switches += rendered.filter((e) => e.bytes[0] === 144).length - attacks.length;
        report.automation += rendered.filter((e) => [176, 224].includes(e.bytes[0])).length;
        if (!attacks.length) report.warnings.push(where + " · Silent section.");
        else if (attacks[0].t >= (3840 * num) / den)
          report.warnings.push(where + " · At least one leading bar of silence.");
      }
      for (const e of rendered) events.push({ ...e, t: end + e.t });
    } catch (e) {
      throw Error(where + " · " + e.message);
    }
    end += part.end;
  }
  for (const { tick, bpm } of tempos) {
    if (!Number.isInteger(tick) || tick < 0 || !Number.isFinite(bpm) || bpm < 4 || bpm > 999)
      throw Error("Invalid MIDI tempo map.");
    if (tick >= end) continue;
    const u = Math.round(60000000 / bpm);
    events.push({ t: tick, order: 0, bytes: [255, 81, 3, u >> 16, (u >> 8) & 255, u & 255] });
  }
  const track = [];
  let last = 0;
  for (const e of events.sort((a, b) => a.t - b.t || a.order - b.order)) {
    track.push(...vlq(e.t - last), ...e.bytes);
    last = e.t;
  }
  track.push(...vlq(end - last), 255, 47, 0);
  const l = track.length;
  const data = new Uint8Array([
    77,
    84,
    104,
    100,
    0,
    0,
    0,
    6,
    0,
    0,
    0,
    1,
    3,
    192,
    77,
    84,
    114,
    107,
    l >>> 24,
    (l >> 16) & 255,
    (l >> 8) & 255,
    l & 255,
    ...track,
  ]);
  const audit = { events: [] };
  const read = parseMidiFile(data, audit);
  const channelEvents = events.filter((e) => e.bytes[0] !== 255);
  if (
    audit.end !== end ||
    read.format !== 0 ||
    read.tracks.length !== 1 ||
    audit.events.length !== channelEvents.length ||
    channelEvents.some(
      (e, i) => audit.events[i][0] !== e.t || e.bytes.some((byte, j) => audit.events[i][j + 1] !== byte),
    )
  )
    throw Error("Channel events or end marker differ after MIDI readback.");
  let boundary = 0;
  for (const [i, part] of parts.entries()) {
    const marker = read.markers[i],
      meter = read.meters[i];
    if (
      marker?.tick !== boundary ||
      marker.text !== part.name ||
      meter?.tick !== boundary ||
      meter.numerator + "/" + meter.denominator !== part.meter
    )
      throw Error(part.name + " · Incorrect marker or meter after readback.");
    boundary += part.end;
  }
  const actual = read.tracks[0].notes;
  const expected = events
    .filter((e) => e.bytes[0] === 144)
    .sort((a, b) => a.t - b.t || a.bytes[1] - b.bytes[1]);
  const starts = new Map();
  for (const e of events) {
    const [op, pitch] = e.bytes;
    if (op === 144) starts.set(pitch, e);
    if (op === 128) {
      const on = starts.get(pitch);
      if (!on) throw Error("Unexpected release at tick " + e.t);
      on.duration = e.t - on.t;
      starts.delete(pitch);
    }
  }
  if (
    read.endTick !== end ||
    read.sourcePpq !== 960 ||
    actual.length !== expected.length ||
    expected.some(
      (e, i) =>
        actual[i].tick !== e.t ||
        actual[i].pitch !== e.bytes[1] ||
        actual[i].velocity !== e.bytes[2] ||
        actual[i].duration !== e.duration ||
        actual[i].channel !== 0,
    )
  )
    throw Error("MIDI readback differs from the rendered performance.");
  return data;
}
function calibration(rig) {
  const labels = [
    "Range",
    "Open and mute",
    "Harmonics",
    "Slap and pop",
    "Dead notes",
    "Slide endings",
    "Slide entry",
    "Legato",
    "Vibrato and bend",
    "Fret position",
    "Loop and handoff",
  ];
  const groups = labels.map((name, i) => {
    const notes = Array.from({ length: i === 0 ? 24 : 8 }, (_, j) => {
      const fx = [
        "Open",
        j >= 2 && j < 6 ? "Muted" : "Open",
        j % 2 ? "Harmonic" : "Open",
        j % 4 === 1 ? "Slap" : j % 4 === 2 ? "Pop" : "Open",
        j % 2 ? "Dead" : "Open",
        j % 2 ? "Slide up" : "Slide down",
        j % 2 ? "Slide in" : "Open",
        j % 2 ? "Legato" : "Open",
        j % 4 === 1 ? "Vibrato" : j % 4 === 2 ? "Bend" : "Open",
        j % 2 ? "High fret" : "Open",
        j < 4 ? "Muted" : "Open",
      ][i];
      return {
        t: j * 960,
        d: i === 7 ? 955 : 830,
        // Calibration targets fixed input keys regardless of sounding-pitch offset.
        p: (i === 0 ? 48 + j : i === 2 ? 64 : [55, 57, 59, 57][j % 4]) - rig.offset,
        fx,
        v: i === 5 ? 50 + j * 10 : j < 4 ? 85 : 110,
      };
    });
    return {
      name: String(i + 1).padStart(2, "0") + " " + name,
      rangeProbe: i === 0,
      meter: "4/4",
      notes,
      end: notes.length * 960,
    };
  });
  return groups;
}

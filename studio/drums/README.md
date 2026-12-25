# Drumforge 2.0.0

A standalone, browser-based drum arrangement and MIDI generator. It has no install step, server, or external dependencies.

## Run it

In AstroStudio on macOS, use **Drum Forge.command** in the project root for disk autosave across browser and checkout changes. See [backup and recovery](../../DEVELOPMENT.md#forge-autosave).

For standalone use, open index.html in Chrome, Edge, Firefox, or Safari. The current arrangement autosaves in that browser's local storage. Use **Save project** or **Save editable project (.json)** to keep a portable copy.

## Studio 2.0

Open [Studio 2.0](studio/Drumforge-2.0.0.html) for the draggable timeline, piano roll, velocity and timing controls, 16 bar patterns, album drummer and Ableton ZIP export. The original [1.9.1 build](studio/Drumforge-1.9.1.html) remains available to retrieve local drafts. Save a project JSON there before switching files.

Try the 64-bar Las Mareas performance with [Open Kit](studio/examples/Las-Mareas-open-Ableton.zip) or [Tight Kit](studio/examples/Las-Mareas-tight-Ableton.zip). Each includes a full song, aligned MIDI parts, clips, an editable project and a Kontakt calibration checklist. The assignments follow the NI manual. Confirm them with your loaded instrument.

## Studio and Arranger

[Studio](studio/Drumforge-2.0.0.html) includes Astropolaris Live Room, drummer identity, expression, playability checks, A/B takes, song composition, a pattern library, MIDI analysis and kit calibration. See the [Studio guide](studio/README.md) for examples and controls.

[Arranger](index.html#arranger) keeps the original song forms, grooves, guide tracks, personas and mixed meters. Open Studio from the top bar. Screens narrower than 760 CSS pixels start in Studio. Choose **Setup → Arranger** to switch back on a phone.

### Take a 4/4 arrangement into Studio

1. In Arranger, choose **Save project**. Keep this JSON for editing the original arrangement.
2. In Studio, save any current work, then choose **Open project JSON** in Setup. Select the Arranger file.
3. Select a section and choose **Unlock section** before reviewing a Live Room take.

Studio imports a separate performance copy of a version 4 Arranger file. It renders the notes, timing, guide influence and manual edits with the Arranger engine. The original personas and guide track remain editable in Arranger. Studio uses its own section types and closest available style for future regeneration. Studio JSON reopens in Studio only. Each editor keeps its own draft.

Studio supports 4/4, 40–240 BPM, up to 64 sections and up to 64 bars per section. Use Arranger for other meters.

## Arranger features

- Offers 27 song-form presets and keeps song structure separate from the groove style, so forms and grooves can be mixed freely.
- Includes 28 groove styles across rock, funk and soul, R&B, jazz, blues, country, Latin, electronic, hip-hop, and metal.
- Provides a searchable preset library with filters for song forms, groove styles, drummer personas, fills, artist references, and personal presets. Preview a four-bar groove or fill before applying it.
- Offers five selectable tom and snare fill palettes plus an automatic mode that varies fills across the arrangement.
- Saves reusable song and artist references, including arrangement sections and manual step edits, in a device-level library. Import or export the personal library as JSON.
- Supports 3/4, 4/4, 5/4, 6/8, 7/8, 9/8, 11/8, and 12/8, with selectable beat groupings such as 2+2+3 in 7/8.
- Sets a project default meter and per-section meter overrides; MIDI exports include time-signature changes and exact mixed-meter bar lengths.
- Develops eight-bar phrases from a kick/snare motif through echo, development, turnaround, restatement, peak, and cadence roles.
- Edits section type, length, energy, ordering, and transition fills.
- Edits one bar at a time on a meter-aware 64th-note grid: 64 steps in 4/4, 56 in 7/8, and a matching count for each meter. Click and drag to paint hits or erase them across a bar. Bar-specific hits can be placed at any subdivision and shaped with ghost, normal, accent, or custom 1–127 velocity; the selected four-bar phrase can be previewed.
- Imports Standard MIDI Files in format 0 or 1 using musical PPQ timing. Select a note track and have the drums follow its accents or answer its attacks; imported markers and meter changes seed the arrangement.
- Keeps an editable roster of drummer personas inside each project. Assign each persona a musical style and playing feel, choose a project default, or override the drummer section by section. Every persona is marked as a virtuoso and gets the engine's finer subdivisions and expanded phrase options.
- Includes seven ready-made drummer personas with distinct style/feel pairings and musical character notes. Add a preset to the project as its default drummer, then customize it or create additional personas.
- Offers four drummer feels and explicit instrument-to-pitch maps for General MIDI, a GM-compatible Maschine Group, and the Abbey Road 70s GM preset.
- Adds deterministic variation to hats, snare ghosts, accents, and fills across repeated bars. Progressive-rock phrases use driving 16th-note hats, extra 16th-note snare ghosts, and occasional 32nd-note hat bursts and snare flams. A 0–100 fill intensity control sets how busy turnarounds become; section energy still shapes them.
- Previews the full arrangement, any individual section, or the selected four-bar phrase with synthesized drums. Phrase preview can loop continuously and stop from the preview button.
- Exports a full-song MIDI, a selected section, or a ZIP with each section and the project JSON.
- Uses General MIDI drum notes on channel 10 at 960 PPQ.

MIDI output uses a rule-based groove engine with bar variation and energy-aware transition fills. The drum preview is synthesized and is not a sample library. The Maschine map expects a Group/kit configured for GM-compatible pitches; Maschine Groups can use different pitch layouts.

Bundled song-form data lives in `drumforge-presets.js`, separate from the arranger UI and groove engine. Personal library presets are stored locally in the browser under a separate key from the current project.

| Instrument | GM note |
| --- | ---: |
| Kick | 36 |
| Cross-stick | 37 |
| Snare | 38 |
| Closed hat | 42 |
| Low tom | 45 |
| Open hat | 46 |
| Mid tom | 47 |
| Crash | 49 |
| High tom | 50 |
| Ride | 51 |

## Build and test

The generated Studio HTML is checked in and works offline. Edit the modules under `studio/src` and run `npm run build` to refresh it. The build also embeds the shared `drumforge-core.js`.

Run `npm test` to rebuild, test the transfer between editors and run the Studio regression suites. Browser checks are optional and use Playwright. Run `npm install --no-save --package-lock=false playwright`, `npx playwright install chromium webkit` and `npm run test:browser` from the repository root.

### Arranger regression checks

Run `npm test` to check MIDI headers, tempo and meter metadata, channel 10 drum notes, section markers, exact bar lengths in simple and mixed meters, guide-track follow/answer timing, MIDI format-1 parsing with running status and PPQ scaling, per-bar velocity edits and MIDI output, grouped backbeats, phrase motif development, repeat variation, transition fills, fill-intensity response, drummer profiles, and every instrument pitch in each map.

### Check hi-hat decay against a reference

After **Check full song**, compare the rendered kit with the isolated reference in the local audio environment. Use MIDI with a dedicated hat track and tempo map. Both WAVs must start at MIDI zero and cover the same duration. Verify the first attack by ear before comparing. The command reads the recordings locally and writes CSV to standard output.

```sh
.venv/bin/python studio/drums/hat_decay.py band.mid reference.wav kit.wav --lane Hi-Hat
```

The report checks repeated pitches as well as switches. It compares 6.4–15.5 kHz levels 70–145 and 240–320 ms after each stroke relative to its first 60 ms. A drop of 4 dB followed by a recovery of at least 4 dB flags a dip. A tail difference of 5 dB flags a short or long release. These are listening cues. Quiet passages, nearby strokes and crash wash can distort the measurement. Other-hit warnings depend on the other MIDI tracks being included.

Listen through the next downbeat. For tight repeating figures, audition a smaller volume change before opening the hat further. For a rising wash, try holding the opening through the last stroke. Mirror articulation edits on room triggers, preserve the original attacks and recheck in the mix. Compare unchanged hits across renders to estimate sample variation.

### Recheck local hat edits

Run the decay check twice with identical MIDI, reference and render settings. Supply all edited stroke times in clip-relative milliseconds, including any edits outside the listening excerpt.

```sh
.venv/bin/python studio/drums/hat_recheck.py before.csv after.csv 1500 2250
```

The report compares mean absolute body and tail error relative to attack. It uses the median absolute score change on unedited, unflagged control strokes as a rough indication of render variation. This is a listening aid. A snare or kick can affect both measurements. Check the lead-in and following hit at matched loudness, then listen under the vocal. When the attack already lands correctly, try editing only the hat volume between adjacent attacks and keep the MIDI fixed.

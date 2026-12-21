# AstroStudio • Bridge pilot on Mac

Goal — compare an eight-bar Prime Bass part with a Suno idea and keep the version that gives the singer the strongest entrance. The software runs locally. Skydive operates the Mac with you. There is no automatic upload, scraping, generation, billing check, Live API or audio transcription in this CLI.

## Install from the bundle

In a clean Ableton Producer checkout based on dev 7eb36612c8af34b651d2393d6cfe23fa55123096, run these commands from the project root. Adjust the extracted directory if needed. Stop if the patch check fails. Skip the patch commands if already installed.

```sh
git status --short
git apply --check "$HOME/Downloads/AstroStudio-Bridge/bridge.patch" &&
  git apply "$HOME/Downloads/AstroStudio-Bridge/bridge.patch"
make audio-setup
make -k check
```

Node 20+, Python with the project's pinned audio packages and mido 1.3.3. The legacy suite uses the separate midi_drummer checkout or DRUMFORGE_CORE. Bridge itself uses no Forge runtime. For the focused checks use make audio-test and node --test studio/bridge.test.mjs after setup.

## Start a session

The bundle includes a MIDI sketch. Alternatively generate a fresh copy with the first command below. The destination must be new. The shell function runs the guided workflow from the repository root. Recreate the function when you open another terminal.

```sh
.venv/bin/python studio/bridge_sketch.py "$HOME/Music/BridgeSketch01"
astro_bridge_pilot() { python3 studio/bridge_pilot.py bridge-bass-01 "$@"; }
```

**Skydive card 1 • Local setup**

> Work in a new local Live Set. Preserve my open project and system volume. Use 110 BPM, D minor, 4/4, from 1.1.1 to 9.1.1 exclusive. Place the three MIDI files at bar one. Verify the GM kick 36, snare 38 and closed hat 42 against the current Abbey Road 70s map. Use a clean guitar sound for the chord guide or let me play it. Put bass-control on Prime Bass Melody. Check the octave and the rest at 8.4.1. Export just guitar and drums to separate 48 kHz WAVs with the same eight-bar range, no tail, no normalization, no bass, no click. Keep the control local. Do not open Bridge.

The guide chord cycle is Dm9, Bbmaj7, F, Cadd9 twice. These are editable sketches. The three files have no bundled Kontakt sounds or keyswitch mapping. Type absolute file paths without shell quotes in the prompts.

```sh
astro_bridge_pilot preview
astro_bridge_pilot init
astro_bridge_pilot sheet
```

Preview validates the files without creating a trial. Init stores snapshots in the private revision store and prints their folder. Confirm original guides only if they are cleared for this use. Do not open the private store itself as a Bridge project. Copy just guitar.wav and drums.wav from the first revision into an entirely separate empty Live project called bridge-bass-01. Check external media and the absence of recordings, other Sets and unused audio. Opening in Bridge uploads the project and its audio. A muted track is still present.

**Skydive card 2 • One submission**

> Read the sheet for A. Check that the Set is bridge-bass-01 and only the two approved guides are referenced. Verify the loop, tempo and empty audio track bass-A. Stop on any discrepancy. Confirm the current cost and remaining allowance with me. Reserve the attempt before submitting. When authorised, choose bass, paste the exact prompt and generate once. Check the returned track, length and spend. If the result is uncertain, mark it unknown and check Downloads before doing anything else.

```sh
astro_bridge_pilot reserve
astro_bridge_pilot receipt
astro_bridge_pilot resume
astro_bridge_pilot import
```

Each line is a separate operation. Run receipt after the actual submission. An unknown result holds the reservation. Reconcile it with another receipt using the same letter. Report the actual charge even on failure. Reservations are local bookkeeping and cannot limit activity in Suno itself. A, B and C are single-use per trial. Replace the clean project context between generations, preserving every return separately. Never use a new trial to retry an unresolved charge.

## Import and compare

Keep native originals. If needed, use Live to export an aligned 48 kHz PCM or float working copy without normalisation. The tool requires mono or stereo, 837818 frames plus the declared tail, under 128 MiB per input. An off-by-one export needs checking at the boundary. Origin 0 is an operator declaration. Check actual sync by ear and visually. Supply a unique lowercase ID per asset.

| Import kind | Example ID | Source | Purpose |
|---|---|---|---|
| control | local | no parent | Original Prime Bass WAV |
| take | sun-a | A | Returned WAV or aligned working copy |
| raw | raw-a | sun-a | Live transcription MIDI |
| corrected | clean-a | raw-a | Corrected pitched MIDI |
| performance | play-a | clean-a | Patch-specific MIDI |
| print | print-a | play-a | Rendered performance WAV |

**Skydive card 3 • Rebuild**

> In the local comparison Set duplicate the selected bass take and use Convert Melody to New MIDI Track. Preserve the first MIDI export. Check overtones, slides, false notes and the pickup against the original. Keep intentional timing. Export corrected and Prime Bass performance clips separately from the shared origin. Verify sounding octave, note lengths and the last beat. Print with the same patch, gain and effects as the local control.

Run import once per row. Full edits span 0 through 30720 exclusive. For an ending revision import another corrected or performance file with the previous matching stage as parent and 23040 through 30720 as the allowed range. The worker checks events at 960 PPQ, including notes crossing boundaries. Trim notes after tick 29760 before importing corrected or performance MIDI. Keep keyswitches within the playable window. Verify sustain, pitch bend reset, patch mapping, track delays and releases in Live. The CLI stores the submitted MIDI bytes unchanged.

```sh
astro_bridge_pilot audition
astro_bridge_pilot resume
astro_bridge_pilot decide
astro_bridge_pilot library
```

Enter local print-a for the first comparison, then sun-a print-a for the second. Each new audition creates a fresh randomized ballot. Place the numbered WAVs on separate tracks, apply each displayed gain in dB manually and play one at a time against the same backing. Matching uses the musical window and attenuation only. Files are unmodified. Use choice 0 for none. Simulation decisions do not change the artist selection. Decisions store a region, not a destructive audio comp. The library returns the current selected asset for this trial and points to MIDI for a print. Use separate trial IDs per section. No automatic Forge project edits.

Run restore with an earlier artist decision revision to recall it without rewinding credits. Run verify to record observed dry-run, reopen, forge or blocked results. Check actual playback, missing media, first attack, bar 5, final rest, routing and guide exclusion after reopening. Manual reports are not independent proof.

## Integration notes

The lower-level interface is node studio.mjs bridge TRIAL ACTION [input.json]. Use a label instead of a file for sheet. The Python helper shows the exact fields. The parentHash returned on resume is the expected parent for the next write. The separate Bridge store under ~/.astrostudio/sessions/bridge-TRIAL retains immutable generations. Never edit manifests or use a real local-only request as an external brief. Other instruments require a fresh brief with the correct targetRole, approved guide hashes and three explicit prompts. The interactive wizard is intentionally specific to the bass pilot.

For a manual regression pass, deliberately change window focus, set a wrong loop, select an occupied track, simulate a lost response and reopen a saved comparison. Stop before Generate during simulations. Verify refusal or recovery and record the actual result. The operator supplies these observations. Software tests cannot see the Mac.

## Listening engine • First development pass

Run make audio-setup once. All processing is local. No new dependencies. For a saved trial, finish any blind ballot first. List audio IDs with resume, then supply one to four IDs separated by commas. The example assumes the local control and performance print in the table above.

```sh
node studio.mjs bridge bridge-bass-01 resume
node studio.mjs bridge bridge-bass-01 analyse local,print-a > "$HOME/Music/bass-check.json" &&
  .venv/bin/python workers/audio/listening_report.py < "$HOME/Music/bass-check.json" > "$HOME/Music/bass-check.html" &&
  open "$HOME/Music/bass-check.html"
```

Use fresh filenames to preserve earlier reports. For terminal output the guided helper also accepts analyse. Analysis verifies the saved media and reads the exact musical window. Declared release tails remain in the assets. Each bar starts at the nearest frame from the shared origin. A final rest louder than 20 dB below the passage RMS triggers a listening cue. Check whether the sound is intentional. The rule is a heuristic.

For ordinary WAV exports with matching frame count, sample rate and alignment, run the standalone worker from the repository root. Replace the example paths.

```sh
.venv/bin/python workers/audio/listening.py "$HOME/Music/first.wav" "$HOME/Music/second.wav" > "$HOME/Music/compare.json" &&
  .venv/bin/python workers/audio/listening_report.py < "$HOME/Music/compare.json" > "$HOME/Music/compare.html"
```

Standalone inputs are mono or stereo RIFF WAV up to 128 MiB each at 44.1, 48, 88.2 or 96 kHz. Whole files are measured unless --window FRAMES BPM BARS REST_TICK is provided for a fixed 4/4, 960 PPQ excerpt. Files are listed in argument order. Verify the same downbeat by ear. Matching duration alone cannot establish alignment.

The JSON contains full-file SHA-256, measured frame count, integrated LUFS, sample and estimated 4× oversampled peaks, crest, DC, channel correlation, mono fold-down change, and energy shares from Welch spectra. The peak estimate is for screening only. Matching offsets attenuate to the quietest input. They apply to manual comparison and do not override existing blind ballot gains. No gain or EQ is written. Band differences are percentage points relative to the first take. Short or gated passages may have no reliable LUFS and cannot be auto-matched.

For the first Mac trial, compare the local Prime Bass control and reconstructed take with identical patch and processing. Sing the pickup at 8.4.1 and repeat in mono. Record the artistic choice separately. The engine cannot certify stem quality, infer bleed, or decide which line serves the song.

## Instrument relationships

Use pair mode for two parts playing together. Export separate stems starting at the same point, with mix balances preserved. Disable normalization and verify the first transient. Inspect named takes only after a blind ballot closes.

```sh
node studio.mjs bridge bridge-bass-01 pair print-a > pair.json &&
  .venv/bin/python workers/audio/listening_report.py < pair.json > pair.html &&
  open pair.html
```

The pilot also offers pair. It finds the locked drum guide for a bass performance, or uses guitar and vocal in a compatible brief. The drum guide can contain cymbals, toms and snare, so the engine does not infer isolated kick attacks from it. Use standalone kick-bass for a dedicated kick WAV followed by bass. For guitar-vocal, pass the guitar first. Use fresh output paths.

```sh
.venv/bin/python workers/audio/listening.py --pair kick-bass --window 837818 110 8 29760 Kick.wav Bass.wav > groove.json
.venv/bin/python workers/audio/listening_report.py < groove.json > groove.html
.venv/bin/python workers/audio/listening.py --pair guitar-vocal Guitar.wav Vocal.wav > phrases.json
```

The example window is eight bars at 110 BPM, 48 kHz, 4/4. Omit the window for equal-length standalone exports without a known tempo. The four values are musical frames, BPM, bars and the first tick of the intended final rest. Use the end tick if there is no rest. Pair mode never matches gain.

Review cues use 80 ms Hann windows every 20 ms within each bar. Search 35–180 Hz for rhythm parts and 1–5 kHz for guitar and vocal. Each bin contributes twice the smaller channel-averaged power divided by the combined power summed across the band. Bar values pool numerator and denominator before division. Windows below the energy floor are excluded. At most five strong windows above the 35% review threshold are shown, spaced at least half a second apart. Shared energy may be musically desirable. Check in context before changing a sound.

For isolated kick and bass, positive offsets mean the bass follows the kick. Rises in 5 ms RMS bins are paired nearest first within 100 ms. Each attack can match once. At least three pairs are needed to report median and median absolute deviation. Legato, ghost notes and soft attacks may be missed. Timing is a screening aid, never an instruction to quantise. This version applies no correction and stores no musical preference.

## Local production tools

See [PRODUCER_WORKFLOW.md](PRODUCER_WORKFLOW.md) for the reconstruction, arrangement, calibration, library, review and mixing commands. When importing a separately aligned working print, provide the optional original native WAV path to preserve it with its own checksum. The aligned print must still pass the 48 kHz clock check. The native return accepts PCM/float WAV at 44.1, 48, 88.2 or 96 kHz. Its relationship to the working print is operator-declared.

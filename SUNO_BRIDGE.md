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

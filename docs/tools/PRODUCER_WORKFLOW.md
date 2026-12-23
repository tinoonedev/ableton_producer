# AstroStudio • Local production session

For the song workflow, studio template, sound checks and decision log, start with the [AstroPolaris production guide](../production/ASTROPOLARIS_PRODUCTION_GUIDE.md). The commands below cover the local production tools.

Run from the root of ableton_producer with Node 20+ and Python 3.12. See DEVELOPMENT.md for the bundled Forge tools. Start with original material. All examples below operate on local files. Generating real audio through Bridge remains an observed Mac operation.

## Start a production

Run `scripts/song <song-id> --handoff` before a Live session. Verify the linked reference, drum lanes and Abbey Road overhead and room balance. Use `scripts/song <song-id>` for full recall and follow [Hybrid](../production/HYBRID.md). Use the rehearsal engine inside the song manager to keep selection, map, scores, MIDI and handoff checks together.

After checking likes, run the [reconstruction action](../production/HYBRID.md#automated-reference-reconstruction) before mapping. Use the generated Live Set and map draft as proposals.

## Standalone synthetic exercises

Every song requires [Bridge and Skydive](../production/ABLETON_PRODUCTION_PLAYBOOK.md#bridge-and-skydive) after the form plan. Use these local tools to prepare material and check results. Track the actual Bridge generation and Skydive comparison in the song log.

Use a new output folder each time. The commands create editable MIDI and offline review pages. Select a variation and bring matching files into Live together at 1.1.1.

```sh
make audio-setup
make doctor
make -k check
astro_producer() { .venv/bin/python workers/audio/producer.py "$@"; }
session="$HOME/Music/AstroStudio/Session-01"
astro_producer arrange studio/producer-example.json --out "$session/Band"
astro_producer probe --out "$session/Probe"
astro_producer hub "$session"
open "$session/Studio.html"
```

Run hub after generating the desired packs. It indexes direct child folders with a report and an index. To refresh, rename the old Studio.html first. Keep private trial outputs outside Git. The reports may contain paths, source hashes, descriptions and artist decisions.

The supplied example has 32 bars at 110 BPM and cycles through intro, verse, chorus, break and return. Power-chord guitar guides leave the vocal spans open. Drum notes use GM conventions. The band can keep playing beneath a vocal span. Protected rests silence all generated parts. All sections use 4/4, 960 ticks per quarter, and positions local to the section. Clip starts are inclusive and ends exclusive.

- Edit a copy of the example to change the energy, bar roots, arrangement, active roles and space for the voice. Bass roots are MIDI pitch numbers. Use unique lowercase section IDs, 1–16 bars each.
- Add a section field such as `"locked":{"drums":"my-kit.mid"}` to supply a neutral note-only MIDI part relative to the plan. The generator preserves the note events, normalized to 960 PPQ, and the bass follows notes 35 and 36. Conflicting rests fail. Input controller data requires manual handling. Locked MIDI is re-encoded, so keep the original file.
- Tight follows kicks. Hold extends the first note. Answer uses delayed entries. Guitar placement responds to the bass. The heuristics propose parts. They do not simulate a human audition.
- Each section also produces an editable band rehearsal request. For a fresh ID, run `node studio.mjs band verse-demo --request "$session/Band/verse-rehearsal.json"`. Verify in Live. Generated exchange lines are arrangement instructions.
- Check the two probe clips separately at 90 BPM. Verify patch octave, playable range, attacks, velocity, routing and release. No Kontakt product, audio samples, or preset configuration is bundled.

## Rebuild a bass or drum take

For an existing trial, use the commands in the [Suno Bridge guide](SUNO_BRIDGE.md). The guided operation `python3 studio/bridge_pilot.py bridge-bass-01 rebuild` takes a new ID and an existing take or raw MIDI ID. Inspect the new revision's review JSON, raw MIDI and corrected MIDI. A raw MIDI source remains in its parent revision. No approval is recorded. To make an editable neutral bass project, run the same helper with bassforge and supply the corrected ID and actual chord sequence. The adapter requires the bundled Forge projects, 1–32 bars, one chord per bar, MIDI channel one and notes 28–60. It verifies pitches, timing, lengths and velocities on reload before saving.

For independent files, substitute real file paths and the correct tempo. The final rest is a length in ticks. Tail is a length in frames.

```sh
astro_producer rebuild bass Bass.wav --bpm 110 --bars 8 --rest 960 --out "$session/Bass"
astro_producer rebuild drums Live-Drums.mid --bpm 110 --bars 8 --rest 960 --out "$session/Kit"
```

Provide mono or stereo PCM/float WAV at 44.1, 48, 88.2 or 96 kHz with the exact musical length, plus --tail if needed. Input limit is 128 MiB per file. A note-only single-channel MIDI clip is an alternative. Preserve expressive source files. The worker refuses controller-rich input instead of discarding bends or CC data. Bass estimation uses periodicity and a 10 ms step. Repeated legato notes, slides, distortion and bleed can confuse it. Drum estimation chooses one of kick, snare or closed hat per transient. Use Live or manual MIDI when hits coincide or toms and cymbals matter. Compare every proposal with the source.

Only use --mapping with a locally checked JSON profile. Set verified to true after testing. Bass fields are role, patch, verified, transpose, low and high. Transpose is the signed semitone correction, low and high bound destination note numbers. For drums, replace those three numeric fields with a map object keyed by GM note strings and valued by tested patch note numbers. No switches are invented. Validate slides, choke groups and other techniques on the Mac. Mapped output remains separate. Universal bass MIDI must not be treated as a calibrated Prime Bass performance.

## Memory and instrument search

```sh
astro_producer scan "/path/to/your/instrument/folder"
astro_producer search "piano"
astro_producer annotate my-checked-profile.json
astro_producer remember decision.json
astro_producer recall --song song-one
astro_producer adopt bridge-bass-01 "feel:hold"
astro_producer library --song song-one --query piano --trials bridge-bass-01 --out "$session/Library"
```

Scan reads filenames only for NKI, NKM, NKSF, NKSR, ADG and ADV. For annotation include file and tags, e.g. an array of words describing tone. Add patch, controller assignments, preview location or calibration observations as needed. Missing patches remain searchable and are marked unavailable. The SQLite file defaults to ~/.astrostudio/producer/producer.sqlite. Specify --home before the command for a different private directory.

A decision looks like this. Replace the example with an actual decision before running remember.

```json
{"actor":"artist","song":"song-one","section":"verse","role":"bass","scope":"song","idea":"feel:hold","vote":"keep","reason":"Leaves space for the singer","revision":"r02"}
```

Choices are keep, reject, revise, none and withdraw. Use a new revision for each change. Only explicit artist decisions enter memory. A broader genre or band decision requires adopt set to true, with genre also supplied for genre scope. Experiment and technical notes remain in history. The adopt command copies a selected Bridge choice under that trial's ID with its evidence and song scope.

Use arrange with --song and optional --genre. Try-first hints rank exact feel:tight, feel:hold and feel:answer tags with weights of 4 for the song section, 2 for the genre and 1 for the band. Rejections subtract the same weight. Ties make no recommendation. No alternative is removed. This is explicit preference scoring, without model training.

## Mixing and sequencing

```sh
astro_producer mix kick-bass Kick.wav Bass.wav --out "$session/Mix"
astro_producer mix guitar-vocal Guitar.wav Vocal.wav --cut -1.5 --q 1 --out "$session/Voice"
astro_producer album First.wav Second.wav Third.wav --out "$session/Album"
```

Export aligned stems at the actual mix balance. Pair order matters. The mix tool auditions one subtractive EQ bell on the bass or guitar at the strongest shared window. Use drums-bass for a full kit. It stops if no strong shared window exists. It preserves originals, prints equal-length comparison sums, adjusts playback levels, checks the rendered loudness difference within 0.25 LU and requires at least 1 dB estimated peak headroom. HTML randomizes the presentation on load. The A/B control seeks to the current time, with possible buffering. It is not sample-accurate switching. Compare in the real arrangement before making any change.

Album reports preserve the requested order and compare integrated levels, spectral shares and crest. They flag changes above 2 LU for review. No songs are normalized automatically. The 4× peak estimate is a screening check. The reports cannot establish perceived quality, detect every AI artifact or certify a release master.

## Remaining listening checks

Use two contrasting original excerpts, one sparse and one dense. Time manual entry versus reconstruction. Check the quietest hits, isolated bass, final beat, phase in mono, blind choice, offline recovery, and reopen with the actual Kontakt patches. Record the result through the Bridge verify action. Keep the source, reject unusable takes and preserve the singer's decision. Software tests cannot sign off on this listening session.

## Live room and rhythm comparisons

In the exported comparison pack, open Studio.html after unzipping. Each of the three proposals covers 96 bars at 104 BPM in 4/4. The pages describe MIDI edits. Sound comes from your instruments in Live.

1. In a copy of the Live set, start with A-Pulso. Place Originals/A-Pulso/Kit-Tight.mid and Bass-sounding.mid at 1.1.1. Use the individual guide tracks for context if needed. Parts.mid overlaps those tracks.
2. Duplicate the drum and bass tracks with identical devices and levels. Replace their clips with A-Pulso/Kit.mid and Bass.mid. Only one pair should play at a time. Leave quantization off. Check the Abbey Road 70s mapping for hat notes 42, 68 and 76.
3. For Prime Bass Melody, substitute Prime-Bass-candidate.mid and Prime-candidate.mid for the two sounding bass clips. These candidates send notes two octaves higher. With Octave Down off, verify a sustained note against the intended sounding pitch before playback. Avoid stacking both bass versions.
4. Loop bars 21–32. Listen through the break at bar 24 into the first chorus. Does the bass release leave enough space? Do the ghost notes add movement without taking attention from the melody? Switch drums alone, then bass alone, then both. Keep the same kit while comparing performances.
5. Repeat with B-Contratiempo and C-Umbral. Sticking.json and Fingering.json show proposed physical movements. The original files remain separate.

### Optional local audio tests

The commands below require the patched producer repository and its existing Python environment. Run from the repository root with fresh output folders. Replace the WAV paths with your own. Each export must start at 1.1.1, at the same sample rate and constant tempo in 4/4. Preserve tails and relative levels. Disable normalization. Use aligned dry stems for room and balance. Open index.html in each output folder.

    .venv/bin/python workers/audio/producer.py pocket A-Pulso --out ~/Music/Pulso-revision
    .venv/bin/python workers/audio/producer.py compare "07.wav" "08.wav" --out ~/Music/Palier-AB
    .venv/bin/python workers/audio/producer.py room Close.wav Overheads.wav Room.wav --bpm 104 --span 21 32 --out ~/Music/Pulso-room
    .venv/bin/python workers/audio/producer.py balance Kick.wav Bass.wav Guitar.wav Vocal.wav --bpm 104 --span 21 32 --out ~/Music/Pulso-balance

For La luz del palier, export 07 Final Tight and 08 Live Room through bar 66 or later. The comparison defaults to 120 BPM and bars 10–15 and 63–66 inclusive. Save your listening notes before revealing the order. These mixes differ in processing too. To isolate the room sound, use the room command with three separate mic buses from one performance. It compares close plus overheads against the same blend with the room return, high-passed at 75 Hz. The balance report flags bars for listening. It cannot determine which mix you prefer.

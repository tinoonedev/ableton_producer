# Keys Forge

Open **Keys Forge.command** on the Mac to rebuild and launch the offline editor. The launcher autosaves the sketch, catalogue, ensemble and shelf on this Mac. [Band library](../../DEVELOPMENT.md#shared-band-library) shares the visible workspace. Opening the generated HTML directly skips these features. Try the four-bar intro, then switch variation to B. Does the earlier entrance leave the singer enough room? The synthetic example follows the top line in [PIANO.md](PIANO.md). Open a rhythm Forge JSON chart to use its tempo, section lengths, energy and chord cycles. Sections without a mode start on piano. Work on a copy and save a new project JSON before closing.

## Ensemble · arrange the keyboards

Open **Keys Forge.command** and select **Ensemble**. The two workspaces have separate projects. **Copy sketch** replaces the arrangement with a copy of the current sketch, retains the shelf, freezes the sounding notes, and adds a muted Rhodes per section. Undo reverses this. **Save arrangement** writes a separate `ensemble-1` JSON file. Export both workspaces for a portable backup. Load each file in its own tab.

### Try the included example

1. In **intro**, play the section. The Rhodes holds F5 for three chords, then drops to E5. Mute the texture and decide whether the change is easier to hear.
2. Select **turn**. The first 7/8 bar splits four eighths of Gm9 and three of A7b9. The second bar holds Dm9. Compare the repeating rhythm against the Monark line with the last motif pitch omitted.
3. Choose **Session player** to hear three proposals in context. A replaces the selected part temporarily with two supporting notes. B follows vocal endings when present. C leaves gaps or drops out entirely. Adding one creates a new muted fixed layer. Original layers remain intact. Preview ignores solo flags while honouring other layers' mutes.
4. Choose **Character** to add a generated layer with a different playing style. **New take** varies timing and dynamics on that layer. A fixed take or an exact source transfer may sound unchanged. Freeze before reordering or deleting earlier sections or layers because position contributes to the seed.

### Clock and performance

- Use 40–240 quarter BPM, 960 PPQ and up to 256 bars. Each section has one meter. Use numerators 1–16 and denominators 4, 8 or 16. Final rest is in ticks within the last section. Separate bars with `|` and chords within a bar with spaces. Durations are relative weights such as `Dm9@4 G13@3 | Bbmaj7/F`. Chord cycles repeat.
- The shared parser adds 6, m6, 9, m9, maj9, 11, m11, maj11, 13, m13, maj13, 7sus4, 7alt, 7b9, 7#9, 7#5, 7b5, maj7#11, m7b5 and dim7. Parentheses around alterations are optional. Enter borrowed chords directly. The key label does not constrain them.
- Top notes set the upper chord voice in MIDI pitches 48–96 before octave shift. They can be non-chord tones. Motif and single-line modes use their own pitches. Left hand adds a bass attack and the optional fifth pickup. The JSON layer field `pedalNote` fixes the left-hand pitch from 24 to 60. The hand model approximates reach and release. Verify fingering, pedal and patch response by ear.
- Use the shared motif across sections. Fragment and omit leave space in the original cycle. Poly spaces the requested pulses across four quarter notes. Phase offsets successive eighths by 13 ticks modulo 240. Euclidean distributes pulses across a repeating cycle of eighth notes. Chord boundaries trim releases.
- Each section supports 15 layers. Keep the same slot and sound name to join sections on a multitrack MIDI track. **Layer MIDI** exports the selected section with leading and trailing silence on the full song timeline, even when muted. **Multitrack MIDI** honours section mute and solo. A muted solo still suppresses other layers. Overlap warnings count simultaneous identical pitches, without patch decay or spectral analysis.
- **Keep edited notes** freezes section-relative rows. **Unfreeze** resumes generation. **Restore original** recalls the first preserved notes and sound once the original chart and length match. Automation stays separately editable. CC rows use tick, controller and value. Pitch bend uses `bend` and −8192 to 8191. Channel pressure uses `pressure` and 0–127. At the playable end, bend centres, volume and expression return to 127, and other used controllers return to zero. Use a dedicated route. Dry previews ignore automation.

### Band, Scaler and reusable performances

Import a separate notes-only MIDI file per role for the current section. Match meter, origin and duration. MIDI time is scaled to 960 PPQ and played at project tempo. The context stays silent. Lock follows drum and bass onsets. Interlock moves attacks away from drum, bass and guitar attacks. Answer plays after vocal releases. Withdraw trims sounding notes at vocal boundaries. Counterpoint uses contrary register movement. Pink spans mark supplied vocal notes. Use a phrase-length note to protect an entire line. These are MIDI rules, with no audio transcription.

For a Scaler source, import MIDI or use the active Sketch section. Groove preserves input timing and velocity while mapping pitches to nearby chord tones. Rhythm and dynamics apply grouped attacks to the current voicing, with dynamics retaining the first velocity. Contour regenerates velocities. Simplify thins attacks and develop adds short answers. Adaptations may merge pitches and shorten notes at chord changes. Keep the original file. The shelf stores copies of notes, automation, instrument, section, harmony, meter, tempo, tags and stars. **Add exact** requires matching chart, meter and length. **Adapt rhythm** permits changed chords. A rating never constitutes singer approval.

### Live and private exports

Use a dedicated monitored instrument and an already configured virtual MIDI bus on channel 1. **List MIDI outputs** requests Web MIDI access only on demand. Select a bus explicitly and play the selected layer. No automatic port selection, recording, patch loading or Live Set modification occurs. If unavailable, import MIDI into the working Set. Verify adjacent pitches, patch sequencing, note releases, expression and saved recall. Compare two or three aligned WAV returns in the browser. Playback uses whole-file RMS with attenuation only and a 0.89 sample-peak ceiling. This is a quick comparison, separate from the studio loudness review. The WAV files stay local and are not embedded in project JSON.

The existing keys CLI accepts an Ensemble request. It saves the project, absolute event data, multitrack MIDI and separate active section-layer files in the private revision store. Optional audio is a dry guide up to 256 quarter notes. Ensemble creates no Bridge request. Preserve the original revision and supply its hash as parent for edits.

## Sketch & Scaler · writing a part

Sketch plays one keyboard role per section. Use Ensemble for simultaneous layers. The A/B switch changes generated gestures. **Keep this bar** replaces a bar with exact note rows, including an empty bar for silence. **Use generated** restores the pattern. The final rest trims ordinary manual edits on output. Scaler takes that would be clipped are rejected. The key label is descriptive. Change chords to change harmony. Set the role before choosing a custom instrument.

| Role | Starting sound | What to try |
| --- | --- | --- |
| piano | Alicia’s Keys | Delay the rolled chord to beat two so the lyric lands first. |
| rhythm | Alicia’s Keys | Keep short syncopations between guitar accents. |
| organ | Vintage Organs | Let a sustained upper voice connect two clipped guitar phrases. |
| arp | Massive | Repeat a broken chord with an accent every three eighths. Disable patch sequencing. |
| lead | Monark | Let the two-bar answer take over only when the voice rests. |
| cinematic | Erosia | Open the low register when the bassist drops out. |
| texture | Absynth 6 | Use two staggered tones. Check the release against the next entrance. |
| rest | Silence | Leave the section open. |

The browser previews a dry synth. Export song MIDI for one continuous track or section MIDI starting at tick zero. For separate Live tracks use the CLI. Each instrument file starts at 1.1.1, includes leading rests and ends at the song boundary. The manifest maps files to sound names. In a working Live revision use Maschine, check adjacent pitches and octave, velocity, polyphony, patch arpeggiators, release and saved recall. Instrument suggestions do not load plug-ins.

## Scaler 3 performance exchange

1. Choose a section and click **Chords MIDI**. This exports one full chord per bar with a low bass note, including slash bass, without the keyboard rhythm. In Scaler 3 Detect, open the file and verify chord labels, durations and inversions before adding to Main. Keep the same tempo.
2. In Arrange, add a linked Motion. For the demo intro try a sparse piano performance against the held F5. For the rise, try a continuous arpeggio against one restarted on each chord. Listen for a phrase that gives the singer room. See the [Scaler notes](../../engineer/scaler-3.md) for capture, export and recall.
3. Export just the section loop and isolate one performance track. Keep the Main chord track separate. Save the Scaler preset and original MIDI. In Keys Forge choose **Import performance** for that section. Use **Active part** to compare with the original. Save project JSON to retain both. A new import replaces the section’s Scaler take. Undo restores it.
4. The import keeps fixed sounding notes at project tempo. Changing the chord labels does not reharmonize the take. Revise linked Motions inside Scaler and re-export. Short files leave silence through the section end. To change section length, clear the take first. Avoid double triggering by routing the finished MIDI directly to the instrument.

Use format 0 or 1, one sounding track and channel, constant tempo, 4/4, MIDI pitches 21–108. Absolute note edges round to the nearest 960 PPQ tick. Leave controllers, pedal, program changes and pitch bends in the original. The importer rejects those events. MIDI-only exchange does not operate the plug-in or read its presets.

## Host and keys player

The proposed [player profile](../../studio/keys/astro_keys.toml) can be read directly as a brief. It is not registered automatically. Pass the chart, current notes and protected phrases. Ask for complete replacement bars and compare the top voice with the vocal. A section in the request can look like this.

```json
{"id":"verse","mode":"piano","bars":4,"energy":40,"chords":"Dm | Bbmaj7 | F | Am","edits":{"2":[[960,2780,74,58],[975,2880,77,68]],"4":[]}}
```

Use one-based bar numbers. Rows hold start tick, exclusive end tick, MIDI pitch and velocity. A bar spans 0–3840 at 960 PPQ. End ticks can exceed 3840 for a note held into the following bar within the section. Edit it in the bar where it starts. Sketch does not import pedal. Use constant 4/4 at 40–240 BPM and up to 256 bars. One chord per bar, repeated cyclically. Along with the extensions listed above, use A–G, optional # or b, then major (blank), m, maj7, m7, 7, sus2, sus4, add9, madd9, dim or 5. Slash bass applies to the cinematic low hand. Voicings may omit roots or fifths.

## Private exports and Suno

```sh
node studio.mjs keys keys-study --request studio/keys-song-example.json --audio
node studio.mjs keys keys-study
```

For another revision copy the request and set its top-level parent to the latest hash. Keep the prior revision intact. The CLI checks the MIDI readback. The optional audio flag renders a dry 48 kHz mono guide from the same events for up to 64 bars. It writes an unapproved Bridge draft with zero credits. No upload occurs.

Follow [Suno Bridge](../tools/SUNO_BRIDGE.md) and the song playbook for an authorized trial. Use a separate brief with the actual Set, key, confirmed rights and budget. Keep the original MIDI fixed. Compare pitch, note order, attacks, rests and releases of any selected return. Use the original MIDI through the checked Live instrument when exact reproduction matters. Tino chooses what stays.

## Performance catalogue

The bundled chart has three original Forge alternatives per section. The factory index lists 20 groups observed in Scaler 3 under Arrange → Motions → Expressions. Its counts describe visible browser rows, including possible duplicates across groups. Factory suggestions are audition targets. No factory MIDI is embedded.

- Choose a section. Use **+ MIDI files** for isolated takes made against its chord chart. Each import assumes the selected harmony. Verify this against Scaler because MIDI carries no reliable chord chart. Short files retain trailing silence.
- **Preview** plays a dry guide. **Use copy** copies a compatible entry into the editable section. **Keep active take** archives edits before switching. Use **Undo** to recover a previous selection. Clear the fixed take before changing chords.
- Add the exact Motion family and name under **Tags and listening notes**. Record mood, genre and feel from an audition. Save the project to retain the brief and bank. **Save catalogue** and **Merge catalogue** move private takes between projects. Matching uses the expanded chord cycle and bar count. Search for unmatched names and re-export against revised harmony.
- Choose a density, register, mood, genre or feel to reorder candidates. **Vocal space** favours total silence and long gaps. Check the gap against the actual sung phrase. No vocal recording is analysed.

The CLI writes shortlist.json with three compatible candidates per section when available, plus Scaler search suggestions and reasons to re-export. Section brief fields include density (sparse, medium, busy), register (low, middle, high), mood, genre, feel, family and vocal (boolean). Attacks within 48 ticks of the first note count as one gesture. Off-beat means more than 60 ticks from a quarter-note pulse. Sparse means at most two attacks per bar and busy means more than five. Register uses the median MIDI pitch, with boundaries at 55 and 72. Silence ignores instrument decay. All figures describe the imported MIDI.

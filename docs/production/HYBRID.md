# Hybrid • From Tino’s Suno selection to an editable production

Start by finding the liked recording. It is the main reference for the melody, pocket, harmony, form and silences. The first goal is to hear the same musical intention on our instruments. Keep a new idea available as an alternative until Tino chooses it.

## Fixed song tempo

Use one fixed production tempo for every song. Round upward to the next multiple of 5 BPM and leave exact multiples alone. For example, 93.2 becomes 95, 95 stays 95 and 95.1 becomes 100. Only use `productionBpmOverride` for an explicit tempo request from Tino. Apply it to both reconstruction and mapping.

In `map` and `reconstruct` requests, `bpm` describes the recording. The manager returns the original value as `sourceBpm` and the production tempo as `bpm`. Source frame positions and offsets follow the original WAV. MIDI events retain their position within the beat and use the production tempo for playback. If the tempos differ, solo the muted **Matched** guides for comparisons at production speed. The original clips stay unwarped for independent checks. Never play both versions together. Rebuild the draft after correcting either tempo.

## Producer handoff

1. Read [studio lessons](STUDIO_LESSONS.md), the song log and [production guide](ASTROPOLARIS_PRODUCTION_GUIDE.md). Recall the manager. Check the likes for this song in Suno. If starting from lyrics alone, plan the form and make the Suno draft. Wait for a like before downloading, extracting, rehearsing or reconstructing. One liked ID wins automatically. With several, record Tino’s explicit choice.
2. Archive the selected mix, all stems and MIDI. Start the [full instrument pass](#full-instrument-pass). While choices are pending, work from the untouched sources only.
3. Run [automated reference reconstruction](#automated-reference-reconstruction) and open its draft Set. For a manual start open **AstroPolaris Hybrid 01 Band v2** in Live’s Templates. For a focused drum and bass rebuild choose **02 Rhythm v2**. Save As inside the song project. Keep the unwarped reference and the guide vocal separate. Both lanes start muted. Establish a source-only revision before edits. Set the fixed production BPM and check the meter. Verify the first, middle and last attacks and offset. Check that Tino can sing the important phrase before refining the arrangement.
4. Transcribe harmony, inversions and changes by ear and with the theory tools. Import the generated section guide into [Scaler 3](../../engineer/scaler-3.md). Check against the recording. Audition a linked Motion or voicing where it helps. Keep the untouched performance and label alternatives.
5. Run the [four-player rehearsal](BAND.md). Give everyone the same section brief. Capture the source line or silence first, then a proposal and actual replies. Compare the locked notes, attacks, damping and last syllable through the next entrance. Audition B in Komplete with the guide muted during source comparisons.
6. Compare one useful dry alternative via [Bridge and Skydive](ABLETON_PRODUCTION_PLAYBOOK.md#bridge-and-skydive) before settling the arrangement. Preserve upload consent and credit checks. Save and reopen. A rejected alternative counts. A pending trial stays pending.
7. Confirm arrangement, performance, mix and master with Tino. Record decisions separately from listening observations and technical checks. Keep the full mix and master separate. At close save one passage, lesson, unresolved choice and next action.

## Full instrument pass

**Standing Suno credit approval.** Once Tino selects a song, use as many available Suno credits as needed for stem extraction, WAV and MIDI downloads, full-length v6.1 instrument takes and necessary retries without asking again. Check pending and completed jobs to avoid duplicates. Ask before purchasing more credits or changing the subscription. Tino still chooses each take.

After the [download audit](ASTROPOLARIS_PRODUCTION_GUIDE.md#2-keep-one-project-and-a-recoverable-source), use **Chrome directly on [suno.com](https://suno.com/)** in abletonAstro. Keep the original song ID separate from all instrument returns. Check existing jobs, credits and upload scope before submitting. Use the Suno-hosted isolated source where available. Never send the Live project or private recordings with it.

1. Queue every instrumental stem separately, including percussion, strings, synths and other parts beyond the four band roles. Archive vocals too and leave them intact. Flag missing, silent or mixed sources for review before spending credits. Never invent a missing part.
2. Use the entire original isolated stem on its source clock. Verify **v6.1** and **Audio Influence 100%** on screen for each job. If either control or full duration is unavailable, log the blocker and leave that job pending. No Bridge, v6 fallback or excerpt. The separate Bridge and Skydive passage trial still applies.
3. Adapt this prompt to the part. “Solo [instrument] only, dry and isolated. Follow the supplied performance from start to finish. Preserve pitches, voicings, groove, dynamics, articulation, fills, pickups, every silence and the final decay. Improve clarity and natural tone. No added layers, accompaniment, vocals, effects or mastering.”
4. Save each unedited return separately under `Suno/Alternates/<part>/<take-id>/` in the private project. Log the source, settings, prompt, job IDs, cost and paths. Check isolation, duration, first attack, busy transitions, drift, quiet gaps and last release against the original. Maximum influence cannot guarantee identical playing. Flag changes and compare at matched level solo and in the song.
5. Present original A and all labeled returns per instrument. Only Tino can choose a return or keep the original. A song like never approves an instrument. Keep unchosen takes separate. Use only the chosen copy in a new Live revision and retain the original as the transcription and timing reference.

### Private song manager

Use the usual parent and selected take on each request. The host performs the website steps and records observed evidence here. The manager never submits jobs or spends credits.

- `stem-archive` takes fresh likes, choice if needed, an inventory path covering all downloads and an instruments array. Each item needs part, wav and either midi or midiGap. Use distinct part names such as guitar-left and guitar-right.
- `stem-returns` records one instrument batch. Supply part, route `chrome-suno.com`, model `v6.1`, audioInfluence 100, fullLength true and returns as an array of unique Suno IDs. Append additional batches without overwriting earlier takes.
- `stem-choice` takes part, choice (a return ID or `original`), approved true and artistDecision quoting Tino’s decision. Record a pending issue with note. Resume or use --handoff to see outstanding work. New songs require the inventory and all decisions before arrangement sign-off. Older sessions can opt in with stem-archive before sign-off.

## Automated reference reconstruction

Once the song has one selected ID and is waiting for its map, recheck the likes in Suno. Use the original downloaded WAV. If several versions are liked include Tino’s explicit `choice`. Submit this action with `scripts/song my-song --request /absolute/path/request.json`. Substitute the current parent hash, actual observed IDs and real path.

```json
{
  "action": "reconstruct",
  "parent": "latest-song-hash",
  "take": "selected-id",
  "likes": ["selected-id"],
  "sourceWav": "/absolute/path/liked.wav"
}
```

Omit `sourceWav` if already linked. The host checks likes and obtains the audio. This local step never changes ratings, spends credits or sends recordings anywhere. Optional `stems` maps drums, bass, melody, guitar and keys to individual WAV paths from this take. Supply the same frame count, rate and origin as the mix. Confirm the offset by ear because matching lengths alone cannot prove alignment. Use 44.1, 48, 88.2 or 96 kHz PCM or float. The builder checks the reviewed v2 starter in `artist/templates/v2` or the installed Ableton User Library when the archive is absent.

### What gets built

Run `scripts/song my-song --handoff` and open the returned `reconstruction.liveSet`. Use Live **Save As** into the song project and Collect All and Save. Leave the checksummed revision intact. Each run writes a new revision.

- **Hybrid.als** contains the complete unwarped recording and any supplied stem copies at their original length, with muted source tracks and review locators. The Abbey Road group starts muted. The detector proposes kick, snare and closed hat on their individual lanes. Check cymbal classes, toms, flams and ghosts before unmuting. Keep the kit’s OH and Room balance checks.
- **Draft MIDI** uses 960 PPQ. No groove template, normalization of the source audio or rhythmic grid correction is applied. Velocity follows relative attack strength per part. Pitched guides have no output. Check register, articulation switches and guitar voicing before moving a copy to a production instrument. The melody is a dominant pitch estimate. Only a supplied guitar stem creates a separate guitar guide. Keys can inform the simple triad guide. Inspect harmony in Scaler 3.
- **analysis.json** records source hashes, frame counts, bar RMS, candidate chords, section starts and the clock. Beat support is the share of detected attack strength near the proposed pulse. A low value can indicate syncopation, tempo movement or a wrong beat. **events.json** and the MIDI files use WAV start as zero. Place external draft files at `startBeat` in quarter notes from Live zero. The first mapped downbeat falls at `barOneBeat`. The lead-in protects pickups.
- **map-draft.json** is a starting request. Copy it outside the revision, add the new parent and fresh likes, check key and attacks, replace unknown chords marked `?`, name the sections, add cues and locks, then submit `map`. The section brief exposes estimates inside the selected span and lists boundary crossings separately. Preserve overlaps in Live. No candidate overwrites a player's transcription or a locked agreement.

### Listening pass

Check a quiet entrance, a busy middle bar and the last release against the liked take at matched level. Alternate source and draft. Verify pitch direction, repeated notes, kick and bass separation, the shortest gap and the softest attack. Isolated stems help when harmonics, vocals and cymbals overlap. Check for false bass notes from kicks and missed chords. The analysis lists zero-based `bassKickOverlapIndices` into the bass events for short notes near kick attacks in a shared mix. Keep genuine unison. Keep the audio if a guide loses the phrase.

The draft uses a **constant 4/4 grid**. If tempo or phase is wrong, repeat `reconstruct` before submitting the map with confirmed `bpm` and/or `offsetSeconds` and the same stems. For unclear pulse supply both. Changing the grid leaves the unwarped files intact. Preserve rubato within the performances and handle meter changes and detailed articulations in Live. A calculated locator is a review point, never an inferred decision about the song’s form.

## Template recall

Both starters inherit the tested Band and Amps device states. Band includes Strummed Acoustic, SA2 six and twelve, Mint for arpeggios, Storm, piano, strings and pad. Rhythm leaves those eight lanes out. See the [calibration log](../../engineer/hybrid-calibration.md). Both keep the eight Abbey Road drum channels, per-piece EQ, snare space, group Glue, Prime Bass Melody, A-Reverb, B-Delay and Main. Neither contains performance clips. Remove unused lanes from the working revision.

The [versioned profile](../../studio/template.json) holds the device inventory, level, pan, enabled EQ Eight A bands, role checks and amp starting points. EQ mode values are Live’s stored codes. The amp and cabinet names come from the production log. Verify inside each plug-in. Compare Directo, Rig and blend at matched level. Check the Prime Bass register, open, mute and dead stroke on this instance before mapping. Never send neutral bass MIDI straight to the patch. Check hand releases, pedal resets, strum direction, chokes, room, mono bass and the last decay. Rebuild timed EQ, sends, sidechains and automation for the actual performance.

After a useful A/B, record the passage, audible result and reversal condition. Promote a repeatable change in a new profile and template version after checking it on a fresh Set. Keep the previous starter. The local builder `.venv/bin/python studio/template.py` requires the exact reviewed empty source, the 04B acoustic lab for its three Kontakt devices and a fresh version directory. It writes private copies under `artist/templates`. Install only the new ALS files in Live’s User Library Templates, open both and line-check twice after Kontakt warms up. Do not commit plug-in data.

## Abbey Road microphones

Both templates use eight Kontakt instances playing disjoint parts. Keep the combined drum MIDI muted. On each active piece start with close mics, bring in the kit’s own OH Mix for stereo placement, then blend Room Mix for depth. Start with snare and toms. Leave enough room for the bass attack and the next syllable. Keep the room separate from the snare effect and return A. Check each effect bypassed, then restore only what helps.

Compare at matched level through a quiet verse and a loud fill, fold to mono and check the leading edge. Save, reopen and replay. Record the passage, overhead balance, room contribution and mono result in the arrangement request under `drumMics` with text fields `passage`, `overheads`, `room` and `mono`. Include actual settings where visible or describe why a microphone stayed out. An entirely silent drum part needs no mic report.

## Song manager

The host runs these commands. The launcher finds Node 20+ without changing the system runtime. A missing song returns null. Each write needs the last returned hash in `parent`, initially null. Keep requests private and outside revision folders.

```sh
scripts/song my-song
scripts/song my-song --request "$HOME/Music/my-song-request.json"
scripts/song my-song --handoff
scripts/song my-song --section verse-1
```

The last command returns a ready-to-fill rehearsal request with the production tempo, source tempo, cue, locks, Scaler guide and previous agreed notes. Use a fresh brief after every write. The manager saves checksummed revisions in `~/.astrostudio/sessions/song-<id>/rNN`. The CLI validates host observations. The host checks Suno, operates Live and Scaler, coordinates the musicians and verifies audio.

| Request action | Required information |
|---|---|
| start | brief, form, likes as an array of observed IDs. Optional template is band or rhythm. |
| select | Updated likes while waiting. Use choice only for multiple liked IDs. |
| reconstruct | Fresh likes, take, choice if needed and sourceWav unless linked. Optional stems, bpm and offsetSeconds. |
| link | Selected take ID in take, fresh likes, choice if needed and absolute sourceWav path. |
| map | Selected take ID in take, fresh likes and choice if needed, source, sourceWav if available, alignment, bpm, meter, key, offsetSeconds and ordered sections. |
| rehearse | Fill the section request as described below. |
| comparison | bridgeReturn, skydiveRevision, passage, result |
| arrangement | liveSet, routing, recall, drumMics for sounding drums and drumResolution if any drum note was unmapped |
| performance | liveSet, vocal |
| mix | liveSet, mixPrint, listening |
| master | liveSet, masterPrint, verification |
| note | note for a finding, blocker or decision after selection |
| revise | reason for reopening a complete arrangement. Prior checks remain in history. Rehearse the affected section again. |

Include take on all actions after selection. From arrangement through master include artistDecision and approved set to true only after explicit approval. Record pending decisions with note. A different reference needs its own song ID.

### Reference and Live handoff

After checking Suno likes, link the original unwarped WAV once with `link` or supply `sourceWav` in `map`. Use an absolute path to a regular mono or stereo WAV up to 512 MiB, without symlinks. Keep `source` as a human-readable description. The file stays in place. The manager records its SHA-256 digest, sample rate, channels and frame count. The host verifies which Suno ID it belongs to.

Run `scripts/song my-song --handoff` before opening or resuming the working Set. It reads the saved revision without changing it. Check the reference status, template, Scaler files, bar positions, role locks, active MIDI paths, unresolved hits, mic checks and next action. The reference lane starts muted with Warp off. Treat first performances as comparison material. For drums use the kit lanes alone and leave unmapped notes out until identified. MIDI paths and mute states are import instructions. Check the actual routing and sound in Live.

A positive `offsetSeconds` places bar one that many seconds into the WAV. Frame boundaries are zero-based with an exclusive end. Negative starts and ends beyond the file stay visible so the engineer can preserve a pickup or tail. These are calculated positions from the supplied clock. Confirm the first, middle and last attacks by ear.

An unlinked older session remains usable and explicitly marked. When a linked file moves, repeat `link` with the original bytes and fresh likes. A missing, unreadable or changed file pauses production writes and section requests. Notes, recall and the read-only handoff remain available.

A section looks like this synthetic example.

```json
{"id":"verse-1","bars":4,"chords":"Dm9 | Bbmaj7 | Gm9 A7 | Dm9","cue":"Leave the last breath clear","locked":["bass"]}
```

Use 1–16 bars per section. Chord cycles repeat. Spaces divide a bar and Gm9@3 A7@1 weights the changes. The manager supports constant 4/4 at 960 PPQ. Keep changing clocks, odd meters and unrepresentable cross-boundary sustains intact in Live. Document any manual handoff.

Use [the band example](../../studio/band-example.json) for the score format. Set each gesture and draft. An empty array means a deliberate rest. A reply replaces the whole part. The first draft is the transcription. On revisions every draft equals the prior agreement. Keep locked roles, protected rests and required attacks. For the first pass only, sourceMidi can map roles to isolated section MIDI paths. Omit the corresponding draft fields. For a Scaler keys alternative set scalerMidi to its file path and omit the keys reply. Use note-only copies. Preserve expressive originals in the project.

Each section writes A and B MIDI for sounding parts. Once all sections are ready, midiFolder contains full-length first and song files. Use kit files for the individual Abbey Road lanes, keeping the combined drum track muted. Identify kit-unmapped hits before signing off. All files share the same origin. Audition with the reference in Live before treating any transcription as faithful.

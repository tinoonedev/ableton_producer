# AstroStudio AI · Music Theory and Composition Engine

**Proposed companion to [product plan v2.0](ASTROSTUDIO_PRODUCT_PLAN_V2.md)** · [Roadmap](ASTROSTUDIO_ROADMAP.md) · [Sprint 01](ASTROSTUDIO_SPRINT_01.md)

## The first musical decision

> “Keep my guitar and the last word exactly where they are. Can the bass make the chorus feel like an admission?”

Start with an eight-bar original sketch in D minor at 110 BPM. The narrator has been avoiding a difficult sentence. The band leaves the final beat empty for the voice. Listen to the current take, then change only the bass in bars 7–8. The harmony for the exercise is F moving to C, returning to D minor on the next pass.

| Take | Performance at sounding pitch | What to listen for |
|---|---|---|
| A · Direct | F2 to C2 on the two downbeats. Let each attack reinforce the kick. | Does a firm landing make the admission sound deliberate? |
| B · Descending | F2 to E2, putting the third under C. Imagine the line continuing to D2 on the return. | Does that small downward step make the voice feel more vulnerable? |
| C · Withdrawal | Keep A's F2. Release before bar 8 and leave C to the guitar. | Does the longer absence make the last word more exposed, or does the song lose momentum? |

Use the same bass tone, attack and release schedule for A and B. Change only the second pitch. Compare C against A separately. Never insert an extra D2 outside the edit. The vocal is an intended space in this fixture, not a recorded performance. Ask the singer to try the line before interpreting its effect.

**First milestone** — Deliver editable bass candidates, a short explanation of each, a matched comparison against the same backing and the ability to keep the original. Reopen the choice and regenerate only the last two bars. The singer can reject every alternative.

## How a request becomes music

1. **Read the session.** Load the brief, tempo, meter, authorized source events, locked parts and prior decisions. Separate an artist-supplied chord chart from an inference. If only audio exists, keep time estimates and alternative readings until confirmed.
2. **Describe the phrase.** Identify the notes held across changes, accent groups, rests, motif landmarks, phrase boundaries, vocal stresses and player roles. Retain performed timing alongside grid positions.
3. **Choose a musical question.** Identify the part allowed to change and a listening test. For a weak chorus, first compare the last two bars of the verse with the entrance. The useful change might be a rest before the chorus.
4. **Compose candidates.** Generate a bounded set of voicings, rhythms or melodic gestures. Include a conservative version and a more adventurous one. Keep the unedited reference separate. For a targeted test, change one variable at a time.
5. **Check and explain.** Reject violations of protected material, timing or physical limits. Rank remaining choices by the stated intention, preserving meaningful contrasts. Show changed notes and likely trade-offs in plain language. Return fewer options if the alternatives are duplicates.
6. **Perform and review.** Translate sounding notes through a verified player profile, print in context and check recall. Save measurements, listening impressions, hypotheses and artist decisions separately. A preferred take applies only to the selected passage unless the artist broadens it.

## Musical capabilities

| Area | First implementation | Later development and proof |
|---|---|---|
| Pitch and harmony | Spelled notes, intervals, scale degrees, triads, sevenths, slash chords, pedal tones and local centers | Modes, extensions, borrowed chords, secondary dominants, substitutions and modulation. Compare two harmonizations under an unchanged melody. |
| Voice leading and counterpoint | Track each voice through chord changes. Offer common tones, contrary motion, suspensions and independent releases. | Generate countermelodies around breath windows. Report crossings, leaps and parallel motion as choices. Keep deliberate power-chord movement available. |
| Melody and motifs | Store contour, intervals, onset pattern, important pitches and long vowels. Develop a short answer by changing its ending. | Sequence, fragment, invert, displace or stretch the motif. Ask which version still sounds like the same idea. |
| Rhythm and groove | Beat hierarchy, subdivision, anticipation, syncopation, swing, rests and kick–bass relationships | Compound and changing meters, additive groups, cross-rhythms and polymeter. Distinguish shared pulse from different cycle lengths. Verify each return to alignment. |
| Form and storytelling | Compare entry, register, density, harmonic rhythm and silence across sections. Map the narrator's turning point. | Develop a whole arrangement from one motif. Compare a larger return with one that removes the band under the same lyric. |
| Spanish prosody | Map syllables, spoken stress, pickups, vowel holds, breaths and provisional tessitura. Accept the singer's Argentine pronunciation and phrasing corrections. | Handle joined vowels, melisma, harmony parts and transposition. Compare two contours against a spoken phrase and an actual sung take. |
| Orchestration | Assign foreground, support and reply by register, attack, length and space. Find competing entrances. | Compare a register change, a delayed answer and omission separately. Confirm suspected masking by listening to the audio. |
| Producer critique | Point to a specific bar, describe the evidence, propose one change and predict what might be lost. | Compare versions across a full song and remember rejected directions. Keep confidence in harmonic analysis separate from artistic preference. |

### How to handle ambiguity

A guitar playing only D and A leaves the third open. Report the two notes and possible interpretations. Do not silently add F or F♯. Offer an open-fifth bass treatment, or ask which color matters if the requested part must establish the mode. Allow changing centers and passages without an agreed key. A deliberate dissonance, irregular bar or unstressed downbeat is never an automatic error.

### Write for the players

- **Drumforge** — Map hand and foot assignments, ghost notes, hat state, fills and cymbal releases. Compare a fill that anticipates the harmony with a straight pulse under the vocal.
- **Bassforge** — Choose chord targets, approaches, pedals, string positions, damping and kick alignment. Preserve the editable save and neutral MIDI. Keep universal pitches away from Prime Bass until the loaded patch's register and switches are verified.
- **Guitar** — Represent tuning, capo, fret, string, reach, pick order, sustains, bends and mutes. Separate playable notes from pattern triggers. Offer the artist a DI recording cue if a library cannot deliver the gesture.
- **Keys, strings and textures** — Use hand spans and independent releases, bow direction and breathing space, or evolving sustain. Revoice when changing players. Check sampler tracking and the actual release in Live.
- **Voice** — Offer a guide, a backing without the guide and a short performance cue. Preserve dry recordings, consonants and expressive timing. The singer owns the lead and the final decision.

## Integration design

Start with pure Node ESM modules in a proposed `studio/theory/` directory. Reuse the [contracts](../../studio/contracts/index.mjs), [clock](../../studio/timeline.mjs), [revision store](../../studio/store.mjs) and [fixture](../../studio/lab.mjs). The fixture currently constructs its own events and accepts a limited workflow. Add an adapter with explicit validation before connecting a new provider. Keep the existing fixture deterministic.

| Proposed record | Essential fields |
|---|---|
| TheoryContext | Parent hash, 960 PPQ, section and bar IDs, musical span, context on both sides, sounding events, chord alternatives, evidence source, locks, player ranges and phrase anchors |
| MusicalIntent | Story moment, allowed role and span, protected gaps, invariant notes, desired contrast, candidate budget and seed |
| Candidate | Stable ID, parent, rule version, event delta, spelling and sounding pitch, timing, gesture, explanation, unresolved assumptions and compatibility warnings |
| Review | Reference and candidate IDs, render hashes, playback gains, blind order, heard result, artist vote, reason and scope |

Keep theory data in a versioned companion file. Preserve schema 1 and strict legacy Forge checks. Expose a read-only analysis operation first, followed by proposal, comparison and explicit selection. Only a separate verified render step may produce audio. For audio models, pass supported controls and assess the returned material independently. A prompt alone cannot enforce note-level locks.

**Search policy.** Start with deterministic enumeration for the two-bar example. Sort eligible candidates by the requested musical priority, then stable ID. Deduplicate identical event sequences and retain contrasting strategies. For longer phrases, bound the number of partial paths retained per chord and record why they survived. Never silently relax locks. If nothing fits, report the smallest conflict and offer a narrower change.

**Dependency decisions.** Test a small pitch and interval module against Tonal.js before adopting a library. Evaluate music21 separately for richer symbolic analysis and librosa for audio-derived hypotheses. Add a Python dependency only when a named test improves enough to justify maintaining it. Keep MIDI timing in the shared tick representation.

## Implementation backlog

These tickets extend [Sprint 01](ASTROSTUDIO_SPRINT_01.md). Begin with T01–T04 alongside the existing synthetic workflow. Real Live playback and model benchmarking remain separate gates.

| Ticket | Depends on | Acceptance case |
|---|---|---|
| T01 · Read the phrase | S02, S04 | Build a standalone eight-bar test with explicit Dm–B♭–F–C repeated twice. Accept incomplete chords. Preserve raw pitches, spelling, note IDs and timing. |
| T02 · Explain harmony | T01 | Identify E under C as the third and label C/E. Keep D–A ambiguous. Transpose the fixture up two semitones and preserve interval relationships. |
| T03 · Compose three endings | T02, S05 | Produce A/B/C above. MIDI F2 = 41, C2 = 36 and E2 = 40 with C4 = 60. A/B differ by exactly one pitch. C removes the second event. |
| T04 · Protect and replay | T03, S03 | Edit only [23040, 30720). Preserve the last beat [29760, 30720) as a rest. Test notes spanning either edge, frozen roles, stale parent, impossible range and identical reruns. |
| T05 · Audition in context | T04, S06–S09 | Compare the three edits against the original, save a scoped choice or rejection, then reopen. Inspect a real bass patch for correct octave, attack and tail. |
| T06 · Rhythm partners | T04 | Fix bass and vary the drums. Then reverse roles. Verify Forge save/export round trips and preserve unedited events. |
| T07 · Voice and harmony | T02, T04 | Hold the sung contour fixed through two chord treatments. Then fix harmony and vary only the phrasing. Compare comfort and clarity with the singer. |
| T08 · Extended rhythm | T06 | Build a separate symbolic meter-map test. Preserve the existing 4/4 clock's rejection of unsupported maps until a replacement is verified. |
| T09 · Arrangement and critique | T05–T07 | Develop one whole song. Explain a weak transition with a bar-specific hypothesis. Replace only the bridge and verify the chosen verse survives. |

## T01–T04 · Verified symbolic exercise

Run from the project root. The first three commands are read-only. The last two use a private session separate from `lab-riff`. Saving uses the [Drumforge reader](../../DEVELOPMENT.md) to verify each MIDI file before publication.

```sh
node studio.mjs analyze theory-riff
node studio.mjs analyze theory-riff --transpose 2
node studio.mjs propose theory-riff
node studio.mjs save-endings theory-riff
node studio.mjs recall theory-riff
```

The [theory modules](../../studio/theory/) reuse the [synthetic guitar and kick patterns](../../studio/fixture-events.mjs). The chart supplies D minor where the guitar alone leaves D–A open. Transposition is limited to this fixture's move from D minor to E minor. All 40 pitched events and their whole-tone transpositions matched Tonal.js 6.20.0 in a separate comparison. The runtime has no Tonal dependency.

The archived proposal in `~/.astrostudio/sessions/theory-riff/r01/` contains `theory.json`, `original.mid`, `A.mid`, `B.mid` and `C.mid`. The JSON retains the chart, event IDs, backing, source digest, edit scope and proposed changes. The four MIDI files are full eight-bar bass parts on channel 1 at sounding pitch. Save again to verify and return the same revision. Copy files before editing them elsewhere. Recall verifies the checksums and replays the proposal rules.

The original plays two short notes per bar. For the alternatives the first six bars stay unchanged. F2 lasts three beats in bar seven. A and B hold the second note for 2¾ beats, giving the player a quarter beat to damp before the protected final beat. C omits that attack. Velocity 88 and a provisional MIDI range of 28–60 are fixture choices. No extra return note is printed.

Tests cover exact note differences, boundary conflicts, locked parts, stale parents, range, the vocal rest, deterministic files and fresh-process recall. Run `make -k check` for the full suite. Prime Bass remains uncalibrated. Keep these notes off that patch.

## T05 · Electric Bass Raw comparison

The private Live project is `~/Music/AstroStudio/AstroStudio Lab 01 Project/`. All three Sets were saved as separate revisions in Live Suite 12.4.16, 110 BPM, 4/4. The earlier lab audio is muted. No vocal or song recording was used.

- **Calibration.** `T05 Bass Probe 01.als` and its WAV test the Core Library Electric Bass Raw rack at velocity 88. MIDI 34, 36, 38, 40 and 41 gave fundamentals near 58.25, 65.25, 73.25, 82.25 and 87.25 Hz. The second harmonic was stronger. The two higher probe octaves tracked the same intervals. Use zero transposition for this exercise. This is a sampled patch and the test covers one velocity.
- **Isolated bass.** `T05 Bass Takes 01.als` and its WAV contain the original, direct, descending and withdrawal parts, each with a reset bar. The [Live MIDI adapter](../../studio/theory/live.mjs) reads the archived notes. Live imported 57 notes and ended its MIDI clip at beat 136 after the last F2 release. Manually extended the print to 144 beats to preserve the empty bar and tail. Stereo WAV, 48 kHz, 24-bit, triangular dither, normalization off.
- **Playback.** `T05 Bass Comparison 01.als` has the editable bass at −10 dB against the fixed synthetic guitar and kick at unity with Warp off. Locators at bars 1, 10, 19 and 28 follow the performance order above. These locator numbers are independent of blind labels. Reopened and checked the rack, fader and locators with no missing-media warning. System playback of bars 25–26 and the tail correlated 0.998 with the corresponding preview after sample-rate and capture-offset alignment. Final beat about −79 dBFS RMS in this capture. Stopped at 1.1.1.
- **Listening files.** [The audio worker](../../workers/audio/endings.py) checked bass attacks, pitch evidence, withdrawal and release. It applied one playback trim per mix, from 0 to −0.43 dB, for −25.21 LUFS integrated across each full 885,818-frame preview. The Live faders retain the common balance. The matched files are in `~/.astrostudio/sessions/theory-listen/r01/`. The project file `T05 Endings - Original 1 2 3.wav` joins bars 6–8 and the one-second tail from each preview at 0, 7.545, 15.091 and 22.636 seconds. Each excerpt retains its full mix gain.

Run `node studio.mjs listen theory-riff` for the four paths and any recorded decision. The [comparison module](../../studio/theory/listen.mjs) stores the blind order, checksums and gains. Only after an explicit artist decision, use `node studio.mjs choose theory-riff --revision r01 --vote <choice> --reason "<artist reason>"` with 1, 2, 3, original or none. The vote applies to bars 7–8. Tests exercised simulated choices in temporary sessions. No artist decision was made. Next, try singing over the ending and check which version leaves the last word clear while keeping the pulse.

## T06 · Rhythm partners

The original T05 bass is the reference because the artist has not selected an ending. T06 introduces a separate kick, snare and closed-hat groove. In the first comparison, only one kick changes per alternative. Try a pickup on the last eighth of bar seven, omit the downbeat of bar eight, or leave the final bass attack without the kick. In the second comparison, the same reference kit stays under the three T05 bass alternatives. Both comparisons leave the final beat free of new notes.

- `node studio.mjs rhythm theory-riff` creates or recalls the [rhythm projects](../../studio/theory/rhythm.mjs) in `~/.astrostudio/sessions/theory-rhythm/r01/`. It requires the T04 archive. Four Drumforge and four Bassforge JSON files each have a corresponding MIDI export. Use copies for edits. Bassforge uses universal sounding pitches only.
- The [Forge adapter](../../studio/theory/forge.mjs) executes trusted scripts from the bundled instrument folders. Set `BASSFORGE_DIR` to the Bassforge folder and `DRUMFORGE_CORE` to the Drumforge core file beside its HTML and presets if needed. The test reopens serialized data through the installed loader and validation functions in fresh Node contexts and compares MIDI. Browser UI and browser storage recall remain untested. This version of Drumforge drops a numeric velocity edit at 64th step 56 on reload. T06 uses one-bar sections and sixteenth on/off switches. If the loader changes the MIDI, publication stops.
- `node studio.mjs rhythm theory-riff --audio` separately renders or recalls `r02/compare-drums.wav` and `r02/compare-bass.wav`. The [worker](../../workers/audio/rhythm.py) uses the T05 Electric Bass Raw print, synthetic lab guitar and three Core Library drum samples on macOS. It reuses the original bass audio through bar six, switching in a quiet gap. The seven full mixes measured −25.24 LUFS each. The 48 kHz stereo comparisons use bars 6–8 plus one second of tail, retaining the gains of their full mixes. Each starts with the reference, then three independently shuffled alternatives at 7.55, 15.09 and 22.64 seconds. The manifest retains the order.
- Verified all unedited MIDI events, the common opening audio before playback trims, excerpt content and matching full-mix hashes on a second render. No new Live Set, recorded vocal or artist vote. Next listening question — Which kick placement gives the last word room while keeping the entrance clear? The next Live check is to try the chosen pair against a sung line in a separate working revision.

## T07 · Voice and harmony

> Guardé los pedazos en un cajón.
> Me preguntaste quién rompió tu taza.
> Fui yo.

Provisional lyric and E3–D4 melody at 110 BPM. Start “guar” on the last eighth of bar one. Land “dé” on the next downbeat. Breathe after “cajón” and “taza” and carry the “o” of “yo” through the last beat.

- **Harmony** — Hold C4 on “ta” while one keyboard note moves from A4 to A♭4 in bar seven. Does F minor give away the confession too soon? F major leaves the original progression intact.
- **Phrasing** — Keep F major. Start “fui” on beat two of bar eight or a sixteenth after beat three. The second placement moves most of the hesitation before the admission. Keep the same duration and land “yo” on beat four in both. Which fits your breath and makes both words clear?
- **Recall** — Run `node studio.mjs voice theory-riff` for the [score](../../studio/theory/voice.mjs) and four MIDI parts in `~/.astrostudio/sessions/theory-voice/r01/`. Add `--audio` for the [local render](../../workers/audio/voice.py) in `r02/`. This uses T05’s original bass print, T06’s original drum pattern and local kit. Synthetic keys replace the lab guitar to expose the changing third. A reed-like tone marks syllables.
- **Audition** — Play `compare-harmony.wav` and `compare-phrasing.wav`. Each contains bars 5–8 twice with a second of tail per pass. The second starts at 9.73 seconds. Each order is independently shuffled once and saved in the manifest. For the full eight bars use `reference.wav`, `harmony.wav` or `phrasing.wav`. Sing with `backing-major.wav` or `backing-minor.wav` for the guide-free versions.
- **Verification** — Measured excerpt differences below 0.025 LU at unity gain. Verified the edit boundaries, excerpt order and five full-length WAV hashes on repeat rendering. Listening, actual range, articulation and artist preference remain open. No recording or Live Set change. Next in Live, try the preferred backing in a separate working revision and capture a dry take when the singer is ready.

## T08 · Extended rhythm

Run `node studio.mjs meter first-study` for a [read-only timing check](../../studio/theory/meter.mjs) of the [first study](../../study/README.md). It checks eight MIDI files against the proposed 108 quarter-note BPM and alternating meter maps, plus four Forge projects for bar order and grouping. Seven counts as 3+2+2 and nine as 3+3+3. The report uses absolute ticks at 960 PPQ.

| Phrase | A second bar | “voz” in both | B second bar | Both return |
|---|---:|---:|---:|---:|
| 1 | 3360 | 3840 | 4320 | 7680 |
| 2 | 11040 | 11520 | 12000 | 15360 |
| 3 | 18720 | 19200 | 19680 | 23040 |
| 4 | 26400 | 26880 | 27360 | 30720 |

The voice and chime notes match across takes. In B, “voz” sustains across the second downbeat in every phrase. Both versions leave at least two eighths for breath. The drum and bass performances can differ. The [regression tests](../../studio/theory/meter.test.mjs) keep both maps outside the production 4/4 clock. Live placement and the singer’s preference remain open.

## T09 · Fui yo

[Lyric and rehearsal cues](../../studio/theory/fui-yo.md) · [Arrangement](../../studio/theory/arrangement.mjs) · [Render checks](../../workers/audio/arrangement.py)

The proposed 44-bar song opens with four bars of keys. The T07 reference verse occupies bars 5–12, pending the singer’s choice. In the first chorus the narrator sets the table for two and eats standing up. After the second verse the other person silently moves a chair closer. The bass and drums wait two bars before rejoining the last chorus. The coda changes the narrator’s answer to “Hoy me senté.”

**Transition hypothesis.** In bar 32, the guide sustains A3 on “mí” while the piano plays E4, A4 and C♯5. The first attack coincides with the vowel and the last leads into “Fui yo” at bar 33. Those three attacks may draw attention away from the first moment of closeness. Removing them could leave the singer without a clear entrance cue. Try the same breath over each version before choosing.

- Run `node studio.mjs arrange fui-yo` after the T04 archive is available. The score and five MIDI files live in `~/.astrostudio/sessions/fui-yo/r01/`. Use one of `keys.mid` and `space.mid` alongside guide, bass and drums. Work from copies.
- Add `--audio` with the T05 print and local Core Library available. In `r02/`, play `compare.wav` for two shuffled passes through bars 29–34 separated by one second. The second starts at 14.09 seconds. The manifest stores the order. Full guides are `keys.wav` and `space.wav`. Their guide-free counterparts are `backing-keys.wav` and `backing-space.wav`.
- Both 97-second previews retain the T07 reference verse and corresponding backing sample for sample. Outside that verse the demo uses synthesized bass, keys and a reed guide with Core Library drums. Verified identical audio outside beats three and four of bar 32, matched full render hashes on repeat, and measured differences of 0.035 LU for full guides and 0.141 LU for excerpts. No vocal recorded, Live Set edited or artist choice inferred. Next in Live, try a dry vocal over the preferred backing in a separate working revision when the singer is ready.

## Listening gates

1. **Lab riff** — Prove the exact edit and recall mechanically. A synthetic tone can establish timing. Instrument realism requires a performed or rendered part.
2. **[First listening study](../../study/README.md)** — Keep the proposed 108 BPM, E-minor center and E3–E4 working range provisional. Compare 7/8 then 9/8 with the reverse order. At 960 PPQ the second bars start at ticks 3360 and 4320 and both pairs end at 7680. Keep “voz” fixed. Ask whether the band supports the vowel or rushes the singer. Use Live's UI for changing-meter Arrangement placement.
3. **Sol de plomo** — In a future Save As revision, compare one shorter cello release in bars 53–56 against the same keyboard reply. Protect bass and drums. Ask whether the reply gains clarity without weakening the cello line.
4. **Unseen material** — Use the roadmap's six-genre evaluation set. Compare the existing workflow with theory-assisted versions under equal time and attempt budgets. Record takes kept, time to first useful part, manual corrections, protected-part failures and artist comments. A no-change decision is valid.

**Ready for wider use** when protected edits pass every regression, the singer keeps a real contribution after reopening, and a second song demonstrates a different musical solution. Until then, label outputs as proposals.

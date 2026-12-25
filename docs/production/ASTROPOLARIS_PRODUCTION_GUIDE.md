# AstroPolaris producer guide • From the first draft to an editable mix

**Start with [Hybrid](HYBRID.md) and the private song manager.** If Tino already liked a take, use it directly after checking the likes. Skip generation and recover the form from the recording. Measure the recording first. Set one fixed production tempo by rounding up to a multiple of 5 BPM unless Tino specifies otherwise. Keep the original WAV unwarped and use the matched guide for playback with the band. After mapping, verify the harmony in Scaler 3, rehearse the transcription with all four musicians, then test one Bridge alternative via Skydive before committing to the arrangement. Use the process below to get to a playable first pass quickly. Choose the instrumentation, form and sound from the story. The detailed settings belong to *Dos veces si sos vos*. The [case record](#case-record) explains what Tino kept, what we tried and what still needs a decision.

| Start point | Open |
|---|---|
| Hybrid default | [Band and Rhythm templates](HYBRID.md#template-recall) |
| Original template | [AstroPolaris - Band and Amps.als](</Users/tino/Music/Ableton/User Library/Templates/AstroPolaris - Band and Amps.als>) in Live’s Templates library |
| Producer handoff | [Copyable song sheet](#song-sheet) |
| Current song | [Project log](</Users/tino/Documents/Skydive/Dos veces si sos vos Project/README.md>) and [33 Roce](</Users/tino/Documents/Skydive/Dos veces si sos vos Project/Dos veces si sos vos - 33 Roce.als>) |
| Studio references | [Production playbook](<ABLETON_PRODUCTION_PLAYBOOK.md>) · [Bridge pilot](<../tools/SUNO_BRIDGE.md>) · [Band rehearsal](<BAND.md>) · [Listening method](<../../engineer/ear-training.md>) |

**Jump to** [Next song](#the-next-song-in-ten-passes) · [Live template](#4-start-a-band-session-from-the-installed-template) · [Drum channels](#5-split-the-kit-before-detailed-mixing) · [Bass](#6-make-the-bass-feel-played) · [Ghost notes](#ghost-note-pass) · [Guitar Rig](#7-guitar-playing-and-guitar-rig) · [Mix and delivery](#9-mix-listen-and-deliver) · [Troubleshooting](#recovery-table) · [Decisions](#decision-history) · [Handoff](#song-sheet)

## The next song in ten passes

| Pass | Producer and engineer action | Leave behind |
|---|---|---|
| 1 • Story | Name what changes for the narrator. Sing the line that has to land. Map form, energy, silences and duration. | A one-page plan and one musical risk to try |
| 2 • Draft | Write the full lyric, stress map and style prompt. Generate the whole idea in Suno’s **abletonAstro** workspace with **v6.1**. | A short list of take IDs, lengths and settings |
| 3 • Selection | Read the likes for this song. Use Tino’s single thumbs-up. | Selected URL and ID checked again before extraction |
| 4 • Archive | Download the full reference, all WAV parts and their MIDI. Keep raw files untouched and inventory gaps. | A verified source folder and a source-only Set |
| 4b • Instrument takes | [Full instrument pass](HYBRID.md#full-instrument-pass) on suno.com in Chrome, v6.1 with 100% Audio Influence per full isolated stem. | Original and returns with Tino’s choice per instrument |
| 5 • Clock | Align the recording and transcription. Verify the first, middle and last attacks. Mark every section and transition. | Tempo, meter, key, offset, locators and playable source A |
| 6 • Band | Establish kit and bass together. Add guitars, piano and other voices by musical role. | A complete editable performance with guides and no doubled sources |
| 7 • Bridge | Use Skydive to prepare cleared guides. Generate one meaningful Suno Bridge alternative and compare it in Live through the next entrance. | Original returns, costs and a recorded A/B decision or pending choice |
| 8 • Arrangement | Resolve form, key, transitions, lead phrasing and instrumental responses. Keep approved performances locked. | One tidy working Set and separate alternatives |
| 9 • Mix | Fit the voice first. Check individual drums, room, bass, guitar rigs, depth, returns, groups and Main. Listen all the way through, then in mono. | Matched excerpts, full stereo listening copy and a short fix list |
| 10 • Finish | Confirm final lead and mix choices. Master the full arrangement in Live when requested. Verify the actual files and reopen the editable mix. | Versioned mix, verified master, requested stems and decision log |

### Band routing checks

Use these checks at the band pass and again before handoff, including projects started outside the template. At an earlier transcription pass, carry unfinished routing forward explicitly. Keep the instrumentation, tone and balance specific to the song.

1. **Preserve the performance.** Save a working revision. Keep the source Set and recordings. Compare the saved notes against the source by pitch, start, duration, velocity and duplicate count. Preserve controllers, articulation switches, automation, tempo changes, rests and tails. Check the first entrance, a busy transition and the final release in Live.
2. **Drums.** Use the [eight-channel kit](#5-split-the-kit-before-detailed-mixing) as the starting layout. Map the actual parts to independent channels with individual EQ and level control. Keep choke partners together. Adapt the count to the played parts and available stems. Route each child only to the drum group, with Glue available there, then Main. Verify that the original combined track cannot double the kit. Compare the union of the split notes against the source and listen with group processing on and bypassed.
3. **Bass.** For Prime Bass, start with deterministic Velocity before Kontakt, then parallel Directo and Guitar Rig 7 FX, Saturator and EQ Eight. Preserve clip velocities. Test the [touch, register and kick relationship](#tone-and-kick-relationship) before shaping the response. Keep Velocity neutral if the recorded accents already work.
4. **Guitars and bass.** Give each applicable part its [own Directo and Guitar Rig rack](#build-three-independent-signal-paths). Check for printed amps and effects. Audition direct, Rig and blend at matched levels. Preserve the direct path and bypass processing that obscures the part. Check the low end in mono and the next vocal entrance.
5. **Verify recall.** Reopen the saved revision. Verify actual device state, sound, group routing, source mutes, returns and Main. Log the result for every applicable path, including any bypass, unavailable check or exception and its reason. Carry unresolved checks into the next session.

### Minimize back-and-forth

- **Tino owns taste, the lead performance, Suno ratings and final approval.** The producer owns form, dynamics and what each player should communicate. The engineer owns the Live session, instrument behavior, routing, monitoring, saving and recall. Only one person or agent drives the desktop at a time.
- Read the current log first. Treat “go with X” as the chosen starting point. Record “try X” as an experiment. A later “go” authorizes the proposed work without automatically approving every previous variation.
- Resolve reversible technical details yourself. Group subjective decisions around the take, rhythm feel, arrangement and final balance. Offer one recommendation, one useful alternative and one listening cue. Avoid asking the singer to choose plug-in parameters without hearing the passage.
- Keep the best prior version. When one specific line is approved, compare the new Set against it for pitch, start, duration, velocity and clip boundaries. State exactly which of these changed.
- For each Hybrid reconstruction use the band protocol. Give León, Simón, Dante and keys a common clock, chord map, locked passages, vocal stresses and the same listening question. Resolve who leads each answer. The host runs Live unless explicitly handed off.

## 1. Write the brief before generating

Start with a scene and the emotional turn. Give the singer a register and a vowel to test, a breath location, and a reason for the last chorus to mean something different. Keep range and key provisional until sung. Use references for qualities such as space between phrases, weight of a backbeat or a repeating signal. Write original words, melody and parts.

Plan a pre-chorus and bridge by default. If the verse itself supplies the lift, write down how it works. For each section record bars, start time, energy, harmony, leader, last release and next pickup. Estimate seconds as bars × numerator × 4 ÷ denominator × 60 ÷ quarter-note BPM. Sum sections separately when the clock changes. Check whether a quoted pulse is an eighth, quarter or dotted quarter.

**Draft prompt to adapt**

> [Duration and form]. [Place, musical character and rhythmic feel]. [Meter, pulse and tonal center]. [Singer, dialect, conversational delivery, stressed vowels and breath]. [Each instrument’s job]. [One original recurring gesture]. [Where the band falls away, what grows and what stays quiet]. [Room, dynamics and ending]. Leave distinct parts for reconstruction.

Save the plan, exact lyrics, prompt, exclusions and any original guide before the first generation. In Suno Custom use manual lyrics for a sung draft and turn Instrumental off. Verify workspace and version on screen. Capture the settings of each batch. Change one dimension between comparisons. If v6.1 is unavailable, report the actual choices instead of silently changing the main model.

**Selection rule.** Filter to versions of this song, including identical titles or durations. One like means use it without asking again. No likes means wait for Tino. Multiple likes mean ask which ID wins. Never rate on his behalf. Do not extract or rebuild an unselected take. Check for completed or pending jobs before spending credits again.

## 2. Keep one project and a recoverable source

Create the song folder in ~/Documents/Skydive. Save the first Live revision there. Use Live’s Save As for each substantial change. Keep production Sets in the project root and move intermediate listening copies into Notes after they are closed. Preserve the Ableton project structure, Backup and sample references.

~~~text
<Song> Project/
  README.md                         current Set, approved choices, next hearing
  <Song> - 01 Sources.als
  <Song> - 02 Clock.als
  <Song> - NN <name>.als
  Suno/Originals/                   untouched downloads and ZIP
  Suno/Reference/                   full selected mix
  Suno/MIDI/                        unedited transcriptions
  Samples/Imported/                 working WAV sources
  Samples/Processed/Freeze/         keep with the Set
  Bridge/                           isolated guide project and complete returns
  Notes/Original brief/             form, lyrics, style, settings, guide
  Notes/Analysis/                   timing, note maps, verification
  Notes/Listening/Captures/         raw listening passes
  Notes/Listening/Session copies/   temporary alternatives
  Notes/Listening/                  named A/B files
~~~

**Download audit.** Inventory every separation Suno offers for the selected ID. Pair audio and MIDI by part, inspect ZIP contents, verify duration, sample rate, channel count and meaningful MIDI data, and record missing or silent files explicitly. Keep a checksum list. Suno separation may retain room, processing or bleed. Request dry isolated sources when possible. Label audible processing. Keep the processed reference separately.

**Source Set.** Import all aligned WAVs to a common origin. Preserve lead-in and tails. Start with Warp off, stem faders at unity, sends down and Main with headroom. Keep the stereo reference muted except during an exclusive reference audition. Keep MIDI silent until routed and tested. Compare the sum against the reference without playing both at once. Audition a sustained end, a transient and a vocal entrance. Check the sample files again on reopen.

**Clock pass.** Establish downbeats by ear against kick, bass and syllables. Verify the MIDI tempo unit, meter, key tag and actual sounding pitches. If every attack has the same error, correct working placement or lead-in. If the error grows, fix the clock. If it changes by section, map local tempo before moving individual notes. Keep a table of source seconds, source bars and current bars. Split working clips at useful entrances, checking held notes, controllers, bends and keyswitches across every seam. Keep continuous source MIDI available.

## 3. Use Suno Bridge and Skydive on every song

The full Suno draft and the Bridge performance test are separate steps. Record the model in each. Bridge may expose v6 Pro even when the full draft uses v6.1.

1. Choose one passage where another performance could change the story. Record Set A, bars and absolute seconds, meter changes, tempo, pickup, tail, protected parts and what would count as a better result.
2. Via Skydive prepare a **separate** guide project with only the audio cleared for this upload. Check actual referenced files, unused media, muted lanes and return tails. Opening a project in Bridge uploads its audio. Keep private vocals and the production project out unless specifically cleared.
3. Check current authorization, quoted cost, balance and attempts. Reserve the attempt under the studio workflow. Ask only for missing authorization. If a submission is uncertain, check pending jobs and Downloads before retrying.
4. Request one isolated dry performance. Specify role, register, entrance, rests, release, dynamics, accompaniment to follow and what must remain empty. Save the exact prompt, source, actual model, returns, receipt and any discrepancy.
5. In a separate working Set bring B back through Skydive. Align first attack, any changes of meter, end and next downbeat. Match the active musical passage by loudness. Play A alone, then each B alone through the next vocal. Keep every complete return. Reopen the chosen state and check it.
6. Record the producer preference separately from Tino’s decision. A rejected trial still teaches something. If disconnected, reconnect and inspect the real Set and job state. Keep unverified steps visible until heard. Do not infer success from a click or a local preview.

## 4. Start a band session from the installed template

In Live’s User Library → Templates open **AstroPolaris Hybrid 01 Band v2** by default or **AstroPolaris Hybrid 02 Rhythm v2** for a lighter session. The older Band and Amps Set below is the source. Hybrid renames the guide lanes to Suno · Reference and Voz · Guía and mutes both. It should open as **Untitled**. Immediately Save As a new revision inside the new song project. For an existing source Set, either bring the required template tracks across as a group or bring the verified guides into a fresh template revision. Recheck group routing, return letters and the clock. Do not overwrite an approved source Set.

**What is ready.** Two audio guide lanes, eight pitched accompaniment lanes in Band v2, an eight-part MIDI drum group, Prime Bass, A-Reverb, B-Delay and Main. The session starts at 120 quarter BPM in 4/4 with scale mode off. Set the new song’s meter, tempo map, key and markers before importing performances. These placeholder values make no musical recommendation.

| Template lane | Starting level | Job and routing |
|---|---:|---|
| Voz · Guía / Coros · Guía | −6 / −10 dB | Empty audio inputs for aligned guides. Both go to Main. Keep guide audio separate from Tino’s dry microphone take. |
| Strummed Acoustic / SA2 six / SA2 twelve | −8.87 each | Try one pattern player at a time. See the [v2 auditions](../../engineer/hybrid-calibration.md). |
| Mint · Arpeggios / Storm · Power | −4 / −8 dB | Kontakt Melody instruments into independent parallel Guitar Rig racks. Mint has Saturator after the rack. |
| Piano · Uno / Strings · Long / Wavetable · Pad | −8 / −3 / −20 dB | Piano Uno Dark, long string rack and Wavetable. Give each an entrance and an exit or remove it. |
| Batería · 70s Tight | 0 dB | Eight editable Kontakt lanes → group Glue → Main. Group expanded for direct access. |
| Prime Bass · Melody | 0 dB | Neutral Velocity → Kontakt → parallel rack → Saturator → EQ Eight → Main. |
| A-Reverb / B-Delay | 0 dB returns | Sends start down. Add only when the space or echo has a musical job. |
| Main | −6 dB | Glue present and bypassed. Establish the new balance before enabling bus compression. |

The starter preserves instrument settings and the per-piece drum treatment. It clears performance clips, freeze audio, guide references, locators, grooves and song automation. It resets the bass overlap cuts, upper-register rides and sectional amp moves. Mint saturation starts at 16% wet and bass at 22%. Some tonal EQ and pan remain as audition points. No rhythm, chord sequence, 6/8 map, vocal recording or existing song mix is embedded as a guide. Keep the empty lanes only while setting up. Remove unused tracks, silent clips and accidental blank measures from the working song.

**Dependencies and line check.** This Mac used Live 12 Suite, Kontakt 8 and the corresponding installed libraries, Guitar Rig 7 FX, the string rack and Live devices. Keep those libraries installed in place. If working on another Mac, verify plug-in format and samples. Rebuild missing devices from the names and routing below. The template is a local Live asset, separate from the Git checkout.

- Allow Kontakt to load before judging missing attacks. Check monitor modes, arm state, external input, sample rate, CPU, solo, Arrangement overrides and missing-media warnings. Preserve the system volume and mute state.
- In a disposable copy, place one sound at a time. At 120 BPM, play the eight drum rows below one second apart beginning at 0.5 s. Follow with a bass note, dead stroke and open note, then Mint, Storm, piano, strings and pad. Listen for 14 distinct instruments, correct pitch and no unintended doubling. A slow string patch needs time to bloom.
- The first test missed kick and hat. The second full pass sounded all 14 lanes. [Hear the check](</Users/tino/Documents/Skydive/Dos veces si sos vos Project/Notes/Listening/Captures/33-starter3.wav>). This tests the local instruments, not a microphone or every possible articulation. The installed starter has no test notes.
- If a part stays silent, verify MIDI activity, key map, Kontakt instrument and output, channel activator, rack and group path. Compare a known working instance. Replace only the faulty device on a copy, preserving downstream EQ and the performance. Replay from the preceding bar and from the locator. When reliable, freeze the affected song tracks individually and reopen. Unfreeze to edit the instrument. Keep the template playable and unfrozen.

## 5. Split the kit before detailed mixing

Keep a continuous source in the source revision. In the band Set give each physical piece one destination. On this project, eight separate Kontakt instances of **Abbey Road 70s Tight Kit Full** made the channels independent. These are separate instruments playing disjoint notes, not eight microphone outputs of a single instance. Keep mutually exclusive articulations and choke behavior together. Check resource use before duplicating large kits.

1. Audition the incoming map one note at a time. Listen to the neighboring key, soft and hard attacks, open and closed hats and chokes. The numbers below are the notes observed here. A new export can use a different map.
2. Duplicate the kit lane with its instrument, routing and clock. On each child keep only its assigned notes, preserving start, duration, velocity, expression and pickup. Keep related controller data where required. Report any unassigned note and identify it by ear.
3. Select all eight lanes and group them. Each child goes only to Batería, then Main. Remove the combined playback lane from this revision. Compare the multiset of source hits against the union of children, including duplicates. The original split preserved 803 drum events. Later arrangement cuts change the expected total.
4. Solo each piece, then listen in pairs, then the complete group and the vocal. Check that a change on one fader affects only that part. Do not move the overheads and room of every instance at once.

**Case settings retained as starting points.** HP denotes high-pass frequency in Hz. Other EQ entries give frequency in Hz followed by gain in dB. Each child has its own fader, pan, EQ, send and plug-in chain. These values are before local automation.

| Child | MIDI on this kit | Fader dB | EQ Eight and listening cue |
|---|---|---:|---|
| Kick | 36 | +1.05 | 102 −1.45, 260 −1.55, 2450 +1.4. Keep the attack intelligible at low level. |
| Snare | 38 | +2.20 | HP 78, 192 +1.35, 740 −1.25, 3150 +1.45. Separate snap from room and ring. |
| Hi-Hat | 42, 68, 76, 79 | −1.25 | HP 230, 6700 −0.85. Keep all openings and closures together. |
| Tom 1 | 47 | +1.40 | HP 65, 480 −1.15. Check the first fill. |
| Tom 2 | 45 | +1.10 | HP 58, 405 −1.15. Match the perceived descent. |
| Floor Tom | 43 | +0.65 | HP 42, 315 −1.4. Let the tail clear the bass entrance. |
| Ride | 51 | −0.75 | HP 170, 3450 −0.75. Listen against the consonants. |
| Crash | 49 | −1.25 | HP 155, 8000 −0.85. Preserve decay without washing over the next line. |

**Room and processing.** Start inside Kontakt. The Funk mixer had overhead and room microphones. Sala raised Room relative to OH for snare and toms by ear. No exact internal fader reading was logged. The later recall fix replaced the kick and snare instances. The saved toms carry Respiro Room. Verify the current snare mixer instead of assuming the earlier state survived. Marea added a separate snare reverb of 480 ms, 13 ms pre-delay and 8.5% wet. Keep the longer A return distinct. Turn each space off separately and listen through the next syllable.

The song’s drum Glue used 2:1, 3 ms attack, 0.2 s release, −26 dB threshold, 3.5 dB range, 38% wet and a 90 Hz detector filter. No external trigger. The song group was +6 dB. The starter resets it to unity, so judge gain reduction afresh. A loud accent may need a local fader move instead of more compression. On Velo the snare dropped 1.5 and 2 dB for two hits before “De pibe”. The kick and ride stayed intact.

## 6. Make the bass feel played

**Start with the player.** Agree with the drummer where to reinforce the kick, sustain through it, answer late or leave a hole. Mark the last consonant before each fill. Map string and fret choices, an open stroke, a softer returning finger and the point where the hand stops the string. Keep the quietest phrase playable. Check against the whole band before making every gap busy.

**Prime Bass Melody check.** Use the Melody instrument for authored lines. Check its octave switch, register and actual output by ear. On this rig MIDI 52 sounded 28 with octave-down off in an earlier lab check. A low source D was moved up in the early reconstruction. Neither observation justifies auto-transposing a new song. Confirm adjacent notes, repeated attacks and sustained releases. Use MIDI numbers because DAWs label octaves differently.

| Gesture | How to test | What to protect |
|---|---|---|
| Open fingered note | Establish MIDI 36 as the open articulation in this patch. Play two pitches at different touches and check a fresh clip start. | The fundamental rings and the next entrance starts in the intended articulation. |
| Short open versus muted pitch | Compare an earlier release with MIDI 37 muted articulation at matched level. Restore 36 before returning to open playing. Check switch behavior when held and released. | Choose the one that preserves the pitch and pulse. A mute can still be pitched. |
| Dead stroke | On the verified Prime Bass Melody instance a short B♭1, MIDI **46**, produces a percussive dead note. Release it before the next pitch. | A dry tap followed by the expected ringing note. Holding the key can change later notes. |
| Connection | Test an adjacent softer note for a natural hammer-on or pull-off. Try a slide only where a real hand would shift position. | No automatic ornament that changes the melody or a singer’s pickup. |

See [Native Instruments’ Prime Bass playing guide](https://docs.native-instruments.com/online-guides/prime-bass-manual/en/using-prime-bass) for the articulation and ending map. Re-test after changing patch or instrument. Never send this map blindly into a different bass.

### Ghost-note pass

- First play the kick and bass alone. Mark an unoccupied pickup just before a new root or the end of a held note where a player would damp the string. Reject a slot that already has a pitched pickup, a deliberate silence or a competing vocal attack.
- Test soft, medium and firm taps on a disposable copy. In Roce we tried velocities 34, 51 and 66. The louder strokes attracted attention. The proposed take uses 16 hits at velocity 27–42 lasting 0.049–0.069 quarter beats, roughly 50–73 ms here. Many lead the destination by about one sixth of a quarter beat. Do not paste that timing onto a new tempo or groove.
- Prefer gaps. A stroke over a sustain can stop the *audible* note early even when the MIDI duration is untouched. Use that only as deliberate hand damping. Listen through the following pitch and audition from a locator. Do not retrigger every root or add dead notes across a fast run.
- Verify that removing only the new stroke events recovers every original bass event. In Roce there are 248 existing events including switches plus 16 strokes. No additions in La mesa or the whispered ending. The best example is the pickup section just before “De pibe”. [Hear the isolated part](</Users/tino/Documents/Skydive/Dos veces si sos vos Project/Notes/Listening/Captures/33-bass.wav>).

### Tone and kick relationship

1. Get the touch right before EQ. If the high line sounds plastic, compare the exposed climb and the next low note solo, over the drums and beneath the voice. Preserve the recorded MIDI when Tino asks for tone only.
2. Pulgar placed Live Velocity **before** Kontakt. It reduced the effective attack on selected upper notes with varied output ceilings, restoring 127 between attacks. This changes the sampled response while leaving clip velocities intact. No randomizer. Its temporary Saturator output compensation was +1.3 to +2.1 dB relative to the existing trim. Match perceived level outside the test.
3. Madera shaped the first 16–94 ms of selected attacks by up to −2.3 dB, moved the 890 Hz bell from +0.8 toward −3.8 dB, relaxed 305 Hz from −1.25 toward −0.4 dB and reduced wet saturation from 36% toward 11%. Ámbar then adjusted the amp return and shelf below. These moves follow particular phrases. Rebuild them against the new score.
4. Choose where the bass carries weight and where the kick takes precedence. Fondo used HP 29 Hz, +0.65 at 68 Hz, +0.55 at 178 Hz and a section-dependent 101 Hz bell. The 78 Hz bell dipped at actual overlapping attacks. Its original maximum cut of 2.2 dB became about 2.68 dB in Marea. **This is timed EQ automation.** Moving a kick invalidates the old dips. Recalculate after edits. For an external sidechain alternative, specify source and tap, solo the detector, compare bypass at matched level and reject audible pumping or shortened bass answers.
5. The simplified La mesa passage went from 62 pitched attacks to 15 over bars 51–60. The sequence remained F♯, E, F♯, E, B, D. A strong first pulse, lighter second and some long holds made the silence before piano meaningful. Keep this as a solution to that lyric, not a density target.

## 7. Guitar playing and Guitar Rig

### Write the hand movement first

- Test the selected Kontakt **Melody** instrument. Establish articulation, octave and keyswitches by playing one pitch, its neighbor and an actual chord. Keep pattern triggers away from authored note ranges. The early Mint and Ruby parts required a 12-semitone adjustment. Verify sounding pitch anew.
- Give each chord a playable shape. Retain common tones when the hand can hold them. Decide the direction and speed of each stroke. On Mint an example opening downstroke spreads the four attacks across 0.057 quarter beats, about 60 ms here. Reverse the order when an upstroke makes sense. Separate string releases instead of ending the whole chord at once.
- Arpeggios should sound like fingers leaving strings ringing. Shorten a note where the same string is needed again. Leave a deliberate hole before a vocal intake. Adjust extreme notes first. Do not blanket-quantize or randomize for “humanization”.
- On Storm, let the fifth sustain almost into the next root. Seda brought the release to about 12 ms before the next root at chorus tempo. Check for a premature gate, keyswitch, hidden clip edge, overlapping same-string note or abrupt amp cutoff before adding gain.
- A response guitar should answer a specific thought. Give one phrase a different contour or remove it. Ruby’s increasingly sparse replies and the later Suitcase motif did not earn a place in this song. The final answer came from bass, Mint and the vocal space.

### Build three independent signal paths

Use the track’s Kontakt output into an Audio Effect Rack with two chains. **Directo** preserves the instrument output. The second chain hosts **Guitar Rig 7 FX**. Both feed subsequent track devices, then the track mixer. “Directo” means before this extra Rig. A sampled instrument can already include internal tone or room. Inspect that processing before adding another amp.

| Part | Amp and cabinet used in the later Sets | Direct / Rig base gain | Listen for |
|---|---|---|---|
| Electric Mint | Twang Reverb + Matched Cabinet Pro 13 | −1.45 / −16.5 dB | Clean chord definition under vowels. Retain pick detail without a brittle click. |
| Electric Storm Deluxe | Citrus + Control Room, Setup 2 | −1.4 / −24 dB | The fifth sustains through “vos” while the singer stays centered. |
| Prime Bass Melody | Bass Rage + Matched Cabinet Pro 25 | −0.35 / −26 dB | Fundamental survives the blend and the upper answer stays round. |

1. Solo Directo, then the Rig chain, then both. In Components, inspect amplifier input and output, drive, tone, presence and depth, cabinet model, mic position, blend and room. Check gate and compressor releases before blaming MIDI. Use separate instances for independent parts.
2. Pick the amp for playing response. Keep the cabinet fixed for the first comparison, then change only cabinet or mic. Match the output after each move. Check amp input peaks, latency, phase and bottom end in mono. If bass becomes hollow, bring back the direct path before boosting low EQ.
3. Add drive, dynamics, EQ, modulation, delay or reverb only for a named musical purpose. Keep the low end stable. The earlier bass test lost 1.8 dB in 35–75 Hz. More direct signal reduced that loss to about 0.6 dB. On Mint +7.5 dB drive with equal trim let the wet amount change between verse and chorus. Marea capped the stronger blends around 35%.
4. In Ámbar, upper-note automation added up to 10.5 dB of Rig chain gain and took up to 1.85 dB from Directo. The first test raised string noise. A 1.48 kHz shelf reached −4.6 dB and EQ output reached −1.35 dB on the strongest phrases. These are **relative** moves over the base gains. Do not apply them to an entire new track.
5. Verify the actual rack after reopening. A generic plug-in title is insufficient evidence of a loaded amp. Listen to the intro, the busiest chorus, a sustained end and the return to the low register. Save a clean option and a bolder option. Log the cabinet, any mic changes and whether Tino preferred the result.

**Earlier palette for alternatives.** Vidrio used Hot Solo+ and Control Room Pro on Mint, Hot Solo+ on Ruby, AC Box XV and Matched Cabinet Pro on Storm, and Bass Pro on bass. Bronce tested Tweedman plus Control Room 5 on Ruby alongside the three later combinations. Vidrio was Tino’s explicit pick at that stage. The later racks carried forward in the evolving Sets. Individual presets were never separately declared universal favorites.

## 8. Keys, orchestration and vocals

**Give the keys a reason to enter.** Sing a short original rhythm or interval shape. Ask whether the listener would recognize this song from it. Try it once, answer it later with a change in register or last note, and compare with silence. Keep hands playable, stagger releases, test sustain pedal resets, and avoid the singer’s main register during consonants. The quieter Piano Uno Dark line after “ascensor” survived because it sounds like a reply. Suitcase did not. Do not add a keyboard lane just because the template contains one.

**Strings and synth.** Shape real bow entries, staggered changes and releases. Let one upper note bridge a chord when the lyric needs lift. Give a pad its own later onset and shorter release. In the last refrain here the quartet releases before the repeat, then returns under “acá”. Onda leaves room for the snare and guitar. Compare the lift with both tracks bypassed. Keep the band dynamic without lifting Main. If using Maschine inside Live for a new texture or kit, keep the pattern editable, confirm Sound, root, incoming MIDI, audio return and phase, and avoid triggering the same part twice.

**Vocal guides and tracking.** The two Suno voices here remain guides. They are useful for stress, breath and masking decisions. For Tino’s recording use a dedicated dry audio lane, one monitoring path and separate monitor effects. Confirm device, sample rate, input, latency, gain and headphone routing. Arm only when ready, keep takes and comp alternatives, and preserve the singer’s choice. Revisit all guide-specific edits with the actual vocal. A breath can carry meaning. Velo lowered one by 1.8 dB and restored unity before the next word.

## 9. Mix, listen and deliver

**First balance.** Start with the quietest lyric and loudest refrain at the same monitor level. Set headroom with clip and track gain. Check kit and bass in mono, add rhythm guitar, then power guitar. Add answering colors one by one. Bring voices back frequently. In the current mix Mint and Storm sit approximately 23L and 24R in Live. Listen for symmetry, not matching numbers. Check the bass answer when the guitars drop out.

**Trace every path.** Review each channel, group, return and Main. For each compressor or EQ duck write the clash, source, tap, target, attack, release, depth and bypass result. If an external key offers no audible benefit leave it off. The example used kick-timed bass EQ and internal detector filters on Glue. A-Reverb supplied ambience. B-Delay had no active sends in the final balance. Check that a return is not feeding itself, and that sends do not reintroduce a muted reference. Use independent vocal space, small kit room and amp ambience only where they clear the next entrance.

**Local fixes first.** Listen through once without stopping. Log time, lyric, cause and smallest useful move. Repeat each suspect passage in stereo, mono and at low level. Check solo only to diagnose. Use track automation for an isolated peak, syllable, guitar or string handoff. Avoid changing the entire compressor because one snare hit sticks out. Main on this song used −6 dB, Glue at 2:1 with −13 dB threshold, 1.15 dB range and 72% wet. Soft clip off. This example is an unmastered mix.

**Matched comparisons.** Use the same boundaries and enough lead-in for the instrument to initialize. Capture the handoff to the next line. Measure integrated loudness per excerpt, attenuate the louder clip by the difference outside the mix chain and recheck. Aim for about 0.1 LU agreement where practical. Compare A then B with a short labeled gap. Do not normalize the stereo and mono versions separately when measuring fold-down. Use (L+R)/2 and compare with the same signal on both channels. Check low-end cancellation as well as overall loudness. Check the exact source and pass if a render and playback disagree.

**Recall and housekeeping.** Save from Live after listening. Reopen and check plug-ins, early hits, clip seams, automation overrides, tempo, transport, loop, solo, arm, freeze references, first and last note. Use Collect All and Save where appropriate for local media. External libraries and plug-ins stay installed. Fit Arrangement height and width. Preserve intentional space and decay, remove unused tracks and material, and leave a clear start cue. Use the song log to identify any interrupted test. A 24 kHz system capture is useful for diagnosis. Render full-resolution audio through Main for delivery.

**Mastering is a later decision.** Confirm the approved mix and whether the vocal is final. Preserve an editable unmastered Set and approved stereo mix. Make a separate mastering revision, set a delivery target from the intended release, compare at matched loudness, and check translation, dynamics, transients, mono, true peak, start, end and tail. Render only the agreed formats. Dither once at final bit-depth reduction when needed. Verify the actual exported file by playing or reimporting it. Document dry and processed stems separately, including unavoidable baked processing. Never label a guide listening file as an approved master.

### Recovery table

| Symptom | First check | Recovery |
|---|---|---|
| First hit missing | Kontakt load state, MIDI key and channel activity | Replay with lead-in. If persistent, test a known good instance on a copy, freeze individually and reopen. |
| Bass loses its low end | Direct versus Rig versus both, matched and mono | Reduce the extra path, check alignment and cabinet, then retest low and high phrases. |
| Bass sounds synthetic up high | Repeated velocity, sample zone and open-switch state | Test softer input before Kontakt. Compare the low return and adjust level separately. |
| Storm chord dies early | MIDI release, clip boundary, gate, switches | Hold the appropriate string longer and verify the next root still speaks. |
| Timing drifts | Wrong pulse unit, offset, tempo changes or Warp | Anchor source audio. Compare an early, middle and final hit and map the clock anew. |
| Live audio reads Off | Inspect input/output, rate, route, CPU and actual device availability | Preserve system volume. Reconnect the intended device or use an authorized output. The TOZO connection once reported 16 kHz. Verify playback after recovery. |
| Device import crashes | Last successful revision, device mappings and dependencies | Isolate the failing copy. Add a fresh native device in Live and recreate settings. Check recall before continuing. |
| Bridge or Skydive disconnects | Existing job, Downloads, current Set and audio path | Reconnect and resume at the last verified step. Keep offline checks separate from Live listening. |

## Case record

### Dos veces si sos vos • The three clocks

**Story.** A flood, a childhood memory and an impossible signal. First the singer needs guidance, then remembers the code, then asks someone who died to answer. Protect the reveal at “enterré”. Let “Una… Otra…” finish the thought. This explains the clean space, two replies and the decision to avoid another constant melodic part.

| Clock | What it means |
|---|---|
| Original brief | D minor, Drop D idea, 136 bars in 6/8 at 90 quarter BPM or dotted quarter 60. Target 4:32. Verse endings carry the pre-chorus lift so the question can arrive immediately. |
| Liked Suno version | [Exact take e5ea8a3e](https://suno.com/song/e5ea8a3e-5214-4b45-93fb-77ba5f471deb), 4:51.840. F♯ minor MIDI tag. Treat each generated pulse as an eighth in variable 6/8, roughly 57–60 quarter BPM. Initial working correction +185 ms while keeping source WAVs fixed. |
| Current arrangement | 4:24.042 listening render. Starts on former Cobre bar 3. Markers below are for the current cut. Do not reuse the old offset, source bar numbers or tempo on new material. |

**Generation.** Six v6.1 drafts in abletonAstro. Four at 38% Weirdness and 82% Style Influence, two at 52% and 74%. Manual Spanish lyric, full vocal, no Audio Influence in those passes. The original plan asked for close Rioplatense baritone, a low drone, two isolated harmonics, a long distorted swell, sudden quiet and whispers. The selected refrain uses “la luz de las sirenas”. Strings and synth came later as separate musical decisions. Use the [original brief folder](</Users/tino/Documents/Skydive/Dos veces si sos vos Project/Notes/Original brief>) for Plan.md, Produccion.md, Guia.mid, Letra.txt, Style.txt and the exact Suno.txt.

**Source inventory.** Reference WAV, original ZIP and nine matching MIDI and 48 kHz stereo audio parts. Lead vocals, backing vocals, drums, percussion, bass, guitar, keyboard, strings and synth. See Notes/Originals.sha256 and Notes/Sections.csv for original evidence. The section CSV describes source time. Current Live locators take priority after cuts.

**Bridge experiment.** The plan initially proposed a second harmonic. The actual test asked whether a late bass entrance let the interlude guitar speak. Skydive prepared only generated guitar and drums from 161.675458–179.983240 seconds, six bars of 6/8 at 58.9913 quarter BPM. No vocals or private recordings. One v6 Pro submission because Bridge lacked 6.1. Requested isolated dry fingerstyle bass, sustained roots and a two-note pickup. Both 18.28 s returns entered early and sounded colored. The comparison in 04 started 9.154 s into each return at old bar 56, B1 −3.59 dB and B2 −0.23 dB. A was restored after hearing both through the next vocal. A was a producer preference, not a separate singer approval. The original returns and cost caveat are in [Notes/Bridge.md](</Users/tino/Documents/Skydive/Dos veces si sos vos Project/Notes/Bridge.md>). Do not assign the entire account balance change to this job.

### Current listening map

| Bars | What to check |
|---|---|
| 1–6 Entrada | First kick, Mint spread, snare pair at about 0:10 and the bass pickup. |
| 7–17 Sienes | First consonant and the exposed bass climb after “día después”. |
| 18–26 Dos veces I | Storm sustains, bass answer and release of the vocal. |
| 27–31 Respuesta | Dead strokes, two snare accents at 1:29 and 1:35, then room for “De pibe”. |
| 32–43 De pibe | Quiet return and the lift into “tercer piso”. |
| 44–50 Dos veces II | Keep the power chords connected. Preserve the tiny gap into La mesa. |
| 51–60 La mesa | Sparse pulse. Hear the breath at 2:47 and the space after “ascensor”. |
| 61–62 Suspensión | Piano answer. Do not fill the rest by default. |
| 63–66 No puede ser | Repeated vocal and the growing bass response. |
| 67–70 Enterré | Emotional reveal, kit entrance and snare pickup. |
| 71–77 Dos veces III | Bass and guitar under “sirenas”. Quartet and synth under the last “desde acá”. |
| 78–81 Desde acá | Let the texture fall away. |
| 82–83 Una / 84 onward Otra | Whispered signals, last bass release and full decay. |

### Decision history

| Set | Decision and consequence |
|---|---|
| 01 Sources · 02 Pulso AB · 04 Reconstruccion | Continuous original, then controlled Bridge comparison, then the reopened reconstruction. A active, B alternatives muted. No separate 03 is documented. |
| 05 Base · 06 Pulso · 07 Sienes | Replaced rhythm sources with editable Abbey Road and Prime Bass. Fewer verse snare ghosts, closed hats and longer bass releases. Tino liked the rhythm section. |
| 08 Banda Base · 09 Ensamble · 10 Sirenas · 11 Banda | Preserved sources, auditioned guitars, consolidated unreliable separate percussion onto the kit, added 21 hat strokes and established the band with vocal guides. |
| 12 Mezcla Base · 13 Aire | First depth and automation comparisons. Kept the rhythm performances. |
| 14 Estela → 15 Respiro - Arcos | Tino chose Estela and then Respiro. Later quartet re-entry and shorter pad gave the final title a lift without moving Main. |
| 16 Pulso Fino → 17 Sala | Split the kit, added independent processing, worked on room, bass weight and sustained Storm. Tino chose Sala. |
| 18 Fondo → 19 Hilo | Kick/bass EQ and alternate cut preview. Ruby reduced to 60 notes with intentional omissions. Tino chose Hilo and initially kept the break. |
| 20 Seda → 21 Vidrio | Pick direction, chord connections, parallel rigs and component adjustments. Checked mono. Tino chose both in sequence. |
| 22 Bronce → 23 Nácar → 24 Cobre | Amp and cabinet alternatives. Seven middle bars removed in the working arrangement, preserving the pickup. Six Mint strokes softened. Ruby gave way to Suitcase and its expanded 123-note part. |
| 25 Entrada | Tino clarified that old bar 3 should become the opening. Removed two bars, moved the early kick and crash to the first beat, carried the tempo and EQ edits forward. Tino chose Entrada. |
| 26 Dos → 27 Clara | Tried a recognizable short Suitcase motif. Tino disliked Suitcase. Removed the lane entirely, kept Piano Uno and the space around Mint. |
| 28 Marea | Tino chose the mix with clearer snare, short room, group and Main Glue, less Mint saturation, bass overlap control and revised depth. Replaced intermittent kit instances and froze kick and snare separately. |
| 29 Madera | Tino chose the simpler bridge, softened high bass tone and opening drum trims. Bass notes outside 51–60 stayed intact. |
| 30 Pulgar → 31 Ámbar | Softer sampled response and a controlled parallel amp blend. All 248 existing bass events retained. **Ámbar is the last explicitly selected mix.** |
| 32 Velo | Requested fine-tuning. Snare at 29 and 31, breath before “En el bolsillo”, Storm up to −0.85 dB under “desde acá”. Full comparison rendered. |
| 33 Roce | Proposed 16 dead strokes over Velo. Restored the active lead guide for comparison. All prior bass events retained. Tino has not yet selected between the two most recent proposals. No master or final singer take approved. |

### What to play at the next handoff

- [Ámbar → Velo](</Users/tino/Documents/Skydive/Dos veces si sos vos Project/Notes/Listening/Three rides - 31 Ambar then 32 Velo.wav>). Three matched pairs start at 0:00, 0:28 and 0:48. Listen for the two snare hits, breath and final strings.
- [Velo → Roce](</Users/tino/Documents/Skydive/Dos veces si sos vos Project/Notes/Listening/Ghost notes - 32 Velo then 33 Roce.wav>). Each pair plays Velo then Roce, one second apart. Opening at 0:00, instrumental answer at 0:16, second refrain at 0:44, last refrain at 1:08. Decide whether the muted stroke makes the next pitched attack feel more human.
- [Full Roce listening pass](</Users/tino/Documents/Skydive/Dos veces si sos vos Project/Notes/Listening/Captures/33 Roce - listening.wav>). 48 kHz stereo, 24 bit, 4:24.042. Approximately −23.69 LUFS integrated and −3.77 dBFS sample peak. This is a working mix with guide vocals. The local template line check is a separate test.
- Velo measured about −23.70 LUFS, −3.77 dBTP estimated and a 0.26 LU stereo-to-mono change. Neither figure is a target for another song.

### Suceder · What changed the groove

During *Nocturno*, Tino asked whether the drum pattern had changed. The seven acoustic parts still matched. The electronic layer had introduced another set of accents. Tino liked the pulse and wanted more room to hear the drummer. The useful distinction for the next song is between what the player did and what the listener hears the whole band doing.

#### What worked

| Listen in Suceder | What helped | Experiment for another song |
|---|---|---|
| 0:28–0:32 · between vocal lines | A separate Abbey Road pass put quiet snare and closed hat strokes in the gaps. The hat peaks were about 22 dB below the ghost snares before balancing. | Listen to the rendered strokes in the band. Shape individual attacks before lifting the entire kit. Leave the next sung pickup clear. |
| 1:18 and 2:32 · answers after the vocal | Editing Metal · Máquina from 508 to 328 hits gave the replies space. Removing doubled hats and aligning shared hits kept the independent syncopations audible. | Mute the electronic layer alone. Decide which hits reinforce the player and which answer them. Keep the answer audible through the next entrance. |
| 2:51–3:12 · instrumental break | The original guitar carried sustained phrasing alongside Komplete parts. Moving levels by phrase let the guitar hand the foreground to the pulse. | Compare the source alone, the replacement alone and a deliberate blend. Check the loudest chord and the quietest release for doubling. |
| 3:07–3:30 · repeated bass notes | Prime Bass kept all 433 pitches and starts. Small velocity changes on 50 notes and earlier damping on 32 gave the repeats a different touch. | Compare 31 Relieve and 32 Tacto. Try changing the release on one repeated figure before touching timing. Protect fills and long notes. |
| 3:33–3:44 · radio voice | A narrower voice and the echo after the last word made a single thought sound distant. The return to a close voice completes the effect. | Pick the line that changes the listener’s point of view. Audition the effect through the first untreated line. |

#### What caught us out

- **The source clock moved.** The brief proposed 96 BPM. The chosen take ran at 91.3. Recheck the map against the selected audio and retain an unwarped reference. Closely matched piano attacks still left uncertainty about pad voicings and releases.
- **A room can double the kit.** In the extra Abbey Road instance we isolated the M50 room pair and muted the close and overhead channels. Solo the return, then bring it under the kit. Back off if the snare loses its leading edge.
- **MIDI can survive while audio disappears.** Early renders lost snare or toms even with notes present. Reopen, freeze without flattening when needed and check actual audio at a known hit for every piece, especially rare fills. Repeat after unfreezing.
- **A louder master can hide a weaker attack.** Keep a full-resolution mix print and a separate mastering Set. Match loudness for the comparison. Check a quiet ghost note, a chorus, the last full-band entrance, mono bass and the complete decay. The settings and loudness belong to this song.

The private session log at `songs/suceder/Plan.md` records revisions and open decisions. These are listening experiments. Tino still chooses the final balance.

## Song sheet

Copy this block to the next project README. Replace blanks as decisions happen. Put the newest decision first. Keep this short enough that a new producer can resume without reading the chat.

~~~markdown
# Song / artist
Current Set and folder —
Last approved by Tino —
Current proposal and rollback Set —
Story change and line to protect —
Key / vocal range / meter / pulse unit / tempo changes —
Section map, duration, energy and one experiment —
Lyrics and style files —
Suno workspace / version / take IDs / settings —
Single liked ID, URL and time verified —
Source WAV / stem and MIDI counts / missing or baked processing —
Clock anchors / lead-in / warp / locator map —
Bridge question / approved guide files / attempt and cost —
Bridge model / returns / timing / level match / A or B —
Skydive revision / reopened playback / pending evidence —
Band routing checks / source revision / MIDI comparison / exceptions or pending work —
Kit map / room / routing / freezes / cold start check —
Bass register / touch / ghosts / kick conflicts —
Guitar and bass racks / cabinet / direct and wet levels —
Keys and texture roles / parts intentionally omitted —
Voice status / dry take / monitoring / comp —
Mix changes / sidechain map / stereo, mono and quiet checks —
Listening files and comparison switch times —
Master status / delivery requirements / verified files —
Open question for Tino and next action in Live —
~~~

For each revision add one line with the change, the reason, the comparison location, what was heard, what was measured, who decided and what remains open. A correct handoff can say “not heard yet”.

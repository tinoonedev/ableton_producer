# AstroStudio AI · From a bedroom sketch to a finished record

**Proposed implementation plan · 18 December 2026**  
[Product scope v2.0](ASTROSTUDIO_PRODUCT_PLAN_V2.md) · [First sprint](ASTROSTUDIO_SPRINT_01.md) · [Music theory and composition](ASTROSTUDIO_MUSIC_THEORY_PLAN.md) · [Existing studio tools](BUILD_PLAN.md) · [Production practice](../production/ABLETON_PRODUCTION_PLAYBOOK.md)

## The first session worth repeating

> “Here's my guitar riff. Give me three ways into the chorus. Keep my timing. I want to sing over the last two bars.”

Play the untouched riff. Mark where the chorus arrives, where the singer needs air and which notes are untouchable. Offer three short performances against the same backing. In A the bass follows the kick and stops before the line. In B it holds across the gap, keeping the tension alive. In C it answers only after the breath, making the singer sound alone for a moment. Play them at matched loudness with the original available. Keep one, combine two or reject all three. Reopen tomorrow with the same sound, editable notes and a record of the choice.

**First success measure** — Would the singer keep a part for a recording, and can we change just its ending without disturbing anything else? Track time to first useful audition, number of attempts, manual repairs and what survived the next session. A fast render that nobody wants to keep counts as a rejection.

## What we can reuse

| Evidence from the initial inspection | Engineering consequence |
|---|---|
| Five existing Node tests passed. Dos cafés validates eight bars and six MIDI files. | Keep schema 1 and its strict Forge checks. A guitar-only sketch must work without fake drums, bass or vocals. |
| Sol de plomo has saved Sets, Forge sources, audio comparisons and patch observations. It lacks the same song.json workflow. | Add a read-only inventory and an optional companion file. Never infer that an old MIDI file matches the latest Set. |
| Producer Pal 2.6.1 connected read-only to Live Suite 12.4.7, Cuerdas 22, 100 BPM, 4/4. | Read session context where supported. Verify in Live before changes. Follow the [bridge trial](PRODUCER_PAL_INTEGRATION_PLAN.md) separately. |
| M1 Max, 32 GB unified memory, about 71 GiB free at inspection. | Measure again before downloads. Try one local model at a time with Live idle, then alongside an actual project. |

No generation model, render automation, quality score or release date has been validated by this plan.

## Delivery sequence

Effort ranges are planning estimates for one developer with artist listening sessions. Re-estimate after the first real render. Work on model evaluation and instrument calibration can overlap after the file contract is stable.

| Release | Effort | Build and demonstrate | Exit decision |
|---|---|---|---|
| 0 · Foundation | 1 week | [Sprint 01](ASTROSTUDIO_SPRINT_01.md). Read a riff, mark eight bars, protect the source, compare three fixture renders and recover the choice. | Safe to spend time generating real takes? |
| 1 · First useful session | 2–3 weeks | Run the prompt pilot below. Develop an artist-selected idea with independently editable bass and drums. Print a rough, aligned WAVs and MIDI. | Can we keep a part, change two bars and reopen it in Live? Track model and instrument results separately. |
| 2 · Play against my recording | 3–5 weeks | Import guitar, vocal memo, MIDI or demo. Generate one requested instrument at a time, including guitar or keys. Run the existing-song pilot. | Does it follow a human performance through a pickup, stop and return? |
| 3 · Produce a song | 2–4 weeks | Carry one motif through a whole arrangement, rehearse a lead, record when ready and compare revisions. | Can the singer finish a pass and request a different bridge while the chosen verse survives? |
| 4 · Engineer a mix | 3–5 weeks | Review a real multitrack session, compare an arrangement fix and a processing fix separately, recall the winning mix. | Does the preferred version solve the issue at matched loudness without hurting another passage? |
| 5 · Finish and expand | 3–6+ weeks | Approved mix through mastering preview, delivery checks and repeatable six-genre evaluation. | Sign off each workflow independently. Publish no music automatically. |

**Critical path** — Safe input → shared clock → verified render → in-context audition → explicit selection → selective revision → recall. Start the audio-model experiment early. If it fails, continue making usable parts from original riffs and MIDI while keeping prompt generation open.

## Feature backlog by studio job

P0 covers the core recording workflow across releases 0–4. P1 follows a successful real song. A feature earns “ready” only with a saved example, a failure test and a listening result where sound matters.

### 1. Songwriter and arranger

- **P0 · Brief to music.** Accept a sentence, lyric fragment, hummed melody, chord chart, audio or MIDI. Capture language, story, turning point, constraints, unwanted clichés and the phrase that must survive. Offer 3–5 ideas with tempo, key confidence, motif, energy curve, form and a playable sketch.
- **P0 · Understand the source.** Offer beat/downbeat, tempo, chord, key and section estimates with time ranges and uncertainty. Preview half/double tempo and pickup alternatives. Let the singer correct the map. Preserve free timing and use a manual map when analysis fails.
- **P0 · Develop the favorite.** Store motif landmarks and section jobs. Compare an early hook, a delayed payoff and a stripped return. Check the last two bars into every entrance. Support section replacement, extension, breakdown, alternate ending and a deliberate silence. Show the proposed changes before rendering.
- **P0 · Write for a voice.** Map Spanish stress, breath, vowels, pickups and provisional range. Offer two contours, a transposition test, count-in, lyric sheet, guide and guide-free backing. Adapt to the actual take. Keep final lead and taste with the singer.
- **P1.** Spanish and English harmony guides, doubles, authorized synthetic guide voices, alternate acoustic arrangements and adaptation using only explicitly authorized material.

### 2. Session instruments and audio generation

- **P0 · Audio route.** Benchmark ACE-Step first. Evaluate ACE Music v1 Flash and HeartMuLa only after checking exact release, terms, hardware, dependencies and capabilities. Test text generation, continuation, regional edits, conditioning and isolated output independently. Disable unsupported operations. Store the prompt, version, settings, seed if supported and actual audio.
- **P0 · Editable route.** Write musical gestures at sounding pitch. Translate them only through a tested instrument profile. Save the neutral MIDI, mapped MIDI, editable Forge project, patch details and actual print. Check timing, velocity, articulation and release after reimport.
- **P0 · Hybrid route.** Use authorized demos to suggest a form or motif. Confirm uncertain transcription. Replace one part at a time against the unchanged backing. If only a stereo reference exists, disclose the limits of removing the old part. Label separation, residual bleed and approximate MIDI. Never offer a doubled original as an isolated replacement.
- **P0 · Performance controls.** Select section, role, intensity, density, register, timing feel, protected gaps and relationship to another player. Change one dimension at a time for targeted revisions. Include musical context on either side while restricting writes to the selected span.
- **P1.** Kit mic outputs, additional guitar articulations, custom Maschine kits, resampling, layered textures and playable patch favorites with recall tests.

| Player | First musical test | Required evidence |
|---|---|---|
| Drumforge → Abbey Road 70s | Hold the pulse through a vocal pause, then compare a restrained pickup. | Kick, snare, hats, cymbals and used toms at three velocities. Check hand feasibility, choke, room tail and duplicate routing. |
| Bassforge → Prime Bass | Compare tight kick unison, held tension and a late answer. | Probe MIDI 48, 52, 55, 59, 64. Earlier patch sounded two octaves down. Recheck playable zone, mute, switches and resets. Block universal MIDI from this patch. |
| Guitar | Compare a recorded DI with a picked Mint reply. Test Ruby and Storm for heavier parts and Strummed Acoustic for chord patterns. | Check sounding octave, string reach, pick order, damping and amp path. Flag exposed riffs that need the artist to play. |
| Keys, strings and texture | Leave a gap for the singer with independent key releases, a bow lift or a swelling pad. | Check adjacent notes in one sampler zone, sustain, release and mono balance. |
| Maschine inside Live | Route one pitched Sound and one kit contribution. | Map pads, channel and outputs. Verify a single sequence source, mid-song start and saved recall. |

### 3. Studio producer and session memory

- **P0.** Resume with the last audible revision, protected choices, rejected ideas and one open question. Distinguish artist decisions from proposals. Keep preferences song-specific unless adopted more broadly.
- **P0.** Provide a section map with harmony, energy, player entrances and space for the lead. Link comments to a bar, time and revision. Compare whole takes or selected phrases. Offer “keep the original”, “neither” and a written reason.
- **P0.** Prepare the tracking path, check monitoring and input, keep dry takes, propose phrase comps and audition crossfades. Record only when the singer is ready. Save alternatives before tuning, warping or consolidation.
- **P1.** Local audition dashboard with synchronized playback, blind labels, revision differences, searchable decisions and favorite sounds. Build only if the existing Codex and Live workflow becomes cumbersome.

### 4. Mixing engineer

- **P0.** Start with a listen when available. Separate heard observations, measurements and hypotheses. Rank up to three problems by musical impact with time, affected word or instrument, reversible remedy and reason to undo it.
- **P0.** Measure sample peaks, estimated true peaks, integrated and short-term loudness, crest factor, DC, clipping, silence, spectral balance, transient density, noise indicators, stereo correlation and mono changes. Identify possible masking from aligned stems. A stereo bounce alone cannot establish the guilty channel.
- **P0.** Test level, note length, timing or register first. Where justified, compare EQ, compression, de-essing, noise treatment, saturation, amp, panning, room, delay, automation and bus balance. Inspect every channel, group, return and Main using the [sidechain map](../production/ABLETON_PRODUCTION_PLAYBOOK.md#sidechain-map). Verify trigger, recovery and bypass.
- **P0.** Save dry, bypassed and processed alternatives as appropriate. Record device, preset, parameters, gain trims, routing and before/after metrics. Apply supported changes in a working Set and verify recall. Keep unsupported settings as proposals.
- **P1.** Recallable tracking and mix templates, alternate monitor checks, reference passage library and track-specific automation suggestions.

### 5. Mastering and delivery

- **P0.** Provide a checked unmastered print and requested assets. Verify first transient, end, tail, missing media, routing and guide exclusion. Reimport or play the render.
- **P1.** After mix approval, set the intended destination and compare bypass with optional EQ, dynamics and limiting. Match playback levels, check quiet lines, loud transitions, small speakers, headphones and mono. Return to the mix if the problem belongs there.
- **P1.** Versioned listening master, distribution files, instrumental, no-lead mix, grouped stems and alternate edits on request. Record sample-rate conversion, bit-depth reduction and dither decisions. No universal loudness target.

## Architecture and ownership

| Component to build | Owns | Boundary |
|---|---|---|
| studio.mjs + studio/ | CLI, request validation, revisions, locks, instrument profiles, job queue and reports | Keep existing check and resume behavior. File-based jobs first. |
| Local Python audio worker | Decode, measure, align, analyze musical timing and prepare previews | Use an isolated environment, pinned dependencies and JSON input/output. Test with known signals. |
| Model adapters | Capability discovery, resource estimate, generate, cancel, report errors | Separate environment per incompatible stack. Start one job at a time. No private audio leaves the Mac without opt-in. |
| Forge adapters | Read saves, preserve manual edits, map gestures and compare exported events | Test fresh browser reopen and export, including late grid edits and meter grouping. Retain original bytes on mismatch. |
| Ableton Live | Audible arrangement, instruments, effects, comping and rendering | Inspect transport and Set first. Save As in the project folder. Use UI and files, verify playback and reopen. No direct Set rewriting. |
| Artist | Approval, lead performance and release decisions | A render, a high score or a preferred preview never grants permission to replace a protected take. |

Add SQLite only if searching files becomes slow. Add a loopback service only when a second client needs it. Keep model-generated text as data. Validate paths, formats, limits and parameters before any worker runs. Reserve room for temporary files, stop before exhausting disk and never clean up originals or takes automatically.

### Shared data contract

Keep [existing song folders](BUILD_PLAN.md#1-make-one-song-recallable). Add versioned companion documents. Store private media and run records locally outside tracked examples.

| Document | Minimum content |
|---|---|
| SongPlan | Stable song and section IDs, parent revision, brief, protected material, 960 PPQ, tempo and meter maps, bar groups, pickup, chord confidence, motif anchors, roles, voice and reference intent |
| TakeRequest | Parent hash, context assets, target role, inclusive start and exclusive end ticks, allowed changes, locks, provider, count, seed and resource limits |
| Asset manifest | ID, relative path, SHA-256, source and rights, native/transcribed/generated/rendered/separated origin, processing stage, patch, sample rate, channels, start, frame count, tail, bus and return policy |
| Review and decisions | Measurement version, listening window, comparison gain, blind order, votes, reasons, status, scope, timestamp, actor and next action |

Store immutable revisions with explicit parents. Stage output in a fresh directory, validate, then publish atomically. Recheck parent hashes and locks before commit. A stale parent creates a conflict. Rollback selects a previous revision. Preserve rejected attempts. Reopen an interrupted job as incomplete and retry under a new ID.

**Timing and delivery** — Derive frame positions from cumulative musical time, rounding only at the destination. Preserve pre-roll, rests, natural delays, notes crossing boundaries and declared tails. Start with constant-tempo 4/4. Keep existing mixed-meter data intact and handle changing-meter Arrangement work in Live's UI. Flag unsupported ramps. Use a shared origin and project-native rate or 48 kHz, typically 24-bit WAV, normalization off. Distinguish individual tracks from grouped stems, dry from processed, and shared effects from isolated prints. Document when nonlinear buses prevent exact mix reconstruction.

## Listening and release tests

| Pilot | Procedure | Evidence to keep |
|---|---|---|
| A · Blank page | Original grunge brief, D minor, 110 BPM, 4/4, 8–16 bars. A narrator almost admits a mistake, then stops. Three ideas using a riff, a bass-led answer or a sudden empty bar. | Identical brief and attempt budget per provider, actual tempo and key, raw audio, resource use and artist's reason to develop one or none. |
| B · One player | Against a chosen riff, produce three bass alternatives with drums fixed. Then freeze the chosen bass and compare three drum parts. | Original backing, isolated renders, editable sources, matched full-context previews, timing check and decisions. |
| C · Existing Set | In a Save As copy of Cuerdas 22, compare bars 53–56 with revision 20 as context. Preserve drums and bass. Test one shorter cello release against unchanged keys, with lead-in and tail. | Matched comparison within 22, unchanged other parts and answer to “Does the keyboard reply become clearer without losing the cello line?” |
| D · Full record | Expand a chosen sketch to a whole song. Revise only a bridge, rehearse and record when ready, review one mix move and verify the requested print. | Reopened Set, preserved takes, aligned assets, mix decision, handoff manifest and recall in a fresh chat. |

**Listening protocol.** Randomize presentation and hide provider names. Use identical windows, one playback gain per candidate and no limiting to win a comparison. Aim within 0.5 LU on valid measurements, then check by ear. Flag silence, unreliable short clips and unmatched comparisons. Score 1–5 for originality, realism, groove, emotional expression, arrangement, production, intent and stem usefulness. Record vocal intelligibility, pronunciation and phrasing separately. Mark unavailable evidence as untested.

**Proposed expansion rule.** Require technical checks to pass, an artist-kept example for each core workflow and one full song recalled after reopening. If two rounds fail for the same musical reason, change the arrangement, provider or performance method before generating more. Keep failures in the denominator. Compare against an authorized baseline such as Suno only on equivalent briefs with equal selection budgets. No parity claim from a pilot.

### Independent tracks · Fui yo

The [T09 arrangement](ASTROSTUDIO_MUSIC_THEORY_PLAN.md#t09--fui-yo) provides a local test for pilots B and D. The singer has yet to select a part. This test covers reconstruction and recall. The first player comparisons follow below. The artist selection and performance review remain open.

Run `node studio.mjs stems fui-yo` after `node studio.mjs arrange fui-yo --audio`. The [command](../../studio/stems.mjs) checks the source revisions and creates or reopens `~/.astrostudio/sessions/fui-yo-stems/r01/`. It requires the archived T05 bass print, T07 guide revision and T09 score and mixes. A fresh render also uses the local Core Library kit and Python audio environment.

- Start every WAV at 1.1.1, 110 BPM, 4/4, Warp off, centered at unity. Use bass and drums plus **one** piano file. Choose `keys.wav` for the three-note reply or `space.wav` for the exposed vowel. Add `guide.wav` for the instrumental melody. Mute the stereo rehearsal mixes when playing these tracks.
- The five MIDI files match the score through bar 44. Bass uses sounding pitches. Its WAV contains the original Live print in bars 5–12 and synthesized bass elsewhere. Each stereo float32 WAV spans 4,656,000 frames at 48 kHz including a one-second tail. No normalization, limiting or dither was applied to the individual exports.
- The [renderer](../../workers/audio/stems.py) checks all four combinations against the T09 stereo files. The largest measured absolute sample error was 2.98 × 10⁻⁸ of full scale. A second render matched every file hash, and recall rejected an altered test copy. The manifest lists the combinations and source hashes. See `qc.json` for peaks and residuals. The [Pistas 02 playback check](../production/SESSION.md#fui-yo--pistas-02--19-december-2026) verified the saved MIDI, compared the separate tracks with a stereo reference across bars 12–13 and auditioned both piano parts at the bridge.

### Pilot B · Fui yo rhythm comparisons

Run `node studio.mjs players fui-yo` after the stem pack is available. The [score edits](../../studio/players.mjs) target “pie” on beat three of bar 40. Compare a shorter release, a longer release or an octave lift on the last bass note. Separately, move the last kick an eighth early or late, or omit it. The original bass remains the drum test reference pending a choice.

The [worker](../../workers/audio/players.py) saves six full-length isolated WAVs alongside the corresponding MIDI files and two comparison WAVs in `~/.astrostudio/sessions/fui-yo-players/r01/`. Play each comparison from the beginning. Passes start at 0, 8.73, 17.45 and 26.18 seconds. The original comes first, then A/B/C in the order stored in the manifest. The same four-bar window measured within 0.10 LU across bass passes and 0.03 LU across drum passes at unity. Verified each excerpt against the stem sum and checked [Live recall](../production/SESSION.md#fui-yo--ritmo-03--19-december-2026). Record a preference or rejection separately for each instrument.

### Six-genre evaluation set

Reserve three original, unseen briefs per genre and three candidates per brief, **54 candidates per approach**. Start small and expand only after the pilots. These are listening questions, never rules for this band.

| Profile | Example question |
|---|---|
| Grunge | Does the loud entrance feel earned when the vocal stays quiet? |
| Alternative rock | Can the harmony change the meaning of a repeated figure? |
| Psychedelic rock | Can an evolving texture carry a transition while the pulse stays legible? |
| Indie rock | Can a sparse reply make the refrain memorable without crowding the lyric? |
| Acoustic rock | Do string releases, room and breath sound believable when exposed? |
| Latin American rock | Does the groove support the chosen regional phrasing? Test Argentine Spanish stresses separately from other regional briefs. |

At each release, record the test files, failures, actual listening results, resource costs and next decision. Keep unanswered musical questions open. Exclude live performance, automatic distribution, unrestricted plug-in control, third-party training without rights and a second DAW from this build.

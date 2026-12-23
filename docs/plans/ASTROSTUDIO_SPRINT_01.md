# Sprint 01 · One riff, three takes, one recoverable decision

[Full roadmap](ASTROSTUDIO_ROADMAP.md) · [Studio conventions](BUILD_PLAN.md)

**Target** — In roughly five working days, prove that three aligned alternatives can travel through the studio without damaging a source. Use synthetic fixtures first, then an original scratch performance. A fixture proves the software path only. Real generation and musical approval have separate gates.

## Start here

Run from the repository root. These commands exist today.

```sh
git status --short
node --test studio.test.mjs
node studio.mjs check dos-cafes
node studio.mjs resume dos-cafes
```

Record the baseline and protect unrelated edits. The initial check returned eight bars, 30,720 ticks and six MIDI files. The bundled Drumforge core is the default. DRUMFORGE_CORE can select another trusted version. Leave existing song data, private recordings, Live Sets and bridge configuration untouched during software tests.

## Ordered implementation tickets

The first implementation covers the synthetic path through S08. See the [fixture walkthrough](#fixture-walkthrough) for current limits. The [Live and model trials](#live-and-model-trials) cover S09 and the first S10 candidate.

| Day | Ticket | Depends on | Build and acceptance test |
|---|---|---|---|
| 1 | S01 · Compatibility | Baseline | Add temporary fixtures for a single WAV, MIDI-only sketch and legacy song. Preserve the existing five tests. Show that missing Forge data still fails the legacy check. |
| 1 | S02 · Contracts | S01 | Add studio/contracts/ schemas and validators for SongPlan, TakeRequest, Asset and Review. Accept the request below with matching fixture assets. Reject invalid IDs, unknown roles, reversed spans and missing sources. |
| 2 | S03 · Local storage | S02 | Add studio/store.mjs with unique revisions, checksums and private staging outside Git. Reject traversal, symlink escapes, overwrite and stale parents. Simulate cancellation, full disk and two concurrent commits. |
| 2 | S04 · Musical clock | S02 | Add studio/timeline.mjs. Convert ticks to frames and back. Test the reference values below, negative pickup, final rest and deliberate tail. Reject unsupported timing maps clearly. |
| 3 | S05 · Import and locks | S03, S04 | Add an inventory command and read-only dry run. Hash sources and record rights. Refuse changes to frozen roles and out-of-range events, including overlapping notes. Validate a bass-only request against fixed guitar and drums. |
| 3 | S06 · WAV checks | S04 | Add workers/audio/ with a pinned local environment and a JSON report. Measure rate, channels, frames, peak, DC, silence, invalid samples and alignment using known impulses. Detect a one-frame shift even at equal lengths in the controlled fixture. |
| 4 | S07 · Audition | S05, S06 | Implement a fixture provider and matched in-context A/B/C previews with the untouched original. Use a tested loudness meter. Retain untrimmed sources, playback gains and randomized order. Fail safely on silence or overload. |
| 4 | S08 · Decisions | S07 | Save a scoped decision and reason, including “none”. Resume in a fresh process. Revise only the last two bars. Compare hashes of untouched assets and events outside the allowed span. Restore the earlier selection. |
| 5 | S09 · Live round trip | S08 | Use a separate 4/4 lab Set. Confirm transport and routing, import at the shared origin, inspect Warp, play and save. Reopen and check the first transient, section boundary, final rest, release and guide exclusion. Log manual steps. |
| 5 | S10 · Model feasibility | S02, S06 | Review exact candidate versions, licenses, download size and local backend. Estimate free-space requirements. If viable, run one short original prompt and record actual results. Otherwise document the blocker and keep the independent instrument path available. |

**First implementation change** — Write the single-WAV acceptance test and legacy negative test before touching studio.mjs. Keep the new validator independent of checkSong. A new session can begin with just a recording, while a legacy project still has to satisfy its original guarantees.

## Proposed acceptance fixture

An eight-bar backing at 110 quarter-note BPM, D minor, 4/4, 960 PPQ, 48 kHz. The fixture builder supplies a real parent digest, synthetic audio and asset records. The request asks for a full first pass. A second request changes only ticks 23,040–30,720.

```json
{
  "schemaVersion": 1,
  "songId": "lab-riff",
  "parentRevision": "r01",
  "parentHash": "<replace-with-fixture-sha256>",
  "context": ["guitar-01", "drums-01"],
  "lockedRoles": ["guitar", "drums"],
  "targetRole": "bass",
  "startTick": 0,
  "endTickExclusive": 30720,
  "intent": "Let the singer enter alone on the last beat.",
  "candidateCount": 3,
  "provider": "fixture",
  "seed": 17,
  "localOnly": true
}
```

| Check | Expected result |
|---|---|
| Music duration | 32 quarter notes, about 17.455 seconds, 837,818 frames before tail |
| Bar 7 start | Tick 23,040, frame 628,364 from the shared origin |
| Tail | One declared second adds 48,000 frames. A silent final beat stays inside the musical span. |
| Locked audio | Identical source hashes before import, after audition and after restoring the parent |
| Timing | Known impulses match predicted frames. For real instruments verify origin separately from deliberate attack delay. |
| Failure | Missing output, mismatched rate, corrupted header, undeclared offset or stale parent keeps the candidate out of the accepted pack. |

## Fixture walkthrough

Run `make audio-setup` and `make -k check` from the repository root. The CLI uses Node 20 and the worker uses the pinned Python environment in `.venv`. The session lives under `~/.astrostudio/sessions/lab-riff/`. The first two commands below initialize a **fresh** lab. On this Mac r01 and r02 already exist, so start with `resume`. Reinitializing an existing lab fails safely.

```sh
node studio.mjs fixture lab-riff
node studio.mjs request lab-riff > ~/.astrostudio/bass-lab.json
node studio.mjs inventory lab-riff --dry-run
node studio.mjs plan lab-riff --request ~/.astrostudio/bass-lab.json
node studio.mjs render lab-riff --request ~/.astrostudio/bass-lab.json --provider fixture
node studio.mjs qc lab-riff --revision r02
node studio.mjs audition lab-riff --revision r02 --blind
node studio.mjs resume lab-riff
```

Audition prints four local WAV paths. Play the original and the three lettered files in the same player at unchanged volume. The mapping is in the manifest, so open it only after comparing. The synthetic timing test uses simple tones, fixed seed 17, mono float32 WAVs and exactly three bass options. The worker measures integrated LUFS over the same file window. No model or Live session is involved. Inventory also reads WAV, MIDI and Set files in other song folders. It leaves their roles and rights unknown. Only the lab fixture can render.

An explicit vote uses `node studio.mjs decide lab-riff --revision r02 --vote A --reason "…"`. Supply the actual choice from A, B, C, original or none and its reason. Use `--simulated` for software trials. A selected bass allows `node studio.mjs request lab-riff --ending > ~/.astrostudio/ending.json`. Plan and render that file to change bars seven and eight. Restore a saved decision with `node studio.mjs restore lab-riff --revision r03`. Each action creates a new revision. The test suite runs this sequence with simulated choices in temporary folders.

### First software run

- Baseline passed all five legacy tests. Dos cafés still checked eight bars, 30,720 ticks and six MIDI files.
- Changes cover `studio.mjs`, `studio/`, `studio.test.mjs` and `workers/audio/`. The private r01 holds the backing. The r02 audition contains the original mix, three bass prints, blind previews, QC and editable tick events. All four previews measured −31.54 LUFS, 885,818 frames including tail. The comparison has not been heard or approved.
- Open question — Does the final beat leave room for the singer? A real scratch performance and artist listening check remain open. No song bounce or artist decision was made.

### Live and model trials

**S09 · Live Suite 12.4.16.** Live offered recovery of Untitled at launch. Saved the recovery separately under `~/Music/AstroStudio/Recovered Untitled 01 Project/`. The save panel stalled temporarily and recovered. Producer Pal did not connect. Made a new Set at `~/Music/AstroStudio/AstroStudio Lab 01 Project/AstroStudio Lab 01.als`. The Finder paste did not insert a clip. Copied r02 A into the project as `Samples/Imported/Lab-A-110.wav`, then copied from Live’s Current Project browser and pasted at 1.1.1 on track 3. The copy and source had the same SHA-256. A was a test input only.

- Set at 110 BPM in 4/4. Audio track to Main at unity, Main out 1/2, monitor off, record, loop and metronome off. CoreAudio MacBook Pro speakers, 44.1 kHz, buffer 512, no input device. Left settings and system volume alone.
- Saved and played, switched to a blank Set and reopened from disk. No missing media warning. Read-only inspection found one Arrangement WAV, start and offset zero, Warp off, no edge fades, full 18.45454 s including declared tail, no guide. Replayed through bar nine and stopped at 1.1.1.
- Compared 24 kHz system playback against the 48 kHz reference after resampling. With one 2,352-frame capture offset, correlation was 0.999997 for the first 100 ms, 0.999465 for the second starting at bar seven and 0.999741 overall. Both channels were silent throughout the final beat and tail. The fixture has no natural instrument decay to judge. These measurements do not establish device latency or sample-exact playback.
- Recheck with `.venv/bin/python workers/audio/pilot_qc.py ~/.astrostudio/sessions/lab-riff/r02/A.wav --capture <fresh-24k-stereo-loopback.wav>`. The report is in `~/.astrostudio/ace-pilot/live-report.json`. The system captures were temporary.

**S10 · One offline prompt.** Apple M1 Max, 32 GiB, macOS 26.3.1, about 78 GiB free before setup. Budget 12 GiB free for this trial including cold cache and staging. [ACE-Step 1.5](https://huggingface.co/ACE-Step/Ace-Step1.5) upstream revision `19671f406d603126926c1b7e2adc169acbcade22` lists MIT. [Community MLX 4-bit conversion](https://huggingface.co/mlx-community/ACE-Step1.5-MLX-4bit) revision `f2e8b71a84006c4b115cba69279df2a89df1d4be` identifies that upstream model but does not state a separate license in its card. [MLX Audio source](https://github.com/Neywa-Labs/mlx-audio/tree/1e8264a487dd74d4ea327a8250c071558a7cd8f4) is MIT. Keep notices with redistributed software. No rights determination for release.

- The 0.6.12 loader rejected acestep and the 0.4.3 wheel lacked the model. Used the above source commit via PYTHONPATH with Python 3.12.1, MLX and mlx-metal 0.33.0. The loader required the model directory name ACE-Step1.5-MLX-4bit. Verified 5,288,354,752 bytes against the repository hashes in about 66 s. Environment 545 MiB, uv cache 520 MiB after setup. No cloud inference or private inputs.
- `~/.astrostudio/ace-pilot/` contains the pinned checkout, metadata, versions.txt, launch.sh, run.py, run2.log, pilot.json, pilot.wav and pilot-qc.json. Seed 17, 20 steps, guidance 1, shift 3, planner disabled. Original instrumental grunge prompt requested a hesitant riff and descending bass reply, D minor, 110 BPM, 4/4, last beat empty. Key and tempo were text cues and actual values are unverified.
- 12.29 s wall time including load, 6.28 s diffusion, 2.76 s decode. MLX peak 9.26 GB, process footprint peak 16.95 GB, zero process swaps. System memory free percentage reported 75% before and 72% after, no continuous pressure trace. Live was idle and responsive afterward. Simultaneous Live playback under inference load remains untested.
- **Raw sketch only.** Stereo float WAV at 48 kHz, 844,800 frames (17.6 s), 6,982 frames over the requested grid. The decoder clamps samples and 48 reached full scale. Final target beat RMS about −61 dBFS. Retained raw output outside the accepted pack. Recheck with `.venv/bin/python workers/audio/pilot_qc.py ~/.astrostudio/ace-pilot/pilot.wav`.
- Next listening question — Does the bass reply make the hesitation clear enough to sing over? No artist selection. Next in Live, compare a scratch performance with independently editable bass and drums in a separate revision. Flash and HeartMuLa remain untested.

## End-of-sprint evidence

- [x] Existing checks pass, new tests pass, fixture results are reproducible and no private media is staged in Git.
- [x] A source inventory, three takes, an original, an alignment report and an audition manifest can be recovered from disk.
- [x] Failure and cancellation leave prior revisions playable. The retry has a distinct ID.
- [x] A real lab import has a verified Set path, playback notes, reopen result and any missing media recorded. Distinguish untested steps.
- [x] Record model version, terms reviewed, backend, initial download and cache sizes, elapsed time, memory pressure, Live responsiveness, errors and output location. No automatic cloud fallback.
- [ ] Save the next listening question and actual artist decision if any. Start release 1 with [pilot A](ASTROSTUDIO_ROADMAP.md#listening-and-release-tests) and the independently rendered bass and drums test.

If time runs short, finish source protection, timing and recall first. Report remaining gates explicitly. Defer the dashboard, database, service deployment and bridge edits.

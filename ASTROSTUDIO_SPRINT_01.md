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

Record the baseline and protect unrelated edits. The initial check returned eight bars, 30,720 ticks and six MIDI files. Resolve the adjacent Drumforge core through the existing DRUMFORGE_CORE override if needed. Leave existing song data, private recordings, Live Sets and bridge configuration untouched during software tests.

## Ordered implementation tickets

All boxes are proposed work. Paths and commands below describe future interfaces. Each ticket ends in a testable result.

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

## Proposed command walkthrough

These commands are design targets. The first sprint should make the fixture workflow repeatable without Live or a model installation until the manual import step.

```sh
node studio.mjs inventory lab-riff --dry-run
node studio.mjs plan lab-riff --request bass.json
node studio.mjs render lab-riff --request bass.json --provider fixture
node studio.mjs qc lab-riff --revision r02
node studio.mjs audition lab-riff --revision r02 --blind
node studio.mjs resume lab-riff
```

The audition step records a decision only after explicit input. In automated tests use a labeled simulated decision. Keep validation errors actionable with song, asset, location, discrepancy and next recovery action.

## End-of-sprint evidence

- [ ] Existing checks pass, new tests pass, fixture results are reproducible and no private media is staged in Git.
- [ ] A source inventory, three takes, an original, an alignment report and an audition manifest can be recovered from disk.
- [ ] Failure and cancellation leave prior revisions playable. The retry has a distinct ID.
- [ ] A real lab import has a verified Set path, playback notes, reopen result and any missing media recorded. Distinguish untested steps.
- [ ] Record model version, terms reviewed, backend, initial download and cache sizes, elapsed time, memory pressure, Live responsiveness, errors and output location. No automatic cloud fallback.
- [ ] Save the next listening question and actual artist decision if any. Start release 1 with [pilot A](ASTROSTUDIO_ROADMAP.md#listening-and-release-tests) and the independently rendered bass and drums test.

If time runs short, finish source protection, timing and recall first. Report remaining gates explicitly. Defer the dashboard, database, service deployment and bridge edits.

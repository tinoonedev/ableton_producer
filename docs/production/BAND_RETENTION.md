# Musician retention — local host workflow

This extends `studio/learning.mjs` and [Band Learning](BAND_LEARNING.md). Existing immutable lesson events remain the source of truth. No new database, dependency, model call, or audio copying. Retention data lives under the already ignored `artist/learning/retention/`; keep it local and back it up privately. Seven learning roles: León, Simón, Dante, Lucio, Nilo (electronics), Evo (lead), and the producer. The four core score chairs and specialist handoff contracts stay unchanged. Shared band lessons have independent assessment histories per chair.

## Install and audit

Apply the patch from the repository root after reviewing `git status` and `git apply --check`. Run `node --test studio/learning.test.mjs studio/retention.test.mjs studio/forge/room.test.mjs`. The patch was based on dev `ceae37ceb3193978883dca25ce0f61ebce82c642`.

```sh
node studio/learning.mjs list
node studio/retention.mjs dashboard
node studio/retention.mjs due
```

Compare the ledger against private rehearsal logs, study notes, MIDI references and Studio Lessons. Preserve original sources. Convert missing items to the existing proposal schema (see BAND_LEARNING.md), then import a private JSON array with `node studio/retention.mjs recover /path/to/proposals.json`. Exact duplicate proposals deduplicate; differing evidence is not silently merged. Import does not promote or invent listening evidence. Review proposed items through the original verification flow. Do not copy private content into Git.

## Integrate with each real rehearsal/study cycle

1. Host checks `due` first. Choose a due challenge, otherwise practise a candidate or study a new resource. Rotate across players; reserve budget for real practice. No background loop is installed by this patch. Call from the existing scheduler/host, not a second concurrent session. Do not run render or spend credits automatically.
2. Before ordinary rehearsal, the host requests context-specific knowledge for each active role (including a deliberate rest): `node studio/retention.mjs retrieve /path/to/context.json`. Example input: `{"role":"bass","context":"song-id","tags":["chorus","drive"],"limit":5}`. Pass suggestions (including guards) into the Forge's brief. A non-transferable lesson is offered only in its evidenced context. Use actual musical judgment; no automatic score edits. `recommend` provides the same lookup without writing a trace.
3. Keep the existing rehearsal revision and MIDI output. Record one scoped finding plus its reference using `learning.mjs propose`. Verify only with the existing evidence rules; a retrieval success is never sufficient to promote a lesson. Use `retire` for evidence-backed reversals.
4. Review `dashboard` and the read-only `retention` field in room-state. Counts distinguish pass, fail and untested; no artificial percentages. The browser's existing evidence cards are unchanged in this patch.

## Blind challenges

Host selects an item from `due` and writes a private issue JSON, e.g.:

```json
{"lessonId":"REPLACE_WITH_REAL_ID","role":"bass","context":"new-song-id","prompt":"Write a contrasting eight-bar chorus over Dm–Bb–F–C. Preserve the vocal space.","blind":true,"host":"Actual host"}
```

For application or transfer add `baseline`, `passage` (e.g. `bars 9–16`) and, for transfer, `independent:true`. The host must attest that the context is genuinely independent, not just renamed, and that the prompt does not reveal the solution. A narrow lesson's application must use an evidenced context. Transfer tests require a new context and a transferable verified lesson.

`node studio/retention.mjs issue /path/to/issue.json` creates an immutable challenge. Keep the full result on the evaluator side; give the performer only `node studio/retention.mjs player CHALLENGE_ID` output. During a recall test allow normal memory retrieval, but no direct target hint. Use the context JSON above plus `challengeId` when calling `retrieve`. One retrieval attempt per challenge is scored. Save the returned trace ID; then assess with:

```json
{"reviewer":"Actual host","observation":"Retrieved relevant knowledge without a target hint.","traceId":"REPLACE_WITH_REAL_TRACE_ID"}
```

`node studio/retention.mjs assess CHALLENGE_ID /path/to/assessment.json`. The outcome is computed, not supplied by the agent. Recall measures retrieval, not musical execution. For application/transfer:

```json
{"reviewer":"Actual reviewer","observation":"Explain the musical outcome","comparison":{"baseline":"r01","candidate":"r02","passage":"bars 9–16","verdict":"improved","matchedLevel":true,"protectedIntact":true},"evidence":{"type":"listening","context":"new-song-id","observer":"Actual listener","reference":"Private comparison locator","observation":"Describe what was actually heard"}}
```

A transfer pass requires actual listening attestation, different candidate, protected passage, matched level and improvement. This validates declared evidence, not the truth of listening or the independence of contexts. Never use simulated evidence in the live ledger. If audio is unavailable or a challenge is abandoned, use `{"untested":true,"reviewer":"Actual host","observation":"Reason"}`. Untested challenges do not improve scores. Closing an abandoned challenge this way makes it due again after a day.

## Timing and safeguards

Verified lessons become due after 1 day, then after gaps of 2, 4, 7 and 16 days following successful assessments (nominal days 1, 3, 7, 14, 30). Maintenance is every 30 days; a failure resets progression and retries after one hour. Scoped techniques alternate recall/application; transferable techniques alternate recall/transfer. Preferences are recall only. Retired entries are excluded from new assessments and recommendation. Existing history is not overwritten. The scheduler is pull-based: a due date is not a guarantee of execution.

No claim of model retraining, listening, improvement or completed live assessment is made by this code. The engine does not change Forge generation algorithms, automatically run agent sessions, or install a second scheduler. Full rehearsal tests and real instrument comparisons should be run on the Mac before enabling automatic scheduling. The read-only room-state field supplies dashboard data; a richer dashboard UI and adaptive new-lesson curriculum are follow-up work.

## Written conservatory knowledge (contextual rehearsal integration)

The local conservatory queue is the authoritative written-study index. `study-memory.mjs` matches completed, role-specific cards to context words in the actual rehearsal brief and practice setup. Prepared/queued cards are excluded. Its response is advisory, never a verified technique: each result has a source locator, content SHA-256, excerpt and classification. Verified preferences/techniques are returned separately through the existing guarded ledger. The deterministic trace ID identifies the query and selected card hashes, not a scored blind test or evidence of listening.

Use the actual CLI `node studio.mjs rehearsal SONG` (or its existing section flags); the response includes `knowledgeBrief` for the four core players, invited specialists, and producer. It does not modify the score or force participation. The local browser room exposes only study titles/IDs and guarded ledger metadata, not card text, private paths or evaluator answers. The Learning & practice panel displays completed written counts, verified ledger entries, proposals, due/pending/maintaining and actual recall/application/transfer results for all seven roles; unassessed remains untested. Actual role-specific use remains a host responsibility. Standalone local lookup: `printf '%s' '{"role":"bass","context":"ensayo003","query":"chorus drive melodic articulation","limit":3}' | node studio/study-memory.mjs -`. For blind assessment use the distinct retention issue/player/retrieve/assess workflow, keeping evaluator keys out of the player prompt. Written challenges are recorded separately and are untested until independently answered.

The existing scheduler should read the queue in order and additionally check retention due items, without claiming recall from a recommendation or overwriting private data. No model calls, audio or new dependencies are required by the retrieval implementation.

# Continuous musicianship · AstroPolaris rehearsal room

Our players improve by **remembering, practicing, listening, comparing and revising**. The model weights do not self-train. Reuse the existing shared rehearsal exchange and Studio Lessons, not a parallel arrangement workflow.

## Learning cycle after every musical passage

1. **Recall:** producer reads current song and Studio Lessons, plus verified role/context-specific lessons from the local ledger. Include one relevant cue per musician, or explain why it is not appropriate. The singer's locked parts, original source, clock, breathing and approved revision are the anchor.
2. **Rehearse:** León (drums), Simón (bass), Dante (guitar), Lucio (keys) each write a playable part or a deliberate rest. Exchange precise objections across roles, using the existing rehearsal command. The producer only settles conflicts; do not fabricate peer reviews. Keys is a permanent member even when resting. Nilo (electronics) and Evo (lead) join using [specialist rehearsal contributions](BAND_SPECIALISTS.md), including deliberate rests and existing-source handoffs; their role-specific learning is recorded in the same evidence ledger.
3. **Practice:** choose a bounded 4–16 bar passage, through next entry, and a single concrete experiment. Use an unchanged control and one candidate. Keep score and sound experiments separate. Different meters use their native clock. Do not overwrite a selected source, groove, or current Live session.
4. **Listen:** on a free Mac, actual instrument render in an independent version/set. Compare isolated part, rhythm pair, full ensemble and vocal space at matched loudness. If actual audio capture unavailable, label it as measurement/hypothesis, never say heard. Verify routing, mapping, note releases, automation, plugin versions, body and tail of notes, recall; an unchanged second print estimates render variability.
5. **Evaluate:** musician and producer identify intent and audible result, engineer checks technical invariants. Score only what was heard/measured; don't invent a peer's feedback or substitute numeric similarity for musicianship. Ask Tino for one actionable listening cue where judgement is ambiguous.
6. **Record:** put exact references, decisions and candidate/failed lessons in the private song log and local ledger. Do not auto-promote a lesson. Share portable *verified* technical lessons through existing Studio Lessons without publishing private audio/paths/taste. Verify transfer across another song/context before treating a method as general. Retire a failed technique with the evidence rather than deleting history.

## Personal practice programme

| Musician | Exercises | Evidence |
|---|---|---|
| León | Abbey Road 70s Drummer: closed/open hats, alternating rolls, ghosts, simultaneous kick and snare, tom resonance, transitions, microtiming; balance close/room/overheads, real articulation and velocity ranges, punch without loudness bias. | Original source vs unchanged MIDI vs repaired render; per-hit timing, missed/extra hits, sustain and tail; check kick/snare/hats body, groove with Simón and voice. |
| Simón | Prime Bass: repeated pitches, rearticulation, strings, damping, slides, hand/fret playability, note-end placement; make movement between kicks deliberate. | A/B through exact kick anchors and bass rests; listen low fundamental, clear repeated attacks and release in shared rhythm. |
| Dante | Guitar voicing, picking/strum direction, palm muting, bends, restrained lead phrasing, playable string transitions; compare source v6.1 stems vs MIDI where approved. | Isolated phrasing, pitch/attack/decay and bleed checks; full band without excess guitar masking. Preserve approved source. |
| Lucio | Scaler 3 source phrases, inversions and passing tones; piano motific repetitions, Hammond swells, Rhodes, Absynth 6/Massive/Monark textures, experimental accents and silence; melody instead of chord doubling. | Verified Scaler source and patch handoff; control left-hand/bass conflict, guitar register and vocal occupancy; actual render matched against alternatives. |
| Producer | Protect the song's story, leader and transitions; deliberate rest, sparse layers, meaningful dynamic variation; take selection. | Pairwise comparisons and genuine peer replies; listen through next arrival. |
| Engineer | Instrument recall, mapping, phase/latency, dynamic balance, EQ/compression/saturation alternatives, bus interaction and master. | Matched-level control vs candidate, routing and recall, clip and tail audit; no global audio-device changes. |

### Interplay drills

- 8 bars: drummer/bassist lock key hits but allow intentional counterpoint. Guitar/keys stay out until phrase ends.
- Verse-to-chorus: same recurring motif evolves through release, density, texture and accents instead of just more notes. All four negotiate the transition.
- Singer's space: alternate busy and sparse arrangements, protect breath/lyric. Every player can rest.
- Odd-meter/dynamics: practise groupings and offbeat cues at native PPQ and meter; compare to reference and preserve deliberate asymmetry.

## Evidence ledger (local only)
The repo already ignores all of artist/; evidence is stored as small immutable JSON events in artist/learning/events. No audio copied, no network, no model calls, no private files tracked. Never copy this ledger or Listening Lab into commits. Ledger complements, does not replace Studio Lessons or actual player profiles.

From repo root:
```sh
node studio/learning.mjs list
node studio/learning.mjs brief drums verse,groove
node studio/learning.mjs propose /path/to/private-proposal.json
node studio/learning.mjs show LESSON_ID
node studio/learning.mjs verify LESSON_ID /path/to/private-verification.json
node studio/learning.mjs retire LESSON_ID /path/to/private-reversal.json
```
Tags are recall suggestions, not an instruction to apply automatically. Narrow verification may only be applied inside scope; only mark transferable after two independent contexts. Retired lessons never appear in briefs. The tool validates **attestations**, not whether somebody really listened. Only enter listening/peer/owner evidence from an actual verified session, never the synthetic tests.

Example proposal (fictional placeholder):
```json
{"role":"drums","kind":"technique","scope":"Sparse verses on a specific kit","tags":["verse","groove"],"cue":"A correctly timed hit sounds missing","action":"Compare attack and sample decay at matched level before adding MIDI hits","guard":"Keep musical rests; do not add machine accents by default","evidence":[{"type":"hypothesis","context":"example-song","reference":"Private revision and timecode","observer":"Host","observation":"Candidate explanation pending audition"}]}
```
For verification, supply reviewer, evidence (type listening with same context for every comparison), comparisons array containing context, baseline, candidate, passage, verdict=improved, matchedLevel=true, protectedIntact=true, observation. Include instrumentProfile (exact version, patch, mapping, routing) for instrument knowledge, peer-review evidence for interplay, and transferable=true only after two independent contexts. Owner preferences use explicit owner-approval evidence with observer Tino and exact scoped wording; user feedback on one song is **not** a general preference. Rejected candidates are retired with reason and evidence.

## Scorecard per comparison (do not optimise a single number)

| Dimension | Grade 1–5 or untested | Record |
|---|---|---|
| Musical intent / emotion | player + producer | passage, story, listening cue |
| Groove and playability | player + peer | missed/extra attacks, deliberate rests, accessible articulations |
| Interplay / singer space | producer | exact conflict and resolution, A/B |
| Instrument realism & tone | engineer + player | recall, mic and patch settings, dynamic response |
| Reference fidelity | producer + engineer | protected notes, clock, source alignment; measured separately |
| Mix dynamics and clarity | engineer | matched-level listening, no clipping, preserved transients |
| Tino selection | actual owner decision only | selected revision or pending, never inferred |

Only promote an evidence-supported comparison with no regressions of protected parts. Carry failed experiments as negative lessons. Save compact findings, selected performances and one meaningful A/B; review temporary/redundant large renders before proposing deletion, never delete originals.

## Initial real-song work
First real-song challenge: owner reports verse drum gaps, original groove mismatch and insufficient punch. Do not interpret as permission to alter the approved source. Compare unchanged kit and isolated original in a verse at matched level, quantify missed and extra triggers including simultaneous hits, test attack/body/tail with original hats/open-hat mapping and controlled room/close channels. Have drummer and producer agree with bass partner on the pulse. Then listen full mix and compare through the next entrance. Only after actual result may a scoped lesson be verified. User feedback remains a candidate until then.

## Next engineering increment
After adoption in a real session, add optional automatic evidence record import from the existing drum/bass/guitar/rhythm review reports (measurements only, never auto-listening), lesson summaries in band review UI, targeted practice fixture library and regression cases. Keep audio, artist and user choices private; no autonomous credits, background desktop operation, git push or upload. Host must check existing concurrent project sessions before work. No pretend self-training.

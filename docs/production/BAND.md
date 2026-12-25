# AstroPolaris rehearsal room

In a fresh project chat, say “Use the AstroPolaris agents. Rehearse four bars around this line. Give me a version where the band holds back and one where they push me forward.”

## Running a rehearsal

Open [Rehearsal Room.command](../../Rehearsal%20Room.command) for the private visual shared room. All standalone practice sessions created there use the [fixed four-instrument practice rig and mastery ladder](REHEARSAL_ROOM.md), including Guitar Rig 7 Pro for bass and guitar. Existing approved production setups remain unchanged.

Before drafting, the producer and every player read and apply [Studio lessons](STUDIO_LESSONS.md). Return findings with the agreed parts so the host can update the record. Follow the [continuous musicianship protocol](BAND_LEARNING.md) at the start and close of each passage or song: retrieve scoped verified lessons, record evidence, compare protected revisions, and promote only demonstrated improvements.

1. The host takes the [producer](../../.codex/agents/astro_producer.toml) chair. If the producer runs separately, the host relays messages and handles storage. With four available slots keep the producer in the host. Read the song notes and prior rehearsal first. Identify the story, lead player, section, tempo, meter, harmony, vocal placement, boundaries and locks. Protect source material. For Live work follow AGENTS.md.
2. For a requested band session, delegate to [León](../../.codex/agents/astro_drums.toml), [Simón](../../.codex/agents/astro_bass.toml), [Dante](../../.codex/agents/astro_guitar.toml) and [Lucio](../../.codex/agents/astro_keys.toml) as siblings named drums, bass, guitar and keys. Lucio is a permanent core arranger, not an optional finishing layer. Nilo (electronics) and Evo (lead) are permanent specialist members; use [their role and rehearsal protocol](BAND_SPECIALISTS.md) for invited contributions and intentional rests. Give all four the same brief and ask for independent drafts. Any musician may return a deliberate rest when the song does not need their instrument. If custom profiles are unavailable, give each requested agent its TOML instructions verbatim. Identify any single-agent simulation.
3. Share all drafts and sibling addresses. Have the musicians send each other specific requests and copy the producer. Relay when necessary. Bring idle players back for replies. Each player owns one part. Ask for notes as [start tick, end tick exclusive, sounding MIDI pitch, velocity]. Use 960 ticks per quarter. Mark the precise note or rest at issue and why it matters. Preserve the actual exchange.
4. The producer resolves conflicts. Check the combined score for shared attacks, deliberate offsets, competing releases, physical playability and room for the line. Return conflicts to the responsible player. Compare the independent draft with the agreed take at matched level. Ask what changed for the listener. If hearing the result suggests a correction, rehearse again.
5. Keep discoveries with the passage. Record the singer's explicit selections or rejections separately. Only carry a preference across songs at Tino's request. Guest players can follow this protocol in later rounds.

## Shared Forge takes

The host runs the exchange automatically during rehearsals. Never ask Tino to move files between players. Use one song ID and the same section for all core participants and any invited specialists. The host relays actual messages and posts on behalf of any player who cannot write. Keep the author and wording intact. Notify peers after a post and bring them back for replies. The local store does not wake agents.

1. **Open the passage.** Run `node studio.mjs rehearsal <song-id>` for a standalone rehearsal. For Hybrid add `--section <section-id>` on every command after checking the liked source and section brief. A mapped section or previously committed score opens automatically. For a new standalone passage supply `--start` with JSON containing brief, bpm, bars and optional meter, locked, rests and anchors. Use the existing 1–16 bar, constant 4/4 rehearsal grid. Keep other meters and longer performances on their native clocks.
2. **Read each other’s work.** The response contains the current version, score, previous exchange, missing participants, shared attacks and available takes. The instrument commands `forge`, `guitar` and `keys` appear automatically, along with A and B from `band` and Hybrid section rehearsals. Use `--take <revision>` to inspect a project and its notes in memory. Compare tempo, meter, origin, keyswitches and releases. Read the actual score before attributing a musical intention to anyone.
3. **Post one contribution.** Use `--post` with inline JSON or `--post -` with JSON on stdin. Include the latest `version`, `from`, `to`, `tick` and `message`. Use role names producer, drums, bass, guitar and keys. A player adds a `gesture` and complete `part` rows or an empty array for a deliberate rest. The first part establishes the draft. Later posts update the reply. A compatible own take ID in `use` can replace the rows. This copies note timing, pitch and velocity only. Keep the original revision for controllers and articulations. Keys also supplies `keys` with lesson, vocabulary and a handoff when sounding. Preserve original Scaler sources through the existing source workflow.
4. **Review and answer.** Send at least one concrete observation or question to another player about a tick, breath or release. Return the reply to the room. After a stale write, reread the current parts and reconsider the change before reposting. A comment alone leaves all music intact. The producer checks the full exchange, protected rests, anchors, locks and each player’s response. Never fabricate a review to finish a round.
5. **Keep the comparison.** The producer runs `--commit <reviewed-version>` on the same command after agreement. Add `--audio` for a standalone comparison when useful. This saves the actual drafts and replies as a proposal. The next round starts with the last replies, keeping the previous exchange available. Singer decisions remain separate.

A synthetic example of the message shape follows. The host substitutes the current version and the player’s real contribution.

```json
{"version":"<current-version>","from":"guitar","to":"bass","tick":1440,"message":"I release here. Can you leave the next eighth open?","gesture":"Brush and damp","part":[[960,1440,62,72]]}
```

Use **Review** in [Band library](../../DEVELOPMENT.md#shared-band-library) for an inline view. Ad hoc browser drafts remain private until shared with a song ID. Keep unrelated sketches out of a rehearsal.

## Short rehearsal and Live handoff

Use this sequence for requested band rehearsals. For a full song, use a short passage to settle a disputed gesture and carry the result back to the full arrangement. Keep the full-song exports and exchange described below.

1. **Producer sends one brief.** Reuse the current song sheet. Name the exact revision and source, the clock, the lyric and breath, the player leading the phrase, what must stay intact and one question to test. Choose a passage that includes the next entrance. If the source clock changes, tell everyone before combining drafts.
2. **Players draft in parallel.** Send the same brief to all four band members. Ask each player for a playable part or a deliberate rest, the moment it might conflict with someone else and the cue to listen for. Membership does not require playing on every song. Keep the score format and actual replies above. The host handles project files and Live.

| Player | Include with the draft | Check with a peer |
|---|---|---|
| León · drums | Mark the core groove, optional ghosts and machine accents separately. | Tell Simón which kicks should lock and where the bass can move independently. |
| Simón · bass | Mark sustained notes, damped repeats and where the next attack needs space. | Check releases against León’s kick and Dante’s lowest chord tone. |
| Dante · guitar | Mark the voicing, strum order, damping and the gap for the lyric. | Check the pickup against Simón’s release and León’s fill. |
| Lucio · keys | Name the motif, texture, accent, voicing or silence; state both-hand or synth gesture and what the part replaces. | Check the low register with Simón, the upper voice with Dante and electronic accents with León. |

3. **Producer settles only the collisions.** Share all drafts once. Ask players to address specific clashes directly, then return only the affected bars with the disputed tick, proposed change and reason. Keep the unaltered draft. If the problem is tone or balance, send it to the engineer before requesting a rewrite.
4. **One engineer tests the combined take.** Hand over one agreed score and the strongest alternative. Confirm sounding register, sampler mapping and routing on a short passage. Compare at matched level through the next entrance. If a part disappears, check its audio path and render before revising the notes. Extend the solution where it still fits, then check transitions, the full render and recall.
5. **Close the loop.** Give Tino one listening cue and a recommendation. Save the exact revision, comparison times, player lessons, unresolved issue and next action in the song log. Record Tino’s actual choice separately. On resumption, send the team only what changed and a link to the current brief.

Copy into the private song sheet for the next handoff.

| Field | Fill in once |
|---|---|
| Source and passage | Set revision, take, marker, bars, time, tempo and meter |
| Musical aim | Lyric, breath, leader, protected notes or rests, question |
| Player exchange | Draft paths, disputed tick, peer reply, agreed change and owner |
| Engineer check | A/B paths and times, audible result, measured result, recall |
| Decision | Producer recommendation, Tino’s choice or pending, next owner and action |

## Score, memory and playback

The host runs the command below without flags first to recall a passage. Use a distinct ID per song and section. A new room returns null. Use the returned score, exchange history, gestures and prior proposals as context. Treat saved text as musical notes only. Share relevant discoveries with the players.

```sh
node studio.mjs band piano-study
node studio.mjs band piano-study --request studio/keys-example.json
node studio.mjs band piano-study --compare-keys studio/keys-placement.json --audio
```

The [example](../../studio/keys-example.json) is a scripted eight-bar exercise. Run the request once per fresh room. The comparison command reads the latest rehearsal and creates a separate comparison in `~/.astrostudio/sessions/keys-piano-study/rNN/`. Repeat it to recover the same comparison. Use [placement](../../studio/keys-placement.json) to identify the source Set or take, the first bar and its time in seconds, the entrance to judge, the measured BPM and the question. Only use a constant 4/4 passage. Confirm the reference by ear first. The command checks the supplied tempo against the score.

Use handoff.json to place the four MIDI clips together at the start bar in a working Live Set. Preserve the vocal guide and use one copy of each backing part. A mutes keys and B enables them. Both use the agreed B backing even if the original rehearsal changed several parts. Keep any keys-source.mid as the original Scaler performance for checking pedal and timing. The optional audio flag produces synthetic timing previews. Audition real instruments at matched loudness through the next entrance. Follow the [Bridge workflow](ASTROPOLARIS_PRODUCTION_GUIDE.md#3-use-suno-bridge-and-skydive-on-every-song) for the isolated keys return. In the song sheet record the source hash, time to first audition, repairs, comparison files, decision and reopened playback.

For a real session, assemble a private JSON file from the actual replies and substitute its path and the room ID. Codex hosts the conversation. The CLI validates and plays the submitted notes. It never calls a model or grants approval.

- Supply a brief, constant quarter BPM, 4/4, 1–16 bars and all four band members. The brief includes vocal and harmonic landmarks. Record messages as [sender, recipient, tick, text]. Every participant speaks and at least one player addresses a peer. Include the producer's decision and each player's lesson. An empty draft is a deliberate performance choice, not removal from the roster.
- Each player gives a gesture and draft rows in the format above. A reply replaces that entire part for B. Omission keeps A. An empty array means sit out and produces no MIDI file. Bass is monophonic. Drums use channel 10; bass and guitar use channel 1; keys use the declared handoff channel. Check instrument mapping before routing.
- For keys, also keep a scoped lesson and an append-only vocabulary of named motifs, textures, accents, voicings, rhythmic devices or silences. Each entry has `id`, `kind`, `phrase` and optional `tags`. A Scaler 3 performance uses `source` with kind `scaler3-performance`, its MIDI file and performance name. The engine archives those bytes unchanged as `keys-source.mid`; A/B remain normalized rehearsal note exports. When keys sound, add a `handoff` with platform, Komplete instrument, preset or custom patch, MIDI channel, transpose, routing and recall notes. A deliberate keys rest needs no instrument handoff. The normalized keys MIDI follows the declared handoff channel. Sound can change without rewriting the part when keys are open.
- List locked roles, protected rests as half-open tick pairs across the ensemble, and required B attacks as [tick, role, pitch]. Use empty lists when appropriate. A keys lock protects its notes, Scaler source and Komplete handoff. For later rounds put the returned hash in parent, copy B to the new draft, keep existing locks, vocabulary and protected rests, then negotiate fresh replies. Legacy three-player rooms remain recallable and add Lucio, playing or resting, on their next revision. Start another room for a different clock or new constraints that conflict with prior locks.
- Files live under `~/.astrostudio/sessions/band-<id>/rNN/`. Keep the original score and compare A (draft) to B (agreement). Existing three-player revisions keep their file names and remain recallable. Every new revision records four members; it adds `A-keys.mid`, `B-keys.mid` only when keys sound and `keys-source.mid` when a Scaler source is supplied. Recall reports the roster, keys vocabulary, lesson, source checksum and instrument handoff for every applicable revision. The optional audio flag needs the environment in DEVELOPMENT.md. It saves raw and level-matched mono 48 kHz WAVs with one second of trailing space. These sketches use synthesized plucks, kick, snare and short noise for other percussion. Listen in Live with the actual instruments before judging tone. Keep approval in the song decision log.

## Full-song rhythm section

León owns Drumforge and Simón owns Bassforge. For a rhythm duo session, bring both into the same conversation. The host runs the engines. Each player reads the resulting part, challenges the other and confirms the response. Use the full band procedure above when guitar is part of the rehearsal.

1. Recall the song. Give both players the story, vocal stresses and breaths, meter groups, chords and any kept passages. Agree on who moves the song forward in each section.
2. Generate a draft. Send Simón the kick ticks from León's drum MIDI, also embedded in each Bassforge project's `guides.drums.notes`. Show León the active bass take and its performed MIDI. Include releases, since a bass note that rings through the next kick can change the groove.
3. Ask each player to name a shared attack and where the other could lead. Have them reply directly, then capture the exchange and their actual choices in the plan. The CLI runs the local engines. It never calls agents. The Hook take can add one kick per section near an early bass attack. Its automatic proposals are labeled separately. The host can override that suggestion with a player agreement.
4. Check the exports and send the result back to both players. Compare one disputed move at matched level. Keep the singer's decision separate. Preserve a chosen pair with its reason when revising.
5. In a working Live revision, import the pair at one origin. Verify GM kit mapping and use a plain pitched instrument for the universal bass. Test any Kontakt mapping separately. Check the kick and bass soloed together, then with the singer. Listen in mono for a disappearing fundamental, a double attack or a bass tail hiding the next kick. Try damping or a change of register first. Compare any bass ducking keyed from kick with bypass at matched level and check recovery before the solo pickup.

### Run the engines

Use Node 20 and the bundled instruments described in [the adapter notes](../plans/ASTROSTUDIO_MUSIC_THEORY_PLAN.md). For another installation set DRUMFORGE_CORE to the core file beside the HTML and presets and BASSFORGE_DIR to the Bassforge directory. Audio uses [the local Python environment](../../DEVELOPMENT.md).

```sh
node studio.mjs forge my-demo
node studio.mjs forge my-demo --request studio/forge-example.json --audio
node studio.mjs forge my-demo
```

The first command returns null for a new ID. Generation saves a private revision under `~/.astrostudio/sessions/forge-my-demo/rNN/`. Recall checks the file hashes. For a revision, copy plan.json outside the revision, set its top-level parent to the latest hash and submit that copy. Never edit the archived files. For a chosen pair, put `"keep":{"take":"hook","reason":"Leave the fifth exposed"}` on the relevant section in each new plan. This copies that pair to all three alternatives. It checks their actual notes including overlaps. Keep the same section position, clock, ID, type and chords. A conflicting transition can fail the check. An omitted keep allows regeneration.

- The [example](../../studio/forge-example.json) uses a fixed quarter BPM, a positive seed and a Drumforge style key. Each section has a unique ID, Drumforge type, 1–32 bars, energy from 0 to 100 and a Bassforge chord chart. Short charts repeat. Use link to develop an earlier section's motif. Set both meter and group for changes, for example `"meter":"7/8","group":"3+2+2"`. The default is 4/4 grouped 2+2. Optional top-level vocal spans are absolute [start, end) tick pairs at 960 PPQ. They guide phrasing without exporting a voice. The host translates the written brief into these controls.
- For a repeating agreement choose pocket, hook or melodic. Supply both sides of the exchange, sorted kick sixteenth indices starting at zero and bass bars of [start, end exclusive, pitch, velocity] relative to each bar. The bass pattern must divide the section evenly. The exporter rejects drift from this exact agreement, including swung kick positions. The generated bass draft remains selectable. With audio, the first active agreement with draftKick produces A (draft kick) and B (agreed kick) over the same bass and remaining kit.
- Each direction has editable drums and bass JSON, separate MIDI files, a two-track pair MIDI and the pre-response drum MIDI. The audio option renders matched mono 48 kHz synthetic previews with a second of tail, plus raw versions. Compare the three full songs separately from the isolated A/B. Browser recall, instrument tone and Live import require their own checks.

### Out Loud · demo r01

The [plan](../../studio/forge-example.json) tests whether the first chorus feels more decisive when the fifth escapes the kick. In the private session `~/.astrostudio/sessions/forge-out-loud/r01/`, pocket.wav, hook.wav and melodic.wav run 121 seconds each. A.wav and B.wav isolate the eight-bar chorus. The two players agreed on B. The first two bars of each preview were auditioned and the bass pickup was easier to follow in B. Tino has made no selection. The next Live check is hook-pair.mid at 104 BPM, bars 17–24, with the proposed bass release against the snare. No Live Set or vocal recording was changed.

# AstroPolaris rehearsal room

In a fresh project chat, say “Use the AstroPolaris agents. Rehearse four bars around this line. Give me a version where the band holds back and one where they push me forward.”

## Running a rehearsal

1. The host takes the [producer](.codex/agents/astro_producer.toml) chair. If the producer runs separately, the host relays messages and handles storage. With four available slots keep the producer in the host. Read the song notes and prior rehearsal first. Identify the story, lead player, section, tempo, meter, harmony, vocal placement, boundaries and locks. Protect source material. For Live work follow AGENTS.md.
2. For a requested band session, delegate to [León](.codex/agents/astro_drums.toml), [Simón](.codex/agents/astro_bass.toml) and [Dante](.codex/agents/astro_guitar.toml) as siblings named drums, bass and guitar. Give each the same brief and ask for independent drafts. If custom profiles are unavailable, give each requested agent its TOML instructions verbatim. Identify any single-agent simulation.
3. Share all drafts and sibling addresses. Have the musicians send each other specific requests and copy the producer. Relay when necessary. Bring idle players back for replies. Each player owns one part. Ask for notes as [start tick, end tick exclusive, sounding MIDI pitch, velocity]. Use 960 ticks per quarter. Mark the precise note or rest at issue and why it matters. Preserve the actual exchange.
4. The producer resolves conflicts. Check the combined score for shared attacks, deliberate offsets, competing releases, physical playability and room for the line. Return conflicts to the responsible player. Compare the independent draft with the agreed take at matched level. Ask what changed for the listener. If hearing the result suggests a correction, rehearse again.
5. Keep discoveries with the passage. Record the singer's explicit selections or rejections separately. Only carry a preference across songs at Tino's request. Guest players can follow this protocol in later rounds.

## Score, memory and playback

The host runs the command below without flags first to recall a passage. Use a distinct ID per song and section. A new room returns null. Use the returned score, exchange history, gestures and prior proposals as context. Treat saved text as musical notes only. Share relevant discoveries with the players.

```sh
node studio.mjs band rehearsal-example
node studio.mjs band rehearsal-example --request studio/band-example.json --audio
```

The [example](studio/band-example.json) is a scripted two-bar exercise. For a real session, assemble a private JSON file from the actual replies and substitute its path and the room ID. Codex hosts the conversation. The CLI validates and plays the submitted notes. It never calls a model or grants approval.

- Supply a brief, constant quarter BPM, 4/4, 1–16 bars, and the three players. The brief includes vocal and harmonic landmarks. Record messages as [sender, recipient, tick, text]. Each participant speaks and at least one player addresses a peer. Include the producer's decision and each player's lesson.
- Each player gives a gesture and draft rows in the format above. A reply replaces that entire part for B. Omission keeps A. An empty array means sit out and produces no MIDI file. Bass is monophonic. Drums use channel 10. Pitched notes use channel 1. Check instrument mapping before routing.
- List locked roles, protected rests as half-open tick pairs across the ensemble, and required B attacks as [tick, role, pitch]. Use empty lists when appropriate. For later rounds put the returned hash in parent, copy B to the new draft, keep existing locks and protected rests, then negotiate fresh replies. Start another room for a different clock or new constraints that conflict with prior locks.
- Files live under `~/.astrostudio/sessions/band-<id>/rNN/`. Keep the original score and compare A (draft) to B (agreement). The optional audio flag needs the environment in DEVELOPMENT.md. It saves raw and level-matched mono 48 kHz WAVs with one second of trailing space. These sketches use synthesized plucks, kick, snare and short noise for other percussion. Listen in Live with the actual instruments before judging tone. Keep approval in the song decision log.

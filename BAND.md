# AstroPolaris rehearsal room

In a fresh project chat, say “Use the AstroPolaris agents. Rehearse four bars around this line. Give me a version where the band holds back and one where they push me forward.”

## Running a rehearsal

1. The host takes the [producer](.codex/agents/astro_producer.toml) chair. If the producer runs separately, the host relays messages and handles storage. With four available slots keep the producer in the host. Read the song notes and prior rehearsal first. Identify the story, lead player, section, tempo, meter, harmony, vocal placement, boundaries and locks. Protect source material. For Live work follow AGENTS.md.
2. For a requested band session, delegate to [León](.codex/agents/astro_drums.toml), [Simón](.codex/agents/astro_bass.toml) and [Dante](.codex/agents/astro_guitar.toml) as siblings named drums, bass and guitar. Give each the same brief and ask for independent drafts. If custom profiles are unavailable, give each requested agent its TOML instructions verbatim. Identify any single-agent simulation.
3. Share all drafts and sibling addresses. Have the musicians send each other specific requests and copy the producer. Relay when necessary. Bring idle players back for replies. Each player owns one part. Ask for notes as [start tick, end tick exclusive, sounding MIDI pitch, velocity]. Use 960 ticks per quarter. Mark the precise note or rest at issue and why it matters. Preserve the actual exchange.
4. The producer resolves conflicts. Check the combined score for shared attacks, deliberate offsets, competing releases, physical playability and room for the line. Return conflicts to the responsible player. Compare the independent draft with the agreed take at matched level. Ask what changed for the listener. If hearing the result suggests a correction, rehearse again.
5. Keep discoveries with the passage. Record the singer's explicit selections or rejections separately. Only carry a preference across songs at Tino's request. Guest players can follow this protocol in later rounds.

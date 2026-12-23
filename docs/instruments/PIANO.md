# Writing piano parts for a band

**Which note should someone remember after the piano stops?** Sing that note first. Give it to a finger that can stay on the key while the others move. If the bass already tells us the root, the piano can tell us what changed above it.

## 1 · A small moving line over the shared progression

Original exercise for [bass](BASS.md) and [guitar](GUITAR.md). Try 4/4 at 110 BPM. Middle C = C4 = MIDI 60. Finger 1 is the thumb, 5 the little finger. Start dry, right hand only. Let the bassist play the roots.

| Bar | Harmony | Right hand low to high | MIDI | Suggested fingers | Top voice |
|---|---|---|---|---|---|
| 1 | Dm | A4 D5 F5 | 69 74 77 | 1 3 5 | F5 |
| 2 | B♭maj7 | A4 D5 F5 | 69 74 77 | 1 3 5 | F5 |
| 3 | F | A4 C5 F5 | 69 72 77 | 1 2 5 | F5 |
| 4 | Am | A4 C5 E5 | 69 72 76 | 1 2 4 | E5 |

Play on beat 2 of each bar, release on 4. Let the thumb land softly so the top line carries. The guitar already plays A4. When both instruments play together, try omitting the piano thumb throughout. The shared note stays in the guitar. Compare at the same backing level.

**Listen for the turn in bar 4.** The top voice has waited three bars to drop a semitone. Does it make the singer sound resigned, or does it anticipate a feeling the voice has yet to reveal? Try leaving bar 4 empty.

## 2 · Keep a note alive with a finger

Play bars 2 and 3 without guitar. In both takes play the chord on beat 2 and release the lower pair on beat 4. Keep the pedal up.

- **A** — Release F5 with the lower pair and strike it again on beat 2 of bar 3.
- **B** — Keep finger 5 on F5 from bar 2 beat 2 through bar 3 beat 4. Release D5 and A4 as before. Return with thumb and index on A4 and C5 under the sustained F.

In MIDI, B contains one continuous F5. Listen for whether the bass change comes into focus when the top note loses its second attack. If the patch decays quickly, let the fading be part of the comparison.

## 3 · A solo entrance that hands the low end to the bass

Start without bass or guitar. Keep the first exercise’s right hand. Play the following left-hand pairs as consecutive quarter notes on beats 1 and 2, using 5 then 1. Release the first key as the second lands. Leave beats 3 and 4 free in that hand.

| Bar | Left hand | MIDI | Gesture |
|---|---|---|---|
| 1 | D3 → A3 | 50 → 57 | Rise a fifth, let the thumb meet the right hand |
| 2 | B♭2 → F3 | 46 → 53 | Move the whole hand down before the next pair |
| 3 | F2 → C3 | 41 → 48 | Keep the low F short |
| 4 | A2 → E3 | 45 → 52 | Release before the return |

Repeat with the bassist entering on bar 3. Rest the left hand from that point. Does the entrance feel larger even though the piano is playing fewer notes?

**Pedal test** — On a separate solo pass, press sustain just after beat 2 and clear it on beat 4. Keep finger lengths unchanged. Compare the silence before each new bass note. A pedal lift clears damped strings whose keys have already been released. A finger still holding a key can carry that note across the lift.

## Free study shelf

| Resource | What to take into the next part |
|---|---|
| [SightBasics · free PDF coursebook](https://www.sightpiano.net/sightbasics.htm) | Choose a short reading piece. Mark every place one hand releases while the other continues. |
| [Chuan C. Chang · Fundamentals of Piano Practice](https://www.pianofundamentals.com/) | Use a short passage for hands-separate practice. Recombine at the troublesome transition. |
| [Open Music Theory · Keyboard voice leading](https://openmusictheory.github.io/melodicKeyboardStyle.html) | Trace the tune and bass first. Add one inner note where the chord would otherwise be ambiguous. Treat the classical rules as study constraints. |
| [Pianote · Playing in a band](https://www.pianote.com/blog/how-to-play-in-a-band/) | Compare the solo version with the bass-player entrance in exercise 3. Decide who owns the downbeat. |
| [Pianote · Three left-hand patterns](https://www.pianote.com/blog/left-hand-piano-patterns/) | Compare a held bass with a broken chord while keeping the vocal melody fixed. |
| [Pianote · Rock piano](https://www.pianote.com/blog/how-to-play-rock-piano/) | Borrow the physical bounce of repeated attacks. Move a single accent against a straight drum loop. |
| [Pianote · One simple riff](https://www.pianote.com/blog/one-simple-riff/) | Write a two-note reply, repeat it and change only the ending. Stop before the singer inhales. |
| [Pianote · Sustain pedal](https://www.pianote.com/blog/piano-sustain-pedal/) | Play the same cadence dry and with pedal. Find the exact lift that lets the next chord speak. |

### Scores, MIDI and Argentine rock

- [Schumann · Mélodie, Op. 68 No. 1](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=647) — Follow the upper melody in the PDF, then play only the accompaniment. Mark the places where the melody should outlast it.
- [Bach · Invention No. 1](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=40) — Colour the entrances of the two voices. Pass an original idea between piano and bass with a different delay. Both Mutopia pages offer score and MIDI files. Use the MIDI to inspect the writing. It does not document a pianist’s touch.
- [Charly García · Los dinosaurios](https://acordes.lacuerda.net/charly_garcia/los_dinosaurios.shtml) — Take one harmonic change from the chord chart as a study. Find three ways to keep the top note still, then invent a new progression with that constraint.
- [Serú Girán · Seminare](https://acordes.lacuerda.net/seru_giran/seminare.shtml) — Compare the chart with the recording. Sing the highest note you hear over each chord before choosing inversions. These charts are contributors’ interpretations and leave the exact hand distribution open.

## From player to MIDI

1. **Check both hands through the change.** Mark thumb, outer finger and any held key. If a simultaneous shape feels too wide, redistribute a note, omit a doubling or deliberately roll the chord. Leave time to travel.
2. **Choose the leading voice.** Audition the melody, inner notes and bass separately. Balance by ear on the loaded patch. Identical velocity values can produce different timbres across registers.
3. **Write attacks and releases separately.** A simultaneous chord, a low-to-high roll and a melody arriving before the chord have different meanings. Avoid random offsets. Leave a key time to rise before striking it again.
4. **Separate fingers from pedal.** Check sustain CC64 on the actual piano. Start and finish the loop with pedal up. Test playback from the middle and across the loop boundary. Only use intermediate values after confirming half-pedal response.
5. **Compare under the lyric.** Keep the same vocal and loudness. If the piano crowds a word, try dropping the inner note, moving the attack or shortening the pedal before reaching for EQ.

[MAESTRO](https://magenta.tensorflow.org/datasets/maestro) pairs real piano audio with MIDI, including strike velocities and pedal data. For study, compare a key release with the audible tail and pedal lift. Its classical performances are one reference for touch. Google lists CC BY-NC-SA 4.0. Keep it separate from commercial product assets.

These exercises are proposals. Fingerings are starting points and no playback or artist approval is implied.

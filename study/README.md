# Astropolaris · Where does the word land?

## First rehearsal

[Play the 41-second rehearsal](audio/vocal-rehearsal.m4a) · [Backing WAV for Live, without clicks](audio/last-line-b.wav)

Four clicks lead into the guide. Listen to the four phrases. At 0:20 four more clicks cue your turn. Let the kick land, then sing **“Me tiembla la voz”** at 0:22.5. Repeat the line four times. Try the melody in the table below or follow the synth by ear.

The band plays A for the first three phrases and B for the last. Keep the final *voz* at the same point in your phrase. This time the band comes in under the vowel. Does that make the line feel more exposed, or does it pull you off time?

For a rough recording, put the backing WAV at the start of Live at 108 BPM with Warp off. Record the lead separately. The WAV starts on the first kick and includes the short tail. The performance and key are still open.

## Compare the two original takes

**Sing the same five syllables over both takes.** Listen once with the guide, then try the backing alone. The mellow single-note synth is your line. The bright two-note guitar is the reply. Both takes start on the first beat with no count-in.

| Take | Hear the tune | Sing it yourself | What changes |
|---|---|---|---|
| **A · Band first** | [Guide mix](audio/A-guide.m4a) | [Backing only](audio/A-backing.m4a) | 7/8 then 9/8. The next downbeat lands one eighth before your long vowel. |
| **B · Voice first** | [Guide mix](audio/B-guide.m4a) | [Backing only](audio/B-backing.m4a) | 9/8 then 7/8. Start the vowel in open space. The band lands under the sustained note. |

I'd start with **A**. Its early arrival gives you something to sing against. Keep **B** for a return if the voice entering first makes the lyric feel more urgent. If neither feels natural, try speaking the words over the backing and keep the timing of the best spoken take.

## Sing it

The optional Spanish scratch line is **“Me tiembla la voz.”** Try it four times or sing vowel sounds. The lyric, tempo and range are all open. Use the same melody over each take. The last note of each phrase gets the most time.

| Starts | Bars | Harmony | Me | **TIEM** | bla | la | **VOZ** |
|---|---|---|---|---|---|---|---|
| 0.00 s | 1–2 | Em(add9) | E3 | G3 | F♯3 | A3 | B3 |
| 4.44 s | 3–4 | Cmaj7 | E3 | G3 | F♯3 | G3 | B3 |
| 8.89 s | 5–6 | A(add9) | A3 | B3 | A3 | C♯4 | E4 |
| 13.33 s | 7–8 | Em(add9) | B3 | A3 | G3 | F♯3 | E3 |

The opening B stays in the guitar while the note above it falls from F♯ to E to C♯. Let the third phrase be the first time the voice opens up. Pull the last phrase back and let the last word outlive the band.

**Entry cue** — Let the first kick go by. Come in on the next eighth. Hold the “o” in *voz* for about 1.5 seconds and put the final consonant at the release. Breathe on the last two eighths. The same syllables land at the same times in both takes.

```text
Eighth    01  02  03  04  05  06  07  08  09  10  11  12  13  14  15  16
Voice      ·  me   · TIEM bla   ·  la   · VOZ  —   —   —   —   —   /   /
A          1   ·   ·   +   ·   +   ·   1   ·   ·   +   ·   ·   +   ·   ·
B          1   ·   ·   +   ·   ·   +   ·   ·   1   ·   +   ·   +   ·   ·
```

Here 1 marks a bar start and + marks an internal group. Count seven as 3+2+2 and nine as 3+3+3. This is a grouping map. The drummer also plays pickups, ghosts and a stop in the last bar.

**Working range** — MIDI 52–64, E3–E4 with middle C called C4. Some instruments display different octave labels. If the peak feels forced, transpose the pitched parts together and audition the bass register again. Keep drum triggers and performance switches fixed.

## Put one take in Live

1. Start a fresh Arrangement at **108 quarter-note BPM**. Choose [folder A](A/) or [folder B](B/). Import its drums at the beginning and accept the [time-signature import](https://www.ableton.com/en/live-manual/12/arrangement-view/#time-signature-changes). Check the first two bars and the return at bar 3. Use a GM kit for this test.
2. Put the three other MIDI files on separate tracks at the exact same start. Keep the existing meter map. The voice and chime clips may contain notes across a bar line. Preserve the full clips and their trailing rests. The musical end is the start of bar 9, approximately 17.78 seconds. The audio files include a short decay.
3. Use a plain pitched bass for `bass-universal`, a clean plucked sound for `chime` and a soft single-note sound for `voice`. Mute the guide when singing. **Keep the universal bass file off the Prime Bass track.** Even Bassforge's proposed +12 offset puts the opening low E in the switch range. Run the [register test](../BUILD_PLAN.md#2-calibrate-the-band-in-a-scratch-set) before making a Kontakt export.
4. To revise the parts, open the matching `drumforge.json` and `bassforge.json` files in their respective apps after saving any current work. Each bar is a separate section to allow alternating meters. Internal labels “A section” and “B section” mean the two halves of a phrase in either take. The Bassforge project includes the drum guide, the generated hook and the edited selection.

| Take | Drums | Bass | Guitar | Lead | Editable projects |
|---|---|---|---|---|---|
| A | [GM](A/A-drums.mid) | [Universal](A/A-bass-universal.mid) | [Chime](A/A-chime.mid) | [Tune](A/A-voice.mid) | [Drumforge](A/A-drumforge.json) · [Bassforge](A/A-bassforge.json) |
| B | [GM](B/B-drums.mid) | [Universal](B/B-bass-universal.mid) | [Chime](B/B-chime.mid) | [Tune](B/B-voice.mid) | [Drumforge](B/B-drumforge.json) · [Bassforge](B/B-bassforge.json) |

**Editing tip** — Keep the full MIDI alongside any new save. The current Drumforge loader can drop later step edits on reopening. These projects use compatible entries and both apps reproduced the supplied MIDI in testing.

## What this comparison establishes

Drumforge generated the kit parts with step edits. Bassforge used those drum files, the corrected groupings and its Hook takes, with edits to note choices, spacing and the stop. The original guide melody, guitar part, harmony and phrase lengths stay fixed. The two rhythm performances vary with the meter, including some bass pitches and drum details. This is a musical comparison of two arrangements.

The offline mixes use local Maschine Central drum hits, Prime Bass Steady Rock and Mint Fading Avenue samples with a synthesized melody guide. They do not model an exact Kontakt snapshot or Live mix. No lead vocal has been recorded. The next useful evidence is which version lets you sing freely and where you want to take a breath.

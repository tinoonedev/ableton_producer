# Programming Prime Bass, Electric Mint, Electric Ruby Deluxe and Abbey Road 70s Drummer

Use this page for manual behavior and suggested comparisons. [Kontakt Lab 04](kontakt.md) records what actually played in Live. Check the loaded NKI, its keyboard and the active map before reusing a clip. Numbers below are MIDI note numbers unless marked CC. NI labels 36 as C1.

## Start with the gesture

For a line you can sing, use **Melody**. For a recorded rhythm following your harmony, use **patterns**. The same MIDI can do very different things in those two modes.

| Intent | Melody NKI with Melody as default | Dedicated pattern NKI |
|---|---|---|
| Choose the attack | 36 open, 37 muted, 38 harmonic, 39 slap/pop on Prime or tremolo on either guitar | 36 starts the pattern selection range |
| Borrow a rhythm | Hold 40–43 for one of four slots. Release the switch to return to the line | Select the slot, then supply the bass pitch or guitar chord |
| Shape intensity | Use note velocity. The pitch wheel bends notes | Use Impact via the pitch wheel. Velocity above 110 can request a slide at a suitable transition |
| Connect two pitches | Overlap open notes up to three semitones apart and play the second markedly softer for a hammer-on or pull-off. Try Mono | Release the old guitar chord before the new one. Give chord and pattern changes up to a 32nd note of lead time for the strum |
| End a phrase | 44 slides up, 45 slides down. Hold 47 for a slide into the next note, determined by the preceding pitch | 44 gives a long ending. Try 46 for a precise stop and check its velocity-dependent percussion |

Center the wheel before switching back to melody. Put the intended articulation before the first played note and test starting directly at the clip. A held pattern switch can change the meaning of the next gesture. Check the default mode if the switch seems reversed.

### Useful automation for all three

- **CC3** resets the round robin sequence. Start each comparison from the same reset so a different sample doesn't decide the winner.
- **CC111** shifts the pattern clock. Zero restores alignment, 6 adds an eighth and 12 adds a quarter. After a meter change, listen to the first attack and the next pattern cycle against the click. Apply an offset only if needed and restore zero where appropriate. This shifts phase without rewriting the accents for a new meter.
- **CC112** selects vibrato speed. In Melody, **CC113** selects which notes bend. Try 43–63 to bend the high note of a held double stop while the lower note stays put. Return to 0–21 for all notes.
- **CC114** changes fret position across all Melody articulations. Compare 0–9 (open strings available) with 60–69 (position 6) on the same phrase. Check the string change and the release.

## Prime Bass

Keep the clean pitch sketch separate. Before routing any universal Bassforge part, test the root, a neighbor, a mute and the return to open. Check Octave Down. Lab 04 found input 52 sounded MIDI 28 with that switch off.

- **Leave the kick room.** Compare a shorter MIDI release with reducing Damping Decay. Keep the version that leaves the next kick clear while carrying the bass through the gap. For a pitched dead stroke, hold 46 in Melody and vary the played note's velocity. Switch 37 gives a muted pitched note instead.
- **Keep the rhythm, rewrite the line.** On a compatible phrase, play the intended root last, then drag the pattern arrow to Live. Prime switches to One Pitch so Live supplies the pitch changes. Keep the exported switch and early triggers. Start on an odd bar for the two-bar cycle and check the wrap before editing pitches.

## Electric Mint

For a clipped answer to the voice, try two muted notes with a softer overlapping second note, then switch to open for the last vowel. Both guitars support muted legato. Adjust **Muted Notes Decay** until the gap before the open note speaks clearly.

Mint has five pickup positions. Compare bridge and neck with the amp fixed, then try an intermediate position. For a final note that dips below pitch, try Tremolo Bar vibrato with the mod wheel. Switch 39 is repeated picking, a different gesture.

## Electric Ruby Deluxe

For a sustained answer under a moving vocal, hold a low note steady and bend the upper voice with CC113 and the pitch wheel. Overlap tremolo notes for continuous volume modulation. Separate notes for velocity-defined attacks.

Blend the bridge and neck P-90s using their independent DI levels. Compare the DI alone with a little Mic 1 (condenser) or Mic 2 (ribbon), matching output each time. If the reply spills into the next word, audition less sympathetic resonance before shortening the played note.

## Abbey Road 70s Drummer

Confirm **Options → MIDI Mapping → Default**. The Open and Tight kits share the following hat assignments. See sections 5–6 of the drum manual for kit-specific notes and the [lab comparison](kontakt.md#abbey-road-70s-drummer) for kick, snare and Lite/Full checks.

| Gesture | Default MIDI |
|---|---|
| Tight tip, closed tip, closed shank | 66, 42, 68 respectively. These assignments alternate hands at faster rates |
| Closed or open pedal | 44 or 70 |
| Fixed opening from quarter to full | 76, 77, 78, 79, 80 in increasing order |
| Continuous pedal control | Play 46 with CC1 or CC4. Zero is fully open. Higher values close the hat |

For a lift into the chorus, repeat 46 while lowering CC4, then close on 44. Compare with fixed 76 → 77 → 80 at the same velocities. Isolate guitar modulation from drum MIDI so vibrato doesn't close the hat. For a cymbal choke, trigger the matching choke while the cymbal is still sounding.

For a factory groove, start with Tightness centered to hear the drummer's timing. Pick the Grid before turning right toward quantization or left for looser timing. Drag the groove name to Live and check the resulting MIDI against the audition. If the kick or toms excite too much snare buzz, compare the snare's Bleed fader before reducing the whole room.

## Manual sources

The guitar and bass guides cover playing, settings and transitions. Local filenames identify the supplied editions.

- [NI Prime Bass](https://docs.native-instruments.com/online-guides/prime-bass-manual/en/using-prime-bass) · `PRIME_BASS_Manual_English_17_02_2022.pdf`
- [NI Electric Mint](https://docs.native-instruments.com/online-guides/electric-mint-manual/en/using-electric-mint) · `ELECTRIC_MINT_Manual_English_01_07_22.pdf`
- [NI Electric Ruby Deluxe](https://docs.native-instruments.com/online-guides/electric-ruby-deluxe-user-guide/en/using-electric-ruby-deluxe) · `Session-Guitarist-Electric-Ruby-Manual-English-120825.pdf`
- NI Abbey Road 70s Drummer, sections 4–6 · `Abbey_Road_70s_Drummer_Manual_English_2012_07.zip` contains `Abbey Road 70s Drummer Manual English.pdf`

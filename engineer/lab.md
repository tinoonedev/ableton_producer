# Listening and calibration log

## Engineer Lab 02 · 19 December 2026

**Saved, reopened and replayed** in Live 12.4.17 Suite. `~/Music/AstroStudio/Engineer Lab 01 - Wavetable Raum Project/Engineer Lab 02 - Six additions.als`. Original lab and artist Sets preserved. Session View, 120 BPM, 4/4, 44.1 kHz. Launch scenes separately. Tested tracks feed Main. Stopped, unarmed, Arrangement control restored. No artist decision or bounce. See [operating notes](six-additions.md).

| Scene and track | Recalled setup | Playback through system output · track peak |
|---|---|---|
| 1 · 2 | MIDI Tools → Phase Pattern on Kit-MultirodDry | Eight distinct high, hollow taps. −15.0 dB. One bar, MIDI 60, velocity 100, eighth-note spacing and length. |
| 2 · 5 | Long Super Sul Tasto - String Quartet. Dynamics 127, Attack 30 ms, Reverb Level −6 dB, Time 800 ms, rack Volume 0 dB | Soft bow swell, quiet repeated ending. −39.3 dB. Short keyboard taps had barely spoken. |
| 3 · 6 | Granulator III → Dream Bow. Classic, 250 ms grains, LFO → Position 52 | The pitch changes bloom into one another with an audible moving tail. −25.5 dB. Allow time for decay. |
| 4 · 4 | Upright Piano → PitchLoop89 Fifths Square. DryWet 73% reduced to 28%, feedback 53% on each side, both Holds off | The lower wet setting left the piano onset clearer in the keyboard check. Pitched repeats still filled the rests on the clip. −10.6 dB. A faint Dream Bow tail registered on track 6. |

**Reproduce.** The adjacent file `Touch 48 80 112.mid` is original test material. Scenes 2–4 contain identical editable two-bar clips. Checked all three in the saved Set. In quarter-note beats, starts 0, 1.5, 2.5, 4, 5.5, 6.25. Pitches 60, 61, 62, 67, 60, 60. Durations 1.4, 0.9, 1.7, 1.25, 0.6, 1. Velocities 48, 80, 112, 80, 80, 112. Listen for overlap into 67 and the repeated 60. These are signal checks at different levels. Match levels and vary velocity alone before judging dynamics or choosing a patch.

**MIDI Tools pitfall.** Polyrhythm opened with all six densities at zero and produced an empty clip. Switched to Phase Pattern and applied it. The Groove Pool carries a separate 16-event MIDI 36 pattern. Inspect the track’s MainSequencer → ClipSlotList and listen to the launched clip. Counting all MIDI events in the Set misidentified the groove as generated notes.

**Kontakt evidence.** Native Access reported both installed. Kontakt 8’s local index lists Picked Nylon 1.1.0.0 (2 instruments, 100 snapshots) and Vintage Organs 1.5.3.0 (100 instruments). Compared short peak-normalized factory previews. Picked Nylon Melody, Dead Muted and Dark Matter each opened with a resonant picked tone. The excerpts alone did not establish damping behavior. Tonewheel B3 had a rolling swell, Transistor Continental a more constant bright edge and Basic Rock 1 a more cutting, moving top.

**Next in Live.** Kontakt 8.15.2 VST3 loaded, but its floating editor was inaccessible. Both standalone hosts timed out and opening the Melody file directly gave no verifiable playback. Removed the empty instance from the lab. Test the two NKIs separately on fresh tracks with the Touch clip, confirm pitch, then test guitar switches and organ rotary speed as described in the guide. Reopen and replay from the middle before marking either as played.

## Engineer Lab 01 · 19 December 2026

**Played in Live 12.4.17 Suite.** Separate scratch Set at `~/Music/AstroStudio/Engineer Lab 01 - Wavetable Raum Project/Engineer Lab 01 - Wavetable Raum.als`. Session View, 120 BPM, 4/4, 44.1 kHz, Main 1/2. Manual keyboard probes only. No clips required. Arm one MIDI track, click its header and use the computer MIDI keyboard. Return to C3–D4 and unarm afterwards. No artist decision or bounce.

**Track 1 · Wavetable → Raum AU 1.3.7 → Main.** Initialized Basics / Basic Shapes at 0% position, Osc 2 and Sub off, volume −9 dB, amp A 1 ms, D 600 ms, S −6 dB, R 600 ms. Played A W S S on the computer keyboard for adjacent pitches and a repeated note. Dry, the round tone steps up clearly. With Raum’s default insert a single short note leaves a spreading, fading sound well beyond key release. Track and Main peak holds read −9.31 dB dry and −6.70 dB after the wet pass. These were manual performances, unsuitable for a preference test. The saved Set identifies AU. Reopened and replayed the wet note with its tail. For a voice entrance shorten the synth release first, then compare the reverb decay at equal loudness.

**Track 2 · Session Drums Studio / Standard Kits / Kit-MultirodDry.** Added after the initial recall. Played A S U Y A U and A Y S E U Y at Live C1–D2. Heard a compact low thump, dry snare, ringing hat and a short closing hit that cuts the ring. Track peak hold −10.3 dB. The sampled key tests support this interpretation of the rack metadata.

| Computer key | Input MIDI | Stored ReceivingNote | Chain |
|---|---:|---:|---|
| A | 36 | 92 | Felt kick |
| S | 38 | 90 | Snare |
| Y | 42 | 86 | Closed hat |
| U | 46 | 82 | Open hat |

Both hats share choke group 1. The private drum index projects MIDI as 128 minus stored ReceivingNote across 960 branches in 40 Studio and Club kit files. Check each unfamiliar kit’s pads before using it. Never send the raw stored number as an assumed pitch. The table covers the standard kit only.

**Track 3 · Guitar and Bass / Electric Bass Open. Track 4 · Spitfire Upright Piano.** With Live C3 as MIDI 60, played A W S S A separately on each track. In the first three attacks of the isolated system captures, a semitone spectral scan found strong components near MIDI 48, 49, 50 for bass and 60, 61, 62 for piano. The bass octave harmonic exceeded the lower component on the first two attacks. An automatic strongest-peak estimate could mislabel the octave. Check against a reference tone and test the lowest required note separately. I heard a rounded bass attack with a short string noise and a more percussive, ringing piano. These short probes do not establish the entire playable range or every retrigger.

**Recall and isolation.** A browser selection left several tracks armed together during a first bass trial. Discarded that pass. Select an empty slot on the desired track before arming and verify all Arm indicators. Repeated isolated probes including A S Y U Y on the drum kit. Saved and reopened the four populated tracks and heard each again with one arm active at a time. Recall peak holds were −8.55 dB bass, −9.69 piano, −7.77 Wavetable with Raum and −10.3 drums. The short replay used different notes from the first test. These are signal checks only. Left stopped, all tracks unarmed, keyboard restored to C3–D4.

**Next calibration.** Use a new lab revision and a fixed MIDI clip with separated and overlapping notes at three velocities. Verify repeated attacks and release before judging patch dynamics. Then test Prime Bass Melody articulation switches and a Maschine Central instrument routed from Live. Record missing content, version and exact reset behavior. Keep the lab independent of artist projects.

## Earlier project evidence · check again on a different patch

- Sol de plomo’s local session log records Kontakt 8 Electric Mint Clean and Wide (Melody), open articulation. MIDI 64 measured about 164 Hz. The part needed +12 semitones. Mint and Hypha October Evening recalled. Preserve the written part and compensate on a copy only after testing.
- The same log records Prime Bass Alternative Bass (Melody) sounding two octaves below MIDI 48, 52, 55, 59 and 64. AR70s Open Kit Full also ran in Kontakt 8 VST3. Prime Bass switch behavior remains a separate test. Keep raw Bassforge notes away from it.
- [Piano 04](../SESSION.md#fui-yo--piano-04--19-december-2026) records Spitfire Upright Piano with Utility at 55% width and independent finger releases. [Bajo 07](../SESSION.md#fui-yo--bajo-07--19-december-2026) records Electric Bass Open missing a low B-flat and sounding D at 36.8 Hz. A +12 clip copy passed all six pitch checks. Neither setting is a universal default.

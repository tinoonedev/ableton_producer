# Listening and calibration log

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

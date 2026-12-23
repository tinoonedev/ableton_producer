# Listening and calibration log

## Engineer Lab 08

19 December 2026 · [Recorded music comparisons and controls](lab08.md). Tested eight MixBox modules individually and recalled a three-slot rack. Checked both Scaler audio detectors against known chords and two mixes. Learned both Ozone suggestions on one refrain and checked transfer on four other mixes. Private evidence in `artist/listening/lab08.md` and `artist/studio/mixbox-lab08.tsv`. No song edits, artist approvals or delivery bounces. Next in Live, compare the lighter rack on a guitar answer and verify VST3 recall on a duplicate.

## Engineer Lab 07

19 December 2026 · Live 12.4.17 Suite at 48 kHz · [Tuning notes, versions and decisions](third-party.md). Five new Sets in `~/Music/AstroStudio/Engineer Lab 01 - Wavetable Raum Project/` named `Engineer Lab 07A.als` through `07E.als`. VST3 under test. The effects follow Komplete Kontrol AU Suitcase. Main 1/2. Play Arrangement from 1.1.1 at 120 BPM, 4/4. Each example occupies three bars with space for the release. Peaks below are Live track readings in dB. They establish signal and gain differences. Tone comparisons also used separate RMS-matched mono auditions of 44.1 kHz renders.

### 07A · players and gain

- Bars 1 and 4. MODO BASS 2 at Muting 0 and 100. MIDI 40, 41, 42, 40, 40, 47, 52, 47 at velocities 48, 80, 112, 90, 90, 85, 77, 64. One attack per beat, duration 0.72 beats. First peaks −16.5 and −17.8. Replay −16.2 and −18.0.
- Bars 7 and 10. Scaler 2 and ScalerAudio 2 peaked at −16.2 and −34.3 on both passes. Two beats per chord, velocity 78, release at 1.65 beats. MIDI 60/64/67, 57/60/64, 53/57/60 and 55/59/62. ScalerAudio identified all four in order on the first pass.
- Bars 13 and 16. AmpliTube 5 with PreAmp 1.5 and 6, peaks −26.3 and −14.6 on both passes. Same eight-note gesture as bass, eight semitones higher. Bars 19 and 22. MixBox empty rack at unity and half output. Initial trim failed to persist and both peaked at −27.4. Corrected saved rack gained the expected separation on replay, −27.4 and −33.4.

### 07B and 07C · processing

- First pass in 07B, same eight-note keys gesture. Dry −27.4, Ozone 12 Equalizer −27.4, Ozone Imager 2 −29.5, Trash −27.1, Vinyl Disc −23.4, Vinyl Warp −27.4, Ozone 11 Elements and Ozone 12 Elements both −27.4. Disc generated noise across the other examples. Saved muted and confirmed clean rests on reopening. The final Elements slot was outside the second capture.
- **Use 07C for EQ.** The first two examples played at −27.4 and −30.5 after making the 240 Hz bell visible. The low notes lost weight. 07B preserves the ineffective hidden band. Both Elements assistants reached their results screens and accepted Auto Gain in a separate AU host. These learned settings are absent from the Live comparisons.

### 07D and 07E · later Scaler installation

The four new VST3 entries appeared after a rescan. Same four chords as 07A. In 07D Scaler 3 was silent. Scaler 3 Audio, Scaler Detector and Scaler Detector Audio peaked at −29.5, −17.5 and −29.5. A fresh Scaler 3 instance in 07E played at −17.5. The other three repeated their readings. Heard both instrument and insert pairs. The new detector readouts and a second launch of 07E remain unverified.

### Format and session checks

In separate hosts, MODO and AmpliTube AU produced audio. Scaler 2 AU was silent while ScalerAudio 2 AU passed the source. MixBox AU passed Apple validation and metered in a native editor but crashed the separate Python host twice. Prefer the tested VST3 path. The six iZotope AUs passed audio. Intel VST2 tests gave nonzero samples on the three IK products, both Scaler 2 variants, Vinyl and Imager. Omnisphere AU and VST2 both returned silence. Do not infer format interchangeability or library availability.

Left 07E stopped at bar one with Link off. No song, recording or artist decision changed. No bounces. Next verify a named MixBox module chain against dry playback and check the new detectors on a known inversion before trusting a chart.

## Engineer Lab 06

19 December 2026 · Live 12.4.17 Suite. [Routing and tuning steps](ni-routing.md). Two new Sets in `~/Music/AstroStudio/Engineer Lab 01 - Wavetable Raum Project/`. Start at 1.1.1 in 4/4 at 120 BPM. Each passage lasts three bars including space for release. Use track meters to separate overlapping tails. Heard both first passes through system output. Values below are Live track peaks on replay in dB.

- **06A – VST3 and Kontrol**. Maschine VST3 group −8.16, Kontrol AU with Massive X Focus −32.0, Kontrol VST3 with Agonic Drone −25.5, direct Massive X Focus VST3 −27.4, Monark VST3 −14.2, dry Kontrol VST3 Suitcase −28.6, Prism FX VST3 −20.6, Guitar Rig Round VST3 −23.7. The nested synth swelled more gently than the dry Monark attack. The open hat washed across the start of Focus. Solo the individual tracks to compare.
- **06B – Inserts and outputs**. Maschine AU group −8.16, dry Suitcase −28.6, Raum Lift VST3 −28.6, Replika Wide VST3 −28.8, Supercharger Punch VST3 −23.7, Deep Seven MFX −19.8, Supercharger Dirt AU −22.9 and Kontrol VST3 with Focus −32.1. Wide added a distinct offbeat answer. Lift changed the tail with almost no change in peak. Focus reached −27.3 on the first pass. Allow for the variation.
- Both Sets recalled kick −12.0 and snare −23.0 on unarmed audio tracks 9 and 10 with Monitor In. The other kit sounds stayed on track 1. Main 1/2. No external inputs, recording, sends or sidechains added. Three new AU presets in the NI Lab folder. Left Live stopped at bar 1 on 06B. After replay the closed 06A file had only its starting transport position reset to zero. Verified both stored positions and receiver paths on disk. Next compare the split kit against its grouped version in the intended song. No song edits, artist decisions or bounces.

**Independent checks at 44.1 kHz.** In one render per patch, queried 16 stereo pairs per block. Maschine AU and MFX had signal on pairs 1–3 only. Pair 1 stayed silent on the first two hits. Pairs 2 and 3 peaked at −7.1 and −17.7 dBFS. Kontrol AU Suitcase and nested Focus produced signal on pair 1 alone. The separate offline VST3 host produced silence on nested Agonic Drone despite loading the engine. Both Live passes worked. Verify playback in the actual host.

All six Intel VST2 bundles accepted test states and produced audio in a separate Rosetta host. Sample peaks in dBFS were Massive X −25.6, Reaktor 6 −7.7, Reaktor 6 FX −2.8, Raum −12.4, Replika −11.3 and Supercharger −9.0. These checks used ascending MIDI and a trimmed drum reference. They establish operation in that host only. No old project migration or matching across all presets was tested.

## Engineer Lab 05

**19 December 2026 · [Native Instruments outside Kontakt](native-instruments.md).** Reopened all 13 named AU presets in fresh instances outside Live and measured non-silent stereo output at 44.1 kHz. Listening used RMS-adjusted mono folds of the comparisons. Values below are unadjusted stereo sample peaks in dBFS on final recall, independent of Live faders. The first table covers the original batch. See below for Live playback.

| Source or insert | Test | Peak |
|---|---|---|
| Maschine Dusty Host C1 | Notes 36–47, velocity 90 | −0.3 |
| Kontrol Suitcase ADSR | Keys | −21.9 |
| Massive X Drone Focus / Lift | Keys | −24.5 / −14.7 |
| Guitar Rig Round / Pulse / Bass | Suitcase. Factory peaks −6.8 / −0.9 / −6.3 | −17.0 / −21.6 / −18.5 |
| Raum Close / Lift | Dusty FX | −12.6 / −12.1 |
| Replika Wide / Dark | Dusty FX | −10.7 / −11.3 |
| Supercharger Punch / Dirt | Dusty FX | −9.0 / −12.8 |

Keys used 48, 49, 50, 48, 48, 55, 60, 55 at velocities 48, 80, 112, 92, 92, 85, 74, 57. Attacks every 43 blocks of 512 samples, gate 30 blocks. Dusty FX used the first eight kit hits at quarter amplitude, then two seconds of silence. Dry peak −12.4, RMS −29.5 dBFS. At full input Replika and Supercharger crossed zero by 1.3 and 0.9 dB respectively. With trim, Punch and Dirt measured −27.7 and −25.4 RMS. Raum Close and Lift measured −113 and −77 dBFS RMS in the last half second on the left.

Three matching MIDI files in `~/Music/Ableton/User Library/Presets/NI Lab/` approximate the block timings at 120 BPM with 670-tick gates at 960 PPQ. Verified note numbers, velocities and timings with AudioToolbox. The private catalog and path index live in `artist/studio/`.

### Live playback and recall

Live 12.4.17 Suite recovered 04A after a forced restart. Saved a separate 04A Recovered 1914 revision. Core Audio eventually started without a service restart. No device or monitoring adjustments. In the same `~/Music/AstroStudio/Engineer Lab 01 - Wavetable Raum Project/` folder, open the following 05 Sets. Start at 1.1.1, 120 BPM, 4/4, one entrance every three bars. Session meters show track peaks in dB. No song work, artist approvals or bounces.

- **05A – Keys kit and amps** saved, reopened and heard. Maschine, Kontrol, Focus, Lift, Round, Pulse and Bass peaked at −7.29, −25.6, −30.0, −18.4, −20.8, −24.1 and −21.9. The kit’s last pitched hit sustained across the quiet keys. Solo Kontrol for a clean check. Do not copy the whole map into a groove.
- **05B – Space and dynamics** saved, reopened and heard. Dry Suitcase, Raum Close / Lift, Replika Wide / Dark, Supercharger Punch / Dirt peaked at −25.6, −25.6, −25.6, −25.8, −25.6, −20.7 and −19.9. Same readings on both passes. The repeated attacks were clearer in Wide. For a level comparison on these keys start by attenuating Punch 4.3 dB or Dirt 9.4 dB after processing, based on independent stereo RMS. The kit needs different trims.
- **05C – Reaktor** diagnostic copy. With MPE on, two passes missed Monark, Carbon 2 and Lazerbass. Prism, Mikro Prism and TRK-01 sounded. Newscool and Space Drone generated signal on muted tracks. Use the channel 1 revision for music.
- **05C2 – Reaktor channel 1** uses the same six clips with MPE disabled. All six sounded. First peaks in order were Monark Short −14.7, Prism Close −16.0, Bell Short −11.3, Future Round −13.3, Carbon Soft −7.51 and Lazer Narrow −8.21. The two generators have no clips. With transport running, Newscool gave ticking and pitched percussion after the final phrase. With transport stopped, Polar Short produced a faint, shifting whistle. Saved, reopened and replayed. The six melodic peaks were −14.8, −15.7, −10.3, −13.3, −7.48 and −8.13 dB, with generator meters at −14.4 and −37.7. Both generators recalled deactivated. Enable only one at a time and mute it after auditioning. Allow about 45 seconds for this eight-instance Set to load on this Mac.

**Scope.** 27 NI AU presets in the User Library include 14 Reaktor states. Prism FX Deep Seven MFX and Guitar Rig MFX were tested independently. Maschine Dusty and Kontrol Suitcase had signal on the main output and silence on output pair 2 in separate AU passes. See [Lab 06](#engineer-lab-06) for subsequent routing, VST3 and nested synth tests. Standalone Kontrol stopped responding during its scan and required a force quit after normal quit failed. No global audio service restart was needed. Final Settings showed Maschine MK3 input, MacBook Pro Speakers output, 48 kHz and 512 samples. Recheck latency before tracking. Live stopped at bar 1 on 05C2.

## Engineer Lab 04

**19 December 2026 · Kontakt 8.15.2 AU in Live 12.4.17 Suite.** [Performance and tuning notes](kontakt.md#lab-04-playing-guide). Open the lettered Sets in `~/Music/AstroStudio/Engineer Lab 01 - Wavetable Raum Project/`. The unlettered Kontakt palette is the scratch source. Four new comparisons use the existing lab's MIDI tracks with single AU states and editable Arrangement clips. No song edits, artist approvals, sidechain changes or bounces.

Play from 1.1.1 at 120 BPM in 4/4. Each entry starts two bars after the last, one track at a time. Allow for overlapping tails. Signal goes to Main 1/2. Track faders at −5.19 dB, Main at unity. Returns stayed silent. Heard the first passes through computer audio. Saved in Live, reopened every Set and replayed all 31 tracks. Values below are Live track peaks in dB on replay, in order. The closed B–D files subsequently received only opening view or transport adjustments, checked against the saved data.

| Set | Bars 1 / 3 | Bars 5 / 7 | Bars 9 / 11 | Bars 13 / 15 |
|---|---|---|---|---|
| 04A · Bass and electrics, Melody then pattern | Prime Bass −17.9 / −13.5 | Electric Mint −14.7 / −15.8 | Electric Ruby Deluxe −10.8 / −11.9 | Electric Storm Deluxe −19.0 / −19.1 |
| 04B · Acoustics and kits | Strummed Acoustic −14.1 / SA2 six −22.4 | SA2 twelve −15.9 / Picked Nylon −15.6 | Open Full −7.0 / Tight Full −12.8 | Open Lite −6.6 / Tight Lite −13.8 |
| 04C · Piano and tonewheels | Piano Uno −19.9 / Bright −18.8 | Dark −19.6 / Concert −19.3 | Celestial −20.3 / Outer Space −22.6 | C3 −18.7 / M3 −19.0 |
| 04D · Hypha and transistors | Colourful Bass −11.0 / Atlantis −19.0 | Chimes −14.1 / Bare Minimum −12.2 | Bird Song −10.1 / Continental −26.3 | Compact −20.3 / spare |

Bare Minimum first peaked at −9.13 dB. All other first-pass peaks were within 0.5 dB of replay. Use these for headroom. Match by ear on the same musical passage before choosing. Next test Storm with the amp bypassed and a clean single string before translating a bass or guitar line.

## Engineer Lab 03

**19 December 2026 · played after a full restart.** Live 12.4.17 Suite, Kontakt 8.15.2 AU, 120 BPM, 4/4. Open `~/Music/AstroStudio/Engineer Lab 01 - Wavetable Raum Project/Engineer Lab 03 - Kontakt control.als`. Tracks 7 and 8 each feed Main 1/2. Launch individual clips. Scenes 1 and 2 also contain earlier lab parts. See [preset workflow and MIDI maps](kontakt.md).

| Track · scene | Clip | Reopened track peak | Heard on playback |
|---|---|---:|---|
| 7 · 1 | Touch 48 80 112 | −8.93 dB | Clear change of attack on the last two repeated notes |
| 7 · 5 | Nylon gestures | −10.6 dB | Open, damped, open, harmonic, sustained tremolo and a clean return to open |
| 7 · 7 | Nylon open reset | −12.7 dB | A separate launch produced three distinct open notes |
| 8 · 2 | Touch 48 80 112 | −13.6 dB | Steadier body than guitar, audible overlap and separate releases |
| 8 · 6 | Rotor slow fast slow | −13.3 dB | Held fifth accelerated and slowed without a new attack |
| 8 · 8 | Rotor fast restart | −12.8 dB | Faster pulsing developed from a separate launch |

**Checks.** Two Kontakt instances restored in Live’s log. Checked the saved AU states, six Session clips and rotor envelopes in the Set. On the guitar, a semitone scan of the isolated system audio put the strongest components for 60, 61, 62 and 67 at 48, 49, 50 and 55. Input 64 shifted from 52 to 64 on the harmonic. The organ showed both 60 and 48 on input 60. In scene 6 CC1 went from 0 to 127 at beat offset 4 and back to 0 at 12. Scene 8 began at 127 and reset at 7.625. These were independent Session launches. An Arrangement start inside a held note remains untested.

**Audio.** Maschine MK3 disappeared before the restart and returned afterward. Verified CoreAudio input Maschine MK3, output MacBook Pro Speakers, 44.1 kHz and 128 samples after playback. Live reported 2.90 ms input, 6.05 ms output and 8.96 ms overall. Speaker output alone had shown 14.8 ms at 512 samples. No obvious dropouts in the short checks. No physical input or round-trip measurement. Stopped, unarmed, Arrangement control restored. No artist decision or bounce.

**Files and next use.** Project presets Lab 03 Picked Nylon Melody and Lab 03 Tonewheel B3, four new MIDI files named after the gesture and restart clips, and the earlier Touch MIDI. Both K8 library copies appeared in Live’s search. For the next song audition the desired phrase with explicit resets and verify the actual section entrance.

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

**Initial blocker, resolved in [Lab 03](#engineer-lab-03).** Kontakt 8.15.2 VST3 loaded, but its floating editor was inaccessible. Both standalone hosts timed out and opening the Melody file directly gave no verifiable playback. Removed the empty instance from the lab. Test the two NKIs separately on fresh tracks with the Touch clip, confirm pitch, then test guitar switches and organ rotary speed as described in the guide. Reopen and replay from the middle before marking either as played.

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
- [Piano 04](../docs/production/SESSION.md#fui-yo--piano-04--19-december-2026) records Spitfire Upright Piano with Utility at 55% width and independent finger releases. [Bajo 07](../docs/production/SESSION.md#fui-yo--bajo-07--19-december-2026) records Electric Bass Open missing a low B-flat and sounding D at 36.8 Hz. A +12 clip copy passed all six pitch checks. Neither setting is a universal default.

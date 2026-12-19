# Eight starting points for AstroPolaris

In Live’s Templates browser search the two-digit number. Save a song copy first. The sketches are original, with no lead melody or vocal take. Tempo, key and parts are proposals. **05–11** start in Session. **12** starts in Arrangement with the same players available in Session.

## Play one comparison

Launch scenes 2 and 3 with the same spoken or sung phrase unless specified below. Scenes are independent variations. For an Arrangement performance, enable Arrangement Record, launch scenes, stop and return playback to Arrangement. When you prefer a blank start, the audio tracks are empty.

### 05 · Dark Groove and Spoken Rock · 97 BPM · E minor

**Interrupt → Wait.** Prime Bass and Abbey Road 70s Tight keep the same two-bar phrase. Electric Mint moves its entire reply 0.55 beats later, about 340 ms. Try speaking the final word across the snare. Which placement gives you time to finish without hurrying? Scene 5 adds B3 and a Maschine slap. Brass Mic is an empty input for a live answer. Try one short accent before adding a section.

### 06 · Cinematic Chamber Rock · 73 BPM · A minor

**One bow → Three bows.** Piano Uno Dark moves through Am, F, C and G. The installed Spitfire String Quartet holds E across the first three chords, then releases before G. Compare a single bow with separate entrances. Let the singer decide whether the added attack helps. Scene 5 adds soft Maschine low hits and Hypha Chimes. Cello Mic and Horn Mic are for overdubs. The loaded string instrument is the ensemble’s Long Super Sul Tasto patch.

### 07 · Trip-Hop and Broken Beats · 78 BPM · D minor

**Grid → Drag.** Dusty Elegance’s snare moves 0.088 beats later, about 68 ms. The kick, Monark and electric piano stay fixed. Scene 5 adds a six-beat chime figure. Compare scene 6 for an Abbey Road drum alternative. Record Beat Print for two bars, duplicate it and reverse only the last snare on the copy. Leave the MIDI as the fallback. Street Noise accepts a stereo recording.

### 08 · Raw Grunge and Dynamics · 86 BPM · D minor

**Soft pick → Hard pick.** Ruby Deluxe plays the same notes 38 velocity units harder. Keep the playback level comparable. Scene 4 opens the kit and introduces a separate Storm Deluxe line. Record distinct takes on Rhythm L and R, then compare them against the two virtual guitars. Guitar Rig is bypassed on the recording lanes. Try the room mic alone before raising the parallel send.

### 09 · Psychedelic Desert Rock · 118 BPM · E minor

**Four → Five.** The Mint riff repeats every four beats. A Maschine percussion figure stretches from four eighths to five with an extra hat. Give the latter five bars to meet the riff again. Scene 5 adds Hypha Atlantis. Compare the slide response with the optional Warm Fuzz on Mint. Use Metal Mic for your own short, nonpitched answer.

### 10 · Acoustic Noir · 68 BPM · A minor

**Close → Breath.** Picked Nylon moves only its last reply about 635 ms later. The bass stays in place. Try a quiet spoken pickup in the new gap. Scene 5 adds a soft Piano Uno response and a wood tick. For a real instrument, record Nylon Mic and Body Mic together, listen in mono and keep the second mic only if it helps. Chair is an empty stereo ambience lane.

### 11 · Electronic Art-Rock · 124 BPM · G minor

**Locked → Adrift.** Three Prism notes repeat after four beats or seven eighths. Hold Monark and the kick steady. After seven bars the shorter loop meets the drum downbeat again. Massive X enters on scene 4. Record a consonant onto Voice Cuts from Lead Vocal Post FX. Disarm, fade the edges and place the fragment on a Prism attack. Its Shifter and moving filter are editable. Mute Prism to hear the vocal replace it.

### 12 · Progressive and Odd Meter · 114 quarter-note BPM · D minor

**Start in Arrangement.** Eight bars alternate 7/8 grouped 3+2+2 with 9/8 grouped 3+3+3. Each pair spans eight quarter notes. Try speaking evenly through the short bar into the long one. In Session, A Seven and B Seven shift the guitar a sixteenth later against the same bass and drums. Nine and Nine wide supply the longer answers. Return to Arrangement to hear the written sequence.

## Shared controls

- **Inputs.** The two-input overdub layout uses mono 1 for lead, guitar and most spot mics, mono 2 for bass DI and the second mic of a pair. Stereo sources use both. All audio tracks start unarmed with Monitor Off. Verify the actual input and headphone path before recording. MIDI monitoring is Auto. Maschine is the AU instrument playing Live MIDI. Keep its internal sequencer empty.
- **Four print lanes.** Beat Print receives the rhythm group, Part Print the featured instrumental group, Tail Print the wet B return, and Voice Print the lead. All tap Post FX. Arm one destination, record into an empty slot, disarm and mute the source for playback. Empty audio slots have their stop buttons removed so a recording can span scene changes. Release stops programmed MIDI. Stop All Clips also stops independent recordings and loops.
- **Routing.** Instrumentals and Voice meet at Mix Bus with four post-fader returns. Reference goes straight to output 1/2, muted, with independent trim. Keep Mix Bus and return sends disabled. Tail Print and its ancestors cannot feed B. Main is clean. No active external key is required.

| Set | Beat / Part sources | A room | B echo | C long tail | D parallel |
|---|---|---:|---|---:|---|
| 05 | Pocket / Replies | 0.50 s | 99 ms slap | 1.85 s | Glue |
| 06 | Floor / Bows | 1.24 s | Dotted eighth | 3.90 s | Glue, send down |
| 07 | Break / Ghosts | 0.63 s | Dotted eighth | 3.30 s | Roar + Glue |
| 08 | Kit / Wall | 0.94 s | 99 ms slap | 2.15 s | Glue |
| 09 | Drive / Sand | 0.43 s | Dotted eighth | 3.05 s | Roar + Glue |
| 10 | Room / Wood | 0.48 s | 99 ms slap | 1.78 s | Glue, send down |
| 11 | Circuit / Voltage | 0.35 s | Dotted eighth | 4.10 s | Roar + Glue |
| 12 | Accents / Counterline | 0.78 s | Dotted eighth | 3.45 s | Glue |

## Verification and first recall

The eight installed files match the private copies under `artist/studio/templates/` and appear in Live’s index. I checked the saved notes, clip extents, group links, arm states, four returns, print taps and the meter events in 12. Each of the 36 NI Audio Unit instrument instances produced sound from its saved state and a short excerpt of its MIDI at 44.1 kHz in a separate host.

The mono checks were instrument comparisons. They combined individual loops, sometimes from different scenes, without Live’s routing, panning, inserts, returns or Spitfire rack. I pulled the organ back in 05, reduced the tick and chimes in 06, softened the Maschine kick balance in 07, brought the second guitar closer to the first in 08, lowered the pad in 09 and lifted Prism in 11. The nylon’s small releases remained exposed in 10. Timing across the meter changes in 12 still needs a Live pass.

Kontakt and Kontrol logged missing preset slots on some loads. Maschine logged user directory warnings. The selected sounds produced audio despite these messages. First check the patches after opening a copy, including Sul Tasto in 06. Launch a quiet scene and a dense one. Check all returns go silent with Mix Bus muted, record one short print after checking levels and compare its playback against the source. Save and reopen the song copy before a keeper take.

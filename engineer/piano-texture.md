# Alt-Rock Piano & Texture

Choose **Templates → Alt-Rock Piano & Texture** in Live 12 Suite. Save a new song before recording. The private backup is `artist/studio/templates/Alt-Rock Piano & Texture.als`. Keep Kontakt 8 AU and its libraries installed. The [rock template](rock-band.md) remains available for a larger mic layout.

## Let the piano carry the change

Try the same right-hand figure over a different bass note at bar 21. Leave the left hand out for one beat. If the change already feels unsettling, keep the guitar quiet until the singer finishes. This is an original arrangement exercise. The 92 BPM, 4/4 map is disposable.

| Bar | Cue | Try this |
|---|---|---|
| 1 | Piano | Play a low open fifth once. Answer above middle C with two notes released separately. |
| 5 | Close verse | Hold back the left hand under the first lyric. Keep the lead centered. |
| 13 | Wide chorus | Bring in the second acoustic performance and one high choir note after the vocal attack. |
| 21 | Pivot | Change the bass under the repeated piano shape. Let the room fall away. |
| 25 | Echo break | Replace a guitar answer with a reversed print of its repeats. |
| 29 | Last lift | Let one fuzz note sustain over the clean arpeggio. Check that the piano attack still reads. |
| 37 | Piano alone | Stop the band by ending its clips. Let the piano release become the ending. |

**Three programmed moves** open over the last two beats before bars 13 and 29. Guitar group Utility Width rises from 60% to 100%, Lead Vocal send C rises from silence to about −21 dB, and Drums send D rises from silence to about −6 dB. They fall back across the last beat before bar 21 and the last bar before 37 respectively. Instrument entrances, mutes and chords are yours to write. The audio and instrument lanes are empty.

For a fixed balance, bypass the guitar Utility and deactivate C and D. For a closer comparison, isolate one change and match levels. In [Automation Mode](https://www.ableton.com/en/live-manual/12/automation-and-editing-envelopes/) inspect the three envelopes when moving sections. Moving only the map clips leaves the automation in place. Use actual meter markers and Main tempo automation for timing changes.

## Source choices

- **Piano + Keys** comes first. Pick Acoustic Piano on stereo 1/2 or Piano Uno Dark on MIDI. Both have optional 60 Hz filtering, a 1.25 dB lift at 2.5 kHz and slow Glue. Check the lowest chord before engaging the filter. Tape Choir takes stereo audio with an optional 150 Hz cut. EP or Organ is stereo audio. Tonewheel C3 is a second Kontakt MIDI instrument. The two Kontakt states come from [Lab 04C](lab.md), with no song MIDI. Tape Choir is an empty recording lane.
- **Drums** pairs Kick 1 with Tight Snare 2, or Overhead L 1 with R 2. Toms uses 1/2. Mono Room uses 1 with a bypassed heavy Glue. Compare the real room alone with D alone before stacking them. The drum group offers subtle Drum Buss drive and EQ.
- **Guitars** uses mono 1 for separate performances. Acoustics have optional 100 Hz cuts. Clean Arp has Clean Amp, 2×12 Cabinet and slow Chorus-Ensemble. Fuzz Lead has Warm Fuzz, Amp and Cabinet. Enable the chains for DI playback. Leave them off for a miked amp.
- **Bass** pairs DI 1 and Grit 2. Try the 90 Hz lift and 2.2 kHz shelf only if the piano leaves space. Compression starts bypassed at 4:1 with 20 ms attack.
- **Vocals** uses input 1 for successive passes. Lead has bypassed EQ, compression and split-band de-essing. Double Octave and the two harmonies leave the dry center available.
- **Texture** holds Echo Print. Together with the four instrumental sections it feeds Instrumentals. Vocals and Instrumentals meet at Mix Bus. The four returns target Mix Bus too. Main is clean. Reference is muted and goes directly to 1/2 outside Main volume control.

Maschine MK3 has two inputs. A stereo pass occupies both. Audio tracks start unarmed with Monitor Off. Confirm the headphone path first, especially with Live output on the laptop speakers. Use Auto for software monitoring only with the direct cue off. The MIDI instruments use Auto. Take lanes are folded on Acoustic Piano, Lead Vocal, Fuzz Lead and Echo Print. Limiting is reserved for a mix copy because [bypass can retain latency](https://help.ableton.com/hc/en-us/articles/360001820360-Viewing-the-latency-of-a-plugin-or-Live-device).

## Four returns and one editable echo

| Return | Starting setting |
|---|---|
| A · Classic Room | 250 Hz high-pass into Hybrid Reverb with the built-in Classic Room impulse and 1.4 s decay settings. Piano sends about −24 dB, drum group −22 dB. |
| B · Tape Throw | Quarter-note Echo, 62% feedback, wobble, 270 Hz–3.9 kHz filtering and Saturator. Sends start down. |
| C · Damped Plate | 350 Hz high-pass, 24 ms predelay, 2 s Reverb. Clean Arp and Tape Choir feed it lightly. Lead Vocal joins on the lifts. |
| D · Drum Crush | Fast 10:1 Glue with a low return fader near −18 dB. Set threshold from the actual kit. Gain reduction depends on the hits. |

1. Play a recorded guitar or synth phrase. Raise B briefly on its last note. Keep other B sends down. The [Echo controls](https://www.ableton.com/en/live-manual/12/live-audio-effect-reference/#echo) let the repeats smear when delay time moves. Keep feedback bounded. The print itself provides no peak protection.
2. Check **Echo Print → Audio From → B-Tape Throw → Post FX**, Monitor Off. The [Post FX tap](https://www.ableton.com/en/live-manual/12/routing-and-i-o/) captures the wet chain before the return fader. Reduce the source send or the last device output if the print is too hot. B sends are disabled on the print, its parent groups and all returns.
3. Arm only Echo Print, record through the decay, then disarm. Turn down the source B send and mute B before playing the print. Duplicate the clip before reversing, trim its gain and fade the edges. Try landing the reversed peak just before bar 29.
4. On first recall, test that muting Mix Bus silences both dry music and tails. Check both Kontakt patches, room impulse, send automation and a quiet print before tracking a keeper.

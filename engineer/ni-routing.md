# Native Instruments routing and format checks

19 December 2026 · Live 12.4.17 Suite, native Apple Silicon. See the [tuning guide](native-instruments.md) for the source patches and [Lab 06](lab.md#engineer-lab-06) for playback evidence. Keep the plug-in format already saved in an existing song. For a new session use the format whose routing and automation you have checked.

## Massive X inside Komplete Kontrol

In Komplete Kontrol 3.5.5 search Instruments for Agonic Drone and double-click the preset. Confirm Massive X appears and the macro names replace the placeholders. A preview alone does not establish that the engine loaded. After the standalone scan, the fresh Kontrol AU reported Massive X VST3 as the nested instrument. Both Kontrol AU and Kontrol VST3 played the synth in Live.

- **NI Kontrol Agonic Drone** starts at Cutoff 385 Hz, Delay 25.9%, Reverb 23.1%. Allow the tail to settle before judging the next chord.
- **NI Kontrol Drone Focus** brings these to 164 Hz, 6% and 8%. A fresh Kontrol AU restored those three settings. For a subdued moving bed behind a voice, try opening Cutoff alone on the last word, then check whether it pulls attention off the lyric. Leave headroom for a louder replay.
- On this patch the nested AU exposed Cutoff, Delay and Reverb at IDs 103, 105 and 106. The direct Massive X AU used 2, 4 and 5. Map by name and verify the displayed units. Do not copy automation indices between hosts.
- Use the direct Massive X device when a single synth and its own parameters are enough. If Kontrol shows an unavailable engine, check the standalone plug-in list, allow the scan to complete, close it and try a fresh instance. Keep the original track intact until recall passes.

## Separate Maschine outputs

Load **NI Maschine Dusty Split** in the AU or start with the working VST3 track in 06A. Keep the original **NI Maschine Dusty Host C1** if the existing group processing matters. Sending a Sound straight to an external pair skips the Group chain, including its saturation and lo-fi effects. Match gain and compare the groove before committing.

| MIDI and Sound | Sound → Output → Audio → Dest. | Live VST3 receiver | Live AU receiver |
|---|---|---|---|
| 36 Kick Elegance 1 | Ext. 2 | Maschine Out 2-Maschine 3 | 3/4-Maschine 3 |
| 37 Snare Elegance | Ext. 3 | Maschine Out 3-Maschine 3 | 5/6-Maschine 3 |
| 38 closed and 39 open hat | Group → Master | Original instrument track | Original instrument track |

1. In Maschine select the Sound. If clicking the row only auditions the pad, open Mixer and click its Sampler slot. Check the Sound name before changing the destination. Leave Group input on Manual, Host, All, C1.
2. In Live create two audio tracks. Choose the Maschine track in each upper Audio From menu. Select the named plug-in output below it. Only then set Monitor In. Leave both unarmed. Route to Main. Post Mixer would copy the original track.
3. Play 36, 37, 38 and 39 in sequence. The first two attacks should land on the receivers alone. Check for auxiliary sends if they also reach the group. Sound effects such as the snare’s Metaverb can leave a tail on the assigned pair. Kick 2 on note 40 is still in the group.
4. When printing, preserve the MIDI and switch off the live path before judging the recording. These are internal stereo buses. They do not require extra physical outputs or a change to Mac speaker routing.

## Format choices

All nine non-Kontakt NI VST3 entries in Live produced audio, counting Reaktor 6 and Reaktor 6 FX separately. Reaktor FX and Guitar Rig 7 processed the same piano source in 06A. Use Reaktor with MPE disabled for Monark. The tuned Deep Seven patch worked in both Reaktor 6 FX VST3 and the Reaktor 6 MFX AU.

Maschine 3 MFX reproduced the split kit with MIDI in an independent AU host. Feeding audio alone to this kit produced silence. Use the instrument for normal drum sequencing. Guitar Rig 7 MFX reproduced the Pulse rack on audio in the AU host. MFX tests do not establish arbitrary MIDI control mappings. Reaktor’s separate MIDI-only component is absent from Live’s NI plug-in list.

The older VST2 bundles are Intel-only. Native Live’s scan did not accept them. For an existing older session, check the sound in a compatible host and keep the source until the replacement is verified. Opening the VST3 with the same product name does not guarantee preset migration.

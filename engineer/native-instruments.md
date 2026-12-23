# Native Instruments outside Kontakt

19 December 2026 · [Lab 05 evidence](lab.md#engineer-lab-05). The [inventory](inventory.md) lists eight NI products outside Kontakt. Tests used the Mac Audio Units, including Guitar Rig 7 FX. Keep existing VST3 and MFX instances in their original format. Separate vendors such as iZotope have their own entries.

## Start a comparison

In `~/Music/Ableton/User Library/Presets/NI Lab/` each bold preset below has the prefix `NI ` and extension `.aupreset`. There are also three editable MIDI files. Use 120 BPM, 4/4 and one track at a time. Start monitoring low. Check the AU name, patch and output before enabling any sends. Keep the original MIDI, match levels after processing and compare in the passage, including the next entrance.

Search `artist/studio/ni-plugins.tsv` by bank and preset. Each row gives format, installed path and optional preview. This local Maschine browser snapshot contains 3,757 distinct rows after removing 50 duplicate Bass Music Essentials copies. 1,874 rows have a preview. A file or preview can exist while its engine is unavailable. The index includes 1,554 Guitar Rig racks and 164 Massive X and expansion entries. It covers specific browser formats, with no guarantee of completeness or compatibility.

## Instruments

**Maschine Dusty Host C1** · Maschine 3.7.3, Dusty Elegance Kit. Use this for a dry, editable groove. Load the Group with +Patterns off and an empty scene. In Group → Input → MIDI set Key Mode Manual, Source Host, Channel All, Start Note C1, Thru off. Leave the Group on Master for the first check. Run NI Dusty Map. The first seven slots are below, followed by five more hits to identify before assigning them. The first kick has sampler polyphony 1, so check whether quick doubles cut the body short.

| MIDI | Sound | Performance check |
|---|---|---|
| 36 / 40 | Kick Elegance 1 / 2 | Alternate for weight, then listen for uneven lows |
| 37 | Snare Elegance | Backbeat here. A conventional MIDI 38 snare part triggers the hat |
| 38 | ClosedHH Elegance | Short ticking attack |
| 39 / 42 | OpenHH Elegance 1 / 2 | Compare the wider wash and swell, then test closure with 38 |
| 41 | Slap Elegance | Try as an answer between snare hits |

For NI Dusty FX put Utility **before** the effect at −12 dB. The raw kit peaked at −0.3 dBFS at velocity 90. A downstream fader cannot protect the insert. For separate outputs follow the [Maschine routing checks](../docs/production/ABLETON_PRODUCTION_PLAYBOOK.md#maschine-inside-live).

**Kontrol Suitcase ADSR** · Komplete Kontrol 3.5.5. Choose One-shots → 70s Suitcase Tremolo C3 V2. Switch the sampler from One-shot to ADSR, Tune 0, loop off, attack 0, decay 217 ms, sustain 1, release 217 ms. NI Keys and Amps gave a rounded pulsing attack and distinct releases. The first three dominant frequencies measured 131, 139 and 147 Hz on notes 48–50. For tighter gaps shorten release first. With full sustain the decay knob has little leverage. Check a longer hold before using this single sample as a sustained piano. The two Release slots in this AU both displayed 217 ms. Changing ID 116 to 60.7 ms shortened the sound. Changing ID 128 alone to the same value left every sample unchanged. Verify by playback before mapping. After the scan, Massive X played inside both versions of Kontrol. See [nested controls and split routing](ni-routing.md).

**Massive X Drone Focus / Massive X Drone Lift** · Massive X 1.7.2+12, Agonic Drone. Wait for named macros and actual sound. Early reads showed generic macros and silence. Shared settings are Spread 20.9%, Width 50.3%, Reso, Shift and Seq zero. Focus uses Cutoff 164 Hz, Delay 6%, Reverb 8%. Lift opens to 1.35 kHz, 19% and 22%. Focus sounded hollow and rounded. Lift swelled into a brassy buzz with a moving tail. If the line needs to emerge slowly, first automate only Cutoff between those values. Raise Delay and Reverb in the gap if there is room. Replay several times and trim Lift separately. Even with identical macro readback, its peaks varied by about 5 dB.

## Effects

These are **inserts**. For a shared Raum or Replika return set Mix fully wet, bring up the send from silence and check for doubled dry sound. All measurements used the main stereo path without external sidechain.

### Guitar Rig 7 FX 7.0.2

Three factory racks were loaded through the AU while the browser stalled. The comparison source was the Suitcase phrase. Check input channel, gate, pick transient, muted strings and noise again on a real DI. Keep the clean take. Set amp gain for the breakup point and adjust Preset Volume to match level afterwards.

| Preset | Changes from the factory rack | What to listen for |
|---|---|---|
| **Guitar Rig Round** | Almost Clean, Hot Solo+ Normal. Treble 9.05 → 6.8, Presence 9.78 → 5.8, Preset Volume −1 → −12 dB. Control Room Pro and Vintage Verb remain | Smooth, roomy edge. Reduce the verb before adding treble if the second attack disappears |
| **Guitar Rig Pulse** | 60s Crunch, AC Box XV Volume 10 → 6.5, Depth 3.75 → 2.2, Preset Volume 0 → −15 dB. Tremolo free at 3.1 Hz, Tone Cut 8.4, cabinet room 7% | Sustained edge and a distinct pulse. Listen through several bars for drift against the tempo. Reduce depth if the pulse swallows a pickup |
| **Guitar Rig Bass** | Clean Bass, Fast Comp into Bass Pro, Gain −28.8 → −31.1 dB, Drive 0, Control Room Pro, Preset Volume −2 → −12 dB | Forward low mids and a quick drop on upper notes. Check bottom octave and mono before blending with dry bass |

On Pulse the reopened AU reported AC Box XV Depth 2.20 and the separate Depth macro still at 0.375 normalized. At the midpoint of the phrase, a move to 0.90 on the macro and a separate move to 9.00 on the amp gave identical output. Start from the actual component value to avoid an unintended jump. The MFX also reproduced this FX rack on the same stereo input in the AU host.

### Raum 1.3.7

Airy, Dense, Size 50%, Diffusion, Modulation and Damp 25% each, Feedback 0, sync and Freeze off. **Raum Close 1.7s** has 10 ms predelay, Low Cut −6 dB and Mix 23%. **Raum Lift 3.2s** has 25 ms, −12 dB and 32%. Lift left a much longer wash after the hats. Keep the initial syllable separate with predelay, shorten decay for the next line, then set the amount. Low Cut here reads in dB.

### Replika 1.6.7

Modern, Wide, dotted eighth (375 ms at 120 BPM), saturation and modulation off. **Replika Wide 32** uses 32% wet, 25.2% feedback, 28 Hz–15,644 Hz. The kick and hat both returned clearly. **Replika Dark 24** uses 24%, 21.6%, 72 Hz–6,932 Hz. Its answer sits further back. If the bass rhythm doubles, filter the repeats or send just the upper part. Lower feedback when the second repeat intrudes. Verify host sync after a tempo change.

### Supercharger 1.4.11

Input Trim and Output 0 dB, sidechain off. **Supercharger Punch 48** uses Compress 4.60, Punch on, Dirt off, Mix 48%. **Supercharger Dirt 38** uses 5.95, Punch off, Dirt on, Mix 38%. Dirt gave a thicker, softer kick and brought quieter details forward. For the test clip trim Punch by 1.8 dB and Dirt by 4.1 dB downstream to approximate the dry RMS. Retune to the actual performance. If hats keep filling the spaces, lower the blend first.

## Reaktor 6.5.2

**Use Lab 05C2 with MPE off for these Reaktor patches.** With MPE on, Monark, Carbon 2 and Lazerbass stayed silent through two passes even though adjacent tracks played. Turning off MPE on the devices restored all three on the same clips. Check the note channel before replacing an apparently silent ensemble. Preserve expressive settings on unrelated instruments.

Eight installed ensembles plus Prism FX were tested. Use the AU instrument for pitched parts and the MFX for incoming audio. If a drag fails, expand the product under Player and double-click the ensemble in the lower list. Wait for the panel and snapshot to change. Save an AU preset separately and decline changes to the shared factory file. The local index includes 1,476 ENS/RKPLR rows.

The following are measured changes and listening observations in the AU host. Values follow the instrument displays. All preset names in this section begin with `NI Reaktor `. The six melodic tracks use the edited versions.

| Source → saved version | Tuning and musical use |
|---|---|
| Monark from Maschine Central Balsamic → **Monark Short** | Master 78 → 50, LP1 Cutoff 35 → 26, Resonance 7.6 → 3.6, Contour 3.8 → 5.2, filter decay 36 → 24, amp decay 39 → 27, sustain 6.6 → 3.8. The sharp downward whistle became a short, blunt attack. Leave gaps for repeated accents. With Legato glide 3.4 and about 81 ms overlap the first attack gave way to a continuous softer line |
| Prism from Alati → **Prism Close** | TIME 73.6 → 52.4, HI AMT −1.55 → −2.25, RELEASE 36 → 59, reverb mix 0.76 → 0.18. The distant, almost vocal wash turned into short pitched replies. Left-channel final half second fell from −42 to −69 dBFS RMS |
| **Mikro Planet Bell** → **Bell Short** | TIME 78.8 → 51.6, HI AMT −0.90 → −2.25, RELEASE 4 → 58, reverb mix 0.63 → 0.19. A low bloom became discrete hollow knocks. Final half second −17 → −90 dBFS left RMS. Check mono, which lost about 3.2 dB on the short version |
| **TRK Future B** → **Future Round** | FM oscillator. Filt Cut 0.37 → 0.24, AuxEnv to Filt Cut 0.65 → 0.34. Firm plucked front, quick stop. Peak dropped from −3.8 to −6.2 dBFS. Leave space for the kick before programming ducking |
| **Carbon Missing Man** → **Carbon Soft** | Missing Man Formation. Cutoff 34 → 2, modulation amount 0.654 → 0.283. Rounded, moving notes with a small answer behind them. Still peaks near −1 dBFS. Trim before any drive |
| **Lazerbass Decromium** → **Lazer Narrow** | Dispersion amount 0.68 → 0.10 with partial beating off. The bright, spreading sweep focused into a nasal pitch bend. Mono loss fell from 1.4 to 0.1 dB, RMS rose 3.5 dB. Match before judging |
| **Newscool Amnesia** | 4 Simple Gliders, length 16, step 1/16, Run on. Independent AU playback without host clock was silent. Live transport started the pattern without a clip. Try changing the step before changing the sound |
| **Space Polar Wind** → **Polar Short** | Attack 80 → 42, Decay 80 → 47, Gain 0.98 → 0.60, Space Release 72 → 41. Allow several seconds for onset. This generator can sound with transport stopped. Mute its track before opening up Main |
| Prism FX → **Deep Seven MFX** | Factory Deep Seven was silent on the test input even with notes. Set detector threshold 0.58 → 0.12, In Gain 0.48 → 0.64, EXT 0 → 0.85. On the trimmed kit the effect now rang with audio alone (−10.9 dBFS peak). Adding MIDI strongly emphasized the pitched lows (−3.2 dBFS). Start with extra input trim and verify both feeds. Also verified in Live as MFX and VST3 FX |

## Other candidates from the manuals

These original preview candidates and further experiments are separate from the tested settings above.

| Preview candidate | First controlled test |
|---|---|
| Monark · Dutch Sub | Compare a detached low pair with an overlap. In View B change note priority and retrigger separately. Compare gated glide, which holds pitch at release, with free running glide. See Monark §5.3 |
| TRK-01 Bass · Acrobatic State | First disable ducking and play a sustained note. Set DUCK ENV TRIG to a dedicated note and place it on the kick. Tune recovery to the next bass attack. See §18.4 |
| Mikro Prism · Planet Bell | Play a single strike. Compare TIME and RELEASE independently, then lower HI AMT if the top rings over the next word. See §4.1 |
| Prism · 5th Bell | Separate exciter attack from modal decay. Check the pitch of the ringing tail against the chord. Prism FX has no indexed preview. Test that variant with audio and MIDI reaching the effect. See Prism §§5–6 and 6.4.1 |
| Carbon 2 · 3step 905 | Isolate oscillators before sweeping the filter. Check tempo dependence on a held note |
| Lazerbass · 3.5 Floppy Bass | Hold the root and compare brightness, partial beating and dispersion separately. Check the low octave in mono |
| Newscool · Amnesia | Check the Life sequencer with transport stopped, started and restarted from the same bar. Compare successive cycles |
| Space Drone · All Come Down | Isolate the generator from its reverb. Verify silence after stop before using long tails |

For the last four consult the installed Reaktor Factory Selection R2 manual. For new patches, load one ensemble per fresh instance, confirm its snapshot, check neighboring notes or sequencer start, adjust one control, save and reopen in a disposable Live Set. Record exceptions in the lab log.

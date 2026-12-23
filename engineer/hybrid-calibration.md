# Hybrid v2 · 23 December 2026

Live 12.4.17, 120 BPM, 4/4. The local calibration folder under artist holds Hybrid Test 02 and 03 as separate Sets and 96-second Main renders. Both WAVs are 44.1 kHz stereo, 24-bit, normalization off. Peak sample levels were −10.0 and −19.8 dBFS. Keep the templates empty. The numbers below describe this Mac and these saved patches.

## What to audition first

The private Hybrid-Guitars.wav compares four-second excerpts at −24 LUFS each, with two seconds of extra Mint decay. Test 03 uses C to Am at velocity 85. For each acoustic pattern, send the switch 70 ms before the chord and release it 70 ms after the attack. This lead time is a tested starting point at 120 BPM. Slots depend on the patch.

| Reel | Instrument and switch | Listening cue |
|---|---|---|
| 0:00 | Strummed Acoustic 36 | Open, clipped strums with distinct gaps |
| 0:04 | Strummed Acoustic 37 | Muted pulse for a busy lyric |
| 0:08 | Strummed Acoustic 38 | Broader ringing response |
| 0:12 | SA2 six-string 36 | Space around the chord change |
| 0:16 | SA2 six-string 37 | A stronger initial stroke and quieter answer |
| 0:20 | SA2 twelve-string 36 | Bright spread, check the top end against the vocal |
| 0:24 | Mint 36 | Staggered eighth notes with overlapping releases |

Test 03 also contains all four slots 36–39 for each patch at 0:02, 0:20 and 0:38 respectively. All twelve selections produced audio. The patterns and mixes vary, so this comparison cannot isolate the effect of string count. Let one rhythm part lead. Try Mint in the gaps or remove it. Preserve the singer’s reference guitar if it carries the phrase better.

## Instrument response

Test 02 used velocities 35, 75, 115 in order. The figures are mono fold-down RMS in dBFS over the first 250 ms for drums and 220 ms for strings. They include the saved signal paths. The wider-spaced ride and crash figures come from Test 03 at 1:14 and 1:21, measured over 230 ms.

| Part | Soft | Medium | Hard |
|---|---:|---:|---:|
| Kick 36 | −53.1 | −40.0 | −29.6 |
| Snare 38 | −54.8 | −39.2 | −29.4 |
| Tom 1 47 | −61.6 | −47.3 | −34.0 |
| Tom 2 45 | −45.5 | −38.6 | −29.2 |
| Floor 43 | −52.7 | −41.5 | −27.6 |
| Ride 51 | −75.9 | −56.7 | −48.4 |
| Crash 49 | −70.0 | −64.1 | −36.2 |
| Prime Bass 52 | −37.4 | −33.4 | −29.1 |
| Electric Mint 62 | −46.2 | −37.1 | −34.9 |
| Electric Storm 62 | −42.7 | −42.9 | −43.5 |

The five shells ran in sequence from 0:02. Decay can affect the next quiet hit. At 0:18 the hat ran 66, 42, 68, 76–80, 44, 70, 42. Separate snare strokes 37, 40 and 38 sounded at 0:23.5. Test 03 at 1:29 used 46 with Live controller target 6 at 0, 64, 127 and 0. At 400 ms the tails measured −63, −86, −91 and −63 dBFS. Preserve the controller lane in Live. A notes-only file cannot carry this opening curve. Keep related hats on one instance and check the source mapping before interpreting GM note 46.

Prime, Mint and Storm start at 0:28, 0:50 and 1:12 in Test 02. Switches 36–39 were followed by 36, a short 46, an open reset and a softer overlapping second pitch. Prime produced a clear percussive tap at 46. Mint muted sharply at 37 and repeated the attack at 39. Storm’s 37 cut the sustain while changing velocity alone made little level difference. Avoid assuming Storm uses Mint’s complete switch map. Use duration and damping for contrast.

Test 03 at 0:56, 1:00 and 1:04 bends each sustained pitch up, down and back to center. ±4096 moved the pitch about one semitone either way. Prime 52 sounded near 41 Hz, Mint 62 near 147 Hz. Storm carried several strong chord tones. Verify each new register and reset pitch bend before the next phrase.

## Amp and cabinet recall

Test 02 uses the same two-note figure per instrument. Listen at the three times given for direct, processed and saved blend. The inactive chain was at the mixer floor. The isolated Rig pass used 0.45 linear gain. Compare at matched loudness. The render kept the actual level differences. The saved gains below are the template blend.

| Part | Times in seconds | Guitar Rig components | Direct / Rig dB |
|---|---|---|---|
| Prime | 40.5 / 43.5 / 46.5 | Bass Rage + Matched Cabinet Pro 25 | −0.35 / −26 |
| Mint | 62.5 / 65.5 / 68.5 | Twang Reverb + Matched Cabinet Pro 13 | −1.45 / −16.5 |
| Storm | 84.5 / 87.5 / 90.5 | Citrus + Control Room, Setup 2 | −1.4 / −24 |

The isolated bass Rig sharpened the edge. Mint gained a longer wash and Storm a narrower rasp. Keep the existing direct-led balances as starting points. The cabinet numbers were read from the saved Guitar Rig component state. This tests each amp and cabinet together. No independent cabinet swap or microphone shootout was performed.

The installed v2 files matched the generated copies. Both reopened as Untitled with eight drum outputs into Batería. Matching AU state bytes and mixer levels were checked against the rendered test Sets. No test clips, clip automation or locators were carried over. This verifies the saved configurations and routing. Recheck actual audio during the first song, especially quiet cymbals. Tino has not chosen a favorite pattern.

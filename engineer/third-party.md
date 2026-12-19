# Third-party instruments and processing

Use the [Lab 07 playback record](lab.md#engineer-lab-07) to find the actual comparisons. The settings below are experiments on short phrases. Reconsider each choice with the singer and rhythm section in the room. For the paired reference passages on this Mac, see `artist/listening/engineer.md`.

## Bass as a voice or a pulse

**MODO BASS 2 · 2.0.2.** Start on ’60s P-Bass, Finger, alternating strokes and normal touch. Compare Muting 0, 50 and 100 before touching the EQ. With 0 I can trace the upper note through its decay. At 100 I hear a short woody knock and the space before the next attack. At equal MIDI lengths this changes the perceived rhythm. The offline 100 pass lost 4.6 dB RMS against 0, so trim the open version down for comparison.

When the bass inherits a guitar reply, try 0 with a deliberate early release on the pickup. Under a close spoken line try 50 first. Use 100 for a pulse if the pitch still reads on small speakers. MIDI 40 produced about 82 Hz on this patch. Recheck if replacing Prime Bass, whose tested input for that sounding pitch differs by two octaves. Keep an untouched copy of the player’s notes.

## Harmony under a sung line

**Scaler 2 and ScalerAudio 2 · 2.9.1.** The instrument’s soft piano gives a clear sense of chord weight. The audio insert can change monitor level. Use a duplicate, keep its output away from the dry path and choose Detect → SRC Audio. Start the red analysis button just before the pickup and stop after the release. At threshold 4 the electric piano test returned C major, A minor, F major and G major in order. C major and A minor both fit all seven pitches. Decide the tonal center by singing through the cadence. Listen for the lowest moving note before accepting an inversion.

**Scaler 3 and Scaler 3 Audio · 3.4.0. Scaler Detector and Scaler Detector Audio · 1.2.0.** Use 07E for the working test. New instrument instances played rounded, overlapping chords. Both Audio inserts passed the shorter Suitcase sound. If Scaler 3 opens silent, check host MIDI and the internal sound, then compare a fresh instance on a separate track before replacing anything. The initial silent state is preserved in 07D. Its cause remains open. Audio throughput alone gives no evidence of a correct transcription. The verified four-chord readout belongs to ScalerAudio 2.

**Try next.** Keep the sung note fixed. Sustain E over C and A minor, then release it just before F. Compare with holding it over F for a major seventh. If the shift to F starts to sound resolved too early, keep the suspended color. Copy the winning voicing to editable MIDI and release each hand independently. Check that the audition piano is silent when judging the final player.

## Attack, density and space

**AmpliTube 5 · 5.7.1.** Default JCM800AT4 chain, PreAmp 1.5 versus 6, Master about 6.13, Presence 2.34, Bass 6.29, Middle 4.88, Treble 5.23. These are the stored control values. On a plucked test the lower setting exaggerated the nasal edge of the high attacks. The higher setting filled the spaces within each note and gave the low repeats more weight. It added 8.2 dB RMS on that source. Compensate after the cabinet and remeasure for each take. Try the softer drive under a sentence, the thicker one for a reply. If a syllable loses its edge, shorten the overlap before scooping the whole guitar. These tests used synthetic plucks and keys. Recheck the input on a real DI. ToneNet reported database errors in the offline host. Local amp playback still worked.

**MixBox · 1.5.0.** Start empty and measure the rack at unity. With the same input, half linear output gave a 6 dB drop. Check the saved rack output after reopening. The first host change sounded correct and saved at unity. Keep gain compensation in a downstream Utility if the change fails to stick. For an uneven reply, try a compressor in slot 1, adjust attack until the first pick remains, then set release to recover before the repeated note. Compare adding the amp in slot 2 versus using AmpliTube alone. Check module names, power and slot mix before mapping automation. The slot parameters were numbered and attempted module loads returned Empty. Rack gain is verified. The compressor and amp chain remains a proposal.

**Ozone Imager 2 · 2.3.0.** Width −50, Stereoize off, preserved the measured mid and halved the side amplitude on the stereo test. Try narrowing the sustaining keys under a close voice, then returning to 0 on the answer. Check mono and the apparent depth of the tail. Width changes cannot restore a missing center. Test Stereoize separately if a mono source actually needs space.

**Trash · 1.3.0.** Compared the starting 100% global mix with 18% global, band 1 drive 0.68 and band mix 0.50, limiter on. The lighter blend let the little steps between pitches come through with less fuzz. To tune one variable at a time, hold drive fixed and raise global mix from 0 until the reply stays audible at low playback level. Then hold mix and refine drive. Avoid doubling the dry signal on a parallel return. Check the vowel and the bass attack with the effect bypassed.

**Vinyl · 1.13.0.** The starting 1970 setting with 80 dust amount, +10 dB dust gain, wear 10 and warp 24 kept clicking during rests. The final second of silent input measured about −59.6 dBFS RMS. For movement without the clicks, try year 2000, 45 RPM, sine warp 14, wear and dust amount 0, dust gain at minimum, electrical and mechanical noise off. That version returned silence. Leave the noisy Disc track muted except for deliberate comparisons. Fade after the device to confine noise to a single phrase. Reducing the input alone leaves generated noise audible.

## Tonal balance and delivery

**Ozone 12 Equalizer · 12.2.0.** In Stereo, add a visible bell and check its power. Compare the curve and output against bypass. In 07B the host reported band 2 enabled at 240 Hz, −5.25 dB, Q 0.71, yet it passed the test signal unchanged. In 07C the visible node worked. The broad cut thinned the lower notes and cost body. For a competing chord under a baritone, first try moving one inner voice up. If the conflict persists, begin around −1 dB on the accompaniment, vary frequency by ear and inspect Delta. Back off if the chord loses its pitch center. Compare with Gain Match and check the following chord.

**Ozone 11 Elements · 11.3.0 and Ozone 12 Elements · 12.2.0.** Use a dedicated pre-master copy. Preserve existing versions. Both initial Live inserts passed the test phrase. The assistants were exercised separately with a repeating drum reference. In 11 use Start Listening. In 12 use Start Assistant → Custom to choose a target and analysis window. The test used Classic Rock and 8 seconds. The panel initially showed −9 short-term loudness, −0.1 output and true peak off. Those values are unsuitable as automatic delivery instructions. Check the intended destination and true peaks independently.

Both assistants reached Relearn and accepted Auto Gain. Toggle bypass at matched level. Listen to the start of the loudest word and the decay into the quietest one. Scale Equalizer amount first, then compare Maximizer, Width Match and Stabilizer individually. On a drum-only input the interface still offered a vocal adjustment. Leave Vocal Balance alone until a real lead is present. Reject a louder result if the snare flattens or the narrator stops changing distance. No song master or learned chain recall was evaluated.

## Unavailable sound

**Omnisphere · AU bundle 2.0.3d.** Indexed, Intel only. The Intel AU passed validation and the AU and legacy VST rendered silence with test MIDI. No STEAM library was located. Preserve any existing instance. Before choosing it, locate its content, load one named patch, check the active part and MIDI channel, listen to adjacent pitches and release, then reopen. For an immediate sustained response audition a tested [Hypha patch](kontakt.md) and time its release to the next breath.

# Lab 08 · MixBox, Scaler and Ozone on recorded music

19 December 2026 · Native Audio Units in temporary local hosts, stereo 44.1 kHz, 512 frames. [Live VST3 evidence](lab.md#engineer-lab-07) is separate. The private passage notes and chord lists are in `artist/listening/lab08.md`. Auditions used time-aligned excerpts matched to −19 LUFS in stereo then folded to mono. Width figures come from stereo measurements. The choices below are starting points for a fresh comparison with the singer.

## MixBox 1.5.0

Start empty at unity. Listen to the phrase and its release. Load one slot, verify the module name after recall and compensate gain outside the rack. A saved preset filename gives no guarantee the module is active.

**What worked.** Each row was tested alone on the same 16.7-second full mix. A is the state returned by loading the module with no explicit controls. B is a lighter setting read back from the AU. All eight B renders differed from the empty rack and their A versions. Δ LU is the integrated loudness change against empty before matching. Mix means slot mix. Wet means the module's own DryWet. Settings are native AU state values.

| Module | A → B | Δ LU A / B | Listening decision and next use |
|---|---|---|---|
| Channel Strip | Drive 6 → 1, LS gain 2.83 and HF boost 2.86 → 0, mid 0 → −1.5 at 350 Hz | +3.39 / −0.56 | The lift is less compelling after matching. Try the mid cut on a cloudy guitar and restore it if the body disappears. |
| Chorus | Depth 100 → 38, rate 0.30 → 0.21, wet 50 → 12 | −3.16 / −1.07 | A makes a held vowel swim. Try B on a sustained reply and check pitch and mono. |
| Digital Delay | Sync on → off, time 0.26 s in B, feedback 46 → 17, wet 23 → 9, bandwidth 3000 | −0.73 / −0.14 | B is faint in the band. Raise wet on one word ending until a single answer reads. Check sync against Live tempo separately. |
| Digital Reverb | Time 1.6 → 0.85, color 4737 → 3900, wet 24.8 → 9 | −0.18 / −0.03 | B leaves more room for the next consonant. Extend only if the gap needs a tail. |
| Distortion | Shape 4, gain 14.28 → 4, mix 100 → 12 | +10.50 / −0.53 | Start monitoring low. A roughens the whole line. Bring B under one accent and check the sibilants. |
| Filter Phaser | Depth 75.61 → 40, feedback 28.32 → 12, overdrive 2.74 → 1, stages 2, mix 100 → 12 | +1.39 / −0.92 | Keep the center steady. Try the moving filter on the held answer and bypass over the next lyric. |
| Flexi Amp | Amp 0, cab 2, gain 7 → 3, bass 7.52 → 4, mid 3.91 → 5, mix 100 → 12 | +4.08 / −0.93 | A hollows the full mix. Try the parallel color on one guitar, then compare a direct amp take. |
| Limiter | Drive 8 → 2, overload −5.3 → −3, release 0.20 → 0.12 | +6.59 / +1.98 | B still adds level. Match again and check pick attack and snare recovery before keeping it. |

**Recall.** Channel Strip → Chorus → Digital Reverb at B settings gave −20.21 LUFS against −18.56 empty. A fresh AU restored all three names in order, the same loudness and a difference of −119 dBFS RMS from the first pass. Audition about +1.65 dB of comparison gain here. Prefer dry under the vocal. Try the rack on the guitar answer.

**Coverage.** See `artist/studio/mixbox-lab08.tsv` for 77 effect folders. Of 67 module identifiers confirmed in factory racks, eight loaded and 59 returned Empty, including Compressor and Black 76. Ten other names lacked a confirmed identifier. Four of these returned Empty and six attempts crashed the isolated renderer (EQ PA, Filter-C/M/O/R and Sunset Spring Reverb). Avoid those speculative state loads in a song. Use the normal module browser if availability changes. Eight matches the count in [IK’s MixBox CS description](https://ikmultimedia.com/blogs/news/mixbox-1-5-update). The installed license tier remains unconfirmed.

## Scaler 3 Audio 3.4.0 and Scaler Detector Audio 1.2.0

Select **Detect Audio** explicitly, check input threshold, clear the previous cards, start detection before feeding audio, play once and stop detection after the release. Read the detected row separately from the diatonic suggestions. Detector opened in Detect MIDI even as an audio insert. We verified live audio input in both editors. File import and Live MIDI capture remain separate checks.

The control used six synthesized chords, 1.8 seconds each with a 0.2 second gap. One pass per engine.

| Source | Scaler 3 | Detector |
|---|---|---|
| C | Cmaj ♯11/F♯ | Gmaj13(sus4)/F♯ |
| Am, F, G, C/E | All four matched | All four matched |
| Dm7 (D F A C) | F/A | Fmaj add13/A |
| Suggested scale | C major | G major |

The final Detector label can describe the same pitch classes with a different bass. Both added an absent F♯ at the opening. Recheck the attack with a pickup and isolate the bass before accepting inversions. On one recorded refrain both suggested E minor and the same first four roots, then produced 12 versus 10 cards overall. On a second passage they suggested different keys. Begin with bass attacks and vocal timing. Hold the underlying chord across passing notes, then add a third or extension only if it matters to the line. See the [writing workflow](scaler-3.md).

## Ozone Elements 11.3.0 and 12.2.0

11 **Start Listening** and 12 **Start Assistant → One-Click Master** each reached Relearn and chose Rock on the same looping refrain. Analysis start positions were free-running. Capture the suggestion before touching controls. Recheck the quiet section and the hardest attack in context.

| Stereo pass | Integrated LUFS | Approx. 4× peak dB | Side/mid dB | Fresh AU LUFS |
|---|---:|---:|---:|---:|
| Input after −6.02 dB trim | −18.56 | −8.53 | −9.90 | — |
| 11 | −7.78 | +0.26 | −8.97 | −7.80 |
| 12 | −7.85 | +0.24 | −8.88 | −7.87 |

Second loop measured with 5,608 samples of observed offset corrected. Peak estimates use 4× interpolation and need a final true-peak meter for delivery. Match 11 down about 10.78 dB or 12 down 10.71 dB against this trimmed input. The original vocal grain and guitar answer already carry the passage. Keep dry here. Neither suggestion wins clearly at matched level.

Reusing each state on four other excerpts produced positive peak estimates on two more mixes with both versions. Learn each mix afresh, reduce processing if attacks flatten, leave output headroom and verify the rendered file. Turning down a limited signal cannot restore the attack.

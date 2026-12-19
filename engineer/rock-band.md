# Rock Band Multitrack · Live 12 Suite

Open **Templates → Rock Band Multitrack** and save the new song in its own project. [Workspace copy](../Studio%2001%20Project/Rock%20Band%20Multitrack.als). The starting grid is 120 BPM in 4/4. Replace the empty Intro, Verse and Chorus clips and matching locators at bars 1, 5 and 13 as the song takes shape. Use [meter markers](https://www.ableton.com/en/live-manual/12/arrangement-view/#time-signature-changes) for changes of time signature and Main tempo automation for speed changes. A locator only names a position.

## First pass

Live showed Maschine MK3 input, MacBook Pro Speakers output, 48 kHz and a 512-sample buffer. The assignments assume overdubs. **Check headphones and the cue path first.** A direct cue from Maschine and Live playback on the laptop may reach different destinations. Avoid an open mic through speakers.

| Input | Choose one source per physical input |
|---|---|
| Mono 1 | Kick In, Snare Top, Hi-Hat, Rack Tom, Bass DI, all guitars and all vocals |
| Mono 2 | Kick Out, Snare Bottom, Floor Tom, Bass Amp |
| Stereo 1/2 | Overheads, Room, Keys Stereo or Synth Pads. Uses both inputs. |

For example, record Bass DI on 1 and Bass Amp on 2 together. For two rhythm guitars, record two performances in succession on 1. Center the first while tracking, then restore the hard pans. A simultaneous multitrack kit needs more physical inputs. Relabel channels in Input Config only once the patch is known.

1. Start with Lead Vox, input 1. Verify the mic preamp, actual meter response and headphone balance. With hardware monitoring, leave Monitor Off. For a software cue, disable the direct path first, choose Auto and arm only the intended source. Check [recording latency](https://help.ableton.com/hc/en-us/articles/7938193554460-Recording-Audio) before keeping a take.
2. Try the loudest phrase. Peaks around −12 dBFS leave room for a surprise. Reduce preamp gain if peaks approach clipping. Utility adjusts playback and cannot repair converter overload.
3. Loop the phrase with a lead-in. Lead Vox and Lead Guitar each have two folded take lanes. [Cmd–Option–U](https://www.ableton.com/en/live-manual/12/live-keyboard-shortcuts/) reveals them in Arrangement. Keep whole breaths and word endings.
4. Inspect device latency by hovering over the title bar. Add Limiter in a mix revision only. [Bypassing a device retains its latency](https://help.ableton.com/hc/en-us/articles/360001820360-Viewing-the-latency-of-a-plugin-or-Live-device). Reduced Latency When Monitoring is an option to compare for software cues. Global settings were left alone.

## Signal paths

Drums, Bass, Guitars and Keys feed Instrumentals. Instrumentals and Vocals meet at Mix Bus, then Main. Utility comes first on every audio path except Main, which is clean. The inserts after trim on recording tracks and groups start bypassed. Check Snare Bottom’s polarity test with the top and overheads in mono. Keep the setting that preserves the snare body. Check DI and amp timing the same way.

- **Drums** has Drum Buss, EQ Eight and Glue. Snare and tom gates should preserve quiet hits and ringing tails.
- **Bass** has a 30 Hz high-pass, 4:1 Compressor and Saturator. Check the lowest sustained note before committing.
- **Guitars** has 80 Hz and 10 kHz cuts plus Glue. **Keys** offers a 2 dB dip at 320 Hz for crowded passages.
- **Lead Vox** has a 70 Hz cut, 3:1 Compressor and Multiband Dynamics split-band de-esser. Vocals and Mix Bus each offer Glue. Try the mix compressor at 2:1, slow attack and auto release. Let the loud section determine threshold and gain reduction.

All [sends](https://www.ableton.com/en/live-manual/12/mixing/#return-tracks-and-the-main-track) start at −∞, post-fader. The intended return destination is Mix Bus. Its sends and all return sends are disabled to prevent loops. No external sidechains. Verify the return destinations and mute Mix Bus to check for leakage before relying on the routing.

| Return | First audition |
|---|---|
| A · Drum Room | Raise Snare Top into stock Reverb, 950 ms decay and 20 ms predelay. Listen for the snare to sit behind the voice without losing its edge. |
| B · Vocal Slap | Raise Lead Vox for one filtered repeat, 95 ms left and 115 ms right, zero feedback. Check the next consonant in mono. |
| C · Lead Hall | Send only the final vowel or guitar answer. A 400 Hz high-pass precedes 2.4 s Reverb. Pull the send back before the next line. |
| D · Drum Crush | Feed DRUMS once. Glue starts at 10:1 with fast attack and release. Set threshold against real hits, then blend from the low return level. Listen for cymbal surges. |

For the first A/B, keep the verse dry and try B on just the last word. Match perceived level. Does the repeat make the voice feel closer or turn it into two syllables?

**Reference** is muted, has no input and goes directly to external 1/2. It bypasses Main volume and processing. Start with its Utility attenuated by about 12 dB, mute Mix Bus, then match comparable passages by ear. A fixed trim cannot establish integrated LUFS. Mute Reference again before printing Main.

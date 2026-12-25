# Ableton Live production playbook

This guide is the working reference for a producer who can operate Live directly on this Mac. It is an applied workflow for this band, not a substitute for checking the actual Set or installed plug-ins. The local build notes last recorded Live 12.4.5; Ableton's release page lists 12.4.7 as of this playbook's review on 2026-12-18. Confirm the installed version in Live before relying on version-specific menus. The workflow targets Live 12 Suite.

## 1. Start by listening and protecting the song

1. Read the current song brief and the last decision. Identify the song's purpose, the part the artist wants to keep, and the next open question.
2. In Live, inspect the title bar and project, then check tempo, time-signature markers, locators, tracks, active clips, routing and transport. Confirm whether Session clips are overriding Arrangement playback.
3. Play the current version before editing if a trustworthy audio output is available. Note the first memorable idea, where attention drops, and what the voice needs from the band. Do not call something a listening observation if audio was not actually heard.
4. Use **File → Save Live Set As** to make a named working revision before editing. Keep the prior Set, original audio, imported MIDI and Forge saves. For a major alternative, duplicate the Set or song folder.
5. If the Set is meant to travel, use **File → Collect All and Save** and include the relevant external media. Plug-ins and sample libraries still need to exist on the destination Mac.

Never delete takes, source files, or backups as part of routine cleanup. If a Set opens with missing media, find the source or ask before replacing it with a different recording.

## 2. Establish the audio path before recording

Open **Live → Settings → Audio**. Read the currently selected CoreAudio input/output, sample rate, buffer size, and channel configuration. Test sound from the intended output and check the track's input meter with the performer or instrument connected. Do not silently change the system's audio device or listening level.

- Use the interface's native/CoreAudio driver where available. A smaller buffer reduces monitoring latency but leaves less time for the computer to process; increase it for a dense mix if playback crackles, and lower it for tracking if needed.
- Set recording input gain at the preamp so normal peaks remain comfortably below 0 dBFS. Avoid clipping the interface input. A hotter recording is not automatically a better one; retain clean headroom for the mix.
- Choose **Monitor Auto** for Live monitoring while an armed track is stopped, or **Monitor Off** with interface direct monitoring when the artist needs the lowest-latency cue. Avoid hearing both paths at once.
- In Live 12, inspect **Keep Monitoring Latency in Recording**. Leave it on for software instruments/effects where the monitored timing is what should be captured; turn it off for acoustic sources or direct monitoring when that is the intended timing reference. Confirm with a short test take before the keeper performance.
- Driver Error Compensation corrects inaccurate latency reporting; it is not a knob for moving a performance until it looks right. Calibrate only when the symptom warrants it, using Live's documented loopback procedure.
- Do not disable Delay Compensation globally as a casual latency fix. First find high-latency plug-ins, use a low-latency tracking path, or freeze/bounce the heavy track.

## 3. Record vocals and comp performances

### Tracking

- Make a dedicated audio track named for the singer and part. Set the input to the connected mic channel, confirm mono input for a single mic, and verify clean signal on the meter.
- Record a dry source whenever possible. Put monitor effects on a separate return or a clearly labeled monitor chain, and keep the committed vocal available without processing. Printed effects can be an additional creative take, not the only source.
- Give a short performance cue: lyric, intended emotion, breath place, and what to do on the last word. Do not coach pitch and timing so tightly that the performance loses its character.
- Capture more than one full phrase or pass where it helps the singer settle. Use Arrangement take lanes/comping; keep the best whole phrases and preserve expressive consonants, breath and word endings. Crossfade edit boundaries and audition every comp transition in context.
- Keep a playlist of alternate comps by duplicating the track or saving a new Set before destructive consolidation. Do not delete the take lanes until the artist has approved the comp and the original recordings are safe.

### Comping in Live

Arrangement recording creates take lanes on armed tracks. Show them from a track header or with **Cmd–Option–U** on Mac. Audition each lane, select the best sections, and copy selected material to the main lane. Take lanes are hidden while Automation Mode is active. Verify the main lane plays the intended comp from beginning to end.

### Editing

- Correct edits by phrase and word first. Use clip boundaries, fades, clip gain and timing edits before heavy processing.
- Move a phrase only when the performance sounds wrong against the intended pocket. Keep the original and make a parallel alternate if the fix is debatable.
- Use warp markers sparingly on lead vocals. Check consonants, vibrato, breaths, formants and sustained vowels after every time edit. Avoid a mechanically straight vocal if the song depends on push and pull.
- Pitch correction is an artistic choice. Retain a dry comp; compare a gentle correction against the uncorrected take at matched loudness and preserve intentional slides and note transitions.

## 4. Arrange in Live around a point of view

### Plan the song form

Use the [Hybrid song manager](HYBRID.md). For a supplied liked take, recover the form before reconstruction. For a new idea, plan the Suno draft first and defer production until Tino has selected a take.

For a new song, do this before the first Suno or Bridge generation, stem request, MIDI arrangement or recording. Save a short map in the song notes and use it for the generation brief and Live locators.

1. Name the story’s turning point. Choose a form that works in the requested style and point to a relevant reference. Explain what its pacing achieves, then write an original sequence for this song.
2. Map each section’s bars, approximate start time, energy, lead part and transition. Use one fixed tempo rounded up to a multiple of 5 BPM unless Tino specifies otherwise. Estimate the running time at that tempo and meter. Check when the hook arrives and how much space remains after the turning point.
3. Include a pre-chorus and a bridge in most songs. Give the pre-chorus a job on the way to the hook, such as shortening the vocal phrases while the bass climbs. Let the bridge change perspective, harmony or pulse so the return means something different.
4. Design an opening gesture and an ending. Try a solo or instrumental exchange with a clear arc. Choose where the band pulls back, how a repeated section changes and what makes the peak feel earned. Leave space to try a distinctive sound, noise, silence or unexpected turn tied to the story.
5. Listen to a rough pass end to end before detailed production. Compare the actual form with the map. If it feels rushed, give an idea time to develop. If it drags, cut a repeat or change who leads. Update the map when the performance suggests a better form.

For example, a 4/4 rock sketch at 120 BPM could open with an 8-bar motif, then use verse (12), pre-chorus (4), chorus (8), instrumental answer (4), verse (12), pre-chorus (4), chorus (8), solo (8), bridge (8), changing final chorus (16) and outro (8). Those 100 bars run 3:20 before the tail. Let the solo unravel into the bridge and bring the opening motif back in a different register at the end. Choose lengths afresh for each song.

### Bridge and Skydive

Both are required for every song. After the form plan, choose a passage where a different performance could change how the listener hears the story. Check prior results before repeating a trial.

1. **Prepare in Skydive.** Preserve the current Live revision as A. Record the bars, tempo, meter changes, protected parts and one musical question. Use Skydive to prepare a separate project containing only the guides cleared for Bridge. Check the actual files, including muted tracks and unused media.
2. **Generate in Suno Bridge.** Follow the [Bridge pilot](../tools/SUNO_BRIDGE.md) for upload scope, authorization, cost and attempt tracking. Opening the project in Bridge uploads its audio. Request an isolated dry alternative by default. Preserve the original return, prompt and source location. Check for a pending return before retrying an uncertain submission.
3. **Compare through Skydive in Live.** Bring the return into a working revision as B. Check timing, meter changes and tail, then audition A and B at matched levels through the next entrance. Save, reopen and verify playback. A rejected take still counts as a completed comparison.
4. **Log both steps.** Record the Bridge return and Skydive revision, passage heard, result and any decision from Tino. If either tool is unavailable, identify the pending step and next action. Continue independent work and resume there before final sign-off. An offline rehearsal alone leaves the comparison pending.

### Build the arrangement

Arrangement View is the song timeline; Session View is useful for trying combinations of clips, scenes and live alternatives. Commit a useful improvisation into the Arrangement, then check **Back to Arrangement** if Session launches have overridden it.

Begin with the strongest idea. A texture, a drum entrance, the last line or a stretch of silence can organize the whole piece. Explore these possibilities in any order.

- **Voice and harmony.** Speak the lyric in rhythm, mark stress and breath, then audition two singable contours. Try changing the chord while the melody stays still.
- **Bass and drums.** Choose which kick hits the bass supports and where its note lengths set the pace. Listen for ghosts, pickups and rests against the vocal. In compound or changing meter, state the beat groups and check each bar line in Live.
- **Guitar or keys.** Try a riff, drone, chord color or short reply in a register that gives the voice space. Listen through the consonant and the breath that follows.
- **Section contrast.** Change density, register, rhythm, note length, dynamics or the timing of an entrance. A return can shrink, break off or take on a different harmony.
- **Sound and automation.** Let a delay become a second voice, move the room around a stationary singer or narrow the stereo field as the tension rises. Keep the gesture editable.

Use locators for sections and important transitions. Check the last bar into the next first bar, the final stop, the first vocal entry and every meter/tempo change. For MIDI clip edits, keep notes that cross bar lines intact. Grid quantization, Groove Pool and MIDI Tools are options, not a default correction; compare against the original feel.

### Time and meter

Live's Arrangement time-signature markers control the bar grid. For the study, import the Drumforge meter map at the start, verify the first two bars and each return, then align bass, chime and voice at the same origin. Treat Drumforge's groupings and actual performed accents separately. The study's seven is grouped 3+2+2 and nine as 3+3+3; verify rather than infer from a clip's displayed length.

## 5. Build sounds and signal paths deliberately

- Identify the job of the sound before loading a patch: attack, sustain, range, role, articulation, mono/stereo behavior, and whether it needs to sit in front or behind the voice.
- Draw on the instrument vocabulary. Write the part so another musician can play it. Keep the notes or performance alongside the patch and automation that give it character.
- When loading Kontakt, verify that the instrument actually appears and sounds. Check MIDI note octave, playable range, velocity response, keyswitches, sustain behavior, channel, output and patch name. A preset's marketing label is not a test.
- Keep MIDI source tracks and a plainly pitched guide beside specialized articulation tracks. A keyswitch instrument can respond to a note as a switch rather than a bass pitch. Check low notes against a tuner and by ear before committing the performance.
- For an audio clip, choose Warp on purpose. Turn it off for a rehearsal bounce or non-rhythmic performance that must keep its original timing. Use Beats for transient-heavy rhythm, Tones for monophonic pitched material, Texture for sustained/noisy material, and Complex/Complex Pro for full mixes or polyphonic material when needed; audition the result because each algorithm colors the sound.
- Put shared reverbs/delays on return tracks when that gives coherent space and saves CPU. Use sends to place parts in the same acoustic world. Check the result in mono and make sure the dry path is not duplicated by multichannel Kontakt routing.
- Use group tracks for related material and a clear routing scheme. Name tracks by role and part. Keep Guide, Reference, and scratch tracks clearly labeled and exclude them from final prints.

### Generating stems

After archiving the liked song, run the [full instrument pass](HYBRID.md#full-instrument-pass) directly on suno.com in Chrome with v6.1 and 100% Audio Influence. Keep Bridge for the separate passage trial. Apply the dry sound guidance below to both.

1. Request an isolated, dry performance by default. Ask for no added reverb, delay, bus processing or mastering. Keep the playing and instrument character the song needs.
2. Save the untouched file in the song project. Listen solo through a pause and the tail. Label it **Dry** only when verified. Use **Source** when uncertain and note audible effects or bleed. Keep any cleanup as a separate edit.
3. Keep a **Processed reference** of the same performance when available. If a printed effect defines the part, preserve that version and request a dry companion when possible. A different generation is a separate take.
4. Align source and reference to the same start in Live, or document the bar and source offset for excerpts. Keep original MIDI when available. Build mix effects on editable devices and returns. Match levels for comparison and mute the reference during normal playback.

### Maschine inside Live

The local VST3 bundle reports Maschine 3.7.3. An Audio Unit is also present. The earlier rehearsal used samples from Maschine Central offline. Plug-in playback and recall in Live still need an audition.

1. **Host the instrument.** In a working revision, load Maschine 3 VST3 on a MIDI track. Preserve the format of an existing instance. Load one instrument into a Sound slot or a kit into a Group. Note the library, preset, Group and slot. Start with stereo output.
2. **Choose where the notes live.** For Live clips, stop any Maschine Pattern playing the same notes. For a Maschine performance, retain the Pattern and its scene changes, disable duplicate Live notes and check playback from a locator midway through the song.
3. **Map the part.** For a pitched Sound, use its MIDI input with Host as source and a dedicated channel. On a separate Live MIDI track, set MIDI To to the Maschine track and the matching plug-in channel. Give additional instruments distinct channels. For a kit, use Group MIDI input in Drumkit mode or map the start note manually. Record actual MIDI note numbers for the pads used. Audition soft and loud notes, pitch, sustain and release. Verify that only the intended Sound responds.
4. **Separate audio where it helps.** For example, send the kick from Sound → Output → Audio to an available external pair such as Ext. 2. On a Live audio track named Kick, choose Audio From → Maschine host track → matching plug-in output and Monitor In. Solo the kick, then mute the receiving track in the full mix. Check for a second dry kick, lost Group processing or changed ambience. Keep a single dry path and any intentional sends.
5. **Check recall.** Save and reopen the working revision after protecting other edits. Replay the phrase, including its pickup and tail. Confirm the same patch, routing, groove and automation. Log missing content or an unverified step. A sample played in Simpler is a separate fallback.

See [NI’s MIDI routing example](https://support.native-instruments.com/support/solutions/articles/69000879801-native-instruments-triggering-maschine-instruments-from-midi-tracks-in-ableton-live) and [Live’s routing guide](https://www.ableton.com/en/live-manual/12/routing-and-i-o/). NI illustrates Maschine 2. Confirm the controls and output labels in the installed version.

### Sidechain map

Review each audio and instrument track, individual drum outputs, groups, parallel paths, returns and Main. Mark each as a trigger, a target, both or independent. Keep guides and references out of musical triggers. Trace the signal up to Main so the same phrase does not accidentally duck twice. The routes below are proposals.

| When listening reveals… | Try this route | Back off if… |
|---|---|---|
| Kick attack vanishes under a held bass note | Isolated kick → Compressor on bass. Compare against shortening just the overlapping note. | The bass loses its pitch or the next pickup dips. |
| Guitar or keys obscure words only while the singer is active | Lead → external input of a compatible dynamic EQ on the competing part. Limit the cut to the range found by ear. A phrase ride is another option. | The chord turns hollow or breaths move the whole band. |
| Echoes cover the next line | Lead → Compressor after the wet delay on Eco oscuro. Let the repeats rise between lines. Try Sala separately if the room masks the words. | The first useful echo disappears or the room surges between syllables. |
| A sustained texture needs a pulse | A Maschine percussion output → sidechain of Gate on the texture. Adjust hold and release to shape each opening. | Quiet hits chatter or the texture clips off the next vocal pickup. |

**Set up the route.** Insert [Compressor or Gate](https://www.ableton.com/en/live-manual/12/live-audio-effect-reference/) on the target, unfold Sidechain, enable the external source and select the key track and tap. Choose Pre FX for raw audio where available, Post FX for processed audio independent of fader rides, or Post Mixer to follow the mix. For a virtual instrument, pick a point where audio exists. For [third-party effects](https://help.ableton.com/hc/en-us/articles/209775325-Sidechaining-a-third-party-plug-in), select the source in Live’s plug-in panel and enable external triggering inside the plug-in where required.

**Hear what triggers it.** Audition the key where possible, then turn key monitoring off. Filtering the detector changes which events trigger compression. Live Compressor still turns down the whole target. To move only one frequency region, use a dynamic band with confirmed external key support or automate an EQ band.

**Tune in context.** Loop a collision and a nearby gap. For compression, set threshold and ratio for the smallest useful change, then tune attack to the onset and release to the next phrase. Watch gain reduction while the key plays and rests. For a gate, check which hits open it and how long it stays open. Compare at matched loudness across a quiet and a busy section. Check that muting, rides and requested stems behave as intended. A deliberate pumping effect can follow its own rhythm.

Keep a short entry with the song for each active route. Include section, key and tap, target and device position, key filter, settings, observed response and listening decision. Group independent tracks in one line.

## 6. Mix in an order that protects the performance

### Mix practice

Listen through once before looping. Name the moment that draws attention and the moment that needs help. Choose one lesson from the singer’s recordings or another reference that fits this song.

For a finished song, take responsibility for the entire mix and master by default.

1. Balance every active part in context. Follow the focal line through sparse and dense passages. Adjust performance, gain, pan and automation before adding devices.
2. Check every channel, group, return and Main. Use EQ, dynamics, saturation, space and other plug-ins where they improve a specific passage. Compare at matched levels and keep clean paths when they work better. For drums, compare the kit and playing dynamics against the guitar and bass before compressing. Check the backbeat when the guitars enter and the decay in the gaps.
3. Preserve editable sources and earlier versions. Check mono, transitions, dynamics, loudness and true peaks. Render Main with its tail, listen back to the actual file and log the revision, format, measurements and remaining decisions. Keep smaller edits within the requested scope.

These exercises use the existing listening notes.

| Passage | Skill to develop | What to listen for in our mix |
|---|---|---|
| Sueño del iluso around 1:06 and 2:34–2:48 | Keep an intimate vocal present as the band enters. Compare a phrase ride with a change in the backing level. | Can you hear the word start, feel the drums enter under the vowel and still hear the breath afterwards? |
| Tempestades bravas at 1:28–1:45 | Pass the foreground between voice and guitar. Compare an automated guitar entrance with an EQ change. | Does the guitar take over cleanly and give the next line back to the singer? |
| Aomame at 0:04 and 3:16 | Preserve bass pitch as the kick grows busier. Compare note lengths and keyed compression in separate passes. | Can you follow the low melody and feel the extra push without the bottom dropping out? |
| Tres diablos at 0:37–0:55 | Compare the first line, guitar answer and repeated line at matched loudness. In our mix, try opening the guitar tone only for the answer. | Does the refrain gain bite while the voice stays close and the next word comes through clearly? |
| Solita va at 4:04, 4:11 and 4:19 | Follow the low part under the same word. Compare a late kick pickup with a rest under an unchanged take. | Does the word sound more exposed while the next chord still feels on time? |

Match the perceived level of comparable sections with playback trim. Keep the reference clear of the song’s bus processing. Use the same lead-in for A and B, compensate for device gain and change one variable at a time. Listen before looking at meters. Check the winning move in the full arrangement, in mono and on a second available playback system when practical. Keep system volume and device settings intact.

Save a short lesson with the revision. Note the bars, what was heard, what changed, the trade-off, where the improvement held up and the singer’s decision if given. Revisit that lesson on the next similar passage. A useful lesson might be “The ride kept the consonant clear but brought the breath forward. End the ride before the inhale.” Treat that example as hypothetical.

### First balance

1. Establish the focal sound and balance levels and pans around it. Keep the dry vocal available for comparison. Retain any effects that carry the composition.
2. Listen quietly at a consistent monitoring level. Make the vocal intelligible without making every instrument small. Check at the loudest section, the quietest line, and the transition into the ending.
3. Mute groups to find the source of a problem. First try an arrangement change, level ride, note length or register change; then use EQ, compression, saturation, ambience or width for a specific reason.
4. Match loudness before judging A/B choices. A louder version often sounds more exciting even when its balance or tone is worse.

### Processing decisions

- **EQ:** remove only problems you can identify. Use complementary arrangement and register choices before carving. Check the vocal against guitars, cymbals and upper harmonics; check bass against kick fundamentals. Listen in the full mix after any soloed diagnostic.
- **Compression:** use it to manage a real dynamic problem or shape an envelope. Set attack/release to preserve the vocal consonant and the instrument's useful transient. Compare bypassed at matched loudness; do not compress because a preset or meter says to.
- **Vocal control:** ride phrases and important words before relying on a compressor. De-ess only where sibilance distracts. Use pitch correction and saturation as audible creative decisions, not invisible defaults.
- **Space:** use a short room/early reflection to place a part, and longer reverb or delay for a specific emotional tail. Filter returns and automate them so they do not mask the next lyric. Preserve the dry center of the lead.
- **Stereo:** keep the low end stable and check compatibility in mono. Make width from distinct parts, timing, modulation or ambience; avoid simply widening the lead until it sounds impressive on headphones.
- **Automation:** ride the arrangement into a chorus and shape individual phrases. Automated mutes, send changes and effect tails can create drama more effectively than extra tracks.
- **Master bus:** preserve headroom and avoid using a limiter to disguise arrangement or balance problems. If a loud listening version is requested, keep the mix before limiting recoverable.

There is no universal track peak, LUFS target or compressor setting that makes this song sound professional. Establish headroom, avoid clipping, compare at matched level, and choose final loudness for the release context after the mix works at ordinary listening level.

## 7. Save, bounce and verify

Before a significant bounce, save the Set. Use a selection that begins at the real song start and includes the chosen reverb/delay tail. Confirm the correct Arrangement is active, reference and guide tracks are excluded, and the right Main or selected tracks are being rendered.

### Stereo mix print

- Export the **Main** output for the mix the listener hears. Use WAV at the session's sample rate for a normal mix review; render 24-bit for a common delivery print or 32-bit float for continued processing/handoff, following the receiver's specification.
- Disable Normalize for consistent mix comparisons unless a specific handoff calls for it. Keep dither off at 32-bit float. Apply dither once only when reducing bit depth for a final fixed-point delivery, not on successive intermediate bounces.
- Include the final reverb/delay tail. For a normal song, do not enable Render as Loop; use it for an actual seamless loop.
- Give the file a clear song, revision, mix purpose and date. Reimport the WAV or play it outside Live. Check start, ending, channel count, silence, clipping and that it corresponds to the saved Set.

### Stems

- Select the full arrangement range for every stem so all files share the same start and end. Use clear, stable track names and the session tempo/key in a text handoff.
- Decide before export whether stems are **dry** or include shared returns and Main effects. Avoid printing the same shared reverb on every stem unless that is what the receiver requested. If including returns, inspect the resulting balance so ambience is not multiplied unexpectedly.
- Confirm whether group processing should be embedded, which bus effects are included, and whether parallel/sidechain relationships will survive isolated playback. A full mix print is still the reference.
- Deliver a full mix, a no-lead mix or instrumental when requested, and stems only when useful. Verify every rendered file exists and plays.

### Consolidation and rendering

Use Freeze to reduce CPU while keeping the source recoverable. In Live 12.2+, **Bounce Track in Place** commits an entire audio/MIDI track to audio and replaces its content; **Bounce to New Track** renders a clip or time selection to a separate track while preserving the source in a deactivated state. Earlier Live 12 builds use Freeze and Flatten for the corresponding destructive commit. Save a new revision before either operation on important material.

## 8. Troubleshoot from evidence

When something fails, identify one symptom and test one cause at a time:

- **No sound:** check selected audio output, Main routing, track activator, mute/solo, clip state, device bypass and meters from source to output.
- **No input:** confirm device input enabled in Settings, track input channel, Monitor/Arm state, cable/preamp, and meter movement.
- **Clicks/dropouts:** inspect CPU and plug-in load; increase buffer for playback, freeze/bounce a heavy track, and remove unnecessary devices. Recheck after each change.
- **Late recording:** test Monitor mode, direct monitoring, Keep Monitoring Latency, plug-in latency and the interface's reported latency. Use Driver Error Compensation only after establishing a repeatable loopback offset.
- **Wrong bar after import:** check tempo, time signature and grouping at the file's start; verify each subsequent change and clip origin. Do not quantize the whole song to hide a mapping error.
- **Missing sound or samples:** check the device's library path and Live's File Manager. Collect media into the Project only when portability is needed; do not move installed libraries as a repair.
- **Unexpected export:** verify the active Arrangement, render range, rendered track, session overrides, returns, Main effects, normalization and tail. Reimport and audition the file.

## 9. Research sources and version check

Use the official manual and Help Center for current control names and exact steps. The installed version can change; confirm menus and behavior in Live rather than relying on a stale screenshot.

- [Live 12 release notes](https://www.ableton.com/en/release-notes/live-12/) — version changes; the page lists 12.4.7 as of this playbook's review on 2026-12-18.
- [Arrangement View](https://www.ableton.com/en/live-manual/12/arrangement-view/) and [Recording New Clips](https://www.ableton.com/en/live-manual/12/recording-new-clips/) — timeline, recording and take-lane workflows.
- [Comping](https://www.ableton.com/en/live-manual/12/comping/) — take lanes, auditioning and building a comp.
- [Recording Audio](https://help.ableton.com/hc/en-us/articles/7938193554460-Recording-Audio) and [Mixing / monitoring](https://www.ableton.com/en/live-manual/12/mixing/) — input monitoring and Keep Latency behavior.
- [Driver Error Compensation FAQ](https://help.ableton.com/hc/en-us/articles/115000234830-Driver-Error-Compensation-FAQ) and [Reducing latency](https://help.ableton.com/hc/en-us/articles/209072289-How-to-reduce-latency) — latency sources and calibration.
- [Audio Clips, Tempo and Warping](https://www.ableton.com/en/live-manual/12/audio-clips-tempo-and-warping/) — warp controls and modes.
- [Editing MIDI](https://www.ableton.com/en/live-manual/12/editing-midi/), [MIDI Tools](https://www.ableton.com/en/live-manual/12/midi-tools/) and [Using Grooves](https://www.ableton.com/en/live-manual/12/using-grooves/) — note editing, generation/transformation and feel.
- [Routing and I/O](https://www.ableton.com/en/live-manual/12/routing-and-i-o/) and [Automation](https://www.ableton.com/en/live-manual/12/automation/) — signal paths and movement.
- [Managing Files and Sets](https://www.ableton.com/en/live-manual/12/managing-files-and-sets/) and [Collect All and Save](https://help.ableton.com/hc/en-us/articles/209775645-Collect-All-and-Save) — project portability and rendering.
- [Audio Fact Sheet](https://www.ableton.com/en/live-manual/12/audio-fact-sheet/) — neutral rendering and dither principles.
- [Committing Audio in Live](https://help.ableton.com/hc/en-us/articles/22998838817820-Committing-Audio-in-Live) — Freeze, Bounce in Place and Bounce to New Track, including Live 12.2 naming.

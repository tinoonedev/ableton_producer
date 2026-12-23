# Maschine MK3 at the studio desk

[NI MK3 manual, software 2.8](../reference/MASCHINE_2.0_MK3_Manual_English_2_8.pdf) · February 2019. Printed pages match the PDF viewer. Start with the [controller diagram](../reference/MASCHINE_2.0_MK3_Manual_English_2_8.pdf#page=49). Page links require the local PDF and a viewer supporting page fragments.

Use the [online software manual](https://docs.native-instruments.com/online-guides/maschine-software-manual/en/index-en) for signal flow and the [online MK3 manual](https://docs.native-instruments.com/online-guides/maschine-mk3-manual/en/welcome-to-maschine-mk3) for button sequences. Numbered pages refer to 2.8 unless labeled otherwise. These are documented procedures and proposed listening tests. For Maschine 3.7.3 use the [local kit measurements](native-instruments.md) and [tested AU and VST3 routes](ni-routing.md#separate-maschine-outputs). Verify controls against the running version. The Remote Script installation on pp. 115–116 describes an older Live setup.

[Live controls](#live-controls) · [Practice](#practice) · [Control](#control) · [Play](#play) · [Edit](#edit) · [Arrange](#arrange) · [Sample](#sample) · [Mix](#mix) · [Live](#live) · [Recall](#recall)

## Live controls

**Check the target before REC.** The [2016 template manual](../reference/MASCHINE_Ableton_Live_Template_Manual_English_2016_12_09.pdf#page=6) covers Live 9.1 and earlier controller models. Its Clip, Pad and Control layouts do not establish MK3 mappings.

For **Live 12.1+ on Mac**, follow the MK3-specific section of [NI’s installation guide](https://support.native-instruments.com/support/solutions/articles/69000879783-native-instruments-how-to-install-maschine-templates-for-ableton-live). The MK3 script uses both `_NativeInstruments` and `Maschine_Mk3`. Select the MK3 control surface with its Input and Output set to None. These are control surface settings. Keep musical MIDI routing separate. With other instances open, SHIFT + PLUG-IN → select Ableton Live → press encoder. SHIFT + CHANNEL instead uses a Controller Editor MIDI template.

| In Live control surface mode | MK3 gesture |
| --- | --- |
| Session Record / Arrangement Record | REC / SHIFT + REC |
| Automation arm / loop / click | AUTO / SHIFT + RESTART / SHIFT + TAP |
| Select track / clip slot | Tilt encoder left or right / up or down |
| Select track in bank / change bank | B1–8 / page arrows |
| Pan / volume across bank | SHIFT + tilt up / down, then K1–8. Hold SHIFT while turning for fine moves. |
| Mute / solo track | MUTE or SOLO + corresponding screen button |
| Undo / redo / quantize | SHIFT + pad 1 / 2 / 5 |

**Clip launch needs a local check.** The [MK3 cheat sheet, Live side](https://docs.native-instruments.com/pdf-guides/maschine_278/MASCHINE_MK3_Cheat_Sheet_English_091018.pdf#page=1) shows plain push for start/stop. The [online host table](https://docs.native-instruments.com/online-guides/maschine-mk3-manual/en/basic-concepts#integration-with-ableton-live) gives SHIFT + push for start/stop in one row and plain push to launch, SHIFT + push to stop in another. In a scratch Set with all tracks unarmed and one disposable Session clip selected, try plain push from stopped. Check the slot indicator after the launch boundary. Try SHIFT + push while running and note the result. Use Live’s on-screen launch and stop controls until confirmed.

## Practice

A short adaptation of [Getting Started 2.8](https://docs.native-instruments.com/pdf-guides/maschine_2_8/MASCHINE_MK3_Getting_Started_English_2_8.pdf), chapters 4–11. Use an empty practice Project.

1. Load a kit. Leave both +Patterns and +Routing off to keep the destination sequence and wiring ([Group loading](https://docs.native-instruments.com/online-guides/maschine-mk3-manual/en/browser#loading-groups-with-routing)). Record one bar, keeping the last beat sparse.
2. Copy to a free Pattern slot. On the copy, **Double** repeats the content inside the same slot. The tutorial uses SHIFT + DUPLICATE (p. 69). The [online Pattern guide](https://docs.native-instruments.com/online-guides/maschine-mk3-manual/en/working-with-patterns-and-clips) uses PATTERN → select pad → B3 Double. Check for two populated bars, then change only the second ending.
3. Add bass in another Group (pp. 80–99). Try a held note across the first kick and a short answer after the second. On the drums, hold one step and change its decay (pp. 118–119). Listen for a clearer bass entrance. [Arp and Note Repeat](https://docs.native-instruments.com/online-guides/maschine-mk3-manual/en/playing-on-the-controller#creating-arpeggios-and-repeated-notes) act on incoming pad gestures. Record the result to keep the notes.
4. Build two Scenes, append both, and change only the second ending (pp. 124–148). Reopen and check that the first ending survived, the second differs, and the bass returns in time.

### Online features beyond the 2.8 exercises

- [Auto-Growing Pattern](https://docs.native-instruments.com/online-guides/maschine-mk3-manual/en/working-with-patterns-and-clips#using-auto-growing-pattern) captures a phrase of uncertain length. Check for Auto in Record Prepare. Choosing a fixed length disables growth for that Pattern.
- [Song Clips](https://docs.native-instruments.com/online-guides/maschine-mk3-manual/en/working-with-patterns-and-clips#working-with-clips) can cover a Pattern in the same Group. Only the Clip sounds during overlap. For a one-time fill, keep any continuing hits in the Clip. PATTERN → B1 edits Patterns, B2 edits Clips. Check the target before clearing notes.
- [Convert to Clips](https://docs.native-instruments.com/online-guides/maschine-mk3-manual/en/working-with-patterns-and-clips#converting-patterns-into-clips) on a copy when a passage needs independent edits. For a Scene, SHIFT + SCENE → K2 choose Scene → B3 Convert. For everything under the loop brace, hold SHIFT + RESTART → B3 Convert. Verify the range first.
- [Auto Sampler](https://docs.native-instruments.com/online-guides/maschine-mk3-manual/en/sampling-and-sample-mapping#auto-sampler) captures a playable instrument. Test a small key range, set Sample longer than Note On to retain release, then choose note and velocity strides separately. Compare adjacent notes and soft/loud transitions before expanding. A larger stride reduces captures and increases the range each sample covers.

## Control

**First identify what the controller owns.** A pad may represent a Sound, pitch, step, Pattern, Scene, Section, slice or snapshot. Read the mode and both screens before pressing it. B1–8 below are the buttons above the displays, K1–8 the knobs below.

| Context | What to check |
| --- | --- |
| Standalone | Maschine owns tempo, meter, transport and interface ports. SHIFT + TAP toggles click. RESTART returns to loop start. SHIFT + RESTART toggles looping. Hold that combination and turn the encoder to move the loop, push-turn to change its end. pp. 57, 112, 120–161 |
| Maschine plug-in | Live owns time and interface I/O. Start Live to run Patterns. SHIFT + PLUG-IN, turn the 4-D encoder and press to choose the instance. Alternatively click Connect in that instance. pp. 111–114 |
| Live control surface, if configured | Select Live via the instance picker. Left/right selects tracks, up/down navigates slots. SHIFT + REC starts Arrangement recording here. In standalone it starts a count-in. pp. 117–118 |
| MIDI controller | SHIFT + CHANNEL enters MIDI mode. Check the active template and receiving port before expecting notes or CCs. Return to native control for Maschine editing. pp. 51, 106–108 |

**Find the destination** ([pp. 38–64](../reference/MASCHINE_2.0_MK3_Manual_English_2_8.pdf#page=38), 91–108, 225–259). Choose Group A–H, then SELECT + pad to focus a Sound silently. Focus determines what is displayed. Check for additional selected channels before editing. CHANNEL exposes routing, groove and macros. PLUG-IN exposes the device chain. Check Sound, Group or Master level. Hold a temporary mode such as PATTERN and tap B1 to pin it. Tap B1 again to unpin. AUTO uses SHIFT + AUTO and loses its pin on exit.

**Load without losing the performance** ([pp. 163–224](../reference/MASCHINE_2.0_MK3_Manual_English_2_8.pdf#page=163), 330–351). BROWSER → B1/B2 file type → B4 User or factory → K1–4 product/bank → K5–7 tags → K8 results → B8 Load. Check Autoload before scrolling. SHIFT + B8 toggles Prehear. In 2.8 preview a Loop with transport running to hear it in time (pp. 30, 195–196). For a kit swap, disable +PATTERNS with SHIFT + B4 while browsing Groups. Enabled, it replaces the focused Group’s Patterns. Disabled, existing notes survive but may play different instruments. Also switch off +ROUTING with SHIFT + B3 to retain the existing audio and MIDI paths (p. 198). Check every used slot. SHIFT + BROWSE opens the plug-in chooser. Instruments occupy Sound slot one in the **device chain**. Select an empty downstream slot to add an effect.

## Play

[Pads and performance, pp. 275–329](../reference/MASCHINE_2.0_MK3_Manual_English_2_8.pdf#page=275)

- **Kit.** PAD MODE spreads 16 Sounds across the pads. FIXED VEL removes strike variation. SHIFT + FIXED VEL spreads one Sound across 16 velocities. Use that to find the transition from ghost hit to accent, then restore touch sensitivity.
- **Hats.** Hold PAD MODE, first page. K1 selects Choke group and K2 sets direction. Make closed hat Master and open hat Slave for a one-way cut. Both Masters cut each other. K3/K4 set Link group and direction for layers. A Master can fire a room layer while the receiver remains independently playable. Choke and Link also act on playback. The resulting cuts and extra hits do not become separate recorded events.
- **Pitched parts.** KEYBOARD plays one Sound across pitches. Use B5–8 for root and the scale controls in KEYBOARD. In CHORDS use K3/K4 for Harmonizer for scale degrees or Chord Set for 12 prepared chords. Settings belong to the Group within the Project. The engine writes the resulting notes from the pads. Changing the scale later leaves existing notes intact. Check keyswitches separately. For a vocal arrangement, release inner notes early and listen for the word they were masking.
- **Rolls.** Hold NOTE REPEAT in Pad Mode, choose a rate with B5–8 and vary pressure. In Keyboard this becomes Arp. Gate at 50% leaves half a division silent, 100% reaches the next attack. Record a short pass and inspect the generated notes. Check Sound, Group and Master swing together before nudging anything.
- **Smart Strip.** PITCH and MOD control expression. NOTES sweeps held pads in order, or the entire pad layout when none are held. For an echo on just the last syllable’s answering drum hit, PLUG-IN → Group → SHIFT + PERFORM → K1 Burst Echo → PERFORM. Touch briefly, then check the tail across the next downbeat. [Perform FX, pp. 779–800](../reference/MASCHINE_2.0_MK3_Manual_English_2_8.pdf#page=779).

**Sound design starting points** ([pp. 352–478](../reference/MASCHINE_2.0_MK3_Manual_English_2_8.pdf#page=352)). For a disappearing double hit, check Sampler polyphony before raising velocity. One-shot runs to the end, AHD shapes a fixed hit, ADSR follows the held note and release. For synthesized drums start at kick 395, snare 414, hats 435, toms 445, percussion 456 or cymbals 467. Shorten a kick until the bass pitch reads clearly. Compare separated and overlapping notes on mono Bass Synth (474–478).

## Edit

[Patterns and recording, pp. 479–545](../reference/MASCHINE_2.0_MK3_Manual_English_2_8.pdf#page=479)

1. **Keep a fallback.** Hold DUPLICATE + PATTERN, tap source then an empty destination. An occupied target gets overwritten. Select the copy and confirm its name before recording (p. 574).
2. **Set time.** SHIFT + FOLLOW opens Grid. Perform schedules jumps, Arrange governs lengths, Step sets placement and quantization, Nudge sets movement. On B4 STEP use K4 for Nudge. A smaller nudge lets the snare sit late without moving it a full step.
3. **Capture.** In standalone hold REC while inactive. Set length with K4 or choose 2, 4, 8 or 16 bars with B5–8 (pp. 504–505). Releasing engages REC. For a count-in from stopped use SHIFT + REC. During playback REC overdubs, ERASE + REC replaces. Check input quantization before the take. Tap REC to leave recording while playback continues.
4. **Program.** STEP shows 16 time positions for one Sound. Encoder up/down changes Sound. Tap dark to add, lit to remove. Hold a step and adjust K1 position, K2 pitch, K3 velocity, K4 length. SHIFT with K1 or K4 gives fine adjustment. FOLLOW moves the displayed window with playback.
5. **Isolate.** EVENTS → B2 SELECT. In Pad Mode select by Sound, in Keyboard by pitch. Turn the encoder for an individual event. Check the highlighted range first. With no selection some commands affect the entire Pattern. On a copy try VARIATION → Humanize for timing/velocity spread or Random for new material. Keep the original accents as the comparison.

| SHIFT + pad in Maschine | Action and scope |
| --- | --- |
| 1 / 2 | Undo / redo take. Saving clears earlier undo history in 2.8 (pp. 87–89). |
| 3 / 4 | Undo / redo one step |
| 5 / 6 | Full / halfway toward nearest Step grid line. Repeating 6 moves closer again. |
| 7 / 8 | Nudge earlier / later, preserving offsets |
| 9 / 10 | Clear events / clear all modulation on focused Sound or Group. Check scope. |
| 11 / 12 | Copy / paste events |
| 13 / 14 and 15 / 16 | Down / up a semitone and down / up an octave |

**Erase carefully** (pp. 57, 532–540, 550). During playback hold ERASE + pad over the unwanted passage. SHIFT + ERASE + pad removes the Sound itself. For one modulation lane hold ERASE and turn its knob.

## Arrange

[Arranger, pp. 801–861](../reference/MASCHINE_2.0_MK3_Manual_English_2_8.pdf#page=801)

- SHIFT + ARRANGER then SHIFT + B1 for Ideas or SHIFT + B2 for Song (p. 81). In Ideas combine one Pattern per participating Group into a Scene. Hold SCENE, press B3 Append, tap Scene pads in order and release SCENE to build the Song. Sections can reference the same Scene.
- For a different second verse, duplicate the Scene. Hold SCENE, select the copy’s pad and use B2 Unique to give it independent Patterns. For a linked Section select its pad in Section mode and use B2 Unique (pp. 824–826, 845–846). Edit the fill there and verify the first verse stays intact.
- Perform Grid determines **when** the next Scene or Section lands. Retrigger on starts at the beginning. Off preserves position. Test a mid-bar launch both ways, especially with unequal lengths (pp. 808–811).
- For a seven-eighth-note figure set Step to 1/8, enter PATTERN, select the copy, then SHIFT + K4 LENGTH to set seven steps (p. 575). Check where the first hit returns against a longer Group. Pattern length and host meter are separate decisions.

## Sample

[Record and edit, pp. 862–889](../reference/MASCHINE_2.0_MK3_Manual_English_2_8.pdf#page=862) · [Audio plug-in, pp. 380–389](../reference/MASCHINE_2.0_MK3_Manual_English_2_8.pdf#page=380)

Focus an empty Sound, SAMPLING → B1 Record. Choose external mono for a single input, stereo for a pair, or Internal for a Group or Master. To resample one Sound in 2.8, solo it and capture its parent Group. Account for Group processing. Check the input meter and avoid a monitor return feeding the source. B5 Start arms capture.

| Intention | Recording choice | Playback check |
| --- | --- | --- |
| Catch a knock | Detect, threshold just above background, or threshold off for manual start | Trigger the Sampler with a pad or note. Inspect the first transient before trimming. |
| Print a played bar for slicing | Sync, choose length, start before the next bar | Trigger the recording. Check the downbeat and tail against the source. |
| Compare takes of one riff | Loop → Take | Audio Pool holds alternatives in one Sound. Select one at a time. |
| Stack successive passes | Loop → Sound | Each pass layers in an empty slot until the Group fills. |
| Switch between versions | Loop → Pattern | Each pass gets its own Pattern. Confirm the previous take drops out. |

In the Audio plug-in, **Loop** runs while the Group has an active Pattern. **Gate** reveals the running loop only under notes. A late note exposes a later portion of the recording. For a fresh attack on every press, use Sampler. In Stretch/Gate, C3 is original pitch. Check source tempo and loop length before correcting pitch.

**Turn a recording into a playable kit** ([pp. 890–911](../reference/MASCHINE_2.0_MK3_Manual_English_2_8.pdf#page=890)). Keep the original. SAMPLING → B3 Slice. Use Split for equal divisions, Grid for note lengths, Detect for attacks or K1 Manual for phrasing. Pad 1 starts the first slice, then hit successive flashing pads at the cuts. Audition quietly through Cue. On Edit page 2 select with K1 and trim starts/ends with K3/K4. Check Pattern creation before B8 Apply and confirm an empty destination.

- **One Sound** maps slices chromatically from MIDI 0. Use an otherwise empty Group so the shared root can follow the slices. If pad 1 plays the wrong cut after Apply, compare its base key with C-2 (p. 909).
- **One Group** puts the first 16 slices in separate Sounds, replacing existing contents. Choose this for independent processing or choke settings. Create Pattern reconstructs the source rhythm. Check for doubled playback against the original.
- **Pitched instrument** ([pp. 912–936](../reference/MASCHINE_2.0_MK3_Manual_English_2_8.pdf#page=912)). Set each Zone’s Root Key to the recorded pitch. Set Key Lo/Hi and Vel Lo/Hi. Play two neighboring notes inside one zone, then cross each key and velocity boundary. Listen for gaps, doubled attacks and pitch jumps. Hold a note through the loop seam, adjust loop points and crossfade, then check release.

## Mix

[Mixer and effects, pp. 646–800](../reference/MASCHINE_2.0_MK3_Manual_English_2_8.pdf#page=646)

- MIXER → page to the desired bank → B1–8 focus, K1–8 adjust the displayed parameter. MUTE or SOLO + channel button isolates a path. Sound event mute lets an existing tail ring. In MUTE mode hold B8 Audio and tap a pad to change its mute behavior. SHIFT + MUTE chokes playing notes (pp. 288–293).
- In the plug-in list, check the selected device before SHIFT + B7 bypass or SHIFT + B5/B6 reorder (pp. 342–348). Match output before judging the insert. For shared reverb use an empty Sound with the effect fully wet and send from Output → Aux. Post follows level and pan, Pre stays independent (pp. 603, 701–709).
- For bass masking a kick, try shortening the bass first. If needed add Compressor to the bass Sound, open Side-Chain Input and select Drums → Kick as source. Check whether gain reduction follows the kick and recovers before the next bass attack. Filter the detector if low sustain holds it down (pp. 692–695, 713 onward).
- **Lock** (pp. 322–327). In CHANNEL or PLUG-IN tap LOCK, change parameters or mutes, then tap LOCK to recall. SHIFT + LOCK opens 64 slots across four banks. Travel begins immediately over the chosen time. Target aims for a grid boundary. Test a dry verse against a wider refrain. Retain a saved revision for changes to notes, samples or devices.

**Choose where motion belongs** ([pp. 546–554](../reference/MASCHINE_2.0_MK3_Manual_English_2_8.pdf#page=546), 623–645).

1. For a repeating gesture, play the Pattern, hold AUTO and move a Sound or Group knob. Touch Auto-write can write simply from touching it (p. 108). Continuous modulation offsets the current value. For one accent in STEP hold its pad, display PLUG-IN or CHANNEL and move the parameter (p. 513). Try Gate off and modulate Hi-hat Decay for a gradual opening (p. 445).
2. For a song-long ride open the Assignment area → Automation → Host → Enable under the parameter. Record the assigned ID. Host automation sets an absolute base, including at Master level. If the filter still pulses, check Pattern modulation. MIDI Learn listens for external controllers on the MIDI tab.
3. A Macro has one destination in 2.8. Group macros can reach child Sounds. Master macros can reach Groups and Sounds. Label by the audible change and check both extremes before performing.

## Live

[Routing, pp. 589–635](../reference/MASCHINE_2.0_MK3_Manual_English_2_8.pdf#page=589) · [Studio procedure](../docs/production/ABLETON_PRODUCTION_PLAYBOOK.md#maschine-inside-live)

1. **Choose the sequencer.** For Live MIDI, start with an empty Maschine Scene. For Maschine Patterns silence duplicate Live clips. Test from a locator midway through the phrase. To move MIDI out, use Pattern Editor Group view for the kit or Keyboard for a single Sound. Check Output MIDI Channel and Transpose before dragging (pp. 576–580).
2. **Map deliberately.** [Group → Input → MIDI](https://docs.native-instruments.com/online-guides/maschine-software-manual/en/audio-routing,-remote-control,-and-macro-controls#triggering-sounds-via-midi-notes) → Drumkit starts at C2 (48) in 2.8. Manual maps Start Note through Start + 15 to slots 1–16. The local Dusty setup uses Manual, Host, All, C1 (36), Thru off. Probe 36 kick, 37 snare, then 51 and 52 to test the upper boundary. Check the responding Sound, since an empty slot can be silent. For melody send a dedicated channel to a single Sound and test consecutive pitches. Change focus and repeat to detect accidental focus-dependent routing (pp. 618–620).
3. **Separate control messages.** A Scene trigger can take priority over a Sound or Lock on the same channel. Give control changes their own channels. Lock slots 1–64 map to notes 0–63. Confirm whether the host displays programs from 0 or 1 (pp. 326–327, 620–623, 856–858).
4. **Trace one dry path.** Start in stereo. If a kick needs its own processing, Sound → Output → Audio → Ext. 2. In Live receive the corresponding plug-in pair on an audio track, Monitor In. Mute the receiver and listen for a second dry kick. Check Aux returns separately. Direct output bypasses Group processing. Compare at matched level using the [format-specific output names](ni-routing.md#separate-maschine-outputs).
5. **Separate apps.** Link shares phase and tempo across applications. Start playback independently. In 2.8 Link takes precedence over incoming MIDI Clock. A hosted instance already follows Live (pp. 112, 156–160).

## Recall

- **No line input on the MK3** — a plug in MIC IN disables both Line Ins. Main is 1/2 and phones 3/4 on the MK3 interface. Check Cue destination for missing previews and click before changing hardware settings (pp. 63–64, 197, 505).
- **Missing takes** — check the user Recordings folder or the saved Project’s Recordings folder with Prefer Project Folder enabled (p. 876). Relocate samples using pp. 219–221. Save Group with Samples or Save Project with Samples for portability (pp. 260–264). Keep external plug-ins available.
- **Rehearsal check** — save a working revision, reopen, switch focus, test soft/loud notes and short/held notes, launch a transition, start mid-song, check the busiest section for CPU overload and listen through the final tail. Record the instance, preset, pad map, output pairs and any missing dependencies. See pp. 937–942 for performance and support, then p. 943 onward for glossary and index.

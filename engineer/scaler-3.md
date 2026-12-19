# Scaler 3 in a writing session

Use **Detect** to identify incoming harmony, **Sketch** to compare ideas, **Capture MIDI** to keep the timing of a performance and **Export** to transfer a sequenced arrangement.

Based on the Desktop Scaler 3 User Guide (page references below) and Scaler Detector User Guide. Installed standalone versions checked on this Mac are 3.4.0 and 1.2.0 respectively. These are manual-based workflows. [Lab 07](lab.md#engineer-lab-07) documents earlier playback checks. The successful four-chord detection test there used ScalerAudio 2. [Lab 08](lab08.md) checks both audio detectors against an inversion, a seventh and two recorded passages. Live MIDI routing and recall of the steps below remain open.

## Find the harmony under a phrase · pp. 16, 28–31, 49

1. For MIDI, put **Scaler 3** on a separate MIDI track with a copy of the clip. For recorded guitar or keys, use **Scaler 3 Audio** on a duplicate audio track. Avoid monitoring both copies. For a file, use the folder button in Detect. Save the current idea before dropping files onto the interface because import can replace the progression.
2. In **Browse → Section A → Detect**, choose **Detect MIDI** or **Detect Audio**. For real-time input click Scaler’s Record, play from before the pickup through the release, then click Record again. Rename the timestamped result in Detection History. Another live pass appends chords unless you clear Section A first.
3. Check Section A against the actual bass and sustained notes. Compare Note Match and Chord Match in Section B. A sung line alone can fit many harmonies. Sing across the ending to hear where it settles. Use the menu beside Record → **Add to Main Track** for the working progression.
4. For a quick independent check, **Scaler Detector Audio** has a sensitivity dial in Detect Audio. Lower the threshold for missed changes, raise it for spurious changes (Detector pp. 14–16). Preserve the first pass before dropping another file into Detector.

## Compare one change under the same vocal · pp. 12, 53–56, 60–71, 102

- In **Create → Sketch**, keep the original in one lane and copy it to another. Each of seven lanes holds up to eight chords. Check which lane Section C shows before editing. Select a chord and open the lightbulb. **Discover** proposes what follows. **Variations** revises the selected chord. Listen first, then drop directly on the chord to replace it.
- Try a held E over **C → F → G** and **C → Fmaj7 → G**. Let the singer carry the E over F first, then try sustaining E in the accompaniment too. Listen for whether doubling that tension makes the word more vulnerable or masks its release. Keep the same bass, timing and playback level. This is a practice example.
- For a change of register, right-click → **Edit Chord**. Compare **Voice Grouping → Dynamic** with a hand-voiced version. Check the low note because Dynamic adds bass. Extract a useful voicing and try **Voicing Lock** across the next change. Check guitar shapes against playable strings.
- Use **Colors** for alternative voicings, **Explore** for more distant choices toward the outer ring, or **Modulation → Progression** on a copied lane to test a new key over just the transition.

## Play and keep a take · pp. 19–23, 32, 101, 112

Bind the intended row and check the yellow keyboard marks. The default starts on C2 using white keys. Changing the lane displayed in Section C leaves the previous binding active. Bind the new lane explicitly. For melody experiments, Keys Lock → Chord Notes follows the last chord on white keys. Turn it off to preserve intentional passing tones.

Click the five-pin **MIDI Capture** icon to begin immediately. Play the phrase, stop with the flashing icon, then use **Drag** on “MIDI captured” to place the take on a fresh Live instrument track. Silence the sketch and compare the pickup, voicing and final note-off. Disable Bind if the resulting notes pass through Scaler again. Use header **MIDI Panic** for hanging notes.

## Arrange and transfer parts · pp. 33–35, 73–85

- Right-click Play for **DAW Sync**. Check Scaler’s own loop markers. With a four-bar loop starting at bar one, Live bar six triggers loop bar two. Verify downbeats across any meter changes.
- In **Arrange**, the Main Track drives linked parts. Use **+** to try a Motion such as Bass Follow. Leave it locked while revising harmony. Split a Motion at a chord boundary to restart its pattern there. Leave it continuous for a phrase that carries through. Unlock for manual notes once the harmony holds. This disconnects chord following and Motion controls. Use **Re-Attach** to follow again.
- For an independent answer, choose **+ → Create User Track**, double-click the empty clip and draw notes. To compare section order, select clips including at least one Main Track chord and choose **Create Scene**.
- For separate editable parts choose **Export → MIDI → Loop** or **Arrangement**, then **Multi Track** for individual files. Single Track merges parts. For live routing the track header menu offers MIDI Output Channel. Check one receiver at a time before assuming Live separates the channels. Use separate files if parts merge.
- Keep a preset (.s3p) for the working setup or a Main Track chord set (.xml) for just the harmony. Reopen the working revision and check sound, bindings, loop position and the last release against the captured take.

## Standalone tutorial · 19 December 2026

Reviewed all 38 cards in the installed app. These are instructions from the walkthrough. Recording, playback, plug-in hosting and Live sync were not tested in this pass. To repeat the tour, click the Scaler logo → Help → Start Tutorial.

### Compare loops before arranging them

For three verse and chorus pairs, try Sketch lanes 1–2, 3–4 and 5–6. Reserve 7 for a different turnaround. Keep the same sound, tempo and chord duration while comparing. Sing one line across the last chord and the return to beat one. If the loop feels too final, change just the last chord or keep its top note ringing into the next pass. These are writing suggestions.

| Cards | Task | Controls and consequences |
|---|---|---|
| 1–3 | Find the next chord or change the current one | Switch between Browse, Create and Arrange in the header. The lightbulb opens Suggest. Discover offers continuations and the dice refreshes them. Variations searches or replaces a selected chord. Edit Chord toggles individual notes by keyboard or MIDI. |
| 4–7 | Compare sets in one key | Browse → All Scales or search Current Scale. Section A holds the chosen set. B ranks scale matches and shows diatonic chords. Names and colours depend on the scale. Lock A to transpose incoming sets to the current scale. Click Triads to open Colors. |
| 8–12 | Keep alternatives editable | Section C on Browse and Create can show Main Track or any of seven eight-slot Sketch lanes. Use + for a blank slot and the lane menu for Chord Duration. Create → Sketch shows all lanes. Copy a lane to Main via its three-dot menu for independently resizable chords and accompaniment in Arrange. |
| 13–15 | Play a progression by hand | In a DAW, right-click header Play for DAW Sync. Only Main follows sync. Turn sync off if playback doubles a bound performance. Bind maps chords to single keys. Binding additional Arrange tracks also triggers their Motions. |
| 16–18 | Separate sound from rhythm | Click the sound name for internal or third-party instruments and the dial for settings. The Motion switch activates the pattern and its name opens the browser. Arrange → + adds a track named for its first Motion category. Later patterns can come from other categories. |
| 19–21 | Record a rhythmic version | Choose Articulations → User, select the track header to monitor MIDI, bind it for Main chords and arm it. Start with track Play or header Play. Keys Lock and chord triggers can be recorded. Mixer handles pan, level, instruments and effects per track. |
| 22–25 | Change one ending without losing chord following | A chord clip shows underlying chord tones even with Motion enabled. A Motion clip shows the performed notes. Use sidebar timing, length, register or pattern controls to stay linked. Direct MIDI edits detach the Motion. **Re-Attach discards manual edits.** Preserve a copy first. Set Division finer than one bar and split with scissors to isolate the ending. |
| 26–28 | Rehearse one section | Drag-select Main chords and choose Create Scene above them or from the context menu. Rename, move, resize or duplicate the scene. Right-click its name → Set Loop Area. Delete Scene and Delete Scene And Content are separate actions. Browse → Main Track → scene Bind limits triggers to that section. |
| 29–31 | Preserve a bass or top note | In Circle of Fifths, select a root for variants or search above the bottom row. The top inversion, semitone and octave controls affect the selected Main chord. Check the selection first. |
| 32–34 | Change harmonic direction | Modulation → Progression or Secondary Scale for a new key. Modal Interchange for a borrowed chord. Try Mediants or Neo-Riemannian for a different harmonic relationship, then check the return to the first chord. |
| 35–38 | Compare colour | Explore filters by genre and mood. Inner choices are safer, outer ones more adventurous, left darker and right brighter. Dynamic Scale recalculates the scale and colours after a chord click. Leave it off for a fixed reference. Colors stacks five selectable rows per scale degree. Compare down a column for voicings. Help also links to the manual, videos and forum. |

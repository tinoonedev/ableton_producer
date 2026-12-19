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

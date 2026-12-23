# Bassforge

In AstroStudio on macOS, use **Bass Forge.command** in the project root for disk autosave across browser and checkout changes. See [backup and recovery](../../DEVELOPMENT.md#drum-and-bass-autosave).

For standalone use, open [index.html](index.html) in a recent desktop browser. Keep the JavaScript files and stylesheet beside it. Bassforge works offline. There is no installation, server or sign-in.

## Start with a song

1. **Press Space** to hear the selected section of Midnight Run, a 32-bar demo at 112 BPM. Switch Section to Song to hear the full form, including the 7/8 build. The mixer beside the tempo controls drums, chords, guitar, bass, expression, click and count-in.
2. **Choose Import MIDI → Drums** to load a Drumforge song or a loop. Select the track and channel. Confirm the kit's kick, snare and hat numbers. For a full Drumforge file, enable the new arrangement option to use its markers and time signatures. For a short groove, choose Repeat from start.
3. **Click Chords** above the piano roll. Enter `Am7 | Fmaj7 | C | G`. A shorter chart repeats to fill the section. Use `Am G@4` to change on beat four, `C/E` for an inversion or `-` for silence. Check the beat grouping in odd meters. You can also import a chord MIDI file and review suggested changes within each bar.
4. **Pick a player** to add an interpretation to the selected section. Style and player are independent. Set the role, drum relationship, energy and expression, then click **Generate takes**. The spark beside the arrangement generates for all sections. Older takes stay available.
5. **Compare takes** at the bottom of the editor. During loop playback your choice takes effect at the next loop. The selected take is used for song playback and export. Star favourites, or open Take options to save one to the personal library. Use Develop take to keep the notes and change the performance.
6. **Export MIDI** for the selected take, full song, sections or alternatives. **Save** downloads a portable JSON project with notes, settings, takes and imported guide data. Open a project using the folder icon beside Import MIDI. Autosave and the personal library use browser storage, which may be limited or specific to this folder. Export your library separately from the folder icon in Library.

The menu beside the song title includes New blank project and Load Midnight Run demo. Song forms starts a new arrangement. Riff Lab inserts a new section in the current song. Undo and redo are available during the session.

## Analyze imported MIDI

Open **MIDI guides → Analyze this section** to review the selected section after placing a guide. Analysis runs offline. The suggestions follow the selected track, channel, loop and offset.

- **Chords** groups nearby attacks on a sixteenth-note grid and weighs sustained notes more heavily than ornaments. An Am triad followed by G halfway through a 4/4 bar becomes `Am G@3`. Confidence describes how well the pitches match a chord and how ambiguous the alternatives are. Check inversions, broken chords and single notes by ear. Edit the chart, then apply it to this section with the current notes or generate a new take.
- **Key** lists a likely major or natural minor scale and a second possibility. It uses the first available pitched source in this order — chords, guitar, then vocals. These suggestions leave the song settings unchanged.
- **Guitar** finds repeated one- and two-bar figures using the low note of each attack and relative pitch changes. **Make bass take** repeats the figure over the current chart, respecting locks. Guide looping can itself create repeats.
- **Drums** shows the most frequent kick pattern, median timing offset and measured hi-hat swing. Select a possible fill to jump to its bar. Fill detection looks for busy snare or kit activity in the last quarter note.
- **Arrangement** is optional during import. Enable replacement to preview the new sections before loading. Files with markers use the marked structure. For unmarked files, pattern changes and fills can suggest breaks and recurring parts. Turn off suggestions to use meter changes and the 64-bar section limit alone. The new arrangement starts with the current chart. Review chord suggestions for each section separately.

## Direct a take

Click a bar number in the piano roll and Shift-click another to extend the selection. Choose **Direct take** in Performance. The menu defaults to those bars. Choose **Whole section** to work across the entire take. Each edit creates a new take, preserving the original, locked bars, locked notes and expression locks. Select the original to try another direction from the same starting point, or keep working on the new take to combine directions.

- **Shape the groove** accents shared hits and shortens weak notes. **Stay close to the kick** catches missing strong hits and follows their timing. **Play behind the beat** delays the other attacks by up to 32 ticks.
- **Leave more space** thins repeated attacks and extends open notes. **Give vocals room** removes weaker attacks during sung phrases when a vocal guide is enabled.
- **Connect the chords** keeps the rhythm and chooses chord tones that lead toward the next bass note. **Break the pattern** moves a weak attack by a sixteenth where there is room. **Vary the second half** changes the answering pitches. **Build tension** increases velocity and shortens notes across the range.
- **Add a turnaround** walks toward the next sounding downbeat. **Try three endings** offers a short stop, a sustained note and a pickup or space. Very late chord changes can leave fewer distinct endings. Locked tails and rests are protected.

Try bars 1–2 of the Midnight Run verse. Loop Selection, compare **Connect the chords** to the original and then try **Play behind the beat** on the version you prefer.

## Shape the groove

When generating the full arrangement, Adaptive sections named Verse, Chorus or Refrain (including numbered repeats and Final Chorus) can recall the first one or two bars of an earlier section with the same role and meter. The opening follows the new chords, then the player writes a fresh continuation. Hover over a take to see the source. Explicit motif links, saved hooks, guitar roles and selected phrase patterns take priority.

Automatic fills respond to late drum hits and leave room for vocal tails. Sparse Adaptive parts can sustain through a busy bar. Humanise adds a small four-bar rise and fall in accents and lengths. The performer estimates a string path across the phrase when choosing legato and slide-in gestures. This does not send string assignments to the instrument.

**Generate takes** explores four directions. Pocket catches the kick, Hook repeats a short figure, Melodic connects chord tones and Adventurous tries displaced accents and register changes. The composer varies the answers over four and eight bars. It considers travel between strings and frets when picking octaves. This is a playing heuristic, with no string assignment sent to the instrument. A strict role, hook or set of locks may yield fewer distinct ideas.

- **Keep hook** uses the highlighted bars as a snapshot. Pick the destination section and choose Repeat, Answer or Lift an octave. The figure follows the chord chart and the destination range. A meter change scales the positions to fit the bar. The hook keeps its rests even when density increases. While the hook is active, it takes priority over new rhythm, guide and ending choices. Release it with × in Performance. To follow the current take in another section instead, use Develop a motif from in the section editor.
- **Develop take → Follow drummer** keeps the written pitches and attacks. Tight cuts selected notes before the snare. Behind delays the replies. Let ring sustains through the backbeat. Auto chooses by section and role. Imported kick and hi-hat offsets are applied during performance. Pocket shifts the entire performance. Use Independent for a separate pulse.
- **Develop take → Learn feel** samples the selected bars. You can also open a take in Saved and learn from its full length. Choose timing, accents or lengths independently. The averages by subdivision travel with the section in the project JSON. Shared kicks still take timing priority. Release the learned feel with × or use Follow drummer.
- **Import MIDI → Vocal melody** accepts a guide track of pitched MIDI notes. Pink marks under the chords show vocal phrases. Choose Answer gaps, Leave room or Ignore in Feel & phrasing. Generate a take or use Develop take → Simplify under vocals. Enable the guide in the mixer to hear it. The guide stays out of bass exports.
- **Ending** changes the tail of a take. Try Lead in or Walk up into a sounding downbeat, Leave space for a fill, Stop together for a short hit or Ring out to sustain. Choose Transition in the transport to loop the last two bars into the next section's first bar. At the end of the song it plays the last two bars.
- **Feel & phrasing** sets the energy curve and ending for future takes. Develop take also offers Leave more space, Make it heavier and Build into chorus as one-off variations. Full arrangement generation resolves linked sections before writing their transitions. Existing takes remain available.

Try the updated Midnight Run demo from the song title menu. Compare the verse takes, then select Build and play Transition to hear G♯ resolve into the lifted chorus hook. Save your current work before loading the demo because changing projects replaces the autosave.

## Studio editing

- Drag a timeline clip onto another slot to reorder it. Shift-click inside a clip to select the corresponding bar. The timeline follows song playback. Full-song MIDI guides remain at their original times.
- Choose **Comp** above the takes. Click the small note plots to pick a source for each bar. Preview the assembled section, then save it as a separate take or close to discard. The active take supplies locked notes and bars.
- Choose an overlay above the piano roll to compare a take, see kicks and snares or view the imported guitar folded into the bass register. Overlays are visual only.
- Shift-click notes to select a group. Use the note toolbar for velocity, semitone changes and deletion. Locked groups and out-of-range transpositions are rejected as a unit.

## Editing

- Click a section to select it. Click it again or use the pencil to rename, move, duplicate, link, split, resize or delete it.
- Select a bar in the numbered ruler and Shift-click to extend. Lock the range, loop Selection, borrow the same bars from another take in Take options, or regenerate only the selected bars.
- Click an empty pitch cell to add a note. Drag a note to move it or drag its right edge to resize it. Right-click or press Delete to remove it. Select a note to edit its duration in ticks, velocity, articulation and locks. Use the up and down arrows for semitones.
- Switch the lower lane between velocity and expression with no note selected. Drag a velocity stem vertically. The orange marks on the notes indicate articulations.
- The Phrases tab contains 49 rhythm patterns across seven rock families. Selecting one creates a take. The Saved tab can insert an original saved section or apply its rhythm over a new chart.
- Use Cmd/Ctrl+S to save a JSON copy, Cmd/Ctrl+Z to undo and Shift+Cmd/Ctrl+Z to redo.

## Prime Bass in Maschine

Load **Prime Bass Melody** on one Sound, select Melody mode, start in Mono with Octave Down off, and choose fingers or pick in the instrument. Import the .mid onto the Sound in Maschine software. A single import replaces the selected Sound's data in that Pattern. Dropping several files onto the Sound creates separate Patterns. Check the project tempo, meter and Pattern lengths in Maschine.

Open **Prime Bass** in the library for the 11 calibration examples and event inspector. Start with Range and Open and mute. New songs use the measured +24 input offset and Basic export. To update a saved project, choose Load measured setup and Apply to project. Check the range again if you change the instrument or octave setting. See the [mapping and calibration guide](PRIME_BASS.md).

- **Prime Bass Expressive** includes keyswitches, note lengths, velocities, legato and applicable controllers and bends.
- **Prime Bass Basic** omits controller and bend automation.
- **Universal MIDI** uses sounding pitches without instrument keyswitches. Purely percussive dead notes are omitted.

**Edit an articulation** by selecting a note and clicking the mixer icon beside its technique. Adjust the attack offset, or set the start percentage and switch velocity for an outgoing slide. Applying the edit locks the expression. The browser approximates the sound of a plucked string and the slide onset. Switch velocity, finger or pick selection and Kontakt sample behaviour need checking on your instrument.

**Store a setup** in Prime Bass with a unique name to recall it locally across projects. Load setup fills the form. Apply to project commits the values and includes them in saved project JSON. Changing the offset keeps existing Maschine input keys and shifts sounding pitches, including Universal exports. The default input ceiling is 71. Raise it only for keys you have tested. Existing projects without these fields use the original automation amounts.

**Check MIDI before export** in Export MIDI. Choose a profile, then check the full song, active take or all takes. Review any silent bars, unsupported gestures or simplified attacks. The check scope controls the report only. Each download button validates its own files and stops on errors. Ticks in the report are relative to the named section. A successful readback verifies the MIDI data, not Kontakt playback.

The browser synthesises a guide sound. It does not host Kontakt. The included 68-second mono WAV was rendered separately through Kontakt 8. Guide imports accept format 0 and 1 files with musical PPQ timing.

## Project files

[Build plan](BUILD_PLAN.md) documents the design and planned release checks. The browser loads the MIDI, composition, audio and interface scripts directly. Guide analysis lives in `intelligence.js`. The composition code lives in `music.js`, `performance.js` and `composer.js`. In the source checkout, run `node --test tests/*.test.mjs` for the musical and MIDI checks. To rebuild the optional distribution ZIP, example song and calibration downloads in `release/`, run `node package.mjs` with Node 20 or newer.

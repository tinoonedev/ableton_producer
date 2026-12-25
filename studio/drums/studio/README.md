# Drumforge 2.0.0 development build

Open Drumforge-2.0.0.html locally in a modern desktop browser. Keep the original file and export your old library ZIP first. Browser storage may differ by file or location. To bring in an older song, extract its Project.json, open it using Open project JSON, and save a new version. Old and borrowed sections start locked to preserve their events. Bulk ZIP import is pending.

## Studio 2.0 workflow

1. Drag a timeline block to reorder it or select **Duplicate** to copy the selected section with its edits. **Section settings** exposes the length, energy, fill and ordering controls on desktop. On phones these controls remain in Arrange.
2. Select a bar. Preview one of eight grooves or eight fills. **Apply to bar** replaces the groove or just the hand strokes on beats three and four for a fill. Manual edits, rests and locked parts survive. Regenerating an unlocked bar can replace a pattern. Lock the section to keep it.
3. Choose **Piano roll**. Click a lane to draw at the nearest subdivision. Select a note to edit it with the sliders, drag vertically for velocity or horizontally for timing, or delete it. Positive timing plays later. The guide stays on the original tick. Manual edits use the same undo history as the step grid.
4. For Abbey Road, choose Open Kit or Tight Kit in Setup, then **Kit map → Use NI factory assignments**. On phones use Library → Abbey Road. This opt-in step preserves older routing. Each preset maps 27 voices and articulations from the Native Instruments *Abbey Road 70s Drummer* manual, §§6.1–6.2, pp. 43–49. Both use low tom 41 and full-open hat 80. Note 46 follows the controller. Open adds half-open kick 82 and Tight adds towel snare 101. Blank optional assignments fall back to the base voice. The presets cover Studio voices only. Audition the [Open](probes/Abbey-70s-open-check.mid) or [Tight](probes/Abbey-70s-tight-check.mid) test at 90 BPM on channel 1 before tracking. Each bar plays one assignment at velocities 35, 65, 95 and 120. Custom Kontakt presets may differ.
5. Save versions of your songs in **Song & groove library**. Under **Song & album drummer**, set the player, expand **Album drummer**, select songs and save a named album. Recall restores the selected song IDs and player settings from local browser storage. **Review album** renders copies of the latest saved versions, preserving protected parts. Check the warnings, then export a ZIP containing the player and a production folder per song. Unsaved edits are excluded. Repeated processing of an already shaped song may change it again.
6. **Ableton ZIP** exports the current working song. Set Live to the project tempo in 4/4. Put Full Song.mid at 1.1.1 or align the nonempty Parts files on separate MIDI tracks at 1.1.1. Route them to your drum instrument. Clips are independent section files and may clamp early strokes at the start. Arrangement.csv lists section starts. Room.csv is a manual mixing guide. Quality.json reports merged notes, articulation fallbacks, playability and workload. Each Open or Tight package includes the actual project map as a calibration probe and checklist. The ZIP contains MIDI and project data only.

### Reference performance

The [Open](examples/Las-Mareas-open-Ableton.zip) and [Tight](examples/Las-Mareas-tight-Ableton.zip) packages use Piedra’s B take at 110 BPM. Run `node examples/production.cjs` from this directory after building to regenerate both with Node and unzip. It verifies 64 bars, 10 markers, aligned parts, no merged notes, no unmapped articulations and no playability warnings. These checks cannot evaluate the sound of your Kontakt instrument.

## 1.9.1 · Mobile and Live Room

Download the HTML and open it in a full browser with JavaScript enabled. A file preview may show the page without running its controls. This build remains a self-contained HTML file. There is no account or automatic sync across devices. Keep a project JSON or library backup before switching browsers or moving files.

At widths up to 950 CSS pixels, use the bottom navigation. The transport moves to the top in short landscape layouts.

- **Grid** opens first. Select a section and tempo above the grid. Swipe horizontally, jump to beats 1–4, tap pads to toggle hits or tap drum names to protect their family. Turn on Edit hits, tap a lit pad, adjust velocity and timing, then Save hit. Tap Edit hits again to resume drawing. The timing slider edits the event offset in milliseconds. Use Grid, strokes & section tools to change subdivisions, lock the section, edit articulations or export section MIDI.
- **Arrange** edits section length, energy, end fill and order. The number button selects a section. A coloured timeline block opens it in Grid.
- **Drummer** opens Live Room above the existing identity, expression, playability and performance panels. Review section, audition A and B and export an A/B ZIP before applying. Play uses synthetic preview sounds. Stop before judging a new take.
- **Library** stores songs and patterns, imports MIDI into the analyser and holds kit calibration. Choose the active kit map in Setup.
- **Setup** controls genre, human feel and routing. Save project JSON here to move an arrangement to your Mac. Open that file with the same build and check your Kontakt assignments before exporting MIDI. The dock MIDI button exports the full song.

### Live Room

For straight rock near 100–115 BPM, the take uses a steady main kick, backbeats 6–13 ms late, correlated bar motion, stronger hat downbeats, softer upbeats and coordinated kick/crash offsets. Eligible phrases soften the second bar, add a ghost before beat four in bar 3, open the last hat in bars 4 and 7, lift bar 6 backbeats and add a pickup at the end of bar 8. The engine skips additions where space or protections prevent them. Review timings by ear, especially when using imported or swung parts. Optional articulations use the base pitch until assigned. Repeated application reshapes existing events. Undo to return to A.

The supplied Live-Room-AB.zip contains the eight-bar Contratiempo example. Open B-project.json for the edited take. Song-room.csv gives suggested room level changes relative to the starting fader position. To generate cues for a full arrangement open that song and select Room guide CSV. Enter these moves by hand in Ableton. No Kontakt instruments, samples, mixer presets or automation envelopes are included.

Run sh verify.sh for Node regressions. Run node tests/phone-browser.cjs separately with installed Playwright Chromium and WebKit browsers for viewport and touch checks. Browser runners require additional binaries and are outside the simulated-control suite.

## 1.9 · Song drummer

Start with the included Las-Mareas-AB.zip. Open A/Project.json, choose Piedra and press Review song. Play Original and Drummer. Save song A/B ZIP before applying to capture both versions. Applying stores the chosen player and the rendered hits in the song. Undo restores the previous take. Save drummer JSON transfers the settings to another arrangement. For an alternate take, return to A before applying again. Applying twice processes the already changed hits. Regenerating a section can replace its performance, so review again afterwards.

| Starting point | Feel | Kick recall | Ending into a lift |
| --- | --- | --- | --- |
| Piedra | Laid-back grunge | Every two bars | Snare to floor tom |
| Marea | Psychedelic drift | Every four bars | Snare and two toms |
| Cable | Tight alternative | Every bar | Two snare notes |

Use Learn from approved results after filtering the pattern library, or Use analyser clip after mapping a drum MIDI file. Each copies timing and velocity statistics for roles with at least four eligible strokes. Only the current approved matches contribute to collection learning. Fill, motif and accent settings stay under your control. Take changes the deterministic accent variations. Offbeat accents are favoured for funk, reggae and post-punk. Other genres emphasise quarter notes.

Verse and chorus each remember their first qualifying opening kick bar. Final chorus shares the chorus motif. Recall replaces eligible kick bars including the first bar on returns. Empty kick bars, manual kick edits, locked lanes and frozen sections are protected. Choose Keep existing to avoid kick replacement. A rise of 16 energy points or entry into a different chorus or solo can trigger a fill. A drop of at least 16 points takes precedence and removes hand hits after beat four. Empty tails stay empty. Choose Keep endings to bypass both gestures. For timing and dynamics alone, also set accent variation to zero. The strength control blends feel and phrase accents.

The demo is a 64-bar grunge arrangement at 110 BPM. Compare the returning verse at bar 25 with bar 5 and the space at bar 24. For full performance timing use Song.mid. Individual clips clamp early hits to their own start. Both takes use the provisional Abbey Road Open mapping on channel 1. Verify the map in Kontakt before judging articulations. No samples are bundled.


## 1.8 · Expression

1. Open examples/Contratiempo/A-Project.json. Select the verse and choose Bark every 2 bars, Single ghosts, Five-stroke roll, Last bar and Right lead. Review take. Compare A and B before applying. Save A/B ZIP renders the selected section as two clips and includes the proposed events and review data. Apply B updates the current section. Undo restores A. Save a song version or capture a library pattern to keep the result before regenerating.
2. In Ableton, put A.mid and B.mid on the same drum track at the same bar position and audition one at a time at 100 BPM. Listen for pedal closes in bars 2, 4 and 6, quiet notes around the backbeat and RRLLR in bar 8. The 32 kicks stay in place. The browser preview uses simple synthesis and does not host Kontakt.
3. For an external reference, load a drum clip in Groove analyser. Resolve its note assignments and choose the analysis grid. Review again. Timing is the median offset of near-grid strokes in B minus the reference median for each role. Positive means later. Velocity compares all hits for each role. Each statistic needs four qualifying hits per side. Different tempos, swing and grids affect the comparison.
4. Choose Open or Tight in Drum mapping. Use Abbey Road test MIDI to check the candidate notes against the loaded Kontakt preset. In MIDI assignments, enter distinct optional numbers only for sounds you have identified. Apply, export the test again and audition the additional bars. Open and Tight use independent settings in each project. GM ignores optional notes. The grid Stroke selector adds or changes an articulation on its matching row. Project JSON keeps tags even where MIDI falls back to a base note. Grace hits use the base note. The generator does not send continuous pedal CCs.
5. The ending replaces hand hits from its first stroke through the selected bar end. At tempos over 125 BPM, roll spacing widens from 32nds to 16ths. Ghost pairs reduce to singles above 120 BPM. Above 180 BPM no ghosts are added. Opening gestures require an eligible closed hat on the final eighth and room to close it. Frozen sections and manual locks protect existing work.
6. Assignment percentage counts strokes the limb model could place in that section in the full arrangement. Unassigned hits still export. The workload check tracks peak hits in one second and velocity-weighted load with a 1.2 second exponential decay across the song. These heuristics help locate dense passages. They cannot establish realism or judge musical taste. Inspect the JSON for details.


## Try it

1. Set the title, drumkit name and tempo. Use the single groove template for a short idea. Performance settings take effect on regeneration. Changing tempo, MIDI channel or destination preserves existing hits.
2. Select a verse. Click a drum label to hold its part across takes. Snare strokes share a lock, as do the hats. A manual addition, removal or velocity edit holds the corresponding position through regeneration. A section lock protects generation, not deliberate grid edits. Release protections clears those holds for that section.
3. Try a new take. Undo or redo recent changes within the session. Save a version for longer-term recall. Start a new arrangement for a separate song identity. Renaming a song retains its identity.
4. Save the song ZIP before moving browser or computer. Draft autosave and the version library are separate. A failed storage write shows a warning. A corrupt draft is left untouched and new edits must be downloaded.
5. The built-in audition is synthetic. Import exported MIDI into Ableton with Kontakt for the actual sound. Match project BPM. Kit name is descriptive. Select mapping and channel independently.

## Abbey Road diagnostic

Use probes/Abbey-70s-candidate-check.mid at 90 BPM on MIDI channel 1, with no added groove. Each bar tests one candidate note at velocities 35, 65, 95 and 120. Record the observed sound in probes/Checklist.csv for the Open and Tight kits independently. Note the mapping preset and Kontakt version. These 13 notes are provisional. This is a diagnostic clip, not a musical performance. No samples are bundled.

## Engineering

From this directory use Node 22 or newer and run `node build.cjs` then `node examples/create.cjs` and `node tests/check.cjs`. No dependencies are required for these checks. The build concatenates the source files in order. The tests execute the delivered scripts with simulated DOM and storage controls and independently read the generated MIDI bytes. The two export modes under test are GM and the provisional Abbey Road map. They are not two verified Kontakt kits.

For a real browser smoke test with Playwright and its Chromium binary installed, run `node tests/browser.cjs`. This remains pending alongside Mac, Ableton and Kontakt verification.

## Next development work

- Add complete ZIP recovery, stable IDs for individual hits and explicit apply/cancel auditions.
- Calibrate each kit and build separate verified profiles. Extend beyond the initial voices.
- Extend tick-based editing to the remaining genre generators. Current full-song MIDI preserves early strokes crossing internal boundaries. Standalone clips still clamp attacks before tick zero.
- Compare the eight-bar 100 BPM grunge benchmark through identical Kontakt settings after articulation and groove work.

## 1.2 rhythm editing

Open examples/Ashfall.json via Open project JSON, or import examples/Ashfall.mid in Ableton at 100 BPM, MIDI channel 1. The reference verse is protected. The snare flam is on beat four of bar four. Listen for triplet hats on beat three of bar seven and a drag leading into the tom fill in bar eight. The MIDI uses provisional notes. There is no Kontakt audio in this package.

- Select 1/8, 1/8 triplet, 1/16, 1/16 triplet or 1/32. The grid displays existing intermediate hits alongside the selected division. Columns with dots have equal visual width to other columns, but the tick positions determine playback.
- Choose Flam or Drag and click a snare or tom cell. A letter marks the main stroke. Remove grace leaves the main note. Toggle hit removes the complete stroke. Starting an ornament at the very beginning delays its main stroke to fit the grace notes. The hit counter counts authored main hits.
- Apply grid to hats replaces existing hat passages in the selected section with closed hats on the chosen subdivision. It preserves protected positions. This is a rhythm sketch tool. It does not check limb speed. Try triplet eighths at 100 BPM first. Undo returns the original. Reset hat rule clears the subdivision choice for future generation.
- Choose Open or Tight from Drum mapping and expand MIDI assignments. Both retain the original 13-note fallback until you apply the NI factory assignments or enter custom notes. Enter any tested corrections and apply before downloading the probe. Corrections are saved separately in the project. Changing the grid does not affect mappings.
- The 1.2 project format is version 3. Use a fresh copy for editing. Projects from 1.1 can be opened as JSON. Do not rely on older builds to read new projects.

## 1.3 MIDI importer and groove analyser

1. Set the destination kit and channel in Session settings. Open examples/Ashfall.mid in the Groove analyser using the Open source map. Choose 100 BPM to hear this example at its recorded tempo.
2. Select the track and channel containing drums. The first suggestion is a convenience, not automatic drum identification. Choose the source mapping separately from the destination. Correct the assignments by ear. A mapping shared by multiple articulations defaults to the first matching voice. GM note 38 cannot tell us whether the musician intended a ghost stroke.
3. Switch between straight and triplet references. The app compares each hit to its nearest subdivision using the tempo at that hit. It excludes distant hits from the median and accent statistics. This helps avoid treating every syncopation as a timing error. Grace notes, swing and mixed rhythms can still affect the result. Negative offsets mean early. Small samples and fully quantised performances provide limited evidence for a performance profile.
4. Save Analysis JSON to keep the observations and selected raw events. Hold onto the original MIDI. The report is not a full backup. It does not contain every track or system message.
5. Assign or explicitly skip unknown pitches. Insert creates a protected section after the selected one, using the current project tempo. Undo removes the section. Save a version to reuse it from the library. Source file name, mapping, channel, track, PPQ and tempo map travel with the section.

### Supported files and limitations

Local format 0 and synchronous format 1 MIDI files with PPQ timing and 4/4 meter. Missing meter or initial tempo defaults to 4/4 or 120 BPM. One channel at a time. Use clips up to 8 MiB and 250,000 events. Insert up to 64 bars, with a maximum of 128 different note start positions per bar. The bar count includes silence through the chosen track end and partial bars round up.

Notes are rescaled to 960 PPQ and velocities are retained. The importer does not quantise onto the displayed grid. It retains positive note lengths where possible. Same-note retriggers and the clip end can shorten releases. Controller events and changes of tempo remain in the analysis only. Tempo changes are flattened to the project tempo on insertion. Avoid relying on imported controller-driven hat articulations. Source performance analysis never changes the generator automatically.

Run `node tests/import.cjs` to recreate examples/Ashfall-analysis.json and check the independent test fixtures. The 120-note Ashfall test compares all parsed note objects, including note lengths. The file-picker integration test uses simulated browser controls. Actual browser and Kontakt checks remain pending.

## 1.4 Performance A/B

Start with the included Strata folder. Its Readme describes a reproducible eight-bar comparison. This build retains the 1.3 project structure and adds an optional section feel rule. Keep a backup before using older builds. Previous versions do not interpret this rule.

1. Select an unlocked target section in the timeline. Stay on that section for the comparison. Lock any drum families that must remain identical.
2. Select a built-in drummer, or load a reference MIDI into the analyser. Choose its source kit and channel, check assignments, and select the correct straight or triplet reference. Press Use as drummer. Inserting the source clip is unnecessary.
3. Adjust Timing and Velocity independently. The defaults are 70% and 65%. The two optional checkboxes change orchestration even at zero intensity. Leave them off to retain the hit pattern.
4. Preview A and B or download both MIDI takes to compare on the same Kontakt track. The preview uses synthetic sounds. A and B always start from the current section. Only Apply B changes the project. Apply retains the rule during subsequent regeneration. Reapplying shapes the current performance again, so undo first to compare from the original baseline. Clear rule stops future regeneration from applying it and keeps the current notes.
5. Export the compact profile JSON to reuse the rule elsewhere. Load profile accepts a performance profile, not a 1.3 analysis report. Select Section profile to recall the settings from an applied section. The reference selector follows the currently loaded MIDI in the analyser.

### How it works

The analyser groups near-grid hits by playing role. Closed hats and open hats are distinct. Quiet snare and rim strokes below velocity 48 are a heuristic for ghost strokes. Four near-grid hits are required per role, and three to estimate each beat or between-beats subgroup. The profile stores the 15th, 50th and 85th percentiles. A fully grid-aligned group contributes velocity only. Unrepresented roles retain the existing performance. The source song and note sequence are not included in the exported profile.

The generator uses seeded variation shared across two-bar phrases, bars and beats with individual stroke variation. Timing and velocity move toward the profile targets. The three presets use authored values. Optional ghost pickups target the sixteenth before an existing backbeat on eligible bars through 180 BPM. Optional hat openings use an existing final eighth note on every second bar with a following closed stroke. These are conservative rules, not a complete limb simulation. Freeze and manual overrides protect existing work. For imported target MIDI, source timing already baked into ticks remains in place and the new offset is additional. Prefer freshly generated targets for the first comparisons.

### Rebuild and test

Run from the extracted drumforge directory with Node 22 or newer.

    node build.cjs
    node examples/create.cjs
    node tests/feel.cjs
    node tests/check.cjs
    node tests/import.cjs

The feel test regenerates the Strata MIDI files and profile. The UI tests use simulated controls. A separate Playwright browser test is included in tests/browser.cjs. Actual browser, Ableton and Kontakt verification remain outstanding.

## 1.5 Drummer

Select a section, then open Drummer. Check full song reads the current arrangement at its current BPM. Download the sticking report for per-stroke limb assignments. RH and LH are right and left hands. RF plays kick, LF operates the hi-hat pedal. Choosing the left lead changes hand preference only. The report uses 960 ticks per quarter note. In assigned strokes, si and ei are zero-based section and event indices. Warning messages use one-based musical locations. An asterisk marks a grace stroke.

### Try a variation

1. Keep the kick at 100%. For a full two-beat tom and snare run set snare, hats and toms/cymbals to 0%. Leave Regenerate free beats off so that the rest of the section stays intact. Choose Last two beats and Take 1. Try it before a strong chorus and again before a quiet verse. The destination threshold is energy 70.
2. Review take works on a copy. For a different fill, try takes 2 and 3. Regenerate free beats also changes the unlocked groove. Automatic rimshots depend on intensity, velocity and backbeat placement. Closing long open hats adds a pedal hit after one eighth note where there is room. Each affected group must be free. Fully locked or manually edited hits and rests always win.
3. Audition each version. The browser plays the selected section. Download both takes for A/B in Ableton. Review.json contains the proposed full-song assessment. Apply reviewed take writes the selected section only. Undo restores it. Save a version to keep the result. The controls are a one-time transformation. Normal regeneration still follows the separate genre and feel settings.
4. Intermediate percentages use a deterministic choice for each beat and group. Exact preservation of the specified fraction is not guaranteed. At 100% a group retains every original hit and rest. At 0% the chosen operation may change any unprotected beat. Explicit section and instrument locks remain independent.

### Reading warnings

The check considers onset timing after swing, grace expansion and microtiming. It uses a simplified single-pedal setup with adjustable lead hand. The initial assumed minimum gaps are 68 ms for kick, 80 ms for pedal and 52 ms plus 11 ms per modelled kit distance unit for hands. These are engineering heuristics, not universal physiological limits. The algorithm tries protected strokes first, then anchors and embellishments. It is greedy and can miss playable alternatives. A group with a failed grace or main hit is reported as one issue. Hat state is inferred from accepted open, closed and pedal notes. No continuous CC4 automation or verified left/right sample switching is generated.

The optional repair removes only eligible competing ghosts, cymbals, hats, pedal notes and toms from the proposed section. It never removes kick or main snare anchors. It may leave warnings. Read the proposed removal list before applying. A reviewed take reserves surrounding sections and preserved beats first, so an unrestricted recheck may choose different hands. A zero-warning check does not guarantee a human can play the part. The report does not replace listening in Kontakt.

### Validation

Run `sh verify.sh` from the extracted drumforge directory with Node 22 or newer and a POSIX shell. This rebuilds the app, runs the engine and simulated interface tests and recreates the Marea comparison. For a browser run use tests/browser.cjs with Playwright and its Chromium installation. Real browser and Kontakt tests remain pending.

## 1.6 Song composer

The composer writes three drum arrangements for the same timeline. Set up the timeline, tempo and mapping first. Use the Astropolaris styles button to start with a hip-hop kick, grunge snare and psychedelic rock cymbals. Each role can draw from a different one of the 16 styles. The controls affect the three-take composer only.

1. Choose Generate two bars for a new motif. Alternatively, Keep my first verse leaves that section exactly as entered and makes it the reference for later verses. A locked first verse always stays intact.
2. Choose Evolve to carry forward the first verse's kick, including velocities and offsets, under a new upper-kit performance. Repeat copies all first-verse events. New phrase generates later verses independently. A shorter source cycles to fit a longer section. A longer source is trimmed to fit. Target locks, manual positions and rests take precedence over copying.
3. Pick transitions. Follow next section chooses a breath, pickups or a tom run according to the destination energy and the take. Sparse reduces automatic fills. Explicit fill sizes take precedence over sparse. No added fills leaves standalone Fill sections in place. The normal generator and composer are separate commands.
4. Compose three takes, then switch tabs. Pulse holds back, Swell builds towards a stronger lift, and Surge moves to ride earlier. The chart shows target energy per bar. Select a row to audition one section. The preview is synthetic. Use the MIDI files for critical listening in Ableton.
5. The three-take ZIP includes original song MIDI plus a project, complete MIDI, numbered patterns and an arrangement report for each take. The report lists any playability warnings. Open Project.json to load one take. Export before applying if you want to keep all three. Apply takes effect across the timeline as a single undoable edit. Save a version after choosing the arrangement.

The composer follows 4/4 and the chosen song length. It does not change chords, reorder sections, generate audio or infer a new form from audio. The bar energy is a composition target. Local locks or imported phrases can override it. The composer stores resolved performances and section provenance. A later standard regeneration uses the ordinary section generator, so lock or save parts first. Changing the song invalidates the preview. Section-only MIDI clamps pickups before tick zero. Use full-song MIDI for seamless timing across section boundaries.

Run sh verify.sh to build and execute the automated suites. The composition suite regenerates examples/LaDeriva. Its 240 cases cover all 16 genres, five tempi and three arrangements. Live browser, Kontakt and listening checks are separate and remain pending.

## 1.7 Pattern library

Open Drumforge-1.8.html in a modern desktop browser. In Pattern library select Restore backup, choose examples/La-Deriva-Patterns.json and click Add reviewed patterns. Each of the Pulse, Swell and Surge collections contains ten full sections, three motifs, a fill and a transition. They are original programmed performances, with no imported factory material. Approval and ratings start empty.

### Capture and reuse

- Choose a section on the Timeline. Open Capture patterns or import MIDI. Give the collection a name and select Section, Kick, Snare, Hats, Fill or Transition. Save selected part stages a copy. Inspect the batch before adding it. A fill or transition captures the entire final bar. Collect current timeline and Collect saved song versions both copy whole sections.
- Search text matches song, collection, style, feel, instrument, kit, tags and origin. Narrow by tempo range, part, section, genre, energy, minimum stars, approval or favourites. The energy number is an editable estimate from average velocity and hit density. It is not a measured loudness.
- Preview plays a copy at the current song tempo through the synthetic sound engine. The miniature display rounds the first bar onto a 16-step grid. This does not quantise the original. Download MIDI uses the pattern's stored routing, map and BPM. Inserting a copy makes a separate frozen section at the destination tempo. Unlock it to regenerate.
- Replace matching part repeats or trims a kick, snare or hi-hat motif to the target length. Manual hits, intentional rests and locked lanes take priority. The borrowed family becomes locked. Replace ending places a fill or transition in the last bar and retains the original kick and protected hits. Use Check full song after combining grooves. Undo restores the previous arrangement. Save a version for permanent recall.
- Find similar compares the highlighted library pattern against all other items. Match selected section ranks the current filtered set against the editor section. Similarity uses weighted overlap of per-bar onset frequencies across 16 slots. Kick, snare, hats and remaining kit have weights 4, 3, 2 and 1. A high score can still hide differences in velocity, timing, articulations and bar order. The displayed percentages are musical heuristics.

### Build a reference collection

Select a drum source map, style and optional section in the capture panel. Choose up to 100 .mid files. Import uses one note-bearing track and channel per file. Files with ambiguous instruments, unsupported time signatures, changing tempos, unmapped pitches, more than 64 bars or malformed data are flagged separately. Review the labels and counts. Use the single-clip analyser for individual mapping corrections. One-channel pitched instruments cannot be reliably distinguished from drums. Only select drum clips. Missing tempo defaults to session tempo. Controller data is counted but omitted from pattern playback. Keep original files.

Mark favourites freely. Tick Approved and Save details for the specific examples that should inform a performance. Filter to a collection or style and select Use approved results as drummer. The engine pools near-sixteenth strokes from all approved matches at their respective source tempos. Long and dense patterns have more influence. It requires four usable strokes per role. At least one role must qualify. This is a statistical preset, not a trained model. Use the Performance panel to compare, export profile JSON or apply a take. The active arrangement does not change until you apply.

### Backups

Browser IndexedDB stores the pattern collection when available. A browser-storage fallback is used if IndexedDB is absent. Writes reject stale revisions. Pattern backup exports every item, including ratings and assignments. Restore reviews and merges the backup. Existing equivalent copies keep their local metadata. A conflicting identity stops the merge. Matching MIDI ZIP includes one folder per collection and a Patterns.json for the visible results. Restore accepts the extracted JSON, not the ZIP. Existing project drafts and versioned songs are separate and use their own JSON or ZIP exports. Browser storage can vary with file location. Back up before moving builds.

Run sh verify.sh to rebuild and execute the engine and simulated-control tests. Tests use Node storage doubles. IndexedDB, browser audio and real Kontakt playback need separate verification. The supplied browser smoke test requires Playwright and a Chromium installation.

### Review hi-hat openings

Use **Check full song** after assigning the kit. The Sticking report and the Ableton ZIP’s `Quality.json` list `hatTransitions` in absolute 960 PPQ ticks. A cue marks two different open pitches within 50 ms after timing offsets, including across section boundaries. The check skips grace notes and resets on a closed or foot stroke. It never edits notes or overrides a lock.

Listen for a second stick attack in the isolated reference before keeping a rapid pair. If you hear a single swell, audition one discrete opening and mirror it on the room track. Check its attack and the fade into the next closure separately. If it dies early, try one step more open at the same velocity before raising the volume. Confirm the result under the vocal.

For a patch with an extra opening between wide and full, assign **Loose open (custom)** in the project map before importing MIDI. Audition the note in Kontakt first. Factory maps and continuous pedal controls are unchanged.

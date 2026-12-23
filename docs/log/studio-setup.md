# Studio setup, templates and labs · session log

[All session logs](README.md) · [Working brief](../production/SESSION.md) · Newest entries go at the end.

## Producer Pal installation · 18 December 2026

Producer Pal 2.6.1 is installed in the User Library and its remote script is running in Live 12.4.6. Control Surface slot 4 is Producer Pal with Input and Output set to `None`; existing controller slots were preserved. The MCP entry in `/Users/tino/.codex/config.toml` uses Node 22.23.3 and `--tools read-only`. The bridge's listed tools are limited to connect, library, selection, and read operations. After the Live restart, its read-only Set report matched Live: 108 BPM, 7/8 at the playhead, 8 scenes, 10 regular tracks and 2 returns. The active Codex chat has not reloaded the MCP entry, so use Settings → Plugins → MCPs in the ChatGPT desktop app's Codex mode to restart the MCP server, then confirm it from a new Codex chat.

The scratch Set is `Producer Pal Lab Project/Dos cafes - Producer Pal Trial 01 Project/Dos cafes - Producer Pal Trial 01.als`. It contains a blank MIDI track with Producer Pal loaded. The source song Set and study Arrangement are untouched. No musical option was auditioned or approved, no take changed, and no bounce was made. Keep all Arrangement placement and meter-map edits for the alternating 7/8 and 9/8 study in Live's UI because Producer Pal cannot accurately follow those time-signature changes. See the [integration plan](../plans/PRODUCER_PAL_INTEGRATION_PLAN.md).

## Rock Band Multitrack · 19 December 2026

[Template and input guide](../../engineer/rock-band.md). Built a separate overdub proposal from native Set and preset data. The Live browser index lists the template. Its User Library file matches the Studio 01 Project copy. Checked the saved hierarchy, inputs, arm states, sends and empty map offline. Tino asked to keep Engineer Lab open. No template recall or listening test, recording, bounce, default change or artist sound decision.

Next in Live, open the template when the lab is free. Check return routing by muting Mix Bus, confirm headphone monitoring with the MK3, then compare one dry word with the short stereo slap.

## Alt-Rock Piano & Texture · 19 December 2026

[Template guide and bar map](../../engineer/piano-texture.md). Live indexed the new User Library template beside Rock Band Multitrack. Matching private backup in `artist/studio/templates/` keeps the Kontakt AU state local. Verified the two Lab 04C state buffers, room impulse path, seven locator/clip pairs, three automation targets, send exclusions and arm states offline. Left Engineer Lab open. No template recall, audition, recording, bounce or artist sound approval.

Next in Live, test both keys, check Mix Bus mute and print one short wet throw. Compare the lift at bar 13 with guitar width fixed. Does the piano still carry the change?

## Suite - Polyrhythmic Indie-Rock · 19 December 2026

[Guide and 3:4 exercise](../../engineer/polyrhythmic-indie.md). Live indexed the Suite template alongside both previous templates. Matching local backup under `artist/studio/templates/`. Checked 12 upper and 16 lower attacks over four bars, the separate 12-note Scale Lab, local Max and sample paths, arm states and Instrumentals send D envelope offline. The 132 BPM F minor sketch is a proposal. Kept Engineer Lab open. No template playback, recording, bounce or artist approval.

Next, open a song copy, loop Sketch 4 then add Sketch 3. Check LFO movement, the Melissa sample, Low Shadow and the return mute test. Does the upper guitar stay distinct in mono?

## Loop Garden · Maschine + Komplete · 19 December 2026

[Scene and recording guide](../../engineer/loop-garden.md). Live indexed the new template. Private backup in `artist/studio/templates/`. Eight scenes, 20 MIDI clips and 166 notes. Verified the identical 03/04 performances with different Mint loop lengths. Auditioned scene 07 instrument states in an offline AU host and adjusted the kick, snare, hats, bass and Suitcase balance. All five source states and test events remained identical after the trim pass. Kontrol flagged a missing preset slot despite audible Suitcase playback.

Kept Engineer Lab open. No Live recall, recorded take, delivery bounce or artist approval. Next check the split outputs, Suitcase, returns and prints in a song copy. Sing the same line over six bars each of Square and Slip.

## Scaler 3 standalone · 19 December 2026

Completed [all 38 tutorial cards](../../engineer/scaler-3.md#standalone-tutorial--19-december-2026). Returned to Browse with an empty Main Track and transport stopped. No song edits, audition, bounce or artist decision. Next writing test when requested, compare verse and chorus pairs in Sketch before moving a choice to Main for Live.

## AstroPolaris templates 05–12 · 19 December 2026

[Eight templates, listening comparisons and recall checklist](../../engineer/templates-05-12.md). Live indexed all eight. The installed Sets match the private copies under `artist/studio/templates/`. Checked MIDI, routing and the 7/8–9/8 map offline. Auditioned short dry tests of all 36 NI instrument instances in an independent AU host. Some preset-slot and directory warnings. Spitfire sample paths checked only. Engineer Lab left open. No in-Live template recall, singer approval, recording or delivery bounce.

Next open a copy of 05. Compare Interrupt and Wait under one spoken line, then check the print paths and reopen. Does the later guitar leave room for the final consonant?

## Post-punk and dark synth-pop 13–18 · 19 December 2026

[Six templates and scene comparisons](../../engineer/templates-13-18.md). Live indexed all six. Installed files match the private copies in `artist/studio/templates/`. Checked MIDI and print routing offline. All 26 NI instrument instances produced audio in an independent AU host. Preset-slot and Maschine directory warnings remain. Engineer Lab left untouched. No in-Live playback or recall test, singer decision, recording or bounce.

Next compare Filled and Missing in 14 with the same vocal pickup on beat four. Does the bass rest help the first word land?

## AstroPolaris Vintage 01 · 22 December 2026

Installed six Instrument Racks and four Audio Effect Racks under the respective User Library preset folders in `AstroPolaris Vintage`. Search APV. [Guide and pairings](../../engineer/astro-polaris-vintage.md). Private archive in `artist/studio/AstroPolaris Vintage 01.zip` includes test MIDI. Live listed ten presets and loaded S1 Neon Keys in an untitled Set. Checked all 40 macro assignments on disk. Another operator reopened La ultima luz 08 during testing. No song edits or bounce. Next, audition all six staggered entries with the four inserts in a separate Set, match bypass levels and check saved recall. Tino requested the bank and has yet to select sounds.

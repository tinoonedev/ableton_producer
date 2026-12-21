# The Ableton engineer’s field guide

Start with the sound the passage needs. Search the [inventory](inventory.md) for the exact browser spelling and format, then consult [instruments and libraries](instruments.md), [effects and routing](mix.md) and the [listening log](lab.md). Preserve the plug-in format of existing Sets. Choose by playing the actual phrase, including its pickup and the silence after it.

For [ear training and engineering decisions](ear-training.md), start with the session method and choose one exercise. Use 1 and 5 for capture, 2–4 for balance and dynamics, 6–9 for space and production choices, and 10 for mastering. The Live examples cover drum ambience, bass masking, guitar layers and timed effects. Keep these proposals separate from verified lab results.

See [Lab 02 operating notes](six-additions.md) for Picked Nylon, Vintage Organs, String Quartet, Granulator III, MIDI Tools and PitchLoop89. For Kontakt use the [AU workflow and playing guide](kontakt.md) and [31 replayed Lab 04 tracks](lab.md#engineer-lab-04). The private patch index is `artist/studio/kontakt-previews.tsv`.

For Maschine hardware, use the [MK3 controller and sampling guide](maschine-mk3.md) with the online manuals, 2.8 exercises and Live control surface mappings. Check the local routing tests for Maschine 3 in Live.

For the other eight NI products use the [Native Instruments tuning guide](native-instruments.md) and [Lab 05 recall results](lab.md#engineer-lab-05). See [Massive X in Kontrol, Maschine outputs and formats](ni-routing.md) and [Lab 06](lab.md#engineer-lab-06) for the follow-up. Search the local browser index in `artist/studio/ni-plugins.tsv`.

See [Lab 08](lab08.md) for eight MixBox modules, chord detection errors and Ozone assistant comparisons on recorded music.

For chord detection, comparing changes under a vocal and capturing editable MIDI, see the [Scaler 3 writing guide](scaler-3.md).

For IK, Scaler, iZotope and Omnisphere, check the [third-party tuning guide](third-party.md) and [Lab 07](lab.md#engineer-lab-07). Use 07A for IK and Scaler 2, 07C for iZotope and 07E for the newer Scaler tools. The local index `artist/studio/ik-presets.tsv` covers 534 AmpliTube 5 presets, 280 MODO BASS 2 presets and 490 MixBox racks plus 519 individual effects. Check the loaded modules and licensing before relying on a preset.

## Choose by ear

Listen to the new passage before looking up a patch. On the studio Mac, use the opening table in `artist/listening/engineer.md` to find a related moment in the singer’s recordings. Follow its song link for the audio. The private notebook pairs five listening comparisons with tone experiments and possible Live moves. If the music calls for something different or the files are absent, work from the current performance.

1. Name the word or instrumental gesture that should hold attention and when the listener should turn to someone else. Compare the lead-in, the change and the next entrance at matched loudness.
2. Decide what needs changing. If a voice should feel alone, try stopping the low rhythm while the upper chord rings. If the singer needs support halfway through a vowel, try a rounded low attack before bringing in bright percussion. Listen for what the change costs.
3. Choose the player by the shape of the phrase. A picked note can mark a reply precisely. A held tone can carry an unfinished thought across a breath. Program the releases for each player and check the next word. If a good reply only gets lost in one gap, try a local ride before brightening the whole part.
4. Compare against untouched playback in the full mix and mono. Keep the original when it tells the story as well. Record the result privately with the timestamp, settings, audible tradeoff and any artist decision. Add counterexamples when a different approach wins.

## Owned collections available on demand

Consult the [download shortlist and Live Packs](downloads.md) and [Komplete 26 Ultimate register](komplete.md) for candidates. Recheck the local inventory and current needs before installing.

Tino owns **Ableton Live 12 Suite** and **Komplete 26 Ultimate**. He authorizes downloading and installing any included Pack or instrument that serves the music. Consider both catalogs even when a sound is absent from the local index. This permission covers included content only. Ownership comes from Tino. Confirm each title in his account before installing.

1. Name the musical job and what the candidate could add. For example, a bowed line that swells through a chord change may benefit from recorded legato transitions. Compare that possibility with the instruments already here.
2. When there is a concrete benefit, use Live’s Packs browser or Native Access. Check compatibility, download and installed sizes, free space and the configured destination. Keep existing libraries and working plug-in versions in place.
3. Verify the new content appears in Live or its host, then update the inventory and private index. Play the intended phrase, save and reopen the working revision, and record what actually worked in the listening log. Track any incomplete download or missing samples separately.

## Find a sound on this Mac

The private index lives under `artist/studio/` on the studio Mac. From the project root try these read-only searches.

```sh
rg -i 'prime bass.*melody|piano uno|hypha.*/pad/|electric mint.*melody' artist/studio/paths.txt
rg -i 'brush|tenor|telecaster|muted' artist/studio/paths.txt | head -30
rg -i 'multiroddry.*(kick|hihat)' artist/studio/drums.tsv
rg -i 'funk|rock|brush' artist/studio/loops.txt
```

Search a basename in Live with Cmd F. Look inside the host for NKI (Kontakt), ENS or RKPLR (Reaktor), NKSF (check the bank), MXGRP and MXSND (Maschine). ADG loads a rack, ADV a device preset and ALC a clip that may bring its own devices. Inspect the chain before adding processing. Load WAV or AIF in a separate clip or Simpler when you want to play a hit. For a loop, check downbeat, original tempo, end seam and Warp against the unwarped phrase. Check rights separately before release.

## What the evidence means

- **Indexed** means Live lists the name in its local browser database. **On disk** means the file or bundle exists. Neither establishes licensing, complete content, correct audio or recall.
- **Guide** entries suggest operating steps and tests. Links point to vendor documentation. **Played** and **reopened** apply only to the combinations recorded in the log. Song choices stay local.
- The 19 December 2026 snapshot covers Live 12.4.17 Suite, 55 distinct vendor/name/role rows (including Apple and alternate names), 88 built-in entries including Max shells, Core Library and 20 installed factory packs. Variants share code and sounds. There are 64,751 selected paths, including manuals, presets and samples. Opaque sample containers and internal plug-in browsers have no exhaustive patch listing here.
- The Loops place has 34 collections, 8,402 WAVs and 108 MIDI files. Search by musician, instrument, BPM and key. The User Library includes nine rack/device presets, 33 Kontakt AU presets, 30 other NI AU presets, three NI test MIDI files and three Producer Pal Max devices. The bridge was unavailable in the lab. Live’s own browser worked. Keep bridge settings intact.

## Maintain the notebook

After installs or updates, compare the Plug-Ins, Packs, Instruments and Effects lists in Live with the inventory. Check both system and user Audio/Plug-Ins, Live's configured custom paths and the hosts' library browsers. The snapshot used the current Plugins place in Live-files-12300.db read-only, deduplicating Local and Custom VST aliases. Old database records can outlive a bundle. Confirm against Live before relying on them. Keep filenames, personal folders and individual song evidence local. Refresh changed roots in the private index and check that retrieved files still exist.

After a useful trial append the exact version, format, patch, signal path, MIDI inputs or source, changed controls and units, evidence from playback, failure modes, recall and next uncertainty to [lab.md](lab.md). Put reusable technique in the corresponding guide. Keep artist decisions in the song notes and promote a preference only at Tino’s request.

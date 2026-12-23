# Producer Pal integration plan

**Status:** Producer Pal 2.6.1 is installed; Live's remote script is running in Live 12.4.6; the Codex MCP entry is configured with read-only tools. Restart the MCP server in the desktop app, then complete the Codex read-only reconnect check.

## Purpose

Add Producer Pal as a limited editing bridge between Codex and Ableton Live. Use it where structured tool calls help with repeatable track, clip, MIDI, and Session View work. Keep Live as the audio and arrangement source of truth, and keep listening, performance, and approval decisions with the producer and singer.

## Current fit and constraints

- Ableton Live 12 Suite 12.4.6 is running. Producer Pal documents Live 12.3+ with Max for Live as the minimum and recommends Live 12.4 or later. [Setup requirements](https://producer-pal.org/installation/chatgpt-app)
- Node 22.23.3 is available through nvm and is pinned in the Codex MCP command. Producer Pal 2.6.1 is the installed and configured package version. [Codex setup](https://producer-pal.org/installation/chatgpt-app)
- The study alternates 7/8 and 9/8 in Arrangement View. Producer Pal cannot see Arrangement time-signature changes and can misplace bar-based edits and locators after a change. Its documentation says not to arrange in a Set with changing meter. Keep all study Arrangement positions, moves, and locators in Live's UI. [Limitations](https://producer-pal.org/features/limitations)
- Producer Pal does not listen to or analyze audio. It also cannot directly set parameters inside an already loaded third-party VST/AU plug-in. Continue to verify instruments and sound in Live. [Limitations](https://producer-pal.org/features/limitations)

## Implementation status

- The source `Dos cafes - Ensayo 01.als` remains untouched. Its separate scratch copy is `Producer Pal Lab Project/Dos cafes - Producer Pal Trial 01 Project/Dos cafes - Producer Pal Trial 01.als`; this is the Set open in Live, at 108 BPM with the existing alternating-meter Arrangement markers intact. It has a blank MIDI track named `Producer Pal` with the device loaded.
- The v2.6.1 Max for Live device and plug-in wrapper devices are installed in the User Library at `/Users/tino/Music/Ableton/User Library`. The remote script is installed at `/Users/tino/Music/Ableton/User Library/Remote Scripts/Producer_Pal`. Live Settings use unused Control Surface slot 4: Producer Pal, Input `None`, Output `None`. The Producer Pal installation page reports `running v2.6.1 in Live 12.4.6`. Existing Launchpad and Launchkey control-surface slots were left as found.
- `/Users/tino/.codex/config.toml` now has a Producer Pal MCP entry pinned to `producer-pal@2.6.1`, launched with Node 22.23.3 and restricted to the `read-only` tool group; its previous contents were backed up to `/Users/tino/.codex/config.toml.bak-producer-pal-20261218`. The active Codex conversation has not exposed Producer Pal tools yet. In the ChatGPT desktop app's Codex mode, restart the MCP server so it reloads this configuration, then open a new Codex chat and confirm the server appears under `/mcp`. The endpoint remains local-only and the Remote Control/network option is off. [Setup steps](https://producer-pal.org/installation/chatgpt-app) · [Security notes](https://github.com/adamjmurray/producer-pal/blob/main/SECURITY.md)
- After the Live restart, Producer Pal's read-only `ppal-read-live-set` report returned `Dos cafes - Producer Pal Trial 01`, 108 BPM, 7/8 at the playhead, 8 scenes, 10 regular tracks, and 2 returns. This matches Live. The `--list-tools` output for the configured read-only group contained only connect, library, selection, and read tools. A full MCP handshake from Codex remains to be confirmed in a fresh Codex chat.
- No musical edits or audition choices were made for installation. The singer has approved no new part or take, and no bounce was created. Next Live action: save the open scratch Set if it reports unsaved changes; then leave it ready for the read-only reconnect check. No change was made to the original Set or the study's meter map.

## Staged rollout

### 1. Prepare a safe test environment

1. Done: confirm Node 22.23.3 and Live 12.4.6; install Producer Pal 2.6.1 device and remote script; restart Live and select Producer Pal in an unused control-surface slot with both MIDI ports `None`. Remote Control/network access remains off. [Installation guide](https://producer-pal.org/installation/chatgpt-app) · [Security notes](https://github.com/adamjmurray/producer-pal/blob/main/SECURITY.md)
2. Done: prepare a separate scratch project. Do not add Producer Pal to the source study or song Set during the first trial.

### 2. Connect with read-only tools first

1. Done: add the documented `npx` MCP server in Codex mode with `--tools read-only`. The MCP entry is in Codex config; restart its server from ChatGPT desktop Settings → Plugins → MCPs to load it. [Setup steps](https://producer-pal.org/installation/chatgpt-app) · [MCP options](https://producer-pal.org/guide/npx-cli)
2. In a new Codex chat, confirm the server appears under `/mcp` and ask it to report the connected Live and Producer Pal versions, Set name, tempo, current meter, tracks, scenes, and devices.
3. Compare that report with Live's visible state. Treat the Set's reported meter as the meter at the playhead; it is not a map of Arrangement meter changes.

**Gate:** do not enable edit tools until the read-only report agrees with Live on every item it can see.

### 3. Test MIDI and meter handling in Session View

1. In the scratch project, make two technical test scenes at 108 BPM: one in 7/8 (3+2+2), one in 9/8 (3+3+3). Keep the test in Session View; do not use Arrangement bar positions. These scenes only test meter and clip handling; they do not replace the study's musical A/B comparison, where the band placement changes under the repeated vocal line.
2. Use short, disposable MIDI clips and an ordinary GM or Live instrument. Keep the universal Bassforge MIDI off Prime Bass until its register and keyswitch behavior have been tested, as required by the studio notes.
3. If the read-only check passes, change the MCP `--tools` list to `read-only,scene,clip` for this test only. Write or transform one short phrase, then inspect note pitches, starts, lengths, velocities, and clip meter in Live. Audition it and compare with the source MIDI. Restore `--tools read-only` afterward unless the producer explicitly asks for a later task needing edit tools.
4. Save, close, and reopen the scratch Set. Confirm the Session scenes and clips retain their meter and notes. Do not use Producer Pal's delete or undo tools as a routine cleanup path; Live's undo history can include the user's own edits.

Keep the study's source MIDI and Live Arrangement unchanged during this test. If testing uses its 108 BPM, Em-centered harmony, preserve those as provisional setup details; the lyric, key, vocal range, take, and final placement choice remain open until the singer decides. Recreate and judge the actual A/B placement comparison in Live using the original study files.

**Gate:** the tool must create a correctly placed Session clip in each meter, and Live must confirm the result after save/reopen. If meter, note timing, or version matching is unclear, stop the test and continue with the current Live UI and MIDI handoff workflow.

### 4. Use selectively on fixed-meter work

After the Session View test passes, use Producer Pal on a duplicate of a fixed-meter Set for small jobs such as reading the session structure, making a parallel MIDI variation, renaming or balancing tracks, or starting and stopping playback. Before each edit, save a named revision; make one change at a time; inspect and audition it in Live; then save again.

Keep the following out of Producer Pal's scope for this project:

- Arrangement placement, movement, duplication, lengths, or locator positions in the alternating-meter study.
- Time-signature map edits in Live. Set and verify these in Live's Arrangement UI.
- Unverified Kontakt, Drumforge, Bassforge, or Prime Bass parameter/articulation changes.
- Audio evaluation, vocal-comp decisions, or final musical approval.

### 5. Decide whether to keep it

Keep Producer Pal in the workflow only if the trial saves time on a real repeatable task and the resulting Live Set remains easy to inspect and undo. Record the tested operation, device/bridge versions, what Live confirmed, any limitations, and the next step in the relevant song decision log. If it adds setup burden without reducing edit time, leave it out and continue with direct Live operation.

## Success criteria

- Codex connects to the intended Live Set and reports its visible state accurately.
- The meter-specific Session test passes inspection, playback, save, and reopen.
- No study Arrangement positions or time-signature markers are changed by Producer Pal.
- The original Sets, source MIDI, Forge saves, and recordings remain available.
- The singer's lead performance and final taste decisions remain human-led.

## Reference

- [Producer Pal features](https://producer-pal.org/features)
- [ChatGPT desktop / Codex setup](https://producer-pal.org/installation/chatgpt-app)
- [MCP CLI options](https://producer-pal.org/guide/npx-cli)
- [Documented limitations](https://producer-pal.org/features/limitations)
- [Security policy](https://github.com/adamjmurray/producer-pal/blob/main/SECURITY.md)

# Developing AstroStudio

Open this repository as the project root. Start a fresh Codex session to pick up project instructions, [skills](https://developers.openai.com/codex/skills) and [custom agents](https://developers.openai.com/codex/subagents). The setup lives in this checkout and inherits your existing model and permissions.

## Commit messages

Use `label: summary` or `label(scope): summary`. Choose one label for the main purpose of the change. Add a short lowercase scope when it helps identify the module or song. Start the summary with an imperative verb and omit the final period.

| Label | Use for | Example |
|---|---|---|
| `feature` | New behavior | `feature(cli): add a dry-run inventory command` |
| `fix` | Correcting a defect | `fix(store): reject stale parent revisions` |
| `docs` | Guides, plans and session notes | `docs: standardize commit messages` |
| `test` | Test coverage and fixtures | `test(audio): cover one-frame shifts` |
| `refactor` | Restructuring without changing behavior | `refactor(cli): extract argument parsing` |
| `perf` | Performance improvements | `perf(audio): stream large WAV files` |
| `chore` | Tooling, dependencies and maintenance | `chore: update worker dependencies` |
| `music` | Song, arrangement and mix changes | `music(sol-de-plomo): shorten the cello release` |

Keep related tests with the feature or fix they verify. Split unrelated changes into separate commits.

These conventions apply to code, tooling, documentation and studio work across the repository. Prefer a stable scope such as `drums`, `bass`, `guitar`, `keys`, `band`, `audio`, `hybrid` or `cli`. Use a song slug for song work and omit the scope for project-wide changes. Use lowercase letters, digits and single hyphens in scopes.

- Give each commit one purpose that a reviewer can describe and revert independently. Split unrelated changes even when they share a file. Keep required fixtures, tests and usage changes with the behavior they cover.
- Aim for a subject of 72 characters or fewer. Name the affected behavior. Use a body when the reasoning, verification or migration steps would help a future reader.
- Stage explicit paths or hunks. Review `git diff --cached`, run `git diff --cached --check` and verify the change before committing. Keep private data and generated local artifacts out of Git.

The [commit-msg hook](.githooks/commit-msg) checks the label, scope syntax, spacing and final punctuation. Review the verb and commit size manually. Git-generated merge, revert and autosquash subjects are allowed. To enable the hook in a fresh standard checkout without replacing any existing hook, run `ln -s ../../.githooks/commit-msg .git/hooks/commit-msg` from the root. If you use a custom hooks directory, invoke the checker from your existing commit-msg hook instead.

## First run

Tested with Node 20 and Python 3.12. The Node CLI uses built-ins and the bundled Forge instruments. No sibling checkout is required.

```sh
make doctor
make audio-setup
make -k check
```

The setup target installs the pinned audio dependencies in the ignored root `.venv`. Use `make audio-setup PYTHON=python3.12` to select the interpreter when creating it. The check target runs the environment check, Node tests, Dos cafés validation and resume, and Python unit tests. The `-k` flag runs independent checks even after a failure and preserves a failing exit status.

For a quick loop use `make test`, `make legacy` or `make audio-test`. Name Node tests `*.test.mjs` and worker tests `workers/audio/test_*.py`. The Node tests include [a link check](docs/links.test.mjs) for the guides, so run `make test` after moving or renaming a document. The stereo smoke test exercises in-memory WAV decoding and loudness measurement with opposite channel polarities. It needs no audio device.

## Instrument editors

Double-click the matching `.command` file in the project root on macOS. Keep changes to each editor in its instrument folder.

| Editor | Source | Launch behavior |
|---|---|---|
| Drum Forge | [studio/drums](studio/drums/) | Opens the Arranger. Choose Studio for the timeline editor. |
| Bass Forge | [studio/bass](studio/bass/) | Opens the bass editor with disk autosave. |
| Guitar Forge | [studio/guitar](studio/guitar/) | Restores the guitar project and selected take. |
| Keys Forge | [studio/keys](studio/keys/) | Restores Sketch and Ensemble independently. |

### Forge autosave

Use the four **Forge.command** launchers to resume on this Mac. With Node 20+, each launcher opens a private loopback session in the default browser. Reopen through the launcher after closing the tab. The temporary URL expires when the local process exits about a minute after the last tab closes. Opening an HTML file directly bypasses disk autosave and the band library.

All four launchers save under `~/Library/Application Support/AstroStudio/Forge/`, independent of the repository, browser and profile. Each editor has its own draft. Drumforge keeps Arranger and Studio separate. Keys keeps the sketch and catalogue together and the ensemble and shelf together. Guitar retains all takes and the selected take. Drum and bass libraries, groove collections, albums and rigs use separate folders. Each autosave folder keeps its first JSON snapshot and the ten most recent revisions. The highest number is current. A stale tab cannot replace a newer revision. On an autosave warning, export the open project before reloading.

Back up the whole Forge folder to preserve all revisions. On another Mac, close the editors and copy the backup into the same location under your account before the first launch. To recover one earlier project, open a copy of its numbered JSON in the matching editor. Edits made separately in legacy browser pages need an explicit JSON import.

### Shared band library

The producer and players use [the rehearsal command](docs/production/BAND.md#shared-forge-takes) for automatic exchange. The library reads committed Forge, guitar, keys, band and Hybrid rehearsal parts directly from private sessions. Keep `~/.astrostudio/sessions/` in your backup alongside the Forge folder. Open **Band library** in any launched editor and choose **Review** to inspect timing and rehearsal comments without downloading. For an extra standalone browser draft, enter the song ID and name the take. **Share take** saves a new proposal in `~/Library/Application Support/AstroStudio/Forge/Band/<song-id>/<revision>/`. Guitar sends the selected take, Bass sends the active takes with the project rig and Keys sends the visible workspace. The drum editors each send their own full arrangement. **Refresh** shows new contributions. Clear the song ID to see all songs.

Use **MIDI** for a guide, **Project** for the original editor and **Notes** to inspect the recorded MIDI events on a 960 PPQ timeline. The selected guitar take is listed beside its revision. Check the mapping before interpreting keyswitches as sounding notes. Retain each revision for future rehearsals. See [the rehearsal protocol](docs/production/BAND.md#shared-forge-takes) for producer and musician access. Sharing stays on this Mac.

For the optional cross-browser test, make Playwright with Chromium and WebKit available to Node and run `node studio/forge/smoke.mjs`. It moves the editors between temporary paths and checks synthetic drafts and shared takes in Chromium and WebKit.

Run `make test` from the root. Drumforge Studio rebuilds in a temporary directory during tests. After editing its source, refresh the bundled HTML with `npm --prefix studio/drums run build`. To generate optional Bassforge downloads under the ignored release folder, run `node studio/bass/package.mjs`.

The [runtime](studio/forge-runtime.mjs) supplies the reader and [MIDI adapter](studio/theory/forge.mjs). To test another trusted version, set `DRUMFORGE_CORE` to the absolute path of drumforge-core.js beside its presets and index.html, or `BASSFORGE_DIR` to the folder containing actions.js. Unset either variable to restore its bundled default.

## Example Codex requests

| Skill | Agent to request for delegated work | Example |
|---|---|---|
| `$astro-ticket` | `astro_core` | Check S03 against the current store and add a failing fixture for any missing stale-parent protection. |
| `$astro-audio` | `astro_audio` | Verify frame positions across a negative pickup and a silent last beat using synthetic audio. |
| `$astro-review` | `astro_reviewer` | Review the pending diff for changes to locked parts and recovery after cancellation. Report findings without editing. |

To combine them, ask “Use astro_core to implement the assigned Node ticket, then have astro_reviewer independently review the diff.” The reviewer follows read-only instructions. All three profiles inherit the parent session’s permissions.

Use the [roadmap](docs/plans/ASTROSTUDIO_ROADMAP.md) for intent and [Sprint 01](docs/plans/ASTROSTUDIO_SPRINT_01.md) for acceptance examples. Check the actual CLI before relying on proposed commands. Software tests leave Live playback, plug-in recall and singer approval as separate checks.

The [documentation map](docs/README.md) shows where each guide lives and where a new note belongs.

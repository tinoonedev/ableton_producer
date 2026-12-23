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

## First run

Tested with Node 20 and Python 3.12. The Node CLI uses built-ins and the bundled Forge instruments. No sibling checkout is required.

```sh
make doctor
make audio-setup
make -k check
```

The setup target installs the pinned audio dependencies in the ignored root `.venv`. Use `make audio-setup PYTHON=python3.12` to select the interpreter when creating it. The check target runs the environment check, Node tests, Dos cafés validation and resume, and Python unit tests. The `-k` flag runs independent checks even after a failure and preserves a failing exit status.

For a quick loop use `make test`, `make legacy` or `make audio-test`. Name Node tests `*.test.mjs` and worker tests `workers/audio/test_*.py`. The stereo smoke test exercises in-memory WAV decoding and loudness measurement with opposite channel polarities. It needs no audio device.

## Instrument editors

Double-click the matching `.command` file in the project root on macOS. Keep changes to each editor in its instrument folder.

| Editor | Source | Launch behavior |
|---|---|---|
| Drum Forge | [studio/drums](studio/drums/) | Opens the Arranger. Choose Studio for the timeline editor. |
| Bass Forge | [studio/bass](studio/bass/) | Opens the offline app directly. |
| Guitar Forge | [studio/guitar](studio/guitar/) | Builds and opens Guitar Forge.html. |
| Keys Forge | [studio/keys](studio/keys/) | Builds and opens Keys Forge.html. |

Browsers can store drafts by file location. Export project JSON and any saved libraries from the old pages before switching, then import them in the new editors.

Run `make test` from the root. Drumforge Studio rebuilds in a temporary directory during tests. After editing its source, refresh the bundled HTML with `npm --prefix studio/drums run build`. To generate optional Bassforge downloads under the ignored release folder, run `node studio/bass/package.mjs`.

The [runtime](studio/forge-runtime.mjs) supplies the reader and [MIDI adapter](studio/theory/forge.mjs). To test another trusted version, set `DRUMFORGE_CORE` to the absolute path of drumforge-core.js beside its presets and index.html, or `BASSFORGE_DIR` to the folder containing actions.js. Unset either variable to restore its bundled default.

## Example Codex requests

| Skill | Agent to request for delegated work | Example |
|---|---|---|
| `$astro-ticket` | `astro_core` | Check S03 against the current store and add a failing fixture for any missing stale-parent protection. |
| `$astro-audio` | `astro_audio` | Verify frame positions across a negative pickup and a silent last beat using synthetic audio. |
| `$astro-review` | `astro_reviewer` | Review the pending diff for changes to locked parts and recovery after cancellation. Report findings without editing. |

To combine them, ask “Use astro_core to implement the assigned Node ticket, then have astro_reviewer independently review the diff.” The reviewer follows read-only instructions. All three profiles inherit the parent session’s permissions.

Use the [roadmap](ASTROSTUDIO_ROADMAP.md) for intent and [Sprint 01](ASTROSTUDIO_SPRINT_01.md) for acceptance examples. Check the actual CLI before relying on proposed commands. Software tests leave Live playback, plug-in recall and singer approval as separate checks.

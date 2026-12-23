# Documentation map

AstroStudio is a producer's notebook and local toolkit for writing and recording songs with Tino's band. Tino sings and makes the final decisions. The producer and four players propose parts, the engineer shapes how they sound in Live, and the software keeps every proposal recoverable.

This page tells you which document to open. The [root README](../README.md) is the creative notebook, and [AGENTS.md](../AGENTS.md) holds the standing instructions.

## Start with what you are doing

| I want to | Open |
|---|---|
| Start a new song or resume one | [Hybrid](production/HYBRID.md), then the song's [session log](log/README.md) |
| Plan a song's form, passes and checks | [AstroPolaris production guide](production/ASTROPOLARIS_PRODUCTION_GUIDE.md) |
| Rehearse with the four players | [Band](production/BAND.md) |
| Work in Ableton Live | [Live production playbook](production/ABLETON_PRODUCTION_PLAYBOOK.md) and the [engineer's field guide](../engineer/README.md) |
| Write a part for guitar, bass, keys or piano | [Instruments](#instruments) |
| Compare a part with a Suno idea | [Suno Bridge](tools/SUNO_BRIDGE.md) |
| Run a local command | [Producer workflow](tools/PRODUCER_WORKFLOW.md) |
| Open a Forge editor, run the tests or commit | [Development](../DEVELOPMENT.md) |
| See what is planned | [Plans](#plans) |

## Production

How we make a song. Read these in order for a new song; use the brief and the log when resuming.

| Document | What it is for |
|---|---|
| [Hybrid](production/HYBRID.md) | From Tino's liked Suno selection to an editable production: fixed tempo, producer handoff, reference reconstruction, template recall and the song manager. |
| [AstroPolaris production guide](production/ASTROPOLARIS_PRODUCTION_GUIDE.md) | The ten passes from first draft to editable mix, with the band routing checks, the case record and the song sheet. |
| [Live production playbook](production/ABLETON_PRODUCTION_PLAYBOOK.md) | Working reference for operating Live directly: audio path, vocals, arrangement, sounds, mix, bounce and troubleshooting. |
| [Band](production/BAND.md) | The rehearsal room: running the four players, exchanging shared Forge takes, handing off to Live and writing a full-song rhythm section. |
| [Studio lessons](production/STUDIO_LESSONS.md) | What to read before a first draft, what to carry forward and how to keep the lessons current. |
| [Session brief](production/SESSION.md) | Decisions that apply to every song, and how to open and close a session. |

## Session log

[One file per song](log/README.md) holds the dated entries: what was checked, what Tino chose and the next action in Live. Open the file for the song you are resuming. Add new entries there, not in the brief.

## Instruments

Writing parts a player could perform, with free study exercises and the path from player to MIDI.

| Document | What it is for |
|---|---|
| [Guitar](instruments/GUITAR.md) | Guitar parts and the Guitar Forge editor. |
| [Bass](instruments/BASS.md) | Electric bass parts: three exercises, a study shelf and the move from player to MIDI. |
| [Keys](instruments/KEYS.md) | Keys Forge: arranging keyboards, sketching with Scaler 3, the performance exchange and the keys player. |
| [Piano](instruments/PIANO.md) | Piano parts for a band: a moving line, a held note and a solo entrance. |

## Tools

Operating the local software.

| Document | What it is for |
|---|---|
| [Producer workflow](tools/PRODUCER_WORKFLOW.md) | Commands for starting a production, synthetic exercises, rebuilding a bass or drum take, memory and instrument search, mixing and sequencing. |
| [Suno Bridge](tools/SUNO_BRIDGE.md) | Install and run the Bridge pilot on the Mac, with Skydive operating it, to compare a part with a Suno idea. |
| [Render Watch](tools/RENDER_WATCH.md) | Install and use the background service that measures exported full-mix WAVs in the Skydive project folders. |

## Plans

Where the software is headed. These are proposals until a sprint ticket verifies them.

| Document | What it is for |
|---|---|
| [Product plan v2.0](plans/ASTROSTUDIO_PRODUCT_PLAN_V2.md) | The bedroom-studio product direction, proposed and not yet implemented or benchmarked. |
| [Roadmap](plans/ASTROSTUDIO_ROADMAP.md) | Delivery sequence, feature backlog by studio job, architecture and listening and release tests. |
| [Sprint 01](plans/ASTROSTUDIO_SPRINT_01.md) | One riff, three takes and one recoverable decision: ordered tickets and the acceptance fixture. |
| [Music theory and composition](plans/ASTROSTUDIO_MUSIC_THEORY_PLAN.md) | How a request becomes music, the capabilities it needs and tickets T01–T09. |
| [Build plan](plans/BUILD_PLAN.md) | The first-release goal, what goes where and five stages from a recallable song to a mix review. |
| [Producer Pal integration](plans/PRODUCER_PAL_INTEGRATION_PLAN.md) | Staged rollout of the Live control bridge, starting read-only. |

## Repository map

| Path | Holds |
|---|---|
| [README.md](../README.md) | The producer's notebook: creative direction and where a song might begin. |
| [AGENTS.md](../AGENTS.md) | Standing instructions for the producer and players. |
| [DEVELOPMENT.md](../DEVELOPMENT.md) | Commit conventions, first run, the Forge editors and the shared band library. |
| `docs/` | This map and the guides above. |
| [engineer/](../engineer/README.md) | The Ableton engineer's field guide: sounds, routing, lab results and ear training. |
| [study/](../study/README.md) | The first listening study and its Mac session kit. |
| `studio/` | Node code: the song command line, the four Forge editors, the music theory modules and their tests. |
| `workers/audio/` | Python audio workers and their tests. |
| `scripts/` | The `song` command and the Render Watch installer. |
| `.codex/agents/`, `.agents/skills/` | The player and engineer profiles, and the ticket, audio and review skills. |
| `*.command` | Double-click launchers for the four Forge editors. |
| `Studio 01 Project/`, `Producer Pal Lab Project/` | Live starter and trial Sets. They stay where Live last saved them, because moving a Set can break the paths Live recorded. |
| `Guitar Forge.html`, `Keys Forge.html` | Generated by the launchers and Git-ignored. They stay at the root because Guitar Forge finds its preview cache relative to the page. |
| `reference/` | Vendor manuals and PDFs, Git-ignored. `reference/markdown/` holds their Markdown conversions, made with MarkItDown. The PDFs stay because the guides cite their page numbers. |
| `artist/`, `songs/` | Private and Git-ignored: identity and listening notes, and the song folders with their Live Sets and recordings. |

## Where a new note goes

| What you have | Where it goes |
|---|---|
| A check, a choice or a next action from a session | The song's file in the [session log](log/README.md) |
| A decision that applies to every song | The [session brief](production/SESSION.md) |
| A lesson from a comparison | [Studio lessons](production/STUDIO_LESSONS.md), following its "Keep this current" section |
| A technique for one player | That player's guide under [Instruments](#instruments) |
| What a plug-in or patch actually did | The [engineer's field guide](../engineer/README.md), in its lab log |
| A command or an installer | [Tools](#tools) |
| A new plan or ticket | [Plans](#plans) |
| A commit | The labels in [Development](../DEVELOPMENT.md#commit-messages) |

New documents take the folder that matches their job. Keep one explanation in one place and link to it from the others.

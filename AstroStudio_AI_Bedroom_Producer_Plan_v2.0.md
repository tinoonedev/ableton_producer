# AstroStudio AI / Ableton Producer — Bedroom Studio Product Plan v2.0
**Status:** revised product direction, proposed; not yet implemented or benchmarked  
**Date:** 18 December 2026  
**Supersedes:** AstroStudio AI Product Plan v1.0 where it conflicts with this scope.  
**Primary user:** Alvaro, solo bedroom producer and artist working on Astropolaris.

## 1. Vision and scope
Build an original AI studio production partner for a solo recording artist. It helps develop compelling rock song ideas, create exceptional instrumental tracks and production-ready stems, arrange recordings, and engineer/mix/master original music within the user's existing Ableton Producer workflow. The musician is the creative director and can retain, replace, record, edit or reject any part. The product is not a virtual band for live performance and does not compete with Ableton as a DAW.

Six initial genres: grunge, alternative rock, psychedelic rock, indie rock, acoustic rock, Latin American rock (with Argentine Spanish and distinct regional style profiles where relevant). Start with 4/4. Focus on musical quality and usefulness, not generation speed or breadth. No live performance, scene launching, real-time improvisation or stage functionality in product scope. No custom standalone DAW unless a later concrete need emerges.

## 2. Core use cases (prioritised)
P0:
- From a prompt: offer 3–5 contrasting original full-song ideas or short motifs; provide arrangement, harmony, tempo, energy and reference mix.
- From the user's existing recording: import an original guitar riff, MIDI, vocal idea, chord progression or demo; analyse and confirm tempo/harmony; develop accompaniment without altering the input.
- Generate one requested instrument in context of an existing arrangement: select region, instrument, style, intensity and constraints; audition alternatives against the unchanged session.
- Deliver high-quality WAV tracks and stems (prefer isolated direct generation or MIDI rendering, not separation as default); source MIDI when native or reliable, clearly label transcribed MIDI.
- Build a complete song: develop sections, maintain motifs, transitions, dynamics; select/lock takes and regenerate only requested material.
- AI producer partnership: plan, assess alternatives, recommend changes and explain why; preserve user intent.
- Audio engineer: analyse recordings and mixes, surface issues, propose a reversible processing chain and level-matched A/B previews; keep dry original available.

P1: advanced voice synthesis/guide vocals in Spanish/English; harmony doubles; alternate arrangements; mixing templates; stem mastering preview and final mastering chain; controlled style adaptation on user's own licensed original recordings.
Excluded: live performance, mandatory autonomous band agents, automatic publication, model training from third-party commercial recordings without rights, full DAW duplication, automatic destructive project changes.

## 3. Five product capabilities
| Capability | Responsibility | Main output |
|---|---|---|
| Songwriter/arranger | Musical concepts, original riff/melody, progressions, motifs, form and contrasts | SongPlan, short demo, full demo, optional MIDI |
| Session instrument producer | Context-aware drum, bass, guitar, keys, textures and effects; generate alternatives | Dry isolated audio where possible, optional native MIDI, instrument specification |
| Studio producer | Creative critique, select takes, develop arrangements, guide recording and overdubs | Actionable production plan, A/B candidates and selected revisions |
| Mixing engineer | Gain staging, frequency conflicts, transients, dynamics, stereo/phase, ambience, balance | Mix diagnosis, reversible plugin settings/automation, previews |
| Mastering engineer | Reference-aware final processing and QC, not a substitute for mixing | Level-matched mix/master comparisons and distribution/pre-master exports |

Functions may be implemented as specialised modules/tools or cooperating agents; do not make agent count a product requirement. The producer owns shared session context and asks before editing locked or original tracks.

## 4. Dual generation pipeline: audio-first, MIDI when useful
A. Generative audio adapter: evaluate current local models such as ACE Music v1 Flash, ACE-Step, HeartMuLa on the same rock briefs. Check actual versions, capabilities and licenses. Generate full song demos and contextual requested instrumental parts where a model supports conditioning; not all models support isolated/conditioned stems. When no suitable direct generation exists, use native MIDI rendering; source separation is a fallback for existing mixtures and can create audible leakage/artifacts. 
B. Native MIDI adapter: constrained original symbolic composition + performance programming; instrument-specific articulation compiler. Render through user-owned Kontakt/Native Instruments in Ableton. Abbey Road 70s Drummer and Prime Bass first; Strummed Acoustic for pattern-based chords (not arbitrary electric riffs); dedicated electric guitar rendering library or user's recorded guitar TBD. Optional DiffSinger voice synthesis for approved voices and lyrics.
C. Hybrid: use a demo as musical inspiration, extract tempo/key/structure and candidate motifs from authorised audio, create improved independently rendered or generated parts. Confirm uncertain transcription; never present extracted stems or transcribed MIDI as original source tracks. User can use just one instrument without generating a whole demo.
D. Audition and choose: render 3 alternatives, level-match, compare in context, retain take versions. User controls the final decision.

## 5. Ableton integration and project design
Use the existing Ableton Producer project as host if feasible, subject to inspecting its code and capabilities. The project has not been located/inspected; integration approach below is proposed. Begin with file-based MIDI/WAV export and an Ableton template, then add a verified Max for Live/Live API bridge for creating clips, inserting audio, observing session state and applying supported parameters where the user's version/license permits. Do not promise universal third-party plugin parameter access, headless Kontakt rendering, direct .als editing or automatic mastering. Avoid duplicating piano roll, mixer, automation, audio edit or arrangement functions already in Ableton. If Maschine remains part of the workflow, export interoperable assets for it too.
Architecture: existing producer UI/CLI -> session context and SongPlan -> songwriter/arranger + generator adapters -> render and audio QC -> Ableton asset import -> producer and engineering loops -> export. Use provider-swappable APIs and local storage. External processing of private demos requires user opt-in. 
Session context includes artist intention, approved source recordings, chord/tempo maps, section markers, track roles, locks, instrument and effect presets, target references, selected takes, version history and rights/provenance. Editing is non-destructive: preview, explicit approval for original-track changes, undo, backups, no auto overwriting. Prefer a local session metadata sidecar and named generated clips.

## 6. Asset delivery contract
- Full demo WAV plus versioned arrangement notes/manifest.
- Individual dry instrument tracks from a clean render or isolated generator, wet variants when meaningful; label separated tracks and any residual bleed.
- Mix stems grouped by instrument/role when desired (a drum stem may contain multiple drum tracks). Export both multitrack and grouped stems when available.
- WAV default 24-bit / 48kHz or project-native sample rate; shared start/time reference, tempo map and alignment; intentional tail policy; avoid clipping. Provide pre-fader dry/processed tracks as appropriate and document bus/return processing; a grouped wet stem set may not exactly recreate the stereo mix with shared nonlinear processing.
- Native MIDI files with note timing/velocity and verified articulation mappings if MIDI-based; transcribed MIDI optional and explicitly marked approximate. Vocals may include melody/lyrics/phoneme timing instead of instrument-style MIDI.
- A/B previews and version IDs, generator/render metadata, rights provenance, offset, duration and quality diagnostic. Preserve original recordings separately.

## 7. Audio engineering design
Analyse imported audio and rendered stems using signal processing tools: peak/true-peak estimate, integrated/short-term loudness, crest factor, clipping, silence, DC offset, spectral distribution, transient density, mono compatibility/phase correlation and noise indicators. Metrics support decisions, not subjective judgments by themselves. Check for frequency masking within a mix and vocal intelligibility when present. Use reference tracks the user may lawfully use for comparison; match perceived loudness and target style rather than copying recordings.
Producer selects a workflow for recording (mic/DI, basic gain staging and monitoring, editing and comping), corrective processing (EQ, compression, de-essing, gating/denoise only when justified), creative processing (saturation, amp, reverb, delay), bus balance/panning and automation. Mastering follows approved mix: EQ/dynamics/limiter if needed, export target constraints and QC. Avoid fixed presets for every song, excessive loudness, arbitrary compression thresholds or claiming the agent heard audio it has not analysed or auditioned. Preview each material change, use bypass and level-matched comparisons. Record before/after metrics and keep the dry original. Use existing Ableton plugins and user-owned effects; supported parameter automation after calibration, otherwise return a manual settings proposal.

## 8. Proposed stack
Reuse existing Ableton Producer architecture once accessible. Suggested new service modules: Python FastAPI orchestration and GPU worker; Pydantic/JSON Schema; Mido, pretty_midi/music21; NumPy, SciPy, SoundFile, Librosa/Essentia for analysis; SQLite and project folders; TypeScript UI if needed; verified Max for Live adapter. Pytest/Vitest/Playwright for tests as applicable. Separate model compute from project management. Bound candidate count, caches and cloud spend; record actual GPU time and storage. Validate file formats, paths and generated parameters; do not execute arbitrary model-generated code.

## 9. Development plan — revised and stage-gated
| Stage | Indicative effort | Exit gate |
|---|---|---|
| 0. Discovery & baseline | 1 week | Inspect Ableton Producer project and computer; audit existing instrument docs; run same original prompt against candidate models; create Ableton template and file contract. |
| 1. Song and stem generator | 2–3 weeks | Full demo generation plus at least one contextual native instrument workflow; aligned WAV export and optional MIDI; audition 3 takes. |
| 2. Contextual instrument production | 3–5 weeks | Produce and revise requested drum, bass and guitar/keys parts against user's existing riff/track; original and locked tracks unaffected; electric guitar solution validated or scope labeled. |
| 3. AI producer workflow | 2–4 weeks | Analyse demo, propose arrangement, section changes and overdubs; create alternatives with explainable differences; version history and approvals. |
| 4. Mixing engineer | 3–5 weeks | Analyse actual session stems, recommend and preview corrective and creative processing; user-approved application in Ableton where supported; repeatable A/B and export QC. |
| 5. Finishing and expansion | 3–6+ weeks | Six genre profiles pass listening gates; voice experiments/harmonies as desired; mastering review, robust import/export and verified host integration. |

Phases may overlap; this is a planning estimate, not guaranteed timeline. No live or performance features. Start with one artist's actual workflow, not commercial multiuser infrastructure.

## 10. Music quality gates and QA
Use original held-out briefs in all six genres. Compare audio and MIDI-rendered approaches separately and against Suno or another chosen baseline with same brief, resources and preset candidate selection. Conduct randomised, level-matched listening. Score 1–5 on originality, instrumental realism, groove, emotional expression, arrangement, production quality, prompt/artist intent and stem usefulness. Evaluate vocal-specific aspects separately (clarity, phrasing, pronunciation). Start with personal preference, then independent producer feedback where available. Pilot does not establish Suno parity.
Technical gates: correct sample rate/offset/length, no unintended clipping/silence/NaN, no obvious separation leakage accepted as clean, MIDI validity where applicable, aligned imports, unchanged locked/original tracks, consistent versions and repeatable render records. Musical goals: no generic loop accumulation; strong motif evolution, natural articulations, pleasing interactions, purposeful section contrasts and appropriate space for user's guitar/vocals. Record rejected takes and why. For mixing, compare bypassed and processed outputs at matched loudness; confirm improvements by listening. Start with three original 8–16-bar tasks (full prompt, contextual bass, contextual drums) and one full song; expand to 6×3 briefs×3 candidates as product matures. Claims about studio quality require evidence.

## 11. First milestone and immediate work
- Baseline the actual music setup: OS, RAM, GPU/VRAM, disk, Ableton edition/version, Max access, installed NI instruments, effects and existing producer code.
- Pick an original Astropolaris riff/demo or create an original 110 BPM D minor 4/4 grunge brief.
- Generate 3 full or short song ideas with one audio model.
- Generate independently controlled bass and drum tracks against one approved idea; render with Abbey Road/Prime Bass.
- Export aligned WAV and MIDI as applicable to Ableton, preserve user riff and create clearly named alternatives.
- Generate a producer critique and actionable arrangement proposal.
- Analyse the actual rendered stems and present one reversible mix suggestion with dry/processed A/B.
- Record which version the user prefers, reasons, observed issues and next changes. Only expand when these outputs are useful enough for a real recording.

## 12. Assumptions, decisions, risks
Known user aim: work alone in a bedroom, high-quality parts/stems, full musical ideas, and an excellent studio producer and audio engineer. No live AI performance. Assumed local-first, Ableton-centric, artist control and audio-first deliverables with MIDI where it adds value. Current project code and hardware are not confirmed. Electric guitar realism, Spanish rock vocals, audio conditioning/stem isolation, third-party hosting and automatic mixing fidelity are open technical risks. Benchmark actual results and use manual workflows when automation unsupported. Check copyright, voice permissions, model terms and instrument licenses; use only authorised inputs for training and avoid distributing source sample libraries. 

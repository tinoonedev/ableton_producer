---
name: astro-audio
description: Develop and verify AstroStudio timing conversions, WAV analysis, loudness matching and local Python audio workers using synthetic signals. For code and measurement tasks only.
---

Read the relevant S04, S06 or S07 criteria in docs/plans/ASTROSTUDIO_SPRINT_01.md. Inspect workers/audio/requirements.txt and the actual caller. Use `.venv/bin/python` after `make audio-setup`. Keep machine-readable worker output on stdout and diagnostics on stderr. Test bad input and nonzero exits at the calling boundary.

- Derive expected frame positions independently from the shared origin. At constant tempo, round once after multiplying absolute ticks by 60 × sample rate and dividing by PPQ × quarter BPM. Check signed pickups and document tie rounding. The sprint fixture lands tick 23040 at frame 628364 and tick 30720 at frame 837818. A declared one-second tail adds 48000 frames after the final rest.
- Write temporary PCM fixtures with known amplitudes and impulse positions. Move one impulse by one frame without changing the file size. Test silence, truncation and rate mismatch. Separate detected onset from file origin when interpreting a played note.
- For audition changes, compare identical musical windows, store one gain per candidate and test silence and overload. Flag unreliable loudness measurements. Preserve untrimmed inputs and blind order. See the roadmap listening protocol for the target.
- Run `make audio-test` and the relevant Node tests. Check the discovered test count. A dependency import alone proves no audio behavior. Report measured values separately from listening results.

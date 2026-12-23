---
name: astro-ticket
description: Implement or debug AstroStudio sprint tickets in the Node CLI, contracts, inventory, revision store or Forge adapters. Use for software changes and regression tests.
---

Read the requested ticket and its dependencies in docs/plans/ASTROSTUDIO_SPRINT_01.md. Check docs/plans/ASTROSTUDIO_ROADMAP.md for the intended boundary. Inspect current exports and command dispatch before assuming a proposed interface exists.

1. Run `git status --short`, `make doctor` and `make test`. Record failing test names before changing anything. Look for work in untracked modules too.
2. Build the smallest acceptance case with node:test. Use mkdtempSync and t.after cleanup. Create temporary inputs for mutations. Keep schema 1 checkSong strict, including missing Forge failures. Independent sketch inventory must work on WAV or MIDI alone without the adjacent Forge checkout.
3. Match the existing ESM style and strict assertions. For span edits, test both edges of [startTick, endTickExclusive) and notes that start earlier but overlap. For storage changes, exercise a failed write or stale parent and compare prior bytes and revision pointers after reopening.
4. Run the focused file with `node --test path/to/file.test.mjs`, then `make -k check`. Compare with the baseline. Report what the test actually demonstrates and any outstanding manual gates. Keep singer decisions out of fixture data unless explicitly labeled simulated.

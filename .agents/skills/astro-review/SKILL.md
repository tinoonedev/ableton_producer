---
name: astro-review
description: Review AstroStudio code changes for regressions in source preservation, local processing, musical timing, locked roles and recoverable revisions. Use for pre-merge or sprint acceptance reviews.
---

Identify the requested diff, including staged and relevant untracked code. Inspect `git status --short` before assigning changes to the task. Avoid dumping media into the review. Read the corresponding sprint criteria and trace a request from input to persisted result.

- Check path resolution and symlinks before writes. Trace cancellation, stale parents and competing commits. Verify the last good revision remains reachable after failure. Look for accidental staging of recordings, caches or model data.
- Compare role locks, note overlaps, frame origin, rest and tail semantics across boundaries. Check that fixture providers cannot imply real generation, approval or a verified Live import.
- Inspect test isolation before running tests. Use `make -k check` when dependencies are available. Distinguish existing failures from changes introduced by the diff. If a concern is unproven, describe the smallest temporary fixture that would resolve it.
- Return concrete findings in severity order with file and line, triggering input, consequence and regression test. If clean, state remaining coverage gaps. Leave edits to the implementation task.

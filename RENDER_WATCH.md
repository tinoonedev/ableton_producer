# AstroStudio Render Watch

## First run on your Mac

Unzip the entire package. You need Python 3.12 on your PATH and internet access for the initial Python package installation. In Terminal, type `bash ` including the space, drag **scripts/Render-Watch.command** from Finder into Terminal and press Return. If prompted, grant Documents access for the process reading Skydive. No administrator password is needed.

The installer copies the local engine to **~/Library/Application Support/AstroStudio/Render Watch/engine**, creates an isolated environment, and registers **~/Library/LaunchAgents/local.astrostudio.render-watch.plist**. The job runs at login and every minute while your user session is active. The first scan can take several minutes. The installer tries to open the report automatically. After setup you can remove the download.

## Everyday use

Export a complete stereo WAV starting at 1.1.1. Keep versions as separate files to preserve the actual audio. Use a project directory directly inside **~/Documents/Skydive** ending in “ Project” or containing an .als file. At project level use a name containing Master, Final, Mix, Mixdown, Studio, Bounce, Render or Live Room as a separate word. Alternatively put WAVs directly inside a Renders, Exports, Masters, Mixdowns or Bounces subdirectory. Reserve these folders for full mixes. Samples, Backup, hidden files and symlinks are skipped.

The watcher waits eight seconds for a stable size and file identity, checks the WAV structure and checks for changes after measurement. A paused export can look complete. Changed files are retried automatically. For strict handoff export elsewhere, then move the completed WAV into Renders. Supported formats are mono and stereo PCM or float RIFF WAV, 44.1/48/88.2/96 kHz, up to 256 MiB each. Old versions of overwritten files retain their measurements only.

Press Shift-Command-G in Finder and paste the directory below. Open index.html and refresh for the latest readings. A missing or stale check time can indicate blocked Documents access. Inspect agent-error.log and the doctor command. A successful foreground check alone does not prove background access.

    ~/Library/Application Support/AstroStudio/Render Watch/

## Ask the producer

From a local Codex session with access to that folder, ask “Read the latest Render Watch report for La luz del palier. Compare the last two renders and suggest what to audition.” The agent can read latest.json and query history. A remote chat needs a separately connected source. The installer sends no audio or results to ChatGPT.

The most recently modified file in each project is compared with the preceding revision by file modification time, with database ID breaking ties. Copying an old file can change this order. Use explicit IDs when needed. Review whole-song LUFS, estimated 4× peak, crest, mono change, correlation, frequency distribution, three-second non-overlapping loudness readings and cues. Matching requires equal sample rates and frame counts and reliable loudness. A common downbeat must still be verified by ear.

La luz del palier Project assumes 120 BPM in 4/4 from bar one. The report includes bars 10–15, 49–57, 63–66 and 65–73 when available. Compare 07/08 for the kit and 08/10 for the arrangement. Level changes alone do not establish vocal clarity, instrument masking or musical preference. Use isolated stems with the existing producer balance command for instrument checks.

## Local commands after standalone installation

    cd "$HOME/Library/Application Support/AstroStudio/Render Watch/engine"
    .venv/bin/python workers/audio/render_watch.py doctor
    .venv/bin/python workers/audio/render_watch.py analyse
    .venv/bin/python workers/audio/render_watch.py history
    .venv/bin/python workers/audio/render_watch.py compare 1 2
    .venv/bin/python workers/audio/render_watch.py show 2
    .venv/bin/python workers/audio/render_watch.py note 2 "Prefer the quieter verse"
    .venv/bin/python workers/audio/render_watch.py uninstall

Replace the example IDs with your own. The last command disables monitoring and retains reports and notes. To remove all local history after uninstall, move the Render Watch support folder to Trash. Source recordings remain untouched.

## Repository alternative

Choose one installation method. From a stable patched checkout run `make audio-setup`, then `npm run studio:doctor` and `npm run studio:install`. Keep the checkout and .venv in place. Other commands are `npm run studio:watch` (foreground until Ctrl-C), `npm run studio:analyse`, `npm run studio:history`, `npm run studio:show -- 2`, `npm run studio:compare -- 1 2`, `npm run studio:note -- 2 "reason"` and `npm run studio:uninstall`. npm dispatches the Python worker with no npm dependencies. Pass --root and --state consistently for custom locations.

## Optional private report handoff

Disabled by default. Only if you want measurements copied elsewhere, use `npm run studio:install -- --drop "/absolute/path/to/private/folder"` or pass --drop to the Python install command. Uninstall the current job first. The destination must already exist outside Skydive. Each scan replaces AstroStudio-metrics.json in that directory with the latest numeric summaries, generic cues and render IDs across all projects. Paths, file names, project names, personal notes, hashes and audio are omitted. Use local history to identify a project by ID. Anyone with folder access can see these measurements. Synchronisation depends on your own folder provider. Folder handoff does not authenticate to any remote service. Uninstall and reinstall without --drop to stop copying. Previous copies remain in the destination.

## Connected Audio Engineer

For a render named **Master 10.wav**, export a sibling folder **Master 10 Stems**. Use the full filename without .wav, followed by a space and Stems. Include Kick.wav, Bass.wav, Guitar.wav and Vocal.wav as available. Numeric prefixes like 01 Kick are recognised. Each pair works independently. Use identical start, duration and sample rate across the master and stems. Disable normalisation and keep relative mix levels. Export a fresh named set for each version, since a watcher cannot verify that aligned audio comes from the same performance.

Late or changed stems trigger a fresh review. A change to a stem or pair status can produce a new review ID for the same master. Consult history to compare specific versions. The dashboard highlights headroom and mono issues before dynamics and instrument checks. Shared power is measured at 35–180 Hz and 1–5 kHz. Expand each pair for listening timestamps. High overlap is a reason to audition a passage. There is no automatic EQ, artistic approval or Ableton editing.

## Optional phone access through GitHub

Local-only is the default. For a private remote summary, use a dedicated, initialised private GitHub repository per project with no unrelated content. Ensure you trust its collaborators and automations, and grant your ChatGPT GitHub connection read access. Install and authenticate GitHub CLI on the Mac. The background process must be able to run gh in /opt/homebrew/bin, /usr/local/bin or /usr/bin using your existing login.

From a patched checkout, after audio setup and uninstalling any previous job, substitute your actual destination and exact local project folder name.

    npm run studio:install -- --github OWNER/PRIVATE-REPORTS --share-project "La luz del palier Project"

For the downloaded installer, use the following from the extracted package directory instead.

    bash scripts/Render-Watch.command install --github OWNER/PRIVATE-REPORTS --share-project "La luz del palier Project"

This opts in to one project's measurement summary, generated review cues, hotspots, revision IDs and comparison deltas. The service checks repository visibility before writing AstroStudio-metrics.json on its default branch. It excludes audio, names, local paths, personal notes and source hashes. Git history retains older copies. Use one writer per destination. Unchanged reports skip network access. Check agent-error.log if the report is missing. To retry after remote deletion remove sync-receipt.txt in the local support folder. To stop sharing, uninstall and reinstall without GitHub options. Existing remote history remains.

From your phone ask “Read AstroStudio-metrics.json in OWNER/PRIVATE-REPORTS and explain the latest changes and what to listen for.” No audio is available remotely through this report. Use a local session for listening.

## Upgrade

If the previous standalone version is installed, run the uninstall command in the local commands section first. Extract the new package and run its installer. Your history is preserved. Keep the terminal open through the dependency installation. Confirm that the checked time in index.html updates after a new export before relying on the background job.

#!/bin/bash
set -eu
umask 077
cd "$(dirname "$0")/.."
app="$HOME/Library/Application Support/AstroStudio/Render Watch"
job="$HOME/Library/LaunchAgents/local.astrostudio.render-watch.plist"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [ "$(uname -s)" != Darwin ]; then echo 'This installer runs on macOS.'; exit 1; fi
case "${1:-install}" in
  report) open "$app/index.html"; exit ;;
  uninstall) exec "$app/engine/.venv/bin/python" "$app/engine/workers/audio/render_watch.py" uninstall ;;
  install) if [ "$#" -gt 0 ]; then shift; fi ;;
  *) echo 'Use install, report or uninstall.'; exit 1 ;;
esac
if [ -e "$job" ]; then echo 'Already installed. Uninstall first to change settings.'; exit 1; fi
if [ ! -d "$HOME/Documents/Skydive" ]; then echo 'Cannot access ~/Documents/Skydive. Check Documents permission.'; exit 1; fi
if ! command -v python3.12 >/dev/null; then echo 'Install Python 3.12 first, then run this command again.'; exit 1; fi
mkdir -p "$app/engine/workers/audio"
for f in render_watch.py render_page.py render_pairs.py render_sync.py render_agent.py listening.py interplay.py requirements.txt; do
  cp "workers/audio/$f" "$app/engine/workers/audio/"
done
cd "$app/engine"
python3.12 -m venv .venv
.venv/bin/python -m pip install --disable-pip-version-check -r workers/audio/requirements.txt
.venv/bin/python -m pip check
.venv/bin/python workers/audio/render_watch.py install "$@"
echo "The first report may take several minutes. Use the report command to reopen it."
for (( i=0; i<90; i++ )); do
  if [ -f "$app/index.html" ]; then open "$app/index.html"; exit 0; fi
  sleep 2
done
echo 'The first report is pending. Check the service status and Documents permission.'
.venv/bin/python workers/audio/render_watch.py doctor

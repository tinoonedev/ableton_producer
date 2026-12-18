PYTHON ?= python3
AUDIO_PYTHON := .venv/bin/python
.PHONY: help doctor test legacy audio-setup audio-test check

help:
	@echo "make doctor       Check Node, Python and the Drumforge reader"
	@echo "make audio-setup  Install pinned worker packages into .venv"
	@echo "make test         Run Node tests"
	@echo "make legacy       Verify a local saved song, if present"
	@echo "make audio-test   Verify audio imports and run worker unit tests"
	@echo "make -k check     Run all checks, continuing after failures"

doctor:
	@node -e 'console.log("Node",process.version); if (+process.versions.node.split(".")[0]<20) throw Error("Use Node 20 or newer")'
	@$(PYTHON) --version
	@node -e 'const p=require("node:path").resolve(process.env.DRUMFORGE_CORE || "../midi_drummer/drumforge-core.js"); console.log("Drumforge",p); if(require(p).TICKS_PER_QUARTER!==960) throw Error("Expected 960 PPQ. Check DRUMFORGE_CORE")'

test:
	node --test

legacy:
	@if [ -d songs/dos-cafes ]; then node studio.mjs check dos-cafes && node studio.mjs resume dos-cafes; else echo "No local songs/dos-cafes folder; skipping the saved-song check"; fi

audio-setup:
	test -x $(AUDIO_PYTHON) || $(PYTHON) -m venv .venv
	$(AUDIO_PYTHON) -m pip install -r workers/audio/requirements.txt
	$(AUDIO_PYTHON) -m pip check

audio-test:
	@test -x $(AUDIO_PYTHON) || { echo "Run make audio-setup first"; exit 1; }
	$(AUDIO_PYTHON) -c 'import numpy, scipy, pyloudnorm'
	$(AUDIO_PYTHON) -m unittest discover -s workers/audio -p 'test*.py'

check: doctor test legacy audio-test

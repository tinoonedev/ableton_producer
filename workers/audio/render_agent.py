"""User LaunchAgent lifecycle, scoped to one labelled plist."""
import os
from pathlib import Path
import plistlib
import subprocess
import sys

LABEL = 'local.astrostudio.render-watch'
AGENT = Path.home()/'Library/LaunchAgents'/f'{LABEL}.plist'
DOMAIN = f'gui/{os.getuid()}'


def launch(*args):
    return subprocess.run(['/bin/launchctl', *args], capture_output=True, text=True)


def status():
    if sys.platform != 'darwin':
        return 'macOS only'
    r = launch('print', DOMAIN+'/'+LABEL)
    if r.returncode:
        return 'not loaded'
    return [s.strip() for s in r.stdout.splitlines()
            if 'state =' in s or 'last exit code =' in s or 'runs =' in s]


def config(root, state, drop, github=None, project=None):
    worker = Path(__file__).with_name('render_watch.py').resolve()
    args = [sys.executable, str(worker), 'analyse', '--root', str(root), '--state', str(state)]
    if drop:
        args += ['--drop', str(drop)]
    if github:
        args += ['--github', github, '--share-project', project]
    return dict(Label=LABEL, ProgramArguments=args, RunAtLoad=True, StartInterval=60,
                ProcessType='Background', Nice=10, StandardErrorPath=str(state/'agent-error.log'))


def manage(action, root, state, drop, github=None, project=None):
    from subprocess import run
    if sys.platform != 'darwin':
        raise ValueError('Run the LaunchAgent installer on your Mac')
    if AGENT.is_symlink():
        raise ValueError('Unexpected LaunchAgent symlink')
    if AGENT.exists():
        previous = plistlib.loads(AGENT.read_bytes())
        if previous.get('Label')!=LABEL or not any(s.endswith('/render_watch.py')
                                                 for s in previous.get('ProgramArguments', [])):
            raise ValueError('Unrecognised existing LaunchAgent')
    if action=='uninstall':
        if AGENT.exists():
            if launch('print',DOMAIN+'/'+LABEL).returncode==0:
                result = launch('bootout', DOMAIN+'/'+LABEL)
                if result.returncode:
                    raise RuntimeError(result.stderr)
            AGENT.unlink()
        print('Monitoring disabled. Local history retained.')
        return 0
    if AGENT.exists():
        raise ValueError('Already installed. Run studio:uninstall before changing settings.')
    state.mkdir(exist_ok=True, parents=True, mode=0o700)
    job = config(root,state,drop,github,project)
    check = run([*job['ProgramArguments'][:2], 'doctor', *job['ProgramArguments'][3:]])
    if check.returncode:
        raise RuntimeError('Preflight failed. Check Documents access and dependencies.')
    AGENT.parent.mkdir(exist_ok=True, parents=True)
    with AGENT.open('xb') as f:
        plistlib.dump(job,f)
    result = launch('bootstrap', DOMAIN, str(AGENT))
    if result.returncode:
        AGENT.unlink()
        raise RuntimeError(result.stderr)
    print('Monitoring enabled. Check latest.json in', state)
    return 0

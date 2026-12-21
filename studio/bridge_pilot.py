"""Local guided operator for the eight-bar trial. No network, UI control or credit spend."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def ask(prompt):
    value = input(prompt + ' > ').strip()
    if not value:
        raise ValueError('Cancelled')
    return value


def invoke(song, action, data=None):
    cmd = ['node', 'studio.mjs', 'bridge', song, action]
    with tempfile.TemporaryDirectory() as d:
        if isinstance(data, dict):
            path = Path(d).resolve() / 'event.json'
            path.write_text(json.dumps(data))
            cmd.append(str(path))
        elif data:
            cmd.append(data)
        proc = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
        if proc.returncode:
            raise ValueError(proc.stderr.strip())
        return json.loads(proc.stdout)


def show(obj):
    print(json.dumps(obj, indent=2))


def pilot(song, action):
    if not re.fullmatch('[a-z0-9][a-z0-9_-]{0,63}', song):
        raise ValueError('Use a lowercase trial ID up to 64 characters')
    if action in ('resume', 'library'):
        return invoke(song, action)
    if action in ('init', 'preview'):
        guides = []
        for role in ['guitar', 'drums']:
            file = Path(ask('Original ' + role + ' WAV')).expanduser().absolute()
            if file.is_symlink() or not file.is_file() or file.stat().st_size > 128 * 1024 ** 2:
                raise ValueError('Expected regular WAV')
            guides.append(dict(role=role, file=str(file), rights='original',
                               sha256=hashlib.sha256(file.read_bytes()).hexdigest()))
        show(guides)
        if ask('Confirm these two original guides alone are approved for Bridge by typing YES') != 'YES':
            raise ValueError('Cancelled')
        return invoke(song, action, dict(schemaVersion=1, provider='suno-bridge', songId=song,
                      localOnly=False, approvedForUpload=True, set=song, section='verse',
                      intent='Leave room for the vocal pickup', key='Dm', feel='hypnotic',
                      bpm=110, bars=8, restTicks=960, maxCredits=30, targetRole='bass', guides=guides))
    state = invoke(song, 'resume')
    show(state)
    if action == 'pair':
        return invoke(song, action, ask('One performance audio ID to compare with its guide'))
    if action == 'analyse':
        return invoke(song, action, ','.join(ask('One to four audio IDs separated by spaces').split()))
    data = dict(parentHash=state['parentHash'])
    if action in ('sheet', 'reserve'):
        label = ask('Attempt A, B or C')
        card = invoke(song, 'sheet', label)
        if action == 'sheet':
            return card
        show(card)
        if ask('Check approved files, focus, empty track, tempo, meter and loop in Live. Type VERIFIED') != 'VERIFIED':
            raise ValueError('Stop before Generate')
        data.update(id=label, cost=int(ask('Displayed credit cost')), set=ask('Visible Set name'),
                    track=ask('Visible empty track'), bpm=float(ask('Visible BPM')), meter=ask('Meter'),
                    empty=True, focus=True, guidesVerified=True, loopStart=ask('Loop start'),
                    loopEnd=ask('Exclusive end'))
    elif action == 'receipt':
        data.update(id=ask('Attempt letter'), status=ask('returned, rejected or unknown'), note=ask('Observation'))
        if data['status'] != 'unknown':
            data['charged'] = int(ask('Actual credit charge'))
    elif action == 'bassforge':
        data.update(sourceId=ask('Corrected bass asset ID'), chords=ask('One chord per bar, separated by |'))
    elif action == 'rebuild':
        data.update(id=ask('New proposal ID'), sourceId=ask('Existing take or raw MIDI ID'))
    elif action == 'import':
        kind = ask('take, control, raw, corrected, performance or print')
        data.update(kind=kind, id=ask('New asset ID'), file=str(Path(ask('File')).expanduser().absolute()),
                    startTick=int(ask('Origin tick, expected 0')))
        if kind == 'take':
            native = input('Original WAV if importing a separate working print, otherwise Enter > ').strip()
            if native:
                data['nativeFile'] = str(Path(native).expanduser().absolute())
        if kind != 'control':
            data['sourceId'] = ask('Attempt letter for take, otherwise parent asset ID')
        if kind in ('control', 'performance', 'print'):
            data['patch'] = ask('Patch and mapping')
        if kind in ('take', 'print', 'control'):
            data['tailFrames'] = int(ask('Declared tail in frames, usually 0'))
        if kind in ('corrected', 'performance'):
            data.update(editStart=int(ask('First editable tick, usually 0')),
                        editEnd=int(ask('Exclusive end tick, usually 30720')))
    elif action == 'audition':
        data.update(ids=ask('Two to four asset IDs separated by spaces').split())
    elif action == 'decide':
        data.update(round=state['round'], choice=int(ask('Choice number, 0 for none')),
                    actor=ask('artist or simulation'), minutes=int(ask('Editing minutes')),
                    reason=ask('Why?'), startTick=int(ask('First tick, usually 0')),
                    endTickExclusive=int(ask('Exclusive end tick, usually 30720')))
    elif action == 'restore':
        data.update(decisionRevision=ask('Prior artist decision revision'))
    elif action == 'verify':
        data.update(result=ask('dry-run, reopen, forge or blocked'), note=ask('Observed outcome'))
    else:
        raise ValueError('Unknown action')
    return invoke(song, action, data)


if __name__ == '__main__':
    try:
        if len(sys.argv) != 3:
            raise ValueError('Use python3 studio/bridge_pilot.py TRIAL ACTION')
        show(pilot(*sys.argv[1:]))
    except (ValueError, OSError, EOFError, KeyError, KeyboardInterrupt) as error:
        sys.exit('Stopped. Check resume before repeating. ' + str(error))

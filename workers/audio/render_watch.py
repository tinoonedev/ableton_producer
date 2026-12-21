"""Local, read-only Ableton master inbox. Private report sync is opt-in."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import sqlite3
import sys
import struct
import tempfile
import time
import fcntl

import numpy as np
import pyloudnorm as pyln
from render_page import page
from render_pairs import snapshot, screen, change, advice
from listening import analyse, compare, decode, rms, db

HOME = Path.home()
STATE = HOME / 'Library/Application Support/AstroStudio/Render Watch'
ROOT = HOME / 'Documents/Skydive'
LIMIT = 256 * 1024**2
FOLDERS = {'renders', 'exports', 'masters', 'mixdowns', 'bounces'}
MASTER = re.compile(r'(?i)(?<![a-z])(master|final|mix|mixdown|studio|bounce|render|live room)(?![a-z])')
FOCUS = [(10, 15), (49, 57), (63, 66), (65, 73)]


def dump(obj):
    return json.dumps(obj, ensure_ascii=False, allow_nan=False, indent=2)


def publish(path, obj):
    with tempfile.NamedTemporaryFile('w', dir=path.parent, delete=False, encoding='utf8') as f:
        try:
            f.write((obj if isinstance(obj,str) else dump(obj)) + '\n')
            f.flush()
            os.replace(f.name, path)
        finally:
            Path(f.name).unlink(missing_ok=True)


def inventory(root):
    # Only top-level Ableton projects and their immediate master export folders.
    for project in root.iterdir():
        if project.is_symlink() or project.name.startswith('.') or not project.is_dir():
            continue
        if not project.name.lower().endswith(' project') and not any(project.glob('*.als')):
            continue
        for folder in [project] + [d for d in project.iterdir() if d.name.lower() in FOLDERS
                                   and not d.is_symlink() and d.is_dir()]:
            for p in folder.iterdir():
                if p.name.startswith('.') or p.suffix.lower() != '.wav' or p.is_symlink():
                    continue
                if (folder != project or MASTER.search(p.stem)) and p.is_file():
                    yield p


def signature(p):
    s = p.lstat()
    if p.is_symlink() or not p.is_file():
        raise ValueError('Expected a regular render')
    return (s.st_mtime_ns, s.st_ctime_ns, s.st_size, s.st_ino)


def measure(data, project):
    # Live may include proprietary metadata chunks. Keep structural warnings fatal.
    report = analyse(data, allow_metadata=True)
    rate, x = decode(data, allow_metadata=True)
    report['seconds'] = len(x)/rate
    meter = pyln.Meter(rate)
    def loudness(segment):
        if len(segment) < rate*.4 or not np.any(segment):
            return None
        v = meter.integrated_loudness(segment)
        return float(v) if np.isfinite(v) else None
    report['windows'] = [
        {'startSec': i//rate, 'lufs3s': loudness(x[i:i+3*rate])}
        for i in range(0, len(x)-3*rate+1, 3*rate)]
    if project.casefold() == 'la luz del palier project':
        report['clock'] = 'Assumes 120 BPM, 4/4, export from 1.1.1'
        report['focus'] = {}
        for first, last in FOCUS:
            if len(x) >= last*2*rate:
                section = x[(first-1)*2*rate:last*2*rate]
                report['focus'][f'{first}-{last}'] = dict(lufs=loudness(section),
                                                          rmsDbfs=db(rms(section)))
    return report


def difference(old, new):
    def delta(a, b):
        return None if a is None or b is None else round(b-a, 3)
    keys = ('integratedLufs', 'estimatedPeakDbtp', 'crestDb', 'monoChangeDb', 'correlation')
    result = {k: delta(old[k], new[k]) for k in keys}
    try:
        result['match'] = compare([old, new])
    except ValueError as e:
        result['unmatched'] = str(e)
        return result
    result['sharedDeltaPoints'] = change(old,new)
    result['focusDeltaLu'] = {k: delta(old['focus'][k]['lufs'], v['lufs'])
                              for k, v in new.get('focus', {}).items() if k in old.get('focus', {})}
    return result


def connect(state):
    state.mkdir(mode=0o700, parents=True, exist_ok=True)
    con = sqlite3.connect(state/'history.sqlite', timeout=30)
    con.executescript("""
    CREATE TABLE IF NOT EXISTS renders(
        id INTEGER PRIMARY KEY, project TEXT, path TEXT, stamp INTEGER, digest TEXT, report TEXT);
    CREATE INDEX IF NOT EXISTS project_time ON renders(project,stamp,id);
    CREATE TABLE IF NOT EXISTS seen(path TEXT PRIMARY KEY, signature TEXT, error TEXT);
    CREATE TABLE IF NOT EXISTS notes(id INTEGER, note TEXT, created DEFAULT CURRENT_TIMESTAMP);
    """)
    return con


def row(con, rid):
    rec = con.execute('SELECT project,path,report FROM renders WHERE id=?', (rid,)).fetchone()
    if rec is None:
        raise ValueError('Unknown render ID')
    return dict(id=rid, project=rec[0], path=rec[1], metrics=json.loads(rec[2]),
                notes=[v[0] for v in con.execute('SELECT note FROM notes WHERE id=?', (rid,))])


def pair(con, a, b):
    left, right = row(con, a), row(con, b)
    if left['project'] != right['project'] or a == b:
        raise ValueError('Choose two different renders of one project')
    return dict(previous=a, current=b, delta=difference(left['metrics'], right['metrics']))


def index(con):
    rows = con.execute('SELECT project,id FROM renders ORDER BY stamp,id')
    projects = {}
    for project, rid in rows:
        projects.setdefault(project, []).append(rid)
    result = []
    for project, ids in projects.items():
        latest = row(con, ids[-1])
        latest['history'] = ids
        if len(ids)>1:
            latest['comparison'] = pair(con, *ids[-2:])
        latest['priorities'] = advice(latest['metrics'],latest.get('comparison',{}).get('delta',{}))
        result.append(latest)
    return result


def scan(con, root, state, settle=8):
    pending, skipped, added = [], [], []
    for p in inventory(root):
        try:
            sig = snapshot(p, signature)
            cached = con.execute('SELECT signature FROM seen WHERE path=?', (str(p),)).fetchone()
            if cached != (dump(sig),):
                pending.append((sig, p))
        except FileNotFoundError:
            continue
    if pending:
        time.sleep(settle)
    for sig, p in sorted(pending):
        path, project = str(p), p.relative_to(root).parts[0]
        error = None
        try:
            if snapshot(p, signature) != sig:
                skipped.append(path)
                continue
            if sig[0][2] > LIMIT:
                raise ValueError('Over 256 MiB')
            with os.fdopen(os.open(p, os.O_RDONLY | os.O_NOFOLLOW), 'rb') as f:
                data = f.read(LIMIT+1)
            if len(data) != sig[0][2]:
                skipped.append(path)
                continue
            report = measure(data, project)
            del data
            screen(p, report, LIMIT)
            encoded = dump(report)
        except OSError:
            skipped.append(path)
            continue
        except (ValueError, Warning, EOFError, OverflowError, FloatingPointError,
                struct.error, IndexError, ZeroDivisionError, NotImplementedError) as exc:
            error = str(exc) or type(exc).__name__
        try:
            if snapshot(p, signature) != sig:
                skipped.append(path)
                continue
        except OSError:
            skipped.append(path)
            continue
        with con:
            con.execute('INSERT OR REPLACE INTO seen VALUES(?,?,?)', (path, dump(sig), error))
            if error is None:
                digest = report['sha256']
                last = con.execute('SELECT digest,report FROM renders WHERE path=? ORDER BY id DESC LIMIT 1',
                                   (path,)).fetchone()
                if last is None or last[0] != digest or any(
                        json.loads(last[1]).get(k,{}) != report[k] for k in ('stemHashes','pairs')):
                    cur = con.execute('INSERT INTO renders(project,path,stamp,digest,report) VALUES(?,?,?,?,?)',
                                      (project, path, sig[0][0], digest, encoded))
                    added.append(cur.lastrowid)
    errors = {p: e for p, e in con.execute('SELECT path,error FROM seen WHERE error IS NOT NULL')
              if Path(p).exists()}
    result = dict(added=added, retry=skipped, errors=errors)
    report = dict(checked=int(time.time()), projects=index(con), **result)
    publish(state/'latest.json', report)
    publish(state/'index.html', page(report))
    return result


def summary(con, project=None):
    # An optional drop folder receives only measurements. Exclude paths, names, hashes and notes.
    fields = ('integratedLufs', 'estimatedPeakDbtp', 'overSamples', 'crestDb',
              'correlation', 'monoChangeDb', 'bandsPct', 'cues', 'focus', 'seconds', 'pairs')
    return [dict(id=r['id'], priorities=r['priorities'], history=r['history'], comparison=r.get('comparison'),
                 metrics={k: r['metrics'][k] for k in fields if k in r['metrics']})
            for r in index(con) if project is None or r['project']==project]


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=['watch','analyse','history','note','compare','doctor',
                                           'install','uninstall','show'])
    parser.add_argument('values', nargs='*')
    parser.add_argument('--root', type=Path, default=ROOT)
    parser.add_argument('--state', type=Path, default=STATE)
    parser.add_argument('--drop', type=Path, help='Explicit private summary output directory')
    parser.add_argument('--github',help='Private report repository owner/name')
    parser.add_argument('--share-project',help='Exact local project directory name')
    args = parser.parse_args()
    if args.github is not None or args.share_project is not None:
        from render_sync import validate, sync
        validate(args.github or '',args.share_project)
    root, state = args.root.expanduser().resolve(), args.state.expanduser().resolve()
    action, values = args.action, args.values
    if state.is_relative_to(root):
        parser.error('Keep local history outside Skydive')
    if args.drop:
        args.drop = args.drop.expanduser().resolve(strict=True)
        if not args.drop.is_dir() or args.drop.is_relative_to(root):
            parser.error('Use an existing output directory outside Skydive')
    if action in ('install', 'uninstall'):
        from render_agent import manage
        return manage(action, root, state, args.drop, args.github, args.share_project)
    if action in ('doctor','watch','analyse') and not root.is_dir():
        raise ValueError(f'Cannot access Skydive at {root}')
    con = connect(state)
    if action == 'doctor':
        from render_agent import status
        print(dump(dict(root=str(root), state=str(state), candidates=len(list(inventory(root))),
                        agent=status(), renders=con.execute('SELECT count(*) FROM renders').fetchone()[0])))
    elif action == 'history':
        print(dump([dict(id=i, file=p, lufs=json.loads(r)['integratedLufs'], notes=row(con,i)['notes'])
                    for i,p,r in con.execute('SELECT id,path,report FROM renders ORDER BY stamp,id')]))
    elif action == 'compare':
        if len(values)!=2:
            parser.error('Supply previous and current IDs from history')
        print(dump(pair(con, int(values[0]), int(values[1]))))
    elif action in ('note','show'):
        if len(values)!=(2 if action=='note' else 1):
            parser.error('Supply a render ID and quote the note if adding one')
        rid = int(values[0])
        row(con, rid)
        if action=='note':
            with con:
                con.execute('INSERT INTO notes(id,note) VALUES(?,?)', (rid, values[1]))
        print(dump(row(con, rid)))
    else:
        while True:
            with (state/'scan.lock').open('a') as lock:
                fcntl.flock(lock, fcntl.LOCK_EX)
                result = scan(con, root, state)
                if args.drop:
                    publish(args.drop/'AstroStudio-metrics.json', summary(con))
                if args.github:
                    reports=summary(con,args.share_project)
                    chosen = root / args.share_project
                    blocked = any(Path(p).is_relative_to(chosen)
                                  for p in [*result['retry'], *result['errors']])
                    receipt = state/'sync-receipt.txt'
                    key = hashlib.sha256(dump([args.github,args.share_project,reports]).encode()).hexdigest()
                    if blocked or not reports or not chosen.is_dir() or chosen.is_symlink():
                        result['sync']='waiting for selected project'
                    elif receipt.exists() and receipt.read_text().strip() == key:
                        result['sync']='unchanged'
                    else:
                        try:
                            result['sync']=sync(args.github,args.share_project,reports[0])
                            publish(receipt,key)
                        except (OSError,RuntimeError,ValueError) as exc:
                            if action=='analyse':
                                raise
                            print(str(exc),file=sys.stderr,flush=True)
            if action=='analyse' or result['added'] or result['errors'] or result['retry']:
                print(dump(result), flush=True)
            if action=='analyse':
                return int(bool(result['errors'] or result['retry']))
            time.sleep(30)
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (OSError, ValueError, sqlite3.Error, RuntimeError) as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(1)

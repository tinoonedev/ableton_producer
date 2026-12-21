"""Local production tools. Run via .venv/bin/python workers/audio/producer.py --help."""
import argparse
from contextlib import closing
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from dashboard import page, hub
import pocket
import room
from ensemble import arrange, probes
from mixdesk import album, pair_trial
from rebuild import rebuild
from studio_memory import connect, remember, recall, scan, annotate, search, direction_hints

ROOT = Path(__file__).resolve().parents[2]


def read(name):
    path = Path(name).expanduser()
    if path.is_symlink() or not path.is_file() or path.stat().st_size > 128*1024**2:
        raise ValueError('Use a regular file of at most 128 MiB')
    return path.read_bytes()


def get(name):
    return json.loads(read(name))


def save(dest,kind,files,report):
    # Reserve a new folder exclusively. An interrupted pack lacks the final index.
    dest = Path(dest).expanduser().absolute()
    if '..' in dest.parts or any(p.is_symlink() or (p/'.git').exists() for p in [dest,*dest.parents]):
        raise ValueError('Choose a new private output folder outside Git and symlinks')
    if any(not re.fullmatch('[a-z0-9A-Z_-]+[.](wav|mid|json)',name) for name in files):
        raise ValueError('Unsafe output filename')
    report['files'] = {name:hashlib.sha256(data).hexdigest() for name,data in files.items()}
    body = page(kind,report,files)
    manifest = json.dumps(report,allow_nan=False,indent=2)
    dest.mkdir(mode=0o700,parents=True,exist_ok=False)
    for name,data in list(files.items())+[('report.json',manifest.encode()),('index.html',body.encode())]:
        with (dest/name).open('xb') as f:
            f.write(data)
    return dict(folder=str(dest), open=str(dest/'index.html'), assets=len(files))


def bridge_parts(song):
    result = subprocess.run(['node','studio.mjs','bridge',song,'library'],cwd=ROOT,check=True,
                            text=True,capture_output=True,timeout=60)
    return json.loads(result.stdout)


def run(args):
    cmd = args.command
    files = {}
    if cmd == 'hub':
        return hub(args.folder)
    if cmd == 'pocket':
        files,report = pocket.build(args.take)
    elif cmd == 'compare':
        files,report = room.audition(args.stems,args.bpm,args.span or [(10,15),(63,66)])
    elif cmd == 'room':
        files,report = room.room(args.stems,args.bpm,*args.span,args.oh_db,args.room_db)
    elif cmd == 'balance':
        files,report = room.balance(args.stems,args.bpm,*args.span)
    elif cmd == 'probe':
        files,report = probes()
    elif cmd == 'rebuild':
        files,report = rebuild(read(args.source),args.role,args.bpm,args.bars,args.rest,
                               get(args.mapping) if args.mapping else None,args.tail)
    elif cmd == 'mix':
        inputs = [read(x) for x in args.stems]
        files,report = pair_trial(*inputs,args.profile,args.cut,args.q)
        report['sourceHashes'] = [hashlib.sha256(b).hexdigest() for b in inputs]
    elif cmd == 'album':
        report = album(args.tracks,read)
    elif cmd == 'arrange':
        plan = get(args.plan)
        base = Path(args.plan).expanduser().resolve().parent
        files,report = arrange(plan,lambda p:read(base/p))
        report['plan'] = plan
        if args.song:
            with closing(connect(args.home)) as db:
                report['guidance'] = recall(db,args.song,args.genre)['guidance']
                for section in report['timeline']:
                    section['hints'] = direction_hints(report['guidance'],section['section'])
    else:
        with closing(connect(args.home)) as db:
            if cmd == 'remember':
                return remember(db,get(args.event))
            if cmd == 'recall':
                return recall(db,args.song,args.genre)
            if cmd == 'scan':
                return scan(db,args.folder)
            if cmd == 'annotate':
                return annotate(db,get(args.profile))
            if cmd == 'search':
                return search(db,args.query)
            if cmd == 'adopt':
                parts = bridge_parts(args.trial)
                if not parts:
                    raise ValueError('No selected artist performance')
                part = parts[0]
                decision = part['decision']
                return remember(db,dict(actor=decision['actor'],song=part['song'],role=part['role'],
                       section=part['section'],idea=args.idea,reason=decision['reason'],vote='keep',
                       revision=decision['decisionRevision'],evidence=part))
            report = recall(db,args.song,args.genre)
            report['patches'] = search(db,args.query)
            report['parts'] = [part for trial in args.trials for part in bridge_parts(trial)]
    return save(args.out,cmd,files,report)


def parser():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--home', default=str(Path.home()/'.astrostudio'/'producer'))
    subs = p.add_subparsers(dest='command',required=True)
    for cmd in ['hub','pocket','room','balance','compare','probe','arrange','rebuild','mix','album','remember','recall','scan','annotate','search','library','adopt']:
        sub = subs.add_parser(cmd)
        if cmd in ('pocket','room','balance','compare','probe','arrange','rebuild','mix','album','library'):
            sub.add_argument('--out',required=True)
        if cmd in ('arrange','recall','library'):
            sub.add_argument('--song',required=cmd!='arrange')
            sub.add_argument('--genre',default='')
        if cmd == 'pocket':
            sub.add_argument('take',choices=pocket.TAKES)
        if cmd in ('compare','balance','room'):
            sub.add_argument('stems',nargs={'compare':2,'balance':4,'room':3}[cmd])
            sub.add_argument('--bpm',type=float,default=120)
            sub.add_argument('--span',type=int,nargs=2,action='append' if cmd=='compare' else 'store',
                             required=cmd!='compare',metavar=('FIRST','LAST'))
            if cmd=='room':
                sub.add_argument('--oh-db',type=float,default=-6)
                sub.add_argument('--room-db',type=float,default=-12)
        if cmd == 'hub':
            sub.add_argument('folder')
        elif cmd == 'arrange':
            sub.add_argument('plan')
        elif cmd == 'rebuild':
            sub.add_argument('role',choices=['drums','bass'])
            sub.add_argument('source')
            sub.add_argument('--bpm',type=float,required=True)
            sub.add_argument('--bars',type=int,required=True)
            sub.add_argument('--rest',type=int,default=0,help='Final rest length in ticks at 960 PPQ')
            sub.add_argument('--tail',type=int,default=0,help='WAV release tail in frames')
            sub.add_argument('--mapping')
        elif cmd == 'mix':
            sub.add_argument('profile',choices=['kick-bass','drums-bass','guitar-vocal'])
            sub.add_argument('stems',nargs=2)
            sub.add_argument('--cut',type=float,default=-2)
            sub.add_argument('--q',type=float,default=1.2)
        elif cmd == 'album':
            sub.add_argument('tracks',nargs='+')
        elif cmd == 'library':
            sub.add_argument('--query',default='')
            sub.add_argument('--trials',nargs='*',default=[])
        elif cmd == 'adopt':
            sub.add_argument('trial')
            sub.add_argument('idea')
        elif cmd in ('remember','scan','annotate','search'):
            sub.add_argument(dict(remember='event',scan='folder',annotate='profile',search='query')[cmd])
    return p


if __name__ == '__main__':
    os.umask(0o077)
    try:
        print(json.dumps(run(parser().parse_args()),indent=2,allow_nan=False))
    except Exception as exc:
        sys.exit(f'Producer stopped: {exc}')

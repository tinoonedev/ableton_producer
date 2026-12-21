"""Local preflight. Run from the repository root. No Live edits or cloud calls."""
from pathlib import Path
import argparse, csv, hashlib, json, os, platform, subprocess, sys, tempfile

def check(repo, folder, libraries):
    if not (repo/'workers/audio/producer.py').is_file() or not (repo/'studio/bridge.mjs').is_file():
        raise SystemExit('Run this command from the synced ableton_producer checkout.')
    out=Path(tempfile.mkdtemp(prefix='AstroStudio-check-',dir=str(folder)))
    def run(cmd,name):
        try:
            with (out/(name+'.txt')).open('x') as log:
                status=subprocess.run(cmd,cwd=repo,stdout=log,stderr=subprocess.STDOUT).returncode
            return 'passed' if status==0 else f'failed ({status})'
        except OSError as e:
            return str(e)
    results={'host':platform.system(),'output':str(out)}
    results['repo']=run(['git','rev-parse','HEAD'],'commit')
    results['branch']=run(['git','status','--short','--branch'],'branch')
    results['doctor']=run(['make','doctor'],'doctor')
    results['suite']=run(['make','-k','check'],'suite')
    results['saved-song']= (repo/'songs/dos-cafes').is_dir()
    if (out/'suite.txt').exists():
        results['suite-summary']=[s for s in (out/'suite.txt').read_text(errors='replace').splitlines() if s.startswith(('ℹ','Ran ','OK','FAILED','# pass','# fail','# skipped')) or 'SKIP' in s]
    rows=[]; roots=[]; errors=[]
    for path in libraries:
        if path.is_dir(): roots.append(path.resolve())
        else: errors.append('Missing '+str(path))
    seen=set()
    for root in dict.fromkeys(roots):
        for parent,_,files in os.walk(root,followlinks=False,onerror=lambda e:errors.append(str(e))):
            for f in files:
                p=Path(parent)/f
                if p.suffix.lower() not in {'.nki','.nkm','.nksf','.nksr','.nksn','.adg','.adv','.component','.vst3'} or p in seen:continue
                seen.add(p)
                rows.append((str(root),p.suffix.lower(),p.stem,str(p)))
    with (out/'Inventory.csv').open('x',newline='') as f:
        w=csv.writer(f);w.writerow(['Library','Type','Patch','Path'])
        for row in sorted(rows):w.writerow(["'"+s if s.startswith(('=','+','-','@')) else s for s in row])
    results['preset-count']=len(rows)
    results['core-nki']={key:sum(1 for row in rows if row[1]=='.nki' and key.casefold() in row[-1].casefold()) for key in ['Prime Bass','Abbey Road 70s','Vintage Organs']}
    results['access-notes']=errors
    results['installed-apps']=[p.name for p in Path('/Applications').glob('*.app') if any(s in p.name.lower() for s in ('ableton','suno','chatgpt','kontakt'))]
    project=Path.home()/'Documents/Skydive/La luz del palier Project'
    results['05 Kontakt AB present']=(project/'La luz del palier - 05 Kontakt AB.als').is_file()
    originals=project/'Bridge Sources'
    hashes={}
    if originals.is_dir():
        for src in sorted(originals.rglob('*')):
            if src.is_symlink() or not src.is_file() or src.suffix.lower()!='.wav':continue
            h=hashlib.sha256()
            with src.open('rb') as f:
                for chunk in iter(lambda:f.read(1048576),b''):h.update(chunk)
            hashes[str(src.relative_to(originals))]=h.hexdigest()
    results['original-wav-count']=len(hashes)
    (out/'original-hashes.json').write_text(json.dumps(hashes,indent=2))
    results['listening']='Pending. No playback, generation, upload or approval.'
    (out/'Summary.json').write_text(json.dumps(results,indent=2))
    print(json.dumps(results,indent=2))
    return int(any(results[k]!='passed' for k in ('doctor','suite')))

if __name__=='__main__':
    os.umask(0o077)
    arg=argparse.ArgumentParser()
    arg.add_argument('--library',type=Path,action='append')
    settings=arg.parse_args()
    dest=Path.home()/'Music/AstroStudio'
    dest.mkdir(parents=True,exist_ok=True)
    roots=settings.library or [p for p in Path('/Users/Shared').glob('* Library') if p.is_dir()]
    if not settings.library:
        roots += [Path.home()/'Documents/Native Instruments/User Content',Path.home()/'Music/Ableton/User Library/Presets']
    sys.exit(check(Path.cwd(),dest,roots))

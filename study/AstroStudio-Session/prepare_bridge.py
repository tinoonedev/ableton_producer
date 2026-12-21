"""Create a local AstroStudio request only. Does not open or submit to Suno."""
from pathlib import Path
import argparse,hashlib,json,subprocess,tempfile,os
os.umask(0o077)
p=argparse.ArgumentParser()
p.add_argument('guitar',type=Path)
p.add_argument('drums',type=Path)
p.add_argument('--approved-original-guides',action='store_true',required=True)
p.add_argument('--init',action='store_true')
a=p.parse_args()
if not Path('studio.mjs').is_file():
    p.error('Run from the repository root')
roles=[]
for role,f in [('guitar',a.guitar),('drums',a.drums)]:
    if not f.is_file() or f.is_symlink() or f.stat().st_size>128*1024*1024:
        p.error('Use regular, separate guide WAVs')
    roles.append(dict(role=role,file=str(f.resolve()),rights='original',sha256=hashlib.sha256(f.read_bytes()).hexdigest()))
if roles[0]['sha256']==roles[1]['sha256']:
    p.error('The two guides are identical')
name='otro-lado-a01'
base='Dry isolated electric bass DI, 104 BPM, two passes of Em9 Em9 Cmaj7 Am7. Leave the final beat empty. No added instruments, reverb, delay, bus processing or mastering. '
request=dict(schemaVersion=1,provider='suno-bridge',songId=name,set=name,section='verse1',localOnly=False,approvedForUpload=True,
    intent='Let the bass answer the guitar at the end of bar four.',key='Em',feel='hypnotic',bpm=104,bars=8,restTicks=960,
    maxCredits=10,targetRole='bass',guides=roles,prompts=[base+part for part in [
    'Fingerstyle. Lock to the kick. Play one brief melodic answer at the end of bar four and vary it in bar eight.',
    'Hold the roots and leave the upper guitar exposed.',
    'Use short muted notes and wait until beat two for the first entry.']])
with tempfile.TemporaryDirectory() as d:
    f=Path(d).resolve()/'brief.json'
    f.write_text(json.dumps(request))
    subprocess.run(['node','studio.mjs','bridge',name,'init' if a.init else 'preview',str(f)],check=True)

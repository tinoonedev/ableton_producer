"""Portable, offline review pages. Render all metadata as text."""
from html import escape
import json


def table(headers, rows):
    def line(values, tag):
        return '<tr>'+''.join(f'<{tag}>{escape(str(v))}</{tag}>' for v in values)+'</tr>'
    return '<div class="scroll"><table><thead>'+line(headers,'th')+'</thead><tbody>'+''.join(
        line(row,'td') for row in rows)+'</tbody></table></div>'


def page(kind, report, names):
    title = dict(pocket='Rhythm proposals', compare='Blind listening', room='Room return', balance='Stem balance',
                 probe='Patch calibration',arrange='Band arrangement', rebuild='Performance reconstruction', mix='Matched comparison',
                 album='Album sequence', library='Studio library')[kind]
    html = ['''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
*{box-sizing:border-box}body{margin:auto;max-width:1060px;padding:5vh 5vw;color:#182e31;background:#faf7f0;font:16px/1.55 system-ui}
header{border-top:5px solid #153f40;padding-top:1em;color:#236356;letter-spacing:.13em;font-size:.8em;font-weight:bold}
h1{font:normal clamp(2em,6vw,3.4em)/1.1 Georgia;margin:.5em 0}h2{font-size:1.24em;margin-top:1.65em}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{text-align:left;border-bottom:1px solid #d3d6cb;padding:10px;vertical-align:top}th{background:#e5eee6}
.scroll{overflow:auto}a{color:#075e5a}button,input{font:inherit;border:1px solid #abc2b7;border-radius:.35em;padding:.55em .9em}
button{cursor:pointer;background:#155653;color:white}button[aria-pressed=true]{background:#a03f18}
audio{display:block;margin:1em 0;width:100%}.files{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:.6em}
.files a{border:1px solid #d5dbd1;background:white;padding:.7em;overflow-wrap:anywhere}.files a[hidden]{display:none}
pre{white-space:pre-wrap;overflow-wrap:anywhere}summary{cursor:pointer}meter{width:100px}footer{margin-top:3em;border-top:1px solid #bdc8bf;padding-top:1em}
</style>''', '<title>'+title+'</title><body><header>ASTROSTUDIO &nbsp; / &nbsp; LOCAL SESSION</header><h1>'+title+'</h1>']
    r = report
    if kind == 'pocket':
        html.append(f'<p>{r["arrangement"]} · 104 BPM · 96 bars · 4/4</p>')
        html.append(table(['Shank substitutions','New ghost notes','Kick-linked bass attacks'],
                          [[r['hatChanges'], r['ghostNotes'], f"{r['linked']} / {r['bassNotes']}"]]))
        html.append('<p>Use Kit.mid on the verified Abbey Road default map. Choose Bass.mid for sounding pitch '
                    'or Prime-candidate.mid after checking the +24 mapping. Play only one bass. Keep other parts unchanged.</p>')
    elif kind == 'balance':
        html.append('<p>Four dry stems at original levels. The sum excludes returns and master processing.</p>')
        html.append(table(['Source','LUFS','Peak estimate','Mono change'],[
            [key, f"{v['integratedLufs']:.2f}" if v['integratedLufs'] is not None else '—',
             round(v['estimatedPeakDbtp'],2),round(v['monoChangeDb'],2) if v['monoChangeDb'] is not None else 'null']
            for key,v in list(r['stems'].items())+[('Sum',r['bus'])]]))
        for key,check in r['checks'].items():
            html.append(f'<h2>{key}</h2><p>Check shared energy in context before making EQ changes.</p>')
            html.append(table(['Bar','Seconds into excerpt','Hz','Overlap %'],[
                [s['bar'],round(s['seconds'],3),round(s['hz'],1),round(s['overlapPct'],1)] for s in check['hotspots']]))
            if check['timing']:
                t = check['timing']
                html.append(f'<p>{t["matched"]} paired attacks. Median bass delay in ms: {t["medianMs"] if t["medianMs"] is not None else "insufficient pairs"}.</p>')
    elif kind in ('compare','room'):
        html.append('<p>One version order across all passages. Switch at the same playback position. '
                    'Choose before opening the reveal. Changes in the full mix can affect your decision.</p>')
        for t in r['trials']:
            a,b = t['versions']
            html.append(f"""<section data-a="{a}" data-b="{b}"><h2>Bars {t['start']}–{t['stop']}</h2>
            <p>Level difference {t['deltaLu']:.2f} LU</p><button disabled>Switch version</button>
            <strong>Version 1</strong><audio controls loop preload="metadata"></audio>
            <label>Preference <select><option>Undecided</option><option>1</option><option>2</option><option>Neither</option></select></label>
            <input aria-label="Listening note" placeholder="What changed?"></section>""")
        key = 'Close + overheads' if kind=='room' else 'First source'
        html.append(f'<p><button id="save">Download notes</button></p><details><summary>Reveal order</summary>'
                    f'<p>{key} is version {r["order"].index(0)+1}.</p></details>')
        html.append("""<script>
const groups=[...document.querySelectorAll('section')];
groups.forEach(group=>{
 const audio=group.querySelector('audio'), button=group.querySelector('button');
 let n=0;
 function load(at,playing){
   button.disabled=true;
   audio.onloadedmetadata=()=>{audio.currentTime=Math.min(at,audio.duration);button.disabled=false;
     if(playing)audio.play().catch(()=>{});};
   audio.src=n?group.dataset.b:group.dataset.a;
   group.querySelector('strong').textContent='Version '+(n+1);
 }
 audio.onplay=()=>groups.forEach(g=>{if(g!==group)g.querySelector('audio').pause()});
 button.onclick=()=>{n=1-n;load(audio.currentTime,!audio.paused)};
 load(0,false);
});
document.querySelector('#save').onclick=()=>{
 const notes=groups.map(g=>({bars:g.querySelector('h2').textContent,choice:g.querySelector('select').value,
 note:g.querySelector('input').value,files:[g.dataset.a,g.dataset.b]}));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(notes,null,2)],{type:'application/json'}));
 a.download='Listening-notes.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
};
</script>""")
    elif kind == 'probe':
        html.append('<p>Import each test clip separately at 90 BPM. Solo the destination. '
                    'Record the sounding note or drum hit at each velocity. Check pitch, '
                    'choke, release, routing and the first event after a mid-song start. '
                    'These are input notes for calibration only.</p>')
        html.append(table(['Role','Input note','Velocity','Tick'],[(e['role'],e['key'],e['velocity'],e['startTick']) for e in r['events']]))
    elif kind == 'arrange':
        html.append(f'<p>{r["bars"]} bars · {r["bpm"]} BPM · 4/4 · 960 PPQ</p>')
        html.append('<p>Choose tight for kick-led bass, hold for sustained notes or answer for a delayed response. '
                    'Import the three matching song files together at 1.1.1. Section clips start at their own first beat.</p>')
        html.append(table(['Section','Bar','Length','Energy / 100','Intent','Locked','Try first'],
                          [(s['section'],s['startBar'],s['bars'],s['energy'],s['intent'],', '.join(s['locked']),s.get('hints',{}).get('first') or '—') for s in r['timeline']]))
        if r.get('guidance'):
            html.append('<h2>Artist guidance</h2>'+table(['Role','Idea','Vote','Reason'],[
                [e['role'],e['idea'],e['vote'],e['reason']] for e in r['guidance']]))
    elif kind == 'rebuild':
        label = 'Estimated from audio' if r['estimated'] else 'From source MIDI'
        html.append(f'<p>{label} · {r["role"]} · {r["noteCount"]} notes · {r["bpm"]} BPM</p>')
        html.append('<p>Audition corrected.mid against the source before recording a part. Check slides, releases, '
                    'octaves and weak attacks. Use mapped.mid only with the named, calibrated instrument.</p>')
        html.append(table(['Tick','Change or check','Note'],r['edits']+r['review']))
    elif kind == 'album':
        html.append(f'<p>{len(r["tracks"])} songs · {r["seconds"]/60:.1f} min · median {r["medianLufs"]:.1f} LUFS</p>')
        html.append(table(['Track','LUFS','Peak estimate','Change from previous','Listening check'],[
            [v['title'],round(v['integratedLufs'],1),round(v['estimatedPeakDbtp'],1),
             f"{v['transitionLu']:+.1f} LU" if i else '—',' '.join(v['advice'])] for i,v in enumerate(r['tracks'])]))
    elif kind == 'mix':
        html.append('''<p>Start at a comfortable level. Listen to the same passage on both versions before revealing the change.</p>
<button id="swap" disabled>Switch version</button> <strong id="which">Version 1</strong>
<audio id="player" controls loop preload="auto"></audio>
<p id="status" role="status"></p><details><summary>Reveal settings</summary><p id="key"></p>
<script>
const player=document.querySelector('#player'), swap=document.querySelector('#swap');
const order=crypto.getRandomValues(new Uint8Array(1))[0]%2 ? ['B','A']:['A','B'];
let index=0;
function loadVersion(time,play){
  swap.disabled=true;
  player.onloadedmetadata=()=>{
    player.currentTime=Math.min(time,player.duration);
    swap.disabled=false;
    if(play) player.play().catch(()=>document.querySelector('#status').textContent='Press play to resume.');
  };
  player.onerror=()=>document.querySelector('#status').textContent='Keep both WAV files beside this page and open the extracted folder.';
  player.src=order[index]+'.wav';
  document.querySelector('#which').textContent='Version '+(index+1);
}
swap.onclick=()=>{index=1-index;loadVersion(player.currentTime,!player.paused)};
document.querySelector('#key').textContent='Original pair is version '+(order.indexOf('A')+1)+'.';
loadVersion(0,false);
</script>''')
        html.append(f'<p>Stem {r["changedStem"]} · {r["bellHz"]:.1f} Hz · {r["gainDb"]} dB · Q {r["q"]}. '
                    'The other stem is unchanged before common playback trim.</p></details>')
        html.append('<p>These are two-stem auditions. Check any proposed EQ in the full song.</p>')
    else:
        html.append(table(['Scope','Role','Idea','Vote','Reason'],[
            [e['scope'],e['role'],e['idea'],e['vote'],e['reason']] for e in r['guidance']]))
        html.append('<h2>Instrument search</h2>'+table(['Patch','Tags','Available'],[
            [e['patch'],e['tags'],e['available']] for e in r['patches']]))
        html.append('<h2>Selected Bridge parts</h2>'+table(['Song','Section','Role','Patch','Pattern'],[
            [e['song'],e['section'],e['role'],e['patch'],e['pattern']] for e in r['parts']]))
    if names:
        html.append('<h2>Session files</h2><p><input type="search" aria-label="Filter session files" placeholder="Filter by name"></p><div class="files">')
        for name in sorted(names):
            html.append(f'<a download href="{escape(name)}">{escape(name)}</a>')
        html.append('''</div><script>document.querySelector('input').oninput=e=>{
            for(const link of document.querySelectorAll('.files a'))
                link.hidden=!link.textContent.toLowerCase().includes(e.target.value.toLowerCase())
        }</script>''')
    html.append('<footer><details><summary>Session details</summary><pre>'+escape(json.dumps(report,indent=2))+
                '</pre></details></footer></body></html>')
    return ''.join(html)


def hub(folder):
    """Build a navigation page from direct child packs without copying private audio."""
    from pathlib import Path
    from urllib.parse import quote
    folder = Path(folder).expanduser().resolve(strict=True)
    cards = []
    for path in sorted(folder.iterdir()):
        if not path.is_dir() or path.is_symlink():
            continue
        manifest, index = path/'report.json', path/'index.html'
        if not all(f.is_file() and not f.is_symlink() for f in (manifest,index)):
            continue
        r = json.loads(manifest.read_text())
        if 'files' not in r:
            continue
        if 'hatChanges' in r:
            summary = 'Drum and bass performance · '+r['arrangement']
        elif r.get('mode') in ('compare','room','balance'):
            summary = 'Listening session · '+r['mode']
        elif 'timeline' in r:
            summary = f"{r['bars']} bars · {r['bpm']} BPM · three arrangements"
        elif 'noteCount' in r:
            summary = f"{r['noteCount']} notes · {r['role']} · check MIDI"
        elif 'bellHz' in r:
            summary = f"{r['profile']} · compare two renders"
        elif 'tracks' in r:
            summary = f"{len(r['tracks'])} tracks · level changes"
        elif 'events' in r:
            summary = 'Input notes · velocity and patch checks'
        else:
            summary = 'Artist guidance · patches · approved parts'
        cards.append(f'<a href="./{quote(path.name,safe="")}/index.html"><b>{escape(path.name)}</b><br>{escape(summary)}</a>')
    if not cards:
        raise ValueError('No review packs in that folder')
    body = """<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>AstroStudio • Session</title><style>
body{background:#f9f6ef;color:#183d3b;max-width:940px;margin:7vh auto;padding:0 6vw;font:16px/1.5 system-ui}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:16px}
h1{font:normal 3rem Georgia;margin:.3em 0}small{letter-spacing:.15em;font-weight:bold}
a{border-top:4px solid #18615c;padding:22px;background:white;text-decoration:none;color:#314442;overflow-wrap:anywhere}
a:hover,a:focus{background:#e4eee3}b{font:normal 1.6rem Georgia;color:#124947}
input{margin:1rem 0 2rem;padding:.8rem;border:1px solid #aaa;font:inherit;max-width:85%}
</style><body><small>ASTROSTUDIO &nbsp; / &nbsp; SESSION REVIEW</small>
<h1>Listening room</h1><p>Review the arrangement, compare renders and inspect individual performances.</p>
<input type="search" placeholder="Find a session or part" aria-label="Filter sessions">
<main>""" + ''.join(cards) + """</main>
<script>document.querySelector('input').oninput=e=>{for(const a of document.querySelectorAll('a'))
a.hidden=!a.textContent.toLowerCase().includes(e.target.value.toLowerCase())}</script></body></html>"""
    dest = folder/'Studio.html'
    with dest.open('x',encoding='utf8') as f:
        f.write(body)
    return dict(open=str(dest),packs=len(cards))

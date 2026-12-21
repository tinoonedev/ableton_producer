"""Offline monitoring summary. User content is text only."""
from html import escape
from pathlib import Path
import time


def fmt(value, unit='', signed=False):
    if value is None:
        return '—'
    return (f'{value:+.2f}' if signed else f'{value:.2f}') + unit


def page(data):
    parts = ['''<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>AstroStudio · Render watch</title>
<style>
body{background:#142328;color:#f7efe1;font:16px/1.55 system-ui;margin:5vh auto;max-width:860px;padding:0 5%;overflow-wrap:anywhere}
small,dt{color:#9ecfc6}h1,h2{line-height:1.12;letter-spacing:-.03em;margin:.5em 0}h1{font-size:clamp(34px,6vw,56px)}
section{border-top:1px solid #567378;padding:1em 0;margin-top:1.5em}strong{color:#ffb380}
dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:1em}
dd{margin:0;font-size:1.5em;font-variant-numeric:tabular-nums}dt{font-size:.87em}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}td,th{padding:.5em 0;border-bottom:1px solid #374c51;text-align:right}th:first-child,td:first-child{text-align:left}
</style><body><small>ASTROSTUDIO &nbsp; / &nbsp; LOCAL ENGINEER</small><h1>Render watch</h1>''']
    parts.append('<small>Checked '+time.strftime('%d %b %Y · %H:%M:%S',time.localtime(data['checked']))+
                 ' · Refresh to see new exports</small>')
    if not data['projects']:
        parts.append('<p>Waiting for the first complete WAV master.</p>')
    for path, reason in data['errors'].items():
        parts.append('<p><strong>'+escape(Path(path).name)+'</strong> · '+escape(reason)+'</p>')
    for path in data['retry']:
        parts.append('<p>Pending · '+escape(Path(path).name)+'</p>')
    for item in data['projects']:
        m = item['metrics']
        comp = item.get('comparison', {})
        delta = comp.get('delta', {})
        parts.append(f"<section><small>{escape(item['project'])}</small><h2>{escape(Path(item['path']).name)}</h2>")
        parts.append(f"Render #{item['id']} · {m['seconds']:.1f} seconds · {m['sampleRate']/1000:g} kHz")
        if comp:
            parts.append(f"<br><strong>Compared with #{comp['previous']}</strong> · "+
                         fmt(delta['integratedLufs'],' LU',True)+' integrated')
        if 'unmatched' in delta:
            parts.append('<p>Whole files only. '+escape(delta['unmatched'])+'</p>')
        parts.append('<dl>')
        for title, key in [('Integrated · LUFS','integratedLufs'),('Est. peak · dBTP','estimatedPeakDbtp'),
                           ('Crest · dB','crestDb'),('Mono change · dB','monoChangeDb')]:
            parts.append(f'<div><dt>{title}</dt><dd>{fmt(m[key])}</dd></div>')
        parts.append('</dl>')
        parts.append('<h3>Review in order</h3><ol>')
        for tip in item.get('priorities', []):
            parts.append('<li>'+escape(tip)+'</li>')
        parts.append('</ol>')
        if not item.get('priorities'):
            parts.append('<p>No automatic flags. Listen in context before deciding.</p>')
        if m.get('pairs'):
            parts.append('<h3>Shared energy</h3><table><tr><th>Pair</th><th>Overlap</th><th>Change</th></tr>')
            for name, pair in m['pairs'].items():
                shift = delta.get('sharedDeltaPoints',{}).get(name)
                parts.append(f"<tr><td>{escape(name)}</td><td>{fmt(pair.get('sharedPct'),'%')}</td>"
                             f"<td>{fmt(shift,' pp',True)}</td></tr>")
            parts.append('</table><small>Change in percentage points. Shared energy is a cue to listen for possible masking.</small>')
            for name, pair in m['pairs'].items():
                if pair.get('hotspots'):
                    marks = [f"{h['seconds']:.2f} s · {h['hz']:.0f} Hz" for h in pair['hotspots']]
                    parts.append(f"<details><summary>{escape(name)} · listen here</summary>"+'<br>'.join(marks)+'</details>')
        if m.get('focus'):
            parts.append('<small>'+escape(m['clock'])+'</small><table><tr><th>Bars</th><th>LUFS</th><th>Change · LU</th></tr>')
            for span, v in m['focus'].items():
                diff = delta.get('focusDeltaLu',{}).get(span)
                parts.append(f"<tr><td>{escape(span)}</td><td>{fmt(v['lufs'])}</td><td>{fmt(diff,'',True)}</td></tr>")
            parts.append('</table>')
        if comp:
            parts.append('<h3>Revision checks</h3>')
            for key, title in [('estimatedPeakDbtp','Peak'), ('crestDb','Crest'), ('monoChangeDb','Mono change')]:
                parts.append(f"<div>{title} &nbsp; {fmt(delta.get(key),' dB',True)}</div>")
        for line in m['cues'] + item['notes']:
            parts.append('<p>'+escape(line)+'</p>')
        parts.append('</section>')
    return ''.join(parts) + '<small>Measurements only · Confirm musical choices by ear in Live.</small></body></html>'

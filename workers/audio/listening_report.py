"""Render the listening worker JSON as offline HTML. No audio or network access."""
from html import escape
import json
import sys


def fmt(value):
    return '—' if value is None else f'{value:.2f}'


def pair_section(pair):
    lo, hi = pair['bandHz']
    parts = [f'<h2>Listen together · {lo}–{hi} Hz</h2>',
             '<p>Original mix levels. Shared power can support a groove or obscure a part. '
             'Check the marked moments in the full arrangement before editing.</p>']
    if pair['profile'] == 'guitar-vocal':
        parts.append('<aside>Loop a marked phrase. Briefly mute the guitar and check whether the words become clearer.</aside>')
    else:
        parts.append('<aside>Loop a marked beat. Check whether the drum attack and bass pitch remain distinct when both play.</aside>')
    if pair['hotspots']:
        parts.append('<div><table><tr><th>Strongest shared moments</th><th>Time</th><th>Near</th><th>Overlap</th></tr>')
        for i, spot in enumerate(pair['hotspots']):
            where = f'Bar {spot["bar"]}' if spot['bar'] else f'Point {i+1}'
            parts.append(f'<tr><th>{where}</th><td>{spot["seconds"]:.3f} s</td>'
                         f'<td>{spot["hz"]:.1f} Hz</td><td>{spot["overlapPct"]:.1f}%</td></tr>')
        parts.append('</table></div>')
    else:
        parts.append('<p>No shared windows crossed the review threshold.</p>')
    if pair['bars'][0]['bar']:
        parts.append('<h3>Overlap by bar</h3><div style="display:flex;gap:6px;align-items:end">')
        for r in pair['bars']:
            value = r['overlapPct']
            label = '—' if value is None else f'{value:.0f}%'
            parts.append(f'<div style="min-width:42px;flex:1;text-align:center">{label}'
                         f'<div style="background:#268071;height:{value or 0:.2f}px"></div>'
                         f'Bar {r["bar"]}</div>')
        parts.append('</div>')
    timing = pair['timing']
    if timing is not None:
        parts.append(f'<h2>Kick and bass timing</h2><p>{timing["matched"]} paired attacks · '
                     f'{timing["unmatchedFirst"]} unpaired kick attacks · '
                     f'{timing["unmatchedSecond"]} unpaired bass attacks</p>')
        if timing['medianMs'] is None:
            parts.append('<p>Fewer than three pairs. No timing summary.</p>')
        else:
            ms = timing['medianMs']
            feel = 'together within the detector resolution' if abs(ms) < 5 else (
                f'{abs(ms):.0f} ms after the kick' if ms > 0 else f'{abs(ms):.0f} ms before the kick')
            parts.append(f'<p>Median bass entry · {feel}. Median absolute deviation · {timing["madMs"]:.1f} ms.</p>')
        parts.append('<p>Estimated from 5 ms energy changes. Check the waveform before shifting a note.</p>')
    parts.append('<p>Overlap is twice the shared spectral power divided by combined power. '
                 'A dash means insufficient band energy. Percentages do not measure audibility.</p>')
    return ''.join(parts)


def render(data):
    rows = data['tracks']
    labels = [escape(str(row.get('label', f'Track {i+1}'))) for i, row in enumerate(rows)]
    title = escape(str(data.get('song', 'Local WAV analysis')))
    gain = data.get('comparison', {}).get('gainDb')
    parts = ['''<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AstroStudio • Listening report</title>
<style>
body{margin:3rem auto;padding:0 5%;max-width:900px;background:#faf8f3;color:#172a35;font:16px/1.5 system-ui}
small,h2{color:#11645e}small{font-weight:bold;letter-spacing:.12em}h1{font: bold 2.2rem Georgia}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
th,td{border-bottom:1px solid #d2d8d5;text-align:right;padding:.45rem;overflow-wrap:anywhere}
th:first-child{text-align:left}td{min-width:65px}div{overflow:auto}
aside{padding:1rem;background:#e1eee9;border-left:4px solid #11645e}
p{max-width:70ch}h2{margin-top:2rem;font-size:1.2rem}
</style><body><small>ASTROSTUDIO &nbsp; / &nbsp; LISTENING REPORT</small>''',
             f'<h1>{title}</h1>', f'<p>{rows[0]["sampleRate"]:,} Hz · {rows[0]["frames"]:,} frames · '
             f'{rows[0]["frames"]/rows[0]["sampleRate"]:.2f} seconds per take</p>']
    for i, row in enumerate(rows):
        for cue in row['cues']:
            parts.append(f'<aside><b>{labels[i]}</b> · {escape(cue)}</aside>')
    if 'interplay' in data:
        parts.append(pair_section(data['interplay']))
    if gain:
        parts.append('<p>For playback, apply the gain offsets below and switch between takes. '
                     'The measurements describe the original files.</p>')

    def start(section):
        parts.append(f'<h2>{section}</h2><div><table><tr><th>Measure</th>' +
                     ''.join(f'<th>{label}</th>' for label in labels) + '</tr>')

    def line(name, values, bar=False):
        parts.append(f'<tr><th>{escape(name)}</th>')
        for v in values:
            bg = f' style="background:linear-gradient(90deg,#b7ddd1 {v:.3f}%,transparent 0)"' if bar else ''
            parts.append(f'<td{bg}>{fmt(v)}</td>')
        parts.append('</tr>')

    start('Levels and stereo')
    if gain:
        line('Playback gain · dB', gain)
    for key, label in [('integratedLufs','Integrated · LUFS'),('samplePeakDbfs','Sample peak · dBFS'),
                       ('estimatedPeakDbtp','4× peak estimate · dBTP'),('crestDb','Crest · dB'),
                       ('correlation','L/R correlation'),('monoChangeDb','Mono change · dB')]:
        line(label, [r[key] for r in rows])
    parts.append('</table></div><p>— means unavailable or silent. The oversampled peak is an estimate. '
                 'A low correlation alone does not establish a phase problem.</p>')
    if 'bars' in rows[0]:
        start('Bar levels · RMS dBFS')
        for i, bar in enumerate(rows[0]['bars']):
            line(f'Bar {i+1} · {bar["startFrame"]/rows[0]["sampleRate"]:.2f} s',
                 [r['bars'][i]['rmsDbfs'] for r in rows])
        if 'rest' in rows[0]:
            line('Final rest · peak dBFS', [r['rest']['peakDbfs'] for r in rows])
        parts.append('</table></div>')
    start('Share of measured energy · %')
    for band in rows[0]['bandsPct']:
        line(band + ' Hz', [r['bandsPct'][band] for r in rows], True)
    parts.append('</table></div><p>Compare the same passage in context. Frequency balance depends on the '
                 'notes and the instrument. No take has been selected or modified.</p></body></html>')
    return ''.join(parts)


if __name__ == '__main__':
    print(render(json.load(sys.stdin)))

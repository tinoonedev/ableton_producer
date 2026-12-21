"""Private local artist decisions and inventory. No inferred promotion of scope."""
import json
from pathlib import Path
import sqlite3


def connect(root):
    root = Path(root).expanduser().absolute()
    db = root/'producer.sqlite'
    if db.is_symlink() or any(p.is_symlink() or (p/'.git').exists() for p in db.parents):
        raise ValueError('Select a private folder outside Git without symlinks')
    root.mkdir(mode=0o700, parents=True, exist_ok=True)
    conn = sqlite3.connect(db)
    conn.row_factory = sqlite3.Row
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS decisions (
          id INTEGER PRIMARY KEY, recorded TEXT DEFAULT CURRENT_TIMESTAMP,
          song TEXT NOT NULL, section TEXT NOT NULL, role TEXT NOT NULL,
          scope TEXT NOT NULL, genre TEXT, idea TEXT NOT NULL, vote TEXT NOT NULL,
          reason TEXT NOT NULL, revision TEXT NOT NULL, evidence TEXT NOT NULL,
          UNIQUE(song, section, role, revision, idea, scope, genre)
        );
        CREATE TABLE IF NOT EXISTS patches (
          file TEXT PRIMARY KEY, patch TEXT NOT NULL, tags TEXT NOT NULL, profile TEXT
        );
    """)
    return conn


def remember(db, event):
    if event.get('actor') != 'artist':
        raise ValueError('Only explicit artist decisions can inform preferences')
    scope = event.get('scope','song')
    if scope not in ('song','genre','band','experiment','technical'):
        raise ValueError('Unknown scope')
    if scope in ('genre','band') and event.get('adopt') is not True:
        raise ValueError('Broader scope requires explicit adoption')
    if scope == 'genre' and not event.get('genre'):
        raise ValueError('Name the genre')
    if event['vote'] not in ('keep','reject','revise','none','withdraw'):
        raise ValueError('Invalid vote')
    fields = ['song','section','role','idea','reason','revision']
    if any(not isinstance(event.get(k),str) or not event[k].strip() for k in fields):
        raise ValueError('Missing decision context')
    row = {k:event[k].strip() for k in fields}
    row.update(scope=scope, vote=event['vote'], genre=event.get('genre','') if scope=='genre' else '',
               evidence=json.dumps(event.get('evidence',{}),sort_keys=True))
    with db:
        db.execute('''INSERT INTO decisions(song,section,role,scope,genre,idea,vote,reason,revision,evidence)
                      VALUES (:song,:section,:role,:scope,:genre,:idea,:vote,:reason,:revision,:evidence)''',row)
    return row


def recall(db, song, genre=''):
    rows = [dict(r) for r in db.execute('''SELECT * FROM decisions
        WHERE song=? OR scope='band' OR (scope='genre' AND genre=?) ORDER BY id DESC''',(song,genre))]
    latest = {}
    for r in rows:
        if r['scope'] in ('experiment','technical') or (r['scope']=='genre' and r['genre']!=genre):
            continue
        context = r['scope'],r['genre'],r['role'],r['idea'].casefold()
        if r['scope']=='song':
            context += (r['section'],)
        latest.setdefault(context,r)
    return dict(history=rows, guidance=[r for r in latest.values() if r['vote'] in ('keep','reject','revise')])


def scan(db, folder):
    folder = Path(folder).expanduser()
    if not folder.is_dir() or folder.is_symlink():
        raise ValueError('Select the actual instrument folder')
    count = 0
    with db:
        for f in folder.resolve().rglob('*'):
            if f.suffix.lower() not in ('.nki','.nkm','.nksf','.nksr','.adg','.adv') or not f.is_file() or f.is_symlink():
                continue
            db.execute('INSERT OR IGNORE INTO patches(file,patch,tags) VALUES(?,?,?)',
                       (str(f), f.stem, f.parent.name))
            count += 1
    return dict(indexed=count)


def annotate(db, profile):
    path = str(Path(profile['file']).expanduser().resolve(strict=True))
    if not isinstance(profile.get('tags'),list) or not all(isinstance(t,str) for t in profile['tags']):
        raise ValueError('Provide a list of tags')
    with db:
        result = db.execute('UPDATE patches SET tags=?,profile=? WHERE file=?',
                            (' '.join(profile['tags']),json.dumps(profile),path))
        if not result.rowcount:
            raise ValueError('Scan this instrument directory first')
    return dict(file=path, updated=True)


def search(db, query):
    terms = query.casefold().split()
    result = []
    for r in db.execute('SELECT * FROM patches ORDER BY patch,file'):
        if all(t in ' '.join([r['file'],r['tags'],r['profile'] or '']).casefold() for t in terms):
            result.append(dict(file=r['file'],patch=r['patch'],tags=r['tags'],available=Path(r['file']).is_file(),
                               profile=json.loads(r['profile'] or 'null')))
    return result


def direction_hints(guidance, section):
    """Rank only explicitly tagged style choices, preserving all alternative files."""
    weights = {'song':4,'genre':2,'band':1}
    scores = dict(tight=0,hold=0,answer=0)
    for row in guidance:
        if row['role'] != 'bass' or row['vote'] not in ('keep','reject'):
            continue
        if row['scope']=='song' and row['section']!=section:
            continue
        key = row['idea'].casefold()
        if not key.startswith('feel:') or key[5:] not in scores:
            continue
        scores[key[5:]] += weights[row['scope']] * (1 if row['vote']=='keep' else -1)
    best = max(scores,key=scores.get)
    return dict(scores=scores,first=best if scores[best]>0 and list(scores.values()).count(scores[best])==1 else None)

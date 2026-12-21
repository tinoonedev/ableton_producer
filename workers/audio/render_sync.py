"""Explicit, one-project GitHub report mirror. No media, credentials or local paths in payload."""
import base64
import json
from pathlib import Path
import re
import shutil
import subprocess

FORMAT = 'astrostudio-report-v1'


def validate(repo, project):
    if not re.fullmatch(r'[A-Za-z0-9-]+/[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*', repo):
        raise ValueError('Supply a dedicated private GitHub owner/repository')
    if not project or Path(project).name!=project or project in {'.','..'}:
        raise ValueError('Select one project folder with --share-project')


def api(path, payload=None):
    exe = shutil.which('gh',path='/opt/homebrew/bin:/usr/local/bin:/usr/bin')
    if not exe:
        raise RuntimeError('Install and authenticate GitHub CLI before enabling sync')
    args = [exe,'api','--hostname','github.com',path]
    if payload is not None:
        args += ['--method','PUT','--input','-']
    try:
        proc = subprocess.run(args, input=json.dumps(payload) if payload else None,
                              capture_output=True,text=True,timeout=25)
    except subprocess.TimeoutExpired:
        raise RuntimeError('Report sync timed out') from None
    if proc.returncode:
        if payload is None and '/contents/' in path and 'HTTP 404' in proc.stderr:
            return None
        raise RuntimeError('GitHub report request failed. Check CLI access and remote revision.')
    return json.loads(proc.stdout)


def sync(repo, project, report):
    validate(repo,project)
    path='repos/'+repo
    info=api(path)
    if (info.get('private') is not True or info.get('visibility')!='private' or
            info.get('full_name','').lower()!=repo.lower()):
        raise RuntimeError('Sync requires an exact, private repository')
    target=path+'/contents/AstroStudio-metrics.json'
    old=api(target)
    doc=dict(format=FORMAT,report=report)
    encoded=base64.b64encode(json.dumps(doc,allow_nan=False,sort_keys=True).encode()).decode()
    body=dict(message='docs(engineer): refresh private measurements',content=encoded)
    if old is not None:
        if not isinstance(old,dict) or old.get('type')!='file' or old.get('encoding')!='base64':
            raise RuntimeError('Unexpected existing report target')
        existing=json.loads(base64.b64decode(old['content']))
        if not isinstance(existing,dict) or existing.get('format')!=FORMAT:
            raise RuntimeError('Refusing to replace an unrelated file')
        if existing==doc:
            return 'unchanged'
        body['sha']=old['sha']
    api(target,body)
    return 'published'

"""Build local, empty Live starters from the reviewed Band and Amps revision."""
from copy import deepcopy
import gzip
import hashlib
import json
import math
from pathlib import Path
import xml.etree.ElementTree as ET

BASE = Path.home() / 'Music/Ableton/User Library/Templates/AstroPolaris - Band and Amps.als'
DEST = Path(__file__).resolve().parents[1] / 'artist/templates'
PROFILE = Path(__file__).with_name('template.json')


ACOUSTIC = Path.home() / 'Music/AstroStudio/Engineer Lab 01 - Wavetable Raum Project/Engineer Lab 04B - Acoustics and kits.als'


def fresh_ids(root, track):
    # Live automation and controller targets are global, even inside a copied rack.
    counter = root.find('LiveSet/NextPointeeId')
    number = int(counter.get('Value'))
    mapping = {}
    for node in track.iter():
        if (node.tag in ('AutomationTarget', 'Pointee') or node.tag.endswith('ModulationTarget')
                or node.tag.startswith('ControllerTargets.')):
            mapping[node.get('Id')] = str(number)
            node.set('Id', str(number))
            number += 1
        elif node is track:
            node.set('Id', str(number))
            number += 1
    for node in track.iter('PointeeId'):
        node.set('Value', mapping[node.get('Value')])
    counter.set('Value', str(number))


def add_strummers(root, profile, raw):
    if hashlib.sha256(raw).hexdigest() != profile['acousticDigest']:
        raise ValueError('Check the acoustic lab revision before importing its Kontakt instruments')
    source = ET.fromstring(gzip.decompress(raw))
    tracks = root.find('LiveSet/Tracks')
    by_name = {t.find('Name/EffectiveName').get('Value'):t for t in source.find('LiveSet/Tracks')}
    piano = next(t for t in tracks if t.find('Name/EffectiveName').get('Value') == 'Piano · Uno')
    chain = 'DeviceChain/DeviceChain/Devices'
    for index, name in enumerate(profile['strummers']):
        lane = deepcopy(piano)
        plugin = by_name[name].find(chain+'/AuPluginDevice')
        if plugin is None or plugin.find('On/Manual').get('Value') != 'true':
            raise ValueError('Missing or disabled Kontakt device for '+name)
        lane.find(chain)[:] = [deepcopy(plugin)]
        fresh_ids(root, lane)
        for key in ('UserName','EffectiveName'):
            lane.find('Name/'+key).set('Value',name)
        lane.find('DeviceChain/Mixer/Pan/Manual').set('Value','0')
        lane.find('DeviceChain/Mixer/Volume/Manual').set('Value','0.36')
        tracks.insert(2+index,lane)


def build(raw, profile, dest, acoustic=None):
    if hashlib.sha256(raw).hexdigest() != profile['baseDigest']:
        raise ValueError('Template changed. Review device state and update the profile before rebuilding.')
    root = ET.fromstring(gzip.decompress(raw))
    if any(root.find('.//'+tag) is not None for tag in ('MidiClip','AudioClip','Locator')):
        raise ValueError('Expected an empty template')
    tracks = root.find('LiveSet/Tracks')
    if profile.get('strummers'):
        add_strummers(root, profile, ACOUSTIC.read_bytes() if acoustic is None else acoustic)
    devices = {}
    for t in [*tracks, root.find('LiveSet/MainTrack')]:
        name = t.find('Name/EffectiveName').get('Value')
        if name in ('Voz · Guía','Coros · Guía'):
            name = 'Suno · Reference' if name.startswith('Voz') else 'Voz · Guía'
            for key in ('UserName','EffectiveName'):
                t.find('Name/'+key).set('Value', name)
            t.find('DeviceChain/Mixer/Speaker/Manual').set('Value','false')
        if name == 'Mint · Rhythm' and 'Mint · Arpeggios' in profile['devices']:
            name = 'Mint · Arpeggios'
            for key in ('UserName','EffectiveName'):
                t.find('Name/'+key).set('Value',name)
        if name in profile.get('annotations',{}):
            t.find('Name/Annotation').set('Value',profile['annotations'][name])
        chain = t.find('DeviceChain/DeviceChain/Devices')
        mixer = t.find('DeviceChain/Mixer')
        bands = []
        eq = chain.find('Eq8')
        if eq is not None:
            for i in range(8):
                band = eq.find(f'Bands.{i}/ParameterA')
                if band.find('IsOn/Manual').get('Value') == 'true':
                    bands.append({k:round(float(band.find(k+'/Manual').get('Value')),3)
                                  for k in ('Mode','Freq','Gain','Q')})
        devices[name] = dict(chain=[d.tag for d in chain], eqEightA=bands,
                             pan=round(float(mixer.find('Pan/Manual').get('Value')),3),
                             db=round(20*math.log10(float(mixer.find('Volume/Manual').get('Value'))),2),
                             output=t.find('DeviceChain/AudioOutputRouting/Target').get('Value'))
    if devices != profile['devices']:
        raise ValueError('Review the current mixer and EQ snapshot before building')
    dest.mkdir(parents=True,exist_ok=False)
    for variant, spec in profile['variants'].items():
        removed = set(spec['omit'])
        if not removed.issubset(devices):
            raise ValueError('Unknown track')
        original = list(tracks)
        tracks[:] = [t for t in original if t.find('Name/EffectiveName').get('Value') not in removed]
        blob = gzip.compress(ET.tostring(root, encoding='utf-8', xml_declaration=True), compresslevel=3,mtime=0)
        path = dest / spec['file']
        path.write_bytes(blob)
        saved = ET.fromstring(gzip.decompress(path.read_bytes()))
        if len(saved.find('LiveSet/Tracks')) != len(original)-len(removed):
            raise ValueError('Track count changed')
        print(variant,path,len(tracks),'tracks including returns')
        tracks[:] = original
    (dest/'devices.json').write_text(json.dumps(devices,indent=2,ensure_ascii=False)+'\n')


if __name__ == '__main__':
    profile = json.loads(PROFILE.read_text())
    build(BASE.read_bytes(),profile,DEST/profile['version'])

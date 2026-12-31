#!/usr/bin/env python3
"""Read supplied addon catalogue literals without running addon code."""
import argparse
import hashlib
import importlib.util
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('kill_literals', ROOT / '.claude/skills/sync-creature-journal/scripts/extract_kills.py')
literal = importlib.util.module_from_spec(spec)
spec.loader.exec_module(literal)
TABLES = {'Seed', 'SeedDungeons', 'QuestMobs', 'ForeverRares', 'RandomSpawns', 'CuratedRares', 'Undiscovered', 'ForeverDungeons', 'ForeverDrops', 'ForeverReports'}


def read_tables(text, namespace='ns'):
    # Only this exact addon namespace preamble and data assignments are accepted.
    if namespace not in ('ns', 'PD'):
        raise ValueError('Unknown namespace')
    text = re.sub(r'^local _, '+namespace+r' = \.\.\.\s*$', '', text, flags=re.M)
    assignments = list(re.finditer(r'^'+namespace+r'\.([A-Za-z]+)\s*=\s*', text, re.M))
    allowed = TABLES if namespace == 'ns' else {'BeastList', 'Spots'}
    prefix = text[:assignments[0].start()] if assignments else text
    if re.sub(r'--[^\n]*|\s+', '', prefix):
        raise ValueError('Unexpected content before namespace tables')
    result = {}
    for i, match in enumerate(assignments):
        name = match[1]
        if name not in allowed or name in result:
            raise ValueError('Unknown or duplicate addon table: ' + name)
        end = assignments[i + 1].start() if i + 1 < len(assignments) else len(text)
        parser = literal.LuaData(text[match.end():end])
        result[name] = parser.value()
        if parser.peek() is not None or not isinstance(result[name], dict):
            raise ValueError('Expected only a literal table: ' + name)
    return result


def array(value, size=None):
    if not isinstance(value, dict) or set(value) != set(range(1, len(value) + 1)):
        raise ValueError('Expected a dense positional table')
    if size is not None and len(value) != size:
        raise ValueError('Unexpected record shape')
    return [value[i] for i in range(1, len(value) + 1)]


def points(value, source, map_id=None):
    values = array(value)
    stride = 3 if map_id is None else 2
    if len(values) % stride:
        raise ValueError('Incomplete coordinate group')
    result = []
    for i in range(0, len(values), stride):
        zone, x, y = values[i:i+3] if map_id is None else [map_id, *values[i:i+2]]
        if not isinstance(zone, int) or zone <= 0 or not all(isinstance(n, (int, float)) and not isinstance(n, bool) and 0 <= n <= 100 for n in (x, y)):
            raise ValueError('Invalid coordinates')
        point = {'mapId': zone, 'x': x, 'y': y, 'source': source}
        if point not in result:
            result.append(point)
    return result


def merge(seed, forever):
    targets = {}
    for npc_id, record in seed.get('Seed', {}).items():
        name, level, family, display, coords = array(record, 5)
        targets[npc_id] = {'id': npc_id, 'name': name, 'aliases': [], 'level': level or None,
            'tameable': family > 0, 'likelyTameable': False, 'petFamilyId': family or None,
            'displayId': display or None, 'locations': points(coords, 'Seed.lua'),
            'mapIds': [], 'sources': ['Seed.lua'], 'forever': False, 'undiscovered': False,
            'randomSpawns': False, 'questTarget': npc_id in seed.get('QuestMobs', {})}
    for npc_id, record in forever.get('ForeverRares', {}).items():
        name, level, tameable, map_id, coords = array(record, 5)
        if tameable is not None and not isinstance(tameable, bool):
            raise ValueError('Invalid tameable flag')
        row = targets.setdefault(npc_id, {'id': npc_id, 'aliases': [], 'locations': [], 'mapIds': [], 'sources': [], 'questTarget': False, 'undiscovered': False, 'randomSpawns': False})
        if row.get('name') and name != row['name']:
            row['aliases'].append(row['name'])
        row.update(name=name, level=level or None, tameable=tameable, likelyTameable=False, forever=True)
        row['sources'].append('ForeverRares.lua')
        row['locations'] = points(coords, 'ForeverRares.lua', map_id)  # empty means no supplied Forever pin
        row['mapIds'] = [map_id] if map_id else []
    for npc_id, record in forever.get('Undiscovered', {}).items():
        name, elite, creature_type, likely = array(record, 4)
        if npc_id in targets:
            raise ValueError('Undiscovered identity also has a located entry')
        targets[npc_id] = {'id': npc_id, 'name': name, 'aliases': [], 'level': None,
            'tameable': None, 'likelyTameable': likely, 'elite': elite, 'creatureType': creature_type,
            'locations': [], 'mapIds': [], 'sources': ['ForeverRares.lua'], 'forever': True,
            'undiscovered': True, 'randomSpawns': False, 'questTarget': False}
    for npc_id, map_id in forever.get('RandomSpawns', {}).items():
        row = targets[npc_id]
        row.update(randomSpawns=True, locations=[], mapIds=[map_id])
        if 'ForeverRares.lua' not in row['sources']:
            row['sources'].append('ForeverRares.lua')
    for table, source in [(seed.get('SeedDungeons', {}), 'Seed.lua'), (forever.get('ForeverDungeons', {}), 'ForeverRares.lua')]:
        for npc_id, record in table.items():
            values = array(record)
            if len(values) not in (2, 5):
                raise ValueError('Unexpected dungeon record')
            row = targets[npc_id]
            row['dungeon'] = values[1]
            if len(values) == 5:
                row['entrance'] = points({i: v for i, v in enumerate(values[2:], 1)}, source)[0]
    for npc_id, row in targets.items():
        if not isinstance(npc_id, int) or npc_id <= 0 or not isinstance(row['name'], str) or not row['name'].strip():
            raise ValueError('Invalid target identity')
        row['mapIds'] = sorted(set(row['mapIds'] + [p['mapId'] for p in row['locations']] + ([row['entrance']['mapId']] if row.get('entrance') else [])))
    return sorted(targets.values(), key=lambda r: (r['name'].casefold(), r['id']))


def add_beasts(targets, data):
    records = array(data['BeastList'])
    by_id = {row['id']: row for row in targets}
    name_counts = {}
    for record in records:
        name_counts[record['n']] = name_counts.get(record['n'], 0) + 1
    seen = set()
    for beast in records:
        npc_id, name = beast.get('id'), beast.get('n')
        if not isinstance(npc_id, int) or isinstance(npc_id, bool) or npc_id <= 0 or npc_id in seen or not isinstance(name, str) or not name.strip():
            raise ValueError('Invalid or duplicate beast NPC ID')
        seen.add(npc_id)
        level_text = beast.get('l')
        match = re.fullmatch(r'(\d+)(?:-(\d+))?', level_text or '')
        if level_text is not None and not match:
            raise ValueError('Unsupported beast level range')
        low, high = (int(match[1]), int(match[2] or match[1])) if match else (0, 0)
        if low > high:
            raise ValueError('Reversed beast level range')
        zones = array(beast.get('z', {}))
        if not all(isinstance(z, str) and z for z in zones):
            raise ValueError('Invalid beast zones')
        row = by_id.setdefault(npc_id, {'id': npc_id, 'name': name, 'aliases': [], 'level': low or None,
            'tameable': True, 'likelyTameable': False, 'locations': [], 'mapIds': [], 'sources': [],
            'forever': False, 'undiscovered': False, 'randomSpawns': False, 'questTarget': False})
        if row['name'] != name and name not in row['aliases']:
            row['aliases'].append(name)
        row['sources'].append('Beasts.lua')
        row['beast'] = {'family': beast.get('f'), 'levelMin': low or None, 'levelMax': high or None,
            'levelText': level_text, 'attackSpeed': beast.get('s'), 'rare': bool(beast.get('rare')),
            'elite': bool(beast.get('elite')), 'variant': bool(beast.get('v')),
            'teachings': beast.get('t', {}), 'displayId': beast.get('m')}
        row['zoneNames'] = zones
        row['forever'] = row['forever'] or bool(beast.get('new'))
        row['tameable'] = True  # This source is explicitly a catalogue of tameable beasts.
        row['likelyTameable'] = False
        # ID-specific areas are safe to attach to variants; name-only spots are not.
        area_data = beast.get('a', {})
        spot_data = {} if name_counts[name] > 1 else data.get('Spots', {}).get(name, {})
        row['beastLocations'] = []
        for zone in sorted(set(area_data) | set(spot_data)):
            if zone not in zones:
                continue
            for coords in array(area_data.get(zone, spot_data.get(zone))):
                values = array(coords)
                if len(values) not in (2, 3) or not all(isinstance(v, (int, float)) and not isinstance(v, bool) and 0 <= v <= 1 for v in values):
                    raise ValueError('Invalid normalized beast coordinates')
                point = {'zone': zone, 'x': round(values[0]*100, 4), 'y': round(values[1]*100, 4), 'source': 'Beasts.lua'}
                if len(values) == 3:
                    point['radius'] = round(values[2]*100, 4)
                row['beastLocations'].append(point)
        if name_counts[name] > 1:
            row['beast']['locationNote'] = 'Name-only spawn points are shared by multiple NPC IDs and have not been assigned to this variant.'
        if row['randomSpawns']:
            row['beastLocations'] = []
        if row['undiscovered']:
            row['beast']['locationNote'] = 'Beasts.lua supplies zone references for a target listed as undiscovered in ForeverRares.lua; the catalogues disagree.'
    return sorted(by_id.values(), key=lambda r: (r['name'].casefold(), r['id']))


def read_rarescanner(text):
    # The supplied export is a table-field fragment, not a complete addon script.
    parser = literal.LuaData('{'+text+'}')
    data = parser.value()
    if parser.peek() is not None or set(data) != {'rare_names'} or not isinstance(data['rare_names'], dict):
        raise ValueError('Expected a RareScanner rare_names table fragment')
    names = data['rare_names'].get('enUS')
    if not isinstance(names, dict):
        raise ValueError('RareScanner export needs an enUS name table')
    for npc_id, name in names.items():
        if not isinstance(npc_id, int) or isinstance(npc_id, bool) or npc_id <= 0 or not isinstance(name, str) or not name.strip():
            raise ValueError('Invalid RareScanner NPC ID or name')
    return names


def add_rarescanner(targets, names):
    by_id = {row['id']: row for row in targets}
    for npc_id, name in names.items():
        row = by_id.setdefault(npc_id, {'id':npc_id, 'name':name, 'aliases':[], 'level':None,
            'tameable':None, 'likelyTameable':False, 'locations':[], 'mapIds':[], 'sources':[],
            'forever':False, 'undiscovered':False, 'randomSpawns':False, 'questTarget':False})
        if name != row['name'] and name not in row['aliases']:
            row['aliases'].append(name)
        if 'RareScanner.lua' not in row['sources']:
            row['sources'].append('RareScanner.lua')
        row['rareScanner'] = True
        if re.search(r'\bDNT\b|\bTest Creature\b', name, re.I):
            row['catalogueNote'] = 'The supplied name marks this as a test entry. Availability as a playable hunting target is unverified.'
        elif row['sources'] == ['RareScanner.lua']:
            row['catalogueNote'] = 'RareScanner supplies only an NPC ID and name. Location, level, tameability, and availability remain unverified.'
    return sorted(by_id.values(), key=lambda r: (r['name'].casefold(), r['id']))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--seed', type=Path, default=ROOT/'bestiary/hunt-sources/Seed.lua')
    parser.add_argument('--forever', type=Path, default=ROOT/'bestiary/hunt-sources/ForeverRares.lua')
    parser.add_argument('--beasts', type=Path, default=ROOT/'bestiary/hunt-sources/Beasts.lua')
    parser.add_argument('--rarescanner', type=Path, default=ROOT/'bestiary/hunt-sources/RareScanner.lua')
    parser.add_argument('--output-dir', type=Path, default=ROOT/'bestiary')
    args = parser.parse_args()
    paths = (args.seed, args.forever, args.beasts, args.rarescanner)
    raw = [p.read_bytes() for p in paths]
    tables = [read_tables(b.decode('utf-8-sig'), 'PD' if i == 2 else 'ns') for i,b in enumerate(raw[:3])]
    if 'Seed' not in tables[0] or not {'ForeverRares', 'Undiscovered'} <= set(tables[1]):
        raise ValueError('Expected Seed and ForeverRares addon data')
    if 'BeastList' not in tables[2] or 'Spots' not in tables[2]:
        raise ValueError('Expected BeastList and Spots data')
    targets = add_rarescanner(add_beasts(merge(*tables[:2]), tables[2]), read_rarescanner(raw[3].decode('utf-8-sig')))
    data = {'schemaVersion': 1, 'sources': [{'file': p.name, 'sha256': hashlib.sha256(b).hexdigest()} for p, b in zip(paths,raw)], 'targets': targets}
    encoded = json.dumps(data, ensure_ascii=False, indent=2)
    args.output_dir.mkdir(parents=True, exist_ok=True)
    (args.output_dir/'hunt-targets.json').write_text(encoded+'\n')
    (args.output_dir/'hunt-data.js').write_text('window.creatureHunts = '+encoded+';\n')
    print(f'{len(targets)} hunting targets; {sum(t["undiscovered"] for t in targets)} with undiscovered locations')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Read KillTrackerForever schemas 3 and 7 as data; never execute imported Lua."""
import argparse
import hashlib
import json
import re
from pathlib import Path


class LuaData:
    """Small strict reader for SavedVariables literals, not a Lua interpreter."""

    token = re.compile(r'\s+|--\[\[.*?\]\]|--[^\n]*|"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'|[A-Za-z_][A-Za-z_0-9]*|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}\[\]=,;]', re.S)

    def __init__(self, text):
        self.tokens = []
        pos = 0
        while pos < len(text):
            match = self.token.match(text, pos)
            if not match:
                raise ValueError(f"Unsupported Lua syntax at offset {pos}")
            part = match.group()
            if not part.isspace() and not part.startswith('--'):
                self.tokens.append(part)
            pos = match.end()
        self.pos = 0

    def peek(self):
        return self.tokens[self.pos] if self.pos < len(self.tokens) else None

    def take(self, expected=None):
        value = self.peek()
        if value is None or (expected is not None and value != expected):
            raise ValueError(f"Expected {expected or 'literal'}, got {value!r} at token {self.pos}")
        self.pos += 1
        return value

    def value(self):
        part = self.take()
        if part == '{':
            result, index = {}, 1
            while self.peek() != '}':
                if self.peek() == '[':
                    self.take('[')
                    key = self.value()
                    self.take(']')
                    self.take('=')
                    value = self.value()
                elif (self.peek() and re.fullmatch(r'[A-Za-z_]\w*', self.peek())
                      and self.pos + 1 < len(self.tokens) and self.tokens[self.pos + 1] == '='):
                    key = self.take()
                    self.take('=')
                    value = self.value()
                else:
                    key, value = index, self.value()
                    index += 1
                if not isinstance(key, (str, int, float)) or isinstance(key, bool):
                    raise ValueError('Unsupported table key')
                if key in result:
                    raise ValueError(f'Duplicate table key: {key!r}')
                result[key] = value
                if self.peek() in (',', ';'):
                    self.take()
                elif self.peek() != '}':
                    raise ValueError('Expected table separator')
            self.take('}')
            return result
        if part[0] in ('"', "'"):
            body = part[1:-1]
            escapes = {'a': '\a', 'b': '\b', 'f': '\f', 'n': '\n', 'r': '\r',
                       't': '\t', 'v': '\v', '\\': '\\', '"': '"', "'": "'"}

            decoded = bytearray()
            for segment in re.split(r'(\\(?:\d{1,3}|.))', body):
                if not segment.startswith('\\'):
                    decoded.extend(segment.encode('utf-8'))
                    continue
                code = segment[1:]
                if code.isdigit():
                    number = int(code)
                    if number > 255:
                        raise ValueError('Lua decimal escape exceeds 255')
                    decoded.append(number)
                elif code not in escapes:
                    raise ValueError(f'Unsupported Lua escape: {code!r}')
                else:
                    decoded.extend(escapes[code].encode('utf-8'))
            return decoded.decode('utf-8')
        if part in ('true', 'false', 'nil'):
            return {'true': True, 'false': False, 'nil': None}[part]
        if re.fullmatch(r'-?\d+', part):
            return int(part)
        if re.fullmatch(r'-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?', part):
            return float(part)
        raise ValueError(f'Unsupported Lua expression: {part!r}')

    def database(self):
        self.take('KillTrackerForeverDB')
        self.take('=')
        result = self.value()
        if self.peek() == ';':
            self.take(';')
        if self.peek() is not None:
            raise ValueError('Unexpected content after database')
        return result


def extract(text, character):
    db = LuaData(text).database()
    global_data = db.get('global', {})
    if global_data.get('schema') not in (3, 7):
        raise ValueError('Expected KillTrackerForever global.schema 3 or 7; inspect changed schema before importing')
    chars = global_data.get('chars', {})
    matches = [(guid, char) for guid, char in chars.items()
               if guid == character or char.get('meta', {}).get('name') == character]
    if len(matches) != 1:
        available = ', '.join(f"{guid} ({char.get('meta', {}).get('name', '?')})" for guid, char in chars.items())
        raise ValueError(f'Choose exactly one character by name or GUID. Available: {available}')
    guid, char = matches[0]
    kills, npcs = char.get('kills'), global_data.get('npc')
    if not isinstance(kills, dict) or not isinstance(npcs, dict):
        raise ValueError('Missing character kills or global NPC dictionary')
    creatures = []
    for npc_id, count in kills.items():
        if type(npc_id) is not int or npc_id <= 0 or type(count) is not int or count < 0:
            raise ValueError(f'Invalid kill record: {npc_id!r} = {count!r}')
        if count == 0:
            continue
        npc = npcs.get(npc_id, {})
        name = npc.get('name')
        creatures.append({'id': npc_id, 'name': name if isinstance(name, str) and name.strip() else None,
                          'kills': count, 'type': npc.get('type'), 'rank': npc.get('class')})
    creatures.sort(key=lambda row: ((row['name'] or '').casefold(), row['id']))
    return {'schemaVersion': 1, 'character': {'guid': guid, **char.get('meta', {})},
            'source': 'KillTrackerForever.lua', 'sourceSha256': hashlib.sha256(text.encode()).hexdigest(),
            'totalKills': sum(row['kills'] for row in creatures), 'creatures': creatures}


def scan_changes(previous, current, lore=None):
    """Compare cumulative snapshots by NPC ID without changing the journal."""
    before = {row['id']: row for row in (previous or {}).get('creatures', [])}
    after = {row['id']: row for row in current['creatures']}
    known_lore = {row['id']: row for row in (lore or {}).get('entries', [])}
    report = {'character': current['character'], 'totalCreatures': len(after),
              'totalKills': current['totalKills'], 'newCreatures': [], 'increasedKills': [],
              'decreasedKills': [], 'changedMetadata': [], 'missingCreatures': [],
              'researchQueue': [], 'characterChanged': bool(previous and
              previous['character']['guid'] != current['character']['guid'])}
    for npc_id, row in after.items():
        old = before.get(npc_id)
        if old is None:
            report['newCreatures'].append(row)
        else:
            delta = row['kills'] - old['kills']
            if delta:
                target = 'increasedKills' if delta > 0 else 'decreasedKills'
                report[target].append({'id': npc_id, 'name': row['name'],
                                       'previous': old['kills'], 'current': row['kills'], 'delta': delta})
            changes = {key: {'previous': old.get(key), 'current': row.get(key)}
                       for key in ('name', 'type', 'rank') if old.get(key) != row.get(key)}
            if changes:
                report['changedMetadata'].append({'id': npc_id, 'changes': changes})
        entry = known_lore.get(npc_id)
        reason = ('unresolved_name' if not row['name'] else
                  'missing_lore' if entry is None else
                  'renamed' if entry.get('name') != row['name'] else
                  'pending_lore' if entry.get('status') == 'pending' else None)
        if reason:
            report['researchQueue'].append({'id': npc_id, 'name': row['name'], 'reason': reason})
    report['missingCreatures'] = [row for npc_id, row in before.items() if npc_id not in after]
    report['safeToImport'] = not (report['characterChanged'] or report['decreasedKills'] or report['missingCreatures'])
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('--character', default='Orken Stonewalker', help='Exact saved name or player GUID')
    parser.add_argument('--output-dir', type=Path, required=True)
    parser.add_argument('--allow-reset', action='store_true', help='Explicitly accept a different character or reduced cumulative counts')
    parser.add_argument('--scan', action='store_true', help='Report new IDs, changed counts, and pending lore as JSON without writing files')
    args = parser.parse_args()
    try:
        raw = args.source.read_bytes()
        data = extract(raw.decode('utf-8-sig'), args.character)
        data['sourceSha256'] = hashlib.sha256(raw).hexdigest()
        previous_path = args.output_dir / 'kills.json'
        previous = json.loads(previous_path.read_text(encoding='utf-8')) if previous_path.exists() else None
        if args.scan:
            lore_path = args.output_dir / 'lore.json'
            lore = json.loads(lore_path.read_text(encoding='utf-8')) if lore_path.exists() else None
            print(json.dumps(scan_changes(previous, data, lore), ensure_ascii=False, indent=2))
            return
        if previous_path.exists() and not args.allow_reset:
            counts = {row['id']: row['kills'] for row in data['creatures']}
            if (previous['character']['guid'] != data['character']['guid']
                    or any(counts.get(row['id'], 0) < row['kills'] for row in previous['creatures'])):
                raise ValueError('Character changed or cumulative kills decreased. Investigate the save before using --allow-reset')
        encoded = json.dumps(data, ensure_ascii=False, indent=2) + '\n'
        args.output_dir.mkdir(parents=True, exist_ok=True)
        (args.output_dir / 'kills.json').write_text(encoded, encoding='utf-8')
        (args.output_dir / 'kills-data.js').write_text('window.creatureKills = ' + encoded.rstrip() + ';\n', encoding='utf-8')
        names = sorted({row['name'] for row in data['creatures'] if row['name']}, key=str.casefold)
        (args.output_dir / 'extracted_enemies.txt').write_text('\n'.join(names) + ('\n' if names else ''), encoding='utf-8')
        missing = sum(row['name'] is None for row in data['creatures'])
        print(f"{data['character']['name']}: {len(data['creatures'])} NPC IDs, {len(names)} names, {data['totalKills']} kills; {missing} unresolved names")
    except (OSError, ValueError, TypeError, AttributeError, RecursionError) as error:
        parser.exit(1, f'Import failed: {error}\n')


if __name__ == '__main__':
    main()

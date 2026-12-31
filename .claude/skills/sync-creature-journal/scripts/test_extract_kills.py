import importlib.util
import unittest
import json
import subprocess
import sys
import tempfile
from pathlib import Path

spec = importlib.util.spec_from_file_location('extract_kills', Path(__file__).with_name('extract_kills.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class ExtractionTests(unittest.TestCase):
    def test_incremental_scan_distinguishes_new_ids_counts_and_unfinished_lore(self):
        before = {'character': {'guid': 'Orken'}, 'creatures': [
            {'id': 1, 'name': 'Boar', 'kills': 2, 'rank': 'normal'},
            {'id': 2, 'name': 'Wolf', 'kills': 1}]}
        after = {'character': {'guid': 'Orken'}, 'totalKills': 8, 'creatures': [
            {'id': 1, 'name': 'Boar', 'kills': 4, 'rank': 'elite'},
            {'id': 2, 'name': 'Wolf', 'kills': 1},
            {'id': 3, 'name': 'Boar', 'kills': 3}]}
        lore = {'entries': [{'id': 1, 'name': 'Boar', 'status': 'limited'},
                            {'id': 2, 'name': 'Wolf', 'status': 'pending'}]}
        report = module.scan_changes(before, after, lore)
        self.assertEqual([row['id'] for row in report['newCreatures']], [3])
        self.assertEqual(report['increasedKills'][0]['delta'], 2)
        self.assertEqual(report['changedMetadata'][0]['changes']['rank']['current'], 'elite')
        self.assertEqual({row['id']: row['reason'] for row in report['researchQueue']},
                         {2: 'pending_lore', 3: 'missing_lore'})
        self.assertTrue(report['safeToImport'])
        repeat = module.scan_changes(after, after, lore)
        self.assertEqual(repeat['newCreatures'], [])
        self.assertEqual(repeat['increasedKills'], [])
        self.assertEqual(repeat['researchQueue'], report['researchQueue'])

    def test_scan_flags_renames_decreases_and_missing_ids(self):
        before = {'character': {'guid': 'Orken'}, 'creatures': [
            {'id': 1, 'name': 'Boar', 'kills': 5}, {'id': 2, 'name': 'Wolf', 'kills': 1}]}
        after = {'character': {'guid': 'Orken'}, 'totalKills': 2,
                 'creatures': [{'id': 1, 'name': 'Renamed Boar', 'kills': 2}]}
        report = module.scan_changes(before, after, {'entries': [{'id': 1, 'name': 'Boar', 'status': 'researched'}]})
        self.assertFalse(report['safeToImport'])
        self.assertEqual(report['researchQueue'][0]['reason'], 'renamed')
        self.assertEqual(report['decreasedKills'][0]['delta'], -3)
        self.assertEqual(report['missingCreatures'][0]['id'], 2)

    def test_character_credit_and_duplicate_names(self):
        text = '''KillTrackerForeverDB = {global={schema=3,
        npc={[1]={name="Boar"},[2]={name="Boar"},[3]={name="Other"}},
        chars={a={meta={name="Orken"},kills={[1]=2,[2]=5,[4]=1,[5]=0}},
               b={meta={name="Other"},kills={[3]=99}}}}}'''
        data = module.extract(text, 'Orken')
        self.assertEqual(data['totalKills'], 8)
        self.assertEqual({r['id'] for r in data['creatures']}, {1, 2, 4})
        self.assertEqual(sum(r['name'] == 'Boar' for r in data['creatures']), 2)
        self.assertEqual(sum(r['name'] is None for r in data['creatures']), 1)

    def test_no_execution_and_no_truncated_import(self):
        for text in ['KillTrackerForeverDB = os.execute("false")',
                     'KillTrackerForeverDB = {global = {',
                     'KillTrackerForeverDB = {}; print("side effect")']:
            with self.subTest(text=text), self.assertRaises(ValueError):
                module.extract(text, 'Orken')

    def test_strings_preserve_unicode_and_lua_escapes(self):
        data = module.LuaData(r'''KillTrackerForeverDB = {name="Arra'chea", other="Élan \\"Boar\\""}'''.replace('\\\\', '\\')).database()
        self.assertEqual(data['name'], "Arra'chea")
        self.assertEqual(data['other'], 'Élan "Boar"')
        self.assertEqual(module.LuaData(r'KillTrackerForeverDB = {name="\195\169"}').database()['name'], 'é')

    def test_rejects_changed_schema_and_ambiguous_character(self):
        with self.assertRaisesRegex(ValueError, 'schema'):
            module.extract('KillTrackerForeverDB = {global={schema=4}}', 'Orken')
        with self.assertRaisesRegex(ValueError, 'exactly one character'):
            module.extract('KillTrackerForeverDB = {global={schema=3,chars={a={meta={name="Orken"}},b={meta={name="Orken"}}}}}', 'Orken')

    def test_schema_seven_uses_only_selected_characters_scalar_kills(self):
        text = '''KillTrackerForeverDB = {global={schema=7,
            npc={[1]={name="Boar",class="elite",type="Beast",typeID=1},[2]={name="Wolf"}},
            chars={a={meta={name="Orken"},kills={[1]=4},npc={[2]={loots=99}}},
                   b={meta={name="Other"},kills={[2]=100}}},
            bosses={[9]={name="Boss",kill={history={[1]=1000}}}}}}'''
        result = module.extract(text, 'Orken')
        self.assertEqual(result['totalKills'], 4)
        self.assertEqual(result['creatures'], [{'id': 1, 'name': 'Boar', 'kills': 4, 'type': 'Beast', 'rank': 'elite'}])

    def test_real_save(self):
        root = Path(__file__).resolve().parents[4]
        data = module.extract((root / 'KillTrackerForever.lua').read_text(encoding='utf-8-sig'), 'Orken Stonewalker')
        self.assertEqual(data['character']['guid'], 'Player-6796-006A5B0D')
        self.assertGreater(len(data['creatures']), 300)
        self.assertTrue(all(r['kills'] > 0 for r in data['creatures']))

    def test_rejected_reset_preserves_previous_outputs(self):
        text = 'KillTrackerForeverDB = {global={schema=3,npc={[1]={name="Boar"}},chars={a={meta={name="Orken"},kills={[1]=2}}}}}'
        with tempfile.TemporaryDirectory() as directory:
            folder = Path(directory)
            source = folder / 'source.lua'
            source.write_text(text, encoding='utf-8')
            command = [sys.executable, str(Path(__file__).with_name('extract_kills.py')), str(source), '--character', 'Orken', '--output-dir', str(folder)]
            subprocess.run(command, check=True, capture_output=True)
            before = (folder / 'kills.json').read_bytes()
            source.write_text(text.replace('[1]=2', '[1]=1'), encoding='utf-8')
            scan = subprocess.run(command + ['--scan'], check=True, capture_output=True, text=True)
            self.assertFalse(json.loads(scan.stdout)['safeToImport'])
            self.assertEqual((folder / 'kills.json').read_bytes(), before)
            result = subprocess.run(command, capture_output=True, text=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn('cumulative kills decreased', result.stderr)
            self.assertEqual((folder / 'kills.json').read_bytes(), before)
            source.write_text('KillTrackerForeverDB = {', encoding='utf-8')
            self.assertNotEqual(subprocess.run(command, capture_output=True).returncode, 0)
            self.assertEqual((folder / 'kills.json').read_bytes(), before)


if __name__ == '__main__':
    unittest.main()

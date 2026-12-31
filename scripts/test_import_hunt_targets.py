import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('hunt_import', Path(__file__).with_name('import-hunt-targets.py'))
hunt = importlib.util.module_from_spec(spec)
spec.loader.exec_module(hunt)


class HuntImportTests(unittest.TestCase):
    def test_rarescanner_fragment_merges_by_id_without_inventing_metadata(self):
        names = hunt.read_rarescanner('''["rare_names"] = {["enUS"] = {
            [1]="Other name",[2]="Same name",[3]="Same name",[4]="Test Creature DNT"}},''')
        before=[{'id':1,'name':'Known name','aliases':[],'sources':['Seed.lua'],'level':20,'tameable':True,'locations':[]}]
        rows={r['id']:r for r in hunt.add_rarescanner(before,names)}
        self.assertEqual(len(rows),4)
        self.assertEqual(rows[1]['name'],'Known name')
        self.assertEqual(rows[1]['aliases'],['Other name'])
        self.assertEqual(rows[1]['level'],20)
        self.assertTrue(rows[1]['tameable'])
        self.assertIsNone(rows[2]['level'])
        self.assertIsNone(rows[2]['tameable'])
        self.assertEqual(rows[2]['locations'],[])
        self.assertIn('test entry',rows[4]['catalogueNote'])
        repeat=hunt.add_rarescanner(list(rows.values()),names)
        self.assertEqual(repeat,sorted(rows.values(),key=lambda r:(r['name'].casefold(),r['id'])))

    def test_rarescanner_rejects_code_duplicate_ids_and_missing_english(self):
        for text in ['["rare_names"] = os.execute("anything"),',
                     '["rare_names"] = {["enUS"]={[1]="A",[1]="B"}},',
                     '["rare_names"] = {["deDE"]={[1]="A"}},',
                     '["rare_names"] = {["enUS"]={[1]="A"}}, os.execute("anything")',
                     '["rare_names"] = {["enUS"]={[1]=42}},']:
            with self.subTest(text=text),self.assertRaises(ValueError):
                hunt.read_rarescanner(text)

    def test_merge_keeps_ids_unknowns_and_newer_location_policy(self):
        seed = hunt.read_tables('''local _, ns = ...
ns.Seed = {[1]={"Old name",12,1,33,{1413,20,30}},[2]={"Other",9,0,44,{}}}
ns.QuestMobs = {[2]={10,20,2,0}}
ns.SeedDungeons = {[2]={100,"A dungeon",1413,40,50}}
''')
        forever = hunt.read_tables('''local _, ns = ...
ns.ForeverRares = {[1]={"New name",0,nil,1413,{}}}
ns.RandomSpawns = {[1]=1413}
ns.Undiscovered = {[3]={"Unlocated",true,"Wolf",true}}
''')
        rows = {row['id']: row for row in hunt.merge(seed, forever)}
        self.assertEqual(len(rows), 3)
        self.assertEqual(rows[1]['aliases'], ['Old name'])
        self.assertIsNone(rows[1]['level'])
        self.assertIsNone(rows[1]['tameable'])
        self.assertEqual(rows[1]['locations'], [])
        self.assertTrue(rows[1]['randomSpawns'])
        self.assertTrue(rows[2]['questTarget'])
        self.assertEqual(rows[2]['locations'], [])
        self.assertEqual(rows[2]['entrance']['x'], 40)
        self.assertTrue(rows[3]['likelyTameable'])
        self.assertIsNone(rows[3]['tameable'])

    def test_rejects_executable_changed_and_malformed_input(self):
        for text in ['local _, ns = ...\nns.Seed = os.execute("anything")',
                     'local _, ns = ...\nns.Seed = {}\nprint("anything")',
                     'local _, ns = ...\nns.Unknown = {}',
                     'local _, ns = ...\nns.Seed = {',
                     'local _, ns = ...\nns.Seed = {}\nns.Seed = {}']:
            with self.subTest(text=text), self.assertRaises(ValueError):
                hunt.read_tables(text)
        with self.assertRaises(ValueError):
            hunt.points({1:1413,2:10}, 'Seed.lua')
        with self.assertRaises(ValueError):
            hunt.points({1:1413,2:101,3:10}, 'Seed.lua')

    def test_supplied_catalogues_merge_without_mutating_inputs(self):
        folder=Path(__file__).resolve().parents[1]/'bestiary/hunt-sources'
        seed=hunt.read_tables((folder/'Seed.lua').read_text())
        forever=hunt.read_tables((folder/'ForeverRares.lua').read_text())
        rows=hunt.merge(seed,forever)
        self.assertEqual(len(rows), len(set(seed['Seed']) | set(forever['ForeverRares']) | set(forever['Undiscovered'])))
        self.assertEqual(next(r for r in rows if r['id']==5797)['aliases'], ['Aean Swiftriver'])
        self.assertEqual(seed['Seed'][5797][1], 'Aean Swiftriver')

    def test_beasts_keep_variants_levels_areas_and_abilities(self):
        data = hunt.read_tables('''local _, PD = ...
PD.BeastList = {
 {id=1,n="Spider",f="Spider",l="24-26",z={"Zone A"},a={["Zone A"]={{0.1,0.2,0.03}}},t={["Bite"]=3}},
 {id=2,n="Spider",f="Spider",l=nil,z={"Zone B"},v=true}}
PD.Spots = {["Spider"]={["Zone A"]={{0.5,0.5}},["Zone B"]={{0.6,0.6}}}}
''', 'PD')
        old=[{'id':1,'name':'Old spider','aliases':[],'level':20,'mapIds':[], 'sources':['Seed.lua'],
              'forever':False,'undiscovered':False,'randomSpawns':False,'locations':[]}]
        rows={r['id']:r for r in hunt.add_beasts(old,data)}
        self.assertEqual(len(rows),2)
        self.assertEqual(rows[1]['aliases'],['Spider'])
        self.assertEqual(rows[1]['beast']['levelMax'],26)
        self.assertEqual(rows[1]['beast']['teachings'],{'Bite':3})
        self.assertEqual(rows[1]['beastLocations'],[{'zone':'Zone A','x':10.0,'y':20.0,'radius':3.0,'source':'Beasts.lua'}])
        self.assertEqual(rows[2]['beastLocations'],[])
        self.assertIsNone(rows[2]['beast']['levelMin'])
        self.assertTrue(rows[2]['beast']['variant'])
        self.assertTrue(rows[2]['tameable'])
        bad=data.copy();bad['BeastList']={1:data['BeastList'][1],2:data['BeastList'][1]}
        with self.assertRaisesRegex(ValueError,'duplicate'):
            hunt.add_beasts([],bad)

    def test_beast_source_rejects_code_and_normalized_coordinate_errors(self):
        with self.assertRaises(ValueError):
            hunt.read_tables('local _, PD = ...\nPD.BeastList = {}\nos.execute("anything")','PD')
        data=hunt.read_tables('''local _, PD = ...
PD.BeastList = {{id=1,n="Boar",f="Boar",l="5",z={"Zone"}}}
PD.Spots = {["Boar"]={["Zone"]={{50,20}}}}
''','PD')
        with self.assertRaisesRegex(ValueError,'normalized'):
            hunt.add_beasts([],data)


if __name__ == '__main__':
    unittest.main()

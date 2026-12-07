const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { validateLore } = require('../scripts/sync-creature-lore.cjs');
const root = path.resolve(__dirname, '..');
const kills = JSON.parse(fs.readFileSync(path.join(root, 'bestiary/kills.json'), 'utf8'));
const lore = JSON.parse(fs.readFileSync(path.join(root, 'bestiary/lore.json'), 'utf8'));

test('every imported NPC has a sourced, reviewed lore entry and its original name', () => {
  assert.deepEqual(validateLore(kills, lore), []);
  assert.equal(kills.totalKills, kills.creatures.reduce((sum, row) => sum + row.kills, 0));
  assert.equal(new Set(kills.creatures.map(row => row.id)).size, kills.creatures.length);
  for (const row of kills.creatures) {
    assert.ok(Number.isInteger(row.kills) && row.kills > 0);
    assert.ok(lore.entries.find(entry => entry.id === row.id && entry.name === row.name));
  }
});

test('offline browser snapshots match their authoritative JSON', () => {
  for (const [file, key, expected] of [['kills-data.js', 'creatureKills', kills], ['lore-data.js', 'creatureLore', lore]]) {
    const context = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(root, 'bestiary', file), 'utf8'), context);
    assert.deepEqual(JSON.parse(JSON.stringify(context.window[key])), expected);
  }
});

test('publishing rejects invalid sources, duplicate IDs, and unreviewed name changes', () => {
  const entry = { id: 1, name: 'Boar', status: 'limited', summary: 'A boar of Durotar.', checkedOn: '2026-12-07', sources: [{ title: 'Source', url: 'https://example.com/boar' }] };
  const sample = { creatures: [{ id: 1, name: 'Boar' }] };
  assert.throws(() => validateLore(sample, { entries: [entry, entry] }), /Duplicate/);
  assert.throws(() => validateLore(sample, { entries: [{ ...entry, name: 'Other' }] }), /Name changed/);
  assert.throws(() => validateLore(sample, { entries: [{ ...entry, sources: [] }] }), /Missing sources/);
  assert.throws(() => validateLore(sample, { entries: [{ ...entry, sources: [{ title: 'Bad', url: 'javascript:alert(1)' }] }] }), /Invalid source/);
  assert.equal(validateLore(sample, { entries: [] }).length, 1);
});

test('same-named creatures preserve different identities and habitats', () => {
  const marines = lore.entries.filter(row => row.name === 'Kul Tiras Marine');
  assert.equal(marines.length, 2);
  assert.notEqual(marines[0].habitat, marines[1].habitat);
});

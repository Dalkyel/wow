const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { buildRoleplayData, syncRoleplay } = require('../scripts/sync-roleplay.cjs');
const { createServer } = require('../scripts/server.cjs');

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'orken-roleplay-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'roleplay'));
  fs.writeFileSync(path.join(root, 'roleplay/ORKEN.md'), `# Orken
- Clan: Frostwolf. The player accepted this.
<!-- web-companions:start -->
- Shalma — black tiger.
- A grizzly bear.
- A black tabby cat.
<!-- web-companions:end -->
<!-- web-background:start -->
Born on Draenor.
<!-- web-background:end -->
Unrevealed background notes.`);
  fs.writeFileSync(path.join(root, 'roleplay/JOURNAL.md'), `# Journal
Hidden research and session state.
<!-- web-recap:start -->
I have learned to care for a companion.
<!-- web-recap:end -->
<!-- quest-sync: an-old-quest -->
<!-- web-journal:start -->
### A quiet moment

I watch the valley. <script>example</script>
<!-- web-journal:end -->
### Session state
The secret culprit is not revealed.`);
  fs.writeFileSync(path.join(root, 'roleplay/adventures.json'), JSON.stringify([{
    id: 'first', title: 'First adventure', status: 'active',
    objectives: [{ text: 'Watch the valley', done: true, hidden: 'secret objective' }],
    narratorNotes: 'Secret future outcome'
  }]));
  return root;
}

test('publishes selected journal and character content without private context or unknown adventure fields', t => {
  const data = buildRoleplayData(fixture(t));
  assert.equal(data.entries.length, 1);
  assert.equal(data.entries[0].title, 'A quiet moment');
  assert.deepEqual(data.recap, ['I have learned to care for a companion.']);
  assert.notEqual(data.recap[0], data.entries[0].paragraphs[0]);
  assert.equal(data.character.companions.length, 3);
  assert.deepEqual(data.character.facts, [{ label: 'Clan', value: 'Frostwolf' }]);
  assert.doesNotMatch(JSON.stringify(data), /secret|Secret|Unrevealed|Session state|quest-sync/);
  assert.equal(data.adventures[0].objectives[0].done, true);
});

test('offline generation is repeatable and safely preserves text containing script tags', t => {
  const root = fixture(t);
  syncRoleplay(root);
  const file = path.join(root, 'roleplay-data.js');
  const first = fs.readFileSync(file, 'utf8');
  assert.doesNotMatch(first, /<script>/);
  assert.match(vm.runInNewContext(first + '\nroleplaySnapshot').entries[0].paragraphs[0], /<script>example<\/script>/);
  fs.utimesSync(file, new Date(1000), new Date(1000));
  const before = fs.statSync(file).mtimeMs;
  syncRoleplay(root);
  assert.equal(fs.statSync(file).mtimeMs, before);
  assert.equal(fs.readFileSync(file, 'utf8'), first);
});

test('invalid or duplicate adventure records fail rather than replacing the saved snapshot', t => {
  const root = fixture(t);
  syncRoleplay(root);
  const saved = fs.readFileSync(path.join(root, 'roleplay-data.js'), 'utf8');
  const file = path.join(root, 'roleplay/adventures.json');
  const adventures = JSON.parse(fs.readFileSync(file));
  fs.writeFileSync(file, JSON.stringify([...adventures, ...adventures]));
  assert.throws(() => syncRoleplay(root), /duplicate adventure/);
  assert.equal(fs.readFileSync(path.join(root, 'roleplay-data.js'), 'utf8'), saved);
});

test('live roleplaying endpoint serves the same public content as the source builder', async t => {
  const server = createServer(async () => ({}));
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  t.after(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));
  const url = `http://127.0.0.1:${server.address().port}/api/roleplay`;
  const response = await fetch(url);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), buildRoleplayData());
  const head = await fetch(url, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
});

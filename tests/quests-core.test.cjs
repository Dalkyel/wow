const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../quests-core.js');

test('groupByLocation groups entries sharing a location together', () => {
  const quests = [
    { id: 'a', name: 'A', location: 'Valley of Trials' },
    { id: 'b', name: 'B', location: 'Valley of Trials' },
  ];
  const groups = core.groupByLocation(quests);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].location, 'Valley of Trials');
  assert.deepEqual(groups[0].quests.map(q => q.id), ['a', 'b']);
});

test('groupByLocation preserves first-seen location order', () => {
  const quests = [
    { id: 'a', name: 'A', location: 'Durotar' },
    { id: 'b', name: 'B', location: 'Orgrimmar' },
    { id: 'c', name: 'C', location: 'Durotar' },
  ];
  const groups = core.groupByLocation(quests);
  assert.deepEqual(groups.map(g => g.location), ['Durotar', 'Orgrimmar']);
  assert.deepEqual(groups[0].quests.map(q => q.id), ['a', 'c']);
});

test('groupByLocation falls back to "Unknown" for entries with no location', () => {
  const quests = [{ id: 'a', name: 'A' }];
  const groups = core.groupByLocation(quests);
  assert.equal(groups[0].location, 'Unknown');
});

test('creature mentions support plurals and possessives without matching inside other words', () => {
  const matcher = core.buildCreatureMatcher([{ id: 3205, name: 'Zalazane' },
    { id: 3098, name: 'Mottled Boar' }, { id: 4075, name: 'Rat' }, { id: 3058, name: "Arra'chea" }]);
  const text = 'Zalazane’s followers hunted mottled boars near Ratchet. Arra’chea remained.';
  const matches = core.findCreatureMentions(text, matcher);
  assert.deepEqual(matches.map(match => match.ids), [[3205], [3098], [3058]]);
  for (const match of matches) assert.equal(text.slice(match.start, match.end), match.text);
});

test('same-named IDs stay ambiguous and longest creature names take precedence', () => {
  const matcher = core.buildCreatureMatcher([{ id: 1, name: 'Plainstrider' },
    { id: 2, name: 'Adult Plainstrider' }, { id: 3, name: 'Kul Tiras Marine' }, { id: 4, name: 'Kul Tiras Marine' }]);
  const matches = core.findCreatureMentions('Adult Plainstriders and Kul Tiras Marines.', matcher);
  assert.deepEqual(matches.map(match => match.ids), [[2], [3, 4]]);
});

test('quest relationships include notes and mentions without turning them into kill evidence', () => {
  const matcher = core.buildCreatureMatcher([{ id: 3205, name: 'Zalazane' }]);
  const quests = [{ id: 'a', name: 'Zalazane' },
    { id: 'b', name: 'Minshina’s Skull', note: 'Gadrin told me Zalazane trapped his brother’s spirit.' },
    { id: 'c', name: 'Other', objective: 'Speak to Gadrin.' }];
  assert.deepEqual(core.relatedQuests(quests, 3205, matcher).map(q => q.id), ['a', 'b']);
  assert.equal(quests[1].kills, undefined);
  assert.deepEqual(core.findCreatureMentions('Nothing recorded.', core.buildCreatureMatcher([])), []);
});

test('the complete quest journal connects creatures across objectives, titles, NPCs, and personal notes', () => {
  const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
  const root = path.resolve(__dirname, '..');
  const quests = vm.runInNewContext(fs.readFileSync(path.join(root, 'quests-data.js'), 'utf8') + ';quests');
  const creatures = JSON.parse(fs.readFileSync(path.join(root, 'bestiary/kills.json'), 'utf8')).creatures;
  const matcher = core.buildCreatureMatcher(creatures);
  const byQuest = new Map(quests.map(q => [q.id, core.creaturesMentionedInQuest(q, matcher)]));
  for (const [questId, expected] of [
    ['cutting-teeth', ['Mottled Boar']],
    ['burning-blade-medallion', ['Felstalker', 'Yarrog Baneshadow']],
    ['legging-it', ['Ridgeshade Creeper', 'Ridgeshade Lurker']],
    ['vanquish-the-betrayers', ['Kul Tiras Sailor', 'Kul Tiras Marine', 'Lieutenant Benedict']],
    ['encroachment', ['Razormane Quilboar', 'Razormane Scout', 'Razormane Dustrunner', 'Razormane Battleguard']],
    ['zalazane', ['Zalazane', 'Voodoo Troll', 'Hexed Troll']],
    ['dark-storms', ['Fizzle Darkstorm', 'Halikor']],
    ['securing-the-lines', ['Dustwind Savage', 'Dustwind Storm Witch']],
    ['taming-the-beast-3', ['Armored Scorpid']],
    ['the-hunt-continues', ['Mountain Cougar']],
  ]) {
    for (const name of expected) assert.ok(byQuest.get(questId).some(row => row.name === name), `${questId}: ${name}`);
  }
  for (const quest of quests) {
    const mentions = byQuest.get(quest.id);
    assert.equal(new Set(mentions.map(row => row.ids.join(','))).size, mentions.length);
    for (const mention of mentions) for (const id of mention.ids) {
      assert.ok(core.relatedQuests(quests, id, matcher).some(row => row.id === quest.id));
    }
  }
});

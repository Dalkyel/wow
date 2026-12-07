// Pure data helper shared by the quest log panel and its tests.
(function (root) {
  'use strict';

  // Groups quests by location, preserving the order each location first appears in.
  function groupByLocation(quests) {
    const order = [];
    const groups = new Map();
    quests.forEach(q => {
      const key = q.location || 'Unknown';
      if (!groups.has(key)) { groups.set(key, []); order.push(key); }
      groups.get(key).push(q);
    });
    return order.map(location => ({ location, quests: groups.get(location) }));
  }

  // Match full recorded names (and their simple plurals), never arbitrary fragments.
  // Group same-named IDs so a mention does not invent a more specific identity.
  function buildCreatureMatcher(creatures) {
    const names = new Map();
    for (const creature of creatures) {
      if (!creature.name || !Number.isInteger(creature.id)) continue;
      const key = creature.name.toLocaleLowerCase().replace(/’/g, "'");
      if (!names.has(key)) names.set(key, { name: creature.name, ids: [] });
      names.get(key).ids.push(creature.id);
    }
    const patterns = [...names.keys()].sort((a, b) => b.length - a.length).map(name =>
      name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "['’]"));
    return { names, regex: patterns.length ? new RegExp(`(?<![\\p{L}\\p{N}_])(${patterns.join('|')})(?:es|s)?(?![\\p{L}\\p{N}_])`, 'giu') : null };
  }

  function findCreatureMentions(text, matcher) {
    if (!matcher.regex) return [];
    const regex = new RegExp(matcher.regex.source, matcher.regex.flags);
    return [...text.matchAll(regex)].map(match => {
      const creature = matcher.names.get(match[1].toLocaleLowerCase().replace(/’/g, "'"));
      return { start: match.index, end: match.index + match[0].length,
        text: match[0], name: creature.name, ids: [...creature.ids] };
    });
  }

  function creaturesMentionedInQuest(quest, matcher) {
    const text = [quest.name, ...(quest.npcs || []), quest.objective, quest.note].filter(Boolean).join('\n');
    const unique = new Map();
    for (const mention of findCreatureMentions(text, matcher)) {
      const key = mention.ids.join(',');
      if (!unique.has(key)) unique.set(key, { name: mention.name, ids: mention.ids });
    }
    return [...unique.values()];
  }

  function relatedQuests(quests, creatureId, matcher) {
    return quests.filter(quest => creaturesMentionedInQuest(quest, matcher)
      .some(mention => mention.ids.includes(creatureId)));
  }

  const api = { groupByLocation, buildCreatureMatcher, findCreatureMentions, creaturesMentionedInQuest, relatedQuests };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.QuestCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

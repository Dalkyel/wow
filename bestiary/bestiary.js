(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const save = window.creatureKills;
  if (!save || !Array.isArray(save.creatures)) {
    $('creature-name').textContent = 'The kill record could not be loaded.';
    return;
  }
  const lore = new Map((window.creatureLore?.entries || []).map(row => [row.id, row]));
  const rows = save.creatures.map(row => ({ ...row, lore: lore.get(row.id) }));
  const creatureMatcher = window.QuestCore?.buildCreatureMatcher(rows);
  const questRecords = typeof quests === 'undefined' ? [] : quests;
  $('search').value = new URLSearchParams(location.search).get('search') || '';
  const names = [...new Set(rows.map(row => row.name).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  $('download-names').href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(names.join('\n') + '\n');
  let selected = Number(location.hash.slice(1)), visible = [];
  const number = value => value.toLocaleString('en-US');
  const status = row => row.lore?.status || 'pending';
  const rank = row => row.rank || 'unrecorded';
  const rankLabels = { normal: 'Normal', elite: 'Elite', rare: 'Rare', rareelite: 'Rare elite', worldboss: 'World boss', trivial: 'Trivial', minus: 'Minor', unrecorded: 'Unrecorded rank' };
  const rankLabel = value => rankLabels[value] || value;
  const researched = rows.filter(row => status(row) !== 'pending').length;
  $('totals').textContent = `${number(rows.length)} creature records · ${number(new Set(rows.map(r => r.name)).size)} distinct names · ${number(save.totalKills)} recorded kills · ${number(researched)} researched`;
  for (const type of [...new Set(rows.map(row => row.type || 'Unknown'))].sort()) {
    const option = document.createElement('option'); option.value = type; option.textContent = type; $('type').append(option);
  }
  const ranks = [...new Set(rows.map(rank))].sort((a, b) => {
    const order = Object.keys(rankLabels);
    return order.indexOf(a) - order.indexOf(b) || a.localeCompare(b);
  });
  for (const value of ranks) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = `${rankLabel(value)} (${rows.filter(row => rank(row) === value).length})`;
    $('rank').append(option);
  }
  function element(tag, text, className) {
    const node = document.createElement(tag); node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function show(row) {
    const article = $('entry'); article.replaceChildren();
    if (!row) {
      const heading = element('h2', 'No creatures on this page.'); heading.id = 'creature-name'; article.append(heading, element('p', 'Try another name or clear a filter.'));
      $('folio').textContent = ''; $('previous').disabled = $('next').disabled = true; return;
    }
    selected = row.id;
    history.replaceState(null, '', `#${row.id}`);
    const index = visible.findIndex(item => item.id === row.id);
    $('folio').textContent = `${index + 1} / ${visible.length}`;
    article.append(element('p', `${row.type || 'Unclassified'} · ${rankLabel(rank(row))}`, 'entry-category'));
    const heading = element('h2', row.name || `Unresolved creature #${row.id}`); heading.id = 'creature-name'; article.append(heading);
    const tally = element('div', '', 'entry-tally');
    tally.append(element('strong', number(row.kills)), element('span', `recorded ${row.kills === 1 ? 'kill' : 'kills'} · NPC ${row.id}`)); article.append(tally);
    const entry = row.lore;
    article.append(element('p', entry?.summary || 'This creature is recorded in Orken’s kill ledger. Its place in Azeroth’s history is awaiting research.', 'entry-summary'));
    const facts = element('dl', '', 'entry-facts');
    for (const [label, value] of [['Kind', entry?.race], ['Known habitat', entry?.habitat], ['Affiliation', entry?.affiliation]]) {
      if (!value) continue;
      const group = document.createElement('div'); group.append(element('dt', label), element('dd', value)); facts.append(group);
    }
    if (facts.children.length) article.append(facts);
    if (entry?.note) article.append(element('p', entry.note, 'research-note'));
    const related = creatureMatcher ? QuestCore.relatedQuests(questRecords, row.id, creatureMatcher) : [];
    if (related.length) {
      article.append(element('h3', 'Mentioned in your quests'));
      const list = element('ul', '', 'entry-sources');
      for (const quest of related) {
        const item = document.createElement('li'), link = element('a', quest.name);
        link.href = `../index.html#quest=${encodeURIComponent(quest.id)}`;
        item.append(link, document.createTextNode(` · ${quest.location || 'Unrecorded location'}`)); list.append(item);
      }
      article.append(list, element('p', 'These quests mention the creature. A mention alone does not establish a kill or identify which same-named creature was involved.', 'research-note'));
    }
    article.append(element('h3', 'Sources & field references'));
    const sources = element('ul', '', 'entry-sources');
    for (const source of entry?.sources || []) {
      const item = document.createElement('li'), link = element('a', source.title);
      try { if (new URL(source.url).protocol !== 'https:') continue; } catch { continue; }
      link.href = source.url; link.target = '_blank'; link.rel = 'noopener noreferrer'; item.append(link); sources.append(item);
    }
    article.append(sources);
    const labels = { researched: 'Lore & identity researched', limited: 'Limited published lore', pending: 'Awaiting research' };
    article.append(element('p', `${labels[status(row)]}${entry?.checkedOn ? ` · Checked ${entry.checkedOn}` : ''}`, 'research-note'));
    $('previous').disabled = index <= 0; $('next').disabled = index >= visible.length - 1;
    for (const button of $('creature-list').querySelectorAll('button')) {
      if (Number(button.dataset.id) === row.id) button.setAttribute('aria-current', 'true'); else button.removeAttribute('aria-current');
    }
  }
  function render() {
    const query = $('search').value.trim().toLocaleLowerCase();
    visible = rows.filter(row => (!$('type').value || (row.type || 'Unknown') === $('type').value)
      && (!$('rank').value || rank(row) === $('rank').value)
      && (!$('research').value || status(row) === $('research').value)
      && `${row.name} ${row.id} ${row.lore?.habitat || ''} ${row.lore?.affiliation || ''} ${row.lore?.summary || ''}`.toLocaleLowerCase().includes(query));
    visible.sort((a, b) => ($('sort').value === 'kills' ? b.kills - a.kills : 0) || (a.name || '').localeCompare(b.name || '') || a.id - b.id);
    $('results-count').textContent = `${number(visible.length)} of ${number(rows.length)} creature records`;
    const fragment = document.createDocumentFragment();
    for (const row of visible) {
      const item = document.createElement('li'), button = document.createElement('button'); button.type = 'button'; button.dataset.id = row.id;
      const name = element('span', row.name || `NPC ${row.id}`); name.append(element('small', `${row.type || 'Unknown'} · ${rankLabel(rank(row))} · #${row.id}`));
      button.append(name, element('span', `${number(row.kills)} ×`, 'kill-count')); button.addEventListener('click', () => show(row)); item.append(button); fragment.append(item);
    }
    $('creature-list').replaceChildren(fragment);
    show(visible.find(row => row.id === selected) || visible[0]);
  }
  for (const id of ['search', 'type', 'rank', 'sort', 'research']) $(id).addEventListener(id === 'search' ? 'input' : 'change', render);
  for (const [id, step] of [['previous', -1], ['next', 1]]) $(id).addEventListener('click', () => {
    const index = visible.findIndex(row => row.id === selected); show(visible[index + step]);
  });
  window.addEventListener('hashchange', () => { selected = Number(location.hash.slice(1)); render(); });
  render();
})();

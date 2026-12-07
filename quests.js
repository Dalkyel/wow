// ── Quest log ───────────────────────────────────────
(() => {
  'use strict';
  const dialog = document.getElementById('quest-panel');
  const body = document.getElementById('quest-body');
  const btnQuests = document.getElementById('btn-quests');
  const questClose = document.getElementById('quest-close');
  const creatureMatcher = QuestCore.buildCreatureMatcher(window.creatureKills?.creatures || []);

  function creatureLink(mention, text = mention.name) {
    const link = document.createElement('a');
    link.className = 'mention creature-mention';
    link.href = mention.ids.length === 1 ? `bestiary/index.html#${mention.ids[0]}`
      : `bestiary/index.html?search=${encodeURIComponent(mention.name)}`;
    link.title = `Read ${mention.name} in the Creature Journal`;
    link.textContent = text;
    return link;
  }

  // Recorded creatures open the bestiary; other known figures and places retain
  // their existing graph links. Creature names take precedence on overlapping spans.
  function linkifyText(el) {
    const creatureMatches = QuestCore.findCreatureMentions(el.textContent, creatureMatcher);
    const graphMatches = mentionMatcher.regex ? FigureReference.findMentions(el.textContent, mentionMatcher) : [];
    const matches = [...creatureMatches, ...graphMatches.filter(graph =>
      !creatureMatches.some(creature => creature.start < graph.end && creature.end > graph.start)
    )].sort((a, b) => a.start - b.start);
    if (!matches.length) return;
    const text = el.textContent;
    el.replaceChildren();
    let cursor = 0;
    matches.forEach(m => {
      if (m.start > cursor) el.append(text.slice(cursor, m.start));
      const link = m.ids ? creatureLink(m, m.text) : document.createElement('button');
      if (!m.ids) {
        link.className = 'mention'; link.type = 'button'; link.dataset.id = m.id; link.textContent = m.text;
      }
      el.append(link);
      cursor = m.end;
    });
    if (cursor < text.length) el.append(text.slice(cursor));
  }

  function render() {
    body.replaceChildren();
    if (!quests.length) {
      const empty = document.createElement('p');
      empty.className = 'reference-empty';
      empty.textContent = "Nothing logged here yet. I haven't set out from the valley.";
      body.append(empty);
      return;
    }
    QuestCore.groupByLocation(quests).forEach(({ location, quests: group }) => {
      const locationGroup = document.createElement('details');
      locationGroup.className = 'quest-location-group';
      const heading = document.createElement('summary');
      heading.className = 'quest-location';
      heading.textContent = `${location} (${group.length})`;
      linkifyText(heading);
      locationGroup.append(heading);
      group.forEach(q => {
        const item = document.createElement('details');
        item.className = 'quest-item';
        item.dataset.questId = q.id;
        const name = document.createElement('summary');
        name.textContent = q.name;
        item.append(name);
        const creatures = QuestCore.creaturesMentionedInQuest(q, creatureMatcher);
        if (creatures.length) {
          const connections = document.createElement('p');
          connections.className = 'quest-creatures';
          const label = document.createElement('strong'); label.textContent = 'Creatures mentioned: ';
          connections.append(label);
          creatures.forEach((creature, index) => {
            if (index) connections.append(', ');
            connections.append(creatureLink(creature));
          });
          item.append(connections);
        }
        if (q.npcs?.length) {
          const npcs = document.createElement('p');
          npcs.className = 'quest-npcs';
          npcs.textContent = q.npcs.join(', ');
          linkifyText(npcs);
          item.append(npcs);
        }
        if (q.objective) {
          const objective = document.createElement('p');
          objective.className = 'quest-objective';
          objective.textContent = q.objective;
          linkifyText(objective);
          item.append(objective);
        }
        if (q.note) {
          const note = document.createElement('p');
          note.textContent = q.note;
          linkifyText(note);
          item.append(note);
        }
        locationGroup.append(item);
      });
      body.append(locationGroup);
    });
  }

  function openQuest(id) {
    const quest = quests.find(quest => quest.id === id);
    if (!quest) return;
    open();
    const item = [...body.querySelectorAll('.quest-item')].find(item => item.dataset.questId === id);
    item.parentElement.open = true; item.open = true;
    item.querySelector('summary').focus(); item.scrollIntoView({ block: 'center' });
  }
  window.QuestLog = { linkifyText, openQuest };
  dialog.addEventListener('click', event => {
    const link = event.target.closest('.mention');
    if (!link) return;
    if (link.classList.contains('creature-mention')) { event.stopPropagation(); return; }
    event.preventDefault(); // mentions can sit inside a <summary>; don't let the click also toggle it
    const id = link.dataset.id;
    const reopen = () => { if (!dialog.open) dialog.showModal(); };
    if (FigureReference.kind(nodeMap[id])) window.openFigureReference(id, '', reopen);
    else window.openConnections?.(id, reopen);
  });

  const tabs = [document.getElementById('tab-game-quests'), document.getElementById('tab-roleplay')];
  const panels = [body, document.getElementById('roleplay-body')];
  function selectTab(index) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    if (index === 1) dialog.dispatchEvent(new Event('roleplay:open'));
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(index));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') next = 1 - index;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = 1;
      if (next === undefined) return;
      event.preventDefault(); selectTab(next); tabs[next].focus();
    });
  });
  function open(index = 0) { render(); selectTab(index); if (!dialog.open) dialog.showModal(); }
  btnQuests.addEventListener('click', () => open());
  document.getElementById('btn-open-roleplay').addEventListener('click', () => open(1));
  questClose.addEventListener('click', () => dialog.close());
})();

(() => {
  'use strict';
  const body = document.getElementById('roleplay-body');
  const dialog = document.getElementById('quest-panel');
  if (!body || typeof roleplaySnapshot === 'undefined') return;
  let data = roleplaySnapshot;
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const prose = (parent, text, className = '') => {
    if (!text) return;
    const p = el('p', className, text);
    window.QuestLog?.linkifyText(p);
    parent.append(p);
  };
  function adventureCard(a) {
    const card = el('article', 'roleplay-adventure');
    card.append(el('span', 'roleplay-status', { active: 'In progress', completed: 'Completed', paused: 'Paused' }[a.status]));
    card.append(el('h3', '', a.title));
    prose(card, [a.location, ...(a.contacts || [])].filter(Boolean).join(' · '), 'roleplay-meta');
    prose(card, a.premise);
    if (a.objectives.length) {
      card.append(el('h4', '', 'Objectives'));
      const list = el('ul', 'roleplay-objectives');
      a.objectives.forEach(o => {
        const item = el('li', o.done ? 'done' : '');
        item.append(el('span', 'roleplay-objective-state', o.done ? 'Done' : 'To do'));
        const text = el('span', '', o.text);
        window.QuestLog?.linkifyText(text); item.append(text);
        list.append(item);
      });
      card.append(list);
    }
    if (a.progress) { card.append(el('h4', '', 'Story so far')); prose(card, a.progress); }
    if (a.choices?.length) { card.append(el('h4', '', 'Choices')); a.choices.forEach(choice => prose(card, choice)); }
    if (a.outcome) { card.append(el('h4', '', 'Outcome')); prose(card, a.outcome); }
    return card;
  }
  function section(title, id) {
    const node = el('section', 'roleplay-section'); node.id = id;
    node.append(el('h2', '', title)); body.append(node); return node;
  }
  function render() {
    body.replaceChildren();
    const intro = el('div', 'roleplay-intro');
    intro.append(el('p', 'roleplay-eyebrow', 'Orken’s own story'));
    intro.append(el('h2', '', 'Beyond the quest log'));
    prose(intro, 'Original adventures shaped by our conversations and your journeys through Azeroth.');
    body.append(intro);
    const nav = el('nav', 'roleplay-nav'); nav.setAttribute('aria-label', 'Roleplaying sections');
    for (const [title, id] of [['Adventure', 'rp-current'], ['Journal', 'rp-journal'], ['Past adventures', 'rp-past'], ['Character & companions', 'rp-character']]) {
      const button = el('button', '', title); button.type = 'button';
      button.addEventListener('click', () => {
        const target = document.getElementById(id); target.tabIndex = -1; target.focus({ preventScroll: true }); target.scrollIntoView({ block: 'start' });
      }); nav.append(button);
    }
    body.append(nav);
    const current = section('Current adventure', 'rp-current');
    const active = data.adventures.filter(a => a.status === 'active');
    active.forEach(a => current.append(adventureCard(a)));
    if (!active.length) prose(current, 'The next adventure has yet to begin.', 'roleplay-empty');
    const journal = section('Orken’s journal', 'rp-journal');
    const recap = el('article', 'roleplay-narrative');
    (data.recap || []).forEach(p => prose(recap, p));
    journal.append(recap);
    if (!data.entries.length && !data.recap?.length) prose(journal, 'The next page is still blank.', 'roleplay-empty');
    if (data.entries.length) {
      const history = el('details', 'roleplay-history');
      history.append(el('summary', '', 'Read the full journal'));
      // Build the longer prose only when requested; keep the default view compact.
      history.addEventListener('toggle', () => {
        if (!history.open || history.dataset.loaded) return;
        const narrative = el('article', 'roleplay-narrative');
        data.entries.forEach(entry => entry.paragraphs.forEach(p => prose(narrative, p)));
        history.append(narrative); history.dataset.loaded = 'true';
      });
      journal.append(history);
    }
    const past = section('Past adventures', 'rp-past');
    const archived = data.adventures.filter(a => a.status !== 'active');
    if (!archived.length) prose(past, 'No past adventures yet. Our first story is still unfolding.', 'roleplay-empty');
    archived.forEach(a => {
      const details = el('details', 'roleplay-archive'); details.append(el('summary', '', a.title), adventureCard(a)); past.append(details);
    });
    const character = section('Character & companions', 'rp-character');
    character.append(el('h3', '', data.character.name));
    const facts = el('dl', 'roleplay-facts');
    data.character.facts.forEach(fact => {
      const pair = el('div'); pair.append(el('dt', '', fact.label), el('dd', '', fact.value)); facts.append(pair);
    }); character.append(facts);
    data.character.background.forEach(p => prose(character, p));
    character.append(el('h3', '', 'Traveling companions'));
    const companions = el('ul', 'roleplay-companions');
    data.character.companions.forEach(c => { const item = el('li', '', c); window.QuestLog?.linkifyText(item); companions.append(item); });
    character.append(companions);
    const status = el('p', 'roleplay-sync', 'Saved campaign journal'); status.id = 'roleplay-sync-status'; status.setAttribute('role', 'status'); body.append(status);
  }
  render();
  let refreshing = false;
  dialog.addEventListener('roleplay:open', async () => {
    if (location.protocol === 'file:' || refreshing) return;
    refreshing = true;
    try {
      const response = await fetch('/api/roleplay', { cache: 'no-store', signal: AbortSignal.timeout(5000) });
      if (!response.ok) throw new Error('Unavailable');
      const fresh = await response.json();
      if (!Array.isArray(fresh.adventures) || !Array.isArray(fresh.entries) || !fresh.character) throw new Error('Invalid journal');
      if (JSON.stringify(data) !== JSON.stringify(fresh)) { data = fresh; render(); }
      document.getElementById('roleplay-sync-status').textContent = 'Journal checked against project files';
    } catch {
      document.getElementById('roleplay-sync-status').textContent = 'Showing saved campaign journal';
    } finally { refreshing = false; }
  });
})();

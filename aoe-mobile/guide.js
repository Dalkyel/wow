(() => {
  'use strict';
  const entries = [...document.querySelectorAll('.entry')];
  const documents = [...document.querySelectorAll('.document')];
  const search = document.querySelector('#guide-search');
  const status = document.querySelector('#search-status');
  const originalState = new Map();
  const texts = new Map(entries.map(entry => [entry, entry.textContent.toLowerCase()]));
  document.querySelector('.toolbar').hidden = false;
  function filter() {
    const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const active = terms.length > 0;
    if (active && !originalState.size) entries.forEach(entry => originalState.set(entry, entry.open));
    let count = 0;
    entries.forEach(entry => {
      entry.hidden = !terms.every(term => texts.get(entry).includes(term));
      if (!entry.hidden) count++;
      if (active && !entry.hidden) entry.open = true;
      else if (!active && originalState.has(entry)) entry.open = originalState.get(entry);
    });
    documents.forEach(doc => { doc.hidden = ![...doc.querySelectorAll('.entry')].some(entry => !entry.hidden); });
    if (!active) originalState.clear();
    status.textContent = active ? `${count} matching sections` : `${entries.length} sections · All content available offline`;
    document.querySelector('#no-results').hidden = count > 0;
  }
  search.addEventListener('input', filter);
  document.querySelector('#expand-all').addEventListener('click', () => entries.filter(entry => !entry.hidden).forEach(entry => { entry.open = true; }));
  document.querySelector('#collapse-all').addEventListener('click', () => entries.filter(entry => !entry.hidden).forEach(entry => { entry.open = false; }));
  document.querySelector('#print-guide').addEventListener('click', () => window.print());
  function revealTarget() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    if (!target) return;
    if (search.value) { search.value = ''; filter(); }
    if (target.matches('.entry')) target.open = true;
    target.scrollIntoView({ block:'start' });
  }
  window.addEventListener('hashchange', revealTarget);
  document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', () => {
    if (search.value) { search.value = ''; filter(); }
    if (link.hash === location.hash) revealTarget();
  }));
  let printState;
  window.addEventListener('beforeprint', () => {
    printState = entries.map(entry => ({entry, open:entry.open, hidden:entry.hidden}));
    entries.forEach(entry => { entry.open = true; entry.hidden = false; });
    documents.forEach(doc => { doc.hidden = false; });
  });
  window.addEventListener('afterprint', () => {
    printState?.forEach(({entry, open, hidden}) => { entry.open = open; entry.hidden = hidden; });
    documents.forEach(doc => { doc.hidden = ![...doc.querySelectorAll('.entry')].some(entry => !entry.hidden); });
    printState = undefined;
  });
  filter();
  if (location.hash) revealTarget();
})();

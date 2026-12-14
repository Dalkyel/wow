(() => {
  'use strict';
  function initPriorityChecklist(doc, getStorage) {
    const list = doc.querySelector('#playbook-priorities-what-to-advance-next .entry-body > ol');
    if (!list || list.dataset.checklistReady) return;
    list.dataset.checklistReady = 'true';
    list.classList.add('priority-checklist');
    const note = doc.createElement('p');
    note.className = 'checklist-status';
    note.setAttribute('role', 'status');
    note.setAttribute('aria-live', 'polite');
    list.before(note);
    let storage;
    let persistent = true;
    try { storage = getStorage(); } catch { persistent = false; }
    const controls = [];
    function report() {
      const count = controls.filter(input => input.checked).length;
      note.textContent = `${count} of ${controls.length} checked. ${persistent ? 'Changes are saved in this browser. Edited steps start unchecked.' : 'Browser storage is unavailable; changes may be lost when you reload.'}`;
    }
    for (const item of [...list.children]) {
      // Content identity survives reordering but never applies an old check to a revised task.
      const identity = item.textContent.replace(/\s+/g, ' ').trim();
      // Recurring conditions stay in priority order but cannot be completed once.
      if (/\bOngoing:/.test(identity)) continue;
      const key = `aoe-mobile:priorities:v1:${identity}`;
      const title = item.querySelector('strong')?.textContent || identity;
      const label = doc.createElement('label');
      label.className = 'priority-check-row';
      const input = doc.createElement('input');
      input.type = 'checkbox';
      input.setAttribute('aria-label', `Mark complete: ${title}`);
      try { input.checked = storage?.getItem(key) === '1'; } catch { persistent = false; }
      const content = doc.createElement('span');
      content.className = 'priority-check-content';
      while (item.firstChild) content.append(item.firstChild);
      label.append(input, content);
      item.append(label);
      controls.push(input);
      input.addEventListener('change', () => {
        try {
          if (!storage) throw new Error('Storage unavailable');
          if (input.checked) storage.setItem(key, '1');
          else storage.removeItem(key);
          persistent = true;
        } catch { persistent = false; }
        report();
      });
    }
    report();
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { initPriorityChecklist };
  else initPriorityChecklist(document, () => window.localStorage);
})();

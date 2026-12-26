(() => {
  'use strict';
  const levelInput = document.getElementById('bm-level');
  const futureInput = document.getElementById('show-future');
  const stages = [...document.querySelectorAll('.level-stage')];
  const cards = [...document.querySelectorAll('#macros .macro-card, #macros .spell-card')];
  if (!levelInput || !futureInput) return;

  document.querySelectorAll('.level-tools, .macro-tools, .copy-macro').forEach(el => { el.hidden = false; });
  let previewLevel = 34;
  function updateLevel() {
    const requested = Number(levelInput.value);
    if (!Number.isInteger(requested) || requested < 34 || requested > 60) {
      document.getElementById('level-status').textContent = 'Enter a whole level from 34 to 60.';
      levelInput.setAttribute('aria-invalid', 'true');
      return;
    }
    levelInput.removeAttribute('aria-invalid');
    previewLevel = requested;
    const current = stages.filter(el => Number(el.dataset.level) <= previewLevel).at(-1);
    const next = stages.find(el => Number(el.dataset.level) > previewLevel);
    stages.forEach(el => el.classList.toggle('current-stage', el === current));
    document.getElementById('current-stage').href = '#' + current.id;
    document.getElementById('level-status').textContent = `Previewing level ${previewLevel}. ${next ? `Next toolkit stage: level ${next.dataset.level}.` : 'Final leveling stage.'} Talent requirements still apply.`;
    updateCards();
  }
  function updateCards() {
    cards.forEach(el => { el.hidden = !futureInput.checked && Number(el.dataset.minLevel) > previewLevel; });
    const visible = cards.filter(el => !el.hidden).length;
    document.getElementById('macro-count').textContent = `${visible} of ${cards.length} buttons shown · level ${previewLevel} preview. Talent and tome requirements are listed on each card.`;
  }
  function openAncestors(target) {
    for (let parent = target; parent; parent = parent.parentElement) {
      if (parent.tagName === 'DETAILS') parent.open = true;
    }
  }
  function revealHash() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    openAncestors(target);
    if (target?.matches('.macro-card, .spell-card') && target.hidden) {
      futureInput.checked = true;
      updateCards();
      target.scrollIntoView({ block: 'start' });
    }
  }
  levelInput.addEventListener('input', updateLevel);
  futureInput.addEventListener('change', () => { updateCards(); });
  window.addEventListener('hashchange', revealHash);
  // A second click on the same hash does not dispatch hashchange.
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', () => {
      const target = document.getElementById(link.hash.slice(1));
      openAncestors(target);
      if (target?.hidden) {
        futureInput.checked = true;
        updateCards();
      }
    });
  });
  document.querySelectorAll('.copy-macro').forEach(button => {
    button.addEventListener('click', async () => {
      const card = button.closest('.macro-card');
      const code = card.querySelector('code');
      const status = document.getElementById('copy-status');
      try {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(code.textContent);
        button.textContent = 'Copied';
        const title = card.querySelector('h3')?.textContent || card.querySelector('.eyebrow').textContent;
        status.textContent = `${title} copied. Paste it into a new in-game macro.`;
        setTimeout(() => { button.textContent = 'Copy macro'; }, 2000);
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        code.parentElement.focus();
        button.textContent = 'Text selected';
        status.textContent = 'Clipboard access is unavailable. The macro text is selected; press Command+C or Ctrl+C to copy.';
      }
    });
  });
  updateLevel();
  revealHash();
})();

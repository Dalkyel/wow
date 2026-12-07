(() => {
  'use strict';
  const menus = [...document.querySelectorAll('.site-menu')];
  const close = (menu, restoreFocus = false) => {
    menu.open = false;
    if (restoreFocus) menu.querySelector('summary').focus({ preventScroll: true });
  };
  for (const menu of menus) {
    // Close before opening a dialog so its return-focus target is the visible summary.
    menu.addEventListener('click', event => {
      const item = event.target.closest('.site-menu-links a, .site-menu-links button');
      if (item) close(menu, true);
    }, true);
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) {
        event.preventDefault();
        event.stopPropagation();
        close(menu, true);
      }
    });
  }
  document.addEventListener('pointerdown', event => {
    for (const menu of menus) {
      if (menu.open && !menu.contains(event.target)) close(menu);
    }
  });
  document.addEventListener('focusin', event => {
    for (const menu of menus) {
      if (menu.open && !menu.contains(event.target)) close(menu);
    }
  });

  // Secondary pages link to the existing home-page views without duplicating them.
  const targets = {
    '#journal': 'btn-log', '#quests': 'btn-quests', '#roleplay': 'btn-open-roleplay',
    '#map': 'btn-map', '#figures': 'btn-figures', '#connections': 'btn-connections',
    '#notable': 'btn-stars',
  };
  function openLinkedView() {
    if (location.hash.startsWith('#quest=')) {
      const questId = new URLSearchParams(location.hash.slice(1)).get('quest');
      window.QuestLog?.openQuest(questId);
      return;
    }
    const id = targets[location.hash];
    if (id) document.getElementById(id)?.click();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', openLinkedView, { once: true });
  } else openLinkedView();
  window.addEventListener('hashchange', openLinkedView);
})();

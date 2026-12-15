const test = require('node:test');
const assert = require('node:assert/strict');
const { initPriorityChecklist } = require('../aoe-mobile/priority-checklist.js');

// A minimal DOM fixture exercises storage and task identity without browser dependencies.
function fixture(texts) {
  function element(text = '') {
    return {
      textContent: text, children: [], dataset: {}, attrs: {}, checked: false,
      classList: { add() {} },
      append(...nodes) {
        for (const node of nodes) {
          if (node.parent) node.parent.children.splice(node.parent.children.indexOf(node), 1);
          this.children.push(node); node.parent = this;
        }
      },
      get firstChild() { return this.children[0]; },
      setAttribute(key, value) { this.attrs[key] = value; },
      addEventListener(event, handler) { this[event] = handler; },
      querySelector() { return { textContent: this.textContent.split('.')[0] }; },
      before(node) { this.note = node; }
    };
  }
  const list = element();
  texts.forEach(text => { const item = element(text); item.append(element(text)); list.append(item); });
  const doc = { querySelector: () => list, createElement: () => element() };
  const inputs = () => list.children.map(item => item.children[0]?.children[0]).filter(input => input?.type === 'checkbox');
  return { doc, list, inputs };
}
function cache() {
  const data = new Map();
  return { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) };
}

test('priority checks persist through reload and reordering; unchecking persists too', () => {
  const storage = cache();
  const first = fixture(['Finish Embassy. Budget: building.', 'Finish research. Budget: research.']);
  initPriorityChecklist(first.doc, () => storage);
  assert.equal(first.inputs()[0].attrs['aria-label'], 'Mark complete: Finish Embassy');
  first.inputs()[0].checked = true; first.inputs()[0].change();
  const reload = fixture(['Finish research. Budget: research.', 'Finish Embassy. Budget: building.']);
  initPriorityChecklist(reload.doc, () => storage);
  assert.deepEqual(reload.inputs().map(input => input.checked), [false, true]);
  assert.match(reload.list.note.textContent, /1 of 2 checked/);
  reload.inputs()[1].checked = false; reload.inputs()[1].change();
  const again = fixture(['Finish Embassy. Budget: building.']);
  initPriorityChecklist(again.doc, () => storage);
  assert.equal(again.inputs()[0].checked, false);
});

test('revised tasks start unchecked and initialization does not duplicate controls', () => {
  const storage = cache();
  const first = fixture(['Embassy to 15.']);
  initPriorityChecklist(first.doc, () => storage);
  first.inputs()[0].checked = true; first.inputs()[0].change();
  const revised = fixture(['Embassy to 16.']);
  initPriorityChecklist(revised.doc, () => storage);
  assert.equal(revised.inputs()[0].checked, false);
  const input = revised.inputs()[0];
  initPriorityChecklist(revised.doc, () => storage);
  assert.equal(revised.inputs()[0], input);
});

test('blocked storage leaves checkboxes usable with honest persistence feedback', () => {
  const blocked = fixture(['Finish research.']);
  initPriorityChecklist(blocked.doc, () => { throw new Error('Denied'); });
  blocked.inputs()[0].checked = true; blocked.inputs()[0].change();
  assert.match(blocked.list.note.textContent, /1 of 1 checked.*storage is unavailable/);
  const quota = fixture(['Finish Embassy.']);
  initPriorityChecklist(quota.doc, () => ({ getItem() { return null; }, setItem() { throw new Error('Quota'); } }));
  quota.inputs()[0].checked = true; quota.inputs()[0].change();
  assert.match(quota.list.note.textContent, /storage is unavailable/);
  initPriorityChecklist({ querySelector: () => null }, () => { throw new Error('Should not run'); });
});


test('ongoing responsibilities have no checkbox and do not count toward completion', () => {
  const page = fixture(['Protect gathering. Ongoing: preserve recovery.', 'Finish research.']);
  initPriorityChecklist(page.doc, cache);
  assert.equal(page.inputs().length, 1);
  assert.equal(page.list.children[0].children[0].textContent, 'Protect gathering. Ongoing: preserve recovery.');
  page.inputs()[0].checked = true; page.inputs()[0].change();
  assert.match(page.list.note.textContent, /1 of 1 checked/);
});


test('generated page versions local assets using their current contents', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const { createHash } = require('node:crypto');
  const root = path.resolve(__dirname, '..', 'aoe-mobile');
  const page = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const name of ['guide.css', 'guide.js', 'priority-checklist.js']) {
    const version = createHash('sha256').update(fs.readFileSync(path.join(root, name))).digest('hex').slice(0, 12);
    assert.ok(page.includes(`${name}?v=${version}`), `Stale asset URL for ${name}`);
  }
});

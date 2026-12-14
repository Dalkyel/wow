const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { inline, markdown } = require('../scripts/sync-aoe-mobile.cjs');
const root = path.resolve(__dirname, '..');

test('content rendering escapes HTML and rejects executable link protocols', () => {
  assert.equal(inline('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
  assert.match(inline('[unsafe](javascript:alert)'), /href="#"/);
  assert.match(inline('[safe](https://example.com/?x=1&y=2)'), /href="https:\/\/example.com\/\?x=1&amp;y=2"/);
  assert.equal(inline('**Current** `level < 13`'), '<strong>Current</strong> <code>level &lt; 13</code>');
});

test('tables and lists retain all cells and reject uneven table input', () => {
  const html = markdown('|Hero|Level|\n|---|---:|\n|Mulan|30|\n\n1. Inspect cap\n2. Check XP\n\n- [ ] Confirm completion');
  assert.match(html, /<th scope="col">Level<\/th>/);
  assert.match(html, /<td>Mulan<\/td><td>30<\/td>/);
  assert.match(html, /<ol><li>Inspect cap<\/li><li>Check XP<\/li><\/ol>/);
  assert.match(html, /☐ Confirm completion/);
  assert.throws(() => markdown('|Hero|Level|\n|---|---|\n|Mulan|'), /Unequal table widths/);
});

test('every action section is present in the offline page', () => {
  const page = fs.readFileSync(path.join(root, 'aoe-mobile/index.html'), 'utf8');
  let sectionCount = 0;
  for (const file of ['GUIDE.md', 'PLAYBOOK.md', 'CHEATSHEETS.md', 'TIPS.md']) {
    const source = fs.readFileSync(path.join(root, 'aoe-mobile', file), 'utf8');
    assert.match(page, new RegExp(markdown(source.split(/^## /m)[0].replace(/^# .*\n/, '')).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    for (const part of source.split(/^## /m).slice(1)) {
      const newline = part.indexOf('\n');
      assert.ok(page.includes(markdown(part.slice(newline + 1))), `${file}: missing section body`);
      sectionCount++;
    }
  }
  assert.equal((page.match(/class="entry"/g) || []).length, sectionCount);
  assert.equal(fs.readFileSync(path.join(root, 'aoe-mobile/GUIDE.md'), 'utf8'), fs.readFileSync(path.join(root, 'AOE_Mobile_Master_Strategy.md'), 'utf8'));
  assert.doesNotMatch(page, /<script[^>]+src="https?:/);
  assert.match(page, /Free-to-play only/);
});

test('progression paths are readable in order without provenance clutter', () => {
  const page = fs.readFileSync(path.join(root, 'aoe-mobile/index.html'), 'utf8');
  assert.doesNotMatch(page, /IMG_\d+|photograph|cross-reference audit|Research review/i);
  for (const id of ['master-civilization-advance-from-town-center-18', 'master-economy-fund-your-next-unlock', 'master-army-finish-and-field-advanced-archers']) {
    assert.ok(page.includes(`href="#${id}"`));
    const start = page.indexOf(`id="${id}">`);
    assert.ok(start >= 0, `Path should exist while collapsed: ${id}`);
    const end = page.indexOf('</details>', start);
    assert.match(page.slice(start, end), /<ol><li>/);
  }
  assert.doesNotMatch(page, /<details\b[^>]*\bopen(?:[\s=>])/);
  assert.ok(page.indexOf('id="master"') < page.indexOf('id="cheatsheets"'));
});

test('reader prose keeps spaces around numbers and duration components', () => {
  for (const file of ['GUIDE.md', 'PLAYBOOK.md', 'CHEATSHEETS.md', 'TIPS.md']) {
    const prose = fs.readFileSync(path.join(root, 'aoe-mobile', file), 'utf8')
      .replace(/\]\([^\n]*?\)|`[^`\n]*`/g, '');
    assert.doesNotMatch(prose, /\b[A-Za-z]{2,}\d/, `${file}: word or label joined to a number`);
    assert.doesNotMatch(prose, /\d[dhms]\d/, `${file}: joined duration components`);
    assert.doesNotMatch(prose, /,[A-Za-z]/, `${file}: missing space after comma`);
  }
  const page = fs.readFileSync(path.join(root, 'aoe-mobile/index.html'), 'utf8');
  const hero = page.match(/<header class="hero">([\s\S]*?)<\/header>/)[1].replace(/<[^>]*>/g, ' ');
  assert.doesNotMatch(hero, /\b[A-Za-z]{2,}\d/);
});


test('reference research stays in files and outside page navigation and search', () => {
  const page = fs.readFileSync(path.join(root, 'aoe-mobile/index.html'), 'utf8');
  for (const id of ['heroes', 'hero-library', 'account']) {
    assert.ok(!page.includes(`id="${id}"`));
    assert.ok(!page.includes(`href="#${id}`));
  }
  for (const file of ['ACCOUNT.md', 'HEROES.md', 'HERO_LIBRARY.md', 'HERO_COMPARISON.md', 'TREE_LIBRARY.md', 'RESEARCH.md']) {
    const reference = fs.readFileSync(path.join(root, 'aoe-mobile', file), 'utf8');
    const heading = reference.match(/^# (.+)/)[1];
    assert.ok(!page.includes(`<h2>${heading}</h2>`));
    assert.ok(reference.length > 100, `${file} should remain available`);
  }
  const ids = new Set([...page.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
  for (const match of page.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(ids.has(match[1]), `Broken in-page link: ${match[1]}`);
  }
});

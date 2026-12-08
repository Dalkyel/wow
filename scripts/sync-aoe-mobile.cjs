// Build the offline page from the maintained Markdown. No remote scripts or runtime fetches.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug = value => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const safeURL = value => /^(https?:\/\/|#)/i.test(value) ? escape(value) : '#';

function inline(value) {
  const tokens = [];
  const token = html => `\u0000${tokens.push(html) - 1}\u0000`;
  let source = value.replace(/`([^`]+)`/g, (_, code) => token(`<code>${escape(code)}</code>`));
  source = source.replace(/\[([^\]]+)\]\(([^\s)]+)\)/g, (_, label, url) => token(`<a href="${safeURL(url)}">${escape(label)}</a>`));
  source = source.replace(/https?:\/\/[^\s<>\u0000]+/g, url => {
    const clean = url.replace(/[.,;]+$/, '');
    return token(`<a href="${safeURL(clean)}">${escape(clean)}</a>`) + url.slice(clean.length);
  });
  return escape(source).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\u0000(\d+)\u0000/g, (_, index) => tokens[Number(index)]);
}

// Deliberately bounded Markdown: headings, paragraphs, tables, flat lists and inline links/code.
// Raw HTML is always escaped. Extend this if maintained documents need another syntax.
function markdown(source) {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let index = 0;
  const tableRow = line => line.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim());
  const listMatch = line => line.match(/^\s*(?:([-*])\s+|(\d+)\.\s+)(.*)$/);
  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) { index++; continue; }
    if (/^#{1,6} /.test(line)) {
      const [, hashes, text] = line.match(/^(#{1,6}) (.*)$/);
      const level = Math.min(6, hashes.length + 1);
      out.push(`<h${level}>${inline(text)}</h${level}>`); index++; continue;
    }
    if (line.startsWith('|') && /^\|?\s*:?-{3,}/.test(lines[index + 1] || '')) {
      const headers = tableRow(line);
      index += 2;
      const rows = [];
      while (index < lines.length && lines[index].startsWith('|')) rows.push(tableRow(lines[index++]));
      if (rows.some(row => row.length !== headers.length)) throw new Error(`Unequal table widths near: ${line}`);
      out.push(`<div class="table-scroll" tabindex="0" role="region" aria-label="${escape(headers.join(', '))} table"><table data-columns="${headers.length}"><thead><tr>${headers.map(cell => `<th scope="col">${inline(cell)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${inline(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    const list = listMatch(line);
    if (list) {
      const tag = list[2] ? 'ol' : 'ul';
      const items = [];
      while (index < lines.length) {
        const item = listMatch(lines[index]);
        if (!item || Boolean(item[2]) !== Boolean(list[2])) break;
        items.push(`<li>${inline(item[3].replace(/^\[ \] /, '☐ '))}</li>`); index++;
      }
      out.push(`<${tag}>${items.join('')}</${tag}>`); continue;
    }
    const paragraph = [];
    while (index < lines.length && lines[index].trim() && !/^#{1,6} /.test(lines[index]) && !listMatch(lines[index]) && !lines[index].startsWith('|')) paragraph.push(lines[index++]);
    if (!paragraph.length) throw new Error(`Unsupported Markdown near: ${lines[index]}`);
    out.push(`<p>${inline(paragraph.join(' '))}</p>`);
  }
  return out.join('\n');
}

function build() {
  // The user-maintained V7 file is authoritative; GUIDE.md is its page-facing copy.
  fs.copyFileSync(path.join(root, 'AOE_Mobile_Master_Strategy_V7.md'), path.join(root, 'aoe-mobile', 'GUIDE.md'));
  const docs = [
    {id:'cheatsheets', file:'CHEATSHEETS.md', label:'Cheat sheets', kicker:'Keep this open while playing', description:'What to spend, what to save, who to invest in and which unlock comes next.'},
    {id:'playbook', file:'PLAYBOOK.md', label:'Recommendations', kicker:'A plan for this account', description:'Concrete priorities for your city, archer formation and gathering economy.'},
    {id:'tips', file:'TIPS.md', label:'Tips & tricks', kicker:'Make each resource go further', description:'Practical techniques, worked examples, event timing and mistakes to avoid.'},
    {id:'master', file:'GUIDE.md', label:'Master guide', kicker:'The current account reference', description:'Latest saved account data, mechanics and strategy. Superseded account values are replaced, not retained.'},
    {id:'research', file:'RESEARCH.md', label:'Research review', kicker:'Evidence before investment', description:'Dated sources, corroborated mechanics, conflicts and open questions.'},
    {id:'account', file:'ACCOUNT.md', label:'Current account', kicker:'Your saved state', description:'Latest recorded values, preferences and current unknowns.'},
  ];
  const counts = [];
  const content = docs.map(doc => {
    const source = fs.readFileSync(path.join(root, 'aoe-mobile', doc.file), 'utf8');
    const parts = source.split(/^## /m);
    const intro = parts.shift().replace(/^# .*\n/, '');
    const ids = new Set();
    const jumps = [];
    const sections = parts.map((part, index) => {
      const newline = part.indexOf('\n');
      const title = newline < 0 ? part : part.slice(0, newline);
      const body = newline < 0 ? '' : part.slice(newline + 1);
      const id = `${doc.id}-${slug(title)}`;
      if (ids.has(id)) throw new Error(`Duplicate heading: ${id}`);
      ids.add(id);
      jumps.push(`<a href="#${id}">${escape(title)}</a>`);
      const open = index === 0 && ['cheatsheets', 'playbook'].includes(doc.id);
      return `<details class="entry" id="${id}"${open ? ' open' : ''}><summary><h3>${escape(title)}</h3><span class="expand" aria-hidden="true">+</span></summary><div class="entry-body">${markdown(body)}</div></details>`;
    });
    counts.push(`${doc.label}: ${sections.length} sections`);
    return `<section class="document" id="${doc.id}" aria-labelledby="${doc.id}-title"><div class="document-heading"><p class="eyebrow">${doc.kicker}</p><h2 id="${doc.id}-title">${doc.label}</h2><p>${doc.description}</p></div><nav class="section-jumps" aria-label="${doc.label} topics">${jumps.join('')}</nav><div class="document-intro">${markdown(intro)}</div>${sections.join('\n')}</section>`;
  }).join('\n');
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Dalkyel’s Age of Empires Mobile strategy guide, free-to-play progression plan and sourced mechanics review."><title>Age of Empires Mobile · Dalkyel’s Strategy Desk</title><link rel="stylesheet" href="guide.css"><script src="guide.js" defer></script></head>
<body><a class="skip" href="#main">Skip to guide</a>
<div class="shell"><aside class="sidebar"><a class="project-link" href="../index.html">Project home</a><div class="brand-mark" aria-hidden="true">A<span>OE</span></div><p class="eyebrow">Age of Empires Mobile</p><p class="sidebar-title">Strategy<br>desk.</p><p class="sidebar-sub">Dalkyel · Empire #499<br>Kyuno</p><nav aria-label="Guide sections">${docs.map(doc => `<a href="#${doc.id}">${doc.label}</a>`).join('')}</nav><div class="sidebar-note"><strong>Free-to-play only</strong><p>City growth, alliance combat and the road to TC17.</p></div><a class="source-link" href="https://aoemobile.com/">Official game site</a></aside>
<main id="main"><header class="hero"><div class="hero-meta"><span>Strategy guide · V8.1</span><span>Updated December 7, 2026</span></div><p class="eyebrow">Free-to-play strategy</p><h1>Spend, save<br><em>and progress.</em></h1><p class="hero-copy">Item-by-item spending policies, hero investment priorities and practical tips for Dalkyel’s city, gathering economy and alliance combat. The full V8.1 reference sits alongside the advice.</p><a class="primary-link" href="#cheatsheets-inventory-and-spending-cheat-sheet">Open spending cheat sheet</a> <a class="secondary-link" href="#playbook-recommended-priorities-for-this-account">See recommended priorities</a></header>
<section class="snapshot" aria-label="Current saved account"><div><span>Town Center</span><strong>13 → 14</strong><small>Upgrading · 18:42:44 at capture</small></div><div><span>Account power</span><strong>553,116</strong><small>Last photographed; not refreshed</small></div><div><span>VIP / earned coins</span><strong>5 / 9,160</strong><small>Latest recorded balance</small></div><div><span>Next strategic unlocks</span><strong>T3 · 4th march</strong><small>Then TC17’s third hero slot</small></div></section>
<div class="evidence-note"><strong>Current saved data only.</strong> Each field keeps its latest recorded value; superseded values are removed. This is not live account access. Missing measurements and unconfirmed completions remain marked. V8.1 reviewed from 36 screenshots on December 7, 2026. Banked resources, cargo and visible pack totals are kept separate.</div>
<div class="toolbar" hidden><label for="guide-search">Find in this guide<input id="guide-search" type="search" placeholder="Try gathering, VIP, Attila…" autocomplete="off"></label><div class="toolbar-actions"><button id="expand-all" type="button">Expand all</button><button id="collapse-all" type="button">Collapse all</button><button id="print-guide" type="button">Print guide</button></div><p id="search-status" role="status" aria-live="polite"></p></div>
<noscript><p class="evidence-note">All content is available offline. Open any section below to read it. Search and print controls require JavaScript.</p></noscript>
${content}<p id="no-results" hidden>No matching sections. Try a hero name or a shorter search.</p>
<footer><strong>Your account is the reference.</strong><p>New screenshots update the evidence, the consolidation and the next actions. Community sources guide questions; they do not establish your account’s current state.</p><a href="#main">Back to top</a></footer></main></div></body></html>\n`;
  fs.writeFileSync(path.join(root, 'aoe-mobile', 'index.html'), html);
  console.log(counts.join('\n'));
  return html;
}
if (require.main === module) build();
module.exports = { inline, markdown, build };

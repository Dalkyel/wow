// Build the offline page from the maintained Markdown. No remote scripts or runtime fetches.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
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
  require('./sync-aoe-heroes.cjs').buildHeroLibrary();
  require('./sync-aoe-trees.cjs').buildTreeLibrary();
  // The master guide is authoritative; GUIDE.md is its page-facing copy.
  fs.copyFileSync(path.join(root, 'AOE_Mobile_Master_Strategy.md'), path.join(root, 'aoe-mobile', 'GUIDE.md'));
  const docs = [
    {id:'master', file:'GUIDE.md', label:'Progression guide', kicker:'Follow these steps', description:'Understand the terms, then follow the steps for your city, economy and army.'},
    {id:'cheatsheets', file:'CHEATSHEETS.md', label:'Cheat sheets', kicker:'Quick decisions while playing', description:'Quick answers about items, teams, upgrades and what can wait.'},
    {id:'playbook', file:'PLAYBOOK.md', label:'Priorities', kicker:'When upgrades compete', description:'Choose what comes first and what to do when a requirement blocks you.'},
    {id:'tips', file:'TIPS.md', label:'Tips & tricks', kicker:'Make each resource go further', description:'Useful habits for speedups, gathering, events and affordable combat.'},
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
      return `<details class="entry" id="${id}"><summary><h3>${escape(title)}</h3><span class="expand" aria-hidden="true">+</span></summary><div class="entry-body">${markdown(body)}</div></details>`;
    });
    counts.push(`${doc.label}: ${sections.length} sections`);
    return `<section class="document" id="${doc.id}" aria-labelledby="${doc.id}-title"><div class="document-heading"><p class="eyebrow">${doc.kicker}</p><h2 id="${doc.id}-title">${doc.label}</h2><p>${doc.description}</p></div><nav class="section-jumps" aria-label="${doc.label} topics">${doc.id === 'hero-library' ? '' : jumps.join('')}</nav><div class="document-intro">${markdown(intro)}</div>${sections.join('\n')}</section>`;
  }).join('\n');
  // Changed assets get new URLs so mobile caches cannot retain old checklist rules.
  const assetURL = name => `${name}?v=${createHash('sha256').update(fs.readFileSync(path.join(root, 'aoe-mobile', name))).digest('hex').slice(0, 12)}`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Dalkyel’s Age of Empires Mobile strategy guide, step-by-step civilization, economy and army progression plan."><title>Age of Empires Mobile · Dalkyel’s Strategy Desk</title><link rel="stylesheet" href="${assetURL('guide.css')}"><script src="${assetURL('guide.js')}" defer></script><script src="${assetURL('priority-checklist.js')}" defer></script></head>
<body><a class="skip" href="#main">Skip to guide</a>
<div class="shell"><aside class="sidebar"><a class="project-link" href="../index.html">Project home</a><div class="brand-mark" aria-hidden="true">A<span>OE</span></div><p class="eyebrow">Age of Empires Mobile</p><p class="sidebar-title">Strategy<br>desk.</p><p class="sidebar-sub">Dalkyel · Empire #499<br>[FRE] SilverPhoenix</p><nav aria-label="Guide sections">${docs.map(doc => `<a href="#${doc.id}">${doc.label}</a>`).join('')}<a href="#master-start-here-understand-the-plan">Game words explained</a><a href="#cheatsheets-events-and-modes-choose-a-useful-activity">Events and modes</a><a href="#master-pve">Game-controlled enemies (PvE)</a><a href="#master-missing-information-make-the-next-upgrade-clearer">Missing information</a></nav><div class="sidebar-note"><strong>Free-to-play only</strong><p>Build the Town Center 27 prerequisites and keep five teams productive.</p></div></aside>
<main id="main"><header class="hero"><div class="hero-meta"><span>Your progression plan</span><span>Updated December 31, 2026</span></div><p class="eyebrow">Free-to-play strategy</p><h1>Build your city.<br><em>Strengthen your army.</em></h1><p class="hero-copy">Town Center 26 is complete. Build the Warehouse/Market and Tavern/Walls branches, correct Attila’s Archer gear and keep resources available for healing. Follow clear steps for each part of your account.</p><a class="primary-link" href="#playbook-priorities-what-to-advance-next">Choose your next priority</a></header>
<section class="snapshot" aria-label="Your progression goals"><div><span>City</span><strong>Prepare Town Center 27</strong><small>Warehouse / Market 26 and Tavern 26 → Walls 26</small></div><div><span>Main army</span><strong>Field Advanced Archers</strong><small>Keep healthy troops and healing resources ready</small></div><div><span>Economy</span><strong>Keep five teams useful</strong><small>Four gathering teams; main Archers gather when free</small></div><div><span>Coin reserve</span><strong>6,000</strong><small>Keep these Empire Coins saved</small></div></section>
<nav class="path-links" aria-label="Choose a progression path"><a href="#master-civilization-prepare-town-center-27"><strong>1. Civilization</strong><span>Complete both prerequisite branches</span></a><a href="#master-economy-development"><strong>2. Economy</strong><span>Gather what the next purchase needs</span></a><a href="#master-army-finish-and-field-advanced-archers"><strong>3. Army</strong><span>Use available troops and keep healing affordable</span></a></nav>
<div class="toolbar" hidden><label for="guide-search">Find in this guide<input id="guide-search" type="search" placeholder="Try gathering, VIP, Attila…" autocomplete="off"></label><div class="toolbar-actions"><button id="expand-all" type="button">Expand all</button><button id="collapse-all" type="button">Collapse all</button><button id="print-guide" type="button">Print guide</button></div><p id="search-status" role="status" aria-live="polite"></p></div>
<noscript><p>Read the steps below. The guide works offline; search and print controls need JavaScript.</p></noscript>
${content}<p id="no-results" hidden>No matching sections. Try a hero name or a shorter search.</p>
<footer><strong>Keep the next useful step funded.</strong><p>Finish the required buildings, improve useful heroes and let gathering fund your next step.</p><a href="#main">Back to top</a></footer></main></div></body></html>\n`;
  fs.writeFileSync(path.join(root, 'aoe-mobile', 'index.html'), html);
  console.log(counts.join('\n'));
  return html;
}
if (require.main === module) build();
module.exports = { inline, markdown, build };

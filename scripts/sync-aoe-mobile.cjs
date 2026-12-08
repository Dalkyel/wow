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
      out.push(`<div class="table-scroll" tabindex="0" role="region" aria-label="${escape(headers.join(', '))} table"><table><thead><tr>${headers.map(cell => `<th scope="col">${inline(cell)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${inline(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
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
  const docs = [
    {id:'playbook', file:'PLAYBOOK.md', label:'Playbook', kicker:'Put it into practice', description:'Your next session, progression roadmap, tips and a spending cheat sheet.'},
    {id:'master', file:'GUIDE.md', label:'Master guide', kicker:'The complete consolidation', description:'All 18 V7 sections. Historical observations and unresolved mechanics retain their original qualifiers; read the research review for current confidence.'},
    {id:'research', file:'RESEARCH.md', label:'Research review', kicker:'Evidence before investment', description:'Dated sources, corroborated mechanics, conflicts and open questions.'},
    {id:'progress', file:'PROGRESS.md', label:'Progress log', kicker:'A record that grows with you', description:'Account evidence, confirmed preferences and the screenshots needed next.'},
  ];
  const counts = [];
  const content = docs.map(doc => {
    const source = fs.readFileSync(path.join(root, 'aoe-mobile', doc.file), 'utf8');
    const parts = source.split(/^## /m);
    const intro = parts.shift().replace(/^# .*\n/, '');
    const ids = new Set();
    const sections = parts.map((part, index) => {
      const newline = part.indexOf('\n');
      const title = newline < 0 ? part : part.slice(0, newline);
      const body = newline < 0 ? '' : part.slice(newline + 1);
      const id = `${doc.id}-${slug(title)}`;
      if (ids.has(id)) throw new Error(`Duplicate heading: ${id}`);
      ids.add(id);
      return `<details class="entry" id="${id}"${doc.id === 'playbook' && index < 2 ? ' open' : ''}><summary><h3>${escape(title)}</h3><span class="expand" aria-hidden="true">+</span></summary><div class="entry-body">${markdown(body)}</div></details>`;
    });
    counts.push(`${doc.label}: ${sections.length} sections`);
    return `<section class="document" id="${doc.id}" aria-labelledby="${doc.id}-title"><div class="document-heading"><p class="eyebrow">${doc.kicker}</p><h2 id="${doc.id}-title">${doc.label}</h2><p>${doc.description}</p></div><div class="document-intro">${markdown(intro)}</div>${sections.join('\n')}</section>`;
  }).join('\n');
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Dalkyel’s Age of Empires Mobile strategy guide, free-to-play progression plan and sourced mechanics review."><title>Age of Empires Mobile · Dalkyel’s Strategy Desk</title><link rel="stylesheet" href="guide.css"><script src="guide.js" defer></script></head>
<body><a class="skip" href="#main">Skip to guide</a>
<div class="shell"><aside class="sidebar"><a class="project-link" href="../index.html">Project home</a><div class="brand-mark" aria-hidden="true">A<span>OE</span></div><p class="eyebrow">Age of Empires Mobile</p><p class="sidebar-title">Strategy<br>desk.</p><p class="sidebar-sub">Dalkyel · Empire #499<br>Kyuno</p><nav aria-label="Guide sections">${docs.map(doc => `<a href="#${doc.id}">${doc.label}</a>`).join('')}</nav><div class="sidebar-note"><strong>Free-to-play only</strong><p>City growth, alliance combat and the road to TC17.</p></div><a class="source-link" href="https://aoemobile.com/">Official game site</a></aside>
<main id="main"><header class="hero"><div class="hero-meta"><span>Personal strategy guide</span><span>Updated December 7, 2026</span></div><p class="eyebrow">Build with a purpose</p><h1>A stronger empire.<br><em>One useful unlock at a time.</em></h1><p class="hero-copy">A complete account reference and practical plan for city growth, heroes, gathering and alliance combat. Built from your V7 guide. Ready to grow with your next session.</p><a class="primary-link" href="#playbook-your-next-session">Plan my next session</a></header>
<section class="snapshot" aria-label="Last reported account snapshot"><div><span>Town Center</span><strong>12 → 13</strong><small>Upgrade queued · unconfirmed</small></div><div><span>Account power</span><strong>524,686</strong><small>Last V7 observation</small></div><div><span>VIP / earned coins</span><strong>5 / 8,485</strong><small>Historical balance</small></div><div><span>Next strategic unlocks</span><strong>T3 · 4th march</strong><small>Then TC17’s third hero slot</small></div></section>
<div class="evidence-note"><strong>Know what is known.</strong> Account values are reported by V7, with original capture times unknown. No new screenshots have been reviewed. Research checked December 7, 2026; unresolved mechanics are flagged in the review.</div>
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

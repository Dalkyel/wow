const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderAbilities(data) {
  const ids = new Set();
  const sources = new Map(data.sources.map(s => [s.id, s]));
  const rows = data.entries.map(a => {
    if (!a.id || ids.has(a.id) || (a.rank !== null && (!Number.isInteger(a.rank) || a.rank < 1))) throw new Error('Invalid ability: ' + a.id);
    ids.add(a.id);
    const citations = a.researchSources.map(id => {
      if (!sources.has(id)) throw new Error('Unknown research source: ' + id);
      return `<a href="#ability-source-${escape(id)}">${escape(sources.get(id).title)}</a>`;
    }).join(' · ');
    const audit = a.audit ? `<details class="ability-audit"><summary>Mechanics check · ${a.audit.status === 'group-contents-unconfirmed' ? 'expand group in game' : 'reviewed ' + escape(a.audit.checkedOn)}</summary><p>${escape(a.audit.mechanics)}</p></details>` : '';
    return `<tr><th scope="row">${escape(a.name)}</th><td>${escape(a.category)}<br>${a.rank === null ? 'Rank unconfirmed' : 'Rank ' + a.rank}<br><small>${escape(a.kind)}</small></td><td>${escape(a.rotationRole)}${a.macroAnchor ? ` <a href="#${escape(a.macroAnchor)}">${a.buttonType === 'spell' ? 'Open spell button' : 'Open macro'} →</a>` : ''}${audit}${citations ? `<br><small>${citations}</small>` : ''}</td></tr>`;
  }).join('\n');
  return `<section id="known-abilities" class="section" aria-labelledby="known-abilities-title">
<p class="eyebrow">KNOWN ABILITIES · ${escape(data.observedOn)}</p><h2 id="known-abilities-title">Your confirmed abilities &amp; button cross-reference.</h2>
<p>${escape(data.observationSummary)} Combat roles and recommendations are supported by the linked research. <a href="abilities.json">Open the ability database (JSON)</a>.</p>
<p>${escape(data.coverageSummary)}</p>
${data.auditSummary ? `<aside class="callout"><strong>${data.auditSummary.reviewedEntries} / ${data.entries.length} recorded entries audited.</strong> ${escape(data.auditSummary.method)} ${escape(data.auditSummary.numericalLimits)}</aside>` : ''}
<details><summary>Ability and usage notes</summary><ul>${data.limitations.map(x=>`<li>${escape(x)}</li>`).join('')}</ul></details>
<div class="table-scroll"><table class="button-reference"><caption>Ability → recorded rank → role and macro</caption><thead><tr><th scope="col">Entry</th><th scope="col">Ability details</th><th scope="col">How to use it</th></tr></thead><tbody>${rows}</tbody></table></div>
<details><summary>Research checked ${escape(data.researchCheckedOn)}</summary><ul>${data.sources.map(s=>`<li id="ability-source-${escape(s.id)}"><a href="${escape(s.url)}">${escape(s.title)}</a></li>`).join('')}</ul><p>Blizzard supports the Forever cooldown and trap changes. The leveling guide informs practical priorities; community spell references inform situational effects. Classic macro examples support command patterns only. The existing macros are user-tested; new combinations and optional variants still need an in-game check.</p></details>
</section>`;
}
function syncAbilities() {
  const data = JSON.parse(fs.readFileSync(path.join(root, 'leveling/abilities.json'), 'utf8'));
  const file = path.join(root, 'leveling/beast-mastery.html');
  const html = fs.readFileSync(file, 'utf8');
  const marker = /<!-- known-abilities:start -->[^]*?<!-- known-abilities:end -->/;
  if (!marker.test(html)) throw new Error('Missing ability publication markers');
  const output = html.replace(marker, '<!-- known-abilities:start -->\n' + renderAbilities(data) + '\n<!-- known-abilities:end -->');
  if (output !== html) fs.writeFileSync(file, output);
  return data;
}
if (require.main === module) console.log(`Published ${syncAbilities().entries.length} observed spellbook entries`);
module.exports = {renderAbilities, syncAbilities};

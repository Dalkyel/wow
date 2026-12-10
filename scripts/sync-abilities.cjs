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
    return `<tr><th scope="row">${escape(a.name)}</th><td>${escape(a.category)}<br>${a.rank === null ? 'No numeric rank shown' : 'Rank ' + a.rank}<br><small>${escape(a.kind)} · ${escape(a.sourceImage)}</small></td><td>${escape(a.rotationRole)}${a.macroAnchor ? ` <a href="#${escape(a.macroAnchor)}">Open macro →</a>` : ''}${citations ? `<br><small>${citations}</small>` : ''}</td></tr>`;
  }).join('\n');
  return `<section id="known-abilities" class="section" aria-labelledby="known-abilities-title">
<p class="eyebrow">SPELLBOOK OBSERVATION · DECEMBER 9, 2026</p><h2 id="known-abilities-title">Your confirmed abilities &amp; macro cross-reference.</h2>
<p>${data.entries.length} visible entries from your four photos, including three collapsed groups. Summon Hawk rank 1 is confirmed learned. Numeric ranks below come from the photos; combat roles come from the linked research. <a href="abilities.json">Open the ability database (JSON)</a>.</p>
<p>Hawk / Arcane, Aimed / Multi, Sting / Concussive, Mend Pet, Freezing Trap and the melee toolkit all have their named components visible. Aspect and Pet Utilities are collapsed: check Hawk/Cheetah and Call/Revive separately before relying on those branches. Rapid Fire, Feign Death, Intimidation and Bestial Wrath remain future or unconfirmed additions.</p>
<details><summary>Evidence limits</summary><ul>${data.limitations.map(x=>`<li>${escape(x)}</li>`).join('')}</ul></details>
<div class="table-scroll"><table class="button-reference"><caption>Visible entry → photographed rank → role and macro</caption><thead><tr><th scope="col">Entry</th><th scope="col">Evidence</th><th scope="col">How to use it</th></tr></thead><tbody>${rows}</tbody></table></div>
<details><summary>Research checked December 9</summary><ul>${data.sources.map(s=>`<li id="ability-source-${escape(s.id)}"><a href="${escape(s.url)}">${escape(s.title)}</a></li>`).join('')}</ul><p>Blizzard supports the Forever cooldown and trap changes. The leveling guide informs practical priorities; community spell references inform situational effects. Classic macro examples support command patterns only. The macros still need an in-game check.</p></details>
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

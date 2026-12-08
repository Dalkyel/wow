// Generate the readable hero library from the maintained catalog.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const routes = new Set(['Normal might', 'Active might', 'Counter might', 'Strategy follow-up', 'Active strategy', 'Armor support', 'Might support', 'Strategy support', 'Adaptive support', 'Gathering', 'Hold preview']);
function buildHeroLibrary() {
  const { heroes } = JSON.parse(fs.readFileSync(path.join(root, 'aoe-mobile/hero-catalog.json'), 'utf8'));
  const seen = new Set();
  for (const hero of heroes) {
    if (!hero.name || seen.has(hero.name)) throw new Error(`Missing or duplicate hero: ${hero.name}`);
    seen.add(hero.name);
    if (!routes.has(hero.route)) throw new Error(`Unknown talent direction for ${hero.name}`);
    if (hero.preview !== (hero.route === 'Hold preview')) throw new Error(`Preview investment rule missing: ${hero.name}`);
    if (hero.pool.length !== 6 || new Set(hero.pool.map(s => s.name)).size !== 6) throw new Error(`Incomplete skill pool: ${hero.name}`);
    if (hero.pool.some(s => ![25, 38, 56].includes(s.level))) throw new Error(`Unknown skill gate: ${hero.name}`);
  }
  const active = heroes.filter(h => !h.preview).sort((a, b) => a.name.localeCompare(b.name));
  const previews = heroes.filter(h => h.preview).sort((a, b) => a.name.localeCompare(b.name));
  const profile = h => {
    const pools = [25,38,56].map(level => `|${level}|${h.pool.filter(s => s.level === level).map(s => s.name).join('; ')}|`).join('\n');
    const pointPolicy = h.preview ? '**Investment:** hold XP, medals, scrolls and skill points until available and assigned a useful role.' : h.route === 'Gathering' ? `**Skill-point decision:** compare ${h.signature} with the equipped gathering skills for actual speed/yield value.` : `**Skill-point decision:** compare ${h.signature} with the two equipped skills if this hero is in an active formation. Gathering-only use does not justify combat-skill upgrades.`;
    return `## ${h.name}${h.preview ? ' — preview' : ''}\n\n**${h.rarity} · ${h.units} · ${h.style} · ${h.preview ? 'Availability pending' : h.season}**\n\n${h.aliases.length ? `**Other names:** ${h.aliases.join(', ')}.\n\n` : ''}**Job:** ${h.role}\n\n**Talent direction:** ${h.route}.${h.preview ? ' No current point allocation.' : ' Follow the matching direction in the Hero development guide.'}\n\n**Signature:** ${h.signature}. **Commander:** ${h.commander} (position 1).\n\n${pointPolicy}\n\n|Hero level|Pool choices — equip at most two|\n|---|---|\n${pools}\n${h.note ? `\n**Watch:** ${h.note}\n` : ''}`;
  };
  const intro = `# Hero library\n\n${active.length} seasonal heroes and ${previews.length} preview entries. Search a hero’s name above, then open that hero. Seasons depend on server progression. This is a library of options, not your owned roster or a universal investment ranking.\n\nUse the Hero development guide for the talent directions and spending sequence. Pool entries are choices, not a command to purchase every skill. Level gates do not replace skill-acquisition requirements. Preview kits can change; all preview investment stays on hold.\n\n`;
  const source = intro + active.map(profile).join('\n') + '\n' + previews.map(profile).join('\n');
  fs.writeFileSync(path.join(root, 'aoe-mobile/HERO_LIBRARY.md'), source);
  return heroes;
}
if (require.main === module) buildHeroLibrary();
module.exports = { buildHeroLibrary };

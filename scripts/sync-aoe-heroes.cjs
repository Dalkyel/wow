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
    if (hero.attributes) {
      for (const key of ['force', 'armor', 'strategy', 'siege']) {
        const stat = hero.attributes[key];
        if (!stat || ['base', 'growth', 'maxPreview'].some(field => !Number.isFinite(stat[field]) || stat[field] < 0)) throw new Error(`Invalid source attribute ${key}: ${hero.name}`);
      }
    }
    if (hero.profileReview && !['direct-page', 'indexed-search'].includes(hero.profileReview.retrieval)) throw new Error(`Unknown profile retrieval: ${hero.name}`);
    if (hero.mechanics) {
      for (const slot of ['signature', 'commander']) {
        for (const key of ['scalingAttributes', 'triggerConditions', 'effectFeatures', 'targetReferences', 'damageTypesMentioned']) {
          if (!Array.isArray(hero.mechanics[slot]?.[key]) || hero.mechanics[slot][key].some(value => typeof value !== 'string')) throw new Error(`Invalid mechanics ${slot}/${key}: ${hero.name}`);
        }
      }
    }
  }
  const active = heroes.filter(h => !h.preview).sort((a, b) => a.name.localeCompare(b.name));
  const previews = heroes.filter(h => h.preview).sort((a, b) => a.name.localeCompare(b.name));
  const profile = h => {
    const pools = [25,38,56].map(level => `|${level}|${h.pool.filter(s => s.level === level).map(s => s.name).join('; ')}|`).join('\n');
    const attributes = h.attributes ? '\n|Attribute|Base level 1|Growth per level|Source max preview|\n|---|---:|---:|---:|\n' + Object.entries(h.attributes).map(([name, a]) => `|${name}|${a.base}|${a.growth}|${a.maxPreview}|`).join('\n') + '\n\nThe last column is the source level160, 25-rank preview (five full stars), not your current hero or a guaranteed combat score.\n' : '';
    const mechanics = h.mechanics ? '\n|Skill text comparison|Scaling attributes mentioned|Conditions mentioned|Other features mentioned|\n|---|---|---|---|\n' + ['signature','commander'].map(slot => { const m = h.mechanics[slot]; return `|${slot}|${m.scalingAttributes.join(', ') || 'Not specified'}|${m.triggerConditions.join('; ') || 'Read skill tooltip'}|${m.effectFeatures.join('; ') || 'Read skill tooltip'}|`; }).join('\n') + '\n\nThese are text features of the base skill description, not a complete trigger, stacking or current-level effect model. Commander skill requires position1.\n' : '';
    const pointPolicy = h.preview ? '**Investment:** hold XP, medals, scrolls and skill points until available and assigned a useful role.' : h.route === 'Gathering' ? `**Skill-point decision:** compare ${h.signature} with the equipped gathering skills for actual speed/yield value.` : `**Skill-point decision:** compare ${h.signature} with the two equipped skills if this hero is in an active formation. Gathering-only use does not justify combat-skill upgrades.`;
    return `## ${h.name}${h.preview ? ' — preview' : ''}\n\n**${h.rarity} · ${h.units} · ${h.style} · ${h.preview ? 'Availability pending' : h.season}**\n\n${h.aliases.length ? `**Other names:** ${h.aliases.join(', ')}.\n\n` : ''}**Job:** ${h.role}\n\n**Talent direction:** ${h.route}.${h.preview ? ' No current point allocation.' : ' Follow the matching direction in the Hero development guide.'}\n\n**Signature:** ${h.signature}. **Commander:** ${h.commander} (position 1).\n\n${pointPolicy}\n\n|Hero level|Pool choices — equip at most two|\n|---|---|\n${pools}\n${attributes}${mechanics}${h.note ? `\n**Watch:** ${h.note}\n` : ''}`;
  };
  const intro = `# Hero library\n\n${active.length} seasonal heroes and ${previews.length} preview entries. Search a hero’s name above, then open that hero. Seasons depend on server progression. This is a library of options, not your owned roster or a universal investment ranking.\n\nUse the Hero development guide for the talent directions and spending sequence. Pool entries are choices, not a command to purchase every skill. Level gates do not replace skill-acquisition requirements. Preview kits can change; all preview investment stays on hold.\n\n`;
  const source = intro + active.map(profile).join('\n') + '\n' + previews.map(profile).join('\n');
  fs.writeFileSync(path.join(root, 'aoe-mobile/HERO_LIBRARY.md'), source);
  const row = h => `|${h.name}|${h.units} / ${h.style}|${h.route}|${h.mechanics?.signature.scalingAttributes.join(', ') || 'Read tooltip'}|${[...(h.mechanics?.signature.triggerConditions || []), ...(h.mechanics?.signature.effectFeatures || [])].join('; ') || 'Read tooltip'}|${h.preview ? 'Hold preview' : 'Role-dependent'}|`;
  const comparison = '# All-hero comparison\n\n' + heroes.length + ' entries compared by troop compatibility, editorial job, signature scaling and text features. This is a reference, not an overall power ranking or an owned roster. Shared effects need their actual tooltip for targets, activation and uniqueness. Max-stat tables and full skill pools are in HERO_LIBRARY.md.\n\n' +
    '## Seasonal heroes\n\n|Hero|Troops / style|Talent direction / job|Signature scaling mentioned|Signature conditions/features mentioned|Investment eligibility|\n|---|---|---|---|---|---|\n' + active.map(row).join('\n') + '\n\n## Preview heroes\n\nPreview availability and kits can change; keep investment on hold.\n\n|Hero|Troops / style|Talent direction / job|Signature scaling mentioned|Signature conditions/features mentioned|Investment eligibility|\n|---|---|---|---|---|---|\n' + previews.map(row).join('\n') + '\n';
  fs.writeFileSync(path.join(root, 'aoe-mobile/HERO_COMPARISON.md'), comparison);
  return heroes;
}
if (require.main === module) buildHeroLibrary();
module.exports = { buildHeroLibrary };

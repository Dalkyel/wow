const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..', 'bestiary');

function validateLore(kills, lore) {
  const seen = new Set();
  for (const entry of lore.entries) {
    if (!Number.isInteger(entry.id) || seen.has(entry.id)) throw new Error('Duplicate or invalid lore ID');
    seen.add(entry.id);
    if (!['researched', 'limited', 'pending'].includes(entry.status)) throw new Error('Invalid research status');
    if (!entry.name || typeof entry.summary !== 'string') throw new Error('Missing name or summary');
    const kill = kills.creatures.find(row => row.id === entry.id);
    if (kill && kill.name !== entry.name) throw new Error(`Name changed for NPC ${entry.id}; review lore`);
    if (entry.status !== 'pending') {
      if (!entry.sources?.length || !/^\d{4}-\d{2}-\d{2}$/.test(entry.checkedOn)) throw new Error(`Missing sources/date for ${entry.name}`);
      if (!entry.summary.trim()) throw new Error(`Missing summary for ${entry.name}`);
    }
    for (const source of entry.sources || []) {
      if (!source.title || new URL(source.url).protocol !== 'https:') throw new Error('Invalid source');
    }
  }
  return kills.creatures.filter(row => !seen.has(row.id) || lore.entries.find(e => e.id === row.id).status === 'pending');
}

if (require.main === module) {
  const kills = JSON.parse(fs.readFileSync(path.join(root, 'kills.json'), 'utf8'));
  const lore = JSON.parse(fs.readFileSync(path.join(root, 'lore.json'), 'utf8'));
  const pending = validateLore(kills, lore);
  fs.writeFileSync(path.join(root, 'lore-data.js'), `window.creatureLore = ${JSON.stringify(lore, null, 2)};\n`);
  console.log(`${kills.creatures.length} creatures; ${pending.length} pending research`);
}
module.exports = { validateLore };

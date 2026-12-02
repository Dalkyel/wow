const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
function publicBlocks(markdown, name) {
  const pattern = new RegExp(`<!-- web-${name}:start -->([\\s\\S]*?)<!-- web-${name}:end -->`, 'g');
  return [...markdown.matchAll(pattern)].map(match => match[1].trim());
}
function plain(text) {
  return text.replace(/<!--[^]*?-->/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').trim();
}
function buildRoleplayData(directory = root) {
  const read = file => fs.readFileSync(path.join(directory, 'roleplay', file), 'utf8');
  const profile = read('ORKEN.md');
  const journal = read('JOURNAL.md');
  const adventures = JSON.parse(read('adventures.json'));
  const ids = new Set();
  if (!Array.isArray(adventures)) throw new Error('Expected adventures array');
  for (const a of adventures) {
    if (!a.id || ids.has(a.id) || !a.title || !['active', 'completed', 'paused'].includes(a.status)
      || !Array.isArray(a.objectives) || a.objectives.some(o => typeof o.text !== 'string' || typeof o.done !== 'boolean')) {
      throw new Error('Invalid or duplicate adventure: ' + a.id);
    }
    ids.add(a.id);
  }
  const facts = ['Age', 'Clan', 'Motivation', 'Personality', 'Horde allegiance', 'Moral boundary'].flatMap(label => {
    const line = profile.split('\n').find(line => line.startsWith(`- ${label}: `));
    return line ? [{ label, value: plain(line.slice(label.length + 4)).split('. ')[0].replace(/\.$/, '') }] : [];
  });
  return {
    recap: publicBlocks(journal, 'recap').flatMap(block => plain(block).split(/\n\s*\n/).filter(Boolean)),
    adventures: adventures.map(a => ({
      id: a.id, title: a.title, status: a.status, location: a.location || '',
      contacts: a.contacts || [], premise: a.premise || '',
      objectives: a.objectives.map(({ text, done }) => ({ text, done })),
      progress: a.progress || '', choices: a.choices || [], outcome: a.outcome || ''
    })),
    character: {
      name: 'Orken Stonewalker', facts,
      background: publicBlocks(profile, 'background').map(plain),
      companions: publicBlocks(profile, 'companions').flatMap(block => block.split('\n')
        .filter(line => line.startsWith('- ')).map(line => plain(line.slice(2))))
    },
    entries: publicBlocks(journal, 'journal').map(block => {
      const lines = block.split('\n');
      if (!/^### .+/.test(lines[0])) throw new Error('Public journal entry needs a ### title');
      return { title: plain(lines.shift().slice(4)), paragraphs: plain(lines.join('\n')).split(/\n\s*\n/).filter(Boolean) };
    })
  };
}
function syncRoleplay(directory = root) {
  const data = buildRoleplayData(directory);
  const output = '// Generated from roleplay files by npm run roleplay:sync.\nconst roleplaySnapshot = '
    + JSON.stringify(data, null, 2).replace(/</g, '\\u003c') + ';\n';
  const target = path.join(directory, 'roleplay-data.js');
  if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== output) fs.writeFileSync(target, output);
  return data;
}
if (require.main === module) {
  const data = syncRoleplay();
  console.log(`Saved ${data.adventures.length} roleplaying adventure(s) and ${data.entries.length} journal entry/entries`);
}
module.exports = { buildRoleplayData, syncRoleplay };

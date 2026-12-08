// Build the private reference; action-only page keeps its existing render allowlist.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function validateCatalog(data) {
  const trees = new Set(data.trees.map(t => t.id));
  if (trees.size !== data.trees.length) throw new Error('Duplicate tree ID');
  const byId = new Map();
  for (const n of data.nodes) {
    if (!n.id || byId.has(n.id)) throw new Error(`Duplicate or missing node ID: ${n.id}`);
    if (!trees.has(n.tree) || !data.sources[n.source]) throw new Error(`Missing tree/source: ${n.id}`);
    if (!Number.isInteger(n.max_rank) || n.max_rank < 1) throw new Error(`Invalid max rank: ${n.id}`);
    if (n.requires !== null && !Array.isArray(n.requires)) throw new Error(`Unknown prerequisite shape: ${n.id}`);
    byId.set(n.id, n);
  }
  for (const n of data.nodes) {
    for (const dep of n.requires || []) {
      const parent = byId.get(dep.id);
      if (!parent || !Number.isInteger(dep.rank) || dep.rank < 1 || dep.rank > parent.max_rank) throw new Error(`Invalid dependency: ${n.id} -> ${dep.id}`);
    }
    const seenRanks = new Set();
    for (const q of n.rank_quotes || []) {
      if (!Number.isInteger(q.rank) || q.rank < 1 || q.rank > n.max_rank || seenRanks.has(q.rank)) throw new Error(`Invalid quote rank: ${n.id}`);
      seenRanks.add(q.rank);
      if (!Number.isFinite(q.base_minutes) || q.base_minutes < 0 || ['wood','food','stone','gold'].some(k => !Number.isFinite(q.resources[k]) || q.resources[k] < 0)) throw new Error(`Invalid quote: ${n.id}`);
    }
  }
  const visited = new Set(), active = new Set();
  function visit(id) {
    if (active.has(id)) throw new Error(`Dependency cycle at ${id}`);
    if (visited.has(id)) return;
    active.add(id);
    for (const dep of byId.get(id).requires || []) visit(dep.id);
    active.delete(id); visited.add(id);
  }
  byId.forEach((_, id) => visit(id));
  return byId;
}
function buildTreeLibrary() {
  const data = JSON.parse(fs.readFileSync(path.join(root, 'aoe-mobile/tree-catalog.json'), 'utf8'));
  const byId = validateCatalog(data);
  const num = n => n.toLocaleString('en-US');
  let out = '# Progression tree library\n\nGenerated from tree-catalog.json. Definitions and planning quotes are separate from account progress in ACCOUNT.md. This reference is not rendered in the action-only page.\n\n' + data.coverage + '\n\n';
  out += '## Coverage and priority\n\n|System|Owner / currency|Coverage|Account policy|\n|---|---|---|---|\n';
  for (const t of data.trees) out += `|${t.name}|${t.scope}; ${t.currency}|${t.coverage}|${t.policy}|\n`;
  for (const t of data.trees) {
    out += `\n## ${t.name}\n\n${t.policy}\n\nReference: [${t.name}](${data.sources[t.source].url}). Checked ${data.sources[t.source].checked}; ${data.sources[t.source].type}. Account availability and current quote decide.\n\n`;
    const nodes = data.nodes.filter(n => n.tree === t.id);
    if (!nodes.length) { out += 'Registry entry only. Use the maintained specialist reference or obtain the account unlock screen before adding dependency edges.\n'; continue; }
    out += '|ID / stage|Node|Maximum rank|Required technologies|\n|---|---|---:|---|\n';
    for (const n of nodes) out += `|${n.id}${n.stage ? `; ${n.stage}` : ''}|${n.name}|${n.max_rank}|${n.requires === null ? 'Not reviewed; do not treat as a root' : n.requires.length ? n.requires.map(d => `${byId.get(d.id).name} ${d.rank}`).join('; ') : 'No technology prerequisite listed'}|\n`;
    const quoted = nodes.filter(n => n.rank_quotes?.length);
    if (quoted.length) {
      out += '\n### Selected rank quotes\n\nThese are individual rank costs, not whole-node totals or current game quotes. Base minutes exclude account speed, alliance help and speedups. Resource order is explicit. Gates are community estimates.\n\n|Node / rank|Wood|Food|Stone|Gold|Base minutes|University minimum|\n|---|---:|---:|---:|---:|---:|---:|\n';
      for (const n of quoted) for (const q of n.rank_quotes) out += `|${n.name} ${q.rank}|${num(q.resources.wood)}|${num(q.resources.food)}|${num(q.resources.stone)}|${num(q.resources.gold)}|${q.base_minutes}|${q.building_gates.University}|\n`;
    }
  }
  out += '\n## Remaining verification\n\n' + data.unknowns.map(u => `- ${u}`).join('\n') + '\n';
  fs.writeFileSync(path.join(root, 'aoe-mobile/TREE_LIBRARY.md'), out);
  return data;
}
if (require.main === module) buildTreeLibrary();
module.exports = {validateCatalog, buildTreeLibrary};

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {validateCatalog} = require('../scripts/sync-aoe-trees.cjs');
const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '../aoe-mobile/tree-catalog.json'), 'utf8'));

test('curated research graph is connected to valid ranked prerequisites and acyclic', () => {
  const nodes = validateCatalog(catalog);
  const classes = ['swords','pikes','cavalry','archers'];
  for (const c of classes) {
    assert.deepEqual(nodes.get(`mil.${c}.skilled`).requires, [{id:`mil.${c}.defense1`,rank:3}]);
    assert.deepEqual(new Set(nodes.get(`mil.${c}.health1`).requires.map(x=>x.id)), new Set(classes.map(k=>`mil.${k}.skilled`)));
    assert.ok(nodes.get(`mil.${c}.health1`).requires.every(x=>x.rank===1));
  }
  assert.deepEqual(new Set(nodes.get('mil.deploy1').requires.map(x=>x.id)), new Set(classes.map(k=>`mil.${k}.health1`)));
  assert.ok(nodes.get('mil.deploy1').requires.every(x=>x.rank===3));
  assert.equal(nodes.get('eco.research1').rank_quotes.find(q=>q.rank===5).building_gates.University,13);
  assert.equal(nodes.get('mil.deploy1').rank_quotes[0].building_gates.University,12);
  assert.equal(nodes.get('castle.camp').requires,null); // Unknown must remain different from a root.
});

test('catalog validation rejects dangling references, impossible ranks and cycles', () => {
  for (const mutate of [
    d=>{d.nodes[0].requires=[{id:'missing',rank:1}]},
    d=>{d.nodes[1].requires=[{id:d.nodes[0].id,rank:999}]},
    d=>{d.nodes[0].requires=[{id:d.nodes[1].id,rank:1}]},
  ]) {
    const bad=structuredClone(catalog); mutate(bad); assert.throws(()=>validateCatalog(bad));
  }
});

test('short archer purchase budget excludes paid cavalry rank and unrelated research', () => {
  const nodes=validateCatalog(catalog);
  const purchases=[nodes.get('mil.archers.defense1').rank_quotes.find(q=>q.rank===3),nodes.get('mil.archers.skilled').rank_quotes[0]];
  const totals=Object.fromEntries(['wood','food','stone','gold'].map(k=>[k,purchases.reduce((sum,q)=>sum+q.resources[k],0)]));
  assert.deepEqual(totals,{wood:161000,food:161000,stone:246000,gold:0});
});

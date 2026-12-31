const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {join,filter}=require('../bestiary/hunt-core.js');

test('hunt progress joins by NPC ID and updates with the kill snapshot',()=>{
  const targets=[{id:1,name:'Group name',aliases:['Named member'],mapIds:[1413],level:24,tameable:null},
    {id:2,name:'Group name',aliases:[],mapIds:[],level:null,tameable:null,likelyTameable:true}];
  const rows=join(targets,[{id:1,name:'Named member',kills:3},{id:9,name:'Group name',kills:99}]);
  assert.equal(rows[0].kills,3);assert.equal(rows[1].kills,0);
  assert.equal(filter(rows,{search:'Named member'}).length,1);
  assert.equal(filter(rows,{status:'unrecorded'})[0].id,2);
  assert.equal(filter(rows,{maxLevel:30}).length,1);
  assert.equal(filter(rows,{tameable:'yes'}).length,0);
  assert.equal(filter(rows,{tameable:'possible'})[0].id,2);
  assert.equal(filter(join(targets,[{id:2,kills:1}]),{status:'recorded'})[0].id,2);
});

test('hunt snapshot is complete, unique, and works offline',()=>{
  const expected=require('../bestiary/hunt-targets.json'),context={window:{}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../bestiary/hunt-data.js'),'utf8'),context);
  assert.deepEqual(JSON.parse(JSON.stringify(context.window.creatureHunts)),expected);
  assert.equal(new Set(expected.targets.map(r=>r.id)).size,expected.targets.length);
  assert.ok(expected.targets.every(r=>!('kills' in r)),'progress must come from the current kill snapshot');
  const rows=join(expected.targets,require('../bestiary/kills.json').creatures);
  assert.equal(filter(rows,{kind:'unknown'}).length,21);
  assert.ok(filter(rows,{kind:'unknown'}).every(r=>r.locations.length===0));
  assert.ok(filter(rows,{zone:'1413'}).every(r=>r.mapIds.includes(1413)));
  assert.ok(filter(rows,{kind:'dungeon'}).every(r=>r.dungeon));
  assert.ok(filter(rows,{zone:'1436',kind:'dungeon'}).some(r=>r.id===639),'dungeon entrance region is searchable');
  assert.equal(filter(rows,{kind:'beasts'}).length,693);
  assert.equal(filter(rows,{kind:'catalogue'}).length,483);
  const bloodwing=filter(rows,{search:'277881'});
  assert.equal(bloodwing.length,1);
  assert.equal(filter(bloodwing,{maxLevel:25}).length,0,'whole level range must fit');
  assert.equal(filter(bloodwing,{maxLevel:26}).length,1);
  assert.equal(filter(bloodwing,{zone:'Hillsbrad Foothills'}).length,1);
  assert.equal(filter(bloodwing,{search:'Sonic Blast'}).length,1);
  assert.ok(filter(rows,{kind:'rare'}).every(r=>r.beast.rare));
  assert.ok(filter(rows,{kind:'elite'}).every(r=>r.beast.elite));
  assert.equal(filter(rows,{kind:'scanner'}).length,521);
  assert.equal(filter(rows,{kind:'scanner-only'}).length,55);
  assert.ok(filter(rows,{kind:'scanner-only'}).every(r=>r.level===null && r.tameable===null && !r.locations.length));
  assert.ok(filter(rows,{search:'Wandering Swordsman',kind:'scanner'}).length>1,'same-named NPC IDs stay separate');
});

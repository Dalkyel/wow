(function (root) {
  'use strict';
  const maps = {1411:'Durotar',1412:'Mulgore',1413:'The Barrens',1416:'Alterac Mountains',1417:'Arathi Highlands',1418:'Badlands',1419:'Blasted Lands',1420:'Tirisfal Glades',1421:'Silverpine Forest',1422:'Western Plaguelands',1423:'Eastern Plaguelands',1424:'Hillsbrad Foothills',1425:'The Hinterlands',1426:'Dun Morogh',1427:'Searing Gorge',1428:'Burning Steppes',1429:'Elwynn Forest',1430:'Deadwind Pass',1431:'Duskwood',1432:'Loch Modan',1433:'Redridge Mountains',1434:'Stranglethorn Vale',1435:'Swamp of Sorrows',1436:'Westfall',1437:'Wetlands',1438:'Teldrassil',1439:'Darkshore',1440:'Ashenvale',1441:'Thousand Needles',1442:'Stonetalon Mountains',1443:'Desolace',1444:'Feralas',1445:'Dustwallow Marsh',1446:'Tanaris',1447:'Azshara',1448:'Felwood',1449:"Un'Goro Crater",1450:'Moonglade',1451:'Silithus',1452:'Winterspring',1453:'Stormwind City',2482:'Mount Hyjal',2521:'Zephras Isle'};
  const zone = id => maps[id] || `Map ${id}`;
  function join(targets, kills) {
    const byId = new Map(kills.map(row => [row.id, row]));
    return targets.map(target => {
      const kill = byId.get(target.id);
      const level = target.beast?.levelMin ?? target.level;
      return {...target, level, levelMax:target.beast?.levelMax ?? level,
        levelText:target.beast?.levelText || (level ?? '?'), kills:kill?.kills || 0,
        recordedName:kill?.name || '', zones:[...new Set([...target.mapIds.map(zone), ...(target.zoneNames || [])])]};
    });
  }
  function filter(rows, options) {
    const query = (options.search || '').trim().toLocaleLowerCase();
    return rows.filter(row => (!options.status || (options.status === 'recorded' ? row.kills > 0 : row.kills === 0))
      && (!options.zone || row.mapIds.includes(Number(options.zone)) || row.zones.includes(options.zone))
      && (!options.maxLevel || (row.levelMax !== null && row.levelMax <= Number(options.maxLevel)))
      && (!options.tameable || (options.tameable === 'yes' ? row.tameable === true : options.tameable === 'possible' ? row.likelyTameable : row.tameable === null))
      && (!options.kind || (options.kind === 'forever' ? row.forever : options.kind === 'dungeon' ? !!row.dungeon : options.kind === 'unknown' ? row.undiscovered : options.kind === 'beasts' ? !!row.beast : options.kind === 'scanner' ? row.rareScanner : options.kind === 'scanner-only' ? row.sources.length===1 && row.sources[0]==='RareScanner.lua' : options.kind === 'catalogue' ? row.sources.some(s=>['Seed.lua','ForeverRares.lua'].includes(s)) : options.kind === 'rare' ? row.beast?.rare : options.kind === 'elite' ? row.beast?.elite : row.questTarget))
      && `${row.name} ${row.recordedName} ${row.aliases.join(' ')} ${row.id} ${row.zones.join(' ')} ${row.dungeon || ''} ${row.beast?.family || ''} ${Object.keys(row.beast?.teachings || {}).join(' ')}`.toLocaleLowerCase().includes(query))
      .sort((a,b) => (options.sort === 'level' ? (a.level ?? Infinity) - (b.level ?? Infinity) : 0) || a.name.localeCompare(b.name) || a.id-b.id);
  }
  const api = {zone, join, filter};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HuntCore = api;
})(typeof window !== 'undefined' ? window : globalThis);

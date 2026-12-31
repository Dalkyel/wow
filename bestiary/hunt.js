(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const targets = window.creatureHunts?.targets, kills = window.creatureKills?.creatures;
  if (!targets || !kills) { $('creature-name').textContent = 'The hunting list could not be loaded.'; return; }
  const rows = HuntCore.join(targets, kills);
  const lore = new Map((window.creatureLore?.entries || []).map(row => [row.id,row]));
  let selected = Number(location.hash.slice(1)), visible = [];
  const recorded = rows.filter(row => row.kills > 0).length;
  $('totals').textContent = `${rows.length} targets · ${recorded} with recorded kills · ${rows.length-recorded} without a recorded kill · ${rows.filter(row=>row.tameable===true).length} marked tameable`;
  $('search').value = new URLSearchParams(location.search).get('search') || '';
  function el(tag, text, cls) { const node=document.createElement(tag); node.textContent=text; if(cls)node.className=cls; return node; }
  function link(text, href) { const node=el('a',text); node.href=href; return node; }
  for (const zone of [...new Set(rows.flatMap(row=>row.zones))].sort((a,b)=>a.localeCompare(b))) {
    const option=el('option',zone);option.value=zone;$('zone').append(option);
  }
  function show(row) {
    const article=$('entry');article.replaceChildren();
    if(!row){const h=el('h2','No matching targets.');h.id='creature-name';article.append(h,el('p','Clear a filter or try another creature.'));$('folio').textContent='';$('previous').disabled=$('next').disabled=true;return;}
    selected=row.id;history.replaceState(null,'',`#${row.id}`);
    const index=visible.findIndex(r=>r.id===selected);$('folio').textContent=`${index+1} / ${visible.length}`;
    article.append(el('p',row.kills ? 'RECORDED IN YOUR KILL LEDGER' : 'NO RECORDED KILL','entry-category'));
    const h=el('h2',row.name);h.id='creature-name';article.append(h);
    const tally=el('div','','entry-tally');tally.append(el('strong',row.kills.toLocaleString('en-US')),el('span',`recorded ${row.kills===1?'kill':'kills'} · NPC ${row.id}`));article.append(tally);
    if(row.recordedName && row.recordedName!==row.name) article.append(el('p',`Recorded as ${row.recordedName} in Orken’s save. Matched by NPC ID.`,'research-note'));
    if(row.aliases.length)article.append(el('p',`Also listed as ${row.aliases.join(', ')}.`,'research-note'));
    const summary=lore.get(row.id)?.summary;
    if(summary)article.append(el('p',summary,'entry-summary'));
    const facts=el('dl','','entry-facts');
    const rank = row.beast ? (row.beast.rare ? (row.beast.elite?'Rare elite':'Rare') : row.beast.elite?'Elite':'Normal') : '';
    for(const [label,value] of [['Level',row.levelText],['Family',row.beast?.family],[row.dungeon?'Zones / entrance region':'Zone',row.zones.join(', ') || 'Unknown'],['Tameability',row.tameable===true?'Marked tameable':row.tameable===false?'Marked not tameable':row.likelyTameable?'Possibly tameable; unconfirmed':'Unknown'],['Setting',row.dungeon || (row.undiscovered?'Location undiscovered in addon':'Location not classified')],['Beast catalogue rank',rank],['Attack speed',row.beast?.attackSpeed ? `${row.beast.attackSpeed} seconds` : '']]) {
      if(value===undefined || value==='')continue;
      const group=el('div','');group.append(el('dt',label),el('dd',String(value)));facts.append(group);
    }article.append(facts);
    if(row.catalogueNote)article.append(el('p',row.catalogueNote,'research-note'));
    if(row.beast?.variant)article.append(el('p','A separate NPC variant. Its identity, level range, and teachings are kept by NPC ID.','research-note'));
    if(row.beast?.locationNote)article.append(el('p',row.beast.locationNote,'research-note'));
    if(Object.keys(row.beast?.teachings || {}).length){
      article.append(el('h3','Abilities taught · beast catalogue'));
      const abilities=el('ul','','entry-sources');
      for(const [ability,rank] of Object.entries(row.beast.teachings))abilities.append(el('li',`${ability} · rank ${rank}`));
      article.append(abilities);
    }
    if(row.questTarget)article.append(el('p','The supplied addon identifies this as a quest target rather than a rare spawn. It remains on your hunting list.','research-note'));
    if(row.randomSpawns)article.append(el('p','The addon marks this target as roaming at random within its zone. No fixed coordinates are supplied.','research-note'));
    if(row.undiscovered)article.append(el('p','This entry is in the addon’s undiscovered list. Its location and any likely tameability remain unconfirmed.','research-note'));
    article.append(el('h3',row.dungeon?'Dungeon entrance & location notes':'Reported location references'));
    const points=row.dungeon?(row.entrance?[row.entrance]:[]):row.locations;
    if(points.length){
      const list=el('ul','','entry-sources hunt-coordinates');
      for(const point of points){const item=el('li',`${HuntCore.zone(point.mapId)} · ${point.x.toFixed(1)}, ${point.y.toFixed(1)} · ${point.source}`);list.append(item);}article.append(list);
      article.append(el('p',row.dungeon?'These coordinates lead to the dungeon entrance, not the creature inside.':'These are addon reference points, not live sightings or guaranteed spawn positions.','research-note'));
    }else article.append(el('p',row.dungeon?'No entrance coordinates are supplied.':row.beastLocations?.length?'Beast catalogue location references are listed below.':'No fixed coordinates are supplied.','research-note'));
    if(row.beastLocations?.length){
      article.append(el('h3','Beast catalogue location references'));
      const list=el('ul','','entry-sources hunt-coordinates');
      for(const point of row.beastLocations)list.append(el('li',`${point.zone} · ${point.x.toFixed(1)}, ${point.y.toFixed(1)}${point.radius!==undefined?` · approximate area radius ${point.radius.toFixed(1)}%`:''} · Beasts.lua`));
      article.append(list,el('p','Zone-map coordinates from Beasts.lua, converted to percentages. These are reference points or approximate areas, not live sightings.','research-note'));
    }
    if(row.kills)article.append(link('Read the creature journal entry →',`index.html#${row.id}`));
    article.append(el('h3','Target records'));
    const refs=el('ul','','entry-sources');
    for(const file of row.sources){const li=el('li','');li.append(link(`Supplied addon data · ${file}`,`hunt-sources/${file}`));refs.append(li);}
    const li=el('li','');li.append(link('Look up this NPC on Wowhead Forever ↗',`https://www.wowhead.com/forever/npc=${row.id}`));refs.append(li);article.append(refs);
    article.append(el('p','Target information comes from your addon files. The database lookup is provided for further research; it does not mean this target’s lore or availability has been independently verified.','research-note'));
    $('previous').disabled=index===0;$('next').disabled=index===visible.length-1;
    for(const button of $('creature-list').querySelectorAll('button')){if(Number(button.dataset.id)===row.id)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current');}
  }
  function render(){
    const options=Object.fromEntries(['search','status','zone','maxLevel','tameable','kind','sort'].map(id=>[id,$(id).value]));visible=HuntCore.filter(rows,options);
    $('results-count').textContent=`${visible.length} of ${rows.length} targets`;
    const fragment=document.createDocumentFragment();
    for(const row of visible){const li=el('li',''),button=el('button','');button.type='button';button.dataset.id=row.id;
      const name=el('span',row.name);name.append(el('small',`Lv ${row.levelText} · ${row.zones.join(', ')||row.dungeon||'Unknown location'}${row.tameable===true?' · Tameable':''}${row.likelyTameable?' · Possibly tameable':''}`));
      button.append(name,el('span',row.kills?`✓ ${row.kills} ×`:'To hunt','kill-count'));button.addEventListener('click',()=>show(row));li.append(button);fragment.append(li);}
    $('creature-list').replaceChildren(fragment);show(visible.find(row=>row.id===selected)||visible[0]);
  }
  for(const id of ['search','status','zone','maxLevel','tameable','kind','sort'])$(id).addEventListener(['search','maxLevel'].includes(id)?'input':'change',render);
  for(const [id,step] of [['previous',-1],['next',1]])$(id).addEventListener('click',()=>show(visible[visible.findIndex(row=>row.id===selected)+step]));
  window.addEventListener('hashchange',()=>{selected=Number(location.hash.slice(1));render();});render();
})();

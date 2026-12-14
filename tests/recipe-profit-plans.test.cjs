const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const directory=path.join(__dirname,'../professions');
const plans=JSON.parse(fs.readFileSync(path.join(directory,'recipe-profit-plans.json'),'utf8'));
function runtime(extra={}) {
  const context=vm.createContext(extra);
  for (const file of ['known-recipes-data.js','auction-prices.js','recipe-buying-plan.js','planner-core.js','profit-plan-loader.js'])
    vm.runInContext(fs.readFileSync(path.join(directory,file),'utf8'),context);
  vm.runInContext('const plannerRecipes=[...knownRecipes,...cookingRecipes,...firstAidRecipes];const auctionQuotes=auctionPriceSnapshot.materials;',context);
  return context;
}

test('every saved recipe plan has consistent ingredient assumptions, profitable joint targets and calculated limits',()=>{
  const c=runtime();c.plans=plans;
  vm.runInContext('validateRecipeProfitPlans(plans,plannerRecipes,auctionQuotes)',c);
  const pants=plans.recipes['leatherworking:light-leather-pants'];
  assert.equal(pants.buyPricesCopper['Light Leather'],35);
  assert.equal(pants.maximumBuyCopper['Light Leather'],33);
  assert.equal(pants.buyPricesCopper['Cured Light Hide'],148);
  assert.equal(599-(35*10+148+100),1);
  assert.equal(pants.minimumProfitCopper,15);assert.equal(pants.status,'below-profit-target');
  assert.notEqual(plans.recipes['leatherworking:dark-leather-pants'].maximumBuyCopper['Medium Leather'],
    plans.recipes['leatherworking:hillmans-cloak'].maximumBuyCopper['Heavy Leather']);
  const invalid=structuredClone(plans);invalid.recipes['leatherworking:light-leather-pants'].maximumBuyCopper['Light Leather']=20;
  c.invalid=invalid;assert.throws(()=>vm.runInContext('validateRecipeProfitPlans(invalid,plannerRecipes,auctionQuotes)',c),/Stale Light Leather/);
});

test('the loader reads only the JSON and does not accept stale limits or substitute AH quotes',async()=>{
  const c=runtime();
  await c.loadRecipeProfitPlans(async url=>{assert.equal(url,'recipe-profit-plans.json');return {ok:true,json:async()=>plans};});
  assert.equal(vm.runInContext("recipeProfitPlans.recipes['leatherworking:light-leather-pants'].maximumBuyCopper['Light Leather']",c),33);
  const invalid=structuredClone(plans);invalid.recipes['leatherworking:light-leather-pants'].maximumBuyCopper['Light Leather']=20;
  await assert.rejects(c.loadRecipeProfitPlans(async()=>({ok:true,json:async()=>invalid})),/Stale Light Leather/);
  assert.equal(vm.runInContext("recipeProfitPlans.recipes['leatherworking:light-leather-pants'].maximumBuyCopper['Light Leather']",c),33);
});

test('crafting is compared to the selected recipe plan, independently of current AH prices',()=>{
  const c=runtime();const recipes=vm.runInContext('plannerRecipes',c),quotes=vm.runInContext('auctionQuotes',c);
  const compare=(id,name,qty)=>{
    const r=recipes.find(r=>r.recipeId===id),p=plans.recipes[id];
    const view=c.plannerProjection(r,recipes,quotes,{route:p.ingredientRoute});
    const prices=new Map(Object.entries({...p.craftInputPricesCopper,...p.buyPricesCopper}).filter(([,price])=>price!==null));
    return c.plannerBudgetCraftRecommendation(view,name,qty,recipes,quotes,prices,{minimumProfit:p.minimumProfitCopper});
  };
  const pants=compare('leatherworking:light-leather-pants','Light Leather',10);
  assert.equal(pants.buyCost,330);assert.equal(pants.craftCost,270);assert.equal(pants.allowed,true);
  quotes['Light Leather']={auctionCopper:1,status:'available',quantity:1000};
  assert.equal(compare('leatherworking:light-leather-pants','Light Leather',10).buyCost,330);
  const cloak=compare('leatherworking:hillmans-cloak','Heavy Leather',5);
  assert.equal(cloak.buyCost,795);assert.equal(cloak.craftCost,1975);assert.equal(cloak.allowed,false);
});

test('the local-file fallback is generated from the sole JSON source and stays identical',()=>{
  const html=fs.readFileSync(path.join(directory,'index.html'),'utf8');
  const embedded=html.match(/<script id="saved-recipe-profit-plans" type="application\/json" data-generated-from="recipe-profit-plans\.json">([\s\S]*?)<\/script>/);
  assert.ok(embedded);assert.deepEqual(JSON.parse(embedded[1]),plans);
});

test('an available but invalid JSON plan is reported even when a fallback exists',async()=>{
  const c=runtime({document:{querySelector:()=>({textContent:JSON.stringify(plans)})}});
  const invalid=structuredClone(plans);invalid.recipes['leatherworking:light-leather-pants'].maximumBuyCopper['Light Leather']=20;
  await assert.rejects(c.loadRecipeProfitPlans(async()=>({ok:true,json:async()=>invalid})),/Stale Light Leather/);
});

test('Mithril Headed Trout cannot fund a 15c minimum from a 6c payout',()=>{
  const c=runtime();
  const recipe=vm.runInContext("plannerRecipes.find(recipe=>recipe.recipeId==='cooking:mithril-headed-trout')",c);
  const quotes=vm.runInContext('auctionQuotes',c);
  const plan=plans.recipes[recipe.recipeId];
  assert.equal(recipe.unitsPerCraft,1);assert.equal(recipe.vendorCopper,6);
  assert.equal(recipe.materials.length,1);assert.equal(recipe.materials[0][0],'Raw Mithril Head Trout');assert.equal(recipe.materials[0][1],1);
  const definitions=JSON.parse(fs.readFileSync(path.join(directory,'auction-materials.json'),'utf8'));
  assert.equal(definitions.find(item=>item.name==='Raw Mithril Head Trout').itemId,8365);
  assert.equal(quotes['Raw Mithril Head Trout'].itemId,8365);
  const view=c.plannerProjection(recipe,vm.runInContext('plannerRecipes',c),quotes,{route:plan.ingredientRoute});
  const calculation=c.plannerPriceCalculation(view,c.plannerSavedPlanPrices(plan),{minimumProfit:plan.minimumProfitCopper});
  assert.equal(plan.maximumBuyCopper['Raw Mithril Head Trout'],-9);
  assert.equal(calculation.total,5);assert.equal(calculation.profit,1);
  const observed=c.plannerPurchaseQuote('Raw Mithril Head Trout',quotes).price;
  assert.equal(view.currentCost,observed);assert.equal(view.currentProfit,observed===null ? null : 6-observed);
  const market={...quotes,'Raw Mithril Head Trout':{itemId:8365,auctionCopper:4,status:'available',quantity:100}};
  const cheaper=c.plannerProjection(recipe,vm.runInContext('plannerRecipes',c),market,{route:plan.ingredientRoute});
  assert.equal(cheaper.currentProfit,2);assert.equal(plan.maximumBuyCopper['Raw Mithril Head Trout'],-9);
});

test('Mystic Heavy Armor Kit has complete mappings and an honest AH-only profit calculation',()=>{
  const c=runtime(),recipes=vm.runInContext('plannerRecipes',c);
  const recipe=recipes.find(item=>item.recipeId==='leatherworking:mystic-heavy-armor-kit');
  const plan=plans.recipes[recipe.recipeId];
  assert.equal(recipe.unitsPerCraft,1);assert.equal(recipe.vendorCopper,0);
  assert.deepEqual(JSON.parse(JSON.stringify(recipe.materials.map(([name,quantity])=>[name,quantity]))),
    [['Heavy Armor Kit',1],['Soul Dust',2],['Lesser Mana Potion',2]]);
  assert.equal(plan.status,'no-vendor-sale');
  for(const [name] of recipe.materials) {assert.equal(plan.buyPricesCopper[name],null);assert.equal(plan.maximumBuyCopper[name],null);}
  const definitions=JSON.parse(fs.readFileSync(path.join(directory,'auction-materials.json'),'utf8'));
  const expected={'Heavy Armor Kit':4265,'Soul Dust':11083,'Lesser Mana Potion':3385,'Mystic Heavy Armor Kit':252452};
  for(const [name,id]of Object.entries(expected)) {
    assert.equal(definitions.find(item=>item.name===name).itemId,id);
    assert.equal(vm.runInContext('auctionQuotes',c)[name].itemId,id);
  }
  const quote=auctionCopper=>({auctionCopper,status:'available',quantity:100});
  const market={'Heavy Armor Kit':quote(650),'Soul Dust':quote(569),'Lesser Mana Potion':quote(40),'Mystic Heavy Armor Kit':quote(1900)};
  const vendor=c.plannerProjection(recipe,recipes,market,{route:'buy'});
  assert.equal(vendor.currentCost,1868);assert.equal(vendor.currentProfit,null);assert.equal(vendor.status,'no-sale-price');
  const auction=c.plannerProjection(recipe,recipes,market,{destination:'auction',route:'buy'});
  assert.equal(auction.gross,1900);assert.equal(auction.fee,95);assert.equal(auction.currentProfit,-63);
  const prices=new Map([['Heavy Armor Kit',650],['Soul Dust',569],['Lesser Mana Potion',40]]);
  const calc=c.plannerPriceCalculation(auction,prices,{minimumProfit:1});
  assert.equal(calc.status,'over-budget');assert.equal(calc.profit,-63);
  const ceiling=c.plannerPurchaseAlternatives(auction).find(input=>input.name==='Soul Dust');
  assert.equal(ceiling.maximum,537);
  const higherSale=c.plannerPriceCalculation(auction,prices,{minimumProfit:1,salePrice:2000});
  assert.equal(higherSale.profit,32);
  const missing={...market};delete missing['Mystic Heavy Armor Kit'];
  assert.equal(c.plannerProjection(recipe,recipes,missing,{destination:'auction',route:'buy'}).currentProfit,null);
});


test('researched recipe targets reserve time without rewriting recorded material prices',()=>{
  const times=JSON.parse(fs.readFileSync(path.join(directory,'recipe-crafting-times.json'),'utf8'));
  for (const [id,time] of Object.entries(times.recipes)) {
    const plan=plans.recipes[id];
    assert.equal(plan.craftTimeSeconds,time.castTimeSeconds);
    assert.equal(plan.minimumProfitCopper,Math.max(15,Math.ceil(time.castTimeSeconds*150/60)));
  }
  const strong=plans.recipes['first-aid:strong-anti-venom'];
  assert.equal(strong.buyPricesCopper['Large Venom Sac'],185);
  assert.equal(strong.maximumBuyCopper['Large Venom Sac'],171);
  assert.equal(strong.status,'below-profit-target');
  const blood=plans.recipes['cooking:blood-sausage'];
  assert.equal(blood.minimumProfitCopper,15);assert.equal(blood.status,'ready');
  assert.equal(blood.maximumBuyCopper['Bear Meat'],24);
  const c=runtime();c.plans=structuredClone(plans);c.plans.minimumProfitPolicy.copperPerCastingMinute=-1;
  assert.throws(()=>vm.runInContext('validateRecipeProfitPlans(plans,plannerRecipes,auctionQuotes)',c),/Invalid time-based profit policy/);
});

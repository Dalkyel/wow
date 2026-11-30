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
  assert.equal(pants.maximumBuyCopper['Light Leather'],35);
  assert.equal(pants.buyPricesCopper['Cured Light Hide'],148);
  assert.equal(599-(35*10+148+100),pants.minimumProfitCopper);
  assert.notEqual(plans.recipes['leatherworking:dark-leather-pants'].maximumBuyCopper['Medium Leather'],
    plans.recipes['leatherworking:hillmans-cloak'].maximumBuyCopper['Heavy Leather']);
  const invalid=structuredClone(plans);invalid.recipes['leatherworking:light-leather-pants'].maximumBuyCopper['Light Leather']=20;
  c.invalid=invalid;assert.throws(()=>vm.runInContext('validateRecipeProfitPlans(invalid,plannerRecipes,auctionQuotes)',c),/Stale Light Leather/);
});

test('the loader reads only the JSON and does not accept stale limits or substitute AH quotes',async()=>{
  const c=runtime();
  await c.loadRecipeProfitPlans(async url=>{assert.equal(url,'recipe-profit-plans.json');return {ok:true,json:async()=>plans};});
  assert.equal(vm.runInContext("recipeProfitPlans.recipes['leatherworking:light-leather-pants'].maximumBuyCopper['Light Leather']",c),35);
  const invalid=structuredClone(plans);invalid.recipes['leatherworking:light-leather-pants'].maximumBuyCopper['Light Leather']=20;
  await assert.rejects(c.loadRecipeProfitPlans(async()=>({ok:true,json:async()=>invalid})),/Stale Light Leather/);
  assert.equal(vm.runInContext("recipeProfitPlans.recipes['leatherworking:light-leather-pants'].maximumBuyCopper['Light Leather']",c),35);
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
  assert.equal(pants.buyCost,350);assert.equal(pants.craftCost,270);assert.equal(pants.allowed,true);
  quotes['Light Leather']={auctionCopper:1,status:'available',quantity:1000};
  assert.equal(compare('leatherworking:light-leather-pants','Light Leather',10).buyCost,350);
  const cloak=compare('leatherworking:hillmans-cloak','Heavy Leather',5);
  assert.equal(cloak.buyCost,825);assert.equal(cloak.craftCost,1975);assert.equal(cloak.allowed,false);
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

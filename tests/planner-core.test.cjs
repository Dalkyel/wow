const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const context=vm.createContext({});
for(const file of ['recipe-buying-plan.js','planner-core.js']) vm.runInContext(fs.readFileSync(path.join(__dirname,'../professions',file),'utf8'),context);
const hide={recipeId:'hide',name:'Cured Light Hide',unitsPerCraft:1,vendorCopper:110,materials:[['Light Hide',1],['Salt',1]]};
const pants={recipeId:'pants',name:'Light Leather Pants',unitsPerCraft:1,vendorCopper:599,materials:[['Light Leather',10],['Cured Light Hide',1],['Fine Thread',1]]};
const recipes=[hide,pants];
const available=price=>({auctionCopper:price,quantity:100,status:'available'});
const quotes={'Light Hide':available(90),'Light Leather':available(35),'Cured Light Hide':available(220),Salt:{vendorCopper:50},'Fine Thread':{vendorCopper:100}};

test('gathered materials compare the same owned basket after AH fees, not zero ingredient value',()=>{
  const market={...quotes,Salt:{...available(50),vendorCopper:50},'Fine Thread':{...available(100),vendorCopper:100}};
  const result=context.plannerGatheredComparisons('Light Hide',recipes,market);
  const cured=result.rows.find(row=>row.recipe===hide);
  assert.equal(cured.otherCost,0);
  assert.equal(cured.auction,86+48);
  assert.equal(cured.vendorNet,110);
  assert.equal(cured.gain,-24);
  assert.equal(cured.inputs.find(input=>input.name==='Salt').auctionNet,48);
  const bought=context.plannerGatheredComparisons('Light Hide',recipes,market,'buy-others').rows.find(row=>row.recipe===hide);
  assert.equal(bought.otherCost,50);assert.equal(bought.gain,110-50-86);
  assert.equal(market.Salt.auctionCopper,50);
});

test('gathered comparisons retain unknown sale values and exclude unsupported vendor output',()=>{
  const result=context.plannerGatheredComparisons('Light Hide',[...recipes,{...hide,name:'No vendor',vendorCopper:0}],quotes);
  assert.equal(result.rows.length,2);assert.equal(result.complete,false);
  assert.equal(result.best,null);assert.equal(result.rows[0].gain,null);
  assert.ok(result.rows[0].missing.includes('Salt'));
  const empty=context.plannerGatheredComparisons('Light Hide',recipes,{'Light Hide':{...available(90),quantity:0}});
  assert.equal(empty.auctionEach,null);
  const missingPurchase=context.plannerGatheredComparisons('Light Hide',[hide],{'Light Hide':available(90)},'buy-others').rows[0];
  assert.equal(missingPurchase.otherCost,null);assert.equal(missingPurchase.vendorNet,null);
  assert.equal(missingPurchase.gain,null);
});

test('gathered crafting follows whole conversion batches and ranks gain per found material',()=>{
  const convert={name:'Leather',unitsPerCraft:2,vendorCopper:1,materials:[['Scraps',3]]};
  const small={name:'Small',unitsPerCraft:2,vendorCopper:30,materials:[['Leather',3]]};
  const large={name:'Large',unitsPerCraft:1,vendorCopper:80,materials:[['Scraps',12]]};
  const result=context.plannerGatheredComparisons('Scraps',[convert,small,large],{Scraps:available(1)});
  assert.equal(result.best.recipe.name,'Small');
  assert.equal(result.best.quantity,6);assert.equal(result.best.vendorNet,60);
  assert.equal(result.best.auction,6);assert.equal(result.best.gain,54);
  assert.ok(result.best.steps.includes('2 × Leather'));
  assert.equal(result.best.inputs.length,1);
});

test('a recipe separates current purchase cost from its complete budget-based targets',()=>{
  const view=context.plannerProjection(pants,recipes,quotes);
  assert.equal(view.gross,599);assert.equal(view.fee,0);assert.equal(view.net,599);
  assert.equal(view.plan.budget,598);assert.equal(view.plan.variableBudget,448);
  assert.equal(view.currentCost,590);assert.equal(view.currentProfit,9);
  assert.equal(view.plan.total,598);assert.equal(view.plan.profit,1);
  assert.equal(view.inputs.find(item=>item.name==='Light Hide').price,90);
  assert.equal(view.inputs.find(item=>item.name==='Light Hide').target,48);
  assert.equal(quotes['Light Hide'].auctionCopper,90);
});
test('ready-made and raw-input plans use their actual selected ingredient routes',()=>{
  const bought=context.plannerProjection(pants,recipes,quotes,{route:'buy'});
  assert.equal(bought.currentCost,670);assert.equal(bought.currentProfit,-71);
  assert.ok(bought.inputs.some(item=>item.name==='Cured Light Hide'));
  assert.ok(!bought.inputs.some(item=>item.name==='Light Hide'));
  const linked=context.plannerProjection(pants,recipes,quotes,{keepMaterial:'Cured Light Hide'});
  assert.equal(linked.currentCost,bought.currentCost);
  assert.equal(linked.inputs.find(item=>item.name==='Cured Light Hide').target,48);
});
test('an AH sale subtracts its fee before calculating the ingredient budget and profit',()=>{
  const view=context.plannerProjection(hide,recipes,quotes,{destination:'auction'});
  assert.equal(view.gross,220);assert.equal(view.fee,11);assert.equal(view.net,209);
  assert.equal(view.plan.budget,208);assert.equal(view.currentCost,140);assert.equal(view.currentProfit,69);
  assert.equal(view.net-view.plan.total,1);
});
test('missing or unlisted quotes stay unknown and never become a free input',()=>{
  const missing=context.plannerProjection(pants,recipes,{...quotes,'Light Hide':{...available(90),quantity:0,status:'unlisted'}});
  assert.equal(missing.currentCost,null);assert.equal(missing.currentProfit,null);assert.equal(missing.status,'missing-quotes');
  assert.equal(missing.plan.budget,598);
  const noSale=context.plannerProjection(pants,recipes,quotes,{destination:'auction'});
  assert.equal(noSale.gross,null);assert.equal(noSale.plan.budget,null);assert.equal(noSale.currentProfit,null);
  assert.equal(noSale.currentCost,590);assert.ok(noSale.inputs.length>0);
});
test('materials link to direct and indirect recipes without including their own recipe',()=>{
  assert.equal(context.plannerUsesMaterial(pants,'Light Hide',recipes),true);
  assert.equal(context.plannerUsesMaterial(pants,'Cured Light Hide',recipes),true);
  assert.equal(context.plannerUsesMaterial(hide,'Cured Light Hide',recipes),false);
});

test('ready-made cured hide and leather each have their own complete quoted-price alternative',()=>{
  const view=context.plannerProjection(pants,recipes,quotes,{route:'buy'});
  const alternatives=context.plannerPurchaseAlternatives(view);
  const cured=alternatives.find(item=>item.name==='Cured Light Hide');
  assert.equal(cured.maximum,148);assert.equal(cured.total,598);assert.equal(cured.profit,1);
  assert.equal(cured.others.find(item=>item.name==='Light Leather').price,35);
  const leather=alternatives.find(item=>item.name==='Light Leather');
  assert.equal(leather.maximum,27);assert.equal(leather.total,590);assert.equal(leather.profit,9);
  assert.equal(leather.others.find(item=>item.name==='Cured Light Hide').price,220);
});
test('an unlisted target can have a buy limit, but missing other prices cannot be assumed free',()=>{
  const missingTarget=context.plannerProjection(pants,recipes,{...quotes,'Cured Light Hide':{status:'unlisted',quantity:0}},{route:'buy'});
  const cured=context.plannerPurchaseAlternatives(missingTarget).find(item=>item.name==='Cured Light Hide');
  assert.equal(cured.maximum,148);
  const leather=context.plannerPurchaseAlternatives(missingTarget).find(item=>item.name==='Light Leather');
  assert.equal(leather.status,'missing-quotes');assert.equal(leather.maximum,null);
  const impossible=context.plannerProjection(pants,recipes,{...quotes,'Light Leather':available(100)},{route:'buy'});
  assert.equal(context.plannerPurchaseAlternatives(impossible).find(item=>item.name==='Cured Light Hide').status,'no-paid-price');
});

test('scraps can replace leather while cured hide remains a ready-made purchase',()=>{
  const leather={recipeId:'leather',name:'Light Leather',unitsPerCraft:1,vendorCopper:15,materials:[['Ruined Leather Scraps',3]]};
  const all=[...recipes,leather];
  const market={...quotes,'Ruined Leather Scraps':available(10)};
  const view=context.plannerProjection(pants,all,market,{choices:{'Light Leather':'craft','Cured Light Hide':'buy'}});
  assert.equal(view.inputs.find(item=>item.name==='Ruined Leather Scraps').quantity,30);
  assert.ok(!view.inputs.some(item=>['Light Leather','Light Hide','Salt'].includes(item.name)));
  assert.equal(view.currentCost,620);assert.equal(view.currentProfit,-21);
  const scraps=context.plannerPurchaseAlternatives(view).find(item=>item.name==='Ruined Leather Scraps');
  assert.equal(scraps.maximum,9);assert.equal(scraps.total,590);assert.equal(scraps.profit,9);
  assert.deepEqual(Array.from(view.plan.steps),['10 × Light Leather','1 × Light Leather Pants']);
});
test('opening a scraps material plan forces every conversion needed to reach the final item',()=>{
  const leather={recipeId:'leather',name:'Light Leather',unitsPerCraft:1,vendorCopper:15,materials:[['Ruined Leather Scraps',3]]};
  const all=[...recipes,leather];const market={...quotes,'Ruined Leather Scraps':available(10)};
  const view=context.plannerProjection(pants,all,market,{keepMaterial:'Ruined Leather Scraps'});
  assert.equal(view.inputs.find(item=>item.name==='Ruined Leather Scraps').quantity,30);
  assert.equal(view.currentCost,540);assert.equal(view.currentProfit,59);
  assert.equal(context.plannerPurchaseAlternatives(view).find(item=>item.name==='Ruined Leather Scraps').maximum,11);
  const costs=context.plannerCraftableInputCosts(view,all,market);
  assert.equal(costs.get('Light Leather').buy,35);assert.equal(costs.get('Light Leather').craft,30);
  assert.equal(costs.get('Cured Light Hide').buy,220);assert.equal(costs.get('Cured Light Hide').craft,140);
});
test('all leather-grade conversions can be selected without dropping or double-counting raw inputs',()=>{
  const leather={name:'Light Leather',unitsPerCraft:1,vendorCopper:15,materials:[['Ruined Leather Scraps',3]]};
  const medium={name:'Medium Leather',unitsPerCraft:1,vendorCopper:50,materials:[['Light Leather',4]]};
  const final={name:'Test final',unitsPerCraft:1,vendorCopper:500,materials:[['Medium Leather',2]]};
  const view=context.plannerProjection(final,[leather,medium,final],{'Ruined Leather Scraps':available(10)},
    {keepMaterial:'Ruined Leather Scraps'});
  assert.equal(view.inputs[0].quantity,24);assert.equal(view.currentCost,240);
  assert.deepEqual(Array.from(view.plan.steps),['8 × Light Leather','2 × Medium Leather','1 × Test final']);
});

test('a given raw hide price determines the remaining leather price without changing quotes',()=>{
  const view=context.plannerProjection(pants,recipes,quotes);
  const result=context.plannerPriceCalculation(view,new Map([['Light Hide',90]]));
  assert.equal(result.status,'one-unpriced');assert.equal(result.budget,598);
  assert.equal(result.committed,240);assert.equal(result.remaining,358);assert.equal(result.maximum,35);
  assert.equal(result.total,590);assert.equal(result.profit,9);
  assert.equal(quotes['Light Hide'].auctionCopper,90);
});
test('several blank prices share one budget while all-priced and over-budget cases stay explicit',()=>{
  const view=context.plannerProjection(pants,recipes,quotes,{route:'buy'});
  const shared=context.plannerPriceCalculation(view);
  assert.equal(shared.status,'shared-budget');assert.equal(shared.remaining,498);
  assert.equal(shared.total,598);assert.equal(shared.profit,1);
  const fixed=context.plannerPriceCalculation(view,new Map([['Light Leather',35],['Cured Light Hide',148]]));
  assert.equal(fixed.status,'all-priced');assert.equal(fixed.profit,1);
  const over=context.plannerPriceCalculation(view,new Map([['Light Leather',50],['Cured Light Hide',220]]));
  assert.equal(over.status,'over-budget');assert.equal(over.overBy,222);assert.equal(over.profit,-221);
});
test('calculator scenarios support scraps, profit targets, and a proposed AH output price',()=>{
  const leather={name:'Light Leather',unitsPerCraft:1,vendorCopper:15,materials:[['Ruined Leather Scraps',3]]};
  const view=context.plannerProjection(pants,[...recipes,leather],quotes,{choices:{'Light Leather':'craft','Cured Light Hide':'buy'}});
  const scraps=context.plannerPriceCalculation(view,new Map([['Cured Light Hide',220]]));
  assert.equal(scraps.maximum,9);assert.equal(scraps.unpriced[0].quantity,30);assert.equal(scraps.profit,9);
  const higher=context.plannerPriceCalculation(context.plannerProjection(pants,recipes,quotes),new Map([['Light Hide',90]]),{minimumProfit:10});
  assert.equal(higher.maximum,34);assert.equal(higher.profit,19);
  const auction=context.plannerPriceCalculation(context.plannerProjection(pants,recipes,quotes,{destination:'auction'}),new Map(),{salePrice:1000});
  assert.equal(auction.gross,1000);assert.equal(auction.fee,50);assert.equal(auction.budget,949);
});
test('invalid calculator prices and unaffordable positive purchases never produce a false profitable plan',()=>{
  const view=context.plannerProjection(pants,recipes,quotes);
  assert.equal(context.plannerPriceCalculation(view,new Map([['Light Hide',-1]])).status,'invalid');
  assert.equal(context.plannerPriceCalculation(view,new Map([['Light Hide',1.5]])).status,'invalid');
  assert.equal(context.plannerPriceCalculation(view,new Map(),{minimumProfit:0}).status,'invalid');
  assert.equal(context.plannerPriceCalculation(view,new Map([['Light Hide',448]])).status,'no-paid-price');
  assert.equal(context.plannerPriceCalculation(context.plannerProjection(pants,recipes,quotes,{destination:'auction'})).status,'no-sale-price');
});

test('calculator proposed AH prices and profit targets account for the entire output batch',()=>{
  const batch={name:'Batch item',unitsPerCraft:3,vendorCopper:20,materials:[['Raw',2]]};
  const view=context.plannerProjection(batch,[batch],{}, {destination:'auction'});
  const result=context.plannerPriceCalculation(view,new Map(),{salePrice:101,minimumProfit:10});
  assert.equal(result.gross,303);assert.equal(result.fee,15);assert.equal(result.budget,278);
  assert.equal(result.maximum,139);assert.equal(result.total,278);assert.equal(result.profit,10);
});

test('a warning requires no extra auction inputs and greater proceeds after fixed supplies',()=>{
  const make=(recipeId,payout,materials)=>({recipeId,name:recipeId,unitsPerCraft:1,vendorCopper:payout,materials});
  const all=[make('wasteful',200,[['Leather',8],['Thread',5]]),make('efficient',190,[['Leather',7],['Thread',1]]),
    make('needs-hide',900,[['Leather',1],['Hide',1]])];
  const result=context.plannerRecipeComparisons(all,{Thread:{vendorCopper:10}});
  const warning=result.rows[0].better;
  assert.equal(warning.recipe.recipeId,'efficient');assert.equal(warning.gain,30);
  assert.equal(result.rows[1].better,null);
  assert.equal(result.missing,3); // Proof works without making up purchase prices.
});
test('whole batches can replace a craft, but fractional crafts cannot',()=>{
  const all=[{recipeId:'large',name:'Large',unitsPerCraft:1,vendorCopper:100,materials:[['Raw',5]]},
    {recipeId:'small',name:'Small',unitsPerCraft:3,vendorCopper:20,materials:[['Raw',2]]}];
  const result=context.plannerRecipeComparisons(all,{});
  assert.equal(result.rows[0].better.crafts,2);assert.equal(result.rows[0].better.gain,20);
  all[0].materials[0][1]=3;
  assert.equal(context.plannerRecipeComparisons(all,{}).rows[0].better,null);
});
test('a higher profit per craft with more materials is only a quote ranking',()=>{
  const all=[{recipeId:'pants',name:'Pants',unitsPerCraft:1,vendorCopper:599,materials:[['Leather',10],['Hide',1]]},
    {recipeId:'gloves',name:'Gloves',unitsPerCraft:1,vendorCopper:181,materials:[['Leather',4],['Hide',1]]}];
  const result=context.plannerRecipeComparisons(all,{Leather:available(10),Hide:available(10)});
  assert.equal(result.ranked[0].recipe.name,'Pants');
  assert.equal(result.rows[1].better,null);
  assert.equal(result.rows[0].better,null);
  assert.equal(context.plannerRecipeComparisons(all,{Leather:{...available(10),status:'error'},Hide:available(10)}).ranked.length,0);
});
test('comparisons expand selected intermediate routes and always start with vendor sales',()=>{
  const final={recipeId:'final',name:'Final',unitsPerCraft:1,vendorCopper:140,materials:[['Cured Light Hide',1]]};
  const all=[hide,final];
  const result=context.plannerRecipeComparisons(all,{Salt:{vendorCopper:50}});
  assert.equal(result.rows[0].better.recipe.name,'Final');
  assert.equal(result.rows[0].better.gain,30);
  const bought=context.plannerRecipeComparisons(all,{Salt:{vendorCopper:50}},{final:{route:'buy'}});
  assert.equal(bought.rows[0].better,null);
  const auction=context.plannerRecipeComparisons(all,{Salt:{vendorCopper:50},'Cured Light Hide':available(200)}, {hide:{destination:'auction'}});
  assert.equal(auction.rows[0].view.net,110);assert.equal(auction.rows[0].view.destination,'vendor');assert.equal(auction.rows[0].better.recipe.name,'Final');
});

test('vendor replacements stay within their profession even when another profession uses the same inputs',()=>{
  const all=[{recipeId:'leatherworking:a',name:'Leather craft',unitsPerCraft:1,vendorCopper:100,materials:[['Raw',2]]},
    {recipeId:'cooking:b',name:'Food craft',unitsPerCraft:1,vendorCopper:900,materials:[['Raw',1]]},
    {recipeId:'leatherworking:c',name:'Better leather craft',unitsPerCraft:1,vendorCopper:150,materials:[['Raw',2]]}];
  const result=context.plannerRecipeComparisons(all,{});
  assert.equal(result.rows[0].better.recipe.name,'Better leather craft');
  assert.equal(result.rows[2].better,null);
  assert.equal(result.rows[1].better,null);
  all[1].profession='Leatherworking';all[0].profession='Leatherworking';
  assert.equal(context.plannerRecipeComparisons(all,{}).rows[0].better.recipe.name,'Food craft');
});

test('the player’s bought-leather and cured-hide prices are shared across recipes without inventing raw-hide prices',()=>{
  const embossed={recipeId:'embossed',name:'Embossed Leather Pants',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:347,
    materials:[['Light Leather',6],['Cured Light Hide',1],['Coarse Thread',2]]};
  const all=[{...pants,profession:'Leatherworking'},{...hide,profession:'Leatherworking'},embossed,
    {recipeId:'food',name:'Food',profession:'Cooking',unitsPerCraft:1,vendorCopper:9999,materials:[['Light Leather',1]]}];
  const prices=new Map([['Light Leather',35],['Cured Light Hide',148]]);
  const result=context.plannerComparePurchasePrices(all[0],all,{...quotes,'Coarse Thread':{vendorCopper:10}},prices);
  assert.equal(result.selected.cost,598);assert.equal(result.selected.profit,1);
  assert.equal(result.best.recipe.name,'Light Leather Pants');
  assert.equal(result.rows.find(row=>row.recipe.recipeId==='embossed').profit,-31);
  assert.equal(result.rows.find(row=>row.recipe.recipeId==='hide').profit,null);
  assert.equal(result.rows.length,3);
  prices.set('Light Leather',20);
  assert.equal(context.plannerComparePurchasePrices(all[0],all,quotes,prices).selected.profit,151);
});

test('other purchase options choose the best known recipe for each alternative material',()=>{
  const catalog=vm.createContext({});
  for(const file of ['known-recipes-data.js','auction-prices.js','recipe-buying-plan.js','planner-core.js'])
    vm.runInContext(fs.readFileSync(path.join(__dirname,'../professions',file),'utf8'),catalog);
  const result=JSON.parse(vm.runInContext(`JSON.stringify((()=>{
    const recipe=knownRecipes.find(item=>item.name==='Light Leather Pants');
    const prices=new Map([['Light Leather',35],['Cured Light Hide',148]]);
    return plannerOtherPurchaseTargets(recipe,knownRecipes,auctionPriceSnapshot.materials,prices)
      .map(option=>({name:option.recipe.name,material:option.material,maximum:option.maximum,profit:option.profit,quantity:option.quantity}));
  })())`,catalog));
  for(const [name,material,maximum,profit,quantity] of [
    // Green Leather Armor permits a higher Heavy Leather ceiling than Dusky
    // Leather Leggings: 2366 payout - 600 supplies - 9 * 196 leather = 2c profit.
    ['Green Leather Armor','Heavy Leather',196,2,9],['Dark Leather Pants','Medium Leather',53,3,12],
    ['Cured Light Hide','Light Hide',58,2,1],['Kodo Hide Bag','Thin Kodo Leather',32,4,3]]) {
    assert.deepEqual(result.find(option=>option.material===material),{name,material,maximum,profit,quantity});
  }
});
test('other options do not invent several unknown prices or override existing purchase prices',()=>{
  const base={recipeId:'base',name:'Base',profession:'Cooking',unitsPerCraft:1,vendorCopper:10,materials:[['Raw',1]]};
  const other={recipeId:'other',name:'Other',profession:'Cooking',unitsPerCraft:1,vendorCopper:50,materials:[['Raw',1],['Extra',2]]};
  const unknown={recipeId:'unknown',name:'Unknown',profession:'Cooking',unitsPerCraft:1,vendorCopper:999,materials:[['A',1],['B',1]]};
  const prices=new Map([['Raw',9]]);
  const options=context.plannerOtherPurchaseTargets(base,[base,other,unknown],{},prices);
  assert.equal(options.length,1);assert.equal(options[0].maximum,19);assert.equal(options[0].profit,3);
  assert.equal(options[0].prices.get('Raw'),9);assert.equal(prices.has('Extra'),false);
  assert.equal(context.plannerOtherPurchaseTargets(base,[base,other],{},new Map()).length,0);
});

test('an AH average or ask above a mathematical buy ceiling is not an actionable opportunity',()=>{
  const base={recipeId:'base',name:'Base',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:100,materials:[['Known',1]]};
  const hide={recipeId:'hide',name:'Cured Medium Hide',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:200,materials:[['Medium Hide',1],['Salt',1]]};
  const prices=new Map([['Known',16]]);const now=Date.now();
  const quotes={Salt:{vendorCopper:50},'Medium Hide':{auctionCopper:587,quantity:10,status:'available',scannedAt:new Date(now).toISOString()}};
  const all=[base,hide];
  assert.equal(context.plannerOtherPurchaseTargets(base,all,quotes,prices)[0].maximum,65);
  assert.equal(context.plannerOtherPurchaseOptions(base,all,quotes,prices,1,now).length,0);
  quotes['Medium Hide'].auctionCopper=65;
  let options=context.plannerOtherPurchaseOptions(base,all,quotes,prices,1,now);
  assert.equal(options.length,1);assert.equal(options[0].quotedPrice,65);assert.equal(options[0].profit,85);
  assert.equal(options[0].prices.get('Medium Hide'),65);
  quotes['Medium Hide'].status='error';
  assert.equal(context.plannerOtherPurchaseOptions(base,all,quotes,prices,1,now).length,0);
  quotes['Medium Hide'].status='available';quotes['Medium Hide'].scannedAt=new Date(now-3600001).toISOString();
  assert.equal(context.plannerOtherPurchaseOptions(base,all,quotes,prices,1,now).length,0);
  quotes['Medium Hide'].scannedAt=new Date(now).toISOString();quotes['Medium Hide'].quantity=0;
  assert.equal(context.plannerOtherPurchaseOptions(base,all,quotes,prices,1,now).length,0);
  delete quotes['Medium Hide'];
  assert.equal(context.plannerOtherPurchaseOptions(base,all,quotes,prices,1,now).length,0);
});

test('material routes compare the full cloak chain at quotes instead of treating targets as offers',()=>{
  const leather={name:'Light Leather',unitsPerCraft:1,vendorCopper:15,materials:[['Ruined Leather Scraps',3]]};
  const medium={name:'Medium Leather',unitsPerCraft:1,vendorCopper:50,materials:[['Light Leather',4]]};
  const heavy={name:'Heavy Leather',unitsPerCraft:1,vendorCopper:150,materials:[['Medium Leather',5]]};
  const cloak={name:"Hillman's Cloak",unitsPerCraft:1,vendorCopper:1027,materials:[['Heavy Leather',5],['Fine Thread',2]]};
  const all=[leather,medium,heavy,cloak];
  const market={'Heavy Leather':available(165),'Medium Leather':available(79),'Light Leather':available(44),'Ruined Leather Scraps':available(9),'Fine Thread':{vendorCopper:100}};
  const view=context.plannerProjection(cloak,all,market);
  const group=context.plannerMaterialRoutes(view,all,market)[0];
  assert.deepEqual(Array.from(group.options,option=>option.cost),[825,1975,4400,2700]);
  assert.deepEqual(Array.from(group.options,option=>option.profit),[2,-1148,-3573,-1873]);
  assert.equal(group.best.choices['Heavy Leather'],'buy');assert.equal(group.complete,true);
  const scraps=group.options[3];assert.equal(scraps.purchases[0].quantity,300);
  assert.equal(context.plannerProjection(cloak,all,market,{choices:scraps.choices}).currentProfit,scraps.profit);
  const cheap={...market,'Ruined Leather Scraps':available(1)};
  assert.equal(context.plannerMaterialRoutes(context.plannerProjection(cloak,all,cheap),all,cheap)[0].best.purchases[0].name,'Ruined Leather Scraps');
  const missing={...market,'Medium Leather':{status:'unlisted',quantity:0}};
  const partial=context.plannerMaterialRoutes(context.plannerProjection(cloak,all,missing),all,missing)[0];
  assert.equal(partial.options[1].cost,null);assert.equal(partial.complete,false);
});

test('material routes charge whole batches and keep other selected ingredients',()=>{
  const batch={name:'Batch',unitsPerCraft:3,vendorCopper:1,materials:[['Raw',2]]};
  const final={name:'Final',unitsPerCraft:1,vendorCopper:1000,materials:[['Batch',4],['Cured Light Hide',1]]};
  const all=[batch,hide,final];const market={...quotes,Batch:available(40),Raw:available(10)};
  const view=context.plannerProjection(final,all,market,{choices:{'Cured Light Hide':'buy'}});
  const group=context.plannerMaterialRoutes(view,all,market)[0];
  assert.equal(group.best.cost,40);assert.equal(group.best.purchases[0].quantity,4);
  assert.equal(group.best.profit,740);assert.equal(group.best.choices['Cured Light Hide'],'buy');
});

test('craft is blocked only when the material costs more to make than buy',()=>{
  const leather={name:'Light Leather',unitsPerCraft:1,vendorCopper:15,materials:[['Ruined Leather Scraps',3]]};
  const all=[...recipes,leather];
  const market={...quotes,'Ruined Leather Scraps':available(9)};
  const view=context.plannerProjection(pants,all,market,{choices:{'Cured Light Hide':'buy'}});
  assert.equal(context.plannerCraftRecommendation(view,'Light Leather',10,all,market).allowed,true);
  assert.equal(context.plannerCraftRecommendation(view,'Light Leather',10,all,market,10).allowed,true);
  const losing={...market,'Ruined Leather Scraps':available(10)};
  assert.equal(context.plannerCraftRecommendation(view,'Light Leather',10,all,losing).allowed,true);
  const expensive={...market,'Ruined Leather Scraps':available(12)};
  assert.match(context.plannerCraftRecommendation(view,'Light Leather',10,all,expensive).reason,/costs more than buying/);
  const equal={...market,'Light Leather':available(27)};
  assert.equal(context.plannerCraftRecommendation(view,'Light Leather',10,all,equal).allowed,true);
  const missing={...market,'Ruined Leather Scraps':{status:'unlisted',quantity:0}};
  assert.equal(context.plannerCraftRecommendation(view,'Light Leather',10,all,missing).allowed,true);
});

test('calculator Craft compares raw cost to the ready-made limit from the same profit budget',()=>{
  const leather={name:'Light Leather',unitsPerCraft:1,vendorCopper:15,materials:[['Ruined Leather Scraps',3]]};
  const all=[...recipes,leather];
  const view=context.plannerProjection(pants,all,quotes,{choices:{'Cured Light Hide':'buy'}});
  const prices=new Map([['Cured Light Hide',220],['Ruined Leather Scraps',10]]);
  const compare=(market=quotes,settings={})=>context.plannerBudgetCraftRecommendation(view,'Light Leather',10,all,market,prices,settings);
  assert.equal(compare().buyCost,270);assert.equal(compare().craftCost,300);assert.equal(compare().allowed,false);
  assert.equal(compare({...quotes,'Light Leather':available(99999),'Ruined Leather Scraps':available(1)}).allowed,false);
  prices.set('Ruined Leather Scraps',9);assert.equal(compare().allowed,true);
  prices.delete('Ruined Leather Scraps');
  // Missing raw costs remain unknown; no AH price or invented target is used.
  assert.equal(compare().craftCost,null);assert.equal(compare().allowed,true);
  prices.set('Ruined Leather Scraps',10);prices.set('Cured Light Hide',100);
  assert.equal(compare().buyCost,390);assert.equal(compare().allowed,true);
  assert.equal(compare(quotes,{minimumProfit:99}).buyCost,300);
  assert.equal(compare(quotes,{minimumProfit:100}).allowed,false);
});

test('budget route comparisons use whole intermediate batches and the selected AH sale proceeds',()=>{
  const batch={name:'Batch',unitsPerCraft:3,vendorCopper:1,materials:[['Raw',2]]};
  const final={name:'Final',unitsPerCraft:1,vendorCopper:101,materials:[['Batch',4],['Thread',1]]};
  const market={Thread:{vendorCopper:10},Final:available(200)};
  const all=[batch,final];
  const view=context.plannerProjection(final,all,market,{destination:'auction'});
  const prices=new Map([['Raw',46]]);
  const compare=options=>context.plannerBudgetCraftRecommendation(view,'Batch',4,all,market,prices,options);
  assert.equal(compare({salePrice:200}).buyCost,176);
  assert.equal(compare({salePrice:200}).craftCost,184);
  assert.equal(compare({salePrice:200}).allowed,false);
  assert.equal(compare({salePrice:300}).allowed,true);
});

test('the target material uses its recipe-specific ceiling rather than a saved or entered buy price',()=>{
  const leather={name:'Light Leather',unitsPerCraft:1,vendorCopper:15,materials:[['Ruined Leather Scraps',3]]};
  const all=[...recipes,leather];
  const view=context.plannerProjection(pants,all,quotes,{choices:{'Cured Light Hide':'buy'}});
  const prices=new Map([['Cured Light Hide',100],['Ruined Leather Scraps',8],['Light Leather',20]]);
  const compare=()=>context.plannerBudgetCraftRecommendation(view,'Light Leather',10,all,quotes,prices,{});
  // Pants: (599c payout - 1c profit - 100c hide - 100c thread) / 10 = 39c.
  // Scraps: 3 * 8c = 24c per leather. The old 20c reference must not block it.
  assert.equal(compare().buyCost,390);assert.equal(compare().craftCost,240);assert.equal(compare().allowed,true);
  prices.set('Light Leather',1);
  assert.equal(compare().buyCost,390);assert.equal(compare().allowed,true);
  prices.set('Cured Light Hide',280);
  // With a different other-ingredient price, the same recipe can afford only
  // 21c leather, so crafting at 24c is now above the profitable ceiling.
  assert.equal(compare().buyCost,210);assert.equal(compare().allowed,false);
  prices.delete('Light Leather');
  assert.equal(compare().buyCost,210);assert.equal(compare().allowed,false);
});

test('impossible-profit warnings distinguish free inputs, paid copper floors and unknown proceeds',()=>{
  const view=net=>({net,plan:{status:'ready'},inputs:[{quantity:2,fixed:false,price:null},{quantity:1,fixed:true,price:40}]});
  assert.equal(context.plannerProfitBlocker(view(40)).freeStillUnprofitable,true);
  assert.equal(context.plannerProfitBlocker(view(42)).freeStillUnprofitable,false);
  assert.equal(context.plannerProfitBlocker(view(43)),null);
  assert.equal(context.plannerProfitBlocker(view(null)),null);
  assert.equal(context.plannerProfitBlocker({...view(8),plan:{status:'unknown'}}),null);
});

test('inventory guide compares combinations sharing stock, including selling leftovers',()=>{
  const a={name:'Large',vendorCopper:100,unitsPerCraft:1,materials:[['Leather',6],['Hide',1]]};
  const b={name:'Small',vendorCopper:70,unitsPerCraft:1,materials:[['Leather',4]]};
  const result=context.plannerInventoryGuide('Leather',{Leather:10,Hide:1},[a,b],{Leather:available(1),Hide:available(1)});
  assert.equal(result.best.crafts.Large,1);assert.equal(result.best.crafts.Small,1);
  assert.equal(result.best.payout,170);assert.equal(result.best.cost,0);
  assert.equal(result.best.stock.Leather,0);assert.equal(result.best.stock.Hide,0);
  assert.equal(result.baseline,11);assert.equal(result.best.total-result.baseline,159);
});

test('inventory guide uses existing hides once, buys only missing supplies and never buys the focus material',()=>{
  const inventory={'Light Leather':20,'Cured Light Hide':2};
  const owned=context.plannerInventoryGuide('Light Leather',inventory,recipes,quotes);
  assert.equal(owned.rows.length,0);
  const result=context.plannerInventoryGuide('Light Leather',inventory,recipes,quotes,{allowPurchases:true});
  const plan=result.rows.find(row=>row.crafts['Light Leather Pants']===2);
  assert.ok(plan);assert.equal(plan.cost,200);assert.equal(plan.payout,1198);
  assert.equal(plan.purchases['Fine Thread'],2);assert.equal(plan.purchases['Cured Light Hide'],undefined);
  assert.equal(plan.stock['Light Leather'],0);assert.equal(inventory['Light Leather'],20);
  assert.ok(result.rows.every(row=>!row.purchases['Light Leather']));
});

test('inventory guide keeps whole conversion leftovers and crafting order',()=>{
  const conversion={name:'Leather',unitsPerCraft:2,vendorCopper:1,materials:[['Scraps',3]]};
  const output={name:'Boots',unitsPerCraft:2,vendorCopper:20,materials:[['Leather',3]]};
  const result=context.plannerInventoryGuide('Scraps',{Scraps:6},[conversion,output],{Scraps:available(1)});
  assert.equal(result.best.payout,40);assert.equal(result.best.stock.Leather,1);
  assert.equal(result.best.total,41);assert.deepEqual(Array.from(result.best.steps),['2 × Leather','1 × Boots']);
});

test('inventory guide excludes inactive final recipes, respects AH purchase quantity and preserves unknown values',()=>{
  const output={recipeId:'output',name:'Boots',vendorCopper:100,unitsPerCraft:1,materials:[['Leather',1],['Thread',1]]};
  const market={Leather:available(1),Thread:{...available(2),quantity:1}};
  const plan=context.plannerInventoryGuide('Leather',{Leather:3},[output],market,{allowPurchases:true});
  assert.equal(plan.best.crafts.Boots,1);assert.equal(plan.best.cost,2);
  assert.equal(context.plannerInventoryGuide('Leather',{Leather:3},[output],market,{allowPurchases:true,isActive:()=>false}).rows.length,0);
  const unknown=context.plannerInventoryGuide('Leather',{Leather:1,Thread:1},[output],{});
  assert.equal(unknown.baseline,null);assert.equal(unknown.missingValues.length,2);
  assert.equal(unknown.rows[0].payout,100);
  const noQuote=context.plannerInventoryGuide('Leather',{Leather:1},[output],{}, {allowPurchases:true});
  assert.equal(noQuote.rows.length,0);
});

test('inventory guide preserves a better direct-sale alternative and reports bounded search',()=>{
  const output={name:'Boots',vendorCopper:2,unitsPerCraft:1,materials:[['Leather',1]]};
  const result=context.plannerInventoryGuide('Leather',{Leather:5},[output],{Leather:available(100)});
  assert.equal(result.best.depth,0);assert.equal(result.best.total,475);
  assert.equal(context.plannerInventoryGuide('Leather',{Leather:5},[output],{}, {maxStates:1}).truncated,true);
});

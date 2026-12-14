// The redesigned views share one projection. Quotes are purchase observations;
// target prices are a jointly valid example and never become inventory costs.
function plannerPurchaseQuote(name, quotes) {
  const quote=quotes[name];
  if (quote?.vendorCopper != null) return {price:quote.vendorCopper,source:'Vendor'};
  if (quote?.status==='available' && quote.quantity>0 && quote.auctionCopper!=null)
    return {price:quote.auctionCopper,source:'AH quote'};
  return {price:null,source:'No quote'};
}

function plannerProjection(recipe, recipes, quotes, {destination='vendor',route='craft',keepMaterial=null,choices={}}={}) {
  const outputQuote=quotes[recipe.name];
  const auctionPrice=outputQuote?.status==='available' && outputQuote.quantity>0 ? outputQuote.auctionCopper ?? null : null;
  const salePrice=destination==='auction' ? auctionPrice : recipe.vendorCopper>0 ? recipe.vendorCopper : null;
  const gross=salePrice===null ? null : salePrice*recipe.unitsPerCraft;
  const fee=gross===null ? null : destination==='auction' ? Math.floor(gross*5/100) : 0;
  const net=gross===null ? null : gross-fee;
  const suppliers=new Map(recipes.map(item=>[item.name,item]));
  function craftChoice(name) {
    if (name===keepMaterial) return false;
    const supplier=suppliers.get(name);
    if (keepMaterial && supplier && plannerUsesMaterial(supplier,keepMaterial,recipes)) return true;
    if (Object.prototype.hasOwnProperty.call(choices,name)) return choices[name]==='craft';
    return route==='craft' && !/\bLeather$/.test(name);
  }
  // Only the net proceeds are available to cover ingredient purchases.
  const plan=makeRecipeBuyingPlan({...recipe,vendorCopper:net===null ? 1/recipe.unitsPerCraft : net/recipe.unitsPerCraft},
    recipes,quotes,null,route==='craft',keepMaterial,craftChoice);
  if (net===null) { plan.payout=null;plan.budget=null;plan.variableBudget=null;plan.status='no-sale-price'; }
  const inputs=plan.ingredients.map(item=>({...item,...plannerPurchaseQuote(item.name,quotes),target:item.price}));
  const currentCost=plan.status==='unknown' || inputs.some(item=>item.price===null) ? null
    : inputs.reduce((sum,item)=>sum+item.quantity*item.price,0);
  const currentProfit=net===null || currentCost===null ? null : net-currentCost;
  return {recipe,destination,route,choices,keepMaterial,gross,fee,net,salePrice,plan,inputs,currentCost,currentProfit,
    status:net===null ? 'no-sale-price' : currentProfit===null ? 'missing-quotes' : currentProfit>0 ? 'profitable' : 'wait'};
}

// Recommendations cover the actual route, including whole intermediate batches.
function plannerTimeProfitRecommendation(view, recipes, savedPlans) {
  const policy=savedPlans?.minimumProfitPolicy;
  if (!policy) return null;
  const suppliers=new Map(recipes.map(recipe=>[recipe.name,recipe]));
  const actions=[{recipe:view.recipe,crafts:1},...(view.plan.decisions ?? []).filter(item=>item.craft).map(item=>{
    const recipe=suppliers.get(item.name);
    return {recipe,crafts:recipe ? Math.ceil(item.quantity/recipe.unitsPerCraft) : 1};
  })];
  let seconds=0;const missing=[];
  for (const action of actions) {
    const time=savedPlans.recipes[action.recipe?.recipeId]?.craftTimeSeconds;
    if (!(time>0)) missing.push(action.recipe?.name ?? 'Unknown intermediate');
    else seconds+=action.crafts*time;
  }
  if (missing.length) return {seconds:null,minimumProfit:null,missing:[...new Set(missing)]};
  return {seconds,minimumProfit:Math.max(policy.floorCopper,Math.ceil(seconds*policy.copperPerCastingMinute/60)),missing:[]};
}

function plannerProfitBlocker(view,net=view.net) {
  if (net===null || !Number.isFinite(net) || view.plan.status==='unknown') return null;
  const fixedCost=view.inputs.filter(input=>input.fixed).reduce((sum,input)=>sum+input.quantity*input.price,0);
  const paidUnits=view.inputs.filter(input=>!input.fixed).reduce((sum,input)=>sum+input.quantity,0);
  if (fixedCost>=net) return {fixedCost,freeStillUnprofitable:true};
  if (fixedCost+paidUnits>=net) return {fixedCost,freeStillUnprofitable:false};
  return null;
}

function plannerUsesMaterial(recipe, target, recipes) {
  const suppliers=new Map(recipes.map(item=>[item.name,item]));
  function reaches(name,chain) {
    if (name===target) return true;
    if (chain.has(name)) return false;
    return suppliers.get(name)?.materials.some(([input])=>reaches(input,new Set([...chain,name]))) ?? false;
  }
  return recipe.name!==target && recipe.materials.some(([name])=>reaches(name,new Set([recipe.name])));
}

// Owned ingredients have no purchase expense, but crafting gives up their AH proceeds.
// Compare identical whole-craft baskets; never use vendor buy prices as sale prices.
function plannerGatheredComparisons(target, recipes, quotes, mode='owned') {
  function auctionNet(name, quantity) {
    const quote=quotes[name];
    if (quote?.status!=='available' || !(quote.quantity>0) ||
        !Number.isSafeInteger(quote.auctionCopper) || quote.auctionCopper<0) return null;
    const gross=quote.auctionCopper*quantity;
    return gross-Math.floor(gross*5/100);
  }
  const rows=recipes.filter(recipe=>plannerUsesMaterial(recipe,target,recipes) && recipe.vendorCopper>0).map(recipe=>{
    // Expand only conversions needed to use the selected material. All other inputs
    // must already be owned (or bought explicitly in the alternate mode).
    const view=plannerProjection(recipe,recipes,quotes,{route:'buy',keepMaterial:target});
    const inputs=view.inputs.map(input=>({...input,auctionNet:auctionNet(input.name,input.quantity)}));
    const quantity=inputs.find(input=>input.name===target)?.quantity ?? 0;
    const missing=inputs.filter(input=>mode==='owned' || input.name===target
      ? input.auctionNet===null : input.price===null).map(input=>input.name);
    const others=inputs.filter(input=>input.name!==target);
    const otherCost=mode==='owned' ? 0 : others.some(input=>input.price===null) ? null
      : others.reduce((sum,input)=>sum+input.quantity*input.price,0);
    const vendorNet=otherCost===null ? null : view.net-otherCost;
    const auction=missing.length || !quantity || view.plan.status==='unknown' ? null
      : inputs.filter(input=>mode==='owned' || input.name===target).reduce((sum,input)=>sum+input.auctionNet,0);
    const gain=auction===null || vendorNet===null ? null : vendorNet-auction;
    return {recipe,inputs,quantity,missing,otherCost,vendorNet,auction,gain,
      gainPerMaterial:gain===null ? null : gain/quantity,steps:view.plan.steps ?? []};
  }).sort((a,b)=>(b.gainPerMaterial ?? -Infinity)-(a.gainPerMaterial ?? -Infinity) || a.recipe.name.localeCompare(b.recipe.name));
  return {rows,auctionEach:auctionNet(target,1),best:rows.find(row=>row.gain>0) ?? null,
    complete:rows.every(row=>row.gain!==null)};
}

// Compare complete selected routes, including intermediate crafts and output yields.
// A larger per-craft profit alone says nothing about competing uses of inventory.
function plannerRecipeComparisons(recipes, quotes, optionsById={}) {
  const rows=recipes.map(recipe=>{
    const view=plannerProjection(recipe,recipes,quotes,{...optionsById[recipe.recipeId],destination:'vendor'});
    const category=recipe.profession ?? (recipe.recipeId?.includes(':') ? recipe.recipeId.split(':')[0] : '');
    const resources=new Map(view.inputs.filter(input=>!input.fixed).map(input=>[input.name,input.quantity]));
    const margin=view.net===null || view.plan.status==='unknown' ? null : view.net-view.plan.fixedCost;
    return {recipe,category,view,resources,margin,better:null};
  });
  for (const row of rows) {
    if (row.margin===null) continue;
    for (const other of rows) {
      if (other===row || other.category!==row.category || other.margin===null || !other.resources.size) continue;
      // Whole crafts only: fractional output or a recipe requiring an extra material
      // cannot replace this craft from the same available auction materials.
      const count=Math.floor(Math.min(...[...other.resources].map(([name,quantity])=>(row.resources.get(name) ?? 0)/quantity)));
      if (count<1) continue;
      const crafts=other.margin>0 ? count : 1;
      const gain=crafts*other.margin-row.margin;
      if (gain>0 && (!row.better || gain>row.better.gain)) row.better={recipe:other.recipe,crafts,gain};
    }
  }
  const ranked=rows.filter(row=>row.view.currentProfit!==null)
    .sort((a,b)=>b.view.currentProfit-a.view.currentProfit || a.recipe.name.localeCompare(b.recipe.name));
  return {rows,ranked,missing:rows.filter(row=>row.view.currentProfit===null).length};
}

function plannerCoins(amount) {
  if (amount===null || !Number.isFinite(amount)) return 'Unknown';
  const sign=amount<0 ? '−' : '';
  amount=Math.abs(amount);
  const gold=Math.floor(amount/10000),silver=Math.floor(amount%10000/100),copper=Math.round((amount%100)*100)/100;
  return sign+[gold ? `${gold}g` : '',silver ? `${silver}s` : '',copper || (!gold&&!silver) ? `${copper}c` : ''].filter(Boolean).join(' ');
}

// One purchase-price scenario shared by every recipe. Never invent prices for
// ingredients absent from the scenario or silently replace a bought cured hide.
function plannerComparePurchasePrices(recipe, recipes, quotes, prices, minimumProfit=1) {
  const category=item=>item.profession ?? (item.recipeId?.includes(':') ? item.recipeId.split(':')[0] : '');
  const rows=recipes.filter(item=>category(item)===category(recipe)).map(item=>{
    const inputs=item.materials.map(([name,quantity])=>({name,quantity,
      price:quotes[name]?.vendorCopper ?? prices.get(name) ?? null}));
    const missing=inputs.filter(input=>input.price===null || !Number.isSafeInteger(input.price) || input.price<0);
    const cost=missing.length ? null : inputs.reduce((sum,input)=>sum+input.quantity*input.price,0);
    const payout=item.vendorCopper>0 ? item.vendorCopper*item.unitsPerCraft : null;
    const profit=cost===null || payout===null ? null : payout-cost;
    return {recipe:item,inputs,missing,cost,payout,profit,worthCrafting:profit!==null && profit>=minimumProfit};
  });
  const profitable=rows.filter(row=>row.worthCrafting).sort((a,b)=>b.profit-a.profit || a.recipe.name.localeCompare(b.recipe.name));
  const selected=rows.find(row=>row.recipe.recipeId===recipe.recipeId);
  return {rows,selected,best:profitable[0] ?? null,profitable,missing:rows.filter(row=>row.profit===null).length,minimumProfit};
}

// Complete one missing AH material at a time. Keep every already-priced input
// fixed, and retain only the best craft enabled by each material's buy ceiling.
function plannerOtherPurchaseTargets(recipe, recipes, quotes, prices, minimumProfit=1) {
  const base=plannerComparePurchasePrices(recipe,recipes,quotes,prices,minimumProfit);
  if (base.selected?.profit===null || !base.selected) return [];
  const requiredProfit=Math.max(minimumProfit,base.selected.profit+1,(base.best?.profit ?? -Infinity)+1);
  const ceilings=new Map();
  for (const row of base.rows) {
    const missing=[...new Set(row.missing.map(input=>input.name))];
    if (missing.length!==1 || row.payout===null) continue;
    const name=missing[0];
    const quantity=row.inputs.filter(input=>input.name===name).reduce((sum,input)=>sum+input.quantity,0);
    const knownCost=row.inputs.filter(input=>input.name!==name).reduce((sum,input)=>sum+input.quantity*input.price,0);
    const maximum=Math.floor((row.payout-requiredProfit-knownCost)/quantity);
    if (maximum>=1 && maximum>(ceilings.get(name) ?? 0)) ceilings.set(name,maximum);
  }
  return [...ceilings].map(([material,maximum])=>{
    const scenario=new Map([...prices,[material,maximum]]);
    const compared=plannerComparePurchasePrices(recipe,recipes,quotes,scenario,minimumProfit);
    const best=compared.best;
    if (!best || best.profit<requiredProfit) return null;
    return {material,maximum,recipe:best.recipe,cost:best.cost,profit:best.profit,
      quantity:best.inputs.filter(input=>input.name===material).reduce((sum,input)=>sum+input.quantity,0),prices:scenario};
  }).filter(Boolean).sort((a,b)=>a.recipe.name.localeCompare(b.recipe.name));
}

// A mathematical ceiling is not evidence that materials can be bought there.
// Only surface opportunities supported by a recent, sufficiently stocked quote.
function plannerOtherPurchaseOptions(recipe, recipes, quotes, prices, minimumProfit=1, now=Date.now()) {
  const base=plannerComparePurchasePrices(recipe,recipes,quotes,prices,minimumProfit);
  const requiredProfit=Math.max(minimumProfit,(base.selected?.profit ?? -Infinity)+1,(base.best?.profit ?? -Infinity)+1);
  return plannerOtherPurchaseTargets(recipe,recipes,quotes,prices,minimumProfit).flatMap(target=>{
    const quote=quotes[target.material];
    const age=now-Date.parse(quote?.scannedAt);
    if (quote?.status!=='available' || !(quote.quantity>0) || !Number.isSafeInteger(quote.auctionCopper) ||
        quote.auctionCopper<=0 || quote.auctionCopper>target.maximum || !Number.isFinite(age) || age<0 || age>3600000) return [];
    const scenario=new Map([...prices,[target.material,quote.auctionCopper]]);
    const best=plannerComparePurchasePrices(recipe,recipes,quotes,scenario,minimumProfit).best;
    if (!best || best.profit<requiredProfit) return [];
    const quantity=best.inputs.filter(input=>input.name===target.material).reduce((sum,input)=>sum+input.quantity,0);
    if (!quantity || quote.quantity<quantity) return [];
    const knownCost=best.cost-quantity*quote.auctionCopper;
    const maximum=Math.floor((best.payout-requiredProfit-knownCost)/quantity);
    return [{material:target.material,maximum,recipe:best.recipe,cost:best.cost,profit:best.profit,quantity,
      prices:scenario,quotedPrice:quote.auctionCopper,scannedAt:quote.scannedAt,sourceUrl:quote.sourceUrl}];
  }).sort((a,b)=>b.profit-a.profit || a.recipe.name.localeCompare(b.recipe.name));
}

// Solve each ingredient independently while keeping every other purchase at its
// quoted price. Each result is a complete alternative, never a combined set of caps.
function plannerPurchaseAlternatives(view) {
  const inputs=view.profitPlanPrices ? view.inputs.map(input=>({...input,price:input.target})) : view.inputs;
  return inputs.filter(input=>!input.fixed).map(input=>{
    const others=inputs.filter(other=>other.name!==input.name);
    const base={name:input.name,quantity:input.quantity,others};
    if (view.plan.budget===null || others.some(other=>other.price===null)) return {...base,status:'missing-quotes',maximum:null};
    const otherCost=others.reduce((sum,other)=>sum+other.quantity*other.price,0);
    const maximum=Math.floor((view.plan.budget-otherCost)/input.quantity);
    if (maximum<1) return {...base,status:'no-paid-price',maximum:null,otherCost};
    const total=otherCost+input.quantity*maximum;
    return {...base,status:'ready',maximum,otherCost,total,profit:view.net-total};
  });
}

// Compare every known purchase depth for each direct craftable ingredient.
// Quantities use whole crafting batches, including intermediate leftovers.
function plannerMaterialRoutes(view, recipes, quotes) {
  const suppliers=new Map(recipes.map(recipe=>[recipe.name,recipe]));
  function routes(name,quantity,chain) {
    const bought={purchases:[{name,quantity}],choices:{[name]:'buy'}};
    const supplier=suppliers.get(name);
    if (!supplier || chain.has(name)) return [bought];
    const crafts=Math.ceil(quantity/supplier.unitsPerCraft);
    let crafted=[{purchases:[],choices:{[name]:'craft'}}];
    for (const [input,amount] of supplier.materials) {
      const next=routes(input,amount*crafts,new Set([...chain,name]));
      crafted=crafted.flatMap(left=>next.filter(right=>Object.keys(right.choices).every(key=>
        !left.choices[key] || left.choices[key]===right.choices[key])).map(right=>({
          purchases:[...left.purchases,...right.purchases],choices:{...left.choices,...right.choices}})));
    }
    return [bought,...crafted];
  }
  const selected={...view.choices,...Object.fromEntries((view.plan.decisions ?? []).map(input=>[input.name,input.craft?'craft':'buy']))};
  return view.recipe.materials.filter(([name])=>suppliers.has(name)).map(([name,quantity])=>{
    const options=routes(name,quantity,new Set([view.recipe.name])).map(option=>{
      const totals=new Map();
      for (const input of option.purchases) totals.set(input.name,(totals.get(input.name) ?? 0)+input.quantity);
      const purchases=[...totals].map(([name,quantity])=>({name,quantity,price:plannerPurchaseQuote(name,quotes).price}));
      const cost=purchases.some(input=>input.price===null) ? null : purchases.reduce((sum,input)=>sum+input.quantity*input.price,0);
      const choices={...selected,...option.choices};
      const projected=plannerProjection(view.recipe,recipes,quotes,{destination:view.destination,choices});
      return {purchases,cost,choices,profit:projected.currentProfit};
    });
    const known=options.filter(option=>option.cost!==null);
    const best=known.reduce((best,option)=>!best || option.cost<best.cost ? option : best,null);
    return {name,quantity,options,best,complete:known.length===options.length};
  });
}

function plannerCraftRecommendation(view, name, quantity, recipes, quotes) {
  // Compare all known crafting depths against buying this same material.
  // Final recipe profit and the calculator profit target do not gate Craft.
  const subtree={...view,recipe:{...view.recipe,name:'Material route comparison',materials:[[name,quantity]]}};
  const group=plannerMaterialRoutes(subtree,recipes,quotes)[0];
  const crafted=group?.options.filter(option=>option.choices[name]==='craft' && option.cost!==null)
    .sort((a,b)=>a.cost-b.cost)[0];
  const bought=group?.options[0];
  const costs={buyCost:bought?.cost ?? null,craftCost:crafted?.cost ?? null};
  if (!crafted) return {...costs,allowed:true};
  if (bought.cost!==null && crafted.cost>bought.cost)
    return {...costs,allowed:false,reason:`Crafting ${name} costs more than buying it ready-made.`};
  return {...costs,allowed:true,choices:crafted.choices};
}

function plannerSavedPlanPrices(plan) {
  return new Map(Object.entries({...plan?.craftInputPricesCopper,...plan?.buyPricesCopper}).filter(([,price])=>price!==null));
}

// Use one calculation for the saved plan while retaining actual quotes separately.
function plannerApplyProfitPlan(view,prices,minimumProfit=1) {
  const calculated=plannerPriceCalculation(view,prices,{minimumProfit});
  const targets=new Map((calculated.example ?? calculated.locked ?? []).map(input=>[input.name,input.price]));
  const inputs=view.inputs.map(input=>({...input,target:targets.get(input.name) ?? null}));
  const ingredients=inputs.map(input=>({...input,price:input.target}));
  const fixedCost=ingredients.filter(input=>input.fixed).reduce((sum,input)=>sum+input.quantity*(input.price ?? 0),0);
  const ready=calculated.example && calculated.profit>=minimumProfit;
  const status=ready ? 'ready' : calculated.status==='over-budget' ? 'saved-prices-exceed-budget'
    : calculated.status==='no-paid-price' ? 'paid-inputs-exceed-budget' : calculated.status==='no-sale-price' ? 'no-sale-price' : 'unknown';
  return {...view,inputs,profitPlanPrices:prices,profitPlanMinimumProfit:minimumProfit,profitPlanCalculation:calculated,
    plan:{...view.plan,ingredients,budget:calculated.budget,fixedCost,
      variableBudget:calculated.budget===null ? null : calculated.budget-fixedCost,
      total:calculated.total ?? null,profit:calculated.profit ?? null,status}};
}

// Purchase assumptions belong to the selected recipe plan.
function plannerScenarioPurchaseQuotes(quotes,prices=new Map()) {
  const names=new Set([...Object.keys(quotes),...prices.keys()]);
  return Object.fromEntries([...names].map(name=>{
    const vendorCopper=quotes[name]?.vendorCopper;
    if (vendorCopper!=null) return [name,{vendorCopper}];
    const price=prices.get(name);
    return [name,Number.isSafeInteger(price) && price>=0
      ? {auctionCopper:price,quantity:1,status:'available'} : {auctionCopper:null,quantity:0,status:'unlisted'}];
  }));
}

function plannerBudgetCraftRecommendation(view,name,quantity,recipes,quotes,prices,options={}) {
  const shared=plannerScenarioPurchaseQuotes(quotes,prices);
  // Raw-input costs stay fixed. Do not solve cheaper raw prices for this route.
  const crafted=plannerCraftRecommendation(view,name,quantity,recipes,shared);
  const current=plannerPriceCalculation(view,prices,options);
  const completed=new Map((current.example ?? current.locked ?? []).map(input=>[input.name,input.price]));
  const selected={...view.choices,...Object.fromEntries((view.plan.decisions ?? []).map(input=>[input.name,input.craft?'craft':'buy']))};
  const bought=plannerProjection(view.recipe,recipes,shared,{choices:{...selected,[name]:'buy'}});
  const target=bought.inputs.find(input=>input.name===name);
  // Use the same other-ingredient prices shown in the calculator's plan.
  // Missing prices stay unknown; AH listings never supply profit limits.
  const others=bought.inputs.filter(input=>input.name!==name).map(input=>({...input,
    price:input.fixed ? input.price : prices.get(input.name) ?? completed.get(input.name) ?? input.price}));
  const missingPrices=others.filter(input=>input.price===null || !Number.isSafeInteger(input.price) || input.price<0).map(input=>input.name);
  const otherCost=missingPrices.length ? null : others.reduce((sum,input)=>sum+input.quantity*input.price,0);
  const unitLimit=current.status!=='invalid' && current.budget!==null && otherCost!==null && target
    ? Math.floor((current.budget-otherCost)/target.quantity) : null;
  const buyCost=unitLimit===null ? null : unitLimit*quantity;
  const craftCost=crafted.craftCost;
  const tooExpensive=buyCost!==null && craftCost!==null && craftCost>buyCost;
  return {buyCost,craftCost,missingPrices,otherCost,budget:current.budget,choices:crafted.choices,allowed:!tooExpensive,
    reason:tooExpensive ? `Crafting costs ${plannerCoins(craftCost/quantity)} each; this recipe can afford at most ${plannerCoins(unitLimit)} each.` : null};
}

function plannerCraftableInputCosts(view, recipes, quotes) {
  const suppliers=new Map(recipes.map(recipe=>[recipe.name,recipe]));
  const costs=new Map();
  for (const input of view.plan.decisions ?? []) {
    if (costs.has(input.name)) continue;
    const supplier=suppliers.get(input.name);
    const crafted=plannerProjection(supplier,recipes,quotes,{route:view.route,keepMaterial:view.keepMaterial,choices:view.choices});
    costs.set(input.name,{buy:plannerPurchaseQuote(input.name,quotes).price,
      craft:crafted.currentCost===null ? null : crafted.currentCost/supplier.unitsPerCraft});
  }
  return costs;
}

// Calculator overrides belong to an isolated scenario; they never change AH quotes.
function plannerPriceCalculation(view, prices=new Map(), {minimumProfit=1,salePrice=null}={}) {
  const gross=salePrice===null ? view.gross : salePrice*view.recipe.unitsPerCraft;
  const fee=gross===null ? null : view.destination==='auction' ? Math.floor(gross*5/100) : 0;
  const net=gross===null ? null : gross-fee;
  const base={gross,fee,net,minimumProfit,budget:null,locked:[],unpriced:[],remaining:null};
  if (!Number.isSafeInteger(minimumProfit) || minimumProfit<1 ||
      (salePrice!==null && (!Number.isSafeInteger(salePrice) || salePrice<1)))
    return {...base,status:'invalid',message:'Use whole copper amounts and a profit target of at least 1c.'};
  if (net===null) return {...base,status:'no-sale-price',message:'Enter an AH sale price or select Vendor to calculate a purchase budget.'};
  const budget=net-minimumProfit;
  const locked=[],unpriced=[];
  for (const input of view.inputs) {
    const overridden=prices.has(input.name);
    const price=overridden ? prices.get(input.name) : input.fixed ? input.price : null;
    if (price===null) {unpriced.push({...input});continue;}
    if (!Number.isSafeInteger(price) || price<0) return {...base,budget,status:'invalid',message:`Enter a whole copper price of 0 or more for ${input.name}.`};
    locked.push({...input,price,provided:overridden});
  }
  const committed=locked.reduce((sum,item)=>sum+item.quantity*item.price,0);
  const remaining=budget-committed;
  const result={...base,budget,locked,unpriced,committed,remaining};
  if (view.plan.status==='unknown') return {...result,status:'invalid',message:'This ingredient route cannot be calculated.'};
  if (remaining<0) return {...result,status:'over-budget',overBy:-remaining,
    total:unpriced.length ? null : committed,profit:unpriced.length ? null : net-committed};
  if (!unpriced.length) return {...result,status:'all-priced',total:committed,profit:net-committed,example:locked};
  const units=unpriced.reduce((sum,item)=>sum+item.quantity,0);
  if (remaining<units) return {...result,status:'no-paid-price',message:'The remaining budget cannot pay at least 1c for each unpriced material. Lower a set price or explicitly enter 0 for materials obtained free.'};
  const startingPrice=Math.floor(remaining/units);
  const allocated=unpriced.map(item=>({...item,price:startingPrice}));
  let leftover=remaining-startingPrice*units;
  for (const item of [...allocated].sort((a,b)=>a.quantity-b.quantity || a.name.localeCompare(b.name))) {
    const extra=Math.floor(leftover/item.quantity);item.price+=extra;leftover-=extra*item.quantity;
  }
  const example=[...locked,...allocated];
  const total=example.reduce((sum,item)=>sum+item.quantity*item.price,0);
  return {...result,status:unpriced.length===1 ? 'one-unpriced' : 'shared-budget',
    maximum:unpriced.length===1 ? allocated[0].price : null,example,total,profit:net-total};
}

// Search whole crafts sharing one stock. The selected material is never bought,
// so enabling purchases cannot create an unbounded buy/craft loop.
function plannerInventoryGuide(target, inventory, recipes, quotes, {allowPurchases=false,isActive=()=>true,maxStates=2000}={}) {
  const stock=Object.fromEntries(Object.entries(inventory).filter(([,q])=>Number.isSafeInteger(q)&&q>0));
  const suppliers=new Map(recipes.map(r=>[r.name,r]));
  const candidates=recipes.filter(r=>isActive(r)&&r.vendorCopper>0&&plannerUsesMaterial(r,target,recipes));
  function saleOption(name,q) {
    const quote=quotes[name];
    const auction=quote?.status==='available'&&quote.quantity>0&&Number.isSafeInteger(quote.auctionCopper)
      ? q*quote.auctionCopper-Math.floor(q*quote.auctionCopper*.05) : null;
    const vendor=suppliers.get(name)?.vendorCopper;
    const vendorTotal=vendor>0?vendor*q:null;
    const useAuction=auction!==null&&(vendorTotal===null||auction>=vendorTotal);
    return {name,quantity:q,proceeds:useAuction?auction:vendorTotal,destination:useAuction?'Auction House':vendorTotal!==null?'Vendor':null};
  }
  function resale(name,q) {return q?saleOption(name,q).proceeds:0;}
  const value=items=>Object.entries(items).reduce((sum,[name,q])=>{const price=resale(name,q);return sum===null||price===null?null:sum+price;},0);
  const baseline=value(stock);
  function advance(state,recipe,craftMissing) {
    const next={stock:{...state.stock},purchases:{...state.purchases},crafts:{...state.crafts},steps:[...state.steps],cost:state.cost,payout:state.payout,depth:state.depth+1};
    function take(name,q,chain) {
      const owned=Math.min(next.stock[name]??0,q);next.stock[name]=(next.stock[name]??0)-owned;q-=owned;
      if (!q) return true;
      const supplier=suppliers.get(name);
      if (craftMissing&&supplier&&!chain.has(name)&&name!==target) {
        const count=Math.ceil(q/supplier.unitsPerCraft);
        for (const [input,amount] of supplier.materials) if(!take(input,amount*count,new Set([...chain,name]))) return false;
        next.stock[name]=(next.stock[name]??0)+count*supplier.unitsPerCraft-q;
        next.steps.push(`${count} × ${name}`);return true;
      }
      if(!allowPurchases||name===target) return false;
      const purchase=plannerPurchaseQuote(name,quotes);
      if(purchase.price===null) return false;
      const total=(next.purchases[name]??0)+q;
      if(purchase.source==='AH quote'&&total>quotes[name].quantity) return false;
      next.purchases[name]=total;next.cost+=q*purchase.price;return true;
    }
    for(const [name,q] of recipe.materials) if(!take(name,q,new Set([recipe.name]))) return null;
    if((next.stock[target]??0)>=(state.stock[target]??0)) return null;
    next.crafts[recipe.name]=(next.crafts[recipe.name]??0)+1;
    next.steps.push(`1 × ${recipe.name}`);next.payout+=recipe.vendorCopper*recipe.unitsPerCraft;
    next.leftoverValue=value(next.stock);next.total=next.leftoverValue===null?null:next.payout-next.cost+next.leftoverValue;
    return next;
  }
  const initial={stock,purchases:{},crafts:{},steps:[],cost:0,payout:0,depth:0,leftoverValue:baseline,total:baseline};
  const queue=[initial],seen=new Map(),alternatives=new Map();let best=initial,cursor=0,truncated=false;
  const score=s=>s.total??s.payout-s.cost;
  // Evaluate full batches of every recipe before the combination search, so a
  // search cap never hides the user's straightforward 'craft two pants' option.
  const fullBatches=[];
  for(const recipe of candidates) {
    let batch=null;
    for(const craftMissing of [false,true]) {
      let current=initial,next;
      while(current.depth<100&&(next=advance(current,recipe,craftMissing))) current=next;
      if(current.depth===100) truncated=true;
      if(current.depth&&(!batch||score(current)>score(batch))) batch=current;
    }
    if(batch) {fullBatches.push(batch);if(score(batch)>score(best)) best=batch;}
  }
  while(cursor<queue.length&&cursor<maxStates) {
    const state=queue[cursor++];
    if(state.depth>=100) {truncated=true;continue;}
    for(const recipe of candidates) for(const craftMissing of [false,true]) {
      const next=advance(state,recipe,craftMissing);if(!next) continue;
      const key=JSON.stringify([Object.entries(next.stock).filter(([,q])=>q>0).sort(),Object.entries(next.purchases).sort()]);
      if((seen.get(key)??-Infinity)>=next.payout-next.cost) continue;
      seen.set(key,next.payout-next.cost);
      if(queue.length<maxStates) queue.push(next);else truncated=true;
      if(score(next)>score(best)) best=next;
      const names=JSON.stringify(Object.entries(next.crafts).sort());
      if(!alternatives.has(names)||score(next)>score(alternatives.get(names))) alternatives.set(names,next);
    }
  }
  const ranked=[...alternatives.values()].sort((a,b)=>score(b)-score(a)).slice(0,8);
  const rows=[...ranked];
  for(const batch of fullBatches) if(!rows.some(row=>JSON.stringify(row.crafts)===JSON.stringify(batch.crafts))) rows.push(batch);
  rows.sort((a,b)=>score(b)-score(a));
  return {baseline,sales:Object.entries(stock).map(([name,q])=>saleOption(name,q)),best,rows,truncated,missingValues:Object.keys(stock).filter(name=>resale(name,stock[name])===null),candidates:candidates.length};
}

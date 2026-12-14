// The JSON is the source; direct-file visits can use its generated HTML fallback.
let recipeProfitPlans=null;
function validateRecipeProfitPlans(data,recipes,vendorQuotes={}) {
  if (data?.schemaVersion!==1 || data.unit!=='copper-per-item' || !data.recipes) throw new Error('Invalid recipe profit plans');
  if (data.minimumProfitPolicy && (!Number.isSafeInteger(data.minimumProfitPolicy.floorCopper) || data.minimumProfitPolicy.floorCopper<1 ||
      !Number.isSafeInteger(data.minimumProfitPolicy.copperPerCastingMinute) || data.minimumProfitPolicy.copperPerCastingMinute<1))
    throw new Error('Invalid time-based profit policy');
  for (const recipe of recipes) {
    const plan=data.recipes[recipe.recipeId];
    if (!plan || plan.recipeName!==recipe.name || plan.destination!=='vendor' || plan.ingredientRoute!=='buy' ||
        !Number.isSafeInteger(plan.minimumProfitCopper) || plan.minimumProfitCopper<1 ||
        !plan.buyPricesCopper || !plan.maximumBuyCopper || !plan.craftInputPricesCopper) throw new Error(`Invalid plan for ${recipe.name}`);
    if (plan.craftTimeSeconds!==undefined && (!Number.isFinite(plan.craftTimeSeconds) || plan.craftTimeSeconds<=0))
      throw new Error(`Invalid crafting time for ${recipe.name}`);
    for (const [name,price] of [...Object.entries(plan.buyPricesCopper),...Object.entries(plan.craftInputPricesCopper)]) {
      if (price!==null && (!Number.isSafeInteger(price) || price<0)) throw new Error(`Invalid ${name} price in ${recipe.name}`);
    }
    for (const [name,quantity] of recipe.materials) {
      if (!Object.hasOwn(plan.buyPricesCopper,name) || !Object.hasOwn(plan.maximumBuyCopper,name)) throw new Error(`Missing ${name} in ${recipe.name}`);
      const others=recipe.materials.filter(([input])=>input!==name);
      const known=recipe.vendorCopper>0 && others.every(([input])=>plan.buyPricesCopper[input]!==null);
      const maximum=vendorQuotes[name]?.vendorCopper ?? (known ? Math.floor((recipe.vendorCopper*recipe.unitsPerCraft-plan.minimumProfitCopper-
        others.reduce((sum,[input,amount])=>sum+amount*plan.buyPricesCopper[input],0))/quantity) : null);
      if (plan.maximumBuyCopper[name]!==maximum) throw new Error(`Stale ${name} buy limit in ${recipe.name}`);
    }
    if (plan.status==='ready') {
      const cost=recipe.materials.reduce((sum,[name,quantity])=>sum+quantity*plan.buyPricesCopper[name],0);
      if (recipe.materials.some(([name])=>plan.buyPricesCopper[name]===null) || recipe.vendorCopper*recipe.unitsPerCraft-cost<plan.minimumProfitCopper)
        throw new Error(`Unprofitable saved plan for ${recipe.name}`);
    }
  }
  return data;
}
function readEmbeddedRecipeProfitPlans() {
  const embedded=typeof document==='undefined' ? null : document.querySelector('#saved-recipe-profit-plans');
  if (!embedded?.textContent) throw new Error('The saved profit-plan fallback is missing.');
  return JSON.parse(embedded.textContent);
}
async function loadRecipeProfitPlans(fetchImpl=fetch) {
  let data;
  if (typeof location!=='undefined' && location.protocol==='file:') {
    data=readEmbeddedRecipeProfitPlans();
  } else {
    let response;
    try {
      response=await fetchImpl('recipe-profit-plans.json',{cache:'no-store'});
      if (!response.ok) throw new Error('Could not load saved recipe profit plans');
    } catch (error) {
      try {data=readEmbeddedRecipeProfitPlans();} catch {throw error;}
    }
    // A malformed or stale JSON response is reported, never hidden by fallback.
    if (response?.ok) data=await response.json();
  }
  const validated=validateRecipeProfitPlans(data,plannerRecipes,auctionQuotes);
  recipeProfitPlans=validated;
  return validated;
}

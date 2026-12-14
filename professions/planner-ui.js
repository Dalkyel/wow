const plannerRecipes=[...knownRecipes.map(recipe=>({...recipe,profession:'Leatherworking'})),
  ...cookingRecipes.map(recipe=>({...recipe,profession:'Cooking'})),
  ...firstAidRecipes.map(recipe=>({...recipe,profession:'First Aid'}))];
const auctionQuotes=typeof auctionPriceSnapshot==='undefined' ? {} : {...auctionPriceSnapshot.materials};
let plannerMarketState={source:'saved',snapshot:typeof auctionPriceSnapshot==='undefined' ? null : auctionPriceSnapshot};
let selectedRecipe=plannerRecipes.find(recipe=>recipe.name==='Light Leather Pants')?.recipeId ?? plannerRecipes[0]?.recipeId;
let selectedMaterial='Light Hide';
let gatheredMaterialMode='buy-others';
let gatheredInventory={};
let inventoryAllowPurchases=false;
try {
  const saved=JSON.parse(localStorage.getItem('wow-gathered-inventory-v1')??'{}');
  for (const [name,quantity] of Object.entries(saved.inventory??{}))
    if(Number.isSafeInteger(quantity)&&quantity>0) gatheredInventory[name]=quantity;
  inventoryAllowPurchases=saved.allowPurchases===true;
} catch {} // Storage can be unavailable in private browsing or file previews.
function saveGatheredInventory() {
  try {localStorage.setItem('wow-gathered-inventory-v1',JSON.stringify({inventory:gatheredInventory,allowPurchases:inventoryAllowPurchases}));} catch {}
}
let saleDestination='vendor';
let purchaseRoute=null;
let selectedKeepMaterial=null;
let ingredientChoices={};
let recipeComparisons=null;
const recipeRouteExpansion=new Map();
let recipeRouteDisclosure=null;
const $=selector=>document.querySelector(selector);
const money=plannerCoins;
function node(tag,text,className) {
  const element=document.createElement(tag);
  if (text!==undefined) element.textContent=text;
  if (className) element.className=className;
  return element;
}
function setAuctionPriceState(state) {
  plannerMarketState={...plannerMarketState,...state};
  const status=$('#auction-price-status');
  const scan=Object.values(auctionQuotes).find(quote=>quote.scannedAt)?.scannedAt;
  const labels={loading:'Refreshing AH quotes',live:'AH quotes loaded',saved:'Saved AH quotes',stale:'Refresh failed · older cached quotes',error:'Refresh failed · saved quotes'};
  status.textContent=`${labels[plannerMarketState.source]}${scan ? ` · Scan ${new Date(scan).toLocaleString()}` : ''}`;
}
function applyAuctionPrices(snapshot,source) {
  for (const name of Object.keys(auctionQuotes)) delete auctionQuotes[name];
  Object.assign(auctionQuotes,snapshot.materials);
  setAuctionPriceState({snapshot,source});
  renderPlanner();
}
function metric(label,value,kind='') {
  const block=node('div',undefined,`metric ${kind}`);
  block.append(node('span',label,'metric-label'),node('strong',value));
  return block;
}
function heading(kicker,title,description) {
  const block=node('div',undefined,'detail-heading');
  block.append(node('p',kicker,'eyebrow'),node('h2',title));
  if (description) block.append(node('p',description,'quiet'));
  return block;
}
function quoteLink(name,price) {
  const quote=auctionQuotes[name];
  if (!quote?.sourceUrl || price===null) return node('span',money(price));
  const link=node('a',money(price));link.href=quote.sourceUrl;link.target='_blank';link.rel='noreferrer';return link;
}
function recipeSavedPlan(recipe) {
  return typeof recipeProfitPlans==='undefined' ? null : recipeProfitPlans?.recipes[recipe?.recipeId] ?? null;
}
function recipeIsActive(recipe) {
  return recipeSavedPlan(recipe)?.status!=='no-paid-plan';
}
function projection(recipe, options={}) {
  const saved=recipeSavedPlan(recipe);
  const route=options.route ?? saved?.ingredientRoute ?? 'craft';
  const view=plannerProjection(recipe,plannerRecipes,auctionQuotes,options.keepMaterial!==undefined ? {...options,route,choices:options.choices ?? {}}
    : {...options,route,keepMaterial:recipe.recipeId===selectedRecipe ? selectedKeepMaterial : null,
      choices:recipe.recipeId===selectedRecipe ? ingredientChoices : {}});
  if (!saved) return view;
  return plannerApplyProfitPlan(view,plannerSavedPlanPrices(saved),saved.minimumProfitCopper);
}
function closeMobileDrawer(id) {
  if (typeof window!=='undefined' && window.matchMedia('(max-width:640px)').matches) $(id).open=false;
}
function recipeStatus(view) {
  return view.status==='profitable' ? `${money(view.currentProfit)} profit at quotes` : view.status==='wait'
    ? view.currentProfit===0 ? 'Breaks even at quotes' : `${money(-view.currentProfit)} loss at quotes`
    : view.status==='no-sale-price' ? 'Sale price unavailable' : 'Ingredient quote missing';
}
function renderProfitBlocker(container,view,net=view.net) {
  const blocker=plannerProfitBlocker(view,net);
  if (!blocker) return;
  const warning=node('section',undefined,'recipe-profit-warning');
  warning.setAttribute('role','note');
  const destination=view.destination==='vendor' ? 'vendor sale' : 'this AH sale price';
  warning.append(node('strong',`⚠ NO PROFITABLE PURCHASE — ${destination.toUpperCase()}`));
  warning.append(node('p',blocker.freeStillUnprofitable
    ? `Fixed vendor supplies cost ${money(blocker.fixedCost)} per craft, against ${money(net)} in net sale proceeds. Even free other ingredients cannot leave a profit.`
    : `Net sale proceeds of ${money(net)} cannot cover fixed vendor supplies and at least 1c for each other ingredient. No profitable paid buy price exists.`));
  container.append(warning);
}
function recipeStatusLine(label,view) {
  const line=node('span',undefined,view.status==='profitable' ? 'positive' : 'quiet');
  if (view.currentProfit!==null && view.currentProfit<0) {
    line.textContent=`${label}: ${money(-view.currentProfit)} `;
    line.append(node('strong','loss','recipe-loss-word'),node('span',' at quotes'));
  } else line.textContent=`${label}: ${recipeStatus(view)}`;
  return line;
}
function selectRecipe(id,{destination='vendor',route=null,keepMaterial=null,choices=null}={}) {
  selectedRecipe=id;saleDestination=destination;purchaseRoute=route;selectedKeepMaterial=keepMaterial;ingredientChoices=choices ?? (keepMaterial ? {[keepMaterial]:'buy'} : {});
  $('#recipe-search').value='';$('#recipe-profession').value='all';
  selectProfession($('#recipes-tab'));
  renderRecipes();
}
function renderRecipes() {
  if (!plannerRecipes.some(recipe=>recipe.recipeId===selectedRecipe && recipeIsActive(recipe))) {
    selectedRecipe=plannerRecipes.find(recipeIsActive)?.recipeId;
    saleDestination='vendor';purchaseRoute=null;selectedKeepMaterial=null;ingredientChoices={};
  }
  const comparisonOptions=Object.fromEntries(plannerRecipes.map(recipe=>[recipe.recipeId,{route:recipeSavedPlan(recipe)?.ingredientRoute ?? 'craft'}]));
  comparisonOptions[selectedRecipe]={destination:saleDestination,route:purchaseRoute ?? recipeSavedPlan(plannerRecipes.find(recipe=>recipe.recipeId===selectedRecipe))?.ingredientRoute ?? 'craft',keepMaterial:selectedKeepMaterial,choices:ingredientChoices};
  recipeComparisons=plannerRecipeComparisons(plannerRecipes,auctionQuotes,comparisonOptions);
  const search=$('#recipe-search').value.trim().toLowerCase();
  const profession=$('#recipe-profession').value;
  const only=$('#recipe-available-only').checked;
  $('#recipe-profit-filter-label').textContent='Profitable at vendor or AH only';
  const recipes=plannerRecipes.filter(recipe=>recipeIsActive(recipe)&&(profession==='all'||recipe.profession===profession)&&recipe.name.toLowerCase().includes(search))
    .map(recipe=>{
      const options=recipe.recipeId===selectedRecipe ? {route:purchaseRoute} : {keepMaterial:null};
      const vendor=projection(recipe,{...options,destination:'vendor'});
      const auction=projection(recipe,{...options,destination:'auction'});
      const best=auction.currentProfit!==null && (vendor.currentProfit===null || auction.currentProfit>vendor.currentProfit) ? auction : vendor;
      return {recipe,vendor,auction,best,view:saleDestination==='auction' && recipe.recipeId===selectedRecipe ? auction : vendor};
    }).filter(item=>!only||item.best.currentProfit>0)
    .sort((a,b)=>{
      if (a.best.currentProfit===null) return b.best.currentProfit===null ? a.recipe.name.localeCompare(b.recipe.name) : 1;
      if (b.best.currentProfit===null) return -1;
      return b.best.currentProfit-a.best.currentProfit || a.recipe.name.localeCompare(b.recipe.name);
    });
  $('#recipe-count').textContent=`${recipes.length} known recipes`;
  const list=$('#recipe-list');list.replaceChildren();
  for (const {recipe,view,vendor,auction,best} of recipes) {
    const button=node('button',undefined,`selection-item${recipe.recipeId===selectedRecipe ? ' selected' : ''}`);
    button.type='button';button.setAttribute('aria-pressed',String(recipe.recipeId===selectedRecipe));
    button.append(node('strong',recipe.name),node('span',recipe.profession,'quiet'),
      recipeStatusLine('Vendor',vendor),
      recipeStatusLine('AH (after 5% fee)',auction));
    const comparison=recipeComparisons.rows.find(row=>row.recipe.recipeId===recipe.recipeId);
    const better=comparison?.better;
    const other=better && recipeComparisons.rows.find(row=>row.recipe.recipeId===better.recipe.recipeId);
    const verifiedBetter=view.destination==='vendor' && other?.view.currentProfit>0 && view.currentProfit!==null && better.crafts*other.view.currentProfit>view.currentProfit;
    if (verifiedBetter) button.append(node('span',`Better use: ${better.crafts} × ${better.recipe.name}`,'recipe-warning'));
    button.addEventListener('click',()=>{selectedRecipe=recipe.recipeId;saleDestination=best.destination;purchaseRoute=null;selectedKeepMaterial=null;ingredientChoices={};renderRecipes();});
    list.append(button);
  }
  if (!recipes.length) list.append(node('p','No recipes match these filters.','empty-state'));
  renderRecipeDetail();
}
function plannerRouteControls(view,onChoose,{quotes=auctionQuotes,recommend=null,budgetPrices=false}={}) {
  const route=node('div',undefined,'route-control');
  route.setAttribute('role','group');route.setAttribute('aria-label','How to get the ingredients');
  route.append(node('span','How to get the ingredients','metric-label'));
  const decisions=new Map();
  for (const input of view.plan.decisions ?? []) {
    const old=decisions.get(input.name);
    decisions.set(input.name,{...input,quantity:input.quantity+(old?.quantity ?? 0),depth:Math.min(input.depth,old?.depth ?? input.depth)});
  }
  if (decisions.size) {
    const rows=node('div',undefined,'ingredient-choice-rows');
    for (const input of decisions.values()) {
      const row=node('div',undefined,'ingredient-choice-row');
      row.append(node('span',`${input.quantity} × ${input.name}`,'ingredient-choice-name'));
      const recommendation=recommend ? recommend(input) : plannerCraftRecommendation(view,input.name,input.quantity,plannerRecipes,quotes);
      const choices=node('div',undefined,'route-choices');
      for (const [value,label] of [['craft',`Craft ${input.name}`],['buy',`Buy ${input.name} ready-made`]]) {
        const button=node('button',label,`route-choice${(value==='craft')===input.craft?' active':''}`);button.type='button';
        button.setAttribute('aria-pressed',String((value==='craft')===input.craft));
        button.disabled=value==='craft' && !recommendation.allowed;
        button.addEventListener('click',()=>{
          if (button.disabled) return;
          if (value==='craft' && recommendation.choices) {onChoose(recommendation.choices);return;}
          // Keep every other visible choice intact when changing one ingredient.
          const choices=Object.fromEntries([...decisions.values()].map(item=>[item.name,item.craft?'craft':'buy']));
          choices[input.name]=value;onChoose(choices);
        });
        choices.append(button);
      }
      const cost={buy:recommendation.buyCost===null ? null : recommendation.buyCost/input.quantity,
        craft:recommendation.craftCost===null ? null : recommendation.craftCost/input.quantity};
      if (!recommendation.allowed) row.append(node('p',recommendation.reason,'quiet'));
      const buyLabel=budgetPrices && cost.buy===null
        ? recommendation.missingPrices?.length ? `Maximum buy price needs prices for ${recommendation.missingPrices.join(', ')}`
          : 'Maximum buy price needs a valid sale price and profit target'
        : `${budgetPrices ? 'Maximum buy price for this recipe' : 'Buy at quotes'}: ${money(cost.buy)} each`;
      row.append(choices,node('p',`${buyLabel} · ${budgetPrices ? 'Cost to craft' : 'Craft at quotes'}: ${money(cost.craft)} each`,'ingredient-cost-comparison'));rows.append(row);
    }
    route.append(rows,node('p',budgetPrices ? 'Craft is disabled only when its cost exceeds this recipe’s maximum buy price.' : 'Craft is blocked only when making this material costs more than buying it ready-made.','quiet'));
  } else route.append(node('p','Buy the recipe ingredients.','quiet'));
  return route;
}
function renderRecipeDetail() {
  if (recipeRouteDisclosure) {
    recipeRouteExpansion.set(recipeRouteDisclosure.recipeId,Boolean(recipeRouteDisclosure.element.open));
    recipeRouteDisclosure=null;
  }
  const recipe=plannerRecipes.find(item=>item.recipeId===selectedRecipe);
  const detail=$('#recipe-detail');detail.replaceChildren();
  if (!recipe) {detail.append(node('p','Choose a recipe.'));return;}
  const view=projection(recipe,{destination:saleDestination,route:purchaseRoute});
  detail.append(heading(recipe.profession,recipe.name,`All amounts are for one craft: ${recipe.unitsPerCraft} finished item${recipe.unitsPerCraft===1 ? '' : 's'}.`));
  renderProfitBlocker(detail,view);
  const sale=node('label','Sell finished items to','recipe-sale-control');
  const saleSelect=node('select');saleSelect.setAttribute('aria-label','Sell the finished item to');
  for (const [value,label] of [['vendor','Vendor'],['auction','Auction House (5% fee)']]) {
    const option=node('option',label);option.value=value;saleSelect.append(option);
  }
  saleSelect.value=saleDestination;
  saleSelect.addEventListener('change',()=>{saleDestination=saleSelect.value;renderRecipes();});sale.append(saleSelect);detail.append(sale);
  renderCurrentQuotePanel(detail,view);
  renderCurrentIngredients(detail,view);
  const routeDetails=node('details',undefined,'recipe-route-details');
  routeDetails.open=recipeRouteExpansion.get(recipe.recipeId) ?? false;
  recipeRouteDisclosure={recipeId:recipe.recipeId,element:routeDetails};
  routeDetails.append(node('summary','Change ingredient route'));
  routeDetails.append(plannerRouteControls(view,choices=>{ingredientChoices=choices;selectedKeepMaterial=null;renderRecipes();},view.profitPlanPrices ? {
    budgetPrices:true,recommend:input=>plannerBudgetCraftRecommendation(view,input.name,input.quantity,plannerRecipes,auctionQuotes,view.profitPlanPrices,
      {minimumProfit:view.profitPlanMinimumProfit})} : {}));
  detail.append(routeDetails);
  const steps=node('details',undefined,'crafting-steps');steps.append(node('summary','Crafting steps'));
  const ol=node('ol');for (const step of view.plan.steps ?? []) ol.append(node('li',step));steps.append(ol);detail.append(steps);
  renderRecipeComparison(detail,recipe,view);
  const calculator=node('button','Try your own purchase prices','secondary-action calculator-link');calculator.type='button';
  calculator.addEventListener('click',()=>openPriceCalculator(recipe.recipeId,view));detail.append(calculator);
  detail.append(node('p','Saved buy limits and hypothetical prices are available in the Price Calculator.','quiet'));
  detail.append(node('p','AH quotes are snapshot minimums. Check the price for the full quantity before buying.'+(saleDestination==='auction' ? ' Profit assumes a sale at the quoted output price; lost deposits and relisting costs are excluded.' : ''),'footnote'));
}
function renderCurrentQuotePanel(container,view) {
  const now=node('section',undefined,'current-quote-panel');
  now.append(node('h3','At current AH prices'));
  const profit=view.currentProfit;
  now.append(metric(profit<0 ? 'Loss per craft' : 'Profit per craft',money(profit===null ? null : Math.abs(profit)),
    `recipe-profit-result${profit>0?' positive':profit<0?' negative':''}`));
  const verdict=profit===null ? 'Profit cannot be calculated yet.' : profit>0 ? 'Profitable at these quotes.'
    : profit===0 ? 'Breaks even. No profit.' : 'Not profitable at these quotes.';
  now.append(node('p',verdict,'profit-verdict'));
  if (profit===null) {
    const missing=view.inputs.filter(input=>input.price===null).map(input=>input.name);
    now.append(node('p',view.net===null ? 'The sale price is unavailable.' : `Missing purchase quotes: ${missing.join(', ')}.`,'quiet'));
  }
  const totals=node('div',undefined,'current-metrics quote-cost-summary');
  totals.append(metric(view.destination==='vendor'?'Vendor pays':'AH sale proceeds',money(view.gross)),
    metric('Ingredients cost',money(view.currentCost)),metric('Selling fee',money(view.fee)));
  now.append(totals);container.append(now);
}
function renderCurrentIngredients(container,view) {
  const section=node('section',undefined,'current-ingredients');section.append(node('h3','Ingredients to buy'));
  const scroll=node('div',undefined,'table-scroll'),table=node('table'),head=node('thead'),row=node('tr');
  for (const label of ['Ingredient','Price each','Cost per craft']) {const th=node('th',label);th.setAttribute('scope','col');row.append(th);}
  head.append(row);table.append(head);const body=node('tbody');
  for (const input of view.inputs) {
    const row=node('tr'),name=node('td');name.append(node('strong',`${input.quantity} × ${input.name}`),node('small',input.source));
    const price=node('td');price.append(quoteLink(input.name,input.price));
    row.append(name,price,node('td',money(input.price===null ? null : input.quantity*input.price)));body.append(row);
  }
  table.append(body);scroll.append(table);section.append(scroll);container.append(section);
}
function renderRecipeComparison(container,recipe,view) {
  if (view.destination!=='vendor') return;
  const best=recipeComparisons?.ranked.find(row=>row.recipe.recipeId!==recipe.recipeId && row.recipe.profession===recipe.profession && row.view.currentProfit>0);
  if (!best || (view.currentProfit!==null && best.view.currentProfit<=view.currentProfit)) return;
  const section=node('section',undefined,'recipe-comparison');
  section.append(node('p',view.currentProfit===null ? 'Another recipe has known profitable quotes:' : 'A more profitable recipe at these quotes:','quiet'));
  const open=node('button',`Open ${best.recipe.name}`,'secondary-action');open.type='button';
  open.addEventListener('click',()=>selectRecipe(best.recipe.recipeId));section.append(open);container.append(section);
}
function renderPurchasePriceRecommendation(container,recipe,scenario) {
  const comparison=plannerComparePurchasePrices(recipe,plannerRecipes,auctionQuotes,scenario.prices,scenario.minimumProfit);
  const {selected,best}=comparison;
  if (best && selected?.profit!==null && best.profit>selected.profit) {
    container.append(node('p',`Don’t craft this for vendor profit at these prices. Craft ${best.recipe.name} instead.`,'recipe-warning'),
      node('p',`${money(best.profit)} profit per craft instead of ${money(selected.profit)}, using the same purchase prices.`,'quiet'));
    const open=node('button',`Open ${best.recipe.name}`,'secondary-action');open.type='button';open.addEventListener('click',()=>selectRecipe(best.recipe.recipeId,{route:'buy'}));container.append(open);
  } else if (selected?.worthCrafting) container.append(node('p',`Worth crafting: ${money(selected.profit)} vendor profit per craft. No comparable ${recipe.profession} recipe earns more at these prices.`,'positive'));
  else container.append(node('p',selected?.profit===null ? 'More material prices are needed to compare this recipe.'
    : `Don’t craft this at these prices: ${money(selected.profit)} profit is below your ${money(scenario.minimumProfit)} target.`,'recipe-warning'));
  container.append(node('p',`Purchase prices: ${[...scenario.prices].map(([name,price])=>`${name} ${money(price)} each`).join('; ')}. Vendor supplies use their fixed prices.`,'quiet'),
    node('p',`${comparison.missing} other recipes couldn’t be compared using these purchase prices. Comparison uses bought ingredients and whole crafts; it ranks profit per craft, not profit per material or time.`,'quiet'));
  renderOtherPurchaseOptions(container,recipe,scenario);
  return comparison;
}
function renderOtherPurchaseOptions(container,recipe,scenario,example=false) {
  const options=plannerOtherPurchaseOptions(recipe,plannerRecipes,auctionQuotes,scenario.prices,scenario.minimumProfit);
  if (!options.length) {
    container.append(node('p','No other craft has a recent AH minimum within its profitable buy limit and enough total listed stock. Unverified bargain targets are hidden.','quiet'));
    return;
  }
  const section=node('section',undefined,'other-purchase-options');
  section.append(node('h4','Other options supported by AH quotes'),node('p','Each option has an AH minimum scanned within the last hour at or below its buy limit. Check the price for the full quantity before buying; a minimum quote may cover fewer units. Your existing material prices stay fixed.','quiet'));
  if (example) section.append(node('p',`Based on bought-ingredient targets: ${[...scenario.prices].map(([name,price])=>`${name} ${money(price)} each`).join('; ')}. Use the calculator to compare your own prices.`,'quiet'));
  for (const option of options) {
    const card=node('div',undefined,'purchase-option');
    card.append(node('strong',option.recipe.name),node('p',`${option.quantity} × ${option.material} quoted at ${money(option.quotedPrice)} each → ${money(option.profit)} vendor profit per craft at that unit price.`),
      node('small',`Buy limit ${money(option.maximum)} each · All ingredients ${money(option.cost)} · Vendor pays ${money(option.recipe.vendorCopper*option.recipe.unitsPerCraft)}. Includes vendor supplies. Quote scanned ${new Date(option.scannedAt).toLocaleString()}.`));
    const apply=node('button','Try this scenario in Calculator','secondary-action');apply.type='button';
    apply.addEventListener('click',()=>openCalculatorPriceScenario(option.recipe.recipeId,option.prices,scenario.minimumProfit));
    card.append(apply);section.append(card);
  }
  container.append(section);
}
function renderMaterials() {
  const names=[...new Set(plannerRecipes.flatMap(recipe=>recipe.materials.map(([name])=>name)))].sort((a,b)=>a.localeCompare(b));
  const search=$('#material-search').value.trim().toLowerCase();
  const filtered=names.filter(name=>name.toLowerCase().includes(search));
  if (!names.includes(selectedMaterial)) selectedMaterial=names[0];
  $('#material-count').textContent=`${filtered.length} materials in your recipes`;
  const list=$('#material-list');list.replaceChildren();
  for (const name of filtered) {
    const quote=plannerPurchaseQuote(name,auctionQuotes);
    const button=node('button',undefined,`selection-item${name===selectedMaterial?' selected':''}`);button.type='button';button.setAttribute('aria-pressed',String(name===selectedMaterial));
    button.append(node('strong',name),node('span',`${quote.source} · ${money(quote.price)} each`,'quiet'));
    button.addEventListener('click',()=>{selectedMaterial=name;closeMobileDrawer('#material-drawer');renderMaterials();});list.append(button);
  }
  if (!filtered.length) list.append(node('p','No materials match your search.','empty-state'));
  renderMaterialDetail();
}
function renderMaterialDetail() {
  const detail=$('#material-detail');detail.replaceChildren();
  const name=selectedMaterial;if (!name) return;
  detail.append(heading('MATERIAL',name,'A material has no universal profitable buy price. Its buying target depends on the final recipe and the other purchases.'));
  const quote=auctionQuotes[name];const metrics=node('div',undefined,'metric-grid');
  const ah=metric('AH purchase quote',quote?.status==='available' ? money(quote.auctionCopper ?? null) : 'No quote');
  metrics.append(ah,metric('Vendor purchase price',quote?.vendorCopper!=null?money(quote.vendorCopper):'No known vendor source'));
  detail.append(metrics);
  renderInventoryGuide(detail,name);
  renderGatheredMaterialComparison(detail,name);
  const supplier=plannerRecipes.find(recipe=>recipe.name===name);
  if (supplier) {
    const conversion=node('section',undefined,'conversion-card');conversion.append(node('h3','You know how to craft this material'),
      node('p',`${supplier.materials.map(([input,quantity])=>`${quantity} × ${input}`).join(' + ')} → ${supplier.unitsPerCraft} × ${name}`));
    const button=node('button','Open craft-and-sell plan','primary-action');button.type='button';button.addEventListener('click',()=>selectRecipe(supplier.recipeId,{destination:'auction'}));conversion.append(button);detail.append(conversion);
  }
  const uses=plannerRecipes.filter(recipe=>plannerUsesMaterial(recipe,name,plannerRecipes))
    .map(recipe=>({recipe,view:plannerProjection(recipe,plannerRecipes,auctionQuotes,
      {route:recipeSavedPlan(recipe)?.ingredientRoute ?? 'craft',keepMaterial:name})}))
    .sort((a,b)=>a.recipe.name.localeCompare(b.recipe.name));
  detail.append(node('h3',`Recipes at current quotes · ${uses.length}`),node('p','Each card includes all ingredient purchases at the loaded AH quotes and fixed vendor prices. Buy limits depend on the other ingredients’ quoted costs.','quiet'));
  for (const {recipe,view} of uses) {
    const card=node('section',undefined,'material-recipe-card');
    card.append(node('h4',recipe.name));
    renderCurrentQuotePanel(card,view);
    renderCurrentIngredients(card,view);
    const input=view.inputs.find(item=>item.name===name);
    const alternative=plannerPurchaseAlternatives(view).find(item=>item.name===name);
    if (alternative?.status==='ready') {
      card.append(node('p',`Conditional buy limit: ${money(alternative.maximum)} each for ${alternative.quantity} × ${name}, keeping all other ingredients at their quoted prices. This is a price ceiling, not an AH offer.`,'material-target'));
      if (input.price!==null && input.price>alternative.maximum) card.append(node('p',`Current purchase quote is ${money(input.price-alternative.maximum)} each above this limit.`,'negative'));
    } else card.append(node('p',alternative?.status==='no-paid-price' ? 'The other quoted ingredient prices leave no profitable paid price for this material.'
      : input?.fixed ? `Vendor supply: ${money(input.price)} each. Open the plan to check all purchases together.`
      : 'Buy limit unavailable: a sale price or another ingredient quote is missing.','material-target'));
    card.append(node('p','AH quotes are snapshot minimums. Check the price for the full quantity before buying.','quiet'));

    const button=node('button','Open buying plan','secondary-action');button.type='button';
    button.setAttribute('aria-label',`Open buying plan for ${recipe.name}`);
    // Preserve the chosen material as a purchased input so the target matches this card.
    button.addEventListener('click',()=>selectRecipe(recipe.recipeId,{keepMaterial:name}));
    card.append(button);detail.append(card);
  }
  if (!uses.length) detail.append(node('p','No further known recipe uses this material.','empty-state'));
}
function renderInventoryGuide(detail,name) {
  const section=node('section',undefined,'inventory-guide');
  section.append(node('h3','What should I craft with my gathered materials?'));
  section.append(node('p',`Plan uses of ${name}, sharing your inventory across whole crafts. Quantities are saved on this browser and shared between material pages.`,'quiet'));
  const fields=node('div',undefined,'inventory-fields');
  const results=node('div');results.setAttribute('aria-live','polite');
  for(const material of [...new Set([name,...Object.keys(gatheredInventory).sort()])]) {
    const label=node('label',material),input=node('input');
    input.type='number';input.min='0';input.step='1';input.value=String(gatheredInventory[material]??0);
    input.setAttribute('aria-label',`Owned ${material}`);
    input.addEventListener('input',()=>{
      const quantity=Number(input.value);
      const valid=Number.isSafeInteger(quantity)&&quantity>=0;
      input.setAttribute('aria-invalid',String(!valid));if(!valid) return;
      if(quantity) gatheredInventory[material]=quantity;else delete gatheredInventory[material];
      saveGatheredInventory();update();
    });label.append(input);fields.append(label);
  }
  section.append(fields);
  const addLabel=node('label','Add another owned material'),add=node('select');
  add.setAttribute('aria-label','Add owned material');add.append(node('option','Choose a material…'));
  for(const material of [...new Set(plannerRecipes.flatMap(r=>r.materials.map(([n])=>n)))].sort()) {
    if(material===name||Object.hasOwn(gatheredInventory,material)) continue;
    const option=node('option',material);option.value=material;add.append(option);
  }
  add.value='';add.addEventListener('change',()=>{if(!add.value)return;gatheredInventory[add.value]=0;renderMaterialDetail();});
  addLabel.append(add);section.append(addLabel);
  const modeLabel=node('label','Ingredient purchases'),mode=node('select');
  for(const [value,title] of [['owned','Use only owned materials'],['buy','Allow extra purchases']]) {const option=node('option',title);option.value=value;mode.append(option);}
  mode.value=inventoryAllowPurchases?'buy':'owned';mode.setAttribute('aria-label','Inventory purchase mode');
  mode.addEventListener('change',()=>{inventoryAllowPurchases=mode.value==='buy';saveGatheredInventory();update();});
  modeLabel.append(mode);section.append(modeLabel);
  const clear=node('button','Clear inventory');clear.type='button';clear.addEventListener('click',()=>{gatheredInventory={};saveGatheredInventory();renderMaterialDetail();});section.append(clear,results);
  function update() {
    results.replaceChildren();
    if(!(gatheredInventory[name]>0)) {results.append(node('p',`Enter how many ${name} you own to compare craft combinations.`,'quiet'));return;}
    const guide=plannerInventoryGuide(name,gatheredInventory,plannerRecipes,auctionQuotes,{allowPurchases:inventoryAllowPurchases,isActive:recipeIsActive});
    const allAuction=guide.sales.every(sale=>sale.destination==='Auction House');
    const sellAction=allAuction?'Auction your materials':'Sell your materials directly';
    const craftTitle=plan=>Object.entries(plan.crafts).map(([recipe,q])=>`${q} × ${recipe}`).join(' + ');
    results.append(metric(allAuction?'Auction materials · gold after 5% fee':'Sell materials · gold after fees',money(guide.baseline)));
    for(const sale of guide.sales) results.append(node('p',`${sale.quantity} × ${sale.name} → ${sale.destination??'Resale price unknown'}: ${money(sale.proceeds)}${sale.destination==='Auction House'?' after fee':''}`,'quiet'));
    results.append(node('p','Final crafts are sold to a vendor. Leftovers and the direct-sale alternative use the better of known vendor sell value or AH proceeds after the 5% fee. Vendor purchase prices are never treated as resale values. AH sales assume a buyer; failed-listing deposits are excluded.','quiet'));
    if(guide.missingValues.length) results.append(node('p',`Comparison incomplete: no resale value for ${guide.missingValues.join(', ')}. Cash proceeds alone cannot establish profit.`,'profit-warning'));
    if(!guide.rows.length) results.append(node('p',inventoryAllowPurchases?'No craft fits this inventory and the available purchase quotes.':'No craft fits your inventory. Add the missing ingredients or choose “Allow extra purchases”.','material-target'));
    else if(guide.baseline!==null&&guide.best.depth===0) {
      const alternative=guide.rows.find(plan=>plan.total!==null);
      results.append(node('p',`${sellAction}: keep ${money(guide.baseline)}.${alternative?` That is ${money(guide.baseline-alternative.total)} more than ${craftTitle(alternative)}, after purchases and selling leftovers.`:''}`,'material-target'));
      results.append(node('p','Crafting can give you gold while still earning less than selling the ingredients. Gathered materials have resale value, even though you did not buy them.','quiet'));
    } else results.append(node('p',guide.baseline===null?'Craft options below — profit comparison needs the missing resale values.':`Craft ${craftTitle(guide.best)} and vendor the output: keep ${money(guide.best.total)} including leftovers. This earns ${money(guide.best.total-guide.baseline)} more than selling your materials directly.`,'material-target'));
    const more=node('details');more.append(node('summary','More full-batch craft options'));
    for(const [index,plan] of guide.rows.entries()) {
      const card=node('details',undefined,'inventory-plan');
      const title=craftTitle(plan);
      const gain=guide.baseline===null||plan.total===null?null:plan.total-guide.baseline;
      const comparison=gain===null?'Comparison unknown':gain<0?`Selling materials earns ${money(-gain)} more`:gain>0?`Crafting earns ${money(gain)} more`:'Same gold as selling materials';
      card.append(node('summary',`${title} · ${comparison}`));
      if(index===0) card.open=true;
      card.append(node('p',`Option 1 — sell the materials: keep ${money(guide.baseline)} after fees.`));
      card.append(node('p',`Option 2 — craft and vendor: keep ${money(plan.payout-plan.cost)} after purchases${plan.leftoverValue?`, plus ${money(plan.leftoverValue)} from selling leftovers`:''}. Total: ${money(plan.total)}.`));
      card.append(node('p',`Vendor payout ${money(plan.payout)} · Extra purchases ${money(plan.cost)} · Gold after purchases ${money(plan.payout-plan.cost)}`));
      card.append(node('p',`Leftovers resale ${money(plan.leftoverValue)} · Total including leftovers ${money(plan.total)}`));
      card.append(node('p',`Buy: ${Object.entries(plan.purchases).map(([n,q])=>`${q} × ${n} (${money(q*plannerPurchaseQuote(n,auctionQuotes).price)})`).join(', ')||'Nothing'}`));
      card.append(node('p',`Left over: ${Object.entries(plan.stock).filter(([,q])=>q>0).map(([n,q])=>`${q} × ${n}`).join(', ')||'Nothing'}`));
      card.append(node('p',`Craft in order: ${plan.steps.join(' → ')}`,'quiet'));
      if(index<8) results.append(card);else more.append(card);
    }
    if(guide.rows.length>8) results.append(more);
    results.append(node('p','Compares known active vendor recipes using this material, with other owned ingredients shared. Checks buying missing inputs and crafting missing intermediates; deactivated recipes are excluded as final crafts. The selected material is never purchased.','quiet'));
    if(guide.truncated) results.append(node('p','Search limit reached for this inventory. These are the best evaluated combinations; a better combination may exist. Try smaller batches.','quiet'));
  }
  update();detail.append(section);
}
function renderGatheredMaterialComparison(detail,name) {
  const reference=node('details');
  reference.append(node('summary','Per-craft reference (without inventory quantities)'));
  const section=node('section',undefined,'gathered-material-comparison');
  section.append(node('h3','Found in game: auction or craft for vendor?'));
  const label=node('label','Ingredients available');
  const select=node('select');select.setAttribute('aria-label','Gathered material ingredient assumption');
  for (const [value,text] of [['buy-others','I found this material — buy the others'],['owned','I own every ingredient — no purchases']]) {
    const option=node('option',text);option.value=value;select.append(option);
  }
  select.value=gatheredMaterialMode;
  select.addEventListener('change',()=>{gatheredMaterialMode=select.value;renderMaterialDetail();});
  label.append(select);section.append(label);
  const comparison=plannerGatheredComparisons(name,plannerRecipes,auctionQuotes,gatheredMaterialMode);
  section.append(node('p',gatheredMaterialMode==='owned'
    ? 'Assumes you already own enough of every listed ingredient. Compares vendoring the crafted output with auctioning that same ingredient basket. No purchases or gathering time charged.'
    : 'The found material costs you nothing to purchase. Other ingredients are bought at current quotes; their cost is deducted from the vendor payout.','quiet'));
  section.append(metric('AH proceeds per found material after 5% fee',money(comparison.auctionEach)));
  const verdict=comparison.best
    ? `${gatheredMaterialMode==='buy-others' ? 'Buy the other ingredients and craft' : 'Craft'} ${comparison.best.recipe.name} for vendor: ${money(comparison.best.gainPerMaterial)} extra per ${name} used.`
    : !comparison.rows.length ? 'No known vendor recipe uses this material.'
    : comparison.complete ? gatheredMaterialMode==='owned' ? 'Auction the materials: no compared vendor craft pays more.'
      : 'Auction the found material rather than buying the rest: no compared vendor craft pays more.'
    : 'Comparison incomplete: missing AH quotes. No recommendation for unpriced recipes.';
  section.append(node('p',verdict,'material-target'));
  if (gatheredMaterialMode==='buy-others') section.append(node('p','Prefer to wait for the other ingredients to drop? Switch to “I own every ingredient” to compare that future basket. Waiting has no purchase expense; the ingredients still have resale value. This does not predict how long gathering will take.','quiet'));
  if (comparison.best && !comparison.complete) section.append(node('p','Best among priced recipes; some recipes are missing quotes.','quiet'));
  for (const row of comparison.rows) {
    const card=node('details',undefined,'material-recipe-card gathered-recipe-card');
    card.append(node('summary',`${row.recipe.name} · ${row.gain===null ? 'Unknown' : row.gain>0 ? `Craft earns ${money(row.gain)} more` : row.gain<0 ? `Auction earns ${money(-row.gain)} more` : 'Same proceeds'} per craft`));
    card.append(node('p',`Uses ${row.quantity} × ${name} · Vendor payout ${money(row.recipe.vendorCopper*row.recipe.unitsPerCraft)} · Other purchases ${money(row.otherCost)} · Auction alternative after fee ${money(row.auction)}`));
    if (row.gain!==null) card.append(node('p',`Craft advantage per ${name}: ${money(row.gainPerMaterial)}`));
    for (const input of row.inputs) card.append(node('p',`${input.quantity} × ${input.name} · ${gatheredMaterialMode==='owned' || input.name===name ? `Owned; AH proceeds ${money(input.auctionNet)}` : `Buy from ${input.source} at ${money(input.price)} each`}`,'quiet'));
    card.append(node('p',`Craft in order: ${row.steps.join(' → ')}`,'quiet'));
    if (row.missing.length) card.append(node('p',`Missing quotes: ${row.missing.join(', ')}. A missing listing does not mean zero value.`,'quiet'));
    section.append(card);
  }
  section.append(node('p','Uses the loaded AH snapshot and assumes a successful sale. Fee rounded per ingredient stack; deposits lost on failed listings are excluded. Intermediate leftovers receive no sale credit. Compare the listed baskets; inventory quantities are not tracked.','quiet'));
  reference.append(section);detail.append(reference);
}
function renderPlanner() {renderRecipes();renderMaterials();if(typeof renderPriceCalculator==='function') renderPriceCalculator();}
$('#recipe-search').addEventListener('input',renderRecipes);
$('#recipe-profession').addEventListener('change',renderRecipes);
$('#recipe-available-only').addEventListener('change',renderRecipes);
$('#material-search').addEventListener('input',renderMaterials);
if (typeof window!=='undefined') {
  const mobile=window.matchMedia('(max-width:640px)');
  const syncDrawers=()=>{ $('#material-drawer').open=!mobile.matches; };
  mobile.addEventListener('change',syncDrawers);syncDrawers();
}
renderPlanner();
setAuctionPriceState(plannerMarketState);

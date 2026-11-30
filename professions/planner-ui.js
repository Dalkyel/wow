const plannerRecipes=[...knownRecipes.map(recipe=>({...recipe,profession:'Leatherworking'})),
  ...cookingRecipes.map(recipe=>({...recipe,profession:'Cooking'})),
  ...firstAidRecipes.map(recipe=>({...recipe,profession:'First Aid'}))];
const auctionQuotes=typeof auctionPriceSnapshot==='undefined' ? {} : {...auctionPriceSnapshot.materials};
let plannerMarketState={source:'saved',snapshot:typeof auctionPriceSnapshot==='undefined' ? null : auctionPriceSnapshot};
let selectedRecipe=plannerRecipes.find(recipe=>recipe.name==='Light Leather Pants')?.recipeId ?? plannerRecipes[0]?.recipeId;
let selectedMaterial='Light Hide';
let saleDestination='vendor';
let purchaseRoute=null;
let selectedKeepMaterial=null;
let ingredientChoices={};
let recipeComparisons=null;
let recipePriceScenario=null;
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
function selectRecipe(id,{destination='vendor',route=null,keepMaterial=null}={}) {
  selectedRecipe=id;saleDestination=destination;purchaseRoute=route;selectedKeepMaterial=keepMaterial;ingredientChoices=keepMaterial ? {[keepMaterial]:'buy'} : {};
  $('#recipe-search').value='';$('#recipe-profession').value='all';
  selectProfession($('#recipes-tab'));
  renderRecipes();
}
function renderRecipes() {
  const comparisonOptions=Object.fromEntries(plannerRecipes.map(recipe=>[recipe.recipeId,{route:recipeSavedPlan(recipe)?.ingredientRoute ?? 'craft'}]));
  comparisonOptions[selectedRecipe]={destination:saleDestination,route:purchaseRoute ?? recipeSavedPlan(plannerRecipes.find(recipe=>recipe.recipeId===selectedRecipe))?.ingredientRoute ?? 'craft',keepMaterial:selectedKeepMaterial,choices:ingredientChoices};
  recipeComparisons=plannerRecipeComparisons(plannerRecipes,auctionQuotes,comparisonOptions);
  const search=$('#recipe-search').value.trim().toLowerCase();
  const profession=$('#recipe-profession').value;
  const only=$('#recipe-available-only').checked;
  $('#recipe-profit-filter-label').textContent='Profitable at current AH prices only';
  const recipes=plannerRecipes.filter(recipe=>(profession==='all'||recipe.profession===profession)&&recipe.name.toLowerCase().includes(search))
    .map(recipe=>({recipe,view:projection(recipe,recipe.recipeId===selectedRecipe
      ? {destination:saleDestination,route:purchaseRoute} : {destination:'vendor',keepMaterial:null})})).filter(item=>!only||item.view.currentProfit>0)
    .sort((a,b)=>a.recipe.name.localeCompare(b.recipe.name));
  $('#recipe-count').textContent=`${recipes.length} known recipes`;
  const list=$('#recipe-list');list.replaceChildren();
  for (const {recipe,view} of recipes) {
    const button=node('button',undefined,`selection-item${recipe.recipeId===selectedRecipe ? ' selected' : ''}`);
    button.type='button';button.setAttribute('aria-pressed',String(recipe.recipeId===selectedRecipe));
    button.append(node('strong',recipe.name),node('span',`${recipe.profession} · ${view.destination==='auction' ? `AH ${money(view.gross)}` : recipe.vendorCopper>0 ? `Vendor ${money(recipe.vendorCopper*recipe.unitsPerCraft)}` : 'Cannot vendor'}`,'quiet'),
      node('span',recipeStatus(view),view.status==='profitable' ? 'positive' : 'quiet'));
    const comparison=recipeComparisons.rows.find(row=>row.recipe.recipeId===recipe.recipeId);
    const better=comparison?.better;
    const other=better && recipeComparisons.rows.find(row=>row.recipe.recipeId===better.recipe.recipeId);
    const verifiedBetter=view.destination==='vendor' && other?.view.currentProfit>0 && view.currentProfit!==null && better.crafts*other.view.currentProfit>view.currentProfit;
    if (verifiedBetter) button.append(node('span',`Better use: ${better.crafts} × ${better.recipe.name}`,'recipe-warning'));
    button.addEventListener('click',()=>{selectedRecipe=recipe.recipeId;saleDestination='vendor';purchaseRoute=null;selectedKeepMaterial=null;ingredientChoices={};renderRecipes();});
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
function renderMaterialRoutes(container,view,{quotes=auctionQuotes,description=null,onChoose=null,minimumProfit=1}={}) {
  const groups=plannerMaterialRoutes(view,plannerRecipes,quotes);
  if (!groups.length) return;
  const section=node('section',undefined,'material-route-comparison');
  section.append(node('h3','Buy or craft the materials?'),node('p',description ?? 'At current purchase quotes: compare every known starting point. Material cost includes whole crafting batches; final profit includes all recipe ingredients and selling fees. Calculator comparison prices are separate.','quiet'));
  for (const group of groups) {
    const block=node('div',undefined,'material-route-group');
    block.append(node('h4',`${group.quantity} × ${group.name}`));
    if (group.best) {
      const buysFinished=group.best.choices[group.name]==='buy';
      const cheaperCraft=group.options.some(option=>option.choices[group.name]==='craft' && option.cost!==null && option.cost<group.options[0].cost);
      block.append(node('p',buysFinished
        ? `${group.complete ? 'Buy' : 'Best known option: buy'} ${group.name} ready-made.${group.complete && !cheaperCraft ? ' No crafting route is cheaper at these quotes.' : ''}`
        : `${group.complete ? 'Cheapest' : 'Cheapest known'} route: buy ${group.best.purchases.map(input=>input.name).join(' + ')} and craft ${group.name}.`,'target-price'));
      if (group.best.profit!==null && group.best.profit<minimumProfit) block.append(node('p',group.best.profit<=0 ? 'This material choice still leaves no profit on the finished recipe.' : `This material choice falls below your ${money(minimumProfit)} profit target.`,'recipe-warning'));
    } else block.append(node('p','Purchase quotes are missing; no route can be recommended.','quiet'));
    if (!group.complete) block.append(node('p','Some routes have missing quotes and cannot be ranked.','quiet'));
    for (const option of group.options) {
      const card=node('div',undefined,'purchase-option');
      card.append(node('strong',`Buy ${option.purchases.map(input=>`${input.quantity} × ${input.name}`).join(' + ')}`),
        node('p',`Material cost: ${money(option.cost)} · Finished recipe profit: ${money(option.profit)}`));
      if (option.choices[group.name]==='craft') {
        const inputs=option.purchases.map(input=>`${input.name} ${money(input.price)} each`).join('; ');
        card.append(node('small',`Craft ${group.name} from these purchases. Quotes: ${inputs}.`));
      }
      const use=node('button','Use this material route','secondary-action');use.type='button';
      const reason=option.choices[group.name]==='craft' && option.cost!==null && group.options[0].cost!==null && option.cost>group.options[0].cost
        ? 'Crafting costs more than buying this material ready-made.' : null;
      use.disabled=Boolean(reason);
      if (reason) card.append(node('p',reason,'quiet'));
      use.addEventListener('click',()=>{if (use.disabled) return;if (onChoose) {onChoose(option.choices);return;}ingredientChoices=option.choices;selectedKeepMaterial=null;purchaseRoute='craft';recipePriceScenario=null;renderRecipes();});
      card.append(use);block.append(card);
    }
    section.append(block);
  }
  container.append(section);
}
function renderRecipeDetail() {
  const recipe=plannerRecipes.find(item=>item.recipeId===selectedRecipe);
  const detail=$('#recipe-detail');detail.replaceChildren();
  if (!recipe) {detail.append(node('p','Choose a recipe.'));return;}
  const view=projection(recipe,{destination:saleDestination,route:purchaseRoute});
  detail.append(heading(recipe.profession,recipe.name,`${recipe.unitsPerCraft} item${recipe.unitsPerCraft===1 ? '' : 's'} produced per craft. All amounts below are for one craft.`));
  renderRecipeComparison(detail,recipe,view);
  renderCurrentQuotePanel(detail,view);
  const controls=node('div',undefined,'plan-controls');
  const sale=node('label','Sell the finished item to');
  const saleSelect=node('select');saleSelect.setAttribute('aria-label','Sell the finished item to');
  for (const [value,label] of [['vendor','Vendor'],['auction','Auction House (5% fee)']]) {
    const option=node('option',label);option.value=value;saleSelect.append(option);
  }
  saleSelect.value=saleDestination;
  saleSelect.addEventListener('change',()=>{saleDestination=saleSelect.value;renderRecipes();});sale.append(saleSelect);
  const route=plannerRouteControls(view,choices=>{ingredientChoices=choices;selectedKeepMaterial=null;renderRecipes();},view.profitPlanPrices ? {
    budgetPrices:true,recommend:input=>plannerBudgetCraftRecommendation(view,input.name,input.quantity,plannerRecipes,auctionQuotes,view.profitPlanPrices,
      {minimumProfit:view.profitPlanMinimumProfit})} : {});
  controls.append(sale,route);detail.append(controls);
  if (!view.profitPlanPrices) renderMaterialRoutes(detail,view);
  const calculator=node('button','Try your own purchase prices','secondary-action calculator-link');calculator.type='button';
  calculator.addEventListener('click',()=>openPriceCalculator(recipe.recipeId,view));detail.append(calculator);
  const metrics=node('div',undefined,'metric-grid');
  metrics.append(metric(saleDestination==='vendor' ? 'Vendor pays' : 'AH sale proceeds',money(view.gross)),
    metric(saleDestination==='vendor' ? 'Selling fee' : 'AH fee · 5%',money(view.fee)),
    metric('Maximum ingredient spend',money(view.plan.budget),'budget-metric'));
  detail.append(metrics);
  if (view.net!==null) detail.append(node('p',`${money(view.gross)} sale − ${money(view.fee)} selling fee − at least ${money(view.profitPlanMinimumProfit ?? 1)} profit = ${money(view.plan.budget)} purchase budget.`,'budget-equation'));
  if (selectedKeepMaterial && view.route==='craft' && plannerRecipes.some(item=>item.name===selectedKeepMaterial)) detail.append(node('p',`This plan buys ${selectedKeepMaterial} ready-made and crafts the other intermediate ingredients.`,'quiet'));
  renderPurchaseAlternatives(detail,view);renderBuyingExample(detail,view);
  if (recipePriceScenario) renderRecipeTrialComparison(detail,recipe);
  const steps=node('section',undefined,'crafting-steps');steps.append(node('h3','Crafting order'));
  const ol=node('ol');for (const step of view.plan.steps ?? []) ol.append(node('li',step));steps.append(ol);detail.append(steps);
  detail.append(node('p',saleDestination==='auction'
    ? 'AH profit assumes a sale at the quoted price. Refunded deposits add no sale cost; lost deposits and relisting costs are excluded.'
    : 'Vendor payout is fixed. Ingredient AH quotes are snapshot minimums; stock at that price can change.','footnote'));
}
function renderCurrentQuotePanel(container,view) {
  const now=node('section',undefined,'current-quote-panel');
  now.append(node('h3','At current purchase quotes'));
  const current=node('div',undefined,'current-metrics');
  current.append(metric('Ingredients cost',money(view.currentCost)),
    metric('Profit after all costs',money(view.currentProfit),view.currentProfit>0?'positive':view.currentProfit<0?'negative':''));
  now.append(current,node('p','Uses the current AH ingredient quotes and fixed vendor supplies for the selected route. Saved plan prices do not determine this profit.','quiet'));
  container.append(now);
}
function renderRecipeComparison(container,recipe,view) {
  const section=node('section',undefined,'recipe-comparison');
  section.append(node('h3','Crafting recommendation at current AH prices'));
  if (view.currentProfit!==null) {
    section.append(node('p',view.currentProfit>0
      ? `Worth crafting at current quotes: ${money(view.currentProfit)} profit per craft.`
      : view.currentProfit===0 ? 'Don’t craft for profit at current quotes: this recipe breaks even.'
      : `Don’t craft at current quotes: ${money(-view.currentProfit)} loss per craft.`,view.currentProfit>0?'positive':'recipe-warning'));
  } else {
    const missing=view.inputs.filter(input=>input.price===null).map(input=>input.name);
    section.append(node('p',view.net===null ? 'Current profit is unknown because the sale price is unavailable.'
      : `Current profit is unknown. Missing purchase quotes: ${missing.join(', ')}.`,'quiet'));
  }
  if (view.destination==='vendor') {
    const best=recipeComparisons?.ranked.find(row=>row.recipe.recipeId!==recipe.recipeId && row.recipe.profession===recipe.profession && row.view.currentProfit>0);
    if (best && (view.currentProfit===null || best.view.currentProfit>view.currentProfit)) {
      section.append(node('p',`${best.recipe.name} earns ${money(best.view.currentProfit)} vendor profit per craft at current quotes. Compared within ${recipe.profession}, per craft.`,'positive'));
      const open=node('button',`Open ${best.recipe.name}`,'secondary-action');open.type='button';
      open.addEventListener('click',()=>selectRecipe(best.recipe.recipeId));section.append(open);
    }
  }
  container.append(section);
}
function renderRecipeTrialComparison(container,recipe) {
  const section=node('details',undefined,'calculator-comparison');
  section.append(node('summary','Calculator comparison · hypothetical purchase prices'));
  renderPurchasePriceRecommendation(section,recipe,recipePriceScenario);
  const clear=node('button','Clear comparison prices','secondary-action');clear.type='button';
  clear.addEventListener('click',()=>{recipePriceScenario=null;renderRecipes();});section.append(clear);
  container.append(section);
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
    node('p',`${comparison.missing} recipes need additional material prices. Comparison uses bought ingredients and whole crafts; it ranks profit per craft, not profit per material or time.`,'quiet'));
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
    const apply=node('button','Compare this scenario in Recipes','secondary-action');apply.type='button';
    apply.addEventListener('click',()=>{recipePriceScenario={prices:option.prices,minimumProfit:scenario.minimumProfit};selectRecipe(option.recipe.recipeId,{route:'buy'});});
    card.append(apply);section.append(card);
  }
  container.append(section);
}
function renderPurchaseAlternatives(container,view) {
  const alternatives=plannerPurchaseAlternatives(view);
  if (!alternatives.length || view.plan.budget===null) return;
  const section=node('section',undefined,'purchase-alternatives');
  section.append(node('h3','What price should I look for?'),node('p',`Each purchased material has its own buy limit, with all other purchases at ${view.profitPlanPrices ? 'this profit plan’s prices' : 'their quoted prices'}. Switch any ingredient between Buy and Craft above to see its other routes. Use one complete option at a time.`,'quiet'));
  for (const alternative of alternatives) {
    const card=node('div',undefined,'purchase-option');
    if (alternative.status==='ready') {
      card.append(node('strong',`Buy ${alternative.quantity} × ${alternative.name} at ${money(alternative.maximum)} each or less.`,'target-price'));
      card.append(node('p',`With ${alternative.others.map(item=>`${item.quantity} × ${item.name} at ${money(item.price)} each`).join('; ')}.`));
      card.append(node('small',`All purchases ${money(alternative.total)} → ${money(view.net)} after selling fees → ${money(alternative.profit)} profit per craft.`));
    } else card.append(node('p',alternative.status==='missing-quotes'
      ? `A ${view.profitPlanPrices ? 'plan price' : 'quote'} for another ingredient is missing, so the buy limit for ${alternative.name} is unknown.`
      : `No paid price for ${alternative.name} leaves ${money(view.profitPlanMinimumProfit ?? 1)} profit at the other ${view.profitPlanPrices ? 'plan' : 'quoted'} prices. The other ingredients alone cost ${money(alternative.otherCost)} against a ${money(view.plan.budget)} budget.`));
    section.append(card);
  }
  container.append(section);
}
function renderBuyingExample(container,view) {
  const section=node('section',undefined,'buying-example');
  const title=node('div',undefined,'section-title');title.append(node('h3','Buying plan'),node('span',view.profitPlanPrices ? 'SAVED PLAN · NOT AH QUOTES' : 'EXAMPLE TARGETS · NOT AH QUOTES','example-tag'));section.append(title);
  const plan=view.plan;
  if (view.net===null) {section.append(node('p','No sale price is available for this destination, so a profitable purchase budget cannot be calculated.'));container.append(section);return;}
  const variables=plan.ingredients.filter(item=>!item.fixed);
  const fixed=plan.ingredients.filter(item=>item.fixed);
  const formula=variables.length ? `${variables.map(item=>`${item.quantity} × ${item.name} price`).join(' + ')} ≤ ${money(plan.variableBudget)}` : 'All supplies have fixed vendor prices.';
  section.append(node('p',formula,'shared-budget-rule'));
  if (fixed.length) section.append(node('p',`${money(plan.fixedCost)} is reserved for vendor supplies: ${fixed.map(item=>`${item.quantity} × ${item.name}`).join(', ')}.`,'quiet'));
  if (plan.status!=='ready') {
    section.append(node('p',plan.status==='saved-prices-exceed-budget' ? 'The selected purchase assumptions exceed this recipe’s profit budget. Adjust them in the calculator.'
      : plan.status==='vendor-costs-exceed-budget' ? 'Vendor supplies alone cost more than the sale can cover.'
      : plan.status==='paid-inputs-exceed-budget' ? 'The remaining budget cannot cover even 1c per purchased raw material.' : 'No complete buying example can be calculated for this recipe.'));
    container.append(section);return;
  }
  const scroll=node('div',undefined,'table-scroll');
  const table=node('table');const head=node('thead');const hr=node('tr');
  for (const label of ['Buy','Current price / each',view.profitPlanPrices ? 'Plan price / each' : 'Example target / each',view.profitPlanPrices ? 'Plan total' : 'Example total']) { const th=node('th',label);th.setAttribute('scope','col');hr.append(th); }head.append(hr);table.append(head);
  const body=node('tbody');
  for (const input of view.inputs) {
    const tr=node('tr');const name=node('td');name.append(node('strong',`${input.quantity} × ${input.name}`),node('small',input.fixed?'Vendor supply':'Auction material'));
    const actual=node('td');actual.append(quoteLink(input.name,input.price),node('small',input.source));
    const target=node('td',`${input.fixed ? '' : '≤ '}${money(input.target)}`,'target-price');
    const total=node('td',money(input.quantity*input.target));tr.append(name,actual,target,total);body.append(tr);
  }
  table.append(body);scroll.append(table);section.append(scroll);
  const result=node('div',undefined,'example-result');
  result.append(metric(view.profitPlanPrices ? 'Plan ingredient total' : 'Example ingredient total',money(plan.total)),metric(view.profitPlanPrices ? 'Plan profit' : 'Example profit',money(view.net-plan.total),'positive'));
  section.append(result,node('p','These prices work together. They are one possible split of the budget—not separate maximums. You can pay more for one ingredient if you spend less on another.','quiet'));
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
  const supplier=plannerRecipes.find(recipe=>recipe.name===name);
  if (supplier) {
    const conversion=node('section',undefined,'conversion-card');conversion.append(node('h3','You know how to craft this material'),
      node('p',`${supplier.materials.map(([input,quantity])=>`${quantity} × ${input}`).join(' + ')} → ${supplier.unitsPerCraft} × ${name}`));
    const button=node('button','Open craft-and-sell plan','primary-action');button.type='button';button.addEventListener('click',()=>selectRecipe(supplier.recipeId,{destination:'auction'}));conversion.append(button);detail.append(conversion);
  }
  const uses=plannerRecipes.filter(recipe=>plannerUsesMaterial(recipe,name,plannerRecipes))
    .map(recipe=>({recipe,view:projection(recipe,{keepMaterial:name})})).sort((a,b)=>a.recipe.name.localeCompare(b.recipe.name));
  detail.append(node('h3',`Recipe buying plans · ${uses.length}`),node('p','Each card belongs to one final recipe. Its ingredient prices must work together within that recipe’s budget.','quiet'));
  for (const {recipe,view} of uses) {
    const card=node('section',undefined,'material-recipe-card');
    card.append(node('h4',recipe.name),node('p',view.gross===null ? 'No vendor sale budget is available for this recipe.'
      : `Vendor pays ${money(view.gross)} · Spend at most ${money(view.plan.budget)} on all ingredients.`));
    const input=view.inputs.find(item=>item.name===name);
    const alternative=plannerPurchaseAlternatives(view).find(item=>item.name===name);
    if (alternative?.status==='ready') {
      card.append(node('p',`Buy ${alternative.quantity} × ${name} at ${money(alternative.maximum)} each or less to profit at the other ${view.profitPlanPrices ? 'plan' : 'quoted'} prices.`,'material-target'));
      card.append(node('p',`Other purchases: ${alternative.others.map(item=>`${item.quantity} × ${item.name} at ${money(item.price)} each`).join('; ')}.`,'quiet'));
      card.append(node('p',`Total ${money(alternative.total)} · Profit ${money(alternative.profit)} per craft.`,'quiet'));
    } else card.append(node('p',alternative?.status==='no-paid-price' ? `The other ${view.profitPlanPrices ? 'plan' : 'quoted'} ingredient prices leave no profitable paid price for this material.`
      : input?.fixed ? `Vendor supply: ${money(input.price)} each. Open the plan to check all purchases together.`
      : 'Open the plan to see the ingredient route and shared budget.','material-target'));

    const button=node('button','Open buying plan','secondary-action');button.type='button';
    button.setAttribute('aria-label',`Open buying plan for ${recipe.name}`);
    // Preserve the chosen material as a purchased input so the target matches this card.
    button.addEventListener('click',()=>selectRecipe(recipe.recipeId,{keepMaterial:name}));
    card.append(button);detail.append(card);
  }
  if (!uses.length) detail.append(node('p','No further known recipe uses this material.','empty-state'));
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

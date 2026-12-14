const calculatorState={recipeId:selectedRecipe,destination:'vendor',minimumProfit:1,useTimeMinimum:false,salePrice:null,
  prices:new Map(),choices:new Map(),planSettings:new Map(),planLoadError:null,shape:null,quoteLabels:new Map(),fixedLabels:new Map()};
function calculatorSavedPlan() {
  return typeof recipeProfitPlans==='undefined' ? null : recipeProfitPlans?.recipes[calculatorState.recipeId] ?? null;
}
function initializeCalculatorPlan() {
  const plan=calculatorSavedPlan();if (!plan) return;
  const settings=calculatorState.planSettings.get(calculatorState.recipeId) ?? {
    minimumProfit:plan.minimumProfitCopper,useTimeMinimum:Boolean(recipeProfitPlans?.minimumProfitPolicy && plan.craftTimeSeconds),destination:plan.destination,salePrice:null};
  Object.assign(calculatorState,settings);
  $('#calculator-min-profit').value=String(calculatorState.minimumProfit);
  $('#calculator-destination').value=calculatorState.destination;
  $('#calculator-sale-price').value=calculatorState.salePrice ?? '';
}
function rememberCalculatorSettings() {
  if (calculatorSavedPlan()) calculatorState.planSettings.set(calculatorState.recipeId,{
    minimumProfit:calculatorState.minimumProfit,useTimeMinimum:calculatorState.useTimeMinimum,destination:calculatorState.destination,salePrice:calculatorState.salePrice});
}
function calculatorPlansReady() {
  return typeof loadRecipeProfitPlans!=='function' || Boolean(recipeProfitPlans);
}
function calculatorPrices() {
  if (!calculatorPlansReady()) return new Map();
  if (!calculatorState.prices.has(calculatorState.recipeId)) {
    const plan=calculatorSavedPlan();
    calculatorState.prices.set(calculatorState.recipeId,plannerSavedPlanPrices(plan));
  }
  return calculatorState.prices.get(calculatorState.recipeId);
}
function calculatorView() {
  const recipe=plannerRecipes.find(item=>item.recipeId===calculatorState.recipeId);
  return plannerProjection(recipe,plannerRecipes,auctionQuotes,{destination:calculatorState.destination,route:calculatorSavedPlan()?.ingredientRoute ?? 'craft',
    choices:calculatorState.choices.get(calculatorState.recipeId) ?? {}});
}
function calculatorTimeRecommendation(view) {
  return plannerTimeProfitRecommendation(view,plannerRecipes,typeof recipeProfitPlans==='undefined' ? null : recipeProfitPlans);
}
function applyCalculatorTimeMinimum(view) {
  const recommendation=calculatorTimeRecommendation(view);
  if (calculatorState.useTimeMinimum && recommendation?.minimumProfit!=null) {
    calculatorState.minimumProfit=recommendation.minimumProfit;
    $('#calculator-min-profit').value=String(calculatorState.minimumProfit);
  }
  return recommendation;
}
function openPriceCalculator(recipeId,view=null) {
  if (calculatorState.recipeId!==recipeId) {calculatorState.salePrice=null;$('#calculator-sale-price').value='';}
  calculatorState.recipeId=recipeId;initializeCalculatorPlan();
  if (view) {
    calculatorState.destination=view.destination;
    if (view.profitPlanPrices) {calculatorState.prices.set(recipeId,new Map(view.profitPlanPrices));calculatorState.minimumProfit=view.profitPlanMinimumProfit;$('#calculator-min-profit').value=String(calculatorState.minimumProfit);calculatorState.shape=null;}
    calculatorState.choices.set(recipeId,Object.fromEntries((view.plan.decisions ?? []).map(item=>[item.name,item.craft?'craft':'buy'])));
  }
  $('#calculator-destination').value=calculatorState.destination;
  $('#calculator-recipe-search').value='';$('#calculator-recipe-profession').value='all';renderCalculatorRecipePicker();
  selectProfession($('#calculator-tab'));renderPriceCalculator();
}
function openCalculatorPriceScenario(recipeId,prices,minimumProfit) {
  const recipe=plannerRecipes.find(item=>item.recipeId===recipeId);
  calculatorState.prices.set(recipeId,new Map(prices));
  calculatorState.choices.set(recipeId,Object.fromEntries(recipe.materials.map(([name])=>[name,'buy'])));
  calculatorState.planSettings.set(recipeId,{destination:'vendor',minimumProfit,useTimeMinimum:false,salePrice:null});
  calculatorState.shape=null;openPriceCalculator(recipeId);
}
function renderPriceCalculator() {
  if (!calculatorPlansReady()) {$('#calculator-status').textContent=calculatorState.planLoadError ?? 'Loading saved profit plans…';return;}
  if (!plannerRecipes.some(recipe=>recipe.recipeId===calculatorState.recipeId && recipeIsActive(recipe))) {
    calculatorState.recipeId=plannerRecipes.find(recipeIsActive)?.recipeId;
    calculatorState.shape=null;
    if (!calculatorState.recipeId) {
      $('#calculator-selected-recipe').textContent='No active recipes';
      for (const id of ['#calculator-inputs','#calculator-results','#calculator-route']) $(id).replaceChildren();
      $('#calculator-status').textContent='No recipes have a profitable purchase plan.';
      return;
    }
    initializeCalculatorPlan();
  }
  const view=calculatorView();
  applyCalculatorTimeMinimum(view);rememberCalculatorSettings();
  $('#calculator-selected-recipe').textContent=`${view.recipe.name} · ${view.recipe.profession}`;
  const saved=calculatorSavedPlan();
  $('#calculator-plan-status').textContent=!saved ? '' : saved.status==='ready'
    ? 'Saved profit plan loaded. Prices work together; edits are calculator trials.'
    : saved.status==='below-profit-target' ? 'Saved material prices are above the budget for the recommended profit. Lower your trial prices or clear them to calculate new limits.'
    : saved.status==='no-vendor-sale' ? view.destination==='auction' && view.net!==null
      ? 'No vendor sale value. AH purchase limits use the selected AH sale price.'
      : 'This recipe needs an AH sale price before a profit plan can be calculated.'
      : 'This recipe has no saved paid buying plan at its vendor payout.';
  $('#calculator-sale-label').hidden=calculatorState.destination!=='auction';
  renderCalculatorRouteControls(view);
  const shape=JSON.stringify([calculatorState.recipeId,view.inputs.map(item=>[item.name,item.quantity,item.fixed])]);
  const prices=calculatorPrices();
  if (shape!==calculatorState.shape) {
    calculatorState.shape=shape;calculatorState.quoteLabels.clear();calculatorState.fixedLabels.clear();
    const table=node('table',undefined,'calculator-table');const head=node('thead');const tr=node('tr');
    for (const label of ['Purchase per craft','Quote / each','Your price / each (copper)']) {const th=node('th',label);th.setAttribute('scope','col');tr.append(th);}
    head.append(tr);table.append(head);const body=node('tbody');
    for (const item of view.inputs) {
      const row=node('tr');const name=node('td',`${item.quantity} × ${item.name}`);
      const quote=node('td');calculatorState.quoteLabels.set(item.name,quote);
      const price=node('td');
      if (item.fixed) {const fixed=node('span',`Vendor ${money(item.price)} · fixed`,'quiet');calculatorState.fixedLabels.set(item.name,fixed);price.append(fixed);}
      else {
        const input=node('input');input.type='number';input.min='0';input.step='1';input.inputMode='numeric';input.placeholder='Blank = calculate';
        input.setAttribute('aria-label',`${item.name} calculator price in copper`);
        input.value=prices.has(item.name) ? prices.get(item.name) : '';
        input.addEventListener('input',()=>{
          if (input.value==='') prices.delete(item.name);
          else prices.set(item.name,Number(input.value));
          input.setAttribute('aria-invalid',String(input.value!=='' && (!Number.isSafeInteger(Number(input.value)) || Number(input.value)<0)));
          renderCalculatorResult();
        });
        price.append(input);
      }
      row.append(name,quote,price);body.append(row);
    }
    table.append(body);$('#calculator-inputs').replaceChildren(table);
  }
  for (const item of view.inputs) {
    const label=calculatorState.quoteLabels.get(item.name);
    if (label) label.textContent=`${money(item.price)} · ${item.source}`;
    const fixed=calculatorState.fixedLabels.get(item.name);if(fixed) fixed.textContent=`Vendor ${money(item.price)} · fixed`;
  }
  renderCalculatorResult();
}
function renderCalculatorRouteControls(view) {
  $('#calculator-route').replaceChildren(plannerRouteControls(view,choices=>{
    calculatorState.choices.set(calculatorState.recipeId,choices);renderPriceCalculator();
  },{budgetPrices:true,recommend:input=>plannerBudgetCraftRecommendation(view,input.name,input.quantity,plannerRecipes,auctionQuotes,calculatorPrices(),
    {minimumProfit:calculatorState.minimumProfit,salePrice:calculatorState.destination==='auction' ? calculatorState.salePrice : null})}));
}
function renderCalculatorResult() {
  if (!calculatorPlansReady()) return;
  const view=calculatorView();
  const timeRecommendation=applyCalculatorTimeMinimum(view);rememberCalculatorSettings();
  renderCalculatorRouteControls(view);
  const result=plannerPriceCalculation(view,calculatorPrices(),{minimumProfit:calculatorState.minimumProfit,
    salePrice:calculatorState.destination==='auction' ? calculatorState.salePrice : null});
  const output=$('#calculator-results');output.replaceChildren();
  if (timeRecommendation) {
    const note=node('section',undefined,'time-profit-recommendation');
    if (timeRecommendation.minimumProfit!=null) {
      note.append(node('p',`Recommended minimum: ${money(timeRecommendation.minimumProfit)} for ${timeRecommendation.seconds} seconds of crafting. Uses a ${money(recipeProfitPlans.minimumProfitPolicy.floorCopper)} floor and ${money(recipeProfitPlans.minimumProfitPolicy.copperPerCastingMinute)} per crafting minute, including crafted ingredients. Shopping, selling and delays add time.`,'quiet'));
      if (!calculatorState.useTimeMinimum) {
        const apply=node('button','Use recommended minimum','secondary-action');apply.type='button';
        apply.addEventListener('click',()=>{calculatorState.useTimeMinimum=true;renderCalculatorResult();});note.append(apply);
      }
    } else note.append(node('p',`Time recommendation unavailable: crafting time is missing for ${timeRecommendation.missing.join(', ')}. Your current profit target is retained.`,'quiet'));
    output.append(note);
  }
  renderProfitBlocker(output,view,result.net);
  const metrics=node('div',undefined,'metric-grid calculator-metrics');
  metrics.append(metric('Sale proceeds',money(result.gross)),metric('Selling fee',money(result.fee)),metric('Maximum ingredient spend',money(result.budget),'budget-metric'));
  output.append(metrics);
  if (result.budget!==null) output.append(node('p',`${money(result.gross)} sale − ${money(result.fee)} selling fee − ${money(result.minimumProfit)} desired profit = ${money(result.budget)} ingredient budget.`,'budget-equation'));
  const status=$('#calculator-status');
  if (result.status==='invalid'||result.status==='no-sale-price') {status.textContent=result.message;return;}
  if (result.total!==null && result.total!==undefined) {
    const inputs=result.example ?? result.locked;
    const scenario={prices:new Map(inputs.filter(input=>!input.fixed).map(input=>[input.name,input.price])),minimumProfit:calculatorState.minimumProfit};
    const recommendation=node('section',undefined,'recipe-comparison');
    recommendation.append(node('h3','What should I craft with these purchase prices?'));
    if (result.unpriced.length) recommendation.append(node('p','Uses your entered prices plus the completed targets below. These targets are not confirmed AH listings.','quiet'));
    renderPurchasePriceRecommendation(recommendation,view.recipe,scenario);
    const apply=node('button','Open recipe at current AH quotes','secondary-action');apply.type='button';
    apply.addEventListener('click',()=>selectRecipe(view.recipe.recipeId,{destination:view.destination,route:view.route,
      choices:Object.fromEntries((view.plan.decisions ?? []).map(input=>[input.name,input.craft?'craft':'buy']))}));
    recommendation.append(apply);output.append(recommendation);
  }
  const reserved=node('section',undefined,'calculator-reserved');reserved.append(node('h3','Prices already set'));
  for (const item of result.locked) reserved.append(node('p',`${item.quantity} × ${item.name} at ${money(item.price)} each = ${money(item.quantity*item.price)}${item.fixed ? ' (vendor)' : ''}`));
  if (!result.locked.length) reserved.append(node('p','No purchase prices have been set yet.','quiet'));
  reserved.append(node('strong',`${money(result.committed)} reserved · ${money(result.remaining)} left for blank prices`));output.append(reserved);
  if (result.status==='over-budget') {
    status.textContent=`Your set prices exceed the purchase budget by ${money(result.overBy)}. Lower them to keep ${money(result.minimumProfit)} profit.`;
    if (result.profit!==null) output.append(metric('Profit at your set prices',money(result.profit),result.profit>0?'positive':'negative'));
    return;
  }
  if (result.status==='no-paid-price') {status.textContent=result.message;return;}
  if (result.status==='all-priced') {
    status.textContent=`All prices are set. This craft earns ${money(result.profit)} after selling fees.`;
    const totals=node('div',undefined,'example-result');totals.append(metric('Total purchase cost',money(result.total)),metric('Profit per craft',money(result.profit),'positive'));output.append(totals);return;
  }
  if (result.status==='one-unpriced') {
    const item=result.unpriced[0];status.textContent=`Buy ${item.quantity} × ${item.name} at ${money(result.maximum)} each or less to keep at least ${money(result.minimumProfit)} profit.`;
  } else status.textContent=`The ${result.unpriced.length} blank material prices share ${money(result.remaining)}. Their separate limits cannot be combined.`;
  const example=node('section',undefined,'buying-example calculator-example');
  example.append(node('h3',result.status==='one-unpriced' ? 'Your completed purchase plan' : 'One valid combination for the blank prices'));
  const equation=result.unpriced.map(item=>`${item.quantity} × ${item.name} price`).join(' + ');
  example.append(node('p',`${equation} ≤ ${money(result.remaining)} together.`,'shared-budget-rule'));
  for (const item of result.example) {
    const set=result.locked.some(locked=>locked.name===item.name);
    example.append(node('p',`${item.quantity} × ${item.name}: ${set ? '' : '≤ '}${money(item.price)} each · ${money(item.quantity*item.price)} total${set ? ' · fixed in this scenario' : ''}`));
  }
  const totals=node('div',undefined,'example-result');totals.append(metric('All purchases',money(result.total)),metric('Profit per craft',money(result.profit),'positive'));example.append(totals);
  if (result.status==='shared-budget') example.append(node('p','This is one combined example, not independent maximum prices. Paying more for one blank material requires spending less on another.','quiet'));
  output.append(example);
}
let calculatorRecipeMatches=[];
function chooseCalculatorRecipe(recipeId) {
  if (calculatorState.recipeId!==recipeId) {calculatorState.salePrice=null;$('#calculator-sale-price').value='';}
  calculatorState.recipeId=recipeId;initializeCalculatorPlan();
  $('#calculator-recipe-picker').open=false;
  renderCalculatorRecipePicker();renderPriceCalculator();
  $('#calculator-selected-recipe').focus?.();
}
function renderCalculatorRecipePicker() {
  const query=$('#calculator-recipe-search').value.trim().toLowerCase();
  const profession=$('#calculator-recipe-profession').value;
  calculatorRecipeMatches=plannerRecipes.filter(recipe=>recipeIsActive(recipe) && (profession==='all'||recipe.profession===profession) && recipe.name.toLowerCase().includes(query))
    .sort((a,b)=>a.name.localeCompare(b.name));
  $('#calculator-recipe-count').textContent=`${calculatorRecipeMatches.length} ${calculatorRecipeMatches.length===1?'recipe':'recipes'} found`;
  const results=$('#calculator-recipe-results');results.replaceChildren();
  for (const recipe of calculatorRecipeMatches) {
    const button=node('button',undefined,`calculator-recipe-option${recipe.recipeId===calculatorState.recipeId?' selected':''}`);
    button.type='button';button.setAttribute('aria-pressed',String(recipe.recipeId===calculatorState.recipeId));
    button.append(node('strong',recipe.name),node('span',recipe.profession,'quiet'));
    button.addEventListener('click',()=>chooseCalculatorRecipe(recipe.recipeId));results.append(button);
  }
  if (!calculatorRecipeMatches.length) results.append(node('p','No recipes match. Try another name or profession.','empty-state'));
}
$('#calculator-recipe-profession').value='all';
$('#calculator-recipe-picker').open=false;
$('#calculator-recipe-search').addEventListener('input',renderCalculatorRecipePicker);
$('#calculator-recipe-profession').addEventListener('change',renderCalculatorRecipePicker);
$('#calculator-recipe-picker').addEventListener('toggle',()=>{
  if ($('#calculator-recipe-picker').open) $('#calculator-recipe-search').focus?.();
});
$('#calculator-recipe-search').addEventListener('keydown',event=>{
  if (event.key==='Enter' && calculatorRecipeMatches.length) {event.preventDefault();chooseCalculatorRecipe(calculatorRecipeMatches[0].recipeId);}
  if (event.key==='ArrowDown') {event.preventDefault();$('#calculator-recipe-results').children[0]?.focus?.();}
  if (event.key==='Escape') {event.preventDefault();$('#calculator-recipe-picker').open=false;$('#calculator-selected-recipe').focus?.();}
});
renderCalculatorRecipePicker();
$('#calculator-destination').value=calculatorState.destination;
$('#calculator-min-profit').value='1';
$('#calculator-destination').addEventListener('change',()=>{calculatorState.destination=$('#calculator-destination').value;renderPriceCalculator();});
$('#calculator-min-profit').addEventListener('input',()=>{calculatorState.useTimeMinimum=false;calculatorState.minimumProfit=Number($('#calculator-min-profit').value);renderCalculatorResult();});
$('#calculator-sale-price').addEventListener('input',()=>{calculatorState.salePrice=$('#calculator-sale-price').value==='' ? null : Number($('#calculator-sale-price').value);renderCalculatorResult();});
$('#calculator-clear').addEventListener('click',()=>{calculatorPrices().clear();calculatorState.shape=null;renderPriceCalculator();});
$('#calculator-load-plan').addEventListener('click',()=>{
  const plan=calculatorSavedPlan();if (!plan) return;
  calculatorState.prices.delete(calculatorState.recipeId);calculatorState.choices.delete(calculatorState.recipeId);
  calculatorState.minimumProfit=plan.minimumProfitCopper;calculatorState.destination=plan.destination;calculatorState.salePrice=null;calculatorState.shape=null;
  calculatorState.useTimeMinimum=Boolean(recipeProfitPlans?.minimumProfitPolicy && plan.craftTimeSeconds);
  $('#calculator-min-profit').value=String(plan.minimumProfitCopper);$('#calculator-destination').value=plan.destination;$('#calculator-sale-price').value='';
  renderPriceCalculator();
});
$('#calculator-use-quotes').addEventListener('click',()=>{
  const prices=calculatorPrices();
  for (const input of calculatorView().inputs) if (!input.fixed) {if (input.price!==null) prices.set(input.name,input.price);else prices.delete(input.name);}
  calculatorState.shape=null;renderPriceCalculator();
});
function startCalculatorWithPlans() {
  initializeCalculatorPlan();renderCalculatorRecipePicker();renderPlanner();
}
if (typeof loadRecipeProfitPlans==='function' && !recipeProfitPlans) {
  $('#calculator-status').textContent='Loading saved profit plans…';
  renderRecipes();
  calculatorState.ready=loadRecipeProfitPlans().then(startCalculatorWithPlans).catch(error=>{
    calculatorState.planLoadError=`Saved profit plans could not be loaded. Reload the page after syncing its saved plans. ${error.message}`;
    $('#calculator-status').textContent=calculatorState.planLoadError;renderRecipes();
  });
} else startCalculatorWithPlans();

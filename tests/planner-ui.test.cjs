const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
function page(savedPlans=null,{loadFromJson=false,fetchImpl=null,embeddedPlans=null,protocol=null}={}) {
  const elements=new Map();
  function element(tag='div') {return {tag,children:[],textContent:'',value:'',checked:false,listeners:{},attributes:{},
    append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;},
    setAttribute(name,value){this.attributes[name]=value;},addEventListener(type,handler){this.listeners[type]=handler;}};}
  const document={createElement:element,querySelector(selector){if(!elements.has(selector))elements.set(selector,element());return elements.get(selector);}};
  document.querySelector('#recipe-profession').value='all';
  if (embeddedPlans) document.querySelector('#saved-recipe-profit-plans').textContent=JSON.stringify(embeddedPlans);
  const quote=price=>({auctionCopper:price,purchaseCopper:price,quantity:10,status:'available'});
  const context=vm.createContext({document,fetch:fetchImpl,...(protocol ? {location:{protocol}} : {}),knownRecipes:[
    {recipeId:'leather',name:'Light Leather',unitsPerCraft:1,vendorCopper:15,materials:[['Ruined Leather Scraps',3]]},
    {recipeId:'hide',name:'Cured Light Hide',unitsPerCraft:1,vendorCopper:110,materials:[['Light Hide',1],['Salt',1]]},
    {recipeId:'pants',name:'Light Leather Pants',unitsPerCraft:1,vendorCopper:599,materials:[['Light Leather',10],['Cured Light Hide',1],['Fine Thread',1]]}],
    cookingRecipes:[],firstAidRecipes:[],auctionPriceSnapshot:{materials:{'Ruined Leather Scraps':quote(10),'Light Hide':quote(90),'Light Leather':quote(44),'Cured Light Hide':quote(220),Salt:{vendorCopper:50},'Fine Thread':{vendorCopper:100}}},
    recipeProfitPlans:savedPlans,
    selectProfession(tab){document.selectedTab=tab;}});
  for(const file of ['recipe-buying-plan.js','planner-core.js',...(loadFromJson ? ['profit-plan-loader.js'] : []),'planner-ui.js','price-calculator.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../professions',file),'utf8'),context);
  return {document,context};
}
const text=element=>[element.textContent,...element.children.map(text)].join(' ');
function find(element,predicate) {if(predicate(element))return element;for(const child of element.children){const found=find(child,predicate);if(found)return found;}}

test('the default recipe clearly separates the current loss from a 1c-profit example',()=>{
  const {document}=page();
  const detail=document.querySelector('#recipe-detail');
  assert.match(text(detail),/Maximum ingredient spend 5s 98c/);
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Ingredients cost 6s 80c.*Profit after all costs −81c/);
  const example=find(detail,e=>e.className==='buying-example');
  assert.match(text(example),/EXAMPLE TARGETS · NOT AH QUOTES/);
  assert.match(text(example),/10 × Light Leather price \+ 1 × Light Hide price ≤ 4s 48c/);
  assert.match(text(example),/Example ingredient total 5s 98c.*Example profit 1c/);
});
test('a material buying plan opens the exact same route and target in Recipes',()=>{
  const {document,context}=page();
  vm.runInContext('selectedMaterial="Cured Light Hide";renderMaterials()',context);
  const detail=document.querySelector('#material-detail');
  assert.match(text(detail),/Buy 1 × Cured Light Hide at 58c each or less/);
  const card=find(detail,e=>e.className==='material-recipe-card');
  find(card,e=>e.tag==='button').listeners.click();
  assert.equal(document.selectedTab,document.querySelector('#recipes-tab'));
  const recipeText=text(document.querySelector('#recipe-detail'));
  assert.match(recipeText,/This plan buys Cured Light Hide ready-made/);
  assert.match(recipeText,/Buy 1 × Cured Light Hide at 58c each or less/);
});
test('live prices update current costs without changing the fixed vendor budget',()=>{
  const {document,context}=page();
  context.incoming={materials:{'Light Hide':{auctionCopper:40,quantity:10,status:'available'},'Light Leather':{auctionCopper:35,quantity:10,status:'available'},Salt:{vendorCopper:50},'Fine Thread':{vendorCopper:100}}};
  vm.runInContext('applyAuctionPrices(incoming,"live")',context);
  const detail=document.querySelector('#recipe-detail');
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Ingredients cost 5s 40c.*Profit after all costs 59c/);
  assert.match(text(detail),/Maximum ingredient spend 5s 98c/);
});
test('recipe and material filters work without numeric price forms or assumed-cost modes',()=>{
  const {document}=page();
  const search=document.querySelector('#recipe-search');search.value='Sausage';search.listeners.input();
  assert.match(text(document.querySelector('#recipe-list')),/No recipes match/);
  const html=fs.readFileSync(path.join(__dirname,'../professions/index.html'),'utf8');
  assert.doesNotMatch(html.split('<section id="calculator-view"')[0],/type="number"|inventory-valuation\.js|materials-reference\.js|material-profit\.js|known-recipes\.js/);
  assert.equal((html.match(/role="tab" /g)||[]).length,3);
});

test('an explicit ready-made cured-hide route updates both sides of the buying comparison',()=>{
  const {document}=page();
  const detail=document.querySelector('#recipe-detail');
  const ready=find(detail,e=>e.tag==='button' && e.textContent==='Buy Cured Light Hide ready-made');
  assert.ok(ready);ready.listeners.click();
  const alternatives=find(detail,e=>e.className==='purchase-alternatives');
  assert.match(text(alternatives),/Buy 1 × Cured Light Hide at 58c each or less/);
  assert.match(text(alternatives),/10 × Light Leather at 44c each/);
  assert.match(text(alternatives),/Buy 10 × Light Leather at 27c each or less/);
  assert.match(text(alternatives),/1 × Cured Light Hide at 2s 20c each/);
  assert.match(text(document.querySelector('#recipe-list')),/1s 61c loss at quotes/);
  const table=find(find(detail,e=>e.className==='buying-example'),e=>e.tag==='table');
  assert.doesNotMatch(text(table),/1 × Salt|1 × Light Hide/);
});

test('each profitable craftable input has independent choices including leather made from scraps',()=>{
  const {document,context}=page();vm.runInContext('auctionQuotes["Ruined Leather Scraps"].auctionCopper=9;calculatorPrices().set("Ruined Leather Scraps",9);renderRecipes()',context);const detail=document.querySelector('#recipe-detail');
  find(detail,e=>e.tag==='button' && e.textContent==='Buy Cured Light Hide ready-made').listeners.click();
  find(detail,e=>e.tag==='button' && e.textContent==='Craft Light Leather').listeners.click();
  const table=find(find(detail,e=>e.className==='buying-example'),e=>e.tag==='table');
  assert.match(text(table),/30 × Ruined Leather Scraps/);
  assert.match(text(table),/1 × Cured Light Hide/);
  assert.doesNotMatch(text(table),/10 × Light Leather|1 × Salt|1 × Light Hide/);
  assert.match(text(find(detail,e=>e.className==='purchase-alternatives')),/Buy 30 × Ruined Leather Scraps at 9c each or less/);
  assert.equal(find(detail,e=>e.tag==='button' && e.textContent==='Buy Cured Light Hide ready-made').attributes['aria-pressed'],'true');
});
test('a scraps card opens the full matching pants route, rather than buying leather instead',()=>{
  const {document,context}=page();vm.runInContext('selectedMaterial="Ruined Leather Scraps";renderMaterials()',context);
  const detail=document.querySelector('#material-detail');
  const card=find(detail,e=>e.className==='material-recipe-card' && e.children[0].textContent==='Light Leather Pants');
  assert.match(text(card),/Buy 30 × Ruined Leather Scraps at 11c each or less/);
  find(card,e=>e.tag==='button').listeners.click();
  const recipe=document.querySelector('#recipe-detail');
  assert.match(text(find(find(recipe,e=>e.className==='buying-example'),e=>e.tag==='table')),/30 × Ruined Leather Scraps/);
  assert.equal(find(recipe,e=>e.tag==='button' && e.textContent==='Craft Light Leather').attributes['aria-pressed'],'true');
});

test('calculator fixes one entered price and solves the other without changing the Recipes view',()=>{
  const {document}=page();
  const before=text(document.querySelector('#recipe-detail'));
  const input=find(document.querySelector('#calculator-inputs'),e=>e.attributes['aria-label']==='Light Hide calculator price in copper');
  input.value='90';input.listeners.input();
  assert.match(document.querySelector('#calculator-status').textContent,/Buy 10 × Light Leather at 35c each or less/);
  assert.match(text(document.querySelector('#calculator-results')),/All purchases 5s 90c.*Profit per craft 9c/);
  assert.equal(text(document.querySelector('#recipe-detail')),before);
});
test('calculator entries survive live quote updates without rebuilding the price input',()=>{
  const {document,context}=page();
  const inputs=document.querySelector('#calculator-inputs');
  const input=find(inputs,e=>e.attributes['aria-label']==='Light Hide calculator price in copper');
  input.value='90';input.listeners.input();
  context.next={materials:{'Light Hide':{auctionCopper:4900,quantity:100,status:'available'},'Light Leather':{auctionCopper:50,quantity:100,status:'available'},Salt:{vendorCopper:50},'Fine Thread':{vendorCopper:100}}};
  vm.runInContext('applyAuctionPrices(next,"live")',context);
  assert.equal(find(inputs,e=>e.attributes['aria-label']==='Light Hide calculator price in copper'),input);
  assert.equal(input.value,'90');
  assert.match(document.querySelector('#calculator-status').textContent,/35c each or less/);
});
test('calculator ready-made and scraps routes preserve entered prices and ignore hidden raw inputs',()=>{
  const {document,context}=page();vm.runInContext('auctionQuotes["Ruined Leather Scraps"].auctionCopper=9;calculatorPrices().set("Ruined Leather Scraps",9);renderPriceCalculator()',context);
  const route=document.querySelector('#calculator-route');
  find(route,e=>e.tag==='button' && e.textContent==='Buy Cured Light Hide ready-made').listeners.click();
  let inputs=document.querySelector('#calculator-inputs');
  const cured=find(inputs,e=>e.attributes['aria-label']==='Cured Light Hide calculator price in copper');
  cured.value='220';cured.listeners.input();
  assert.match(document.querySelector('#calculator-status').textContent,/10 × Light Leather at 27c each or less/);
  find(route,e=>e.tag==='button' && e.textContent==='Craft Light Leather').listeners.click();
  inputs=document.querySelector('#calculator-inputs');
  assert.match(text(inputs),/30 × Ruined Leather Scraps/);
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 9c after selling fees/);
  assert.doesNotMatch(text(inputs),/1 × Salt|1 × Light Hide/);
});
test('calculator link copies the selected recipe route and Clear my prices restores a shared budget',()=>{
  const {document,context}=page();vm.runInContext('auctionQuotes["Ruined Leather Scraps"].auctionCopper=9;calculatorPrices().set("Ruined Leather Scraps",9);renderRecipes()',context);const detail=document.querySelector('#recipe-detail');
  find(detail,e=>e.tag==='button' && e.textContent==='Buy Cured Light Hide ready-made').listeners.click();
  find(detail,e=>e.tag==='button' && e.textContent==='Craft Light Leather').listeners.click();
  find(detail,e=>e.tag==='button' && e.textContent==='Try your own purchase prices').listeners.click();
  assert.equal(document.selectedTab,document.querySelector('#calculator-tab'));
  assert.match(text(document.querySelector('#calculator-inputs')),/30 × Ruined Leather Scraps/);
  vm.runInContext('auctionQuotes["Ruined Leather Scraps"].auctionCopper=10',context);
  document.querySelector('#calculator-use-quotes').listeners.click();
  assert.match(document.querySelector('#calculator-status').textContent,/exceed the purchase budget/);
  document.querySelector('#calculator-clear').listeners.click();
  assert.match(document.querySelector('#calculator-status').textContent,/blank material prices share/);
});

test('calculator recipe picker filters by name and profession and selects a match',()=>{
  const {document}=page();
  const search=document.querySelector('#calculator-recipe-search');
  search.value='cured';search.listeners.input();
  assert.equal(document.querySelector('#calculator-recipe-count').textContent,'1 recipe found');
  const results=document.querySelector('#calculator-recipe-results');
  assert.match(text(results),/Cured Light Hide/);
  assert.doesNotMatch(text(results),/Light Leather Pants/);
  const profession=document.querySelector('#calculator-recipe-profession');
  profession.value='Cooking';profession.listeners.change();
  assert.match(text(results),/No recipes match/);
  profession.value='all';profession.listeners.change();
  results.children[0].listeners.click();
  assert.equal(document.querySelector('#calculator-selected-recipe').textContent,'Cured Light Hide · Leatherworking');
  assert.equal(document.querySelector('#calculator-recipe-picker').open,false);
  assert.doesNotMatch(text(document.querySelector('#calculator-inputs')),/10 × Light Leather/);
});
test('calculator picker Enter selects a result and reopening a recipe retains its entered purchase prices',()=>{
  const {document}=page();
  const input=find(document.querySelector('#calculator-inputs'),e=>e.attributes['aria-label']==='Light Hide calculator price in copper');
  input.value='90';input.listeners.input();
  const search=document.querySelector('#calculator-recipe-search');
  search.value='cured';search.listeners.input();search.listeners.keydown({key:'Enter',preventDefault(){}});
  search.value='pants';search.listeners.input();search.listeners.keydown({key:'Enter',preventDefault(){}});
  assert.equal(document.querySelector('#calculator-selected-recipe').textContent,'Light Leather Pants · Leatherworking');
  assert.match(document.querySelector('#calculator-status').textContent,/35c each or less/);
});

test('recipe recommendations warn about the current loss and link to a currently profitable alternative',()=>{
  const {document,context}=page();
  vm.runInContext(`plannerRecipes.push(
    {recipeId:'waste',name:'Wasteful craft',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:100,materials:[['Raw',4]]},
    {recipeId:'better',name:'Better craft',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:150,materials:[['Raw',3]]});
    auctionQuotes['Raw']={auctionCopper:40,status:'available',quantity:100};selectedRecipe='waste';renderRecipes();`,context);
  let detail=document.querySelector('#recipe-detail');
  assert.match(text(detail),/Don’t craft at current quotes: 60c loss per craft/);
  assert.match(text(detail),/Better craft earns 30c vendor profit per craft at current quotes/);
  assert.match(text(document.querySelector('#recipe-list')),/Better use: 1 × Better craft/);
  assert.doesNotMatch(text(detail),/Compare all/);
  find(detail,e=>e.tag==='button' && e.textContent==='Open Better craft').listeners.click();
  detail=document.querySelector('#recipe-detail');
  assert.match(text(detail),/Worth crafting at current quotes: 30c profit per craft/);
  assert.equal(vm.runInContext('selectedRecipe',context),'better');
});

test('the live recommendation respects AH sale fees and excludes other-profession alternatives',()=>{
  const {document,context}=page();
  vm.runInContext(`plannerRecipes.push({recipeId:'food',name:'Food test',profession:'Cooking',unitsPerCraft:1,vendorCopper:9999,materials:[['Light Leather',1]]});
    auctionQuotes['Light Leather Pants']={auctionCopper:1000,status:'available',quantity:100};saleDestination='auction';renderRecipes();`,context);
  const comparison=find(document.querySelector('#recipe-detail'),e=>e.className==='recipe-comparison');
  assert.match(text(comparison),/Crafting recommendation/);
  assert.match(text(comparison),/Worth crafting at current quotes: 2s 70c profit per craft/);
  assert.doesNotMatch(text(comparison),/Food test/);
  assert.equal(vm.runInContext('recipeComparisons.rows.find(item=>item.recipe.recipeId===selectedRecipe).view.destination',context),'vendor');
});

test('live recommendations update their profit warning when AH prices change',()=>{
  const {document,context}=page();
  let comparison=find(document.querySelector('#recipe-detail'),e=>e.className==='recipe-comparison');
  assert.equal(find(comparison,e=>e.tag==='table' || e.tag==='details'),undefined);
  assert.doesNotMatch(text(comparison),/Compare all/);
  assert.match(text(comparison),/81c loss per craft/);
  const before=text(comparison);
  vm.runInContext('auctionQuotes["Light Leather"].auctionCopper=1000;renderRecipes()',context);
  comparison=find(document.querySelector('#recipe-detail'),e=>e.className==='recipe-comparison');
  assert.notEqual(text(comparison),before);
  assert.match(text(comparison),/96s 41c loss per craft/);
});

test('a better per-craft profit at shared buying targets shows a conditional replacement without a list',()=>{
  const {document,context}=page();
  vm.runInContext(`plannerRecipes.push(
    {recipeId:'embossed',name:'Embossed Leather Pants',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:347,materials:[['Light Leather',6],['Cured Light Hide',1],['Coarse Thread',2]]});
    auctionQuotes['Coarse Thread']={vendorCopper:10};
    recipePriceScenario={prices:new Map([['Light Leather',35],['Cured Light Hide',148]]),minimumProfit:1};selectedRecipe='embossed';renderRecipes();`,context);
  const comparison=find(document.querySelector('#recipe-detail'),e=>e.className==='calculator-comparison');
  assert.match(text(comparison),/Don’t craft this for vendor profit at these prices/);
  assert.match(text(comparison),/1c profit per craft instead of −31c/);
  assert.equal(find(comparison,e=>e.tag==='table'),undefined);
  assert.equal(comparison.tag,'details');
  assert.match(text(comparison),/hypothetical purchase prices/);
});

test('calculator comparisons use entered ready-made prices and carry them into Recipes',()=>{
  const {document}=page();
  const route=document.querySelector('#calculator-route');
  find(route,e=>e.tag==='button' && e.textContent==='Buy Cured Light Hide ready-made').listeners.click();
  const set=(name,value)=>{const input=find(document.querySelector('#calculator-inputs'),e=>e.attributes['aria-label']===`${name} calculator price in copper`);input.value=String(value);input.listeners.input();};
  set('Light Leather',35);set('Cured Light Hide',148);
  const output=document.querySelector('#calculator-results');
  assert.match(text(output),/Worth crafting: 1c vendor profit per craft/);
  find(output,e=>e.tag==='button' && e.textContent==='Compare these prices in Recipes').listeners.click();
  const detail=document.querySelector('#recipe-detail');
  assert.match(text(detail),/Worth crafting: 1c vendor profit per craft/);
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Ingredients cost 7s 60c.*Profit after all costs −1s 61c/);
  assert.match(text(find(detail,e=>e.className==='calculator-comparison')),/Worth crafting: 1c vendor profit/);
  assert.match(text(find(detail,e=>e.className==='recipe-comparison')),/Don’t craft at current quotes: 1s 61c loss/);
  find(detail,e=>e.tag==='button' && e.textContent==='Clear comparison prices').listeners.click();
  assert.match(text(detail),/Don’t craft at current quotes: 1s 61c loss/);
});

test('alternative material buy targets appear in the calculator and Recipes and can be applied',()=>{
  const {document,context}=page();
  vm.runInContext(`auctionQuotes['Heavy Leather']={auctionCopper:165,status:'available',quantity:10,scannedAt:new Date().toISOString()};plannerRecipes.push({recipeId:'cloak',name:"Hillman's Cloak",profession:'Leatherworking',unitsPerCraft:1,vendorCopper:1027,materials:[['Heavy Leather',5],['Fine Thread',2]]});`,context);
  find(document.querySelector('#calculator-route'),e=>e.tag==='button' && e.textContent==='Buy Cured Light Hide ready-made').listeners.click();
  for(const [name,value] of [['Light Leather',35],['Cured Light Hide',148]]) {
    const input=find(document.querySelector('#calculator-inputs'),e=>e.attributes['aria-label']===`${name} calculator price in copper`);
    input.value=String(value);input.listeners.input();
  }
  let options=find(document.querySelector('#calculator-results'),e=>e.className==='other-purchase-options');
  assert.match(text(options),/Hillman's Cloak 5 × Heavy Leather quoted at 1s 65c each → 2c vendor profit/);
  find(document.querySelector('#calculator-results'),e=>e.tag==='button' && e.textContent==='Compare these prices in Recipes').listeners.click();
  options=find(document.querySelector('#recipe-detail'),e=>e.className==='other-purchase-options');
  assert.match(text(options),/Heavy Leather quoted at 1s 65c/);
  const card=find(options,e=>e.className==='purchase-option' && e.children[0].textContent==="Hillman's Cloak");
  find(card,e=>e.tag==='button').listeners.click();
  assert.equal(vm.runInContext('selectedRecipe',context),'cloak');
  assert.equal(vm.runInContext('recipePriceScenario.prices.get("Heavy Leather")',context),165);
  assert.equal(vm.runInContext('recipePriceScenario.prices.get("Light Leather")',context),35);
  assert.match(text(document.querySelector('#recipe-detail')),/Worth crafting: 2c vendor profit/);
});

test('a speculative alternative is hidden when its current AH minimum exceeds its profitable limit',()=>{
  const {document,context}=page();
  vm.runInContext(`plannerRecipes.push({recipeId:'medium-hide',name:'Cured Medium Hide',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:200,materials:[['Medium Hide',1],['Salt',1]]});
    auctionQuotes['Medium Hide']={auctionCopper:587,status:'available',quantity:10,scannedAt:new Date().toISOString()};
    recipePriceScenario={prices:new Map([['Light Leather',35],['Cured Light Hide',148]]),minimumProfit:1};renderRecipes();`,context);
  const comparison=find(document.querySelector('#recipe-detail'),e=>e.className==='calculator-comparison');
  assert.doesNotMatch(text(comparison),/Cured Medium Hide|Medium Hide at/);
  assert.match(text(comparison),/Unverified bargain targets are hidden/);
});

test('the cloak shows every starting material and recommends buying heavy leather when conversions lose money',()=>{
  const {document,context}=page();
  vm.runInContext(`plannerRecipes.push(
    {recipeId:'medium',name:'Medium Leather',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:50,materials:[['Light Leather',4]]},
    {recipeId:'heavy',name:'Heavy Leather',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:150,materials:[['Medium Leather',5]]},
    {recipeId:'cloak',name:"Hillman's Cloak",profession:'Leatherworking',unitsPerCraft:1,vendorCopper:1027,materials:[['Heavy Leather',5],['Fine Thread',2]]});
    auctionQuotes['Heavy Leather']={auctionCopper:165,status:'available',quantity:100};
    auctionQuotes['Medium Leather']={auctionCopper:79,status:'available',quantity:100};
    auctionQuotes['Ruined Leather Scraps'].auctionCopper=9;
    selectedRecipe='cloak';renderRecipes();`,context);
  const section=find(document.querySelector('#recipe-detail'),e=>e.className==='material-route-comparison');
  assert.match(text(section),/Buy Heavy Leather ready-made. No crafting route is cheaper/);
  assert.match(text(section),/Buy 25 × Medium Leather/);
  assert.match(text(section),/Buy 100 × Light Leather/);
  assert.match(text(section),/Buy 300 × Ruined Leather Scraps Material cost: 27s · Finished recipe profit: −18s 73c/);
  const card=find(section,e=>e.className==='purchase-option' && e.children[0].textContent==='Buy 300 × Ruined Leather Scraps');
  find(card,e=>e.tag==='button').listeners.click();
  const detail=document.querySelector('#recipe-detail');
  assert.equal(find(card,e=>e.tag==='button').disabled,true);
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Ingredients cost 10s 25c.*Profit after all costs 2c/);
  assert.equal(find(detail,e=>e.tag==='button' && e.textContent==='Craft Heavy Leather').disabled,true);
});

test('material route comparisons remain visible while calculator comparison prices are active',()=>{
  const {document,context}=page();
  vm.runInContext(`auctionQuotes['Light Leather'].auctionCopper=35;recipePriceScenario={prices:new Map([['Light Leather',35],['Cured Light Hide',148]]),minimumProfit:1};renderRecipes();`,context);
  const section=find(document.querySelector('#recipe-detail'),e=>e.className==='material-route-comparison');
  assert.ok(section);
  assert.match(text(section),/At current purchase quotes/);
  find(section,e=>e.tag==='button' && e.textContent==='Use this material route' && !e.disabled).listeners.click();
  assert.equal(vm.runInContext('recipePriceScenario',context),null);
  assert.match(text(find(document.querySelector('#recipe-detail'),e=>e.className==='current-quote-panel')),/At current purchase quotes/);
});

test('calculator Craft uses recipe budget prices and holds the other entered ingredients fixed',()=>{
  const {document,context}=page();
  const button=label=>find(document.querySelector('#calculator-route'),e=>e.tag==='button' && e.textContent===label);
  button('Buy Cured Light Hide ready-made').listeners.click();
  const set=(name,price)=>vm.runInContext(`calculatorPrices().set(${JSON.stringify(name)},${price});renderCalculatorResult()`,context);
  set('Cured Light Hide',220);
  set('Ruined Leather Scraps',10);
  assert.equal(button('Craft Light Leather').disabled,true);
  assert.match(text(document.querySelector('#calculator-route')),/Maximum buy price for this recipe: 27c each/);
  // Changing AH quotes cannot change a budget-based Craft decision.
  vm.runInContext(`auctionQuotes['Light Leather'].auctionCopper=99999;auctionQuotes['Ruined Leather Scraps'].auctionCopper=1;renderPriceCalculator()`,context);
  assert.equal(button('Craft Light Leather').disabled,true);
  set('Ruined Leather Scraps',9);
  assert.equal(button('Craft Light Leather').disabled,false);
  button('Craft Light Leather').listeners.click();
  assert.match(text(document.querySelector('#calculator-inputs')),/30 × Ruined Leather Scraps/);
  const hide=find(document.querySelector('#calculator-inputs'),e=>e.attributes['aria-label']==='Cured Light Hide calculator price in copper');
  assert.equal(hide.value,220);
  set('Cured Light Hide',100);
  set('Ruined Leather Scraps',10);
  assert.equal(button('Craft Light Leather').disabled,false);
  assert.match(text(document.querySelector('#calculator-route')),/Maximum buy price for this recipe: 39c each/);
  assert.equal(find(document.querySelector('#calculator-results'),e=>e.className==='material-route-comparison'),undefined);
});

test('calculator displays the same maximum price as its purchase plan and blocks only above it',()=>{
  const {document,context}=page();
  const row=()=>find(document.querySelector('#calculator-route'),e=>e.className==='ingredient-choice-row' && e.children[0].textContent==='10 × Light Leather');
  const craft=()=>find(row(),e=>e.tag==='button' && e.textContent==='Craft Light Leather');
  // Completed default plan: 40c leather, 48c hide, 50c salt, 100c thread.
  // The button must use that same plan, rather than the saved 90c hide quote.
  assert.match(text(row()),/Maximum buy price for this recipe: 40c each/);
  const hide=find(document.querySelector('#calculator-inputs'),e=>e.attributes['aria-label']==='Light Hide calculator price in copper');
  hide.value='90';hide.listeners.input();
  assert.match(document.querySelector('#calculator-status').textContent,/10 × Light Leather at 35c each or less/);
  assert.match(text(row()),/Maximum buy price for this recipe: 35c each/);
  const setScraps=price=>vm.runInContext(`calculatorPrices().set('Ruined Leather Scraps',${price});renderCalculatorResult()`,context);
  setScraps(9);
  assert.match(text(row()),/Cost to craft: 27c each/);assert.equal(craft().disabled,false);
  setScraps(12);
  assert.match(text(row()),/Cost to craft: 36c each/);assert.equal(craft().disabled,true);
  assert.match(text(row()),/Crafting costs 36c each; this recipe can afford at most 35c each/);
  // Equal cost is permitted, and a low ready-made reference must not cap it.
  vm.runInContext(`calculatorPrices().set('Ruined Leather Scraps',10);calculatorPrices().set('Light Hide',140);
    calculatorPrices().set('Light Leather',1);renderCalculatorResult();`,context);
  assert.match(text(row()),/Maximum buy price for this recipe: 30c each/);assert.equal(craft().disabled,false);
});

test('the calculator blocks the cloak chain against its own Heavy Leather limit',()=>{
  const {document,context}=page();
  vm.runInContext(`plannerRecipes.push(
    {recipeId:'medium',name:'Medium Leather',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:50,materials:[['Light Leather',4]]},
    {recipeId:'heavy',name:'Heavy Leather',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:150,materials:[['Medium Leather',5]]},
    {recipeId:'cloak',name:"Hillman's Cloak",profession:'Leatherworking',unitsPerCraft:1,vendorCopper:1027,materials:[['Heavy Leather',5],['Fine Thread',2]]});
    chooseCalculatorRecipe('cloak');
    calculatorPrices().set('Medium Leather',79);calculatorPrices().set('Heavy Leather',1);renderCalculatorResult();`,context);
  const row=()=>find(document.querySelector('#calculator-route'),e=>e.className==='ingredient-choice-row');
  const craft=()=>find(row(),e=>e.tag==='button' && e.textContent==='Craft Heavy Leather');
  assert.match(text(row()),/Maximum buy price for this recipe: 1s 65c each/);
  assert.match(text(row()),/Cost to craft: 3s 95c each/);assert.equal(craft().disabled,true);
  const before=text(document.querySelector('#calculator-inputs'));craft().listeners.click();
  assert.equal(text(document.querySelector('#calculator-inputs')),before);
  vm.runInContext("calculatorPrices().set('Medium Leather',30);renderCalculatorResult()",context);
  assert.match(text(row()),/Maximum buy price for this recipe: 1s 65c each/);
  assert.match(text(row()),/Cost to craft: 1s 50c each/);assert.equal(craft().disabled,false);
});

function savedFixturePlans() {
  const data=JSON.parse(fs.readFileSync(path.join(__dirname,'../professions/recipe-profit-plans.json'),'utf8'));
  return {schemaVersion:1,unit:'copper-per-item',recipes:Object.fromEntries([['pants','light-leather-pants'],['hide','cured-light-hide'],['leather','light-leather']]
    .map(([id,slug])=>[id,structuredClone(data.recipes[`leatherworking:${slug}`])]))};
}
test('the calculator loads the saved 35c/148c pants plan and preserves it across live AH changes',()=>{
  const plans=savedFixturePlans(),{document,context}=page(plans);
  const input=name=>find(document.querySelector('#calculator-inputs'),e=>e.attributes['aria-label']===`${name} calculator price in copper`);
  assert.equal(input('Light Leather').value,35);assert.equal(input('Cured Light Hide').value,148);
  assert.equal(document.querySelector('#calculator-min-profit').value,'1');
  assert.match(document.querySelector('#calculator-plan-status').textContent,/Saved profit plan loaded/);
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 1c/);
  assert.match(text(document.querySelector('#calculator-route')),/Maximum buy price for this recipe: 35c each · Cost to craft: 27c each/);
  assert.equal(find(document.querySelector('#calculator-route'),e=>e.tag==='button' && e.textContent==='Craft Light Leather').disabled,false);
  vm.runInContext(`applyAuctionPrices({materials:{'Light Leather':{auctionCopper:1,status:'available',quantity:1000},'Cured Light Hide':{auctionCopper:1,status:'available',quantity:1000},'Fine Thread':{vendorCopper:100},Salt:{vendorCopper:50}}},'live')`,context);
  assert.equal(input('Light Leather').value,35);assert.equal(input('Cured Light Hide').value,148);
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 1c/);
  input('Cured Light Hide').value='250';input('Cured Light Hide').listeners.input();
  assert.match(text(document.querySelector('#calculator-route')),/Maximum buy price for this recipe: 24c each/);
  assert.equal(find(document.querySelector('#calculator-route'),e=>e.tag==='button' && e.textContent==='Craft Light Leather').disabled,true);
  assert.equal(plans.recipes.pants.buyPricesCopper['Cured Light Hide'],148);
  document.querySelector('#calculator-load-plan').listeners.click();
  assert.equal(input('Cured Light Hide').value,148);
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 1c/);
});

test('saved recipe plans remain separate and loading a plan restores its original ingredient route',()=>{
  const {document,context}=page(savedFixturePlans());
  const craft=find(document.querySelector('#calculator-route'),e=>e.tag==='button' && e.textContent==='Craft Light Leather');
  craft.listeners.click();
  assert.match(text(document.querySelector('#calculator-inputs')),/30 × Ruined Leather Scraps/);
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 81c/);
  vm.runInContext("chooseCalculatorRecipe('leather')",context);
  const scraps=find(document.querySelector('#calculator-inputs'),e=>e.attributes['aria-label']==='Ruined Leather Scraps calculator price in copper');
  assert.equal(scraps.value,4); // Standalone leather has its own profitable scrap limit.
  vm.runInContext("chooseCalculatorRecipe('pants')",context);
  assert.equal(vm.runInContext("calculatorPrices().get('Ruined Leather Scraps')",context),9);
  document.querySelector('#calculator-load-plan').listeners.click();
  assert.match(text(document.querySelector('#calculator-inputs')),/10 × Light Leather/);
  assert.doesNotMatch(text(document.querySelector('#calculator-inputs')),/Ruined Leather Scraps/);
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 1c/);
});

test('a quote refresh while JSON is loading cannot replace saved defaults with an empty scenario',async()=>{
  let respond;
  const pending=new Promise(resolve=>{respond=resolve;});
  const {document,context}=page(null,{loadFromJson:true,fetchImpl:()=>pending});
  assert.match(document.querySelector('#calculator-status').textContent,/Loading saved profit plans/);
  vm.runInContext('renderPlanner()',context);
  assert.equal(vm.runInContext('calculatorState.prices.size',context),0);
  respond({ok:true,json:async()=>savedFixturePlans()});
  await vm.runInContext('calculatorState.ready',context);
  const leather=find(document.querySelector('#calculator-inputs'),e=>e.attributes['aria-label']==='Light Leather calculator price in copper');
  assert.ok(leather);assert.equal(leather.value,35);
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 1c/);
});

test('a failed plan load stays explicit instead of silently using quotes or invented prices',async()=>{
  const {document,context}=page(null,{loadFromJson:true,fetchImpl:async()=>({ok:false})});
  await vm.runInContext('calculatorState.ready',context);
  assert.match(document.querySelector('#calculator-status').textContent,/Saved profit plans could not be loaded/);
  vm.runInContext('renderPlanner()',context);
  assert.match(document.querySelector('#calculator-status').textContent,/Saved profit plans could not be loaded/);
  assert.equal(document.querySelector('#calculator-inputs').children.length,0);
});

test('saved profit settings and subsequent trial settings belong to the selected recipe',()=>{
  const plans=savedFixturePlans();plans.recipes.leather.minimumProfitCopper=2;
  const {document,context}=page(plans);
  const target=document.querySelector('#calculator-min-profit');target.value='3';target.listeners.input();
  vm.runInContext("chooseCalculatorRecipe('leather')",context);
  assert.equal(document.querySelector('#calculator-min-profit').value,'2');
  vm.runInContext("chooseCalculatorRecipe('pants')",context);
  assert.equal(document.querySelector('#calculator-min-profit').value,'3');
  document.querySelector('#calculator-load-plan').listeners.click();
  assert.equal(document.querySelector('#calculator-min-profit').value,'1');
});

test('opening the planner as a local file loads the saved pants plan without fetching JSON',async()=>{
  let requests=0;
  const {document,context}=page(null,{loadFromJson:true,protocol:'file:',embeddedPlans:savedFixturePlans(),
    fetchImpl:async()=>{requests++;throw new Error('NetworkError when attempting to fetch resource.');}});
  await vm.runInContext('calculatorState.ready',context);
  assert.equal(requests,0);
  const leather=find(document.querySelector('#calculator-inputs'),e=>e.attributes['aria-label']==='Light Leather calculator price in copper');
  assert.equal(leather.value,35);
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 1c/);
});

test('a JSON NetworkError uses the identical embedded saved plan',async()=>{
  const {document,context}=page(null,{loadFromJson:true,protocol:'http:',embeddedPlans:savedFixturePlans(),
    fetchImpl:async()=>{throw new Error('NetworkError when attempting to fetch resource.');}});
  await vm.runInContext('calculatorState.ready',context);
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 1c/);
  assert.match(text(document.querySelector('#calculator-route')),/Maximum buy price for this recipe: 35c each/);
});

test('Recipes and Price Calculator use the same saved pants limits and Craft decisions',()=>{
  const {document,context}=page(savedFixturePlans());
  const recipe=()=>document.querySelector('#recipe-detail');
  const controls=()=>find(recipe(),e=>e.className==='route-control');
  assert.match(text(controls()),/Maximum buy price for this recipe: 35c each · Cost to craft: 27c each/);
  assert.equal(find(controls(),e=>e.tag==='button' && e.textContent==='Craft Light Leather').disabled,false);
  const plan=()=>find(recipe(),e=>e.className==='buying-example');
  assert.match(text(plan()),/SAVED PLAN · NOT AH QUOTES/);
  assert.match(text(plan()),/Plan ingredient total 5s 98c.*Plan profit 1c/);
  assert.match(text(find(plan(),e=>e.tag==='table')),/10 × Light Leather.*≤ 35c.*1 × Cured Light Hide.*≤ 1s 48c/);
  // The quote panel prices the same ready-made route at actual quotes, rather
  // than presenting the saved 598c assumption as a market observation.
  assert.match(text(find(recipe(),e=>e.className==='current-quote-panel')),/Ingredients cost 7s 60c.*Profit after all costs −1s 61c/);
  assert.match(text(find(recipe(),e=>e.className==='purchase-alternatives')),/Buy 10 × Light Leather at 35c each or less/);
  assert.equal(find(recipe(),e=>e.className==='material-route-comparison'),undefined);
  const before=text(plan());
  vm.runInContext(`applyAuctionPrices({materials:{'Light Leather':{auctionCopper:1,status:'available',quantity:1000},'Cured Light Hide':{auctionCopper:1,status:'available',quantity:1000},'Fine Thread':{vendorCopper:100},Salt:{vendorCopper:50}}},'live')`,context);
  assert.match(text(controls()),/Maximum buy price for this recipe: 35c each/);
  // Only the table's quote column changes; the saved plan total stays 598c.
  assert.match(text(plan()),/Plan ingredient total 5s 98c.*Plan profit 1c/);
  assert.notEqual(text(plan()),before);
  assert.match(text(find(recipe(),e=>e.className==='current-quote-panel')),/Ingredients cost 1s 11c.*Profit after all costs 4s 88c/);
  find(recipe(),e=>e.tag==='button' && e.textContent==='Try your own purchase prices').listeners.click();
  assert.match(text(document.querySelector('#calculator-route')),/Maximum buy price for this recipe: 35c each · Cost to craft: 27c each/);
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 1c/);
});

test('Recipes copies the exact saved crafting route into the calculator and preserves the plan across recipe selections',()=>{
  const {document,context}=page(savedFixturePlans());
  let detail=document.querySelector('#recipe-detail');
  find(detail,e=>e.tag==='button' && e.textContent==='Craft Light Leather').listeners.click();
  let plan=find(detail,e=>e.className==='buying-example');
  assert.match(text(plan),/30 × Ruined Leather Scraps/);
  assert.match(text(plan),/Plan ingredient total 5s 18c.*Plan profit 81c/);
  find(detail,e=>e.tag==='button' && e.textContent==='Try your own purchase prices').listeners.click();
  assert.match(text(document.querySelector('#calculator-inputs')),/30 × Ruined Leather Scraps/);
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 81c/);
  vm.runInContext("selectRecipe('leather');selectRecipe('pants')",context);
  detail=document.querySelector('#recipe-detail');plan=find(detail,e=>e.className==='buying-example');
  assert.match(text(plan),/10 × Light Leather/);assert.doesNotMatch(text(plan),/Ruined Leather Scraps/);
  assert.match(text(plan),/Plan ingredient total 5s 98c.*Plan profit 1c/);
  find(detail,e=>e.tag==='button' && e.textContent==='Try your own purchase prices').listeners.click();
  assert.match(text(document.querySelector('#calculator-inputs')),/10 × Light Leather/);
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 1c/);
});

test('Recipes respects the saved profit target and material-card links use the same plan limits',()=>{
  const plans=savedFixturePlans();plans.recipes.pants.minimumProfitCopper=2;
  plans.recipes.pants.buyPricesCopper['Cured Light Hide']=147;plans.recipes.pants.maximumBuyCopper['Cured Light Hide']=147;
  const {document,context}=page(plans);
  let detail=document.querySelector('#recipe-detail');
  assert.match(text(detail),/at least 2c profit = 5s 97c purchase budget/);
  assert.match(text(find(detail,e=>e.className==='buying-example')),/Plan ingredient total 5s 97c.*Plan profit 2c/);
  vm.runInContext("selectedMaterial='Cured Light Hide';renderMaterials()",context);
  const card=find(document.querySelector('#material-detail'),e=>e.className==='material-recipe-card' && e.children[0].textContent==='Light Leather Pants');
  assert.match(text(card),/Buy 1 × Cured Light Hide at 1s 47c each or less/);
  find(card,e=>e.tag==='button').listeners.click();detail=document.querySelector('#recipe-detail');
  assert.match(text(find(detail,e=>e.className==='purchase-alternatives')),/Buy 1 × Cured Light Hide at 1s 47c each or less/);
  find(detail,e=>e.tag==='button' && e.textContent==='Try your own purchase prices').listeners.click();
  assert.equal(document.querySelector('#calculator-min-profit').value,'2');
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 2c/);
});

test('Recipes and Calculator block the same cloak conversions using its saved Heavy Leather limit',()=>{
  const plans=savedFixturePlans();
  const catalog=JSON.parse(fs.readFileSync(path.join(__dirname,'../professions/recipe-profit-plans.json'),'utf8'));
  plans.recipes.cloak=structuredClone(catalog.recipes['leatherworking:hillmans-cloak']);
  const {document,context}=page(plans);
  vm.runInContext(`plannerRecipes.push(
    {recipeId:'medium',name:'Medium Leather',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:50,materials:[['Light Leather',4]]},
    {recipeId:'heavy',name:'Heavy Leather',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:150,materials:[['Medium Leather',5]]},
    {recipeId:'cloak',name:"Hillman's Cloak",profession:'Leatherworking',unitsPerCraft:1,vendorCopper:1027,materials:[['Heavy Leather',5],['Fine Thread',2]]});
    selectRecipe('cloak');`,context);
  const detail=document.querySelector('#recipe-detail');
  const route=()=>find(detail,e=>e.className==='route-control');
  assert.match(text(route()),/Maximum buy price for this recipe: 1s 65c each · Cost to craft: 3s 95c each/);
  assert.equal(find(route(),e=>e.tag==='button' && e.textContent==='Craft Heavy Leather').disabled,true);
  vm.runInContext(`auctionQuotes['Medium Leather']={auctionCopper:1,status:'available',quantity:1000};renderRecipes()`,context);
  assert.match(text(route()),/Cost to craft: 3s 95c each/);
  assert.equal(find(route(),e=>e.tag==='button' && e.textContent==='Craft Heavy Leather').disabled,true);
  find(detail,e=>e.tag==='button' && e.textContent==='Try your own purchase prices').listeners.click();
  const calculator=document.querySelector('#calculator-route');
  assert.match(text(calculator),/Maximum buy price for this recipe: 1s 65c each · Cost to craft: 3s 95c each/);
  assert.equal(find(calculator,e=>e.tag==='button' && e.textContent==='Craft Heavy Leather').disabled,true);
});

test('Recipes warns of an AH loss even when its saved plan is profitable, and changes with the market',()=>{
  const {document,context}=page(savedFixturePlans());
  const detail=()=>document.querySelector('#recipe-detail');
  const recommendation=()=>find(detail(),e=>e.className==='recipe-comparison');
  assert.match(text(recommendation()),/Don’t craft at current quotes: 1s 61c loss per craft/);
  assert.doesNotMatch(text(recommendation()),/Worth crafting: 1c/);
  assert.match(text(find(detail(),e=>e.className==='buying-example')),/Plan profit 1c/);
  const only=document.querySelector('#recipe-available-only');only.checked=true;only.listeners.change();
  assert.doesNotMatch(text(document.querySelector('#recipe-list')),/Light Leather Pants/);
  vm.runInContext(`applyAuctionPrices({materials:{'Light Leather':{auctionCopper:30,status:'available',quantity:100},'Cured Light Hide':{auctionCopper:100,status:'available',quantity:100},'Fine Thread':{vendorCopper:100},Salt:{vendorCopper:50}}},'live')`,context);
  assert.match(text(recommendation()),/Worth crafting at current quotes: 99c profit per craft/);
  assert.match(text(find(detail(),e=>e.className==='current-quote-panel')),/Ingredients cost 5s.*Profit after all costs 99c/);
  assert.match(text(document.querySelector('#recipe-list')),/Light Leather Pants.*99c profit at quotes/);
  assert.match(text(find(detail(),e=>e.className==='buying-example')),/Plan ingredient total 5s 98c.*Plan profit 1c/);
  assert.match(text(find(detail(),e=>e.className==='route-control')),/Maximum buy price for this recipe: 35c each/);
  vm.runInContext("delete auctionQuotes['Light Leather'];renderPlanner()",context);
  assert.match(text(recommendation()),/Current profit is unknown.*Light Leather/);
  assert.doesNotMatch(text(document.querySelector('#recipe-list')),/Light Leather Pants/);
});

test('hypothetical calculator prices never replace Recipes live profit or its profitable-only filter',()=>{
  const {document,context}=page(savedFixturePlans());
  vm.runInContext("recipePriceScenario={prices:new Map([['Light Leather',1],['Cured Light Hide',1]]),minimumProfit:1};renderRecipes()",context);
  const detail=document.querySelector('#recipe-detail');
  assert.match(text(find(detail,e=>e.className==='recipe-comparison')),/1s 61c loss per craft/);
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Ingredients cost 7s 60c.*Profit after all costs −1s 61c/);
  assert.match(text(find(detail,e=>e.className==='calculator-comparison')),/hypothetical purchase prices.*Worth crafting: 4s 88c vendor profit/);
  assert.match(text(find(detail,e=>e.className==='buying-example')),/Plan ingredient total 5s 98c.*Plan profit 1c/);
  const only=document.querySelector('#recipe-available-only');only.checked=true;only.listeners.change();
  assert.equal(document.querySelector('#recipe-profit-filter-label').textContent,'Profitable at current AH prices only');
  assert.doesNotMatch(text(document.querySelector('#recipe-list')),/Light Leather Pants/);
});

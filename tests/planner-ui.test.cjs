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
function findAll(element,predicate) {return [...(predicate(element)?[element]:[]),...element.children.flatMap(child=>findAll(child,predicate))];}

test('Materials gathered comparison switches assumptions and updates with auction quotes',()=>{
  const {document,context}=page();
  const panel=()=>find(document.querySelector('#material-detail'),e=>e.className==='gathered-material-comparison');
  assert.match(text(panel()),/Other ingredients are bought.*Auction the found material/);
  assert.match(text(panel()),/Buy from Vendor at 50c/);
  const select=find(panel(),e=>e.tag==='select');select.value='owned';select.listeners.change();
  assert.match(text(panel()),/No purchases.*Comparison incomplete.*Missing quotes: Salt/);
  const buy=find(panel(),e=>e.tag==='select');buy.value='buy-others';buy.listeners.change();
  vm.runInContext(`auctionQuotes['Light Hide'].auctionCopper=1;renderMaterials()`,context);
  assert.match(text(panel()),/Buy the other ingredients and craft Cured Light Hide for vendor: 59c extra/);
  const owned=find(panel(),e=>e.tag==='select');owned.value='owned';owned.listeners.change();
  vm.runInContext(`auctionQuotes.Salt={auctionCopper:1,quantity:100,status:'available',vendorCopper:50};renderMaterials()`,context);
  assert.match(text(panel()),/Craft Cured Light Hide for vendor: 1s 8c extra/);
  assert.match(text(panel()),/Other purchases 0c/);
});

test('recipe list ranks both sale destinations after fees and includes AH-only profits',()=>{
  const {document,context}=page();
  vm.runInContext(`
    plannerRecipes.splice(0,plannerRecipes.length,
      {recipeId:'alpha',name:'Alpha',profession:'Cooking',unitsPerCraft:1,vendorCopper:150,materials:[['Raw',1]]},
      {recipeId:'zulu',name:'Zulu',profession:'Cooking',unitsPerCraft:2,vendorCopper:0,materials:[['Raw',1]]},
      {recipeId:'loss',name:'Loss',profession:'Cooking',unitsPerCraft:1,vendorCopper:90,materials:[['Raw',1]]},
      {recipeId:'unknown',name:'Unknown',profession:'Cooking',unitsPerCraft:1,vendorCopper:0,materials:[['Missing',1]]});
    auctionQuotes.Raw={auctionCopper:100,status:'available',quantity:100};
    auctionQuotes.Zulu={auctionCopper:100,status:'available',quantity:100};
    selectedRecipe='alpha';renderRecipes();`,context);
  const list=document.querySelector('#recipe-list');
  const names=()=>list.children.map(button=>button.children[0].textContent);
  assert.deepEqual(names(),['Zulu','Alpha','Loss','Unknown']);
  assert.match(text(list.children[0]),/Vendor: Sale price unavailable.*AH \(after 5% fee\): 90c profit at quotes/);
  assert.match(text(list.children[1]),/Vendor: 50c profit at quotes.*AH \(after 5% fee\): Sale price unavailable/);
  const only=document.querySelector('#recipe-available-only');only.checked=true;only.listeners.change();
  assert.deepEqual(names(),['Zulu','Alpha']);
  list.children[0].listeners.click();
  assert.equal(vm.runInContext('saleDestination',context),'auction');
  assert.match(text(find(document.querySelector('#recipe-detail'),e=>e.className==='current-quote-panel')),/Profit per craft 90c.*Selling fee 10c/);
  vm.runInContext("auctionQuotes.Zulu.auctionCopper=70;renderRecipes()",context);
  assert.deepEqual(names(),['Alpha','Zulu']);
  vm.runInContext("auctionQuotes.Zulu.quantity=0;renderRecipes()",context);
  assert.deepEqual(names(),['Alpha']);
});

test('Recipes shows one loss result and an actual ingredient breakdown without hypothetical profits',()=>{
  const {document}=page();const detail=document.querySelector('#recipe-detail');
  const result=find(detail,e=>e.className==='current-quote-panel');
  assert.match(text(result),/Loss per craft 81c.*Not profitable.*Vendor pays 5s 99c.*Ingredients cost 6s 80c.*Selling fee 0c/);
  assert.equal(findAll(detail,e=>e.className?.split(' ').includes('recipe-profit-result')).length,1);
  for (const cls of ['buying-example','purchase-alternatives','material-route-comparison','calculator-comparison']) assert.equal(find(detail,e=>e.className===cls),undefined);
  assert.match(text(find(detail,e=>e.className==='current-ingredients')),/10 × Light Leather.*44c.*4s 40c.*1 × Light Hide.*90c/);
});

test('a material card opens its ingredient route in Recipes with actual AH costs',()=>{
  const {document,context}=page();vm.runInContext('selectedMaterial="Cured Light Hide";renderMaterials()',context);
  const card=find(document.querySelector('#material-detail'),e=>e.className==='material-recipe-card');
  find(card,e=>e.tag==='button').listeners.click();
  assert.equal(document.selectedTab,document.querySelector('#recipes-tab'));
  const detail=document.querySelector('#recipe-detail');
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Loss per craft 1s 61c.*Ingredients cost 7s 60c/);
  assert.match(text(find(detail,e=>e.className==='current-ingredients')),/1 × Cured Light Hide.*2s 20c/);
  assert.equal(find(detail,e=>e.tag==='button' && e.textContent==='Buy Cured Light Hide ready-made').attributes['aria-pressed'],'true');
});

test('live quotes update the single recipe profit result without changing its profit budget',()=>{
  const {document,context}=page();
  context.incoming={materials:{'Light Hide':{auctionCopper:40,quantity:10,status:'available'},'Light Leather':{auctionCopper:35,quantity:10,status:'available'},Salt:{vendorCopper:50},'Fine Thread':{vendorCopper:100}}};
  vm.runInContext('applyAuctionPrices(incoming,"live")',context);
  assert.match(text(find(document.querySelector('#recipe-detail'),e=>e.className==='current-quote-panel')),/Profit per craft 59c.*Ingredients cost 5s 40c/);
  assert.equal(vm.runInContext('projection(plannerRecipes.find(recipe=>recipe.recipeId===selectedRecipe)).plan.budget',context),598);
});

test('recipe and material filters work without numeric price forms or assumed-cost modes',()=>{
  const {document}=page();
  const search=document.querySelector('#recipe-search');search.value='Sausage';search.listeners.input();
  assert.match(text(document.querySelector('#recipe-list')),/No recipes match/);
  const html=fs.readFileSync(path.join(__dirname,'../professions/index.html'),'utf8');
  assert.doesNotMatch(html.split('<section id="calculator-view"')[0],/type="number"|inventory-valuation\.js|materials-reference\.js|material-profit\.js|known-recipes\.js/);
  assert.equal((html.match(/role="tab" /g)||[]).length,3);
});

test('buying cured hide removes its raw inputs from the actual cost breakdown',()=>{
  const {document}=page();const detail=document.querySelector('#recipe-detail');
  find(detail,e=>e.tag==='button' && e.textContent==='Buy Cured Light Hide ready-made').listeners.click();
  const ingredients=find(detail,e=>e.className==='current-ingredients');
  assert.match(text(ingredients),/10 × Light Leather.*1 × Cured Light Hide.*1 × Fine Thread/);
  assert.doesNotMatch(text(ingredients),/1 × Salt|1 × Light Hide/);
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Loss per craft 1s 61c.*Ingredients cost 7s 60c/);
});

test('ingredient choices remain independent and update the single actual profit result',()=>{
  const {document,context}=page();vm.runInContext('auctionQuotes["Ruined Leather Scraps"].auctionCopper=9;renderRecipes()',context);
  const detail=document.querySelector('#recipe-detail');
  find(detail,e=>e.tag==='button' && e.textContent==='Buy Cured Light Hide ready-made').listeners.click();
  find(detail,e=>e.tag==='button' && e.textContent==='Craft Light Leather').listeners.click();
  const ingredients=find(detail,e=>e.className==='current-ingredients');
  assert.match(text(ingredients),/30 × Ruined Leather Scraps.*1 × Cured Light Hide/);
  assert.doesNotMatch(text(ingredients),/10 × Light Leather|1 × Salt|1 × Light Hide/);
  assert.equal(find(detail,e=>e.tag==='button' && e.textContent==='Buy Cured Light Hide ready-made').attributes['aria-pressed'],'true');
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Profit per craft 9c.*Ingredients cost 5s 90c/);
});

test('a scraps card opens the full matching pants route with its current cost',()=>{
  const {document,context}=page();vm.runInContext('selectedMaterial="Ruined Leather Scraps";renderMaterials()',context);
  const card=find(document.querySelector('#material-detail'),e=>e.className==='material-recipe-card' && e.children[0].textContent==='Light Leather Pants');
  find(card,e=>e.tag==='button').listeners.click();const detail=document.querySelector('#recipe-detail');
  assert.match(text(find(detail,e=>e.className==='current-ingredients')),/30 × Ruined Leather Scraps/);
  assert.equal(find(detail,e=>e.tag==='button' && e.textContent==='Craft Light Leather').attributes['aria-pressed'],'true');
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Profit per craft 59c/);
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

test('a better recipe is linked without adding another profit amount to the selected recipe',()=>{
  const {document,context}=page();
  vm.runInContext(`plannerRecipes.push(
    {recipeId:'waste',name:'Wasteful craft',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:100,materials:[['Raw',4]]},
    {recipeId:'better',name:'Better craft',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:150,materials:[['Raw',3]]});
    auctionQuotes['Raw']={auctionCopper:40,status:'available',quantity:100};selectedRecipe='waste';renderRecipes();`,context);
  let detail=document.querySelector('#recipe-detail');
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Loss per craft 60c/);
  const suggestion=find(detail,e=>e.className==='recipe-comparison');
  assert.match(text(suggestion),/more profitable recipe.*Open Better craft/);assert.doesNotMatch(text(suggestion),/30c/);
  find(suggestion,e=>e.tag==='button').listeners.click();detail=document.querySelector('#recipe-detail');
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Profit per craft 30c/);
});

test('the single result includes AH selling fees and does not mix in another profession',()=>{
  const {document,context}=page();
  vm.runInContext(`plannerRecipes.push({recipeId:'food',name:'Food test',profession:'Cooking',unitsPerCraft:1,vendorCopper:9999,materials:[['Light Leather',1]]});
    auctionQuotes['Light Leather Pants']={auctionCopper:1000,status:'available',quantity:100};saleDestination='auction';renderRecipes();`,context);
  const detail=document.querySelector('#recipe-detail');
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Profit per craft 2s 70c.*AH sale proceeds 10s.*Ingredients cost 6s 80c.*Selling fee 50c/);
  assert.doesNotMatch(text(detail),/Food test/);
});

test('the only final profit figure updates when AH prices change',()=>{
  const {document,context}=page();const detail=document.querySelector('#recipe-detail');
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Loss per craft 81c/);
  vm.runInContext('auctionQuotes["Light Leather"].auctionCopper=1000;renderRecipes()',context);
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Loss per craft 96s 41c/);
  assert.equal(findAll(detail,e=>e.className?.split(' ').includes('recipe-profit-result')).length,1);
});

test('hypothetical recipe comparisons are evaluated inside the calculator',()=>{
  const {document,context}=page();const before=text(document.querySelector('#recipe-detail'));
  vm.runInContext(`plannerRecipes.push({recipeId:'embossed',name:'Embossed Leather Pants',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:347,materials:[['Light Leather',6],['Cured Light Hide',1],['Coarse Thread',2]]});
    auctionQuotes['Coarse Thread']={vendorCopper:10};openCalculatorPriceScenario('embossed',new Map([['Light Leather',35],['Cured Light Hide',148]]),1);`,context);
  assert.match(text(document.querySelector('#calculator-results')),/Don’t craft this for vendor profit at these prices.*1c profit per craft instead of −31c/);
  assert.equal(text(document.querySelector('#recipe-detail')),before);
});

test('opening Recipes from a calculator scenario shows only the actual AH profit',()=>{
  const {document}=page();
  find(document.querySelector('#calculator-route'),e=>e.tag==='button' && e.textContent==='Buy Cured Light Hide ready-made').listeners.click();
  for (const [name,value] of [['Light Leather',35],['Cured Light Hide',148]]) {
    const input=find(document.querySelector('#calculator-inputs'),e=>e.attributes['aria-label']===`${name} calculator price in copper`);input.value=String(value);input.listeners.input();
  }
  assert.match(text(document.querySelector('#calculator-results')),/Worth crafting: 1c vendor profit/);
  find(document.querySelector('#calculator-results'),e=>e.tag==='button' && e.textContent==='Open recipe at current AH quotes').listeners.click();
  const detail=document.querySelector('#recipe-detail');
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Loss per craft 1s 61c.*Ingredients cost 7s 60c/);
  assert.doesNotMatch(text(detail),/Worth crafting: 1c|Plan profit|Example profit|hypothetical purchase prices/);
});

test('alternative purchase scenarios stay in Calculator and Recipes opens only at actual quotes',()=>{
  const {document,context}=page();
  vm.runInContext(`auctionQuotes['Heavy Leather']={auctionCopper:165,status:'available',quantity:10,scannedAt:new Date().toISOString()};plannerRecipes.push({recipeId:'cloak',name:"Hillman's Cloak",profession:'Leatherworking',unitsPerCraft:1,vendorCopper:1027,materials:[['Heavy Leather',5],['Fine Thread',2]]});`,context);
  find(document.querySelector('#calculator-route'),e=>e.tag==='button' && e.textContent==='Buy Cured Light Hide ready-made').listeners.click();
  for (const [name,value] of [['Light Leather',35],['Cured Light Hide',148]]) {
    const input=find(document.querySelector('#calculator-inputs'),e=>e.attributes['aria-label']===`${name} calculator price in copper`);input.value=String(value);input.listeners.input();
  }
  const options=find(document.querySelector('#calculator-results'),e=>e.className==='other-purchase-options');
  const card=find(options,e=>e.className==='purchase-option' && e.children[0].textContent==="Hillman's Cloak");
  find(card,e=>e.tag==='button' && e.textContent==='Try this scenario in Calculator').listeners.click();
  assert.equal(vm.runInContext('calculatorState.recipeId',context),'cloak');
  assert.equal(vm.runInContext('calculatorPrices().get("Heavy Leather")',context),165);
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 2c/);
  find(document.querySelector('#calculator-results'),e=>e.tag==='button' && e.textContent==='Open recipe at current AH quotes').listeners.click();
  assert.match(text(find(document.querySelector('#recipe-detail'),e=>e.className==='current-quote-panel')),/Profit per craft 2c/);
});

test('calculator alternatives still hide a quote above the profitable limit',()=>{
  const {document,context}=page();
  vm.runInContext(`plannerRecipes.push({recipeId:'medium-hide',name:'Cured Medium Hide',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:200,materials:[['Medium Hide',1],['Salt',1]]});
    auctionQuotes['Medium Hide']={auctionCopper:587,status:'available',quantity:10,scannedAt:new Date().toISOString()};
    openCalculatorPriceScenario('pants',new Map([['Light Leather',35],['Cured Light Hide',148]]),1);`,context);
  const result=document.querySelector('#calculator-results');
  assert.equal(find(result,e=>e.className==='other-purchase-options'),undefined);
  assert.match(text(result),/Unverified bargain targets are hidden/);
});

test('the cloak shows one actual result instead of four competing route profits',()=>{
  const {document,context}=page();
  vm.runInContext(`plannerRecipes.push(
    {recipeId:'medium',name:'Medium Leather',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:50,materials:[['Light Leather',4]]},
    {recipeId:'heavy',name:'Heavy Leather',profession:'Leatherworking',unitsPerCraft:1,vendorCopper:150,materials:[['Medium Leather',5]]},
    {recipeId:'cloak',name:"Hillman's Cloak",profession:'Leatherworking',unitsPerCraft:1,vendorCopper:1027,materials:[['Heavy Leather',5],['Fine Thread',2]]});
    auctionQuotes['Heavy Leather']={auctionCopper:165,status:'available',quantity:100};auctionQuotes['Medium Leather']={auctionCopper:79,status:'available',quantity:100};selectRecipe('cloak');`,context);
  const detail=document.querySelector('#recipe-detail');
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Profit per craft 2c/);
  assert.match(text(find(detail,e=>e.className==='current-ingredients')),/5 × Heavy Leather.*1s 65c/);
  assert.equal(find(detail,e=>e.className==='material-route-comparison'),undefined);
  assert.equal(find(detail,e=>e.tag==='button' && e.textContent==='Craft Heavy Leather').disabled,true);
});

test('route controls are collapsed and the ingredient table contains actual prices only',()=>{
  const {document,context}=page(savedFixturePlans());const detail=document.querySelector('#recipe-detail');
  const routes=find(detail,e=>e.className==='recipe-route-details');
  assert.equal(routes.tag,'details');assert.equal(Boolean(routes.open),false);
  assert.match(text(routes),/Maximum buy price for this recipe: 35c each/);
  const ingredients=find(detail,e=>e.className==='current-ingredients');
  assert.match(text(ingredients),/10 × Light Leather.*44c.*4s 40c/);assert.doesNotMatch(text(ingredients),/35c|Plan price|target/);
  assert.equal(findAll(detail,e=>e.className?.split(' ').includes('recipe-profit-result')).length,1);
  routes.open=true;
  find(routes,e=>e.tag==='button' && e.textContent==='Craft Light Leather').listeners.click();
  let updated=find(detail,e=>e.className==='recipe-route-details');
  assert.equal(updated.open,true);
  assert.match(text(find(detail,e=>e.className==='current-ingredients')),/30 × Ruined Leather Scraps/);
  find(updated,e=>e.tag==='button' && e.textContent==='Buy Light Leather ready-made').listeners.click();
  updated=find(detail,e=>e.className==='recipe-route-details');assert.equal(updated.open,true);
  updated.open=false;vm.runInContext('renderPlanner()',context);
  assert.equal(find(detail,e=>e.className==='recipe-route-details').open,false);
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
  // Fixed 1c examples exercise legacy/custom plans independently of live policy.
  const source=JSON.parse(fs.readFileSync(path.join(__dirname,'../professions/recipe-profit-plans.json'),'utf8'));
  const maxima={pants:{'Light Leather':35,'Cured Light Hide':148,'Fine Thread':100},hide:{'Light Hide':59,Salt:50},leather:{'Ruined Leather Scraps':4}};
  const recipes=Object.fromEntries([['pants','light-leather-pants'],['hide','cured-light-hide'],['leather','light-leather']].map(([id,slug])=>{
    const plan=structuredClone(source.recipes[`leatherworking:${slug}`]);
    return [id,{...plan,minimumProfitCopper:1,status:'ready',maximumBuyCopper:maxima[id]}];
  }));
  return {schemaVersion:1,unit:'copper-per-item',recipes};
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

test('Recipes keeps saved limits in its route settings but only displays actual AH profit',()=>{
  const {document,context}=page(savedFixturePlans());const detail=document.querySelector('#recipe-detail');
  const controls=()=>find(detail,e=>e.className==='route-control');
  assert.match(text(controls()),/Maximum buy price for this recipe: 35c each · Cost to craft: 27c each/);
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Loss per craft 1s 61c.*Ingredients cost 7s 60c/);
  assert.doesNotMatch(text(detail),/Plan profit|Example profit|Plan ingredient total/);
  vm.runInContext(`applyAuctionPrices({materials:{'Light Leather':{auctionCopper:1,status:'available',quantity:1000},'Cured Light Hide':{auctionCopper:1,status:'available',quantity:1000},'Fine Thread':{vendorCopper:100},Salt:{vendorCopper:50}}},'live')`,context);
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Profit per craft 4s 88c.*Ingredients cost 1s 11c/);
  assert.match(text(controls()),/Maximum buy price for this recipe: 35c each/);
  find(detail,e=>e.tag==='button' && e.textContent==='Try your own purchase prices').listeners.click();
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 1c/);
});

test('Recipes shows actual crafting cost while the Calculator retains its separate planned prices',()=>{
  const {document,context}=page(savedFixturePlans());const detail=document.querySelector('#recipe-detail');
  find(detail,e=>e.tag==='button' && e.textContent==='Craft Light Leather').listeners.click();
  assert.match(text(find(detail,e=>e.className==='current-ingredients')),/30 × Ruined Leather Scraps/);
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Loss per craft 21c.*Ingredients cost 6s 20c/);
  assert.doesNotMatch(text(detail),/81c/);
  find(detail,e=>e.tag==='button' && e.textContent==='Try your own purchase prices').listeners.click();
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 81c/);
  vm.runInContext("selectRecipe('leather');selectRecipe('pants')",context);
  assert.match(text(find(detail,e=>e.className==='current-ingredients')),/10 × Light Leather/);
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Loss per craft 1s 61c/);
  find(detail,e=>e.tag==='button' && e.textContent==='Try your own purchase prices').listeners.click();
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 1c/);
});

test('saved target changes stay in Calculator while Recipes and Materials report actual AH results',()=>{
  const plans=savedFixturePlans();plans.recipes.pants.minimumProfitCopper=2;
  plans.recipes.pants.buyPricesCopper['Cured Light Hide']=147;plans.recipes.pants.maximumBuyCopper['Cured Light Hide']=147;
  const {document,context}=page(plans);const detail=document.querySelector('#recipe-detail');
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Loss per craft 1s 61c/);
  vm.runInContext("selectedMaterial='Cured Light Hide';renderMaterials()",context);
  const card=find(document.querySelector('#material-detail'),e=>e.className==='material-recipe-card' && e.children[0].textContent==='Light Leather Pants');
  assert.match(text(card),/Loss per craft 1s 61c.*Ingredients cost 7s 60c/);
  assert.match(text(card),/Conditional buy limit: 58c each/);
  assert.doesNotMatch(text(card),/1s 47c|other plan prices|Profit 2c/);
  find(card,e=>e.tag==='button').listeners.click();
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Loss per craft 1s 61c/);
  find(detail,e=>e.tag==='button' && e.textContent==='Try your own purchase prices').listeners.click();
  assert.equal(document.querySelector('#calculator-min-profit').value,'2');
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 2c/);
});

test('Dusky material cards use quoted Shadow Oil costs instead of a saved 1c profit example',()=>{
  const catalog=vm.createContext({});
  for (const file of ['known-recipes-data.js','auction-prices.js']) vm.runInContext(fs.readFileSync(path.join(__dirname,'../professions',file),'utf8'),catalog);
  const recipe=JSON.parse(vm.runInContext("JSON.stringify(knownRecipes.find(recipe=>recipe.name==='Dusky Leather Armor'))",catalog));
  const snapshot=JSON.parse(vm.runInContext('JSON.stringify(auctionPriceSnapshot)',catalog));
  snapshot.materials['Heavy Leather'].auctionCopper=231;
  const plans=savedFixturePlans();
  plans.recipes[recipe.recipeId]=JSON.parse(fs.readFileSync(path.join(__dirname,'../professions/recipe-profit-plans.json'),'utf8')).recipes[recipe.recipeId];
  const {document,context}=page(plans);context.dusky=recipe;context.snapshot=snapshot;
  vm.runInContext("plannerRecipes.push({...dusky,profession:'Leatherworking'});selectedMaterial='Heavy Leather';applyAuctionPrices(snapshot,'saved')",context);
  const card=()=>find(document.querySelector('#material-detail'),e=>e.className==='material-recipe-card' && e.children[0].textContent==='Dusky Leather Armor');
  assert.match(text(card()),/Loss per craft 21s 50c.*Not profitable at these quotes/);
  assert.match(text(card()),/Ingredients cost 59s 10c/);
  assert.match(text(card()),/10 × Heavy Leather.*2s 31c.*1 × Shadow Oil.*34s/);
  assert.match(text(card()),/Conditional buy limit: 15c each/);
  assert.doesNotMatch(text(card()),/3s 23c|3s 29c|Profit 1c per craft/);
  vm.runInContext("auctionQuotes['Shadow Oil'].auctionCopper=100;renderMaterials()",context);
  assert.match(text(card()),/Profit per craft 11s 50c.*Profitable at these quotes/);
  assert.match(text(card()),/Conditional buy limit: 3s 45c each/);
  vm.runInContext("auctionQuotes['Shadow Oil'].quantity=0;renderMaterials()",context);
  assert.match(text(card()),/Profit per craft Unknown.*Missing purchase quotes: Shadow Oil/);
  assert.match(text(card()),/Buy limit unavailable/);
  assert.doesNotMatch(text(card()),/Conditional buy limit|Profitable at these quotes/);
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
  assert.match(text(route()),/Maximum buy price for this recipe: 1s 59c each · Cost to craft: 3s 95c each/);
  assert.equal(find(route(),e=>e.tag==='button' && e.textContent==='Craft Heavy Leather').disabled,true);
  vm.runInContext(`auctionQuotes['Medium Leather']={auctionCopper:1,status:'available',quantity:1000};renderRecipes()`,context);
  assert.match(text(route()),/Cost to craft: 3s 95c each/);
  assert.equal(find(route(),e=>e.tag==='button' && e.textContent==='Craft Heavy Leather').disabled,true);
  find(detail,e=>e.tag==='button' && e.textContent==='Try your own purchase prices').listeners.click();
  const calculator=document.querySelector('#calculator-route');
  assert.match(text(calculator),/Maximum buy price for this recipe: 1s 59c each · Cost to craft: 3s 95c each/);
  assert.equal(find(calculator,e=>e.tag==='button' && e.textContent==='Craft Heavy Leather').disabled,true);
});

test('the single actual result and profitable-only filter change with the market, not the saved plan',()=>{
  const {document,context}=page(savedFixturePlans());const detail=document.querySelector('#recipe-detail');
  const result=()=>find(detail,e=>e.className==='current-quote-panel');
  assert.match(text(result()),/Loss per craft 1s 61c/);
  const only=document.querySelector('#recipe-available-only');only.checked=true;only.listeners.change();
  assert.doesNotMatch(text(document.querySelector('#recipe-list')),/Light Leather Pants/);
  vm.runInContext(`applyAuctionPrices({materials:{'Light Leather':{auctionCopper:30,status:'available',quantity:100},'Cured Light Hide':{auctionCopper:100,status:'available',quantity:100},'Fine Thread':{vendorCopper:100},Salt:{vendorCopper:50}}},'live')`,context);
  assert.match(text(result()),/Profit per craft 99c.*Ingredients cost 5s/);
  assert.match(text(document.querySelector('#recipe-list')),/Light Leather Pants.*99c profit at quotes/);
  vm.runInContext("delete auctionQuotes['Light Leather'];renderPlanner()",context);
  assert.match(text(result()),/Profit per craft Unknown.*Missing purchase quotes: Light Leather/);
  assert.doesNotMatch(text(document.querySelector('#recipe-list')),/Light Leather Pants/);
  assert.doesNotMatch(text(detail),/Plan profit|Example profit/);
});

test('hypothetical prices cannot introduce another final profit or change the Recipes filter',()=>{
  const {document,context}=page(savedFixturePlans());
  vm.runInContext("openCalculatorPriceScenario('pants',new Map([['Light Leather',1],['Cured Light Hide',1]]),1)",context);
  assert.match(document.querySelector('#calculator-status').textContent,/This craft earns 4s 88c/);
  find(document.querySelector('#calculator-results'),e=>e.tag==='button' && e.textContent==='Open recipe at current AH quotes').listeners.click();
  const detail=document.querySelector('#recipe-detail');
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Loss per craft 1s 61c/);
  assert.doesNotMatch(text(detail),/4s 88c|hypothetical purchase prices|Plan profit|Example profit/);
  assert.equal(findAll(detail,e=>e.className?.split(' ').includes('recipe-profit-result')).length,1);
  const only=document.querySelector('#recipe-available-only');only.checked=true;only.listeners.change();
  assert.doesNotMatch(text(document.querySelector('#recipe-list')),/Light Leather Pants/);
});

test('Mystic Heavy Armor Kit can be priced through AH sale without inventing vendor profit',()=>{
  const catalog=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(__dirname,'../professions/known-recipes-data.js'),'utf8'),catalog);
  const added=JSON.parse(vm.runInContext("JSON.stringify(knownRecipes.find(recipe=>recipe.recipeId==='leatherworking:mystic-heavy-armor-kit'))",catalog));
  const saved=savedFixturePlans();saved.recipes[added.recipeId]=JSON.parse(fs.readFileSync(path.join(__dirname,'../professions/recipe-profit-plans.json'),'utf8')).recipes[added.recipeId];
  const {document,context}=page(saved);context.added=added;
  vm.runInContext(`plannerRecipes.push({...added,profession:'Leatherworking'});
    for(const [name,price]of [['Heavy Armor Kit',650],['Soul Dust',569],['Lesser Mana Potion',40],['Mystic Heavy Armor Kit',1900]])
      auctionQuotes[name]={auctionCopper:price,status:'available',quantity:100};
    selectRecipe(added.recipeId);`,context);
  const detail=document.querySelector('#recipe-detail');
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Profit per craft Unknown.*sale price is unavailable/);
  const sale=find(detail,e=>e.tag==='select' && e.attributes['aria-label']==='Sell the finished item to');sale.value='auction';sale.listeners.change();
  assert.match(text(find(detail,e=>e.className==='current-quote-panel')),/Loss per craft 63c.*AH sale proceeds 19s.*Ingredients cost 18s 68c.*Selling fee 95c/);
  assert.equal(findAll(detail,e=>e.className?.split(' ').includes('recipe-profit-result')).length,1);
  find(detail,e=>e.tag==='button' && e.textContent==='Try your own purchase prices').listeners.click();
  assert.match(document.querySelector('#calculator-plan-status').textContent,/AH purchase limits use the selected AH sale price/);
  document.querySelector('#calculator-use-quotes').listeners.click();
  assert.match(document.querySelector('#calculator-status').textContent,/exceed the purchase budget by 64c/);
  assert.match(text(document.querySelector('#calculator-results')),/Profit at your set prices −63c/);
});

test('impossible purchase profit gets a prominent warning in Recipes and Calculator, scoped to the sale and route',()=>{
  const {document,context}=page();
  vm.runInContext(`
    plannerRecipes.push({recipeId:'fish',name:'Cooked Fish',profession:'Cooking',unitsPerCraft:1,vendorCopper:8,
      materials:[['Raw Fish',1],['Spices',1]]});
    auctionQuotes.Spices={vendorCopper:160};
    auctionQuotes['Raw Fish']={auctionCopper:48,quantity:10,status:'available'};
    selectedRecipe='fish';saleDestination='vendor';renderRecipes();
    openPriceCalculator('fish');`,context);
  const warning=container=>find(container,e=>e.className==='recipe-profit-warning');
  const detail=document.querySelector('#recipe-detail');
  const output=document.querySelector('#calculator-results');
  assert.match(text(warning(detail)),/NO PROFITABLE PURCHASE — VENDOR SALE.*1s 60c.*8c.*Even free/);
  assert.match(text(warning(output)),/Even free other ingredients cannot leave a profit/);
  assert.equal(warning(output).attributes.role,'note');
  // A manual AH scenario can support profit even though the vendor sale cannot.
  vm.runInContext(`calculatorState.destination='auction';calculatorState.salePrice=500;renderCalculatorResult();`,context);
  assert.equal(warning(output),undefined);
  // A normal loss at AH ingredient quotes is not an impossible purchase plan.
  vm.runInContext(`plannerRecipes.find(r=>r.recipeId==='fish').vendorCopper=200;saleDestination='vendor';renderRecipes();`,context);
  assert.equal(warning(detail),undefined);
  assert.match(text(detail),/Loss per craft 8c/);
  // Switching to a conversion route must use that route's fixed supplies.
  vm.runInContext(`plannerRecipes.push({recipeId:'spice',name:'Spices',profession:'Cooking',unitsPerCraft:1,vendorCopper:1,
    materials:[['Expensive Supply',1]]});auctionQuotes['Expensive Supply']={vendorCopper:300};
    ingredientChoices={Spices:'craft'};renderRecipes();`,context);
  assert.match(text(warning(detail)),/3s.*2s.*Even free/);
});

test('no-paid-plan recipes are absent from both lists and cannot remain selected',()=>{
  const plans=savedFixturePlans();
  plans.recipes.hide.status='no-paid-plan';
  const {document,context}=page(plans);
  vm.runInContext(`selectedRecipe='hide';calculatorState.recipeId='hide';renderPlanner();renderCalculatorRecipePicker();`,context);
  const recipes=document.querySelector('#recipe-list');
  const picker=document.querySelector('#calculator-recipe-results');
  assert.doesNotMatch(text(recipes),/Cured Light Hide/);
  assert.doesNotMatch(text(picker),/Cured Light Hide/);
  assert.notEqual(vm.runInContext('selectedRecipe',context),'hide');
  assert.notEqual(vm.runInContext('calculatorState.recipeId',context),'hide');
  assert.equal(vm.runInContext("plannerRecipes.some(r=>r.recipeId==='hide')",context),true);
  // A currently losing recipe and an AH-only recipe remain available.
  assert.match(text(recipes),/Light Leather Pants/);
  vm.runInContext(`recipeProfitPlans.recipes.leather.status='no-vendor-sale';renderPlanner();renderCalculatorRecipePicker();`,context);
  assert.match(text(recipes),/Light Leather/);
  assert.match(text(picker),/Light Leather/);
  document.querySelector('#recipe-search').value='Cured Light Hide';
  document.querySelector('#recipe-search').listeners.input();
  assert.match(text(recipes),/No recipes match/);
  document.querySelector('#calculator-recipe-search').value='Cured Light Hide';
  document.querySelector('#calculator-recipe-search').listeners.input();
  assert.match(text(picker),/No recipes match/);
});

test('Materials inventory shares quantities across selections and exposes purchases and leftovers',()=>{
  const {document,context}=page();
  vm.runInContext(`selectedMaterial='Light Leather';renderMaterials()`,context);
  const panel=()=>find(document.querySelector('#material-detail'),e=>e.className==='inventory-guide');
  const qty=find(panel(),e=>e.attributes['aria-label']==='Owned Light Leather');
  qty.value='20';qty.listeners.input();
  const add=find(panel(),e=>e.attributes['aria-label']==='Add owned material');add.value='Cured Light Hide';add.listeners.change();
  const hides=find(panel(),e=>e.attributes['aria-label']==='Owned Cured Light Hide');hides.value='2';hides.listeners.input();
  assert.match(text(panel()),/No craft fits your inventory/);
  const mode=find(panel(),e=>e.attributes['aria-label']==='Inventory purchase mode');mode.value='buy';mode.listeners.change();
  assert.match(text(panel()),/2 × Light Leather Pants.*Extra purchases 2s.*Buy: 2 × Fine Thread \(2s\).*Left over: Nothing/);
  vm.runInContext(`selectedMaterial='Cured Light Hide';renderMaterials()`,context);
  assert.equal(find(panel(),e=>e.attributes['aria-label']==='Owned Light Leather').value,'20');
  assert.equal(find(panel(),e=>e.attributes['aria-label']==='Owned Cured Light Hide').value,'2');
  const invalid=find(panel(),e=>e.attributes['aria-label']==='Owned Light Leather');invalid.value='1.5';invalid.listeners.input();
  assert.equal(invalid.attributes['aria-invalid'],'true');
  find(panel(),e=>e.tag==='button'&&e.textContent==='Clear inventory').listeners.click();
  assert.match(text(panel()),/Enter how many Cured Light Hide you own/);
});

test('inventory explains auction proceeds versus three pants after salt and thread purchases',()=>{
  const {document,context}=page();
  vm.runInContext(`
    selectedMaterial='Light Hide';
    gatheredInventory={'Light Hide':3,'Light Leather':30};inventoryAllowPurchases=true;
    auctionQuotes['Light Hide'].auctionCopper=88;
    auctionQuotes['Light Leather'].auctionCopper=60;
    auctionQuotes['Cured Light Hide'].auctionCopper=133;
    renderMaterials();`,context);
  const panel=find(document.querySelector('#material-detail'),e=>e.className==='inventory-guide');
  assert.match(text(panel),/Auction materials · gold after 5% fee 19s 61c/);
  assert.match(text(panel),/30 × Light Leather → Auction House: 17s 10c after fee/);
  assert.match(text(panel),/Auction your materials: keep 19s 61c/);
  assert.match(text(panel),/Gathered materials have resale value/);
  const pants=find(panel,e=>e.className==='inventory-plan'&&text(e).includes('3 × Light Leather Pants'));
  assert.ok(pants);
  assert.match(text(pants),/Selling materials earns 6s 14c more/);
  assert.match(text(pants),/Option 1 — sell the materials: keep 19s 61c after fees/);
  assert.match(text(pants),/Option 2 — craft and vendor: keep 13s 47c after purchases/);
  assert.match(text(pants),/Buy: 3 × Salt \(1s 50c\), 3 × Fine Thread \(3s\)/);
});


test('time recommendations include intermediate batches and preserve custom targets through quote updates',()=>{
  const plans=savedFixturePlans();plans.minimumProfitPolicy={floorCopper:15,copperPerCastingMinute:150};
  for (const plan of Object.values(plans.recipes)) plan.minimumProfitCopper=15;
  plans.recipes.pants.status='below-profit-target';
  const {document,context}=page(plans);
  assert.equal(document.querySelector('#calculator-min-profit').value,'15');
  assert.match(text(document.querySelector('#calculator-results')),/Recommended minimum: 15c for 5.125 seconds/);
  assert.match(document.querySelector('#calculator-plan-status').textContent,/above the budget/);
  vm.runInContext("calculatorState.choices.set('pants',{'Light Leather':'craft','Cured Light Hide':'craft'});renderPriceCalculator()",context);
  assert.equal(document.querySelector('#calculator-min-profit').value,'154');
  assert.match(text(document.querySelector('#calculator-results')),/1s 54c for 61.5 seconds/);
  const input=document.querySelector('#calculator-min-profit');input.value='20';input.listeners.input();
  vm.runInContext('renderPriceCalculator()',context);
  assert.equal(input.value,'20');
  const restore=find(document.querySelector('#calculator-results'),e=>e.tag==='button' && e.textContent==='Use recommended minimum');
  restore.listeners.click();assert.equal(input.value,'154');
  vm.runInContext("calculatorState.choices.set('pants',{});renderPriceCalculator()",context);
  assert.equal(input.value,'15');
});

test('an unknown intermediate time retains the chosen minimum instead of inventing a complete route rate',()=>{
  const plans=savedFixturePlans();plans.minimumProfitPolicy={floorCopper:15,copperPerCastingMinute:150};
  plans.recipes.pants.minimumProfitCopper=15;delete plans.recipes.hide.craftTimeSeconds;
  const {document,context}=page(plans);
  vm.runInContext("calculatorState.choices.set('pants',{'Cured Light Hide':'craft'});renderPriceCalculator()",context);
  assert.equal(document.querySelector('#calculator-min-profit').value,'15');
  assert.match(text(document.querySelector('#calculator-results')),/crafting time is missing for Cured Light Hide/);
});

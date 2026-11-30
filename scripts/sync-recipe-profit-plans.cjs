const fs=require('node:fs');
const path=require('node:path');

function syncRecipeProfitPlans(directory=path.join(__dirname,'../professions')) {
  const source=JSON.parse(fs.readFileSync(path.join(directory,'recipe-profit-plans.json'),'utf8'));
  const serialized=JSON.stringify(source).replace(/</g,'\\u003c');
  const filename=path.join(directory,'index.html');
  const html=fs.readFileSync(filename,'utf8');
  const marker=/<script id="saved-recipe-profit-plans" type="application\/json" data-generated-from="recipe-profit-plans\.json">[\s\S]*?<\/script>/g;
  const matches=html.match(marker);
  if (matches?.length!==1) throw new Error('Missing or duplicate saved profit-plan fallback');
  const updated=html.replace(marker,()=>`<script id="saved-recipe-profit-plans" type="application/json" data-generated-from="recipe-profit-plans.json">${serialized}</script>`);
  if (updated!==html) fs.writeFileSync(filename,updated);
}
if (require.main===module) syncRecipeProfitPlans();
module.exports={syncRecipeProfitPlans};

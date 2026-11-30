# Crafting Profit

Open [Crafting Profit](index.html) to compare current purchase quotes with a complete buying plan that leaves at least 1 copper profit.

## Recipes

The Recipes tab answers **what is profitable at current AH quotes, and by how much?** Its leading recommendation, ingredient-cost/profit panel, recipe-list figures, and profitable-only filter always use actual purchase quotes for the selected ingredient route, including vendor supplies and selling fees. A saved plan that would make 1c does not make a currently losing recipe appear profitable. Missing quotes leave current profit unknown. The recommendation can link to another currently profitable recipe within the same profession, with its per-craft profit.

Choose a recipe, a sale destination, and an ingredient route. The three top figures are the sale proceeds, selling fee, and maximum total ingredient spend. **Purchase budget = sale proceeds − selling fee − 1c.** A vendor sale has no AH fee. An AH sale uses a 5% cut on the whole output sale and needs an output quote; otherwise its sale price and budget stay unknown.

**At current purchase quotes** prices the exact chosen ingredients using their AH snapshot minimums or curated vendor purchase prices. This is the primary result; saved buy targets are shown separately below. Missing quotes stay unknown. No gathered or hypothetical inventory cost is substituted.

The separate **Buying plan** loads the selected recipe’s saved purchase assumptions from [recipe-profit-plans.json](recipe-profit-plans.json). Its plan prices and total use the same calculation as Price Calculator. Actual AH observations remain in the separate current-quote panel and quote column; they do not define or cap the profitable buy limits.

For example, Light Leather Pants pays 599c. Its saved plan buys 10 Light Leather at 35c, 1 Cured Light Hide at 148c and 1 Fine Thread at 100c, spending 598c and keeping 1c profit. The default route buys the direct ingredients, matching the saved plan. Choosing Craft uses that recipe’s fixed raw-input assumptions and whole intermediate batches. For the pants plan, 3 scraps at 9c make each leather for 27c, below its 35c limit.

Every craftable ingredient has independent Buy and Craft buttons. Recipes and Price Calculator call the same profit-limit function: **Craft is disabled only when its cost exceeds the maximum price that recipe can afford for the material**, after its other purchases and desired profit are covered. The row shows both numbers. AH quote changes do not alter those planned limits. **Try your own purchase prices** copies the exact Recipes route, plan assumptions and minimum profit into the calculator.

## Materials

The Materials view lists purchase quotes and the known recipes using each material, including indirect uses. Opening a raw material such as Ruined Leather Scraps forces the conversions needed to reach that material, so its price limit is shown even when the default route would buy Light Leather. Each recipe card uses the corresponding saved recipe plan and conditional purchase limit. **Open buying plan** takes you to that exact recipe and ingredient route, preserving the material as a purchased input so its target matches the card.

For a material you know how to craft, **Open craft-and-sell plan** opens its recipe with an AH sale selected. This uses the actual quoted ingredient costs and a 5% AH selling cut. Refunded deposits are not an expense; lost deposits and relisting costs are excluded.

Recipes and Materials have no manual price forms, global profitable material prices, or inferred historical inventory costs. Trial prices belong in the separate Price Calculator.

## Quotes and data

[known-recipes-data.js](known-recipes-data.js) is the recipe source of truth. To add a known recipe, use [add-crafting-recipe](../.claude/skills/add-crafting-recipe/SKILL.md). Ingredient item IDs and curated vendor prices are in [auction-materials.json](auction-materials.json).

The page fetches [Auction House’s US Normal Horde market](https://auctionhouse.tk.gg/api/m/us-2-114) when opened. Minimum listings are snapshot observations, not guaranteed purchase prices or quantities at the minimum. The status shows the scan time. A failed refresh uses older browser-cached or bundled quotes and labels the fallback. Output AH prices are available only for items included in the mappings; unsupported output prices stay unknown.

To refresh the offline [auction-prices.js](auction-prices.js) and [auction-prices.csv](auction-prices.csv) snapshot, use [refresh-auction-prices](../.claude/skills/refresh-auction-prices/SKILL.md), or `npm run prices:refresh`. Newly introduced ingredients need verified item IDs in the mapping file.

## Saved recipe profit plans

[recipe-profit-plans.json](recipe-profit-plans.json) is the single saved data source for recipe-specific plans. Both Recipes and Price Calculator load it through [profit-plan-loader.js](profit-plan-loader.js), which contains loading and validation code, not a second price list. The page fetches this JSON when served over HTTP. Direct-file visits and failed network requests use a generated copy embedded in the HTML, containing the same saved plans. No server is required to use the saved plans in either tab.

Each recipe records `minimumProfitCopper`, `buyPricesCopper` (one jointly profitable purchase plan), `maximumBuyCopper` (conditional per-material limits with the other plan prices held fixed), and `craftInputPricesCopper` (separate fixed purchase-cost assumptions for evaluating conversions). Craft assumptions were migrated from the previous dated reference values; Light Leather Pants uses the discussed 9c scrap assumption. They can differ between recipe scenarios and are not current AH quotes or profitable buy limits. Plans without a supported vendor sale or enough budget are explicitly marked; missing values stay `null`.

Light Leather Pants has 35c Light Leather, 148c Cured Light Hide and 100c Fine Thread: `10 × 35 + 148 + 100 = 598c`, leaving 1c from its 599c vendor payout. Its saved Light Leather buy limit is therefore 35c. The input assumptions and limits are validated together when loaded, so editing a saved price requires updating its affected limits in the JSON. After editing, run `npm run plans:sync` to update the embedded fallback; `npm start` does this automatically. **Load saved plan** restores the selected recipe’s defaults. Calculator edits are trials retained during the page session; edit the JSON to change the durable plan. Live AH updates do not modify saved plans or limits.

## Implementation and verification

The live page uses [planner-core.js](planner-core.js) for a shared price projection and [planner-ui.js](planner-ui.js) for both views. [recipe-buying-plan.js](recipe-buying-plan.js) builds complete ingredient targets and routes. [auction-client.js](auction-client.js) handles live quotes and fallback caching. The older UI modules are not loaded by the redesigned page; their existing regression coverage uses a legacy markup fixture.

Run `npm test` for the data, quote, core calculation, UI, and existing regression checks. The new UI is additionally checked in a real browser at desktop and mobile widths.

## Ready-made ingredients and buying alternatives

Recipes with intermediate inputs offer explicit **Craft [ingredient]** and **Buy [ingredient] ready-made** buttons. Choosing the ready-made route purchases that item directly and removes its raw ingredients from the budget. For pants, buying cured hide means no separate Salt or Light Hide purchase: 100c Fine Thread leaves 498c for 10 Light Leather plus 1 Cured Light Hide.

**What price should I look for?** solves a separate buy limit for every AH ingredient while holding all other purchases at the saved plan’s prices. Every alternative lists those other prices, the combined spend, and final profit. Limits from different alternatives must not be combined. Missing other quotes stay unknown; if no positive purchase price can leave 1c profit, the option says so. Materials cards show the same conditional limits and open the matching recipe route.

For pants, choosing **Craft Light Leather** requires 30 Ruined Leather Scraps for 10 leather. Cured Light Hide can independently remain a ready-made purchase. At 220c cured hide and 100c thread, the 598c purchase budget leaves 278c for all 30 scraps: buy scraps at 9c each or less, giving at least 9c vendor profit. No Salt or raw Light Hide is charged in that route. Crafting the hide instead replaces that ready-made purchase with its own inputs, and every purchased raw material gets a new conditional buy limit.

## Price Calculator

Use the searchable recipe picker in the **Price Calculator** tab: type part of a name, optionally filter by profession, and select a result (or press Enter). Escape closes the picker. Choose a recipe there, or select **Try your own purchase prices** from a recipe to copy its ingredient route. Buy/Craft choices remain independent for all known intermediate inputs, including scraps-to-leather conversions. Calculator Craft buttons use the selected recipe’s saved plan and your trial edits. The other ingredient costs come from the same entered or completed prices shown in the calculator’s purchase plan. An ingredient absent from the current route can use another fixed price assumption from that recipe’s plan. The material’s maximum buy price is `(sale proceeds after fees − desired profit − other ingredient costs) / material quantity`, rounded down to whole copper. The row shows **Maximum buy price for this recipe** and **Cost to craft**. If another ingredient cannot be priced, the row names it. Raw inputs are never assigned cheaper targets to make crafting fit. Craft is blocked only when its cost exceeds that recipe-specific maximum profitable buy price. The target material’s own AH quote or entered purchase price does not cap this limit. Equal costs remain enabled; missing assumptions remain unknown. Enter known AH purchase prices per item in copper; leave prices to solve blank. Fixed vendor supplies are reserved automatically. Set the minimum profit per craft (1c by default). AH selling includes the 5% fee; when the output quote is unavailable, you can enter a proposed AH sale price per output item.

One blank price produces its highest whole-copper buy price for the desired profit. Multiple blanks share the remaining purchase budget and get one complete example; independent maximums are never combined. All filled prices show the resulting profit directly. Over-budget or invalid entries are labeled and cannot appear as a profitable plan. **Use AH quotes** fills available ingredient prices; **Clear my prices** restores blank AH inputs.

**Compare these prices in Recipes** opens a clearly labelled hypothetical comparison below the live result. It never replaces the Recipes AH profit, changes the profitable-only filter, or overwrites the saved plan.

Trial inputs are isolated from quotes and other views, are preserved during live quote updates and route changes in this page session, and reset when the page reloads. Each recipe has its own trial purchase prices; a proposed output sale price is cleared when changing recipes.

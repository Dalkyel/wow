# Crafting Profit

Open [Crafting Profit](index.html) to compare current purchase quotes with a complete buying plan that leaves at least 1 copper profit.

Read [Orken’s Auction House Guide](auction-house.html) for practical buying, selling, fees, deposits and market habits. [Research notes](AUCTION_RESEARCH.md) preserve source details and version limits.

## Recipes

Recipes shows one final **Profit per craft** or **Loss per craft**, using the currently loaded AH purchase quotes for the selected ingredient route. Sale proceeds, ingredient cost and selling fee explain that result; an ingredient table shows quantities, unit quotes and costs. A missing quote produces **Unknown**, never an assumed profit. The recipe list shows both vendor and AH profits, including the 5% AH fee, and sorts by the higher profit per craft. The profitable-only filter includes recipes profitable at either destination. Missing profits sort last; ties sort by name. Selecting a recipe opens its more profitable sale destination (vendor on a tie). AH profit assumes a sale at the output quote and excludes lost deposits and relisting costs.

There are no saved-plan profits, hypothetical purchase alternatives or calculator comparisons in the recipe detail. The selected recipe has only one final profit figure. A more profitable recipe can be linked by name without displaying a competing profit amount. **Change ingredient route** and **Crafting steps** are collapsed by default.

The ingredient-route settings retain the same saved buy-limit rules as Price Calculator: Craft is blocked only when its cost exceeds that recipe’s maximum profitable buy price, with the same other-ingredient assumptions. These are planning rules, while the result above always uses actual quotes for the chosen route. **Try your own purchase prices** opens the Calculator with that recipe’s route and saved plan, where all hypothetical limits and profits can be explored.

## Materials

**Found in game: auction or craft for vendor?** compares gathered inventory separately from buying plans. The default assumes only the selected material was found; other inputs are purchased from the vendor or AH at current quotes. For each known vendor recipe, it compares the vendor payout against auction proceeds from the same whole-craft ingredient basket after the 5% selling fee. Other inputs retain their auction opportunity value, even when vendor supplies are available; a vendor purchase price is never treated as an auction sale price. The alternate assumption owns every ingredient with no purchases, to evaluate the basket after gathering the rest.

Recipe comparisons include intermediate conversions needed to use the selected material and output quantities. Other ingredients stay ready-made and must already be owned in the all-owned mode. Expand a comparison for quantities and crafting steps. The recommendation ranks positive extra proceeds per selected material consumed, rather than total payout per craft. Missing listings remain unknown and make the recommendation explicitly partial. No inventory quantities are tracked: you must have enough of the listed basket. Intermediate leftovers receive no sale credit. Gathering time and lost auction deposits are excluded; AH proceeds assume successful sales at snapshot prices, with fees rounded per ingredient stack.

The Materials view lists purchase quotes and the known recipes using each material, including indirect uses. Opening a raw material such as Ruined Leather Scraps forces the conversions needed to reach that material, even when the default route would buy Light Leather. Each recipe card shows its actual profit or loss and full ingredient breakdown at the loaded quotes and fixed vendor prices. Conditional buy limits hold the other ingredients at their quoted prices; they are price ceilings, not AH offers. Missing quotes leave profit unknown. Saved hypothetical purchase prices stay in Price Calculator. **Open buying plan** takes you to that exact recipe and ingredient route, preserving the material as a purchased input so its costs match the card.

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

Open **Change ingredient route** in Recipes to choose **Craft [ingredient]** or **Buy [ingredient] ready-made**. The ingredient list and single current-price result update to match. Buying cured hide means no separate Salt or raw hide purchase; crafting leather replaces leather purchases with the required whole batches of scraps. Crafting steps are available in their own collapsed detail.

Purchase-price limits, saved profit plans and alternative price scenarios belong in Price Calculator. These limits are conditional on the recipe and the other ingredient assumptions; they are never presented as current AH profit in Recipes.

## Price Calculator

Use the searchable recipe picker in the **Price Calculator** tab: type part of a name, optionally filter by profession, and select a result (or press Enter). Escape closes the picker. Choose a recipe there, or select **Try your own purchase prices** from a recipe to copy its ingredient route. Buy/Craft choices remain independent for all known intermediate inputs, including scraps-to-leather conversions. Calculator Craft buttons use the selected recipe’s saved plan and your trial edits. The other ingredient costs come from the same entered or completed prices shown in the calculator’s purchase plan. An ingredient absent from the current route can use another fixed price assumption from that recipe’s plan. The material’s maximum buy price is `(sale proceeds after fees − desired profit − other ingredient costs) / material quantity`, rounded down to whole copper. The row shows **Maximum buy price for this recipe** and **Cost to craft**. If another ingredient cannot be priced, the row names it. Raw inputs are never assigned cheaper targets to make crafting fit. Craft is blocked only when its cost exceeds that recipe-specific maximum profitable buy price. The target material’s own AH quote or entered purchase price does not cap this limit. Equal costs remain enabled; missing assumptions remain unknown. Enter known AH purchase prices per item in copper; leave prices to solve blank. Fixed vendor supplies are reserved automatically. Set the minimum profit per craft (1c by default). AH selling includes the 5% fee; when the output quote is unavailable, you can enter a proposed AH sale price per output item.

One blank price produces its highest whole-copper buy price for the desired profit. Multiple blanks share the remaining purchase budget and get one complete example; independent maximums are never combined. All filled prices show the resulting profit directly. Over-budget or invalid entries are labeled and cannot appear as a profitable plan. **Use AH quotes** fills available ingredient prices; **Clear my prices** restores blank AH inputs.

**Open recipe at current AH quotes** switches to Recipes and prices the same ingredient route at actual quotes. Hypothetical comparisons remain in the Calculator. **Try this scenario in Calculator** applies a quoted alternative there without adding a second profit result to Recipes.

Trial inputs are isolated from quotes and other views, are preserved during live quote updates and route changes in this page session, and reset when the page reloads. Each recipe has its own trial purchase prices; a proposed output sale price is cleared when changing recipes.

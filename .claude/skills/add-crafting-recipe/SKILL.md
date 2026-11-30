---
name: add-crafting-recipe
description: Add or update a known WoW Forever recipe in Crafting Profit, including its ingredients, item mappings, saved recipe-specific profit plan, and offline fallback.
---

# Add a crafting recipe

## Keep recipe facts, AH quotes, and profit limits separate

- `professions/known-recipes-data.js` is the live recipe catalog. Its ingredient tuples retain shared legacy cost assumptions; Recipes uses loaded AH quotes, not these tuple prices, for current profitability.
- `professions/auction-materials.json` maps purchased items to item IDs and independently verified vendor supply prices. `auction-prices.js` and `auction-prices.csv` are saved market observations. Refreshing these observations does not change profitable purchase limits.
- `professions/recipe-profit-plans.json` stores one profit scenario per recipe. A material's **maximum profitable buy price** belongs to that recipe and its other ingredient assumptions; it is not the current AH price, a historical minimum, or a global profitable price for every recipe.
- Recipes shows one current-quote profit/loss result. Saved and hypothetical profits belong in Price Calculator. Do not reintroduce inventory forms, gathered-cost defaults, competing profit figures, or a shared `material-buy-prices` file into the live view.

## Verify and record the recipe

1. Find the recipe by name or `recipeId` in the appropriate array in `known-recipes-data.js` before adding a duplicate. Verify the WoW Forever recipe's output quantity, ingredients per craft, and vendor **sell** price per output item. The pattern’s sell price is not the crafted output’s vendor payout. Record a supporting `sourceUrl`. Use the user's market parameters for purchase-price observations; the usual market is US Normal Horde.
   Preserve player-observed yield corrections. Strider Stew produces one item per craft based on the player's 51-output batch, despite databases listing two. Distinguish crafting actions, output items, gross vendor proceeds and net profit.
2. Maintain `recipeId`, `name`, `unitsPerCraft`, `vendorCopper`, and `materials` tuples `[name, quantityPerCraft, copperPerUnit]`. Preserve appropriate existing profession metadata, such as Cooking `stockMaterials`. Keep all prices in integer copper; unknown purchase costs are `null`.
   For an existing material, search its other catalog occurrences and retain one consistent tuple price, reconciling changes to a supported source. These common catalog values are distinct from recipe-specific plan prices. Apply owned/gathered costs only in an explicitly requested scenario; they do not make bought materials free in Recipes.
3. Map every newly purchased ingredient to its verified item ID in `auction-materials.json`. Verify vendor **purchase** prices independently; a vendor sell price or generic item `BuyPrice` does not prove vendor availability. Populate a missing saved input quote using the [auction-price refresh process](../refresh-auction-prices/SKILL.md), preserving scan time, quantity, market and unknown/error states. An already verified saved quote does not need an unrelated full-market refresh for a plan-only repair.
   AH output selling additionally needs a supported output-item quote. Do not infer an output quote from the raw ingredient's item ID or price. Confirm explicitly mapped recipe outputs remain included in later quote refreshes as well as the input materials.

## Add or update the saved profit plan

4. Add an entry under the exact `recipeId` in `recipe-profit-plans.json`, or update the existing entry when yield, payout, quantities or scenario assumptions change. A catalog entry without a plan fails the shared loader validation and prevents saved plans from loading.
   Record:
   - `recipeName`, matching the catalog; `destination: "vendor"`; `ingredientRoute: "buy"`.
   - `minimumProfitCopper`, using the user's target or 1c by default.
   - `buyPricesCopper`, containing all direct ingredients, including fixed vendor supplies, as one jointly affordable purchase scenario.
   - `maximumBuyCopper`, containing each ingredient's conditional buy limit while the other plan prices stay fixed. For fixed vendor supplies, retain the known vendor purchase price as expected by the loader.
   - `craftInputPricesCopper`, containing separate, supported purchase-cost assumptions for deeper known conversions, or `{}` when there are none. Use `null` for unknown costs. Never lower these costs automatically to make an alternative route appear profitable.
   - `status: "ready"` only when the scenario can pay for its ingredients and retain the desired profit. Follow existing `no-paid-plan` or `no-vendor-sale` entries when no paid scenario or vendor payout is supported; preserve unknown prices as `null` instead of inventing free inputs.
5. Calculate limits from the recipe, not the market:

   `payout = unitsPerCraft × vendorCopper`

   `maximum unit buy price = floor((payout − minimumProfitCopper − other plan ingredient costs) / quantity needed)`

   Verify the joint plan total leaves at least `minimumProfitCopper`. With multiple materials, the limits are conditional; do not combine independently calculated ceilings with incompatible other-price assumptions. Preserve existing user-selected plans rather than regenerating unrelated recipes. When adding a known intermediate recipe, check dependent recipes' conversion assumptions without changing their saved targets unnecessarily.
6. Run `npm run plans:sync` after every plan edit. This updates the generated JSON embedded in `professions/index.html`, which supports direct-file visits and failed network requests. The standalone JSON remains the source of truth; do not hand-edit the embedded copy or create a duplicate JavaScript data file. `npm start` also syncs, but merely editing the JSON leaves the direct-file fallback stale.

## Verify the complete addition

7. Run:

   ```sh
   node --test tests/known-recipes-data.test.cjs tests/auction-prices.test.cjs tests/recipe-profit-plans.test.cjs
   ```

   These check catalog consistency and unique recipe IDs, ingredient item mappings, every saved plan's profit/limits, and equality of the embedded fallback with the JSON. Broaden checks when implementation changes require them.
8. Check both behaviors: Recipes prices the chosen route at actual quotes and reports a loss or unknown when appropriate; Price Calculator loads the saved purchase limits and desired profit. The **Profitable at current AH prices only** filter hides losing or unknown recipes, even when their hypothetical saved plan is profitable.
   Report the recipe/yield, vendor payout, profitable buy limit and its assumptions, and the profit/loss at the available quote separately. Identify stale or missing quotes instead of describing them as current prices.

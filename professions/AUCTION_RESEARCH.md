# Orken’s auction house research

Checked December 13, 2026. [auction-house.html](auction-house.html) is the guide’s source of truth. It works offline, without JavaScript, and supports printing. Worked prices are invented arithmetic. No price snapshot, recipes, transactions or character history were changed.

## Character context

[Character & Leveling](../leveling/index.html) records level 28 confirmed December 10, and Harpyclaw Short Bow purchased for 2g 28s that day; equipping remains unconfirmed. December 7 observations show Leatherworking 168, Skinning 164, Cooking 225, Fishing 150 and First Aid 161, and 165g 33s 61c. Current balance is unknown. Older Armory data must not override these observations.

The existing 100g riding / 20g essentials reserves are planning recommendations, pending current trainer prices and balance. Experiment budgets are advice. [Planner documentation](README.md) establishes the selected US Normal Horde market and successful-sale 5% model; missing quantity, demand and lost-deposit costs remain limitations.

## Sources and confidence

| Topic | Source | Evidence used |
| --- | --- | --- |
| Market identity and snapshot limits | [Provider data documentation](https://auctionhouse.tk.gg/data/) | `us-2-114` = Horde US Normal; hourly snapshots; minimum unit ask is not an order-wide quote. Inferred sales and especially gear estimates are not exact transaction totals. |
| Minimum deposit, seller mail, patch sensitivity | [Blizzard rolling hotfixes](https://news.blizzard.com/en-us/article/24315281/wow-forever-hotfixes-december-11-2026), [localized November section](https://news.blizzard.com/fr-fr/article/24315281/correctifs-dans-world-of-warcraft-forever-13-novembre-2026) | Primary evidence for 1c deposit minimum and intended 60-minute auction-mail delay. Do not apply seller settlement delay indiscriminately to purchases. December 11 consumable input/supply changes illustrate why old market assumptions expire. |
| Current deposit schedule | [Wowhead deposit report](https://www.wowhead.com/forever/news/auction-house-minimum-deposit-reduced-to-1-copper-in-wow-forever-383917) | Community report: 2/8/24 hours and faction deposits of 5%/20%/60% of vendor value; minimum 1c is not a flat fee. In-game quote takes precedence. |
| Sale cuts and deposits | [ForeverDB economy reference](https://foreverdb.net/guide/making-money) | Community client-data reference: 5% faction / 15% neutral Blackwater cut; neutral deposit base five times faction base; successful deposit refunded, expired/cancelled deposit lost. |
| Interface, faction linkage and ordering | [Community live guide](https://conquestcapped.com/guides/wow-forever/wow-forever-auction-house/) | Commodity quantity purchasing across cheapest offers; individual gear/recipe listings; linked Horde capitals. Newest-first equal-price ordering remains qualified as reported behavior. Commercial services site used only for mechanics, with no endorsement. |
| Addon compatibility | [Auctionator developer project page](https://www.curseforge.com/wow/addons/auctionator) | Forever release 359 dated December 7 at this check. Recommend the Forever flavor and one-item trial; advertised features can vary by game version. |

## Conflicts and limits

- [Hearthproof](https://hearthproof.com/economy/auction-house/) distinguishes its evidence sources, but its 12/24/48-hour duration entry is old beta evidence. Current 2/8/24-hour reporting supersedes it.
- Do not teach Classic fixed material-stack buying or recipe-sized stack selling as Forever’s normal commodity workflow. Buyers select quantities; depth determines the full order cost.
- Buying delivery descriptions differ between immediate and mailbox. Check actual delivery and collect purchases before rebuying; do not promise a purchase delay.
- No primary TSM or Auctioneer compatibility check was established. Auctionator has a developer-published Forever build and remains an alternative to Auction Assistant.
- Fee rounding, cancellation surcharges on auctions with bids and future changes need in-game confirmation. Examples use approximate percentages and explicit hypothetical prices.
- No guaranteed gold-per-hour, farm profit, best posting hour, current inventory or completed sale is inferred. Gathered-input opportunity value and failed deposits must count in comparisons.

## Auction Assistant follow-up

Added a focused workflow on December 13 after the player asked about the addon. Installation and use by Orken are not established.

- [Miruz0’s official CurseForge guide](https://www.curseforge.com/wow/addons/auction-assistant) documents commands, scan cooldown and trend thresholds, Gold safety, Sell click/Shift-click behavior, Hunt ceilings and My sales views. The page lists Forever support. These controls remain version-dependent.
- [Developer’s 1.5.0 changelog](https://www.curseforge.com/wow/addons/auction-assistant/files/10141550) documents tab tours via ? and Crafting’s Hide what I own setting.
- Critical accounting distinction: the addon treats owned/farmed reagents as free. Inspect full material cost, then independently compare the consumed materials’ resale value; the toggle is not a guarantee of opportunity-cost profit.
- Recommendations to protect reserves, use the planner’s conditional input ceilings, test surplus first and defer market resets are our advice, not addon guarantees.

# Crafting times and material costs — December 14, 2026

Researched **115 known recipes** in Leatherworking, Cooking and First Aid. Every entry has an individually checked WoW Forever spell page with a listed casting time; source names match the catalog. All sale calculations use **NPC vendor payouts**, per crafting action. These are source-listed times, not measured player batch times.

## What “profitable” means in this report

The scope is the union of positive **saved-plan** vendor margins and positive **bundled-quote** direct-input vendor margins. The dated public research market was also checked across the complete 131-recipe catalog for additional positive direct-input vendor recipes; none were omitted. This broad scope keeps recipes that can make money at their saved buying targets, even when actual quotes show a loss. It does **not** mean all 115 are profitable at current offers.

Saved targets, bundled observations and the public research snapshot stay separate in the JSON. Market research snapshot: **December 14, 10:29:48 Bogotá / 15:29:48 UTC**, US Normal Horde. Bundled quotes have varying scan dates retained on each ingredient; they can be older. Purchase quantities are not guaranteed at the lowest ask. No shared purchase target or minimum-profit setting was changed.

## How to read the files

- [Crafting-time registry](recipe-crafting-times.json): stable recipe IDs, spell IDs, listed seconds, source URLs, and research date.
- [Complete cost/time JSON](crafting-time-costs-2026-12-14.json): per-material quantities, unit costs, subtotals, costs and profits for each saved plan, each bundled observation, and the public research snapshot. Quote dates and sources are retained. Also includes the full Light Leather Pants conversion scenario.
- [Comparison CSV](crafting-time-costs-2026-12-14.csv): all 115 recipes with times, material breakdowns, profits, and casting-only profit per minute. Prices are integer copper; rates can be fractional.

The direct-input rows **buy all listed ingredients ready-made**. Their time is only the final crafting action. Buying a Cured Hide uses its purchase price; making it instead requires separate ingredients and additional time. Final craft timing must never be paired with cheaper crafted-intermediate costs while ignoring intermediate time.

## Important findings

- **Light Leather Pants:** listed final cast **5.125 seconds**. The unchanged saved direct-input plan costs **598c**, pays **599c**, and earns **1c**. Its familiar **96c** margin is a different scenario: 30 scraps at 9c, one Light Hide at 83c, one Salt at 50c, and Fine Thread at 100c, costing **503c**. Ten Light Leather crafts, one Cured Light Hide craft, and the pants each take 5.125 seconds: **61.5 seconds total**, or **93.66c per casting minute**, before shopping/vendor time. Dividing 96c by only 5.125 seconds would overstate that full-route rate twelvefold.
- **Dusky Leather Leggings:** **25 seconds**, not the short time of early leather crafts. At the unchanged 2,850c saved plan and 3,097c vendor payout, its **247c** margin equals **592.8c per casting minute**. The Heavy Leather 165c buying target is conditional; the research quote scenario is shown separately below.
- **Blood Sausage:** **3 seconds** per action creates **two** sausages. The saved 63c material plan returns 80c, earning **17c**, or **340c per casting minute**. That scenario does not establish a live margin; Spider Ichor changed sharply in the later research snapshot.
- **Strong Anti-Venom:** **3 seconds** creates **three**. One Large Venom Sac at 185c returns 186c, earning **1c**, or **20c per casting minute**. At uninterrupted casts, 100 actions take five minutes and earn only 1s; purchases and selling make the practical rate lower.
- Listed Leatherworking times vary from **5.125 to 45 seconds** within this selected catalog. Each selected Cooking and First Aid recipe lists **3 seconds**. These results were checked individually rather than assigned by profession.

## Interpreting a worthwhile minimum

The discussed **10c–15c per craft** remains a proposal. This research does not raise the saved 1c defaults. At 3 seconds, 15c per action equals 3s per casting minute; at 25 seconds it equals only 36c per minute; at 45 seconds, 20c per minute. Comparing rates is more useful than imposing the same margin on every recipe.

Profit per casting minute = profit per action × 60 / listed seconds. For a route with intermediate crafts, sum all crafting actions and times first. These are idealized processing rates; they exclude latency, gaps, travel, buying, vendor visits, training, manuals and unavailable quantities. No Master Chef bonus food is assumed. Recipe access and the player's skill still matter. Existing catalog yield corrections, including Strider Stew, remain intact.

## Complete direct-input comparison

All amounts below are **copper**. “Plan” means the unchanged saved purchase targets. “Research quotes” means the 15:29:48 UTC snapshot and curated project vendor supply costs. A negative number is a loss. Click each recipe for its casting-time source. Full per-material costs are in the JSON/CSV.

| Recipe / time source | Seconds/action | Output/action | NPC payout | Plan cost | Plan profit | Plan c/min | Research quote cost | Research quote profit |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [Earthen Leather Shoulders](https://www.wowhead.com/forever/spell=9147/earthen-leather-shoulders) | 25 | 1 | 1306 | 1305 | 1 | 2.40 | 5020 | -3714 |
| [Murloc Scale Breastplate](https://www.wowhead.com/forever/spell=6703/murloc-scale-breastplate) | 12.5 | 1 | 601 | 600 | 1 | 4.80 | 1817 | -1216 |
| [Murloc Scale Belt](https://www.wowhead.com/forever/spell=6702/murloc-scale-belt) | 8 | 1 | 260 | 256 | 4 | 30 | 1170 | -910 |
| [Guardian Gloves](https://www.wowhead.com/forever/spell=7156/guardian-gloves) | 25 | 1 | 1374 | 1373 | 1 | 2.40 | 2560 | -1186 |
| [Barbaric Harness](https://www.wowhead.com/forever/spell=6661) | 25 | 1 | 2738 | 2737 | 1 | 2.40 | 3230 | -492 |
| [Dusky Bracers](https://www.wowhead.com/forever/spell=9201) | 45 | 1 | 2146 | 2144 | 2 | 2.67 | 5200 | -3054 |
| [Frost Leather Cloak](https://www.wowhead.com/forever/spell=9198) | 45 | 1 | 2269 | 2268 | 1 | 1.33 | 11958 | -9689 |
| [Green Leather Bracers](https://www.wowhead.com/forever/spell=3776) | 45 | 1 | 1934 | 1932 | 2 | 2.67 | 3920 | -1986 |
| [Murloc Scale Bracers](https://www.wowhead.com/forever/spell=6705) | 45 | 1 | 2316 | 2315 | 1 | 1.33 | 12560 | -10244 |
| [Thick Murloc Armor](https://www.wowhead.com/forever/spell=6704) | 45 | 1 | 3211 | 3210 | 1 | 1.33 | 9560 | -6349 |
| [Stormrider's Leather Helm](https://www.wowhead.com/forever/spell=1255089) | 12.5 | 1 | 1018 | 891 | 127 | 609.60 | 10948 | -9930 |
| [Stormrider's Leather Pants](https://www.wowhead.com/forever/spell=1255111) | 12.5 | 1 | 834 | 770 | 64 | 307.20 | 9378 | -8544 |
| [Barbaric Gloves](https://www.wowhead.com/forever/spell=3771) | 25 | 1 | 1071 | 1070 | 1 | 2.40 | 1558 | -487 |
| [Stormrider's Leather Armor](https://www.wowhead.com/forever/spell=1255132/stormriders-leather-armor) | 12.5 | 1 | 426 | 425 | 1 | 4.80 | 8816 | -8390 |
| [Guardian Armor](https://www.wowhead.com/forever/spell=3773/guardian-armor) | 45 | 1 | 3477 | 3476 | 1 | 1.33 | 9272 | -5795 |
| [Wisdom's Leather Pants](https://www.wowhead.com/forever/spell=1255110) | 12.5 | 1 | 868 | 866 | 2 | 9.60 | 1960 | -1092 |
| [Dusky Leather Leggings](https://www.wowhead.com/forever/spell=9195) | 25 | 1 | 3097 | 2850 | 247 | 592.80 | 3200 | -103 |
| [Dusky Leather Armor](https://www.wowhead.com/forever/spell=9196) | 45 | 1 | 3760 | 3759 | 1 | 1.33 | 6352 | -2592 |
| [Barbaric Shoulders](https://www.wowhead.com/forever/spell=7151) | 45 | 1 | 2609 | 2608 | 1 | 1.33 | 3060 | -451 |
| [Guardian Pants](https://www.wowhead.com/forever/spell=7147) | 45 | 1 | 2794 | 2792 | 2 | 2.67 | 4444 | -1650 |
| [Green Leather Belt](https://www.wowhead.com/forever/spell=3774) | 45 | 1 | 1311 | 1310 | 1 | 1.33 | 2690 | -1379 |
| [Warden's Leather Belt](https://www.wowhead.com/forever/spell=1255078) | 12.5 | 1 | 1073 | 1072 | 1 | 4.80 | 7570 | -6497 |
| [Stalker's Leather Belt](https://www.wowhead.com/forever/spell=1255079) | 12.5 | 1 | 1063 | 1062 | 1 | 4.80 | 15149 | -14086 |
| [Skycaller's Leather Belt](https://www.wowhead.com/forever/spell=1255076) | 12.5 | 1 | 1084 | 1083 | 1 | 4.80 | 4409 | -3325 |
| [Skulker's Leather Belt](https://www.wowhead.com/forever/spell=1255080) | 12.5 | 1 | 1095 | 1094 | 1 | 4.80 | 4699 | -3604 |
| [Skirmisher's Leather Belt](https://www.wowhead.com/forever/spell=1255077) | 12.5 | 1 | 1073 | 1072 | 1 | 4.80 | 4620 | -3547 |
| [Prowler's Leather Belt](https://www.wowhead.com/forever/spell=1255081) | 12.5 | 1 | 1073 | 1072 | 1 | 4.80 | 4250 | -3177 |
| [Mender's Leather Belt](https://www.wowhead.com/forever/spell=1255075) | 12.5 | 1 | 1052 | 1051 | 1 | 4.80 | 4265 | -3213 |
| [Heavy Earthen Gloves](https://www.wowhead.com/forever/spell=9149) | 25 | 1 | 978 | 976 | 2 | 4.80 | 11038 | -10060 |
| [Dark Leather Tunic](https://www.wowhead.com/forever/spell=2169) | 12.5 | 1 | 689 | 684 | 5 | 24 | 1050 | -361 |
| [Hillman's Belt](https://www.wowhead.com/forever/spell=3767) | 25 | 1 | 705 | 704 | 1 | 2.40 | 1100 | -395 |
| [Dark Leather Gloves](https://www.wowhead.com/forever/spell=3765) | 25 | 1 | 791 | 790 | 1 | 2.40 | 2012 | -1221 |
| [Fine Leather Boots](https://www.wowhead.com/forever/spell=2158) | 8 | 1 | 195 | 188 | 7 | 52.50 | 251 | -56 |
| [White Leather Jerkin](https://www.wowhead.com/forever/spell=2163) | 12.5 | 1 | 150 | 149 | 1 | 4.80 | 309 | -159 |
| [Hillman's Leather Vest](https://www.wowhead.com/forever/spell=3762/hillmans-leather-vest) | 12.5 | 1 | 723 | 722 | 1 | 4.80 | 1010 | -287 |
| [Heavy Leather](https://www.wowhead.com/forever/spell=20649) | 8 | 1 | 150 | 145 | 5 | 37.50 | 500 | -350 |
| [Heavy Armor Kit](https://www.wowhead.com/forever/spell=3780) | 5.125 | 1 | 650 | 645 | 5 | 58.54 | 1100 | -450 |
| [Hillman's Cloak](https://www.wowhead.com/forever/spell=3760) | 12.5 | 1 | 1027 | 1025 | 2 | 9.60 | 1200 | -173 |
| [Heavy Quiver](https://www.wowhead.com/forever/spell=9193) | 12.5 | 1 | 500 | 496 | 4 | 19.20 | 1800 | -1300 |
| [Heavy Leather Ammo Pouch](https://www.wowhead.com/forever/spell=9194) | 12.5 | 1 | 500 | 496 | 4 | 19.20 | 1800 | -1300 |
| [Cured Heavy Hide](https://www.wowhead.com/forever/spell=3818) | 12.5 | 1 | 225 | 224 | 1 | 4.80 | 949 | -724 |
| [Hillman's Leather Gloves](https://www.wowhead.com/forever/spell=3764) | 25 | 1 | 1049 | 1044 | 5 | 12 | 1800 | -751 |
| [Embossed Leather Boots](https://www.wowhead.com/forever/spell=2161) | 8 | 1 | 217 | 210 | 7 | 52.50 | 314 | -97 |
| [Embossed Leather Pants](https://www.wowhead.com/forever/spell=3759) | 12.5 | 1 | 347 | 346 | 1 | 4.80 | 363 | -16 |
| [Embossed Leather Vest](https://www.wowhead.com/forever/spell=2160) | 12.5 | 1 | 192 | 184 | 8 | 38.40 | 304 | -112 |
| [Fine Leather Belt](https://www.wowhead.com/forever/spell=3763) | 8 | 1 | 125 | 122 | 3 | 22.50 | 218 | -93 |
| [Fine Leather Gloves](https://www.wowhead.com/forever/spell=2164) | 8 | 1 | 181 | 180 | 1 | 7.50 | 297 | -116 |
| [Medium Armor Kit](https://www.wowhead.com/forever/spell=2165) | 5.125 | 1 | 200 | 198 | 2 | 23.41 | 410 | -210 |
| [Cured Medium Hide](https://www.wowhead.com/forever/spell=3817) | 8 | 1 | 200 | 199 | 1 | 7.50 | 646 | -446 |
| [Medium Leather](https://www.wowhead.com/forever/spell=20648) | 8 | 1 | 50 | 48 | 2 | 15 | 132 | -82 |
| [Light Leather](https://www.wowhead.com/forever/spell=2881) | 5.125 | 1 | 15 | 12 | 3 | 35.12 | 30 | -15 |
| [Cured Light Hide](https://www.wowhead.com/forever/spell=3816) | 5.125 | 1 | 110 | 109 | 1 | 11.71 | 127 | -17 |
| [Kodo Hide Bag](https://www.wowhead.com/forever/spell=5244) | 8 | 1 | 250 | 248 | 2 | 15 | 232 | 18 |
| [Light Leather Reagent Bag](https://www.wowhead.com/forever/spell=1302604) | 5.125 | 1 | 100 | 99 | 1 | 11.71 | 439 | -339 |
| [Fine Leather Cloak](https://www.wowhead.com/forever/spell=2159) | 8 | 1 | 267 | 260 | 7 | 52.50 | 530 | -263 |
| [Embossed Leather Cloak](https://www.wowhead.com/forever/spell=2162) | 8 | 1 | 112 | 110 | 2 | 15 | 185 | -73 |
| [Handstitched Leather Vest](https://www.wowhead.com/forever/spell=7126) | 5.125 | 1 | 40 | 37 | 3 | 35.12 | 109 | -69 |
| [Hillman's Shoulders](https://www.wowhead.com/forever/spell=3768) | 25 | 1 | 659 | 658 | 1 | 2.40 | 1375 | -716 |
| [Toughened Leather Armor](https://www.wowhead.com/forever/spell=2166) | 12.5 | 1 | 743 | 742 | 1 | 4.80 | 1490 | -747 |
| [Fine Leather Tunic](https://www.wowhead.com/forever/spell=3761) | 12.5 | 1 | 461 | 460 | 1 | 4.80 | 673 | -212 |
| [Light Leather Bracers](https://www.wowhead.com/forever/spell=9065) | 5.125 | 1 | 84 | 82 | 2 | 23.41 | 238 | -154 |
| [Toughened Leather Gloves](https://www.wowhead.com/forever/spell=3770) | 45 | 1 | 962 | 960 | 2 | 2.67 | 6208 | -5246 |
| [Fletcher's Gloves](https://www.wowhead.com/forever/spell=9145) | 25 | 1 | 690 | 688 | 2 | 4.80 | 2208 | -1518 |
| [Nimble Leather Gloves](https://www.wowhead.com/forever/spell=9074) | 8 | 1 | 588 | 587 | 1 | 7.50 | 1308 | -720 |
| [Embossed Leather Gloves](https://www.wowhead.com/forever/spell=3756) | 8 | 1 | 71 | 68 | 3 | 22.50 | 119 | -48 |
| [Dark Leather Belt](https://www.wowhead.com/forever/spell=3766) | 25 | 1 | 703 | 702 | 1 | 2.40 | 1725 | -1022 |
| [Handstitched Leather Belt](https://www.wowhead.com/forever/spell=3753) | 5.125 | 1 | 34 | 28 | 6 | 70.24 | 208 | -174 |
| [Dark Leather Pants](https://www.wowhead.com/forever/spell=7135) | 25 | 1 | 1089 | 1086 | 3 | 7.20 | 1650 | -561 |
| [Light Leather Pants](https://www.wowhead.com/forever/spell=9068) | 5.125 | 1 | 599 | 598 | 1 | 11.71 | 575 | 24 |
| [Rugged Leather Pants](https://www.wowhead.com/forever/spell=9064/rugged-leather-pants) | 5.125 | 1 | 162 | 160 | 2 | 23.41 | 215 | -53 |
| [Handstitched Leather Pants](https://www.wowhead.com/forever/spell=2153) | 5.125 | 1 | 71 | 70 | 1 | 11.71 | 142 | -71 |
| [Handstitched Leather Boots](https://www.wowhead.com/forever/spell=2149) | 5.125 | 1 | 29 | 28 | 1 | 11.71 | 76 | -47 |
| [Light Armor Kit](https://www.wowhead.com/forever/spell=2152/light-armor-kit) | 5.125 | 1 | 15 | 14 | 1 | 11.71 | 33 | -18 |
| [Light Leather Quiver](https://www.wowhead.com/forever/spell=9060) | 5.125 | 1 | 25 | 24 | 1 | 11.71 | 152 | -127 |
| [Blood Sausage](https://www.wowhead.com/forever/spell=3371) | 3 | 2 | 80 | 63 | 17 | 340 | 710 | -630 |
| [Gooey Spider Cake](https://www.wowhead.com/forever/spell=3377) | 3 | 1 | 100 | 98 | 2 | 40 | 102 | -2 |
| [Seasoned Wolf Kabob](https://www.wowhead.com/forever/spell=2549) | 3 | 3 | 300 | 296 | 4 | 80 | 318 | -18 |
| [Dig Rat Stew](https://www.wowhead.com/forever/spell=6417) | 3 | 2 | 140 | 139 | 1 | 20 | 324 | -184 |
| [Spiced Chili Crab](https://www.wowhead.com/forever/spell=15915) | 3 | 1 | 300 | 299 | 1 | 20 | 1529 | -1229 |
| [Curiously Tasty Omelet](https://www.wowhead.com/forever/spell=3376) | 3 | 1 | 150 | 149 | 1 | 20 | 190 | -40 |
| [Jungle Stew](https://www.wowhead.com/forever/spell=15861) | 3 | 2 | 600 | 599 | 1 | 20 | 705 | -105 |
| [Roast Raptor](https://www.wowhead.com/forever/spell=15855) | 3 | 1 | 300 | 299 | 1 | 20 | 335 | -35 |
| [Smoked Bear Meat](https://www.wowhead.com/forever/spell=8607) | 3 | 1 | 6 | 5 | 1 | 20 | 22 | -16 |
| [Filet of Redgill](https://www.wowhead.com/forever/spell=18241) | 3 | 1 | 5 | 4 | 1 | 20 | 46 | -41 |
| [Giant Clam Scorcho](https://www.wowhead.com/forever/spell=7213) | 3 | 1 | 312 | 311 | 1 | 20 | 683 | -371 |
| [Rockscale Cod](https://www.wowhead.com/forever/spell=7828) | 3 | 1 | 6 | 5 | 1 | 20 | 5 | 1 |
| [Mithril Headed Trout](https://www.wowhead.com/forever/spell=20916) | 3 | 1 | 6 | 5 | 1 | 20 | 85 | -79 |
| [Spider Sausage](https://www.wowhead.com/forever/spell=21175) | 3 | 1 | 300 | 298 | 2 | 40 | 406 | -106 |
| [Sagefish Delight](https://www.wowhead.com/forever/spell=25954) | 3 | 1 | 125 | 124 | 1 | 20 | 170 | -45 |
| [Scorpid Surprise](https://www.wowhead.com/forever/spell=6413) | 3 | 1 | 10 | 9 | 1 | 20 | 36 | -26 |
| [Hot Lion Chops](https://www.wowhead.com/forever/spell=3398) | 3 | 1 | 125 | 124 | 1 | 20 | 164 | -39 |
| [Boiled Clams](https://www.wowhead.com/forever/spell=6499) | 3 | 1 | 20 | 19 | 1 | 20 | 103 | -83 |
| [Charred Wolf Meat](https://www.wowhead.com/forever/spell=2538) | 3 | 1 | 5 | 4 | 1 | 20 | 98 | -93 |
| [Roasted Kodo Meat](https://www.wowhead.com/forever/spell=6414) | 3 | 2 | 18 | 17 | 1 | 20 | 19 | -1 |
| [Herb Baked Egg](https://www.wowhead.com/forever/spell=8604) | 3 | 1 | 10 | 9 | 1 | 20 | 802 | -792 |
| [Dry Pork Ribs](https://www.wowhead.com/forever/spell=2546) | 3 | 1 | 25 | 24 | 1 | 20 | 341 | -316 |
| [Roasted Boar Meat](https://www.wowhead.com/forever/spell=2540) | 3 | 1 | 6 | 5 | 1 | 20 | 169 | -163 |
| [Coyote Steak](https://www.wowhead.com/forever/spell=2541) | 3 | 1 | 20 | 19 | 1 | 20 | 1840 | -1820 |
| [Spiced Wolf Meat](https://www.wowhead.com/forever/spell=2539) | 3 | 1 | 10 | 9 | 1 | 20 | 100 | -90 |
| [Crab Cake](https://www.wowhead.com/forever/spell=2544) | 3 | 1 | 25 | 24 | 1 | 20 | 902 | -877 |
| [Tasty Raptor Bites](https://www.wowhead.com/forever/spell=1250156) | 3 | 1 | 10 | 9 | 1 | 20 | 158 | -148 |
| [Smoked Sagefish](https://www.wowhead.com/forever/spell=25704) | 3 | 1 | 40 | 39 | 1 | 20 | 400 | -360 |
| [Rainbow Fin Albacore](https://www.wowhead.com/forever/spell=7827) | 3 | 1 | 3 | 2 | 1 | 20 | 18 | -15 |
| [Bristle Whisker Catfish](https://www.wowhead.com/forever/spell=7755) | 3 | 1 | 4 | 3 | 1 | 20 | 44 | -40 |
| [Crispy Lizard Tail](https://www.wowhead.com/forever/spell=6418) | 3 | 2 | 250 | 249 | 1 | 20 | 274 | -24 |
| [Strider Stew](https://www.wowhead.com/forever/spell=6416) | 3 | 1 | 18 | 17 | 1 | 20 | 29 | -11 |
| [Goblin Deviled Clams](https://www.wowhead.com/forever/spell=6500) | 3 | 1 | 95 | 94 | 1 | 20 | 122 | -27 |
| [Strong Anti-Venom](https://www.wowhead.com/forever/spell=7935) | 3 | 3 | 186 | 185 | 1 | 20 | 185 | 1 |
| [Heavy Wool Bandage](https://www.wowhead.com/forever/spell=3278) | 3 | 1 | 57 | 56 | 1 | 20 | 374 | -317 |
| [Wool Bandage](https://www.wowhead.com/forever/spell=3277) | 3 | 1 | 28 | 27 | 1 | 20 | 187 | -159 |
| [Heavy Linen Bandage](https://www.wowhead.com/forever/spell=3276) | 3 | 1 | 20 | 18 | 2 | 40 | 48 | -28 |
| [Linen Bandage](https://www.wowhead.com/forever/spell=3275) | 3 | 1 | 10 | 9 | 1 | 20 | 24 | -14 |
| [Simple Poultice](https://www.wowhead.com/forever/spell=1259342) | 3 | 3 | 84 | 83 | 1 | 20 | 721 | -637 |
| [Anti-Venom](https://www.wowhead.com/forever/spell=7934) | 3 | 3 | 84 | 83 | 1 | 20 | 195 | -111 |
| [Lesser Healing Potion](https://www.wowhead.com/forever/spell=1244432) | 3 | 1 | 25 | 24 | 1 | 20 | 131 | -106 |

## Sources and checks

Casting times: each recipe's linked [WoW Forever spell page](https://www.wowhead.com/forever/spells). Materials and payouts retain the project catalog; this task did not silently replace existing catalog prices or player-observed yields. Saved plans: [recipe-profit-plans.json](recipe-profit-plans.json). Bundled market observations: [auction-prices.js](auction-prices.js). Fixed supply assumptions: [auction-materials.json](auction-materials.json). Public research quotes: [US Normal Horde API](https://auctionhouse.tk.gg/api/m/us-2-114), with timestamp and selected ingredient evidence captured in the cost/time JSON.

Validated all 115 time records, spell-name identity, recipe IDs, material subtotals, scenario profits, and the 61.5-second conversion route. This is research data; the planner's calculations, minimum-profit defaults, saved buying plans and UI were left unchanged.

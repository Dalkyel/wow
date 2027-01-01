# Progression tree library

Generated from tree-catalog.json. Definitions and planning quotes are separate from account progress in ACCOUNT.md. This reference is not rendered in the action-only page.

Curated dependency subgraphs, not an exhaustive export. Null prerequisites mean unreviewed, not root. No account rank is inferred from these definitions; ACCOUNT.md owns progress.

## Coverage and priority

|System|Owner / currency|Coverage|Account policy|
|---|---|---|---|
|University — Military|personal; Resources; later Torch of Enlightenment|Curated dependency graph through T4/fifth march and Defense 2; selected early rank quotes. Later branches not fully imported.|Stone Gathering 1 complete. Finish paid Swordsmen’s Defense 2 rank 2, then compare Archers’ Defense 2 rank 3 with Gold Gathering 1 rank 5 for the actual need. Preserve TC 26 prerequisites and recovery.|
|University — Economy|personal; Resources|First and second production/speed chains; selected rank quotes.|Research Speed 1, Building Speed 1 and Stone Gathering 1 complete. Gold Gathering 1 remains rank 4; compare its final rank for a recurring gold shortage after the current paid Sword research.|
|University — Imperial Strategy|personal; Check current panel|Branch presence confirmed; individual dependencies not imported.|Hold until its current unlock panel and account branch are supplied.|
|Advanced Castle / Castle Facilities|personal; Technique Points|Selected foundation dependencies; first Camp gates and costs reviewed January 1. Remaining rank quotes not imported.|Camp 1 only after prerequisite buildings and higher city funding; one useful facility branch, no blanket leveling.|
|Mercenary Camp research|personal; Resources; Mercenary Knowledge Points by stage|Six Stage I Archer effects and first-rank resource plans; later stage registry only. Full costs/edges not imported.|Finish paid Archer counter job; check ordinary-troop scope before more research without a hire. One funded Archer effect, no Stage II rush.|
|War Horse Insights|personal; Insight Points|First breeding dependency cluster only; repeated later names intentionally excluded.|Later: only when mounts/breeding and point income are actually unlocked.|
|Alliance Science|alliance; Donated resources / Alliance Coins|First Politics cluster; branch names and reference source.|Now: follow alliance-selected donations within the city budget. Officers choose the tree.|
|Hero talents, skill pools and rank advancement|personal; Talent points / skill points / medals / XP are separate|Maintained in hero-catalog.json, HEROES.md and ACCOUNT.md.|Now: Mulan38 combat and four level25 gatherers; use named routes.|
|Villager codes|personal; Workers; inspect code unlock cost|Three owned code names/effects in ACCOUNT.md; full unlock graph unknown.|Now: check Task Mobilization readiness; no assumed immediate reuse.|
|Alliance active skills / kingdom decrees|officer / kingdom; Check activating role and system|Reference registry, not a personal research graph.|Coordinate announced windows; never budget a kingdom buff as permanently active.|

## University — Military

Stone Gathering 1 complete. Finish paid Swordsmen’s Defense 2 rank 2, then compare Archers’ Defense 2 rank 3 with Gold Gathering 1 rank 5 for the actual need. Preserve TC 26 prerequisites and recovery.

Reference: [University — Military](https://aoemdb.com/en/research/university/). Checked 2026-12-08; community compiled game data. Account availability and current quote decide.

|ID / stage|Node|Maximum rank|Required technologies|
|---|---|---:|---|
|mil.train1|All Unit Types' Training Speed 1|5|No technology prerequisite listed|
|mil.swords.attack1|Swordsmen's Attack 1|5|All Unit Types' Training Speed 1 1|
|mil.swords.trainee|Trainee Swordsmen|1|Swordsmen's Attack 1 1|
|mil.pikes.attack1|Pikemen's Attack 1|5|All Unit Types' Training Speed 1 1|
|mil.pikes.trainee|Trainee Pikemen|1|Pikemen's Attack 1 1|
|mil.cavalry.attack1|Cavalry's Attack 1|5|All Unit Types' Training Speed 1 1|
|mil.cavalry.trainee|Trainee Cavalry|1|Cavalry's Attack 1 1|
|mil.archers.attack1|Archers's Attack 1|5|All Unit Types' Training Speed 1 1|
|mil.archers.trainee|Trainee Archers|1|Archers's Attack 1 1|
|mil.hospital1|Hospital Capacity 1|5|Trainee Swordsmen 1; Trainee Pikemen 1; Trainee Cavalry 1; Trainee Archers 1|
|mil.swords.defense1|Swordsmen's Defense 1|5|Hospital Capacity 1 3|
|mil.swords.skilled|Skilled Swordsmen|1|Swordsmen's Defense 1 3|
|mil.pikes.defense1|Pikemen's Defense 1|5|Hospital Capacity 1 3|
|mil.pikes.skilled|Skilled Pikemen|1|Pikemen's Defense 1 3|
|mil.cavalry.defense1|Cavalry's Defense 1|5|Hospital Capacity 1 3|
|mil.cavalry.skilled|Skilled Cavalry|1|Cavalry's Defense 1 3|
|mil.archers.defense1|Archers's Defense 1|5|Hospital Capacity 1 3|
|mil.archers.skilled|Skilled Archers|1|Archers's Defense 1 3|
|mil.swords.health1|Swordsmen's Health 1|5|Skilled Swordsmen 1; Skilled Pikemen 1; Skilled Cavalry 1; Skilled Archers 1|
|mil.pikes.health1|Pikemen's Health 1|5|Skilled Swordsmen 1; Skilled Pikemen 1; Skilled Cavalry 1; Skilled Archers 1|
|mil.cavalry.health1|Cavalry's Health 1|5|Skilled Swordsmen 1; Skilled Pikemen 1; Skilled Cavalry 1; Skilled Archers 1|
|mil.archers.health1|Archers's Health 1|5|Skilled Swordsmen 1; Skilled Pikemen 1; Skilled Cavalry 1; Skilled Archers 1|
|mil.deploy1|Deployable Troops 1|1|Swordsmen's Health 1 3; Pikemen's Health 1 3; Cavalry's Health 1 3; Archers's Health 1 3|
|mil.swords.attack2|Swordsmen's Attack 2|5|Deployable Troops 1 1|
|mil.swords.advanced|Advanced Swordsmen|1|Swordsmen's Attack 2 3|
|mil.pikes.attack2|Pikemen's Attack 2|5|Deployable Troops 1 1|
|mil.pikes.advanced|Advanced Pikemen|1|Pikemen's Attack 2 3|
|mil.cavalry.attack2|Cavalry's Attack 2|5|Deployable Troops 1 1|
|mil.cavalry.advanced|Advanced Cavalry|1|Cavalry's Attack 2 3|
|mil.archers.attack2|Archers's Attack 2|5|Deployable Troops 1 1|
|mil.archers.advanced|Advanced Archers|1|Archers's Attack 2 3|
|mil.deploy2|Deployable Troops 2|1|Advanced Swordsmen 1; Advanced Pikemen 1; Advanced Cavalry 1; Advanced Archers 1|
|mil.swords.defense2|Swordsmen's Defense 2|5|Deployable Troops 2 1|
|mil.pikes.defense2|Pikemen's Defense 2|5|Deployable Troops 2 1|
|mil.cavalry.defense2|Cavalry's Defense 2|5|Deployable Troops 2 1|
|mil.archers.defense2|Archers' Defense 2|5|Deployable Troops 2 1|

### Selected rank quotes

These are individual rank costs, not whole-node totals or current game quotes. Base minutes exclude account speed, alliance help and speedups. Resource order is explicit. Gates are community estimates.

|Node / rank|Wood|Food|Stone|Gold|Base minutes|University minimum|
|---|---:|---:|---:|---:|---:|---:|
|Skilled Swordsmen 1|110,000|110,000|170,000|0|240|10|
|Skilled Pikemen 1|110,000|110,000|170,000|0|240|10|
|Skilled Cavalry 1|110,000|110,000|170,000|0|240|10|
|Archers's Defense 1 3|51,000|51,000|76,000|0|169|10|
|Skilled Archers 1|110,000|110,000|170,000|0|240|10|
|Swordsmen's Health 1 1|60,000|60,000|90,000|0|204|10|
|Swordsmen's Health 1 2|90,000|90,000|130,000|0|307|11|
|Swordsmen's Health 1 3|130,000|130,000|200,000|0|460|12|
|Pikemen's Health 1 1|60,000|60,000|90,000|0|204|10|
|Pikemen's Health 1 2|90,000|90,000|130,000|0|307|11|
|Pikemen's Health 1 3|130,000|130,000|200,000|0|460|12|
|Cavalry's Health 1 1|60,000|60,000|90,000|0|204|10|
|Cavalry's Health 1 2|90,000|90,000|130,000|0|307|11|
|Cavalry's Health 1 3|130,000|130,000|200,000|0|460|12|
|Archers's Health 1 1|60,000|60,000|90,000|0|204|10|
|Archers's Health 1 2|90,000|90,000|130,000|0|307|11|
|Archers's Health 1 3|130,000|130,000|200,000|0|460|12|
|Deployable Troops 1 1|370,000|310,000|400,000|400,000|960|12|

## University — Economy

Research Speed 1, Building Speed 1 and Stone Gathering 1 complete. Gold Gathering 1 remains rank 4; compare its final rank for a recurring gold shortage after the current paid Sword research.

Reference: [University — Economy](https://aoemdb.com/en/research/university/). Checked 2026-12-08; community compiled game data. Account availability and current quote decide.

|ID / stage|Node|Maximum rank|Required technologies|
|---|---|---:|---|
|eco.protect1|Resource Protection 1|5|No technology prerequisite listed|
|eco.mill1|Production of Mills 1|5|Resource Protection 1 3|
|eco.villagers1|Production of Villagers 1|5|Resource Protection 1 3|
|eco.lumber1|Production of Lumber Camps 1|5|Resource Protection 1 3|
|eco.load|Troop Load|5|Production of Mills 1 3; Production of Villagers 1 3; Production of Lumber Camps 1 3|
|eco.food1|Food Gathering 1|5|Troop Load 3|
|eco.wood1|Wood Gathering 1|5|Troop Load 3|
|eco.building1|Building Speed 1|5|Wood Gathering 1 3; Food Gathering 1 3|
|eco.research1|Research Speed 1|5|Wood Gathering 1 3; Food Gathering 1 3|
|eco.quarry1|Production of Quarries 1|5|Research Speed 1 3; Building Speed 1 3|
|eco.mine1|Production of Gold Mines 1|5|Research Speed 1 3; Building Speed 1 3|
|eco.stone1|Stone Gathering 1|5|Research Speed 1 3; Building Speed 1 3|
|eco.gold1|Gold Gathering 1|5|Research Speed 1 3; Building Speed 1 3|
|eco.gather-attack|Gathering Troops' Attack|5|Gold Gathering 1 3; Stone Gathering 1 3; Production of Gold Mines 1 3; Production of Quarries 1 3|
|eco.gather-defense|Gathering Troops' Defense|5|Gold Gathering 1 3; Stone Gathering 1 3; Production of Gold Mines 1 3; Production of Quarries 1 3|
|eco.mill2|Production of Mills 2|5|Gathering Troops' Defense 3; Gathering Troops' Attack 3|
|eco.lumber2|Production of Lumber Camps 2|5|Gathering Troops' Defense 3; Gathering Troops' Attack 3|
|eco.quarry2|Production of Quarries 2|5|Gathering Troops' Defense 3; Gathering Troops' Attack 3|
|eco.mine2|Production of Gold Mines 2|5|Gathering Troops' Defense 3; Gathering Troops' Attack 3|
|eco.building2|Building Speed 2|5|Production of Gold Mines 2 3; Production of Quarries 2 3; Production of Lumber Camps 2 3; Production of Mills 2 3|
|eco.research2|Research Speed 2|5|Production of Gold Mines 2 3; Production of Quarries 2 3; Production of Lumber Camps 2 3; Production of Mills 2 3|

### Selected rank quotes

These are individual rank costs, not whole-node totals or current game quotes. Base minutes exclude account speed, alliance help and speedups. Resource order is explicit. Gates are community estimates.

|Node / rank|Wood|Food|Stone|Gold|Base minutes|University minimum|
|---|---:|---:|---:|---:|---:|---:|
|Wood Gathering 1 5|38,000|25,000|25,000|0|123|11|
|Building Speed 1 5|110,000|76,000|76,000|0|386|13|
|Research Speed 1 5|110,000|76,000|76,000|0|386|13|
|Stone Gathering 1 2|65,000|44,000|44,000|44,000|290|12|
|Stone Gathering 1 3|98,000|65,000|65,000|65,000|436|13|
|Gold Gathering 1 2|65,000|44,000|44,000|44,000|290|12|
|Gold Gathering 1 3|98,000|65,000|65,000|65,000|436|13|

## University — Imperial Strategy

Hold until its current unlock panel and account branch are supplied.

Reference: [University — Imperial Strategy](https://aoemdb.com/en/research/university/). Checked 2026-12-08; community compiled game data. Account availability and current quote decide.

Registry entry only. Use the maintained specialist reference or obtain the account unlock screen before adding dependency edges.

## Advanced Castle / Castle Facilities

Camp 1 only after prerequisite buildings and higher city funding; one useful facility branch, no blanket leveling.

Reference: [Advanced Castle / Castle Facilities](https://aoemdb.com/en/research/advanced-castle/). Checked 2027-01-01; community compiled game data. Account availability and current quote decide.

|ID / stage|Node|Maximum rank|Required technologies|
|---|---|---:|---|
|castle.camp|Mercenary Camp|12|Not reviewed; do not treat as a root|
|castle.training|Training Ground|10|Mercenary Camp 1|
|castle.hall|Training Hall|10|Mercenary Camp 1|
|castle.wood|Wood Workshop|10|Mercenary Camp 1|
|castle.mill|Milling Workshop|10|Mercenary Camp 1|
|castle.armament|Armament Enhancement|10|Training Ground 5; Training Hall 5|
|castle.evasion|Tactical Evasion|10|Training Ground 5; Training Hall 5|
|castle.stone|Stone Workshop|10|Wood Workshop 5; Milling Workshop 5|
|castle.gold|Gold Workshop|10|Wood Workshop 5; Milling Workshop 5|
|castle.armory|Armory|10|Armament Enhancement 5|
|castle.armor|Armor Depot|10|Tactical Evasion 5|
|castle.care|Emergency Care|10|Stone Workshop 5|
|castle.infirmary|Infirmary Expansion|10|Gold Workshop 5|
|castle.shelter|Shelter|10|Armory 5; Armor Depot 5|
|castle.harvest|Chamber of Harvest|10|Emergency Care 5; Infirmary Expansion 5|

## Mercenary Camp research

Finish paid Archer counter job; check ordinary-troop scope before more research without a hire. One funded Archer effect, no Stage II rush.

Reference: [Mercenary Camp research](https://aoemdb.com/en/research/mercenary/). Checked 2027-01-01; community compiled game data. Account availability and current quote decide.

|ID / stage|Node|Maximum rank|Required technologies|
|---|---|---:|---|
|merc.attack; 1|Archers' Attack Bonus|5|Not reviewed; do not treat as a root|
|merc.defense; 1|Archers' Defense Bonus|5|Not reviewed; do not treat as a root|
|merc.health; 1|Archers' Health Bonus|5|Not reviewed; do not treat as a root|
|merc.damage; 1|Archers' Damage Bonus|5|Not reviewed; do not treat as a root|
|merc.counter_dealt; 1|Archers' Bonus to Counter Damage Dealt|5|Not reviewed; do not treat as a root|
|merc.counter_taken; 1|Archers' Counter Damage Taken Reduction|5|Not reviewed; do not treat as a root|

## War Horse Insights

Later: only when mounts/breeding and point income are actually unlocked.

Reference: [War Horse Insights](https://aoemdb.com/en/research/warhorse/). Checked 2026-12-08; community compiled game data. Account availability and current quote decide.

|ID / stage|Node|Maximum rank|Required technologies|
|---|---|---:|---|
|horse.keen|Keen Eye for Steeds|5|Not reviewed; do not treat as a root|
|horse.natural; first occurrence|Natural Advantage|5|Keen Eye for Steeds 1|
|horse.legacy; first occurrence|Legacy Inheritance|5|Keen Eye for Steeds 1|
|horse.talent; first occurrence|Exceptional Talent|5|Keen Eye for Steeds 1|
|horse.blood|Bloodline Stability|5|Natural Advantage 1; Legacy Inheritance 1; Exceptional Talent 1|

## Alliance Science

Now: follow alliance-selected donations within the city budget. Officers choose the tree.

Reference: [Alliance Science](https://aoemdb.com/en/research/alliance/). Checked 2026-12-08; community compiled game data. Account availability and current quote decide.

|ID / stage|Node|Maximum rank|Required technologies|
|---|---|---:|---|
|alliance.great1; first Politics node|Great Alliance|1|Not reviewed; do not treat as a root|
|alliance.defense; first Politics occurrence|Central Defense|1|Great Alliance 1|
|alliance.construction; first Politics occurrence|Alliance Construction|1|Great Alliance 1|
|alliance.wall; first Politics occurrence|Wall Reinforcement|1|Great Alliance 1|
|alliance.valor; first Politics occurrence|Valor in Combat|1|Great Alliance 1|
|alliance.great2; second Politics occurrence|Great Alliance|1|Central Defense 1; Alliance Construction 1; Wall Reinforcement 1; Valor in Combat 1|

## Hero talents, skill pools and rank advancement

Now: Mulan38 combat and four level25 gatherers; use named routes.

Reference: [Hero talents, skill pools and rank advancement](https://aoemdb.com/en/technologies/). Checked 2026-12-08; community compiled game data. Account availability and current quote decide.

Registry entry only. Use the maintained specialist reference or obtain the account unlock screen before adding dependency edges.

## Villager codes

Now: check Task Mobilization readiness; no assumed immediate reuse.

Reference: [Villager codes](https://aoemdb.com/en/technologies/). Checked 2026-12-08; community compiled game data. Account availability and current quote decide.

Registry entry only. Use the maintained specialist reference or obtain the account unlock screen before adding dependency edges.

## Alliance active skills / kingdom decrees

Coordinate announced windows; never budget a kingdom buff as permanently active.

Reference: [Alliance active skills / kingdom decrees](https://aoemdb.com/en/technologies/). Checked 2026-12-08; community compiled game data. Account availability and current quote decide.

Registry entry only. Use the maintained specialist reference or obtain the account unlock screen before adding dependency edges.

## Remaining verification

- Current rank-specific in-game research quotes and local building/season gates
- Unshown Health1 and Deployable Troops1 ranks
- Alliance science progress and officer priorities
- Current Camp prerequisite building levels and hiring contract stock
- Whether completed mercenary research appears in ordinary Archer Bonuses; published sources conflict
- Warhorse and Imperial Strategy account availability

# wow — World of Warcraft Chronicle Timeline

An interactive timeline (D3) tracking figures, factions, places, and events for a readthrough of Blizzard's *World of Warcraft Chronicle* (Volumes 1–4). Events are plotted along one of two switchable axes — in-universe chronology (by era) or reading order (by volume/section) — instead of the force-graph "clue map" this project's sibling, [tSotG](../tSotG), uses. Each entity's narrative state is updated as the volumes are read.

## Running locally

No build step is needed. For automatic character updates, start the local server:

```sh
npm start
```

Open [Orken's Journal](http://127.0.0.1:8788). Opening Character & Leveling requests the current character from Blizzard. Opening `index.html` directly or using a generic static server still supports the journal, but displays the saved character profile.

## Roleplaying journal

Open **My Quest Log → Roleplaying**, or choose **Roleplaying** from **More ☰**. The tab contains original adventures, Orken's first-person journal, past adventures, and his character and companions. Game Quests keeps the completed in-game quest log.

The saved sources live in `roleplay/`: `adventures.json` contains revealed adventure progress, while public blocks in `JOURNAL.md` and `ORKEN.md` supply the prose and profile. Research and session notes stay outside the public blocks. Run `npm run roleplay:sync` after editing these sources to regenerate the offline snapshot, `roleplay-data.js`. `npm start` also syncs it automatically. While that server is running, opening the Roleplaying tab rereads the saved sources through `/api/roleplay`; static and direct-file visits use the snapshot. The [sync-orken-journal skill](.claude/skills/sync-orken-journal/SKILL.md) maintains this workflow.

## Character & Leveling

Open **Character & Leveling** from the **More ☰** navigation menu on any page to read [Orken’s combined character page and field guide](leveling/index.html). The welcome screen’s Armory card now lives here, together with the December 7 photographed character snapshot, professions, reputations, visible equipment and cumulative adventure statistics. Photos show level 25 and 165g 33s 61c current gold; the peak balance of 167g 62s is kept distinct. Two character panels show /225 profession caps while the statistics panel uses /300; that conflict remains explicit. Photo observations are dated independently of the refreshable Armory reference and do not overwrite the raw Blizzard snapshot or add quest-log entries.

The guide includes a suggested allocation of 100g for riding, 20g for essentials and 45g 33s 61c for selective spending, hunter cheat sheets, profession habits, and research checked December 7, 2026. Orgrimmar Honored and 44 free bag slots inform the recommendations. It has no transaction log or quest route. Revise dated observations when new evidence arrives. Unconfirmed guild-bank pricing and conflicting epic-mount reports remain marked. Photo text and guidance work offline; Armory refresh, portrait, external sources and web fonts need a connection. Print styling is included.

## Tests

Pure data/logic modules (the `*-core.js` files) are covered by Node's built-in test runner:

```sh
npm test
```

The [Cat & Bear Solo Plan](leveling/index.html#pets) adds photo observations, pet catch-up priorities, solo roles, Beast Training steps, rank targets, teacher leads and Focus/autocast troubleshooting. Complementary pet-detail photos establish cat level 21, bear level 22, Happy status, Best Friend loyalty, Bite/Claw 2 and displayed point counters (39/105 and 52/110). Unknown addon tiles and autocast remain unconfirmed; the selected cat’s detailed snapshot supersedes the earlier stable-level label.

## Armory reference on Character & Leveling

The [Beast Mastery progression guide](leveling/beast-mastery.html) covers levels 1–60 with nine combined action-bar slots, a later burst slot, level-specific upgrades, 23 toolkit stages and rank-training checkpoints. Its 33 individual-spell macros are an optional expandable reference. Talent and tome requirements are explicit; Black Arrow's client-data listing remains unverified for live availability. Macro text is checked for length and syntax structure, with browser checks for the controls and clipboard; execution in the Forever client still needs an in-game check. The full guide remains readable offline without JavaScript.

The combined character page shows the saved [Orken Stonewalker Armory](https://worldofwarcraft.blizzard.com/en-us/forever/us/armory/character/orken-stonewalker) profile immediately, then automatically replaces it with the latest response on each page load. The card includes level, specialization, guild, item level, health, mana, professions, companion, and Blizzard's character render. The snapshot also preserves equipped item names and IDs in `character-data.js`. Images are served by Blizzard; the saved text works offline.

`npm start` serves the site and a fixed `/api/character` endpoint on loopback port 8788. The browser requests this endpoint without caching; the endpoint fetches Blizzard on every request, bypassing its cache when supported. Blizzard's own Armory update timing still applies. A failed refresh keeps the saved profile visible and labels it as saved. No credentials are required. The server is needed because Blizzard's Armory response does not grant cross-origin browser access.

The optional `npm run character:refresh` command updates the offline fallback. If necessary, download the public page as HTML and run `npm run character:refresh -- /absolute/path/armory.html`. A failed fetch or parse leaves the existing snapshot intact.

The source is JSON assigned to `characterProfileInitialState` inside the page's `character-profile-mount-initial-state` script. The refresh code parses JSON without executing the page's JavaScript. This is website data rather than a documented public API, so Blizzard layout changes can require parser updates. The page also links item and item-media resources under `partner-us.api.blizzard.net/GameDataService/v1/wow/` with `namespace=static-forever-us`; direct access to those partner endpoints has not been verified.

## Navigation

Every page has a **More ☰** hamburger menu for Home, My Journal, My Quest Log, Roleplaying, Character & Leveling, Crafting Profit, Map, Figures & Factions, Explore Connections and Notable. The crafting page also includes its price documentation. The menu supports keyboard focus, Escape, outside-click dismissal, and direct links into the home page’s panels.

## Project layout

- `index.html`, `timeline.js` / `timeline-core.js`, `styles.css` — the timeline app itself.
- `figures.js`, `connections.js`, `stars.js` — feature panels (figures & factions reference, connection explorer, a read-only list of every ★-flagged entry), each paired with a `*-core.js` module holding the testable logic. The crafting planner caches auction prices in browser storage. Lore panels keep their state in memory — bookmarks and the old reader-editable lore-notes board were both removed for being stuck on one device.
- `volume1/` … `volume4/` — live per-volume `nodes.js`, `links.js`, `timeline.js` data. Only Volume 1 has real seed content so far; the rest are empty until read. A future volume slot can hold either the next Chronicle volume or a novel.
- `quests-data.js` / `quests-core.js` / `quests.js` — the in-game quest log (name, location, a personal note), separate from the book-lore journal above.
- [Recipe profit tracker](professions/README.md) — WoW Forever recipes, materials, and prices for Leatherworking, Cooking, and First Aid.
- `shared/eras.js` — the ordered cosmology spine (the Void → the First War) both timeline axes key off of.
- `.claude/skills/add-lore/` — source reading, entity matching, safe appenders and semantic checks for new book-lore sections (Chronicle or a novel).
- `.claude/skills/log-quest/` — adding an in-game quest to the quest log.
- `tests/` — the Node test suite.

## Adding content

Volume 1's opening (the Void, the Old Gods, and the shaping of Azeroth by the titan Pantheon) is seeded as a working example. Continue reading and add each new section/event directly to the live volume files by following [.claude/skills/add-lore/SKILL.md](.claude/skills/add-lore/SKILL.md). Add new nodes, relationships, and a timeline entry; preserve existing history using the baseline-backed appenders. Run the lore verifier, complete the ownership/event/lore-consistency reviews, and run `npm test`. For in-game quests, use [.claude/skills/log-quest/SKILL.md](.claude/skills/log-quest/SKILL.md) instead.

Repairs to existing content are separate, explicitly requested work.

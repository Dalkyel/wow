---
name: sync-creature-journal
description: Scan KillTrackerForever.lua for newly recorded creature IDs, refresh Orken's cumulative kill counts, and maintain the local creature journal with individually researched Warcraft lore and citations. Use when checking a new save for creatures, importing kill records, researching killed creatures, or updating the bestiary.
---

# Maintain Orken's creature journal

Run from this project's root. The source is a copied SavedVariables file, not a script to execute. Keep gameplay evidence separate from researched world knowledge. The page lives at `bestiary/index.html`.

## Future scans: compare, research, and update

For requests such as “scan the Lua for new creatures” or “update the creature journal,” complete the comparison, import, needed internet research, and local page refresh in one workflow. Do not stop after listing discoveries or ask whether to research them. If the user explicitly requests a read-only check, return the scan results without importing or editing lore.

Before importing, run the read-only comparison against the saved snapshot and lore:

```sh
python3 .claude/skills/sync-creature-journal/scripts/extract_kills.py KillTrackerForever.lua --character 'Orken Stonewalker' --output-dir bestiary --scan
```

Use an explicitly requested source path or character when supplied. Otherwise use the root copy and Orken; the existing `bestiary/kills.json` records his stable GUID, which can also be passed as `--character` if the display name changes. Do not search the player's WoW installation when the project copy is available.

The scan does not write files. It reports `newCreatures`, `increasedKills`, `changedMetadata`, `researchQueue`, decreases, missing IDs, and `safeToImport`. Compare by NPC ID, never by name, array position, total count, or file modification time:

- A previously absent positive-kill ID is a new journal record, even when its name matches an existing creature. Describe it as newly recorded, not necessarily recently killed: the save has no reliable per-kill chronology.
- A higher count for an existing ID updates its cumulative tally and is not a new creature. Use the reported delta for the scan summary; never add the cumulative count to the old total.
- A changed name on an existing ID requires reviewing that identity and its lore, without creating a second entry. Type and rank changes update the gameplay fields and filters; review any prose they contradict.
- `researchQueue` includes missing lore, previously pending research, renamed entries, and unresolved names. Resume that work even if there are no new IDs. An existing `limited` entry is already researched; do not repeatedly research it merely because its published lore is brief.
- A changed character, decreased count, or missing prior ID makes `safeToImport` false. Investigate before replacing history; the reset rules below apply.

If the comparison is safe, import using the command below, research the queue following this skill's source rules, and merge results into `bestiary/lore.json` by ID. Preserve existing prose, sources, and notes; append only genuinely new entries. Keep unresolved research visible and labeled pending when sources cannot establish an identity or context. Regenerate `lore-data.js` after merging, and verify that every imported ID appears on the page with its current tally. A repeat scan must find no new IDs or count increases from the same save and must not duplicate lore or citations.

When nothing changed and no research is pending, report that the journal is current and leave the files alone. On completion report newly recorded names/IDs, increases for existing creatures, metadata corrections, new and remaining research totals, and a link to the journal. No new creature does not mean no new kills.

## Import the character's kills

Use the bundled data-only reader:

```sh
python3 .claude/skills/sync-creature-journal/scripts/extract_kills.py KillTrackerForever.lua --character 'Orken Stonewalker' --output-dir bestiary
```

The reader supports the observed schemas 3 and 7, which share the same character-specific structure: join `global.chars[GUID].kills[NPC_ID]` to `global.npc[NPC_ID]`. It outputs `kills.json`, its offline browser equivalent `kills-data.js`, and unique names in `extracted_enemies.txt`. A character's exact saved name or GUID selects one record; ambiguous matches fail. Preserve NPC IDs as identities even when names repeat. Never sum different characters or add account-wide boss caches, loot, gathering, heat maps, or session counters. Positive character kill counts establish inclusion. Missing names remain unresolved by ID; do not drop their kills.

Do not use a regex over every `name` field: that includes character metadata and NPCs without character kill evidence. Do not run Lua, `eval`, or a general interpreter on imported files. Strict decoding and schema validation must succeed before replacing derived data. If the addon changes its format, inspect it and adapt the reader with a realistic test first. The source remains untouched.

Ask for an updated copy if it is missing. Have the player log out or reload the UI before copying so the addon has flushed its data. A refresh replaces the snapshot from cumulative counts; it never adds the same cumulative total again. The importer rejects a different character, lower counts, or missing previously recorded IDs before replacing outputs. Investigate a reset, truncated save, or changed character; use `--allow-reset` only when the player explicitly wants to replace the existing history.

## Research every imported creature

Compare kill IDs with `bestiary/lore.json`. Research each new or renamed creature individually on the internet, including ordinary wildlife and critters. A generated URL or search attempt is not a verified source. Retrieve and read relevant results, and verify the name and NPC ID against a Forever database when identities are ambiguous. Use Warcraft Wiki for lore and quest text, and Forever Wowhead or other clearly attributed Forever databases for version-specific additions. Search in small batches and back off on rate limits; preserve completed research.

Check the exact Wowhead Forever NPC page by imported ID (`https://www.wowhead.com/forever/npc=NPC_ID`) for additional creature details and related quests. Read linked quest descriptions when they add world context. Separate database/quest facts from player comments; do not turn anecdotal spawn timings, tactics, or disputed skinning reports into confirmed facts. If the page cannot be read, retain other verified sources and state that limitation. Add Wowhead to an entry's citations only after reading the relevant page.

For each ID save the exact imported `name`, a concise original `summary`, `sources` with descriptive `title` and direct `url`, `checkedOn` in YYYY-MM-DD, and `status` (`researched`, `limited`, or `pending`). Optional `habitat`, `race`, and `affiliation` describe sourced world knowledge. Cite support at the entry level. A shared tribe or species page can add context but does not replace checking the individual creature. Simple creatures may only have confirmed habitat and species; mark limited lore honestly. Pending entries remain visible with counts and a clear research label, never invented biographies.

Use Forever's timeframe. Wiki infoboxes often show retail levels, renamed zones, updated factions, pet battles, or Cataclysm deaths. Read Classic/history sections and exclude later events from the entry; do not claim retail mechanics apply to Forever. Where a source says a creature is absent from Forever but the save records its ID, label that discrepancy and verify against a Forever NPC record. Keep RPG and Hearthstone material out unless explicitly identified as non-canon context. Quest dialogue is an attributed account, not proof that every legend is true.

Write as a field journal about the creature's identity, habitat, group, or role in its local story. Do not fabricate Orken's thoughts, conversations, dates, tactics, companions present, or specific kill locations. The count is the addon's credited kill total and can include pet and group credit. Account-wide timestamps and zone sightings do not establish Orken's encounter chronology. Creature types include people, ambient critters, and unusual targets; retain them when the selected character's kill table records them.

Preserve reviewed prose, sources, and notes across imports. Update an entry when evidence changes; never overwrite unrelated quest or roleplaying history. Research only unresolved or materially changed entries on later refreshes. Regenerate the browser lore snapshot from reviewed JSON using `node scripts/sync-creature-lore.cjs`; do not hand-edit it. The publisher validates exact name matches, sources, statuses, and coverage before writing and reports unfinished entries.

## Maintain the rare hunting list

The separate `bestiary/hunt.html` page tracks targets supplied in `Seed.lua`, `ForeverRares.lua`, `Beasts.lua`, and `RareScanner.lua`. It joins `hunt-targets.json` with the current `kills-data.js` by NPC ID at render time. A positive Orken kill count completes a hunting target; account-wide sightings, loot reports, names, and tameability do not establish a kill. New kill imports update hunt progress automatically without rewriting target data. Keep the player's preference: track kills, with tameable creatures marked; do not treat killing a tameable creature as taming it.

For updated target catalogues, copy the explicitly supplied files into `bestiary/hunt-sources/`, preserving original headers, and run `npm run hunts:refresh`. The data-only importer accepts the observed `ns` tables and `PD.BeastList` / `PD.Spots` tables without executing Lua. RareScanner.lua is the supplied `["rare_names"] = {["enUS"] = {...}},` field fragment; parse it as literals, compare by ID, add missing names, and preserve existing metadata and differing names as aliases. It supplies no levels, locations, tameability, or proof of a real rare spawn. Label name-only and test-named entries as unverified, retain same-named different IDs, and keep the RareScanner filter separate from the original Seed/Forever catalogue. Beasts.lua adds all supplied beasts, including ordinary ones; the original hunting catalogue remains filterable. Merge beast details by NPC ID, retain name aliases, family, level ranges, rare/elite flags, attack speed, and teachings. Its normalized 0–1 coordinates become 0–100 percentages; a third area value is a radius, not another coordinate. Name-only spawn spots shared by multiple NPC IDs must not be assigned to an arbitrary variant. Preserve explicit ID-specific areas and unknown levels. A maximum-level filter must include the entire level range. Keep reference coordinates separately attributed when catalogues disagree. Merge IDs once, retain differing names as aliases, apply Forever overrides, preserve nil tameability and zero levels as unknown, distinguish likely tameability, and keep random-spawn targets without fixed pins. Dungeon entrances are not spawn points. `QuestMobs` are explicitly non-rare quest targets in the supplied file; retain their label. Undiscovered entries remain visible without invented locations. Do not add hunt targets to the killed-creature snapshot or fabricate researched lore; previously researched killed creatures can show their existing lore.

Test catalogue changes with `PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s scripts -p 'test_import_hunt_targets.py'` and `node --test tests/creature-hunts.test.cjs`. Verify search, aliases, progress, zone, level, tameability, dungeon, and undiscovered-location filters. Reference data from addon files is not independently verified current spawn information. Preserve data attribution separately from researched lore citations.

## Link creatures with the quest journal

The website relates all recorded creature names to the entire `quests-data.js` at render time through `QuestCore.buildCreatureMatcher`, `findCreatureMentions`, `creaturesMentionedInQuest`, and `relatedQuests`. This is a journal-wide rule, never a special case for one example such as Zalazane. Each applicable quest has a “Creatures mentioned” list gathered from its title, NPCs, objective, and personal note, deduplicated by identity. Importing new names automatically makes their mentions in NPC fields, objectives, personal quest notes, and roleplaying prose link to the bestiary; the creature page lists related quests under “Mentioned in your quests.” Keep the `bestiary/kills-data.js` script available to the home page and the quest data/core scripts available to the bestiary so this also works offline.

Use saved NPC IDs for creature links (`bestiary/index.html#3205` for Zalazane) and stable quest IDs for return links (`index.html#quest=zalazane`). Names shared by multiple IDs lead to a filtered bestiary list; never choose an arbitrary identity. Match full names and supported plurals with word boundaries, preserving source prose and existing links to other lore figures. A quest mention is a relationship, not new kill evidence or proof of a particular same-named NPC. Do not add kills from quest text or alter the player's journal prose to create a link. After a scan introduces names mentioned in quests, verify the forward creature link and the return link that opens the correct quest.

## Verify

Cross-check the number of NPC IDs, distinct names, summed kills, unresolved names, and research coverage. Exercise malformed/truncated input, mixed characters, duplicate creature names, and unsupported executable Lua when changing the importer. Run `python3 -m unittest discover -s .claude/skills/sync-creature-journal/scripts -p 'test_*.py'`, `npm test`, and `git diff --check` after code changes. Check the bestiary's search, creature type, rank, and research filters, sorting, entry navigation, source links, empty results, narrow layout, and offline snapshot. Ranks are independent of creature types: retain normal, elite, rare, rareelite, any newly recorded ranks, and an unrecorded option; never infer a missing rank from a name or a boss cache. Report researched and pending totals separately; never call the journal fully researched while any entry is pending.

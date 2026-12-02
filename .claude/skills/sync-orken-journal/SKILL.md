---
name: sync-orken-journal
description: Read this project's completed WoW quest records, identify new or revised quests and inferred encounters, and synchronize Orken's roleplaying profile, context index, and journal. Use when the player asks to check new game progress, update Orken's history from the files, or sync his journal. This reads quests already logged; adding a newly reported game quest belongs to log-quest.
---

# Sync Orken's journal from completed gameplay

Run from the project root. The player authorizes inferring firsthand visits and encounters from completed objectives and journal accounts, then saving that context in `roleplay/`. Do the reconciliation without asking the player to repeat facts already in the files.

## Read the evidence

Read these files before editing; do not rely on a previous chat summary or a remembered quest count:

- `quests-data.js`: the primary record of completed game quests, in recorded order. Each entry has a stable `id`, `name`, `location`, optional `npcs` and `objective`, and first-person `note`. Read the full objectives and notes, not only names or headers. The introductory comment may be stale.
- `volume0/nodes.js` and `volume0/links.js`: encountered entities and relationships. These can lag behind the quest log or preserve an earlier stage of an encounter. `volume0/timeline.js` is intentionally empty.
- `roleplay/ORKEN.md`: accepted biography, companions, known encounters, and gameplay context.
- `roleplay/COMPLETED_QUEST_CONTEXT.md`: existing quest coverage and continuity notes.
- `roleplay/JOURNAL.md`: existing first-person scenes and original quest state.

Consult `roleplay/LORE_CONTEXT.md` and `roleplay/QUEST_SOURCEBOOK.md` when an updated fact affects their continuity. Book files under `volume1/` through `volume4/` and `figures-data.js` describe reading knowledge, not proof of firsthand visits. The Armory snapshot describes stats and an active pet, not the full companion roster or live location.

For an accurate count and compact ID inventory, this optional read-only command evaluates the project's own data declaration in a fresh VM context:

```sh
node - <<'NODE'
const fs = require('node:fs');
const vm = require('node:vm');
const quests = vm.runInNewContext(
  fs.readFileSync('quests-data.js', 'utf8') + '\nquests',
  Object.create(null), { timeout: 1000 }
);
if (!Array.isArray(quests)) throw new Error('Expected quests array');
const ids = new Set();
for (const q of quests) {
  if (!q.id || ids.has(q.id)) throw new Error('Missing or duplicate quest ID: ' + q.id);
  ids.add(q.id);
}
console.log(JSON.stringify({ count: quests.length, quests: quests.map(
  ({ id, name, location, npcs, objective }) => ({ id, name, location, npcs, objective })
) }, null, 2));
NODE
```

## Identify what changed

Compare every source entry against the existing roleplaying files by quest ID and content. New entries can be inserted at the beginning or middle; never use only the last ID or a count difference. Two stages may share a name, as with `sarkoth` and `sarkoth-2`. Also check revised objectives or notes on already covered quests.

For each new or revised entry, extract the quest, people met, enemies encountered, places visited, objects handled or read, skills learned, observed outcomes, and unresolved promises. Preserve its ID as the provenance key. Separate explicit facts from reasonable inferences and mere mentions.

Use these inference rules:

- A completed delivery or conversation establishes meeting the recipient at the supported turn-in location. A `location` field can describe only the quest's starting zone; read the objective and note for travel elsewhere.
- Killing a named enemy establishes an encounter and defeat, not a conversation, friendship, or discovery of its complete backstory.
- Gathering in a named area establishes a visit there. Returning a recovered cave object establishes entering the cave when the account says so.
- A person, faction, or destination mentioned in dialogue is not automatically met, joined, or visited. Gadrin discussing the Echo Isles does not establish travel to them.
- A promised rescue does not establish recovery; learning a recipe does not establish crafting or deployment; returning a quest object does not mean Orken still owns it.
- Completed listed quests do not prove every possible quest in a zone is finished. Retain the player's separately accepted Valley initiation completion without extending it to other zones.
- Recorded array order is not a timestamp. A backfilled opening quest is not a new current-location anchor. Keep a newer explicit player location if one is available; otherwise describe the last supported turn-in as the latest recorded gameplay location, not live tracking. If chronology is unclear, retain uncertainty.
- New gameplay does not finish, abandon, or advance an original roleplaying quest unless the player reports the relevant actions. Keep the last roleplaying scene distinct from subsequent game progress.

This is local reconciliation. External research is unnecessary unless a material ambiguity cannot be resolved from the files. If needed, research only that ambiguity, matching Forever's era; link the source and distinguish researched world knowledge from Orken's experiences. Preserve uncertain facts rather than inventing an answer.

## Update the roleplaying files

Edit the existing structure, preserving player-authored and accepted material:

1. **`COMPLETED_QUEST_CONTEXT.md`:** reconcile the count and quest table, including enemies, objects, and sublocations found in notes. Add a source ID column or otherwise record stable IDs for changed rows. Revise continuity and limitations that are now stale. Keep original records as the authority.
2. **`ORKEN.md`:** merge new people, places, enemies, factions, objects, and learned abilities into encounter history. Update the latest gameplay context with the location qualification above. Preserve age, Frostwolf history, personality, moral boundary, companion roster, and player-confirmed visits absent from the quest log. Avoid describing an earlier location as still current elsewhere in the same file.
3. **`JOURNAL.md`:** keep the default journal compact: revise its current first-person recap in place, around 100–150 words in one or two flowing paragraphs. Focus on meaningful developments, companions, the latest supported travel/training, and relevant open threads. Do not add a sentence for every quest or keep appending to the recap. Keep the detailed per-quest record in `quests-data.js` and the context table. Preserve existing long prose and original roleplaying scenes as history, collapsed on the webpage; add to that history only for a meaningful story arc or player-reported scene, not every routine batch. Do not invent dialogue, motives, feelings, companions present, routes, dates, or choices absent from the records. Keep factual reconciliation notes outside public blocks.

Use a lightweight provenance marker near each new journal passage, for example:

```markdown
<!-- quest-sync: the-adventurer, the-great-outdoors -->
```

Markers track narrative coverage, not source truth. A preserved history block can cover multiple quest IDs; list each covered ID once. New routine quests need context-table coverage but do not each need archive prose. Record any recap review IDs in a separate `quest-reviewed` comment outside public blocks; do not claim an event is narrated in the archive if it only informed the recap. Preserve original roleplaying scenes and compare actual content even when a marker exists.

If a source record is removed or corrected, remove unsupported claims from derived summaries and annotate affected journal history when necessary; preserve separately player-confirmed facts. Do not silently erase an original roleplaying scene or replace accepted biography because a game record is missing it.

Update `LORE_CONTEXT.md` or `QUEST_SOURCEBOOK.md` only where the new evidence makes an existing statement stale, such as a destination becoming a known visit. Keep original quest hooks as proposals.

## Publish the saved journal to the local webpage

The Quest Log's Roleplaying tab reads generated `roleplay-data.js` offline and `/api/roleplay` when the local server is running. `scripts/sync-roleplay.cjs` produces both views from the same source files.

- Wrap each reader-facing first-person passage in `JOURNAL.md` with `<!-- web-journal:start -->` and `<!-- web-journal:end -->`. Start each block with a `### Entry title`. Keep provenance markers, reconciliation notes, and session state outside those blocks. Existing entries already demonstrate the format.
- The default compact recap lives between `<!-- web-recap:start -->` and `<!-- web-recap:end -->`, with no heading inside. Keep it around 100–150 words and replace it as the story changes. The `web-journal` blocks are the preserved history behind “Read the full journal,” not the default reading view.
- `ORKEN.md` uses `web-companions` and `web-background` start/end markers around public companion bullets and accepted background prose. Preserve those markers. The webpage also reads the Age, Clan, Motivation, Personality, Horde allegiance, and Moral boundary bullets by label; keep those labels when editing facts.
- `roleplay/adventures.json` holds already revealed original adventure premises, objectives with `done` booleans, progress, choices, and outcomes. Valid statuses are `active`, `completed`, and `paused`. Update it only when player-reported actions support the change, keeping it consistent with `JOURNAL.md`. Real quest completion alone never checks off an original objective.
- Future plot hooks and narrator-only notes stay in the research/context files, outside public markers and outside `adventures.json`.
- After source changes, run `npm run roleplay:sync` and inspect `roleplay-data.js` for accurate public content and absence of research or hidden story details. Do not hand-edit that generated file. The live endpoint reads current source files whenever the tab opens; the generated file keeps direct-file and static-server visits current after a reload.

Do not modify `quests-data.js`, `volume0/`, book data, character stats, or app code as part of this skill, apart from regenerating `roleplay-data.js` with the sync command. Logging real quests and expanding the graph use the existing `log-quest` workflow when requested. Do not create an automation or new invented quest during a sync unless the player also requests it.

## Verify and report

- Cross-check new encounters and visits against their source quest IDs, objectives, and notes. Check that latest-location statements and unresolved original quests agree across the updated files.
- Check the actual quest count and ensure no same-name stages were collapsed or backfilled quests skipped in the context index. Confirm the recap remains compact, existing history is preserved, and a second pass would add no duplicate prose or rows.
- Run `git diff --check` and inspect the changed files. Markdown-only synchronization does not require the app test suite.
- Report newly recognized quests, contacts, enemies, and places with links to the updated local files. State material uncertainty briefly. If nothing has changed, say the journal is up to date and avoid making cosmetic edits.

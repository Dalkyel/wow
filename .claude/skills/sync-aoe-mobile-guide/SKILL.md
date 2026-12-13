---
name: sync-aoe-mobile-guide
description: Update Dalkyel’s Age of Empires Mobile guide, account progress, research review and practical playbook from screenshots, notes or a newer guide in this project. Use for AoE Mobile progress and strategy updates; keep this data separate from the WoW journals.
---

# Sync the Age of Empires Mobile guide

Maintain the local page at `aoe-mobile/index.html` and its Markdown sources. This is a separate game inside the existing project. The user is **free-to-play only** and wants city/hero growth, stronger PvP/alliance combat and Town Center progression. No real-money packs, paid subscriptions, paid queues or paid hero acquisition recommendations. Earned Empire Coins are limited; the working reserve is 6,000 unless the user changes it.

## Reader-facing format — user preference

The user wants a human-readable progression guide, not an evidence audit. Put step-by-step civilization (TC14–17), economy and army paths first, with next actions and completion conditions. Start every guide section collapsed by default. Search and an explicit deep link may open the matching section; normal loads must not expand sections. Include practical hero and fourth-march sequences. Use exact in-game talent names where confirmed; label desired effects as effects, not clickable node names. Never identify an unnamed talent by icon alone. Use tables for reference data and spending policies, not as a substitute for ordered instructions.

Maintain a visible “Missing information” section in the progression guide, with prioritized requests for specific game screens and the advancement decision each request helps resolve. Keep it current as gaps are filled; screenshot requests are allowed in this section. Do not put screenshot filenames, image references, provenance, citations, source disagreements, audit/math-verification sections or capture commentary in the master guide, playbook, cheat sheets, tips, account reference or generated page. Keep research notes and citations privately in `aoe-mobile/RESEARCH.md`; do not render it in the reading page. Preserve honest limits with short instructions such as “check the current cost” instead of evidence narration. Do not infer completion from elapsed timers. Apply this format to every future account update.

The index page is an **action-only playbook for this account**. Render only the canonical progression guide (via GUIDE.md), PLAYBOOK.md, CHEATSHEETS.md and TIPS.md. Include personal next steps, recommendations, tips and cheat sheets; keep full rosters, inventories, generic hero procedures, all-hero findings, research and sources in Markdown reference files only. Do not render ACCOUNT.md, HEROES.md, HERO_LIBRARY.md, hero-catalog.json or RESEARCH.md, or add page links/search entries that expose those reference sections. Keep raw/core Governor and account data exclusively in Markdown reference files, especially ACCOUNT.md. Do not render stock balances, troop totals or allocations, power, contribution scores, villager staffing snapshots, aggregate bonuses or saved countdowns, even embedded in advice. Translate those facts into advancement actions. Target levels, purchase requirements, mechanic costs/effects, recommended formations and spending policies may appear when they directly explain the progression plan. Apply this separation to every mobile-game topic, not just heroes.

## Maintained sources

- `../../../AOE_Mobile_Master_Strategy.md`: authoritative current saved account guide. Edit it directly when new evidence changes the account. The user explicitly requests current data only; remove superseded values rather than preserving prior-guide data.
- `aoe-mobile/GUIDE.md`: generated page-facing copy of the canonical file; `npm run aoe:sync` refreshes it. Do not edit the two copies independently.
- `aoe-mobile/PLAYBOOK.md`: next session, milestone roadmap, ordered priorities and blocker decisions derived from the guide and research. Keep recommendations aligned with the current bottleneck and free-to-play goals.
- `aoe-mobile/CHEATSHEETS.md`: quick item/policy reference, speedups, hero investment, research, formations, shops and event decisions. Keep spend/save/release rules synchronized with recommendations. Maintain a dedicated “What not to do” table with the alternative action for each mistake, tailored to the current progression goals.
- `aoe-mobile/EQUIPMENT.md`: Markdown-only researched equipment reference and personal allocation. Keep item mechanics, named alternatives, advancement/gem/ring scope and refund limits separate from owned inventory. Never render this reference; translate recommendations into the action sources. Claim-level citations stay in RESEARCH.md.
- `aoe-mobile/HEROES.md`: Markdown-only general reference for leveling, talent and skill-point procedures, practical early options, gathering choices and hero-specific spending mistakes.
- `aoe-mobile/HERO_LIBRARY.md`: Markdown-only generated individual hero entries; edit `hero-catalog.json` and rerun sync instead of editing the generated file independently.
- `aoe-mobile/TIPS.md`: concrete techniques for queues, gathering, heroes, stamina, events and alliance play, with clear actions and concise applicability limits; supporting sources stay in RESEARCH.md.
- `aoe-mobile/pve-catalog.json`: Markdown-page-excluded curated PvE mode facts, current account progress, sources and unresolved mechanics. Keep Bloodnight Assault’s eligible defense grid separate from normal marches and Battlefield Survivor. Never infer imported stats or a solved stage from a generic mode guide; prioritize placement/card tests and failure diagnosis before spending.
- `aoe-mobile/tree-catalog.json`: curated research dependencies, required ranks, selected rank-specific resource/time/building gates and source confidence; unknown prerequisites stay null. ACCOUNT.md owns account progress.
- `aoe-mobile/TREE_LIBRARY.md`: generated Markdown-only progression-tree reference. `scripts/sync-aoe-trees.cjs` builds it during normal sync; do not render it on the action-only page or edit it independently. Keep graph integrity and partial-coverage labels honest.
- `aoe-mobile/RESEARCH.md`: dated claim-level sources, conflicts, applicability and open mechanics. Keep it outside the generated reading page; use it internally to qualify disputed mechanics.
- `aoe-mobile/ACCOUNT.md`: Markdown-only current account overview, preferences, current unknowns and replacement policy. No progress log, timeline, historical snapshots or old/new comparisons.
- `scripts/sync-aoe-mobile.cjs`: deterministic Markdown-to-static-page generator. `guide.css` and `guide.js` provide styling, search, disclosure and print. Edit the Markdown first; regenerate HTML with `npm run aoe:sync`.

Read the relevant maintained sources before updating. The page hero/cards currently live in the generator template: update these when account observations change and keep account snapshot dates distinct from research dates.

## Ingest evidence

Inspect supplied screenshots directly. Associate each current value with source filename/message, capture date if known, and visible server/season/build where useful. Keep provenance for the current value in RESEARCH.md, not in the reader-facing files or a chronology of superseded values. Do not create an account history or archive unless explicitly asked. Do not invent files for images supplied only in chat.

Separate **observed**, **reported**, **calculated**, **recommended** and **pending** values. Keep one latest recorded value per field, without pretending it is live-verified. Delete obsolete production, inventories, bonuses, power breakdowns, queue timers and derived calculations when the current state invalidates them; use unknown until replaced by suitable evidence. Small or obscured numerals remain uncertain. Count only visible pack rows and label partial inventory totals as lower bounds. Generic resource chests with matching names/counts across tabs are one shared pool; output descriptions follow the selected resource. Count each stack once and verify the use preview. Keep unopened packs, banked balances and cargo still gathering separate. Code unlock spending is not inventory stock; a Market exchange-limit bonus is not an exchange-rate bonus. Request clarification only where ambiguity blocks a consequential recommendation; continue independent updates.

Record occupied/available queues, current-to-target levels, displayed timer, alliance-help count and research rank only if shown. Never mark a timer complete from elapsed time. A running upgrade has already been paid; do not calculate a fresh deficit for it from the reduced bank balance. A purchase preview establishes a quote, not a completed purchase. Distinguish current building level from its upgrade target, equipped skills from available pools, partial hero rank from complete stars, hero level from skill level, and total troops from garrison/deployment. Re-importing an image must not duplicate gains, spending or progress.

When screenshots conflict, use the latest applicable capture and remove the superseded value. If chronology/applicability cannot be established, mark the field unconfirmed rather than displaying competing account snapshots. Values may decrease legitimately; do not sum snapshots or overwrite a newer capture with an older one.

## Corroborate mechanics

Research new or materially changed mechanics and revisit sources whose assumptions drive a new recommendation. Prefer current official rules/patch notes when available, then traceable community data and independent tests. Open the supporting page; a search snippet or another page linking it is insufficient for an exact number. In RESEARCH.md, cite the exact URL near the claim and record check date, source type and game version/season when stated. Search linked guides selectively; do not label every reference freshly verified after checking only a few.

Track coverage explicitly: corroborated by community sources, contradictory, outdated/version-dependent, or pending account verification. Two pages from one domain are not independent corroboration. Detailed publisher mechanics were not readable in the initial official-site check. Do not claim official confirmation without it.

## Hero research and material mechanics

Use the current claim-level notes in RESEARCH.md rather than treating a past research summary as permanently verified. The individual hero pages and dedicated pool guide support options at levels 25, 38 and 56; do not restore a universal level-45 full-pool claim. Advanced pool options at 56 do not establish a universal level-56 minimum for every gathering talent. Arithmetic agreement does not validate a talent-point earning formula or a connected node route.

Match talents to the signature/equipped effects’ actual Might, Strategy or Armor scaling and the hero’s current job. Style labels alone are insufficient. Support-slot talents contribute, but check role scope and unique-effect restrictions. Do not use the database’s demo rankings, simulator or automatic optimal builds as evidence of a best investment. Keep current acquisition, rank, unlock-item, reset and upgrade quotes distinct from database availability.

Maintain `aoe-mobile/HEROES.md` as the general step-by-step hero-development guide. Maintain `aoe-mobile/hero-catalog.json` as the structured catalog of factual pools and editorial role/talent directions; `scripts/sync-aoe-heroes.cjs` generates `HERO_LIBRARY.md` during the normal page sync. Include all catalog entries without assuming ownership; preview heroes stay explicitly on hold. When the user shares a new roster, replace current account fields and update personal allocations from current levels, ranks, tree connections, points and material stock. A displayed level cap constrains every recommended unlock: do not fund level-56 options at cap 55. Skill-point stock is shared; keep commander, signature and both customizable slots distinct. Red dots do not establish remaining talent points, and icons without tooltips do not conclusively identify a skill. Recommend reachable priorities without inventing exact node clicks or purchase quantities from missing prices. Do not silently replace the general library with only the owned roster.

## Internal calculation checks

Recalculate resource budgets, shared chest totals, troop loads, remaining research dependencies and currency reserves when their inputs change. Keep formulas, source disagreements and verification notes in RESEARCH.md. Translate the result into a clear next action in the progression guide; do not add a visible audit section.

## Reconcile and derive actions

The user explicitly prefers actionable decision tables like the attached inventory/spending reference. Keep **Cheat sheets**, **Recommendations** and **Tips & tricks** separately accessible. The main inventory table uses two columns: item and recommended policy. Cover resource types/packs, each speedup category, scrolls, medals, XP, skill points, earned coins, stamina and other relevant inventory. State what to spend/save and what useful milestone releases it. Do not replace the reference with prose summaries, historical deficit calculations or generic requests for screenshots.

Recommendations name who/what receives priority for this roster and stage, why, what waits and when priorities change. Tips give an action and benefit, rather than rephrasing the master guide. Research their mechanics while distinguishing strategy judgment from sourced facts. Mark untested timing, eligibility or item behavior as conditional. A reference image of a guide establishes requested format/content, not current game-state evidence.

Update the consolidation’s changed fields, retaining qualifiers where evidence is incomplete. Recalculate dependent numbers: resource-specific deficits including prerequisites, shared choice-pack pools counted once, earned-coin reserve, VIP XP gap, troop capacities and speedup totals. Specialized speedups cannot substitute for another category. Do not add displayed bonuses twice or confuse percentage points with relative gain. Use observed gathering return per whole round trip and comparable combat reports to evaluate results.

Update the playbook’s next actions, roadmap and cheat sheets from those facts. Balance TC prerequisites and the gathering economy with the fourth-march path and one effective archer formation; use alliance objectives and sustainable healing for PvP decisions. Explain material tradeoffs rather than maximizing every goal at once. Do not spread XP/medals across the roster without a concrete unlock, promise an exact talent path without the connected tree, or assume later-season heroes and systems are available. Purchases and in-game execution are not part of this file-update workflow.

Replace the current account overview and dependent advice in place. Do not append progress entries, old/new comparisons, power-growth tables, purchase history or update timelines. Keep mechanics citations and research dates in RESEARCH.md, distinct from account history. Re-importing identical evidence must not change the saved state.

## Regenerate and verify

Run `npm run aoe:sync`, then `node --test tests/aoe-mobile.test.cjs`. The generator supports headings, paragraphs, flat lists, tables, inline bold/code and links; raw HTML is escaped. Extend it deliberately if new syntax is needed. No network dependency is needed to read the page, and updates must remain readable without JavaScript.

Check that the guide, priorities, cheat sheets, tips, private account tables and generated hero/cards agree. Verify the render allowlist excludes generic hero research and the full account reference. Check in-page anchors after removing reference navigation. Confirm the main civilization, economy and army paths contain ordered actions and completion conditions. Verify that no image references, citations or audit prose appear in the generated page, and that RESEARCH.md is excluded. For substantial layout or interaction changes, preview desktop and narrow screens, search, disclosure, deep links and print. For ordinary data updates, deterministic generation and targeted checks suffice. Finish with what changed, unresolved mechanics and the local page link; ask only for missing evidence that would change the next recommendation.

## Partner recommendation preference

Give a default owned-hero combination for each purpose using published pairings, matching bonuses, skill scope and current investment. Explain why it works. Do not require exhaustive partner trials before recommending or developing a sound pair. Use comparable reports only for a specific unresolved matchup or close investment. Separate recommended formations from recorded deployment; never invent exact damage superiority from matching bonuses or demo simulations.

---
name: sync-aoe-mobile-guide
description: Update Dalkyel’s Age of Empires Mobile guide, account progress, research review and practical playbook from screenshots, notes or a newer guide in this project. Use for AoE Mobile progress and strategy updates; keep this data separate from the WoW journals.
---

# Sync the Age of Empires Mobile guide

Maintain the local page at `aoe-mobile/index.html` and its Markdown sources. This is a separate game inside the existing project. The user is **free-to-play only** and wants city/hero growth, stronger PvP/alliance combat and Town Center progression. No real-money packs, paid subscriptions, paid queues or paid hero acquisition recommendations. Earned Empire Coins are limited; the working reserve is 6,000 unless the user changes it.

## Maintained sources

- `AOE_Mobile_Master_Strategy_V7.md`: original user baseline; preserve it unchanged.
- `aoe-mobile/GUIDE.md`: complete maintained consolidation, initialized with all 18 V7 sections. Update relevant sections as evidence arrives, keeping the full reference useful; preserve displaced account history in the progress log.
- `aoe-mobile/PLAYBOOK.md`: next session, milestone roadmap, tips and cheat sheets derived from the consolidation and research. Keep recommendations aligned with the current bottleneck and free-to-play goals.
- `aoe-mobile/CHEATSHEETS.md`: quick item/policy reference, speedups, hero investment, research, formations, shops and event decisions. Keep spend/save/release rules synchronized with recommendations.
- `aoe-mobile/TIPS.md`: concrete techniques for queues, gathering, heroes, stamina, events and alliance play, with supporting sources and applicability limits.
- `aoe-mobile/RESEARCH.md`: dated claim-level sources, conflicts, applicability and open mechanics. It qualifies disputed claims in the consolidation.
- `aoe-mobile/PROGRESS.md`: dated evidence history, last observed fields, user preferences, outstanding screenshots and update notes.
- `scripts/sync-aoe-mobile.cjs`: deterministic Markdown-to-static-page generator. `guide.css` and `guide.js` provide styling, search, disclosure and print. Edit the Markdown first; regenerate HTML with `npm run aoe:sync`.

Read the relevant maintained sources before updating. The page hero/cards currently live in the generator template: update these when account observations change and keep account snapshot dates distinct from research dates.

## Ingest evidence

Inspect supplied screenshots directly. Record source filename/message, capture date if known, server/season/build if visible, and exactly what is established. If persistent screenshot copies are useful and available, place only task-relevant images in `aoe-mobile/evidence/` and reference their paths in the log. Do not invent files for images supplied only in chat; identify the message instead.

Separate **observed**, **V7-reported**, **historical**, **calculated**, **recommended** and **pending** values. Small or obscured numerals remain uncertain. Request a clearer image only where the ambiguity blocks a consequential recommendation; continue independent updates. Original screenshots for V7 are not present, so its values are reported observations rather than independently reviewed images.

Never mark a timer complete from elapsed time. A purchase preview establishes a quote, not a completed purchase. Distinguish current building level from its upgrade target, equipped skills from available pools, partial hero rank from complete stars, hero level from skill level, and total troops from garrison/deployment. Re-importing an image must not duplicate gains, spending or progress.

When screenshots conflict, retain both observations with their dates and explain which is used. A new current value need not monotonically increase: resources, power, troops and inventory may decrease legitimately. Do not silently sum snapshots or overwrite newer captures with older ones.

## Corroborate mechanics

Research new or materially changed mechanics and revisit sources whose assumptions drive a new recommendation. Prefer current official rules/patch notes when available, then traceable community data and independent tests. Open the supporting page; a search snippet or another page linking it is insufficient for an exact number. Cite the exact URL near the claim, record check date, source type and game version/season when stated. Search linked guides selectively; do not label every reference freshly verified after checking only a few.

Track coverage explicitly: corroborated by community sources, contradictory, outdated/version-dependent, or pending account verification. Two pages from one domain are not independent corroboration. Detailed publisher mechanics were not readable in the initial official-site check. Do not claim official confirmation without it.

Known conflicts to revisit only with suitable evidence:

- VIP conversion: V7 reports an actual 1:1 purchase; an external guide says 1:10. Use the account-observed rate until the current purchase preview establishes otherwise.
- VIP thresholds also conflict: the external F2P blueprint lists VIP6 at 90,000 versus V7’s 52,500. Use the current account preview; do not silently substitute external thresholds.
- Promotion/event advice conflicts: an older community promotion page says no MGE points; the publisher’s 2024 event explanation and newer community MGE page include promotion. Use current event rules. Wheel stage/day and chest thresholds are also version-dependent.
- Gathering25–36 versus 56+: recommendations refer to different stages; neither proves a particular node is unlocked. Trace the current connected talent tree, required spent points, explicit level gates, Tavern cap and XP cost.
- Talent resets: old FAQ 100 coins versus newer free reset. Inspect confirmation; do not spend just to test.
- Skill percentages: a level 40 database effect is not the account’s current level 1 effect.
- Josephine: structured pages report Warrior, swords/archers; another guide’s prose calls her Tactician. Client classification resolves account applicability.
- AOEMDB simulator, meta squads and automatic builds were marked demo/calibration in the initial research. Do not choose investments from their scores; recheck that notice before ever relying on those tools.
- Promotion costs must come from the current promotion panel, not subtraction of training prices. University/season gates remain separate from research dependencies.

## Reconcile and derive actions

The user explicitly prefers actionable decision tables like the attached inventory/spending reference. Keep **Cheat sheets**, **Recommendations** and **Tips & tricks** separately accessible. The main inventory table uses two columns: item and recommended policy. Cover resource types/packs, each speedup category, scrolls, medals, XP, skill points, earned coins, stamina and other relevant inventory. State what to spend/save and what useful milestone releases it. Do not replace the reference with prose summaries, historical deficit calculations or generic requests for screenshots.

Recommendations name who/what receives priority for this roster and stage, why, what waits and when priorities change. Tips give an action and benefit, rather than rephrasing the master guide. Research their mechanics while distinguishing strategy judgment from sourced facts. Mark untested timing, eligibility or item behavior as conditional. A reference image of a guide establishes requested format/content, not current game-state evidence.

Update the consolidation’s changed fields, retaining qualifiers where evidence is incomplete. Recalculate dependent numbers: resource-specific deficits including prerequisites, shared choice-pack pools counted once, earned-coin reserve, VIP XP gap, troop capacities and speedup totals. Specialized speedups cannot substitute for another category. Do not add displayed bonuses twice or confuse percentage points with relative gain. Use observed gathering return per whole round trip and comparable combat reports to evaluate results.

Update the playbook’s next actions, roadmap and cheat sheets from those facts. Balance TC prerequisites and the gathering economy with the fourth-march path and one effective archer formation; use alliance objectives and sustainable healing for PvP decisions. Explain material tradeoffs rather than maximizing every goal at once. Do not spread XP/medals across the roster without a concrete unlock, promise an exact talent path without the connected tree, or assume later-season heroes and systems are available. Purchases and in-game execution are not part of this file-update workflow.

Append a dated progress entry naming evidence, old/new fields, uncertainties and resulting recommendation changes. Preserve a readable history without storing unrelated account identifiers or credentials. Same evidence plus same interpretation should yield no duplicate entry or changed state.

## Regenerate and verify

Run `npm run aoe:sync`, then `node --test tests/aoe-mobile.test.cjs`. The generator supports headings, paragraphs, flat lists, tables, inline bold/code and links; raw HTML is escaped. Extend it deliberately if new syntax is needed. No network dependency is needed to read the page, and updates must remain readable without JavaScript.

Check for contradictions across the guide, playbook, research, progress and generated hero/cards. For substantial layout or interaction changes, preview desktop and narrow screens, search, disclosure, deep links and print. For ordinary data updates, deterministic generation and targeted checks suffice. Finish with what changed, unresolved mechanics and the local page link; ask only for missing evidence that would change the next recommendation.

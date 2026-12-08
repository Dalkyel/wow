---
name: sync-aoe-mobile-guide
description: Update Dalkyel’s Age of Empires Mobile guide, account progress, research review and practical playbook from screenshots, notes or a newer guide in this project. Use for AoE Mobile progress and strategy updates; keep this data separate from the WoW journals.
---

# Sync the Age of Empires Mobile guide

Maintain the local page at `aoe-mobile/index.html` and its Markdown sources. This is a separate game inside the existing project. The user is **free-to-play only** and wants city/hero growth, stronger PvP/alliance combat and Town Center progression. No real-money packs, paid subscriptions, paid queues or paid hero acquisition recommendations. Earned Empire Coins are limited; the working reserve is 6,000 unless the user changes it.

## Maintained sources

- `../../../AOE_Mobile_Master_Strategy.md`: authoritative current saved account guide. Edit it directly when new evidence changes the account. The user explicitly requests current data only; remove superseded values rather than preserving prior-guide data.
- `aoe-mobile/GUIDE.md`: generated page-facing copy of the canonical file; `npm run aoe:sync` refreshes it. Do not edit the two copies independently.
- `aoe-mobile/PLAYBOOK.md`: next session, milestone roadmap, tips and cheat sheets derived from the consolidation and research. Keep recommendations aligned with the current bottleneck and free-to-play goals.
- `aoe-mobile/CHEATSHEETS.md`: quick item/policy reference, speedups, hero investment, research, formations, shops and event decisions. Keep spend/save/release rules synchronized with recommendations.
- `aoe-mobile/TIPS.md`: concrete techniques for queues, gathering, heroes, stamina, events and alliance play, with supporting sources and applicability limits.
- `aoe-mobile/RESEARCH.md`: dated claim-level sources, conflicts, applicability and open mechanics. It qualifies disputed claims in the consolidation.
- `aoe-mobile/ACCOUNT.md`: current account overview, preferences, current unknowns and replacement policy. No progress log, timeline, historical snapshots or old/new comparisons.
- `scripts/sync-aoe-mobile.cjs`: deterministic Markdown-to-static-page generator. `guide.css` and `guide.js` provide styling, search, disclosure and print. Edit the Markdown first; regenerate HTML with `npm run aoe:sync`.

Read the relevant maintained sources before updating. The page hero/cards currently live in the generator template: update these when account observations change and keep account snapshot dates distinct from research dates.

## Ingest evidence

Inspect supplied screenshots directly. Associate each current value with source filename/message, capture date if known, and visible server/season/build where useful. Keep provenance for the current value, not a chronology of superseded values. Do not create an account history or archive unless explicitly asked. Do not invent files for images supplied only in chat.

Separate **observed**, **reported**, **calculated**, **recommended** and **pending** values. Keep one latest recorded value per field, without pretending it is live-verified. Delete obsolete production, inventories, bonuses, power breakdowns, queue timers and derived calculations when the current state invalidates them; use unknown until replaced by suitable evidence. Small or obscured numerals remain uncertain. Count only visible pack rows and label partial inventory totals as lower bounds. Generic resource chests with matching names/counts across tabs are one shared pool; output descriptions follow the selected resource. Count each stack once and verify the use preview. Keep unopened packs, banked balances and cargo still gathering separate. Code unlock spending is not inventory stock; a Market exchange-limit bonus is not an exchange-rate bonus. Request clarification only where ambiguity blocks a consequential recommendation; continue independent updates.

Record occupied/available queues, current-to-target levels, displayed timer, alliance-help count and research rank only if shown. Never mark a timer complete from elapsed time. A running upgrade has already been paid; do not calculate a fresh deficit for it from the reduced bank balance. A purchase preview establishes a quote, not a completed purchase. Distinguish current building level from its upgrade target, equipped skills from available pools, partial hero rank from complete stars, hero level from skill level, and total troops from garrison/deployment. Re-importing an image must not duplicate gains, spending or progress.

When screenshots conflict, use the latest applicable capture and remove the superseded value. If chronology/applicability cannot be established, mark the field unconfirmed rather than displaying competing account snapshots. Values may decrease legitimately; do not sum snapshots or overwrite a newer capture with an older one.

## Corroborate mechanics

Research new or materially changed mechanics and revisit sources whose assumptions drive a new recommendation. Prefer current official rules/patch notes when available, then traceable community data and independent tests. Open the supporting page; a search snippet or another page linking it is insufficient for an exact number. Cite the exact URL near the claim, record check date, source type and game version/season when stated. Search linked guides selectively; do not label every reference freshly verified after checking only a few.

Track coverage explicitly: corroborated by community sources, contradictory, outdated/version-dependent, or pending account verification. Two pages from one domain are not independent corroboration. Detailed publisher mechanics were not readable in the initial official-site check. Do not claim official confirmation without it.

Known conflicts to revisit only with suitable evidence:

- VIP conversion: V7 reports an actual 1:1 purchase; an external guide says 1:10. Use the account-observed rate until the current purchase preview establishes otherwise.
- VIP6 threshold: IMG_7652–7653 directly show 52.5K for this account, resolving the external 90,000 disagreement. Displayed 27.9K XP is rounded; do not treat its purchase gap as exact.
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

Replace the current account overview and dependent advice in place. Do not append progress entries, old/new comparisons, power-growth tables, purchase history or update timelines. Keep mechanics citations and research dates where useful, distinct from account history. Re-importing identical evidence must not change the saved state.

## Regenerate and verify

Run `npm run aoe:sync`, then `node --test tests/aoe-mobile.test.cjs`. The generator supports headings, paragraphs, flat lists, tables, inline bold/code and links; raw HTML is escaped. Extend it deliberately if new syntax is needed. No network dependency is needed to read the page, and updates must remain readable without JavaScript.

Check for contradictions across the guide, playbook, research, progress and generated hero/cards. For substantial layout or interaction changes, preview desktop and narrow screens, search, disclosure, deep links and print. For ordinary data updates, deterministic generation and targeted checks suffice. Finish with what changed, unresolved mechanics and the local page link; ask only for missing evidence that would change the next recommendation.

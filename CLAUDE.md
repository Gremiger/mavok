# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

A phone-first PWA for managing a D&D 5.5e (2024 rules) Barbarian character (Mavok). All data lives in LocalStorage — no backend, no auth, no database. Deployed as a static export to Vercel (every push to `main` deploys). Don't move it to another domain/host casually: LocalStorage is per-origin, so a new origin starts every phone with no saved data — any move needs an export/Drive backup on each device first.

**Language**: Spanish UI labels, English D&D terms (Rage, Perception, etc.).

## Source of Truth: 5etools

`../dnd/5etools-src` is the **sole authoritative source** for all D&D 5.5e (XPHB/2024) rules, mechanics, and reference data in this project — feature text, progression tables, weapon/armor stats, conditions, mastery properties, feats, subclass features, spell data, everything. Never rely on training-data memory of D&D rules; always check `5etools-src` first.

- Before adding, fixing, or verifying any rules-derived content (a feature description, a level table, a damage value, a mechanic), grep `../dnd/5etools-src/data/` for the canonical text or values.
- If existing app data conflicts with `5etools-src`, the app is wrong — fix the app to match, not the other way around.
- If `5etools-src` doesn't have something the app needs, say so explicitly rather than inventing plausible-sounding D&D content.
- The app is XPHB-only (magic items: XDMG). `5etools-src` also carries other books' content for the same class — e.g. World of Warcraft (`WoW`) Barbarian subclasses and the "Totems" class-feature variant. The extractor filters those out on purpose; don't pull them in unless asked.
- To update: `git -C ../dnd/5etools-src pull --ff-only`, re-extract, then review `git diff src/data/` — the diff is what actually changes in the app. Last updated to v2.41.4 (2026-12-04).

## Commands

```bash
npm run dev          # Start dev server
npm run build        # Static export to out/ (must pass for deploy)
npm run lint         # ESLint
npm test             # Vitest, single run
npx tsc --noEmit     # Type check without emitting
```

Adding or upgrading packages: npm 10 crashes on this tree with `Cannot read properties of null (reading 'edgesOut')` (its resolver trips on jsdom's optional `@napi-rs/canvas` peer). Use `npx npm@11 install …` / `npx npm@11 audit fix` instead.

Tests are colocated as `*.test.ts` next to the source file they cover (e.g. `src/lib/migrations.test.ts`), run via Vitest. Verify changes by running `npx tsc --noEmit && npm run build && npm run lint && npm test`. **Always include lint** — `tsc`/`build`/`test` do not catch React Hooks ordering violations (see Key Constraints below); only `npm run lint`'s `react-hooks/rules-of-hooks` rule does. A change that skips lint can look clean and still ship a real bug.

Current test coverage: `migrations.ts` (the full version chain and backup pruning), `recalculate.ts`, and the pure roll/penalty helpers (`attackRoll.ts`, `hitDice.ts`, `exhaustion.ts`, `rollStats.ts`). A few components have tests too (`src/components/**/*.test.tsx`, rendered with `react-dom/client` + `act`, no Testing Library), but verifying UI changes still means running the app (dev server + a real browser, or an MCP browser tool) and exercising the flow.

`npm run lint` should report 0 errors. Two lines (in `useCharacter.ts` and `useTheme.ts`, both reading `localStorage` on mount) carry a scoped `eslint-disable-next-line react-hooks/set-state-in-effect` with an inline justification — that's deliberate (localStorage is unavailable during this static-export app's build-time prerender pass), not new debt. Don't remove those comments, and don't add a similar suppression elsewhere without the same SSR/localStorage justification.

## Commit Messages

Never include a "Co-authored-by" (or similar attribution) trailer in commit messages for this repo.

## Architecture

**Static export SPA**: Next.js 16 with `output: 'export'`. Everything is `"use client"` — no server components, no API routes. The app is a single page (`src/app/page.tsx`) with 6 tabs (Ficha, Combate, Inventario, Notas, Enciclopedia, Ajustes) rendered conditionally via state, not routes. Only Ficha and Combate are imported eagerly; Inventario, Notas, Enciclopedia and Ajustes go through `next/dynamic` and are prefetched on idle (`onIdle` in `page.tsx`), which keeps the 5etools datasets (spells, magic items, feats) out of the startup bundle (645 → 367 kB gzip). Keep it that way: importing a big `src/data/` file from an eager tab, or from a `src/lib/` helper an eager tab uses, puts it back into startup. The 3D dice engine is likewise preloaded on idle (`preloadDiceBox()` in `src/lib/diceBox.ts`), only when `diceRollMode` is `"3d"` and after the character has loaded (`#dice-box-canvas` doesn't exist before).

**State flow**: `useCharacter()` hook → wraps LocalStorage reads/writes → provides `character` object + update functions → shared via `CharacterContext` (React context). All tabs consume this context. Saving is automatic but debounced: a change is written 300 ms after the last update, and any still-pending write is flushed on `visibilitychange`/`pagehide`/unmount. Only *pending* writes are flushed — that's what keeps Ajustes' "restore backup → reload" from being overwritten by the in-memory character, so don't turn the flush into an unconditional save. `saveCharacter()` returns `false` when the write fails (storage full); `useCharacter` then shows a persistent `save-failed` toast until a write succeeds, and `lastSaved` (Ajustes' "Guardado" indicator) only advances on a real write. Splitting `CharacterContext` into state/updaters was evaluated and rejected: every consumer reads `character`, none is memoized, and note editing uses local drafts, so it wouldn't save a render.

Other LocalStorage keys (not part of `Character`, no migration needed): `mavok_settings` (`AppSettings`), `mavok_backup_pre_migration_v<N>_<timestamp>` (the 5 newest are kept — prune by timestamp, never by string sort: `"v10_"` sorts before `"v9_"`), `mavok_roll_history` (last 5 `DiceRoll`s from `DiceRoller`), `mavok_roll_stats` (d20 tally — `src/lib/rollStats.ts`) `mavok_combat_round` (`useCombatRound`, 0/absent = not in combat) `mavok_turn_used` (table mode's per-turn checklist, cleared whenever the round changes) and `mavok_rage_start_round` (round the current Rage began, for table mode's Rage round count; cleared when Rage or combat ends) `mavok_turn_marks` (`{ attacks, forcedSaves, riders, lightHit }`: attacks spent this turn, how many of them were Grapple/Shove (no attack roll, so Reckless stays available), and once-per-turn damage riders spent, cleared whenever the round changes) and `mavok_shake_roll` (`"1"` when shake-to-roll is on in `DiceRoller`). `useCombatRound` is mounted once, by `CombatRoundProvider` in `page.tsx`; read it through `useCombatRoundContext()` so Combate and the quick-actions FAB share the same turn. These are read in `useState` initializers, which is safe only because the components reading them mount after the character loads (never during the prerender).

**Rules automation** (`src/lib/ruleEdges.ts`): rule-given Advantage/Disadvantage (`ruleEdge` — Rage, Reckless, Danger Sense, Feral Instinct, Large Form, unconditional condition effects), on-hit damage riders (Divine Fury, Frenzy), where each feature is listed in Combate (`featureTiming`), and Rage ending on Incapacitated (`endRageIfIncapacitated`, applied in `useCharacter.updateCombat`). Check new rules against 5etools text before adding them here; situational effects stay as hints in `RollEdgeToggle`. Strength limits (Grapple/Shove DC, jumps, carrying capacity) and current Speed live in `src/lib/strength.ts`. Damage taken goes through `applyDamage` (`src/lib/damage.ts`): reductions, then Resistance, then temp HP (XPHB order).

**Rolls**: every roll in the app goes through `rollDiceMode` / `rollD20WithRuleEdge` (`src/lib/rollWithMode.ts`), which is where d20 stats are recorded and the player's one-shot Advantage/Disadvantage (`src/lib/rollEdge.ts`, set from `RollEdgeToggle`) is consumed and combined with rule-given advantage (they cancel, per XPHB) — a new roll path that bypasses them won't be counted or affected. Use `keptD20()` (`src/lib/dice.ts`) for the face that counts, never `Math.max` of the rolls.

**Data model**: Single JSON blob per character in LocalStorage (key: `mavok_character_<id>`). The `Character` type in `src/lib/types.ts` is the source of truth. Has a `_version` field for migrations.

**Versioned migrations** (`src/lib/migrations.ts`): When the data model changes, add a migration function keyed by the new version number, increment `CURRENT_DATA_VERSION` in `types.ts`. On load, `storage.ts` auto-detects old data, backs it up, and runs the migration chain. Migration failures preserve original data — never bricks the app.

**5etools reference data** (`src/data/`): Static TypeScript files extracted from `../dnd/5etools-src/data/` via `scripts/extract-5etools.ts`. Contains conditions, actions, skills, weapons, armor, gear, mastery properties, feats, spells, magic items, species, backgrounds, variant rules (the rules glossary), barbarian progression, and subclass data — these files are fully generated, committed to git as-is, and should not be hand-edited (re-extraction overwrites them). Hand-maintained exceptions (the extractor never writes them): `src/data/translations-es.ts` (Spanish texts for the Enciclopedia's language toggle; covers conditions, actions, skills and spells only — a spell added or reworded upstream stays in English until its entry is updated here), `src/data/dice-themes.ts` (the curated 3D dice theme catalog), `src/data/changelog.ts` (the in-app version history shown in Ajustes — add an entry, newest first, when shipping user-visible changes), `src/data/mavok-default.ts` (Mavok's specific starting character data, not generic 5etools reference data) and `src/data/condition-groups.ts` (Spanish-language UI groupings for the Combat tab's condition picker — deliberately kept out of `conditions.ts` so re-extraction can never delete it; a prior version had this grouping inline in `conditions.ts` and a re-extraction silently wiped it). Re-extract with `npx tsx scripts/extract-5etools.ts` if the 5etools source changes. Feature references are pipe strings with fixed positions — class features `name|class|classSource|level[|featureSource]`, subclass features `name|class|classSource|subclassShortName|subclassSource|level[|featureSource]`. Parse the level by position, never as "the last field": 5etools started appending a source (`Totems|Barbarian|XPHB|3|WoW`), and reading the last field produced a `level: null` feature with no description.

**Theming**: Four themes (Piedra Viva — the default —, Cumbre Helada, Pergamino, Furia de Sangre; list in `THEME_META`, `src/hooks/useTheme.ts`) via CSS custom properties on `[data-theme]` attribute. Variables defined in `globals.css`, toggled via `useTheme()` hook. Tailwind classes reference them as `bg-background`, `text-accent`, `bg-card`, etc.

**Service worker cache-busting** (`scripts/generate-sw.ts`): Runs automatically via the `prebuild` npm script before every `npm run build`. It stamps `public/sw.js`'s `STATIC_CACHE` constant with the current git commit hash. This means `public/sw.js` will show as modified after every build — that's expected, not a stray change, and should be committed alongside whatever code change triggered the rebuild. `networkFirstWithFallback` in that same generated file must cache each navigation under its own `request` object (`cache.put(request, ...)`), never a hardcoded string key — an earlier version keyed every navigation to the literal string `"/index.html"`, which meant visiting a different static page (e.g. `/print`) online silently overwrote the cached homepage, and the next offline load served the wrong page. Cache-first also covers `/assets/` (3D dice textures, `ammo.wasm`): without it the 3D roller fails offline. `vercel.json` serves `sw.js` with `Cache-Control: no-store` so updates are picked up — any other host must replicate that header.

**Shared flows**: every Rage button goes through `useToggleRage()` (`src/hooks/useRage.ts`), which spends the use and the Bonus Action. the short/long rest modals live in `src/components/rest/RestModals.tsx` and are opened from both Combate and Ajustes — change rest rules there, once. `HpModal`'s toast carries "Deshacer", which restores the HP/temp HP the modal opened with. `TableMode` (Combate's "Mesa") is portalled to `<body>` and is a full-screen layer at `z-index: 90`: above the nav (50) and the FAB (40), below `Modal` (100), so the HP sheet opens on top of it; it holds a Screen Wake Lock while open. Its turn assistant (`TurnGuide`) is built from `turnSteps()` (`src/lib/turnGuide.ts`, pure and tested) over state CombatTab already tracks (`useCombatRound` marks, turn checklist, Rage); its buttons call the same handlers as the rest of Combate (`onTurnAction`), so a new turn option goes in `turnSteps` plus one `case` there. Any full-screen overlay must be portalled the same way (`TableMode`, `DramaticCheck`, `WeaponRadial`'s wheel): the tabs live inside `motion.main`, which is transformed and `drag="x"`, so a `position: fixed` child there is re-anchored to it and its scroll gestures drag the page sideways.

**Share card / print**: `src/lib/shareCard.ts` draws the character card on a canvas using the active theme's CSS variables and the real font family names. The card is rendered *before* the share button is shown, because iOS Safari rejects `navigator.share` once awaits have consumed the user gesture — keep `shareFile()` the first await in its click handler. `/print` (`src/app/print/page.tsx`) carries its own scoped `<style>` (ink palette over any theme, `@page` A4 with a 12 mm margin, no `min-height` in print so small overflows don't add blank sheets); check page breaks with a real PDF (e.g. headless Chrome `page.pdf()`), not just the screen view.

**UI building blocks**: `Modal` (`src/components/ui/Modal.tsx`) is a Vaul bottom sheet — every modal in the app rises from the bottom and drags down to close; keep its `open/onClose/title` API so call sites stay untouched. `LottieArt` plays the Lottie illustrations in `src/lottie/` (player and artwork are lazy chunks; pure black in the art is recoloured to `--fg` by CSS). `HandDrawn` draws rough-notation ink over text (quest strike-throughs). HP and coins use `@number-flow/react`; the HP flourish replays via `getAnimations()` instead of remounting, so the digit roll isn't cut.

## Key Constraints

- `output: 'export'` means no `getServerSideProps`, no API routes, no dynamic routes, no `next/image` optimization — all images must use `unoptimized: true`.
- The `Character` interface **must** stay backward-compatible or have a migration. Old data on users' phones will break without one.
- D&D progression data (barbarian levels, subclass features, rage counts) is hardcoded in `src/data/barbarian-progression.ts` and `src/data/subclasses.ts` — not computed from rules. All 4 XPHB subclasses and 20 levels are covered.
- `recalculate.ts` recomputes derived values (attack bonuses, AC, saves, mastery DCs) when attributes or proficiency change. Call it after any ASI/level-up that modifies ability scores.
- Rage slots are tracked as `boolean[]` (`slots` field on `rpiRages`), not derived from `remaining`. Each slot toggles independently.
- **Hooks must be called before any conditional early return** (e.g. `if (!character) return null;`), never after — every component in `src/components/tabs/` and several in `src/components/notes/` guard on `character` being non-null this way, and it's tempting to add a new `useState`/`useEffect`/custom hook (like `useLongPress`) further down near the code that uses it, after the guard. That violates React's Rules of Hooks and this project has hit real bugs from it. `npx tsc --noEmit` and `npm run build` do not catch this — only `npm run lint` does.
- Same reason: don't call `setState` synchronously inside a `useEffect` body (`react-hooks/set-state-in-effect`) — if you need to reset local state when a prop changes (e.g. a modal's "open" prop), compare against a `prevProp` state value and call `setState` directly in the render body, not in an effect. `QuickActionsPicker.tsx` does this for its `open`/`selected` props.
- `combat.exhaustionLevel` (0-6) penalizes d20 tests via `exhaustionPenalty()` (`src/lib/exhaustion.ts`), applied additively at each roll-and-display site (attack rolls, ability checks, saves, skills — see `AttackRow.tsx`, `SheetTab.tsx`). Never fold it into `saveTotal`/`skillTotal`/`abilityModifier` (`src/lib/utils.ts`) — those also compute passive scores (`passivePerception` etc.), which are not d20 tests and must stay unpenalized.

## Adding a New Data Model Field

1. Add the field to the interface in `src/lib/types.ts`
2. Increment `CURRENT_DATA_VERSION`
3. Add a migration in `src/lib/migrations.ts` that backfills the field from old data
4. Update `src/data/mavok-default.ts` with the field
5. Verify: `npx tsc --noEmit && npm run build && npm run lint && npm test`

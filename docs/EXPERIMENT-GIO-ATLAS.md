# Experiment: GIO ATLAS

## Purpose

A separate investigative workspace at /atlas in field-playground. It makes FIELD's source-backed game facts and archive intelligence inspectable without replacing or modifying the main playground.

## Current architecture

- **Relay owns facts and archive journalism.** ATLAS is a read-only consumer of field.gio.v1 and field.gio.journalism.v1.
- **Laboratory owns validation and analytical development.** Its GIO parity harness compares the laboratory assembler with the relay assembler against shared fixtures and route states. ATLAS must not fork those calculations.
- **Clients consume shared outputs.** The page presents the relay's approved clauses, claim receipts, archive windows, alternatives, team callbacks, beat notebooks and R2 status. It does not synthesize those findings.
- **Spatial work remains separate.** The current canvas scene is illustrative; GIO v1 is not a player-tracking feed. Measured spatial animation requires a separately validated event/tracking source and identity/timestamp joins.

## Live read-only routes

- GET /v2/games?sport=...&date=... — slate selection.
- GET /v2/gio?sport=...&date=...&event=... — canonical field.gio.v1 factual record.
- GET /v2/gio/journalism?sport=...&date=...&event=... — archive-backed field.gio.journalism.v1 record. The relay requires a matching finalized archive row; pre-game and live games are not eligible.

ATLAS validates both schemas, uses bounded requests, preserves relay error responses and displays source/provenance information. The browser does not write to the relay or archive.

## Archive journalism contract

The journalism page now displays the relay's own:
- selected story shape and archive comparison window;
- brief text and numeral-budget result;
- clauses with role, claim kind and full receipt;
- measured facts, source references, method, sample, date window, alternatives and limitations;
- team callbacks and team beat threads;
- player-memory count and R2 process status, without treating an empty array as proof of no player history.

The page deliberately shows a failed/not-finalized response as unavailable rather than substituting illustrative prose. It does not make client-side causal claims or independently recompute archive percentiles, rematch flips, expectation delivery or team threads.

## Current maturity limits (checked 2026-12-29)

- Pass 2 archive journalism is on the relay and its consumers. Team callbacks are present in the contract and are decoded by Tonight; the deployed-page rendering of a callback still needs a live dossier browser probe.
- Player memory is not yet a usable live feature. The relay's actorMemory is currently empty and /v2/gio/player remains unrouted.
- The BSD confirmed-lineup backfill is in progress. The latest recorded run (2026-12-28 21:02Z) reports 999 of 1,784 incident matches with lineups.json, 775 remaining. The player-memory reader is downstream of the completed capture/backfill and its route work.
- Cross-provider player identity, spatial shot fingerprints and sport-specific intelligence remain distinct workstreams. Do not infer player identity from names alone or equate unlike metrics across sports.

## Existing comparison workspace

The four-record investigation set and Compare games panel remain a deliberately limited descriptive tool. It compares score and matching leader measures only within the same sport/league, and withholds missing or semantically incompatible values. It is not the FIELD intelligence engine; the relay and laboratory own that work.

## Verification

- npm run test:gio: GIO client contract, request, provenance, comparison and archive-journalism tests.
- npm run build: production build.
- node scripts/gio-live-smoke.mjs: read-only relay slate/GIO check.
- node scripts/gio-atlas-browser-smoke.mjs: Chromium browser check for the ATLAS route.
- The GitHub Actions workflow .github/workflows/gio-atlas-check.yml runs these checks for relevant pull requests.

## Boundaries

- No production relay or laboratory writes from ATLAS.
- No client-side reimplementation of relay/laboratory analysis.
- No invented player/provider IDs, no conversion of missing values to zero, and no inference from absent records.
- No tactical/spatial claim from illustrative canvas positions.
- /atlas stays separate from the playground's root page.

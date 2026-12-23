# Experiment: GIO ATLAS

## Question
Can a complementary GIO investigative workspace make cross-sport, cross-team and cross-season relationships explorable while routing every investigation toward journalism?

## Scope
A standalone SolidJS route at `/atlas` in field-playground. Includes investigation scoping, concept/entity graph, season archaeology, spatial preview, Blender scene-brief export, editorial brief generation and research trail.

## Explicit non-goals
- No production integration or live GIO API calls.
- No fabricated statistics or claims presented as real.
- No direct modification of the main FIELD application surface.
- No claim that the canvas preview is WebGPU or that JSON export is a Blender project.

## Done condition
A built and browser-exercised route that renders, supports the core interactions, exports a scene brief and creates a journalism brief. Any data-dependent claim remains explicitly illustrative until connected to validated GIO sources.

## Initial implementation
SolidJS page and scoped visual system. Research fixtures are explicitly labeled illustrative. Spatial preview uses Canvas 2D with WebGPU capability detection; Blender integration is represented by an exportable scene contract.

## Graduation
Not graduating yet: the data/evidence contract and real GIO adapters remain unimplemented. This experiment is intentionally isolated in field-playground.

## Live GIO integration (2026-12-23)

The ATLAS route now reads the existing production relay, without writes:
- `GET https://field-relay-nba.jeffunglesbee.workers.dev/v2/games?sport=<sport>&date=<YYYY-MM-DD>` to load the day's slate.
- `GET https://field-relay-nba.jeffunglesbee.workers.dev/v2/gio?sport=<sport>&date=<YYYY-MM-DD>&event=<id>` to read one canonical `field.gio.v1` record.
- `src/gio-client.js` validates the schema and required identity fields, enforces a 12-second timeout, preserves relay errors and creates a source-bound evidence ledger from non-null values and GIO provenance.
- The journalism handoff now uses a factual note with observed facts separated from interpretation. It explicitly refuses to imply causality or tactical conclusions from one record.
- `/v2/games` slate discovery is read-only and auto-selects the first returned game; users can override the event ID or choose another game from the loaded slate.

### Integration boundaries
- The GIO contract is pull-only and factual (ADR-002 / Rule F). ATLAS is a consumer; it does not duplicate feed ingestion, analytics or intelligence calculations.
- GIO v1 is not a tracking feed. Player coordinates, trajectories, pressure maps and spatial animation remain illustrative until a separate tracking/event source is joined with validated identity and timestamps.
- Step 2a's additional scoreboard/team/probable fields are treated as optional. The relay's 2026-12-23 step-2a record says deployment/live verification remains separate; ATLAS does not assume those fields exist.
- Null/absent fields are omitted from the evidence ledger, never converted to zero or a negative claim.
- Evidence is source-reported, not independently corroborated. Cross-sport comparisons must compare semantically valid measures and cannot equate raw scores or unlike statistics.

### Verification
- `npm run test:gio`: unit tests for schema validation, invalid payloads, request construction, relay errors, evidence provenance and slate shape.
- `npm run build`: Vite production build.
- `node scripts/gio-live-smoke.mjs`: read-only live slate request; when the slate contains a game, fetches and validates the first GIO record.
- GitHub Actions runs these checks on the prototype branch.


## Multi-game comparison vertical slice (2026-12-23)

A new isolated branch, `gio-atlas-multigame`, adds the first real comparison workflow on top of the live GIO integration.

- The existing session-scoped investigation set (maximum four records) now feeds a dedicated **Compare games** workspace.
- `buildGioComparison` compares score margin and combined score only when both records share the same sport and league and all four score values are present and numeric.
- Leader comparisons require the same named player, the same leader category, numeric display values, and the same sport/league.
- Shared team names are surfaced as identity intersections; no provider ID is invented or inferred.
- Cross-sport/cross-league numeric comparisons are withheld, and absent scores remain unknown rather than becoming zero.
- Every comparison carries its basis and an explicit limitation when no semantically valid measure is available.
- The UI reports the saved record count, all pair counts, comparable pair counts, shared team identities, metric deltas and comparison limitations.

This is descriptive comparison only. It does not claim tactical causation, normalize unlike statistics, or persist the investigation beyond the browser session.

### Verification added

Unit tests cover same-league score and leader comparisons, shared-team detection, cross-sport withholding, missing-score handling and the single-record case. GitHub Actions browser/build verification is pending the pull request check.

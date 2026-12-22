# Experiments — status index

One-line status per experiment. Full reasoning lives in each experiment's
own file, or in `docs/outbox/` for the batch entries — this is the
"what's actually done" view, not the reasoning.

| Experiment | Status | Result |
|---|---|---|
| [`nfl-live-frankenstein-3d`](EXPERIMENT-nfl-live-frankenstein-3d.md) | Built | An NFL game in three.js from ESPN's live play-by-play: ball on the measured line of scrimmage, catch and end spots, score, clock, down and distance and the players ESPN names are measured; the other players are a labelled template stretched from one real Big Data Bowl play. Reads a new relay route, `GET /nfl/live/plays` (relay `c2b8a5ce`, deployed), through the viewer's FIELD Handoff connector, plus a recorded Replay. 22 browser checks and 26 unit checks, each with its denominator; 5 page mutants and 16 unit mutants all caught. Not verified on a game in progress (the game ended before deploy). |
| [`desk-ambient-rebuild`](EXPERIMENT-desk-ambient-rebuild.md) | **Done** | Split result — skeleton/render-state bugs: structurally prevented (`<Switch>`). CSS containment bugs: not prevented by the framework, still needs a shared primitive + verification. |
| [`live-reconciliation`](EXPERIMENT-live-reconciliation.md) | **Done** | Confirmed via real DOM node-reference identity — `deskStore` + `reconcile()` genuinely prevents unnecessary remounts. Took finding a real bug in `DeskCard`'s own `<Switch>` (checking `.loading`, true on every refetch) before the answer was visible. |
| [`pickem-derived-state`](EXPERIMENT-pickem-derived-state.md) | **Done** | Real-browser confirmed — a pick shows `pending`, then auto-resolves to `correct`/`incorrect` once the game goes final. |
| [`production-gaps-2026-07-25`](EXPERIMENT-production-gaps-2026-07-25.md) | **Done (5/5 live-confirmed)** | Watchlist, transition toast (`<Portal>`), date browser, URL-persisted date, BroadcastChannel sync. Real finding: `createSignal(new Set())` silently fails to notify on `.add()`/`.delete()`; `createStore` doesn't have that trap. |
| `solidjs-mechanisms` ([outbox](outbox/chat-update-2026-07-25-solidjs-mechanisms.md)) | **Done** | Six primitives: `createRoot` disposal, `untrack`, drag-reorder via `produce()`, `batch`, `lazy`+`Suspense`, three-source derived state (`Agreement`/`CrossCheck`). |
| `solid-primitives-batch-2` ([outbox](outbox/cc-session-2026-07-25-solid-primitives-batch-2.md)) | **Done** | Seven: `createContext`, `createSelector` (O(1) proven with live per-row eval counters), `lazy`+`ErrorBoundary` composition, `mergeProps`/`splitProps`, `startTransition` on the *shared* signal, `createComputed` (fires pre-render, timestamped), `indexArray` vs `mapArray`. |
| `playground-novel-patterns` ([outbox](outbox/cc-session-2026-07-25-playground-novel-patterns.md)) | **Done** | `ErrorBoundaryDemo` (sync throws vs `resource.error` are fully separate paths — neither catches the other), `DrillDown` (resource sourced from another resource, `undefined` as "don't fetch yet"), `TransitionDemo`. |
| `personal-product-surfaces` ([outbox](outbox/cc-session-2026-07-25-personal-product-surfaces.md)) | **Done** | `PickStreak`, `Calibration` (Brier score), `CompareToRelay`, `LocalNoteLayer`, `MultiDateTrend`. Found and fixed the `PropsDemo` crash that blanked the whole app, and the real root cause of the Seasons disappearance. |
| `orthogonal-mechanisms` ([outbox](outbox/cc-session-2026-07-25-solid-primitives-batch-2.md)) | **Done** | `UndoStackDemo`, `WorkerBridgeDemo`, `PollDeltaFeed`, `ReplayDemo`, `LatencyHistogram`. Both flagged risk overlaps verified clean — delta feed observes pre-reconcile rather than intercepting; the global fetch wrapper preserves Response pass-through and rethrow, so `.error` guards still hold. |
| [`seasons-ground-mockups`](EXPERIMENT-seasons-ground-mockups.md) | Built | Product-concept mockups, not architecture tests. Seasons: MLB + MLS real and live; World Cup real but concluded; NFL/EPL sample. Ground: pure UI mockup. |
| [`chip-density-stress`](EXPERIMENT-chip-density-stress.md) | Considered, not started | Same bug class as `desk-ambient-rebuild`. |
| [`fieldjs-module-migration`](EXPERIMENT-fieldjs-module-migration.md) | Considered, not started | Different kind of task; never a live edit path from here. |
| [`nfl-drive-chart-3d`](EXPERIMENT-nfl-drive-chart-3d.md) | Built | three.js drive charts with all 22 players played through every recorded frame (10 Hz, measured speed and body orientation): 164 drives, 839 tracked plays, 134,779 frames, every render position asserted against the capture, 89 mutations, a hosted build under the 16 MiB page cap, a layout that holds from 320 px wide to 1920 (asserted at 14 window sizes, nothing on top of the canvas), and four fitted views and a Follow ball that hold all 22 players and the ball on every frame of every play. Tracking covers 79% of plays. |
| [`nfl-mnf-5s-hipoly`](EXPERIMENT-nfl-mnf-5s-hipoly.md) | Built | Five seconds (51 frames at 10 Hz) of one Monday-night play, TEN at BUF 2022-09-19, the largest |EPA| of the game, as a high-poly three.js render: 34,890 triangles per player, 773,948 for 22 players and the ball, from the archive's captured positions, speed and body orientation. Three fitted cameras plus free orbit; 11 browser checks, each with its denominator, and a lens mutant that turns the six framing checks red. Frame rate on a real GPU not measured. |

**Adding a new one:** new file as `EXPERIMENT-{name}.md`, same shape as
the existing ones (question, scope, explicit non-goals, done condition
that accepts either outcome as valid) — then add a row here. Don't skip
the row; this table existing at all is the point. Batch work that lives
in `docs/outbox/` still gets a row, linked to the outbox entry — this
index went stale on 2026-07-25 precisely because four batches (20+
components) shipped without one.

## Graduation status — per `OPERATING-MODE.md`'s checkpoint rule

**Nothing has graduated to `jubilant-bassoon` or `field-relay-nba`.**
Stated explicitly rather than left silent, which is the failure mode
that rule exists to prevent. Confirmed, un-graduated findings:

- `<Switch>`-based render-state exclusivity
- shared chip/pill primitive
- `createStore` + `reconcile()` for live polling
- **`.error`-before-accessor guards on every resource consumer** — added
  today, the highest-value candidate: production FIELD has the same
  silent-subtree-removal exposure, and this is what caused the blank
  artifacts here
- top-level `<ErrorBoundary>` around the app tree

Whether any of these gets a real CC-CMD is Jeff's call. The rule only
requires the call be made and written down, not that it happen
automatically.

## Verification harnesses

- `scripts/verify-reconciliation.mjs` + `.github/workflows/reconciliation-check-v3.yml`
  — real build, static serve, Playwright `page.route()` across three poll
  stages (pregame/live/final). Eleven checks across five experiments.
- `scripts/verify-artifact.mjs` + `.github/workflows/artifact-check.yml`
  — **the deliverable check.** Builds the artifact exactly as shipped,
  loads it at an opaque origin (matching the Claude.ai sandbox, so relay
  fetches fail the same way), asserts `#root` actually has children and
  that page/console errors are zero. Added after three blank artifacts
  shipped on the strength of clean builds alone.
- `scripts/verify-outcomes-sync.mjs`, `verify-url-load.mjs`,
  `verify-broadcast-isolated.mjs` — narrower, isolated checks.

Extend an existing harness before reaching for a new one.

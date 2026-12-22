# FIELD Basketball Mid-Poly WebGPU

A reusable, sandbox-only basketball replay renderer. It borrows the scene/camera/transport approach from FIELD's NFL 3D replay and Babylon.js WebGPU football/soccer/NHL prototypes, but uses a sport-specific half-court coordinate model and basketball action timeline.

## Run

Serve this directory over HTTP(S) (not `file://`):

```sh
python3 -m http.server 4173
# open http://localhost:4173/prototypes/basketball-mid-poly-webgpu/
```

No build step or credentials are required. Babylon.js is loaded from its public CDN. WebGPU is attempted first; WebGL2 is used when WebGPU is unavailable.

## Data source and limits

- Default game: New York Knicks at Cleveland Cavaliers, December 21, 2026; NBA CDN game ID `0022600411`.
- Primary feed: `https://cdn.nba.com/static/json/liveData/playbyplay/playbyplay_{gameId}.json`.
- Verified fallback: ESPN summary endpoint for event `401910160`, acquired at deploy time only after checking the ESPN event ID, home/away teams and a minimum play count. The resulting static payload is normalized through a separate ESPN adapter into the same FIELD event contract. ESPN's `NY` team code is mapped to FIELD's canonical `NYK` identity; provider IDs and provider team codes remain namespaced.
- An earlier NBA CDN probe observed 585 actions and 152 actions with x/y coordinates for the game. The NBA CDN can intermittently return HTTP 403 from cloud/relay egress.
- Source loading now records each attempted path (browser-direct NBA CDN, then FIELD NBA relay), the selected source, and per-source failure details. A replay is loaded only from a real PBP payload; if both paths fail, the UI reports both failures and does not fabricate a timeline. The relay attempt is diagnostic/failover plumbing, not a claim that the Worker currently succeeds.
- NBA PBP action x/y are event-level spatial anchors, not continuous optical tracking. The coordinate mapping is a renderer normalization to the regulation court; it is not a calibration claim.
- FIELD now maintains a canonical identity for this prototype game: `field:nba:2026-12-21:NYK-CLE`, mapping NBA game ID `0022600411` to ESPN event ID `401910160`. These provider IDs are opaque and must only be used with their own provider adapters. The NBA mapping is supported by the NBA game page; the ESPN event ID is corroborated by an independent matchup listing that links to ESPN's event URL. The live ESPN summary payload still requires a successful identity probe before any ESPN adapter is promoted.
- The normalized event contract is source-neutral: source and source event ID, period/clock, event type/subtype, actor, team, result, score, coordinates and provenance. The original source action remains attached as `raw` for auditability. The ESPN adapter is implemented for event-level play-by-play. ESPN summary plays do not provide measured x/y anchors in this adapter; their spatial positions remain unavailable/inferred. No continuous optical player tracking is claimed.
- ESPN summary participants are extracted into a **partial event-participant roster**, not a complete roster or verified five-man lineup. Five player rigs per side remain visual formation slots; names are attached only when the player appears in the event participant data. Their on-court membership, spacing, heading, body pose and movement between events are **inferred**.
- When a source has no measured x/y anchors, the renderer uses broad event-context zones (e.g. free-throw line, restricted area, three-point perimeter, mid-range, rebound area). Each is tagged **INFERRED**, includes its heuristic reason and a low confidence estimate, and is never promoted to measured tracking. Events without a usable team/event context remain unavailable.
- The ball is measured only at actions carrying source x/y. Between those anchors its position is interpolated/inferred. Shot flight arcs and ball height are inferred.
- This is an exploratory FIELD sandbox. It does not change production relay/client contracts or imply commercial source clearance.

## Renderer contract

`src/basketball-renderer.js` exports `BasketballRenderer`:
- `init(canvas)` selects WebGPU then WebGL2 fallback.
- `setGame(game)` configures court, teams, player rigs and source metadata.
- `renderFrame(frame)` applies a normalized event frame and updates measured/inferred overlays.
- `setCamera(preset)` supports broadcast, overhead, sideline and follow-ball views.
- `dispose()` releases scene and engine resources.

`src/nba-feed.js` is the source adapter and normalization boundary. It does not leak NBA CDN payload shape into the renderer.

## Provenance legend

- **MEASURED** — event fields and raw x/y directly present in NBA PBP.
- **INTERPOLATED** — ball position estimated between measured event anchors.
- **INFERRED** — player placement, player movement, pose, ball height and shot flight path reconstructed for visualization.
- **UNAVAILABLE** — no source value; never silently substituted with a claimed measurement.


## Preview deployment resilience

The GitHub Pages workflow treats live NBA CDN access as optional. It tries the NBA CDN and FIELD relay, validates that a response contains a non-empty `game.actions` array, and caches the last verified real payload with GitHub Actions cache. If both live sources fail, the workflow reuses that cached payload when available. If no cached payload exists yet, it still publishes the renderer and a small availability status file rather than failing the deployment.

The browser loader prefers the same-origin published payload, then tries the NBA CDN and FIELD relay. It never fabricates play-by-play events. A cached replay is labelled as a published/last-known-good payload, and source failures remain visible in the UI.


### Alternate replay endpoint probe

The Pages workflow now runs diagnostic-only checks against ESPN's CDN play-by-play and site summary endpoints, NBA Stats `playbyplayv3`, and the NBA CDN box score endpoint before attempting the normal replay acquisition. These probes report HTTP status and response shape; they do not silently substitute a different feed or change replay provenance. ESPN event mapping and payload normalization must be verified before that source can be promoted to a renderer adapter.


### Event-context spatial inference (December 22, 2026)

When ESPN provides no x/y, `src/spatial-inference.js` places only the event marker into a broad court zone using the event description and team/period. It does not estimate a player's exact location or reconstruct tracking. Every output is marked `inferred`, includes a reason and heuristic confidence, and uses a canonical court orientation that is explicitly a display convention. Timeouts, period markers, and other non-spatial events remain unavailable. Measured NBA coordinates and interpolation between measured anchors retain precedence over these heuristics.

ESPN participants are collected into a partial participant list from the plays. This is not a complete roster, active lineup, or on-court five.

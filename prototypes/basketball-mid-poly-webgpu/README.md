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

- Default game: NBA CDN game ID `0022600355`, the real game used by FIELD's 2026-12-15 basketball source probe.
- Feed: `https://cdn.nba.com/static/json/liveData/playbyplay/playbyplay_{gameId}.json`.
- The probe observed 585 actions and 152 actions with x/y coordinates for that game. The NBA CDN can intermittently return HTTP 403 from cloud/relay egress. This prototype tries the browser-direct feed and reports failure rather than fabricating a fallback.
- NBA CDN PBP action x/y are the only player/ball spatial anchors used here. They are event coordinates, not continuous optical tracking. The coordinate mapping is a renderer normalization to the regulation court; the page labels the mapping and the raw feed source.
- Five player rigs per side are visual roster/formation placeholders. NBA PBP does not provide continuous x/y for all ten players, nor a verified live five-man on-court set in the current FIELD contract. Their locations, spacing, heading, body pose and movement between events are **inferred** from the event anchor and a stable formation. They are not presented as measured tracking.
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

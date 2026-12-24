# Lessons Learned — FIELD 3D WebGPU & Hybrid Tracking Prototypes

Consolidated engineering, data, animation, and deployment lessons from building and publishing the standalone 3D replay prototypes across **NHL**, **Soccer**, **NBA**, and **NFL** in `jeffunglesbee-create/field-playground`.

**Related files:**
- Live review gallery: https://jeffunglesbee-create.github.io/field-playground/
- Review guide: [`prototypes/REVIEW.md`](../prototypes/REVIEW.md)
- Technical handoff: [`prototypes/HANDOFF-FRANKENSTEIN-CLAUDE-CODE.md`](../prototypes/HANDOFF-FRANKENSTEIN-CLAUDE-CODE.md)
- Prototype index: [`prototypes/README.md`](../prototypes/README.md)

---

## 1. Data Sources & Live Tracking Reality

Only **NHL** offers free, live, multi-player optical/tracking coordinates. Every other major sport requires a hybrid ("Frankenstein") approach unless licensed commercially.

| Sport | Free Live Measured Data | Free Multi-Player Tracking? | Key Gotchas Discovered |
|---|---|---|---|
| **NHL** | 10 Hz skaters + goalies + puck (`wsr.nhle.com/sprites/`) | **Yes — live & free** | Returns HTTP **403** without `Referer: https://www.nhl.com/`, `Origin: https://www.nhl.com`, and a browser UA. Coords are inches `0..2400 × 0..1020` → `(x-1200)/24`, `(y-510)/24`. |
| **Soccer** | BSD live WS `livedata` (`coordinates: [{x, y}]`, length `0`/`1`/`4`) + post-match `shotmap` | **Historical only** (SkillCorner Open Data, StatsBomb 360) | BSD WS `210143` is **`IDENTIFIER-LESS`** (no player IDs). `coordinates[0]` is newest; `[1..3]` are the rolling trail. In post-match JSON, `shotmap[].pos` (target-goal-relative per team) and `incidents[].sequence[].pos` use **different coordinate frames**, and `shotmap[].gm.x` is always `0`. SkillCorner `.jsonl` tracking files are Git LFS — fetch byte ranges from `media.githubusercontent.com` using `accept-ranges: bytes` instead of downloading 89 MB. |
| **NBA** | ESPN live `summary?event=...` shot `(x, y)` feet from rim + shooters/assisters/starters | **No** (SportVU is historical/commercial) | Free throws emit sentinel coord `x = -214748340` — filter `x < -100`. Half-court ESPN width is `0..50` (`25` = rim center) and `y` = distance from attacked baseline. Map to `94×50 ft` court (hoops at `±41.75`): home `wx = 41.75 - cy, wz = cx - 25`; away `wx = -41.75 + cy, wz = 25 - cx`. |
| **NFL** | ESPN live PBP, yard lines, down/dist, live WP; Tank01 live player stats | **No** (Big Data Bowl is historical 10 Hz NGS only) | Live NFL NGS (Zebra RFID) is 10 Hz and requires enterprise licensing (~\$50K+/yr+). There is no free/low-cost live tracking feed at any frequency. |

---

## 2. The "Frankenstein Hybrid" Pattern & Honest Absence

- **Separate measured from synthesized layers in both code and UI.** Every render should display clear provenance badges (`MEASURED`, `HYBRID GRAFT`, `TACTICAL SOLVER`).
- **Never guess player identities on identifier-less feeds.** Use tactical role codes (`GK`, `CB`, `CM`, `ST`) on BSD `210143`, reserving player names for event-anchored or measured-ID feeds.
- **Keep decisive actors anchored to the real event.** When grafting a donor tracking cluster (SkillCorner `1886347`) onto another match (Liverpool–Tottenham whole-90), keep GKs anchored to their goal line and the named shooter/assister on the real shot/chain curve while warping the other ~18–20 players from the donor clip.
- **Always ship an A/B toggle** (`Hybrid Template` ↔ `Solver Only` / `Event Anchored`) so reviewers can directly judge whether grafted motion improves readability and realism.
- **Match direction via mirroring + ball anchor offset:** Mirror `X` by attacking side (`+1`/`-1`), `Z` by ball side, and translate by `(bx - mirrorX * donorBallX, bz - mirrorZ * donorBallZ)` scaled softly (`0.50–0.65`) to keep players in bounds.

---

## 3. Babylon.js `9.40` WebGPU Gotchas

1. **Bracket manual renders with `beginFrame()` / `endFrame()`.** Calling `scene.render()` manually in a custom loop without `engine.beginFrame()` / `engine.endFrame()` caused WebGPU to show **only HTML player labels** over a blank canvas.
2. **Guard `engine.setSize(w, h)`.** Calling `resize()`/`setSize()` unconditionally every frame thrashes the WebGPU swapchain. Only resize when `w !== lastW || h !== lastH`.
3. **Avoid `MeshBuilder.ExtrudePolygon`.** It throws `ReferenceError: earcut is not defined` unless global `earcut` is bundled. Build slabs with `CreateBox` or explicit `VertexData`.
4. **Always timeout-guard `WebGPUEngine.initAsync()`.** Babylon.js fetches `glslang`/`twgsl` from `https://cdn.babylonjs.com`. On mobile or restricted WebViews, that call can hang silently and leave a blank viewport. Wrap `IsSupportedAsync` and `initAsync()` in `Promise.race` timeouts (e.g., `1200 ms` / `2500 ms`) to fall back cleanly to `WebGL2 Fallback`.
5. **Validate every kit property before building rigs.** A mismatch (`pants`/`numFill`/`numStroke` vs. `shorts`/`number`/`outline`) passed `undefined` into `BABYLON.Color3.FromHexString()`, crashing silently with `Cannot read properties of undefined (reading 'substring')`. Build checks should assert all referenced `kit.*` keys exist across every team palette entry.
6. **Check `DynamicTexture` orientation against the camera.** `CreateGround` UV orientation put the NBA center-court `"C"` logo and sideline text upside-down from the `Broadcast` camera until rotated `Math.PI` inside `g.save() / g.translate() / g.rotate(Math.PI) / g.restore()`.
7. **Always wrap top-level async init in `.catch()`** and show a visible error overlay instead of failing silently to a blank canvas.

---

## 4. Animation & Rendering Smoothing

- **Pool player rigs (`ensureRigs()`).** Disposing and recreating 22 multi-mesh rigs + `DynamicTexture` jersey numbers on every event switch causes a noticeable hitch. Only rebuild rigs on kit or name-toggle changes; swap only arc ribbons and anchor targets on event changes.
- **Upgrade 10 Hz tracks with Catmull-Rom cubic splines.** Linear interpolation between 10 Hz samples leaves tiny velocity kinks every 0.1 s.
- **Use fractional `Vector3.Lerp` along ball arcs.** Stepping with `Math.floor(u * (pts.length - 1))` looks visibly choppy, especially during `Slow-Mo · 0.35×`.
- **Use continuous velocity-coupled `stridePhase`.** Advance stride phase by `simDt * f(speed)` so feet slow naturally during slow-mo instead of freezing or jumping.
- **Smooth facing angles and poses.** Use shortest-angle `wrapAngle` / `lerpAngle` (prevents 180° snap-flipping) and `lerpPose` with frame-rate-independent exponential damping (`1 - Math.exp(-k * dt)`).
- **Drive the loop with `performance.now()` + `requestAnimationFrame`.** Keep any fallback `setTimeout` long (`120 ms`) so it does not double-step against `rAF`.
- **Stagger nearby floating nameplates vertically.** Simple screen-space collision offsetting (`|dx| < 58 && |dy| < 16 → py -= 16`) cleans up crowded paint/box clusters.
- **Optional `BABYLON.FxaaPostProcess`** (wrapped in `try/catch`) softens jagged court/pitch lines at low cost.

---

## 5. Early Three.js & Scene Geometry Fixes

- **Prevent buried or inverted ground planes.** On the NHL Three.js prototype, `subSlab` beveled top (`+0.13`) covered the ice mesh (`+0.02`), and `rotateX(+Math.PI/2)` flipped the normal `-Y`. Lower the slab, rotate `-Math.PI/2`, and use `DoubleSide`.
- **Illuminate physical goal lamps, not just nearby point lights.** Animating only a `PointLight` offset from the lamp left the bulb dark; align the light to the bulb and animate `emissiveColor` + a halo sphere.
- **Use explicit theme-synced inline colors for overlay controls.** Utility opacity classes broke in Arena Night mode and hid zoom/playback buttons.

---

## 6. Cross-Viewer Compatibility, GitHub Pages & Build Hygiene

1. **Never rely on `gstatic.com/antigravity/web/dev/tailwindcss.min.js` in published HTML.** That script only works inside Antigravity; on GitHub Pages and external browsers, buttons and panels fall back to unstyled defaults. Use **self-contained inline CSS** (verified by checking `hasGstatic: false`).
2. **Add `<link rel="icon" href="data:," />`** to avoid benign `favicon.ico` 404 console errors.
3. **GitHub's file viewer does not render HTML** (and ~9 MB files exceed inline limits). Host prototypes on **GitHub Pages** for instant desktop/mobile review.
4. **Check `github-pages` environment branch policies.** On `field-playground`, adding a Pages workflow on a new branch (`review/3d-renders`) failed in ~4 s with `log not found` because the environment only allowed `main` and `basketball-mid-poly-webgpu`. Adding the branch via `POST /environments/github-pages/deployment-branch-policies` resolved it immediately.
5. **Re-run Pages preview workflow after `main` deploys** if `main`'s playground workflow overwrites the shared Pages site.
6. **Remember template-literal escaping when slicing JS builders.** Slicing source lines out of a backtick template string retains `` \` `` and `\${`; unescape them and always run `new Function(appJs)` as a build gate.

---

## 7. Next Rung on the Ladder

1. **Shared Replay Schema + Single Thin WebGPU Renderer** — replace duplicated ~9 MB monolithic HTML files with one cached renderer and **10–70 KB sport-agnostic JSON** replay packets (`sport`, `venue`, `kits`, `roster`, `events`, `frames`, per-layer `provenance`).
2. **Multi-Template Donor Library** — expand beyond the single SkillCorner `1886347` goal chain to 10–20 play archetypes per sport (soccer: counter, cross, cutback, press, corner; NFL: inside zone, mesh, play-action deep, screen, red-zone fade).
3. **Live Relay Integration** — emit normalized replay JSON automatically from `field-relay-nba` on game nights.
4. **Skeletal glTF/GLB Rig Upgrade** — swap procedural `CreateLathe` limbs **only after** #1 exists so one rig upgrades every sport.

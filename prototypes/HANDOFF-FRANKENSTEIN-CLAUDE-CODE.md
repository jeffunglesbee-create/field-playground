# Handoff to Claude Code — FIELD 3D Frankenstein Tracking & WebGPU Prototypes

**Repo:** `jeffunglesbee-create/field-playground` (`main`)
**Folder:** `prototypes/` (standalone HTML builds) and `prototypes/builders/` (builder `.mjs` scripts + compact data fixtures)
**Latest prototype commits:** `20381df` (21 prototypes + builders), `c3ab01d` (NBA WebGPU)

---

## 1. The Core Pattern ("Frankenstein Hybrid")

Only **NHL** exposes free live 10 Hz multi-player tracking (`wsr.nhle.com/sprites/`). **Soccer**, **NBA**, and **NFL** have no free live public all-player tracking API:

| Sport | Free Live Measured Data | Real Multi-Player Tracking Available | Honest Label |
|---|---|---|---|
| **NHL** | Real 10 Hz skaters + goalies + puck (`pptReplayUrl`) | **Yes, live & free** (`wsr.nhle.com/sprites/`, requires `Referer`/`Origin: https://www.nhl.com`) | `MEASURED (10 Hz)` |
| **Soccer** | BSD WS `livedata` ball/trail `[x,y]` (`IDENTIFIER-LESS`, no player IDs) + post-match `shotmap` | Historical open datasets only (**SkillCorner Open Data**, **StatsBomb 360**) | `BALL: MEASURED · OFF-BALL: HYBRID GRAFT` |
| **NBA** | ESPN live shot `(x, y)` feet from rim + shooters/assisters/rosters | Historical SportVU only (commercial today) | `SHOTS: MEASURED (ESPN) · OFF-BALL 8: SOLVER` |
| **NFL** | ESPN live PBP, yard line, down/dist, WP; Tank01 player box stats | Historical **Big Data Bowl** (10 Hz NGS, prior seasons only). Live NGS requires enterprise license (~\$50K+/yr+) | `PBP: MEASURED · ALL-22: TEMPLATE/SOLVER` |

The **Frankenstein Hybrid** stitches:
1. **Measured Anchor** — exact live ball/shot coordinates, events, actors, direction, score, clock.
2. **Real Motion Donor** — real 10 Hz multi-player tracking cluster (e.g., SkillCorner `1886347` for soccer, Big Data Bowl for NFL), **mirrored by attacking side**, **role-bound by position**, and **warped/anchored onto the live ball**.
3. **Tactical Solver Fallback** — rule-based formation shifting during calm possession/restarts, blended smoothly (`0%` ↔ `90%`) with the donor template.
4. **Honest-Absence UI Badges** — always distinguish measured vs. synthesized layers (and use role codes like `ST`/`CM`/`CB`/`GK` when a feed is `IDENTIFIER-LESS`).

---

## 2. Exact Compact Data Fixtures (`prototypes/builders/`)

### A. `bsd_parma_udinese.json` (`23 KB` — Soccer Anchor)
Source: `field-relay-nba/outbox/bsd-ws-frames-210143-2026-10-28T17-49-29-251Z.jsonl` (Serie A Parma vs Udinese, `IDENTIFIER-LESS`).
- Top keys: `source`, `file`, `league`, `home`, `away`, `tStart`, `tEnd`, `spanSec`, `frames` (`131` deduplicated chronological frames, `19:36 → 29:31`).
- Frame shape:
  ```json
  {
    "sec": 1176,
    "disp": "19:36",
    "side": "away",
    "sit": "attack",
    "pt": [47, 94],
    "trail": [[47, 94], [27, 95], [3, 90], [4, 77]],
    "comm": "Udinese push for an opening.",
    "tMs": 3809,
    "inferredPt": false
  }
  ```
- **Coordinate convention:** `x, y ∈ [0, 100]` (`home` goal kick at `[5, 50]`, attacking `+X`; `away` goal kick at `[95, 50]`, attacking `−X`). `trail[0]` is **newest**, `trail[1..3]` are prior ball points.
- **Pitch transform (to `100 × 68` world):** `wx = x - 50`, `wz = (y - 50) * 0.68`.
- **Known BSD gotcha:** In post-match `stats.json`, `shotmap[].pos` is target-goal-relative per-team, `incidents[].sequence[].pos` is a **different** frame, and `shotmap[].gm.x` is always `0` (not a pitch axis).

### B. `sc_1886347_goal_chain.json` (`68 KB` — Soccer 10 Hz Donor Template)
Source: `SkillCorner/opendata` match `1886347` (Auckland FC 2–0 Newcastle Jets, 2024-11-30, N. Moreno 83' goal chain, frames `50470 → 50630`).
- Top keys: `source`, `competition`, `date`, `home`, `away`, `score`, `goalMin`, `duration` (`16.0 s`), `roster` (`22` players), `events` (`5` dynamic events), `frames` (`161` frames @ 10 Hz).
- Frame shape:
  ```json
  {
    "f": 50470,
    "t": 0.0,
    "ts": "01:22:47.00",
    "b": [12.92, 0.08, 23.34, 1],
    "p": [[-34.1, 5.08, 0], ...]
  }
  ```
- **Already scaled** from `104 × 68 m` into our `100 × 68` world (`b = [bx, by, bz, isDetected]`, `p[0..21] = [x, z, isDetected]`).
- **Role-binding indices:**
  - `SC_ATK` (attacking team, SC home `0..10`): `[0, 6, 1, 8, 7, 10, 2, 3, 5, 9, 4]` (`GK, LB, LCB, RCB, RB, LCM, DM, RCM, LW, RW, ST`)
  - `SC_DEF` (defending team, SC away `11..21`): `[11, 20, 16, 12, 15, 18, 17, 19, 21, 13, 14]`

### C. `liv_tot_match.js` (`4.7 KB` — Whole-90 Soccer Anchor)
`const MATCH = { home, away, stats, maxMin, events }` — Liverpool 2–1 Tottenham (GW16 Anfield, 19 Dec 2026), 10 key moments (`1' → 87'`), 3 goal chains, `54'` unreported regain marker (`?`).

### D. `nba_ny_cle_compact.json` (`6.5 KB` — Live NBA Shot Coords)
Source: ESPN live API `summary?event=401910160` (NY Knicks @ Cleveland Cavaliers, 21 Dec 2026, Rocket Arena).
- Top keys: `source`, `venue`, `date`, `home`, `away` (with `roster` starters & jersey numbers), `score`, `events` (`16` curated of `165` shot/steal events), `allShotsCount`.
- Event shape: `id, per, clk, side, shooter, assister, made, sv, is3, isDunk, isLayup, isMiss, distFt, score, from [wx, wz], to [hx, hz], raw [cx, cy], text`.
- **ESPN NBA coordinate transform (to `94 × 50 ft` court, hoops at `±41.75 ft`):**
  - Filter out free-throw sentinel `x < -100` (ESPN emits `-214748340`).
  - `home` (attacks `+X`): `wx = 41.75 - cy`, `wz = cx - 25`.
  - `away` (attacks `−X`): `wx = -41.75 + cy`, `wz = 25 - cx`.
  - Shot distance sanity check: `hypot(cx - 25, cy)` matches ESPN text distances (`±24.0 ft` corner 3s, `1.0 ft` dunks).

### E. `nhl_tracked_compact.json` (`138 KB` — Real 10 Hz NHL Tracking)
Source: `wsr.nhle.com/sprites/20262027/2026020582/ev*.json` (7 goals, committed raw at `field-relay-nba/outbox/nhl-2026020582-tracking.json`).
- Array of `7` goal objects (`id, t0, t1, clock, scoreBefore, scoreAfter, side, strength, kind, defendingSide, distFt, shotType, situation, title, banner, note, actor, partner, goalFrameIdx, goalPos, shotFrom, entities, frames`).
- Raw NHL transform: inches `0..2400 × 0..1020` → `toRinkX = (x - 1200) / 24`, `toRinkZ = (y - 510) / 24`.

---

## 3. Grafting & Smoothing Algorithm (Reference Implementation)

See [build_liv_tot_frankenstein_90.mjs](builders/build_liv_tot_frankenstein_90.mjs) and [build_frankenstein_webgpu.mjs](builders/build_frankenstein_webgpu.mjs):

1. **Catmull-Rom 10 Hz spline:** Interpolate donor frames `(i-1, i0, i1, i+1)` with cubic Catmull-Rom for ball and all 22 players.
2. **Mirror & anchor to live ball:**
   ```js
   const mirrorX = possSide === 'home' ? 1 : -1;
   const mirrorZ = ballZ >= 0 ? 1 : -1;
   const anchorOffX = bx - mirrorX * sc.bx;
   const anchorOffZ = bz - mirrorZ * sc.bz;
   gx = clamp(mirrorX * rawX + anchorOffX * 0.62, -45.5, 45.5);
   gz = clamp(mirrorZ * rawZ + anchorOffZ * 0.50, -31.5, 31.5);
   ```
3. **Blend weight:** `0.90–0.92` on `dangerous`/goal moments, `0.45–0.78` on `attack`/chance, `0.0` on calm restarts/solver mode. Keep GKs anchored to their goal line and decisive named actors (`isActor`/`isPartner`) anchored to the event's shot/chain curve.
4. **Smoothing requirements:**
   - **Pool rigs once per kit/name toggle** (`ensureRigs()`) — never dispose/recreate 22 rigs on event switch.
   - Use **fractional `Vector3.Lerp`** along ball arc curves (never `Math.floor` stepping).
   - Track **continuous `stridePhase`** advanced by `simDt * f(speed)` so slow-mo (`0.35×`) slows legs naturally.
   - Use **shortest-angle `lerpAngle`** + **`lerpPose`** with exponential damping `1 - Math.exp(-k * dt)`.
   - Drive loop with `performance.now()` + `requestAnimationFrame` (120 ms backup timer only).

---

## 4. Key Reference Builds & Known Gotchas

| Prototype | Role |
|---|---|
| `prototypes/liverpool_tottenham_frankenstein_90.html` | Smoothed whole-90 soccer reference (pooled rigs, Catmull-Rom, FXAA, A/B toggle) |
| `prototypes/parma_udinese_frankenstein_webgpu.html` | Live BSD ball + SkillCorner graft + A/B toggle |
| `prototypes/auckland_jets_skillcorner_webgpu.html` | Pure SkillCorner 10 Hz 22-player ground truth |
| `prototypes/knicks_cavs_nba_webgpu.html` | Live ESPN NBA WebGPU reference (`94×50 ft`, 30-team palette, pooled 10-player rigs) |
| `prototypes/nhl_live_tracked_webgpu_30s.html` | Pure 10 Hz NHL WebGPU reference (32-team palette, stick work) |

**Gotchas already solved (do not re-introduce):**
- `createSoccerRig` / `createBallerRig` require kit keys **`jersey, shorts, socks, trim, number, outline`** (missing key throws `Color3.FromHexString` `substring` error on `undefined`).
- Babylon.js `9.40` `WebGPUEngine`: manual `draw()` must bracket `scene.render()` with `engine.beginFrame()` / `engine.endFrame()`, guard `engine.setSize(w, h)`, and avoid `ExtrudePolygon` (requires global `earcut`).
- `WebGPUEngine.initAsync()` fetches `glslang`/`twgsl` from `https://cdn.babylonjs.com` (falls back cleanly to `WebGL2`).
- `wsr.nhle.com/sprites/` returns HTTP 403 unless `Referer: https://www.nhl.com/` and `Origin: https://www.nhl.com` are sent.
- Note: Builder `.mjs` scripts inline `babylon.js` / `three.min.js` from local scratch `node_modules/` (not committed to this repo). To re-run a builder, install `babylonjs@9.40.0` or point the script at your local bundle.

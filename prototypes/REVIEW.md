# 3D Replay Renders — Review Guide (`review/3d-renders`)

Open [`prototypes/index.html`](index.html) locally (or via a static server) for a filterable gallery of the most recent WebGPU renders across Soccer, NHL, NBA, and NFL, plus a collapsible section of earlier comparison builds.

## Featured Set (Most Recent First)
1. **Soccer — [`liverpool_tottenham_frankenstein_90.html`](liverpool_tottenham_frankenstein_90.html)** *(WebGPU · Hybrid Graft)*
   - Latest smoothed build: persistent 22-player rig pool, Catmull-Rom 10 Hz SkillCorner graft, continuous `stridePhase`, shortest-angle yaw, FXAA.
   - Check: toggle **`Motion: Hybrid Template` ↔ `Event Anchored`**, event transitions (no hitch), Slow-Mo `0.35×` across goals, `LIV`/`TOT` kit swaps.
2. **NBA — [`knicks_cavs_nba_webgpu.html`](knicks_cavs_nba_webgpu.html)** *(WebGPU · Measured Shots + Solver)*
   - Real ESPN live shot `(x, y)` coords (`event 401910160`) on a `94×50 ft` hardwood court with 10-player rig pool and 30-team `NBA_PALETTE`.
   - Check: **`Arcs: Play / All (Chart)`** shot chart, corner 3 accuracy (`±24 ft`), made-shot rim burst & Slow-Mo, `CLE`/`NYK` kit swaps.
3. **NHL — [`nhl_live_tracked_webgpu_30s.html`](nhl_live_tracked_webgpu_30s.html)** *(WebGPU · Measured 10 Hz)*
   - Real 10 Hz `pptReplayUrl` tracking across all 7 goals with 32-team `NHL_PALETTE`, NYI Fisherman 3rd kit, puck-aware stick work, and goal-lamp glow.
   - Check: header renderer badge (`WebGPU` vs `WebGL2 Fallback`), goal-lamp illumination, skate poses, `Broadcast` / `Follow Puck`.
4. **Soccer — [`parma_udinese_frankenstein_webgpu.html`](parma_udinese_frankenstein_webgpu.html)** *(WebGPU · Hybrid Graft)*
   - Real BSD WS `210143` live ball & rolling trail grafted onto SkillCorner 10 Hz off-ball motion.
   - Check: honest role-code labels (no guessed player names), live blend meter & donor frame pill, **`Hybrid Template` ↔ `Solver Only`** A/B toggle.
5. **Soccer — [`auckland_jets_skillcorner_webgpu.html`](auckland_jets_skillcorner_webgpu.html)** *(WebGPU · Measured 10 Hz)*
   - Pure ground-truth 10 Hz SkillCorner Open Data (161 frames, 22 named players + 3D ball). Reference bar for donor tracking quality.
6. **Soccer — [`parma_udinese_bsd_hybrid_webgpu.html`](parma_udinese_bsd_hybrid_webgpu.html)** *(WebGPU · Ball + Solver)*
   - Zero-donor BSD baseline for direct comparison against #4.

## Review Checklist
- **Visual/Animation:** Any remaining snapping, sliding, clipping, or unreadable labels in Dark/Night vs. Daylight mode?
- **Framing & Controls:** AR switcher (`Auto`, `21:9`, `16:9`, `16:10`, `4:3`, `1:1`), Theater mode, Fullscreen, mobile pinch/zoom.
- **Provenance Clarity:** Are `MEASURED` vs. `HYBRID GRAFT` vs. `SOLVER` badges immediately clear for editorial use?
- **Next Rung Decision:** After review, green-light the shared sport-agnostic replay JSON contract + single thin WebGPU renderer (shrinking ~9 MB standalone HTML files → 10–70 KB JSON payloads).

*(Technical handoff and fixture schemas: [`HANDOFF-FRANKENSTEIN-CLAUDE-CODE.md`](HANDOFF-FRANKENSTEIN-CLAUDE-CODE.md).)*

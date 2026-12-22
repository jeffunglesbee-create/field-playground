# FIELD 3D Replay Prototypes

Standalone HTML prototypes built with **Three.js `0.160.0`** and **Babylon.js `9.40.0` (native WebGPU + WebGL2 fallback)**. Each HTML file is self-contained with its engine inlined.

## Soccer — WebGPU & Frankenstein Hybrid
| File | Description | Motion Source |
|---|---|---|
| `liverpool_tottenham_frankenstein_90.html` | **Latest.** Smoothed whole-90 Liverpool 2–1 Tottenham (Anfield, 19 Dec 2026) with pooled 22-player rigs, Catmull-Rom 10 Hz splines, continuous stride/yaw/pose blending, FXAA, and live A/B toggle | Event-anchored chains + grafted SkillCorner `1886347` 10 Hz motion template |
| `parma_udinese_frankenstein_webgpu.html` | Parma vs Udinese (Serie A, `19:36–29:31`) live BSD ball + SkillCorner template graft + A/B toggle | Measured BSD WS `210143` ball/trail + Solver ↔ SkillCorner `1886347` blend |
| `auckland_jets_skillcorner_webgpu.html` | Auckland FC 2–0 Newcastle Jets — N. Moreno 83' goal chain (`16.0 s`, 161 frames) | Measured SkillCorner Open Data `1886347` (all 22 players + 3D ball) |
| `parma_udinese_bsd_hybrid_webgpu.html` | Parma vs Udinese live BSD ball + tactical formation solver (role labels only) | Measured BSD WS `210143` ball/trail + Tactical Solver |
| `liverpool_tottenham_webgpu_90.html` | WebGPU whole-90 Anfield baseline (`PL_PALETTE`, kit swaps, broadcast/follow cameras) | Event-anchored chains |
| `liverpool_tottenham_babylon_90.html` | Earlier Babylon.js WebGL version of Liverpool–Tottenham whole-90 | Event-anchored chains |

## NHL — WebGPU & Three.js
| File | Description | Motion Source |
|---|---|---|
| `nhl_live_tracked_webgpu_30s.html` | **Latest.** Rangers–Islanders 30s recap, Babylon.js WebGPU, 32-team `NHL_PALETTE`, verified Dec 20 NYI Fisherman 3rd kit, puck-aware stick work | Real 10 Hz NHL `pptReplayUrl` tracking (`nhl_tracked_compact.json`) |
| `nhl_live_tracked_rig_30s.html` | Three.js tracked rig version | Real 10 Hz NHL `pptReplayUrl` tracking |
| `nhl_live_frame_rig_30s.html` | Three.js frame rig baseline (ice markings, AR switcher, dynamic cameras) | Event-anchored |
| `nhl_live_webgpu_30s.html` | Earlier WebGPU NHL draft | Event-anchored |
| `rangers_islanders_babylon_30s_coords.html` | Babylon.js coords prototype | Tracked coords |
| `rangers_islanders_threejs_30s_coords.html` | Three.js coords prototype | Tracked coords |
| `rangers_islanders_threejs_30s.html` | Three.js mid-poly recap | Event-anchored |
| `rangers_islanders_30s_midpoly.html` | Early mid-poly recap | Event-anchored |

## NBA — WebGPU
| File | Description | Motion Source |
|---|---|---|
| `knicks_cavs_nba_webgpu.html` | **Latest.** Knicks @ Cavaliers (21 Dec 2026, Rocket Arena), Babylon.js `9.40` WebGPU, full `94×50 ft` hardwood court, 30-team `NBA_PALETTE`, persistent 10-player rig pool, `Slow-Mo · 0.35×`, `Arcs: Play / All (Chart)` | Measured ESPN live shot `(x, y)` coords (`nba_ny_cle_compact.json`) + 5v5 tactical spacing |

## NFL & Early Soccer Maquettes
- `falcons_commanders_live_midpoly.html` — Falcons–Commanders live mid-poly render
- `commanders_td_highpoly_10s.html` — Commanders 10s high-poly touchdown drive
- `whole90_composite_midpoly.html`, `spurs_1219_midpoly.html`, `palace_1220_midpoly.html`, `playcontext_editorial_prototype.html`, `maquette_3d_prototype.html`

## `builders/`
Source builder scripts (`.mjs`) and compact data fixtures:
- `nba_ny_cle_compact.json` (`6.5 KB`) — 16 curated live ESPN shot/steal plays + starters (`event 401910160`)
- `bsd_parma_udinese.json` (`23 KB`) — 131 deduplicated BSD WS `210143` frames (`19:36 → 29:31`)
- `sc_1886347_goal_chain.json` (`68 KB`) — 161 real 10 Hz 22-player SkillCorner frames (match `1886347`)
- `nhl_tracked_compact.json` (`138 KB`) — compact 10 Hz NHL `pptReplayUrl` tracking (all 7 goals)
- `liv_tot_match.js` (`4.7 KB`) — Liverpool–Tottenham GW16 match events & lineups

*(Note: builder scripts reference local inlined engine bundles `babylon.js` / `three.min.js` that are intentionally not checked into `node_modules/`.)*

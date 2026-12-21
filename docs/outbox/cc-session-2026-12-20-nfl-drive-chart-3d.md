> Superseded in part: this first version had two frames per play and dropbacks only. See `cc-session-2026-12-21-nfl-drive-chart-3d-full-frames.md`.

# Session 2026-12-20 — NFL drive charts in 3D with all 22 players

Repo: field-playground (sandbox). Prototype: `prototypes/nfl-drive-chart-3d`. Experiment: `docs/EXPERIMENT-nfl-drive-chart-3d.md`.
Start: `session_health` run first (client `223dd9c`, relay head `9f55612`, relay deployed `884267d`, `deploy_match: false`; not touched by this work).

## What was built

- `scripts/build-drive-data.mjs`: joins five real sources into `data/drives-2022-w2.json` (1.1 MB; 7 games, 164 drives, 1,066 plays, 545 tracked). Input hashes are recorded in the file's `meta.inputs`.
- `src/`: three.js app. Procedural mid-poly players (about 2.4k triangles each, scaled by real height and weight), painted field, generic stadium, LED ribbon board, game board of drive lanes, drive view with sideline strip, play chips, 6 cameras, player cards, 22-player roster, jersey number and surname labels.
- `scripts/build.mjs`: esbuild to ONE file, `dist/index.html` (1.9 MB), zero network at runtime.
- `scripts/verify.mjs`: 17 checks on the deliverable in Chromium. `scripts/mutate.mjs`: 9 mutations.

## Premises tested before building (Rule 100 style: one command each)

| premise | command | result |
|---|---|---|
| BDB `playId` equals nflverse `play_id` for `old_game_id` | join all 545 tracked plays | 545/545 join; tracked offense == `posteam` 545/545 |
| tracking `nflId` is roster `gsis_it_id` | join 11,990 player-slots, week 2 | 11,990/11,990; team agrees 11,990/11,990; jersey present on all |
| participation lists the same 22 | compare id sets | 545/545 equal |
| `posteam_score` is the pre-play score | touchdown rows, score delta | 40/40 |
| tracking frame equals pbp line of scrimmage | centre x minus (110 - `yardline_100`) | 544/544 within 2.0 yd (median -0.65 yd); 1 play has no centre |
| pbp 2022 carries formation/coverage columns | header | NO: they live in participation, so that release was added |
| games.csv carries weather for these games | read rows | NO: temp and wind blank, shown as "not recorded" |

## Verified (artifact: `data/verify-result.json`, `data/mutation-result.json`)

17/17 checks on `dist/index.html`, each printing its denominator: 1065 plays swept (the 1,066th is the PAT-only BAL row, which has no lane); 545 tracked plays render 22 players (11 v 11); rendered positions equal data at the snap (545 x 22, max error 7e-15 yd) and at the release (491 plays); LOS line drawn on 1065/1065 plays and first-down line on 1027/1027; 22/22 labels carry the right surname; 0 console messages; 0 network requests.
9/9 mutations turned the verifier red, each by the check built for it. Two defects were found in the harness itself while writing it: a mutation build that could not resolve `three` (crash masked by `tee`, fixed with `nodePaths`) and a mis-typed anchor (the harness refused to report, as designed). One verifier gap was found by thinking through mutations before running them: `losOff` was never compared with the drawn line; closed by the LOS check.

## Not verified

- The artifact inside claude.ai's sandboxed frame. The same file was verified at `file://` (opaque origin) with zero network requests; the claude.ai frame itself was not opened.
- Real GPU. All rendering checks ran on SwiftShader (software GL).
- Visual fidelity of pose and facing is judged from screenshots only; they are inferred, not measured.

## Known limits (all labelled in the page)

Dropbacks only (51% of plays tracked); two real frames per play with interpolation between; inferred pose and facing; placed ball; approximate pass-arc landing; uniform colours are team colours; generic stadium.

## Carry-forward

None filed. The data builder is the only thing tied to week 2 2022; a different extract with the same envelope would rebuild without code changes.

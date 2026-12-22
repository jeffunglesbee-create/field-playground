# Session 2026-12-22 — a 5 second, high-poly clip of the Monday game

Repo: field-playground (sandbox). Prototype: `prototypes/nfl-mnf-5s-hipoly`. Experiment: `docs/EXPERIMENT-nfl-mnf-5s-hipoly.md`. Follows `cc-session-2026-12-21-nfl-drive-chart-3d-full-frames.md`.
Ask: "What's the fastest that this session produce a 5 second high poly 3d render artifact of the mnf game?" then "Go" after a plan that named the capture writing one commit to the client repo's `main` and a largest-EPA-swing play unless the user named one.

## Which game

Tonight's game (NE at KC, ESPN event 401873139, kickoff 2026-12-22T01:15Z, "In Progress" when checked): not rendered. The doc search of 2026-12-21 found no source of per-frame positions for a current game and a render would need invented positions. Not re-probed today.
Week 2 of 2022 has two Monday games in nflverse `games.csv` (cached copy): `2022091900` TEN at BUF (19:15, 41-7 BUF) and `2022091901` MIN at PHI (20:30, 24-7 PHI). Only `2022091900` was captured. `2022091901` is not.

## What was done (one commit in field-playground; the capture lives in jubilant-bassoon)

1. Capture: `bdb-full-frames-capture.yml` dispatched in `jubilant-bassoon` with `mode=full` and eight games (run 50963511334, success; 945 plays in `plays.csv`, 943 emitted, 2 excluded as `partial-missing-o`; every file's read-back checksum equals the build's; client commit `9edca56`). Players run 50963909874, client commit `365a226062f6a38b416ab95ae7ae86d37270aa1a` (603 ids). Nothing in the client repo was edited by hand.
2. Premise test: the seven earlier files changed by 1 to 3 compressed bytes on the re-run; raw JSON equal except the top-level `updated`; the `data` section of game 2022091500 identical by field. The drive-chart prototype pins `5a1157a` and is unaffected.
3. `scripts/build-clip.mjs`: reads the capture at the pin from the client's git object store, asserts the file sha256 and the decode checksum against the capture report, joins games, pbp, roster and teams, picks the play with the largest |EPA| (play 3598, EPA -4.07; second 2340, +3.79, the 46-yard Allen to Diggs touchdown), asserts the window (frames 116 to 166) holds the `fumble`, `fumble_defense_recovered` and `out_of_bounds` events, and writes `data/clip.json` (59 KB).
4. `src/players-hi.js`: 34,890 triangles per player (capsule limbs 8 x 32, helmet 56 x 40, tube facemask, 40-segment lathe torso, shoulder pads, belt, pants stripes, sock and sleeve bands, ear holes, chin strap, neck roll, thumbs, cleats with studs, 512 px numbers) and a laced ball. Same `poseAt` as the drive chart.
5. `src/main.js`: event-aware inferred ball height (falls over 5 frames at the fumble, lies until the recovery, carried again over 4); ball marker and label; label decluttering; three cameras (Action, Ball, All 22) plus Free, each the nearest camera that holds what it names, turning through the 5 s, with its own lens (28, 30 and 38 degrees).
6. `scripts/verify-clip.mjs` and the artifact.

## Defects found by the checks

- Framing: the first Action and Ball paths smoothed camera poses; 27 of 26,070 and 20 of 5,488 promised points projected outside the canvas (worst edge 1.33 and 1.85 of 1.00). Fix: smooth the look-at point, take the distance from `needDistance` (closed form), a running maximum and a moving average over the same window. After the fix at 1600 x 900: 0 of 52,000 and 0 of 10,944 outside, worst edge 0.955 and 0.953. Portrait (390 x 844) showed 1 point each at 1.013 and 1.009 between two path samples; margin for those two modes widened from 0.94 to 0.90; now 0 outside, worst 0.967 and 0.963.
- Camera lens: the first cut used a 38 degree lens close in, so foreground linemen dwarfed the ball carrier; Action and Ball moved to 28 and 30 degrees.
- Labels overlapped in the pile; now placed nearest the ball first and hidden when they would sit on one already placed.

## Verified (artifacts: `data/verify-result.json`, `data/verify-mutant-narrow-lens.json`)

| check | coverage |
|---|---|
| page decoder equals the reference decoder (`frames-lib.mjs`) on x, y, s, o | 15,561 values (23 entities x 171 frames x 4 fields, less the football's orientation series) |
| the window is 51 frames and holds the fumble and the recovery | 1 window, 8 events |
| ball height: grass before the snap, carried before the fumble, on the grass until the recovery, carried after | 6 moments |
| framing, action / ball / all 22, at 1600 x 900 and at 390 x 844 | 201 poses per mode and size; 52,000 / 10,944 / 471,546 points per size; 0 outside, 0 behind |
| every player has at least 20,000 triangles | 22 players, 34,890 each, 773,948 with the ball, 1,356,004 drawn in one frame |
| no console or page error | 0 |

Mutant `--mutant narrow-lens` (lens narrowed after the pose is set): 5 of 11 pass, the six framing checks fail (10,462 / 2,860 / 163,055 points outside at 1600 x 900). One mutant, not the 89 of the drive-chart page.
Artifact (private): `https://claude.ai/artifact/1TpGeJQ9saeMkk3DsJJY3Q`, slug `03be7811-3c94-4294-b6fb-c17a93333cdf`, version `1797911214-a286`, `index.html` 863,707 bytes, sha256 `22c0f4790ebd8caabff121b7ee6b5935df45b471c3e025cfb718694d40d397d8`, equal to the local `dist/index.html` by `list_files`.

## Not verified

- Frame rate on a real GPU. Every number above was taken under a software renderer (`--use-angle=swiftshader`); triangles counted, speed not measured.
- Stance and stride (drawn from measured speed), and the ball's height (inferred), look right to someone who knows the game.
- The full mutation run and the verifier's longer viewport sweep the drive-chart page has. This page has one mutant and two viewports.
- Rule 45: whether the raw tracking frames may be shown in this form is not assessed here; owner's call.
- The second Monday game (`2022091901`, MIN at PHI) is not captured. Same dispatch, about 2 minutes, plus `npm run clip` with its play.
- An MP4: not produced (`ffmpeg` is at `/usr/bin/ffmpeg`; software-render speed at this triangle count unmeasured).

## Carry-forward as its own task

Add `2022091901` to the capture and cut its largest-|EPA| play the same way, if wanted. Open question for the owner: land `prototypes/nfl-mnf-5s-hipoly` on `main` (it is on `claude/optimistic-noether-32a153`).

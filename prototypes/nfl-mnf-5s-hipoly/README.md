# nfl-mnf-5s-hipoly

Five seconds of one Monday-night play, rendered high poly with three.js: all 22 players and the football at the archive's 10 Hz samples, 34,890 triangles per player. One self-contained page, no network at runtime.

The play is TEN at BUF, 2022-09-19, Q4 10:54, 3rd and 1: M. Willis runs left, fumbles, BUF recovers (play 3598, the largest |EPA| of the game's 104 tracked plays with an EPA). The window is frames 116 to 166 of the play's 171.

Reuses `../nfl-drive-chart-3d` for the stadium and field, the frame decoder, the camera fit and the pose function; it needs that prototype's `npm ci` (three, esbuild, playwright) and, for `clip`, its `npm run data` cache.

```
npm run clip     # cut data/clip.json from the capture at its pinned commit (sha256 and checksum asserted)
npm run build    # dist/index.html, one file
npm run verify   # 11 checks in a real browser, each printing how much it covered
node scripts/verify-clip.mjs --mutant narrow-lens   # must go red on the six framing checks
```

Measured: position, speed and body orientation of each player and the ball. Drawn, not measured: stance and stride, and the ball's height (inferred: carried from the snap, falls at the fumble, lies until the recovery). Cameras: Action (the ball and every player within 13 yards), Ball (the ball and the 3 nearest), All 22 (everything on all 51 frames, never cropped), Free (drag).

Record: `docs/outbox/cc-session-2026-12-22-nfl-mnf-5s-hipoly.md`, `docs/EXPERIMENT-nfl-mnf-5s-hipoly.md`.

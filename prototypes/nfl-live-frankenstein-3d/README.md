# nfl-live-frankenstein-3d

An NFL game in three.js from the live play-by-play, as a claude.ai artifact. **Measured:** the score, clock, down and distance, the play text, the ball on the line of scrimmage, the catch spot and the end spot, and the players ESPN names. **Template, labelled as such:** where the other players are, taken from one real Big Data Bowl play of the same kind and stretched so the ball meets the measured spots. A play with no template (kickoff, punt, field goal, penalty, timeout, kneel) shows no bodies and says why.

Why a template: no free live source gives all 22 players' positions for the NFL (checked 2026-12-22; see `prototypes/HANDOFF-FRANKENSTEIN-CLAUDE-CODE.md`, the pattern this follows). The badges on the page say which part is measured and which is template; the "What is measured and what is drawn" panel lists both.

Live path: the page asks the viewer's FIELD Handoff connector for `probe_relay_route("/nfl/live/plays?event=<espn id>&last=12")` every 30 s (the artifact's `mcp` capability; the viewer is asked once). The relay route is field-relay-nba `c2b8a5ce` (`src/nfl-live-plays.js`, `CONTRACTS.md`). Replay path: a recording of that route's own reply, carried in the page.

```
npm run donors   # cut data/donors.json (15 donors) from the capture at its pinned commit (sha256 and checksums asserted)
npm run record   # data/replay.json from the deployed route
npm run build    # dist/index.html, one file
npm test         # 26 checks on the pure modules, then 16 mutants that must each turn one red
npm run verify   # 22 checks in a real browser (stand-in for window.claude), each with its denominator
node scripts/verify.mjs --mutant ball-shift   # also: los-line, no-labels, ignore-follow, narrow-lens; each must go red
```

Needs `../nfl-drive-chart-3d`'s `npm ci` (three, esbuild, playwright); reuses its stadium, camera fit and rigs and `../nfl-mnf-5s-hipoly`'s high-poly players.

Record: `docs/outbox/cc-session-2026-12-22-nfl-live-frankenstein-3d.md`, `docs/EXPERIMENT-nfl-live-frankenstein-3d.md`.

# Session 2026-12-22 — NFL live play-by-play in 3D: measured spots, template bodies

Repo: field-playground (sandbox). Prototype: `prototypes/nfl-live-frankenstein-3d`. Experiment: `docs/EXPERIMENT-nfl-live-frankenstein-3d.md`. Follows `cc-session-2026-12-22-nfl-mnf-5s-hipoly.md`. Relay half: field-relay-nba `outbox/cc-session-2026-12-22-nfl-live-plays.md` (commit `c2b8a5ce`, deploy run 50975221735).
Ask: "We don't need 10hz but do want to test live capabilities." → "Artifact via connector" (the page reads the viewer's FIELD Handoff connector) → "Do we have player positions that aren't 10hz?" (no: ESPN's NFL summary has no coordinate field; the only per-player positions are the captured Big Data Bowl games) → "Push to relay main, but also find handoff-Frankenstein-Claude-code.md in playground repo." The handoff (`prototypes/HANDOFF-FRANKENSTEIN-CLAUDE-CODE.md`, commit `5be4730`) prescribes: measured anchor, a real motion donor warped to it, honest-absence badges. This page does that for the NFL.

## The game

NE at KC, ESPN event 401873139, was in progress when work began (KC 20, NE 16, Q4 1:49 at 04:12Z) and finished NE 23, KC 20 (`STATUS_FINAL`) before the relay deploy completed (about 40 minutes). So the Live button was never tested against a game in progress; the in-progress shapes were taken from real ESPN summaries saved at 03:54Z and 04:12Z. No other NFL game was live (`scoreboard`: 16 events, all `STATUS_FINAL`, 2026-12-22).

## What was built

1. Relay route (other repo): see its session doc. `GET /nfl/live/plays?event=&last=` → header and newest plays under 11 KB, because the connector cuts replies at 12 KB and ESPN's summary is about 600 KB.
2. `scripts/build-donors.mjs`: from the capture at pin `365a226062f6a38b416ab95ae7ae86d37270aa1a` (file sha256 and decode checksums asserted for all 8 games; 943 tracked plays, all joined to nflverse pbp) picks 15 donors: runs by net yardage (5), completions by catch depth (5) and by yards after the catch (2), incompletions by air yards (2), one sack. Drops all names and ids.
3. `src/feed.js` (connector envelope → feed, spots, play classification), `src/graft.js` (donor ranking, one piecewise smoothstep warp applied to all 23 entities, a 11 yd/s plausibility gate, role-to-body name binding), `src/live.js` (watchTool every 30 s, one-shot callTool for approval, recording player), `src/main.js` (scene, two 11-rig pools dressed by possession, measured-spot lines, camera Action/Ball/All 22/Free, badges, strip of recent plays).
4. `scripts/record.mjs`: records the deployed route's reply into `data/replay.json` (asserts 200, under 11,000 bytes, distinct plays, oldest first). Recorded 2026-12-22T05:25:52Z, `STATUS_FINAL`, 20 plays.
5. `test/units.mjs`, `scripts/verify.mjs`, and the artifact: `https://claude.ai/artifact/E71t62EppR9aLDMatjnPgV` (slug `6a1dceda-017d-4503-839a-a2a3c25c94d2`, private, `mcp` capability for `FIELD Handoff` / `probe_relay_route` declared, `index.html` sha256 `7010069d945d78465f868450215bf12832d05bb8a784df5ddd78e42b4203f330`, equal to `dist/index.html`).

## Defects found by the checks (not by reading)

- ESPN lists the drive in progress in both `drives.previous` and `drives.current`: a 20-play fixture had 6 duplicate ids and three unit checks failed. Fixed in the relay (served once) and covered by a check and a mutant there.
- A donor play (`2022091900-2260`) had a 19.6 yd/s positional jump inside its own tracking (its speed field said 7.5). Found by my own speed check; the builder now rejects any play with a step over 1.1 yd/frame.
- Templates picked by distance alone forced 19.5 yd/s on screen passes caught behind the line; `fitPlay` now ranks by catch and end gap and refuses a stretch that makes any player pass 11 yd/s.
- A completion that gains most of its yards after the catch (ESPN 361000: caught 3 yards out, 11 after) had no template that fit; two donors chosen by yards after the catch fixed it (14 drawn plays of 20 on the mid-game set, 0 refused).
- Portrait layout: the strip's chips pushed the page 442 px wide in a 390 px viewport; a layout check (canvas inside the viewport, no sideways scroll, 240 px tall) now covers both sizes.
- Replay check hard-coded the fixture's play count and would have failed on a different recording; it reads `data/replay.json` now.
- My own mistake: a unit check hard-coded catch spot 69 for a play with 4 yards after the catch (65).

## Verified (artifacts: `data/verify-result.json`, `data/verify-mutant-*.json`, `node test/units.mjs`)

| check | coverage |
|---|---|
| unit checks on the pure modules | 26 of 26 |
| unit mutants | 16 of 16 caught, every anchor unique and applied (two were first NOT CAUGHT: a penalty play getting a template, and a template running out of the field; two checks were added, then caught) |
| ball on the live line, catch spot and end spot | 26 drawn plays of 40 (20 mid-game + 20 from the deployed route), 55 spots, 0 off by a billionth of a yard |
| field bounds and speed | 36,524 positions, 0 outside; 26 plays, 0 over 11 yd/s |
| formation is the donor's | 5,236 player-frames, 0 differ |
| browser checks | 22 of 22: four connector states (none, cut reply, HTTP 403, approval needed with one `callTool`), the watch call, head and strip, names on bodies, anchors on 14 drawn plays (58 positions), 22 bodies of at least 34,890 triangles, no-template plays, live update, replay, layout at 1600x900 and 390x844, framing at both sizes (191,334 action points over 603 poses, 0 outside; likewise ball and wide), no console errors |
| page mutants | `ball-shift`, `los-line`, `no-labels`, `ignore-follow`, `narrow-lens`: each turns at least one check red |

## NOT verified

- **The real connector from a viewer's claude.ai.** The browser checks use a stand-in for `window.claude` built from the probe tool's documented envelope. The envelope itself was confirmed once against the real tool in this session (`probe_relay_route("/nfl/live/plays?event=401873139&last=12")`: `status` 200, `bodyBytes` 6128, `body` a JSON string). The consent prompt and the 30 s watch in the artifact runtime are the viewer's to confirm by opening the artifact and pressing Allow. STAGED: unblocked by the owner opening it; verify by reading the banner (it must be empty) and the status line ("read N s ago").
- **A game in progress.** Live shapes were exercised on saved real summaries, not through the deployed route. STAGED: unblocked by the next live NFL game; verify with the command in the relay session doc, then `npm run record` mid-game for a replay with names (ESPN attaches names to the newest play only, and not at all after the game: 0 of 198).
- **Looks.** The templates are real motion stretched to measured spots and labelled; whether the stance, stride and stretch look right to someone who knows the game is unjudged. Frame rate on a real GPU is unmeasured (software GL only).
- **Handoff claims not re-verified here (Rule 72):** free live NHL 10 Hz sprites, NBA shot coordinates, any tracking-data licence terms (Rule 45: not assessed). Only the NFL parts were used.
- **Not looked at:** MIN at PHI `2022091901` is not captured; `/v2/games?sport=nfl` returned no games for the night when probed earlier (not investigated).

## Git

Playground branch `claude/optimistic-noether-32a153`; `main` not pushed (the owner's "main" permission covered the two earlier prototypes; this session's was the relay).

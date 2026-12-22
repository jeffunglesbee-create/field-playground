# Experiment: a live NFL game in 3D, measured spots plus template bodies

**The question:** with no live all-22 tracking for the NFL, how much of a 3D drive chart can be drawn from what IS live and measured (ESPN's play-by-play), and can that be shown without pretending the rest is measured? Asked by the owner as "We don't need 10hz but do want to test live capabilities", then pointed at `prototypes/HANDOFF-FRANKENSTEIN-CLAUDE-CODE.md` (measured anchor, real 10 Hz motion donor, honest-absence badges).

**Scope, on purpose:** one page (`prototypes/nfl-live-frankenstein-3d`), one new relay route (`GET /nfl/live/plays`, field-relay-nba, pushed to relay `main` on the owner's order), one artifact that reads it through the viewer's FIELD Handoff connector. A recorded Replay, because the game ended before the route finished deploying.

**Explicitly not doing:** positions for a live game (none exist in ESPN's feed: no coordinate field anywhere in the summary, checked 2026-12-22), names on plays ESPN no longer names, the NBA and NHL pages of the handoff, anything that ships.

**Result:**
- Measured and drawn: on every one of the 26 plays that have a template, the ball is on the live line of scrimmage, catch spot and end spot to a billionth of a yard (55 spots compared, 40 plays from two real sets: 20 mid-game, 20 as the deployed route served them after the game).
- Template: 15 donors from 8 captured games (5 runs, 7 completions, 2 incompletions, 1 sack); the template is stretched with one smooth warp applied to all 23 entities, so the formation is the donor's (5,236 player-frames compared, 0 differ). A stretch that would make any player pass 11 yd/s is refused and the next donor tried; when none fits the play shows "no template" with the reason.
- Real data found two things the first cut got wrong: ESPN lists the drive in progress in both `drives.previous` and `drives.current` (the relay now serves a play once), and a donor play with a 19.6 yd/s jump in its own tracking (the capture builder now rejects plays with a >1.1 yd/frame step).
- Browser: 22 checks, 5 page mutants each turn at least one red, 26 unit checks and 16 mutants.

**Not measured:** a live game through the connector (the game ended; the in-progress shapes were run on real ESPN summaries captured at 03:54Z and 04:12Z, not through the deployed route); what the real FIELD Handoff connector's consent prompt looks like to the viewer; frame rate on a real GPU; whether the stretched templates look right to someone who knows the game (drawn, labelled, not judged). ESPN's participants (the names) exist only on the newest play of a game in progress (1 of 174, 0 of 188, 1 of 184 plays mid-game; 0 of 198 after it), so a recording of a finished game has none.

**Next, if wanted:** a live NFL game (the artifact's Live button, then `npm run record` mid-game for a replay with names).

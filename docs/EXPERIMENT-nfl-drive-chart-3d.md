# Experiment: NFL drive charts in 3D with all 22 players

**The question, made sharp enough to answer:** what does a drive chart look
like when every play in the drive can be opened onto the field with all 22
players where the data actually put them, and how much of an NFL drive can
that honestly cover today?

**Scope, on purpose:** one self-contained page (`prototypes/nfl-drive-chart-3d`,
three.js, mid-poly procedural players, no network at runtime). Real inputs only:
NFL Big Data Bowl 2022 week 2 tracking (x/y of 22 players at `ball_snap` and
`pass_forward`, from `field-laboratory/data/bdb-event-frames-2022-w2.json`),
joined to nflverse play-by-play, participation, rosters and games. 7 games,
164 drives, 1,066 plays, 545 tracked plays.

**Explicitly not doing:** anything that ships (this repo never does), any
fabricated motion, any value that reads as a watch recommendation. Pose and
facing are inferred and labelled so; motion between the two real frames is
interpolated and labelled so; the ball is placed, not tracked.

**Done when:** every tracked play renders exactly 22 players (11 v 11) at the
positions in the data, the line of scrimmage is drawn where `yardline_100` puts
it, and each of those checks has been made to fail on purpose.

**Answer on coverage, stated plainly:** the extract holds dropbacks only. Of
1,066 plays, 545 (51%) have tracking; runs, kicks and penalties have context
(formation, personnel, coverage, EPA, win probability) but no positions. The
page shows that on every drive chip and says so on the board.

See `outbox/cc-session-2026-12-20-nfl-drive-chart-3d.md` for what was verified
and how.

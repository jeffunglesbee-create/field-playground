# Experiment: NFL drive charts in 3D with all 22 players

**The question, made sharp enough to answer:** what does a drive chart look
like when every play in the drive can be opened onto the field and played
through every recorded frame, with all 22 players where, how fast and facing
which way the data says they were, and how much of an NFL drive can that
honestly cover today?

**Scope, on purpose:** one self-contained page (`prototypes/nfl-drive-chart-3d`,
three.js, mid-poly procedural players, no network at runtime). Real inputs only:
NFL Big Data Bowl 2022 week 2 tracking at 10 Hz (x, y, speed, acceleration and
body orientation of 22 players and the football for every frame of every
tracked play; captured by the client repo, `jubilant-bassoon`
`outbox/bdb-full-frames/` at commit `5a1157a`, and read at that pin), joined to
nflverse play-by-play, participation, rosters and games. 7 games, 164 drives,
1,066 plays, 839 tracked plays, 134,779 frames. A second, hosted build keeps the page itself at
1.8 MiB and fetches one game's frames at a time (a hosted page may be at most 16
MiB; the single-file page with every game embedded is 17.5 MiB).

**Explicitly not doing:** anything that ships (this repo never does), any
fabricated motion, any value that reads as a watch recommendation. Pose is
inferred and labelled so; the ball's height is inferred and labelled so;
position, speed and body orientation are the archive's samples, and between two
samples the page interpolates and says "interpolated".

**Done when:** every tracked play renders exactly 22 players (11 v 11) at the
positions in the capture on every frame sampled, facing the measured way, with
the capture's own speed; the page unpacks every play to the capture's own
numbers; the line of scrimmage is drawn where `yardline_100` puts it; the
controls do what they say; and each of those checks has been made to fail on
purpose.

**Answer on coverage, stated plainly:** 839 of 1,066 plays (79%) are tracked:
runs 303/331, passes 525/545, QB kneels 11/12. Punts, field goals, extra points
and no-plays (178 plays) have context (formation, personnel, coverage, EPA, win
probability) but no positions; the archive's play list for these games holds
840 plays and none of those types, and why was not investigated. The page
shows that on every drive chip and says so on the board.

**What the first version could not do:** it had two frames per play (the snap
and the pass release) and no orientation, speed or ball, so it interpolated
linearly between two real instants and inferred the facing. The full-frame
capture replaced that; the earlier extract is kept as a cross-check, and every
one of its 22,792 positions equals the full-frame decode at the same frame.

See `outbox/cc-session-2026-12-21-nfl-drive-chart-3d-full-frames.md` for what
was verified and how, and `outbox/cc-session-2026-12-20-nfl-drive-chart-3d.md`
for the first version.

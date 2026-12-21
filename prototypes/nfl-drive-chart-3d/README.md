# nfl-drive-chart-3d

NFL drive charts in three.js with all 22 players, driven by every recorded frame. Sandbox prototype (nothing here ships; see `docs/OPERATING-MODE.md`).

## What it is

- **Game board.** Pick one of 7 games (2022 week 2). Every drive is a lane on a 3D field: left-to-right for the away team, right-to-left for the home team, coloured and labelled by result. White dots mark plays that have 22-player tracking.
- **Drive view.** Click a lane or a drive in the list. The plays of the drive are chips along the bottom (arrow keys step through them). Each tracked play opens on the line-up before the snap and plays through every recorded frame (10 per second): position, speed and body orientation of all 22 players and the football.
- **Transport.** Play/pause (Space), 0.25x / 0.5x / 1x / 2x (`[` `]`), Start / Snap / Release / End, a scrubber with the play's events on it (ball snap, pass forward, tackle, ...), and `,` `.` to step one frame. The time label says how far from the snap, which frame of how many, whether the instant is a recorded sample or an interpolation between two, and the latest event.
- **Context on every play.** Down and distance, spot, clock, score, win probability, EPA, formation, offense and defense personnel, defenders in the box, pass rushers, coverage, time to throw, pressure, target route, air yards, completion probability.
- **Player cards.** Click any player: name, number, position (the archive's fine one: T, G, C, DE, NT, OLB, CB, FS ...), height, weight, college, experience, then from the tracking: live speed and acceleration at the scrubber, top speed (mph and yd/s) and when, peak acceleration, distance run in the play and after the snap, a speed sparkline, alignment at the snap, nearest teammate and opponent at the snap and at the release.
- **Overlays.** Trails (the path each of the 22 and the ball has travelled so far in the play, the ball at its inferred height), velocity arrows (0.4 yd per yd/s along the direction of travel), jersey number and surname labels, line of scrimmage and first-down line.
- **Cameras.** All-22, Sideline, QB view, Top, Defense end, Whole drive, and Follow ball. All-22, Sideline, Top and Defense end keep their viewing angles and stand as close as they can while holding all 22 players, the ball and its spot on the grass on every frame of the play (`src/camfit.js` solves the distance and aim in closed form; the fit is made again when the canvas changes shape, until you move the camera). Follow ball does the same continuously over the frames from just behind the current one to 1.5 s ahead: the aim eases (0.3 s), the distance grows in a quarter second and relaxes over a second, and the frame on screen is always held; your orbit, zoom and pan are kept while it runs. QB view and Whole drive are fixed poses. A play with no tracking has no players to frame and keeps the fixed pose. Drag to orbit, scroll to zoom (ctrl or cmd and scroll when the page is stacked), right-drag to pan. Keys 1 to 7.
- **Layout.** From 1000 px wide (and a window wider than 5:4) three columns: drives, the canvas over the note and the controls, the play panel; nothing sits on the canvas (the note is under it, not over it, because a note over the canvas hid bodies on a third to nine tenths of the frames), and the middle column scrolls when they do not all fit. Narrower or taller windows stack the page: a 4:3 canvas, then controls, the full drives list and the play panel, and the page scrolls (no panel is a scroll box of its own). Picking a drive from the list scrolls back up to the canvas if it is out of sight. The camera's field of view widens on a narrow canvas so the field stays in frame. When stacked, the wheel scrolls the page over the canvas and zooms with ctrl or cmd held. Touch is not verified: a finger that starts on the canvas rotates it.
- **Real height and weight** scale each body (toggle). Player size slider enlarges all players for readability (exaggerated on purpose, default 1.4x).

## Build and verify

```
npm install                 # three only; esbuild comes from the playground's node_modules
npm run data                # joins the sources into data/drives-2022-w2.json and data/frames/*.json.gz
npm run build               # dist/index.html: one file with the tracking embedded, no network at runtime
npm run verify              # opens dist/index.html in Chromium, every tracked play, every check prints its denominator
npm run build:hosted        # dist-hosted/: index.html (1.8 MiB) + frames/<game>.json (7 files, 41.6 MiB), for a page that must stay under 16 MiB
npm run verify:hosted       # the same checks on dist-hosted/ served over http, plus its frames files
npm run mutate              # each mutation of the decoder, the page and the builds must turn a check red
```

The two builds are one page. `dist/index.html` embeds every game's tracking (17.5 MiB, works from `file://` with no network). `dist-hosted/` declares `<meta name="field-frames" content="files:frames/">` and the page fetches the one game it needs when you pick it (5 to 7 MB); the loader reads that declaration, so there is exactly one source per build and no fallback between them. A hosted artifact page may be at most 16 MiB, which is why the second build exists.

In a container whose Chromium is not the revision Playwright expects, set `PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium`.
`npm run data` needs the capture's files at a pinned commit of the client repo (`scripts/frames-lib.mjs`): it reads them from a local checkout when one holds the pin, else through `gh api`. The frames are not committed here (they are tracking data from a Kaggle archive, so they are rebuilt from the pin; `data/frames/` and `dist/` are gitignored).

## Data lineage (all real)

| Layer | Source | Joined on |
|---|---|---|
| 10 Hz x, y, speed, acceleration, body orientation of 22 players and the football, every frame of the play | NFL Big Data Bowl 2022 week 2 (Kaggle archive `nfl-big-data-bowl-archived-data-2025`), captured by the client repo (`jubilant-bassoon` `outbox/bdb-full-frames/`, commit `5a1157a`), read at that pin | n/a |
| Fine position (T, G, C, DE, DT, NT, OLB, ILB, MLB, CB, FS, SS ...) | the same archive's `players.csv`, captured at the same commit | `nflId` |
| Down, distance, drive, description, EPA, WP | nflverse `play_by_play_2022` | `old_game_id`, `play_id` |
| Formation, personnel, coverage, time to throw, pressure, route | nflverse `pbp_participation_2022` | `old_game_id`, `play_id` |
| Name, jersey, height, weight, college, experience | nflverse `roster_weekly_2022` (week 2) | `gsis_it_id` = tracking `nflId` |
| Stadium, roof, surface, spread, coaches | nflverse `games.csv`, `teams_colors_logos.csv` | game id |

`scripts/build-drive-data.mjs` asserts every join and exits non-zero if one stops holding. Measured 2026-12-21: the capture's files equal the report's sha256 and each decode reproduces the capture's own checksum (7 of 7 games); 839/839 tracked plays join pbp and participation, tracked offense equals `posteam` on all 839, participation ids equal the captured 22 on 839/839, 11 v 11 by club on 839/839, exactly one SNAP frame at the `ball_snap` (or `snap_direct`) event on 839/839, 18,458/18,458 player-slots have an archive position and a roster row with matching team; and the earlier two-frame extract in field-laboratory agrees with the full-frame decode on 22,792/22,792 positions.

## What is NOT real (and is labelled in the page)

- **839 of 1,066 plays are tracked (79%).** Runs 303/331, passes 525/545, QB kneels 11/12 (the 20 + 28 + 1 plays of those types that are missing were not investigated either). Punts (0/65), field goals (0/19), extra points (0/37) and no-plays (0/57) have context but no positions: the archive's play list for these 7 games holds 840 plays, none of those four types, and why was not investigated. Those plays say "no tracking".
- **The ball's height is inferred.** Its x and y are tracked; its height is not. It sits on the ground until the snap, is carried at chest height, and flies a parabola between `pass_forward` and the arrival. The page labels it as inferred.
- **Pose is inferred, facing is measured.** The tracking has no joints. Stance (three-point, passing set, stride) is chosen from position, phase and measured speed, and the stride's pace follows the distance run. Body orientation is the measured `o` and equals the capture to 7e-6 degrees. Velocity arrows are the measured speed along the displacement.
- **Direction of motion `d` is not embedded** (it is derived from the displacement for the arrows; the capture holds it and measured 99.9% agreement).
- **Heights differ from the archive's on 94 of 516 players** by -3 to +2 inches; the roster's is displayed. Weights are equal.
- **Uniforms** are team colours (home coloured, visitors white), not exact kits. The stadium is generic, not a model of the venue; day, night and dome follow kick time and roof.
- Temperature and wind are blank in the source for these games and are shown as "not recorded".
- 1 BAL "drive" is a PAT row with no scrimmage play and is listed but has no lane.

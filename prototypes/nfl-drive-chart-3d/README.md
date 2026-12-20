# nfl-drive-chart-3d

NFL drive charts in three.js with all 22 players. Sandbox prototype (nothing here ships; see `docs/OPERATING-MODE.md`).

## What it is

- **Game board.** Pick one of 7 games (2022 week 2). Every drive is a lane on a 3D field: left-to-right for the away team, right-to-left for the home team, coloured and labelled by result. White dots mark plays that have 22-player tracking.
- **Drive view.** Click a lane or a drive in the list. The plays of the drive are chips along the bottom (arrow keys step through them). For each tracked play all 22 players stand where the data puts them at the snap, and at the pass release (slider or Play).
- **Context on every play.** Down and distance, spot, clock, score, win probability, EPA, formation, offense and defense personnel, defenders in the box, pass rushers, coverage, time to throw, pressure, target route, air yards, completion probability. Click any player for name, number, height, weight, college, experience, alignment, nearest teammate and opponent, net movement.
- **Cameras.** All-22 (high, behind the offense), Sideline, QB view, Top, Defense end, Whole drive. Drag to orbit, scroll to zoom.
- **Real height and weight** scale each body (toggle). Player size slider enlarges all players for readability (exaggerated on purpose, default 1.4x).

## Build and verify

```
npm install                 # three only; esbuild comes from the playground's node_modules
npm run data                # joins 5 sources into data/drives-2022-w2.json (downloads to data/.cache)
npm run build               # dist/index.html: one file, no network at runtime
npm run verify              # opens dist/index.html in Chromium, 16 checks, each prints its denominator
node scripts/mutate.mjs     # 8 mutations; each must turn the verifier red
```

In a container whose Chromium is not the revision Playwright expects, set `PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium`.

## Data lineage (all real)

| Layer | Source | Joined on |
|---|---|---|
| 22-player x/y at `ball_snap` and `pass_forward` | NFL Big Data Bowl 2022 wk 2, via `field-laboratory/data/bdb-event-frames-2022-w2.json` | n/a |
| Down, distance, drive, description, EPA, WP | nflverse `play_by_play_2022` | `old_game_id`, `play_id` |
| Formation, personnel, coverage, time to throw, pressure, route | nflverse `pbp_participation_2022` | `old_game_id`, `play_id` |
| Name, jersey, height, weight, college, experience | nflverse `roster_weekly_2022` (week 2) | `gsis_it_id` = tracking `nflId` |
| Stadium, roof, surface, spread, coaches | nflverse `games.csv`, `teams_colors_logos.csv` | game id |

`scripts/build-drive-data.mjs` asserts every join and exits non-zero if one stops holding. Measured 2026-12-20: 545/545 tracked plays join pbp and participation, tracked offense equals `posteam` on all 545, participation `players_on_play` equals the tracked 22 ids on 545/545, 11,990/11,990 tracked player-slots resolve to a roster entry with matching team.

## What is NOT real (and is labelled in the page)

- **Tracking is dropbacks only.** 545 of 1,066 plays (51%). Runs, kicks and penalties have context but no positions.
- **Two frames per play.** Nothing between snap and release was recorded in this extract. The slider and Play button interpolate linearly and say "interpolated".
- **Pose and facing are inferred** from role and from how far the player travelled. Orientation, speed and the ball are not in the extract; the ball is placed at the centre at the snap and at the passer after.
- **Pass arc** ends at the line of scrimmage plus real air yards, at the target's real release-frame width. Approximate.
- **Net speed** is net move divided by time to throw: a lower bound, the path is not tracked.
- **Uniforms** are team colours (home coloured, visitors white), not exact kits. The stadium is generic, not a model of the venue; day, night and dome follow kick time and roof.
- Temperature and wind are blank in the source for these games and are shown as "not recorded".
- 1 tracked play has no centre in the offense, so its ball is hidden rather than guessed. 1 BAL "drive" is a PAT row with no scrimmage play and is listed but has no lane.

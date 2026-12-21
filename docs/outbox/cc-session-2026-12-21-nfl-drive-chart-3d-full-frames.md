# Session 2026-12-21 — nfl-drive-chart-3d plays every recorded frame

Repo: field-playground (sandbox). Prototype: `prototypes/nfl-drive-chart-3d`. Experiment: `docs/EXPERIMENT-nfl-drive-chart-3d.md`.
Follows `cc-session-2026-12-20-nfl-drive-chart-3d.md` (two frames per play, dropbacks only). The capture this uses was built in the client repo the same day (`jubilant-bassoon` `outbox/cc-session-2026-12-21-bdb-full-frames-capture.md`, data at commit `5a1157a`).

## What changed

- **Data.** `scripts/frames-lib.mjs` reads the capture at a pinned commit (`5a1157af…`), from a local checkout's object store when it holds the pin and through `gh api` otherwise. Each file's sha256 must equal the capture's report and each decode must reproduce the capture's own checksum. `scripts/build-drive-data.mjs` joins it to nflverse and writes `data/drives-2022-w2.json` (1,078 KB) and `data/frames/<game>.json.gz` (not committed: tracking data from a Kaggle archive; rebuilt from the pin).
- **Page.** `src/frames.js` decodes a play (entity-major delta series, angles wrapped at 3600), samples it at any fractional frame, derives the stride phase from distance run, and infers the ball's height. `src/main.js`: playback at 0.25x to 2x, scrubber with event ticks, frame stepping, Start / Snap / Release / End, trails and velocity arrows for all 22 and the ball, a follow-ball camera, and player cards with live speed, top speed, peak acceleration, distance run, a speed sparkline and alignment. Bodies take the measured orientation; stance and stride are drawn from position, phase and measured speed (`src/players.js` `poseAt`).
- **Build.** `scripts/build.mjs` embeds each game's frames (base64 of the gzipped file) as a `<script type="application/octet-stream">`, unpacked on demand with `DecompressionStream`: one file, no network. `dist/index.html` is 17.9 MB (17,902 KB: js 800, data 1,078, tracking 15.6 MB). The `d` field (direction of motion) is not embedded: it is derived from the displacement, the capture measured 99.9% agreement, and leaving it out takes the seven games' frames from 16,382,220 to 12,297,710 bytes gzipped (24.9% less; measured 2026-12-21 from the pinned files and the embedded ones).
- **Hosted build** (second commit). A hosted artifact page may be at most 16 MiB (`guide` topic `pages`, read 2026-12-21) and `dist/index.html` is 17.5 MiB, so `scripts/build.mjs --hosted dist-hosted` writes the same page without the embedded frames (1.84 MiB) and the seven games' frames as `frames/<game>.json` (the gunzipped bytes of the sha256-checked files, 41.6 MiB in all). The page declares its source in `<meta name="field-frames" content="files:frames/">`; `src/frames.js` reads that declaration, so each build has exactly one source and nothing falls back to the other. Only the game you open is fetched (5 to 7 MB).
- **Players.** The nflverse roster groups positions (OL, DL, LB, DB); the archive's `players.csv` has T, G, C, DE, DT, NT, OLB, ILB, MLB, CB, FS, SS. The client's `capture-bdb-players.py` (run 50705910425, commit `5a1157a`) captured it for the 516 tracked ids; the page uses the archive's position and the roster's name, jersey, height, weight, college and experience.

## Premises tested before building (one command each)

| premise | command | result |
|---|---|---|
| the capture is the pinned bytes and decodes to what the capture checksummed | sha256 against the report; JS decode, checksum against `checksum_built` | 7/7 files, 7/7 checksums equal; the JS decode reproduces the Python one |
| both transports return the same bytes | local object store vs `gh api` | identical |
| the capture holds the same plays, events and positions as the earlier two-frame extract | every extract position against the full-frame decode at the same event frame | 22,792/22,792 x and y equal over 545 plays; side and team 22,792/22,792; position code 22,792/22,792 |
| every captured play joins pbp and participation, offense is `posteam` | join 839 plays | 839/839; `posteam`/`defteam` equal `off`/`def` 839/839; participation ids equal the captured 22 ids 839/839 |
| each play has 22 players and a football, 11 v 11 by club, one SNAP frame at the snap event | count | 839/839 (836 `ball_snap`, 3 `snap_direct`) |
| every tracked player has an archive position and a roster row whose team equals the club | join 18,458 player-slots (516 ids) | 18,458/18,458 and 18,458/18,458 |
| roster name equals the archive's | compare 516 ids | 512/516; the 4 differences are spellings of the same people (Robby Anderson / Robbie Chosen, Jacob / Jake Martin, Josh Allen / Josh Hines-Allen, Joe / Joseph Fortson) and are an exact allowlist in the build |
| roster height equals the archive's | compare 516 ids | differs by -3 to +2 inches for 94; weight equal for all 516; the roster's is displayed |
| `o` means "faces", 0 = +y, clockwise; downfield for the offense is 90 | `scripts/probe-orientation.mjs` (`data/orientation-probe.txt`) | at the snap offense faces 85.9 deg and defense 267.5 deg (n = 9,229 each, concentration 0.89 and 0.82); of 161,950 player-frames above 5 yd/s the body is within 45 deg of the direction of motion on 80.6% and within 90 deg on 96.4% |
| the tracked ball at the snap sits on the pbp line of scrimmage | all 839 plays | median 0.33 yd, 95th percentile 1.59 yd, max 4.42 yd |

## Verified (artifacts: `data/verify-result.json`, `data/mutation-result.json`, `data/orientation-probe.txt`)

- **56/56 checks on `dist/index.html`, every tracked play (stride 1), each printing its denominator** (the 21 layout and pixel-size checks were added by the third to fifth commits, see "Layout"; the 35 before them are described here): 839/839 plays unpack to the capture's own numbers on x, y, s, a, o of 23 entities (134,779 frames); 120,692/120,692 sampled player-frames equal the capture in position (max error 0) and speed, and in body orientation to 8.5e-6 deg; 5,486/5,486 sampled ball frames; halfway between two samples is the midpoint, the facing the shorter-arc mean, and the label says interpolated, 839 plays x 22; event ticks 839/839 at their frames; top speed and distance run 18,458/18,458 player-plays; 226/226 untracked plays show no players, a disabled transport and the no-tracking note; LOS drawn on 1,065/1,065 plays, first-down line on 1,027/1,027; labels 22/22; 66/66 player cards (22 players on a pass, a run and a sack); 7/7 cameras; 0 console messages; 0 network requests.
- **Hosted build, same sweep over http: 59/59 checks, every tracked play** (`data/verify-result-hosted.json`): the 56 above plus the page within 16 MiB with no embedded frames and requests only to its own origin (1.84 MiB of 16; `/index.html` then `/frames/2022091500.json`), 7/7 frames files equal in sha256 to the embedded form of the verified capture, every game fetched exactly once (7 requests), and a frames file removed from a copy is a named error on the page ("Tracking for this game could not be read: frames/2022091805.json: HTTP 404", 0 players drawn). The embedded build was re-run after the loader change: 35/35 on all 839 plays (56/56 after the layout changes).
- **65/65 mutations caught** (41 at the second commit, plus 16 for the layout and camera at the third, 1 for the drives list at the fourth and 7 for the scroll back to the canvas at the fifth), each by the check built for it (`scripts/mutate.mjs`; anchors asserted unique and applied before each run): 60 source mutants (29 of the decoder, sampler, page and pose, 24 of the layout, camera fit, wheel and scroll handling, and 7 of the hosted loader and hosted build: wrong file fetched, HTTP status ignored, no caching, declaration never read, gzip written as json, frames still embedded, declaration omitted), each run through the verifier on every 12th play (64 tracked plays and 28 untracked), and 5 of the data build (checksum drops a field, decode without angle wrap, quantiser off by one, embed writes y as x, and one flipped byte in a cached capture file).
- **Artifact:** `https://claude.ai/artifact/9FwjfemSKDUkugrkJLZptp` (private, version `1797874468-9d71` after the whole-play camera and the note moved off the canvas, index.html sha256 `10c1a694c92824eb4dbd3aecb763fd8d54bb2296beef0935ea852095f68ade5f`; `1797836425-79b9` after the scroll back to the canvas; `1797827613-09a7` after the drives-list fix; `1797824851-e28e` after the layout commit; `1797818542-a2c1` before it) holds `dist-hosted/`: 8 files, 45,542,209 bytes, and the server's sha256 for each equals the local file's (read back with `list_files` after the camera publish, index.html 1,941,140 bytes; only `index.html` was sent, the seven frames files were unchanged and already equal).

## Layout (third commit): aspect ratio and scrolling in the artifact frame

Request: "fix aspect ratio and scrolling for artifact ui". Measured first, 2026-12-21, Chromium 1600x900 down to 390x844, `dist/index.html`, drive 0 play 1 open (`#gl` rects from `getBoundingClientRect`):

| viewport | canvas before | what was wrong |
|---|---|---|
| 1600x900 | 936x854, 1.10:1 | the 235 px control panel lay over the bottom of the canvas |
| 1200x800 | 536x754, 0.71:1 | portrait sliver; the 318 px control panel covered a large part of it |
| 820x900 | 300x854, 0.35:1 | the same, narrower |
| 520x800, 390x844 | width 0 (buffer stuck at 300x150) | left and right panels overlapped each other (230+290 px on a 520 px window); controls 22 px wide |
| any | `document` never scrolled | `html, body { overflow: hidden }` over a `position: fixed` app, with nothing in it able to scroll |

Cause: a fixed three-column layout (the two side panels took 664 px, or 520 px under 1100 px) with the canvas sized as the remainder, the controls laid over it, and no narrow layout. The camera's vertical field of view was fixed, so a narrow canvas also cut the field off at the sides.

What changed (`src/template.html`, `src/main.js`; the data, decoder and playback code are untouched):

- **Wide** (width at least 1000 and window wider than 5:4): the header over three grid columns (drives, stage, play). The stage is a grid of the canvas (a row of at least 300 px) over the controls, so the controls no longer cover it; where both do not fit, the stage scrolls. The side panels are 312 and 352 px from 1400 px up and 250 and 300 px below that. The note that explains each view stays over the canvas, inside it.
- **Stacked** (width at most 999, or a window at most 5:4): the page scrolls. The canvas is a 4:3 box (at least 260 px and at most 72% of the window's height), then the note, the play strip and controls, then drives and the play panel side by side (one column under 600 px). The drives list scrolls inside a box of at most 520 px.
- **Camera.** A preset's vertical field of view is for a canvas at least 1.5:1; on a narrower canvas it widens so the horizontal field of view stays what it is at 1.5:1 (capped at 100 degrees). The 70 px view offset that lifted the scene clear of the controls is gone, since the controls are no longer over the canvas.
- **Wheel.** Stacked, a wheel turn over the canvas scrolls the page and zooms only with ctrl or cmd held (a trackpad pinch arrives that way). Wide, it zooms as before.

Verified (every check prints its denominator; full run: `data/verify-result.json`, `data/verify-result-hosted.json`):

| claim | artifact |
|---|---|
| no horizontal scroll | 14/14 viewports (320x568 up to 1920x1080, with 999/1000 wide, 1000x799/1000x800 and 1000x1100 either side of the two media-query boundaries) |
| the canvas is at least 320x260, between 1.2:1 and 2.4:1, its buffer equals its size times the pixel ratio, the camera aspect equals it | 14/14 viewports; from 450x300 (1000x700) to 1256x791 (1920x1080) and 320x260 (320x568) |
| nothing but its own overlays covers the canvas; the note is inside it or wholly outside it | 14/14 |
| every control, panel and readout (26 selectors, 490 elements) scrolls into view, lies inside the window and is the topmost thing at its centre | 490/490 over 14 viewports; a box taller than the window must show its top edge |
| no page, column or panel hides content with overflow hidden | 126/126 boxes over 14 viewports |
| stacked, the page is taller than the window and scrolls to its end; wide, it does not scroll and each column ends inside the window | 14/14 |
| the JS copy of the media query (`STACK_MQ`) agrees with the CSS | 14/14 viewports agree on which layout is on, and the sizes match the written rule |
| the horizontal field of view is that of 1.5:1 below 1.5:1, and the preset's 38 degrees above it (formula written out again in the verifier) | 14/14 |
| all 22 players, feet and head, are in frame with the all-22 camera at the snap | 616/616 points (22 players x 2 x 14 viewports), one pass play |
| wheel: wide zooms (7.73 yd); stacked scrolls the page 300 px and leaves the camera (0 yd); stacked with ctrl zooms (10.51 yd) and leaves the page | one run each at 1600x900 and 820x900 |
| 16 mutants, each turning the check built for it red: canvas row may collapse, canvas fixed 300x150, stacked box loses its ratio, controls overlaid on the canvas, stage clips instead of scrolling, stacked page cannot scroll, stacked app stays fixed, controls overflow sideways, CSS query drops the aspect branch, JS query drifts from CSS, field of view never fitted, fit starts at 1.0, all-22 camera too close, wheel always zooms, ctrl never zooms stacked, wheel never zooms wide | 16/16 (65/65 over the whole set with the later mutants below) |

### Portrait follow-up: the drives list was cut off

Report: "Portrait mode cuts off drive selection". Measured, 2026-12-21, `dist/index.html`, first game (23 drives): at 390x844, 430x932, 600x1000 and 768x1024 `#left` was a 520 px box (`max-height: min(520px, 70vh)`, `overflow-y: auto`) around a 1,597 px list, so 7 of the 23 drives were in view and the rest were behind a scroll box of its own, thin on desktop and invisible on a phone. I had put the cap in on purpose, and the 490/490 reach check passed because `scrollIntoView` scrolls such a box from script: the check could not see a box a person had to find and scroll.

Fix: the cap is removed in the stacked layout, so the whole list takes its height in the page and the page scrolls (one scroll, no box inside it). Cost, stated: in one column the drives list is 1,597 px of the page before the play panel (the play panel and roster follow it).

Verified (`data/verify-result.json`, `data/verify-result-hosted.json`, full run on all 839 tracked plays):

| claim | artifact |
|---|---|
| stacked, the drives list and the play panel have no scroll box of their own | 14/14 boxes over 7 stacked viewports (`scrollHeight - clientHeight` at most 1 px) |
| in portrait a real click opens the first and the last drive | 4/4 clicks: 390x844 and 768x1024, drive 1 of 23 and drive 23 of 23, each reaching drive mode on that drive |
| the check can fail | mutant `layout-stacked-drives-list-capped` (the cap put back) turns exactly that check red; 58/58 over the whole set |

The follow-up the fix left open (after a drive is chosen far down the page the canvas is a screen above, and the page did not scroll back to it) was done next, below.

### Scroll back to the canvas after picking a drive (stacked layout)

Request: "scroll back to the canvas after picking a drive". `revealCanvas()` in `src/main.js`, called after a click on a row of the drives list: if the stacked layout is on and the canvas box is not wholly in the window, `#view.scrollIntoView({ block: 'start' })`, smooth, or immediate under `prefers-reduced-motion`. Not called for a lane clicked on the canvas (the canvas is in view) nor in the wide layout (the list is beside the canvas).

A defect found by the first run of the check: the page stopped 419 px short of the canvas. Cause: `renderStripSel` centred the chosen play's chip with `chip.scrollIntoView({ block: 'nearest', inline: 'center' })`, which also scrolls the page, runs after the play's frames are unpacked (so after the smooth scroll had started) and replaced it. The strip now centres its chip by setting its own `scrollLeft` (`centreChip`), so choosing a play moves the strip and never the page. One more of my own test faults on the way: scroll anchoring moves `scrollY` by the 14 px the note above the view gains or loses between plays, so the test that the page is not moved switches `overflow-anchor` off, and it scrolls to 1500 px, not to the end, where a shorter play panel clamps `scrollY` by itself (measured 3096 to 2289).

Verified (full run, 839 tracked plays; `data/verify-result.json`, `data/verify-result-hosted.json`):

| claim | artifact |
|---|---|
| with the canvas out of sight (the clicked row scrolled to the top of the window), a click on the first and on the last drive scrolls the page until the whole canvas is in view with its top edge at the top of the window | 4/4 at 390x844 and 768x1024: canvas top 0, bottom 292 of 844 and 576 of 1024 |
| under reduced motion the scroll is already done when the click returns | 390x844, drive 23: canvas top 0 from -1,607 |
| stacked with the whole canvas already in view, a click moves nothing | 1000x1100: page 0 before and after |
| wide, a click moves neither the page nor the stage | 1200x480, stage scrolled 100: 100 before and after, page 0 |
| choosing the last play of the longest drive (12 plays) scrolls the strip to it and does not move the page | 2/2 windows: 390x844 (strip shows 366 of 1,178 px), 1600x900 (912 of 1,178 px) |
| the checks can fail | 7 mutants, each turning its check red: no scroll, aligned to the bottom, also when wide, ignores the canvas being in view, ignores reduced motion, the strip scrolls the page again, the strip never scrolls; 65/65 over the whole set |

Owner report, 2026-12-21, after the artifact was updated to `1797836425-79b9`: "Seems good on a pixel" (a Pixel phone; model, Android version and whether it was the claude.ai app or a browser were not stated). A manual observation of the layout, the drives list and the scroll back to the canvas; it is not an automated check and is not in the verifier.

Still not verified: a recorded touch scroll (what the owner saw is not measured); how long the smooth scroll takes (not measured, only that it has ended when position is read); other devices and the desktop frame size the owner uses.

Defects found on the way, in the page and in my own checks: the camera-button row was 447 px wide in a 390 px window (the control groups now wrap; found by listing elements past the window's right edge); the first layout run failed at 320x568 (a 347 px canvas on a 320 px window: with `aspect-ratio` set and a width of `auto`, `min-height: 260px` is carried into the width by the ratio; fixed with `width: 100%`) and on `#sit` at 1200x480 (the check required a box taller than the window to lie inside it); one mutant (canvas fixed 300x150) was first NOT CAUGHT because the existing pixel check cut `height - 190` out of a 150 px canvas, got a negative clip and hung in `page.screenshot` until its timeout instead of printing FAIL. The pixel check now cuts nothing (the controls are not over the canvas) and fails by name when the canvas is under 100x100. The first reach check also could not see an `overflow: hidden` stage, because `scrollIntoView` scrolls such a box from script; the check "no box has content cut off by overflow hidden" asks the boxes themselves.

Not verified: touch. OrbitControls sets `touch-action: none` on the canvas, so a finger that starts on the canvas rotates and does not scroll; the stacked canvas is at most 72% of the window, so the header, controls and panels are there to start a scroll from. Whether this is comfortable on a phone, or whether `touch-action: pan-y` would be better, was not tried: Chromium here cannot arbitrate a real touch scroll against a pinch. Also not checked: the page in claude.ai's frame (the emulator did not start earlier), a pixel ratio other than 1, the board view at the narrow sizes beyond two screenshots (1600x900 and 390x844: the whole field and the lane labels are in frame), and the other six camera presets for being in frame at narrow sizes (only all-22 is asserted).

## Camera (sixth commit): the whole play in view, and a Follow ball that shows the play

Request, 2026-12-21: "Different views are good, but, Camera isn't as flexible from a fixed position". Asked which limit it was, the owner answered (free text): "The viewfinder often doesn't show the whole play or the follow ball option often isn't at a conducive angle to see full context". So the work is framing, not controls.

**Premise measured before building** (Chromium, every 3rd tracked play = 280 plays, every 2nd frame from the line set to the last frame, the 22 players' feet and heads at 2 yd and the ball; a camera built from the preset's pose with three's own `lookAt` and projection): the share of plays where all of them are inside the picture on every frame.

| view | canvas 1.53:1 | canvas 1.33:1 |
|---|---|---|
| All-22 | 55.0% | 58.2% |
| Sideline | 45.7% | 48.9% |
| Top | 39.6% | 57.1% |
| Defense end | 8.2% | 9.6% |
| Follow ball (the old offset, 15 yd back, 9 up, 15 over) | 2.9% | 2.9% |

Orbit, pan and zoom all worked (zoom 4 to 220 yd, camera down to 1.2 yd above the grass); what failed was where each preset started. The plays' footprint explains it: 22 players span a median 29 yd along the field (90th percentile 44) and 39 across (47), and the fixed poses assumed a 40-yd box.

**A second premise, found by looking at the pictures after the fit was verified.** In the screenshots the note box ("Tracked play, every 0.1 s ...") lay over the top-left of the canvas, and the fit knows nothing about it: every check projected points into the canvas, and the layout check allowed the note to be "inside it or wholly outside it". One probe (Chromium on SwiftShader; every 25th tracked play = 34 plays; every 5th frame; the settled fitted camera, projected to pixels with the page's own camera; a hit is any of a player's 44 points, feet and body top, inside `#note`'s rectangle):

| canvas (note) | All-22 | Sideline | Top | Defense end |
|---|---|---|---|---|
| 1600x900 (936x611, note 480x85) frames with a body under the note | 337/1090 (31%) | 640/1090 (59%) | 511/1090 (47%) | 372/1090 (34%) |
| plays where it happened | 29/34 | 23/34 | 30/34 | 17/34 |
| 1280x720 (730x382) frames | 898/1090 (82%) | 1013/1090 (93%) | 929/1090 (85%) | 1088/1090 (99.8%) |
| 390x844 stacked (note under the canvas) | 0/1090 | 0/1090 | 0/1090 | 0/1090 |

So "the whole play is in the picture" was true of the projection and false of what a person saw, on the sizes the page is most likely to be used at. The fix is the layout, not the fit (a corner box is not a rectangle the fit can reserve): the note has a row of its own under the canvas at every size, as the stacked layout already had. The cost is the canvas's height by the note's (1600x900: 611 to 551 px, 1.53:1 to 1.70:1; a play with no tracking, or the board, has a longer note, so the canvas is up to one line shorter there, and a note that changes height resizes the canvas, which refits).

**What changed** (`src/camfit.js` new; `src/template.html`: the note moves out of the canvas; `src/main.js`; the data, decoder and players are untouched):

- **All-22, Sideline, Top and Defense end** keep the direction they looked along (`position - target` of the old fixed pose, which is still the single source of it, `fixedPreset`) and take their distance and aim from the play: the nearest camera along that direction that holds all 22 players (feet and the top of the body, 2.6 yd per unit of the size slider with the name label), the ball (on the grass and where it is, at its inferred height) on every frame of the play, 0 to the last, with a 3% margin to each edge. The distance and aim come from a closed form (`fitView`): for each point the frustum constraint is linear in the aim and the distance, so the answer is four maxima over the points. Nothing is searched. The effective field of view is the layout's (`fitFov`), so a narrow canvas gets a nearer or wider fit.
- **The point the camera orbits** is slid along the view axis to the grass (at most 0.8 of the distance either way). The best aim for a deep play on a tilted view was up to 24 yd below the grass; the camera does not move, only its pivot.
- **Refit.** When the canvas changes shape, and the user has not dragged, wheeled or panned since the preset was set (`S.moved`, set by OrbitControls' `start` event, cleared by every preset), the preset is fitted again (0.25 s glide). Moving the size slider does the same.
- **Follow ball** is the same fit made every frame over the frames from 3 behind to 15 ahead (1.5 s) of the current one, along the All-22 direction. The aim eases (0.3 s), the distance grows in 0.25 s and relaxes over 1 s, and it is never less than the current frame needs, so the frame on screen is always held. The ball is always in the picture; it is not held at the centre. What the user does is read back from the camera before each frame and kept: orbit as the direction, wheel as a factor on the distance, pan as an offset on the aim. The camera never goes below 1 yd. Entering Follow ball glides to the live pose.
- **The note** is a row of the stage under the canvas, wide and stacked alike (`grid-template-areas: "view" "note" "bottom"`); it no longer overlays the canvas at any size.
- QB view, Whole drive and the board are the fixed poses they were. A play with no tracking has no players to frame and keeps the fixed pose.

**Verified** (every check prints its denominator; embedded and hosted builds; `data/verify-result.json`, `data/verify-result-hosted.json`). The pose is the page's; the test is made in the verifier with a fresh three.js camera built from that pose, the layout's fov rule and the canvas's own size, and positions from the unpacked capture mapped by the formula written out again (`x - 60`, `26.65 - y`); the capture itself is proved equal to the reference decode by the sweep above it.

| claim | artifact (embedded build, every tracked play; the hosted build has the same camera rows) |
|---|---|
| the four fitted views look along the directions they did | worst error 0.0000 deg over 10,068 views (839 plays x 4 views x 3 canvas shapes) |
| the body-top height used covers the tallest body and its name label | tallest measured 2.471 per unit size on every 5th frame of 839 plays, framed at 2.6 |
| All-22, Sideline, Top and Defense end hold all 22, the ball and its spot on the grass, every frame of every play | 3,356/3,356 play-views and 24,799,336/24,799,336 points, at each of canvas 1.70:1, 1.33:1 and 2.17:1 |
| and stand no further back than they must | outermost point of every play 0.926 to 0.932 of the frame edge (margin 0.94) at each shape |
| Follow ball holds all of them at every step, at 1x and 2x, and at once after a scrub | 27,793,660/27,793,660 points over 604,210 steps of 839 plays; 2,517/2,517 scrubs held; each shape |
| Follow ball has the next second in the picture | 377,054/377,054 steps at each of three sizes |
| Follow ball moves smoothly and comes to rest where a fresh start puts it | aim at most 8.9 yd/s, distance at most 29.7 yd/s, at most 1.11x the whole-play view; 839/839 plays rest within 0.4% of the fresh fit |
| a fitted view orbits about a point on the grass, from at least 1 yd up | aim height at most 0.0000, camera at least 3.6 yd up, distance at most 112 yd (limit 220) |
| in the running page (the real loop), Follow ball holds all 22 and the ball after every frame it draws | 2,790/2,790 points over 62 drawn frames |
| the user's orbit, zoom and pan are kept while Follow ball runs; 1 yd floor | orbit 98.6 deg and 0.05 deg change in 2.5 s; zoom 0.66 and 0.66 after 2 s; pan 5.0 yd and 0.02 yd drift; camera 1.00 yd up at the horizon |
| a fitted view is fitted again when the canvas changes shape, and a moved view is left where it is | 7,866/7,866 points at each of three sizes, outermost 0.936 to 0.937; the moved view shifted 0.033 yd |
| nothing sits on the canvas | at every point of a 40 x 26 grid over it the topmost element is the canvas: 14,560/14,560 points over 14 window sizes, 0 outside the window; the note wholly outside it: 14/14 |
| totals | embedded build 78/78 checks (`data/verify-result.json`), hosted build 81/81 (`data/verify-result-hosted.json`) |
| mutants | 89/89 caught, each by the check built for it (`data/mutation-result.json`; 84 source mutants on every 12th play, 5 build mutants; anchors unique and applied before each run): the 65 of the earlier commits with "all-22 too close" replaced by "all-22 looks from a different angle", plus 22 for the fit and Follow ball (margin, body height, presets not fitted, line-set-only fit, ball in the air or at all forgotten, wrong fov, aim off-centre, aspect swapped, too far back, pivot in the air, current frame not held, no look-ahead, aim or distance not eased, never relaxes, orbit, zoom or pan forgotten, no floor, no refit on resize, refit overriding the user), plus 2 for the layout (note back over the canvas; the labels layer taking the pointer). The first full run of the 87 mutants before the note was moved was 87/87; it was repeated on the final code. |

**Defects found on the way** (in my first drafts and in the checks, none shipped):

| defect | how found | fix |
|---|---|---|
| the first probe counted the ball at height 0 and found one sideline play with the ball 0.013 of the picture below the edge | the probe, one play of 280 | the ball's spot on the grass is a point to hold, as well as the ball in the air |
| Follow ball's distance jumped 224 yd/s | a 60 Hz simulation of Follow ball, worst step printed with its state | the eased aim and distance were measured from a plane through an origin that switched at `round(frame)`; they are now defined on the view axis (the grass point and the distance from it), which depends on no origin. Worst step 23.8 yd/s |
| Follow ball's distance moved in 10 Hz steps | same simulation, 60 Hz | the current-frame guarantee reads the bodies at the drawn (interpolated) position, not the two frames around it |
| the pivot of a fitted view was up to 24 yd below the grass | target heights printed in the after-measurement | slid along the axis to the grass |
| the first aspect the sweep used was the board's (1.10:1), not the drive view's (1.53:1) | tightness check failed at one size only | the sweep reads the canvas's size per play after the drive layout is in and fails if the page's camera aspect differs |
| the orbit, pan and "left where it is" checks failed | the canvas drag was still gliding: OrbitControls' damping is counted in frames and this renderer draws few | the checks wait until the camera has stood still for three samples |
| the 1 yd floor check passed with the floor removed | the mutant was not caught, the detail line showed the camera 90 yd from the aim | the check zooms in first and requires that the orbit's own lowest angle at that distance is under 1 yd |
| the mutant "Follow ball never relaxes" survived | 22 of 23 caught | a check that Follow ball, held on the last frame for 5 s, ends where a fresh start would put it |
| the note over the canvas hid bodies on 31 to 59% of the frames at 1600x900, and the checks said the whole play was in view | the screenshots, then the probe above; the layout check had been written to allow the note "inside" the canvas, and the camera checks never asked what was drawn over it | the note leaves the canvas; the layout check requires it wholly outside, a new check requires the topmost element at every point of a grid over the canvas to be the canvas, and two mutants (note back over the canvas; the labels layer taking the pointer) turn them red |
| the mutant "no look-ahead" was not separable by speed (34.9 against 29.7 yd/s) | speeds printed for the mutant | a check that the next second of the play is already in the picture: 100.0% of steps against 66 to 73% without look-ahead |

**Not verified:**

- How Follow ball and the fitted views feel (comfort of the zoom as a play spreads, the aim moving up to 8.9 yd/s, whether 1.5 s of look-ahead is the right amount). Measured: speeds and distances, not preference.
- Frame rate on a real GPU. The sweeps step the page's own function with a synthetic clock, and one run drives the real loop (55 frames), on SwiftShader.
- Name labels at long distance. They are HTML at a fixed size and may overlap when All-22 stands back 100 yd; the check holds bodies and the label's anchor in frame, not that labels are legible.
- Shadows. The sun's shadow box is 72 yd wide and is placed at the line of scrimmage, so players more than about 36 yd from it cast no shadow in any view; a fitted view now shows more of that.
- Touch input for the Follow ball state (orbit, pinch and two-finger pan are read the same way; only mouse was exercised).
- QB view and Whole drive were not changed and were not re-examined for the owner's complaint.

## Defects found on the way (all in the checks or the first drafts, none in what the checks guard)

| defect | how found | fix |
|---|---|---|
| the sweep never called `loadGame` for its game | the first run crashed in `selectDrive` ("reading 'team'") | `A.loadGame(gi)` at the sweep start |
| event ticks compared at 1e-6 percent | FAIL 3/64 at a sample; read the real `style.left` values: Chrome serialises to 6 significant digits (`52.6718%` for 52.67175...%) | tolerance 0.001 percent, printed in the check; the `/(n-1)` to `/n` mutant moves ticks about 0.6% and is still caught |
| stance check failed on 4 of 4,169 linemen-plays | FAIL only in the full sweep (the sample missed it); probe listed 4 players, all in game 2022091500 play 281, whose capture starts at the snap (`sn` 0, no `line_set`), so frame `sn - 1` is -1 clamped to the snap frame, where the pass-set pose is right | the check requires `sn >= 1`; the full run is now 4,165/4,165 |
| "12 of 516 ids have no roster row" (client commit `e1f9d35` message and `capture-bdb-players.py` docstring) | my first probe split the roster CSV on commas and misaligned quoted fields; the build's real parser shows a roster row for all 516 | corrected in the build script's comments here; the client's text is corrected by a follow-up commit there. The players capture stays: the real reason is the coarse roster position |
| roster name equals archive name asserted for every id | failed 18,346/18,458 | four spellings of the same people, now an exact allowlist |
| `selectDrive` returned no promise | the verifier awaits it | returns the `selectPlay` promise |

## Not verified

- **The page inside claude.ai's sandboxed frame.** The embedded build was verified at `file://` and the hosted build over `http://127.0.0.1` in Chromium on SwiftShader. The viewer-like check (the artifact emulator) could not start: its bootstrap got a 502 from the control plane. So whether the hosted page's relative `fetch('frames/…')` succeeds from the artifact's own origin in claude.ai is unverified; the guide says a page published from files may load its own files by relative path.
- **Real GPU.** All rendering ran on SwiftShader (software GL); frame-rate under a real GPU is unmeasured.
- **Pose fidelity.** Stance and stride are drawn, not measured, and judged from screenshots only.
- **Why 20 passes, 28 runs and 1 kneel are not in the archive** (and why no punt, field goal, extra point or no-play is). The archive's play list for these games holds 840 plays; not investigated.
- **Large-file behaviour in the viewer** (a 1.84 MiB page plus 5 to 7 MB per game, uncompressed JSON) is unmeasured: the host may or may not compress it on the wire.

## Known limits (all labelled in the page)

839 of 1,066 plays tracked (79%); ball height inferred; pose drawn from measured speed; ball-at-snap is within 2 yd of the pbp line on 95% of plays and 4.42 yd at the worst; team-colour uniforms; generic stadium.

## For the owner (Rule 45: no legal verdict, flagged for a human)

The Big Data Bowl archive's terms of use for redistributing per-frame tracking were not read or assessed. This repo does not commit the frames (`data/frames/` is gitignored and `data/drives-2022-w2.json` holds identities, play context and event frame numbers, not positions), because ChatGPT has read access to this repo (`docs/OPERATING-MODE.md`). The client repo's `outbox/bdb-full-frames/` does hold the per-frame data in its history, and the published artifact embeds it. Whether either is acceptable is the owner's call.

## Carry-forward

None. The hosted build (the earlier carry-forward) is done and verified above. The client repo's capture workflow had its own defect found along the way (a push that never landed reported as success); that is recorded and fixed in its session doc, with the count of other workflows that share the check string and the statement that whether they share the hole is not assessed.

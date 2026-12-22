# Experiment: five seconds of Monday night, high poly

**The question:** how fast can this repo turn a captured NFL play into a high-poly 3D clip, and what does "high poly" buy once every one of the 22 players has a helmet with facemask, shoulder pads, belt, striped pants, sock and sleeve bands, and studded cleats?

**Scope, on purpose:** one play, one page (`prototypes/nfl-mnf-5s-hipoly`), 5.0 s = 51 frames at 10 Hz of NFL Big Data Bowl 2022 week 2 tracking, read from the client repo's capture at commit `365a226062f6a38b416ab95ae7ae86d37270aa1a` (sha256 and read-back checksum asserted against the capture's report). The game is TEN at BUF, Monday 2022-09-19 (`2022091900`), added to the capture for this experiment (workflow run 50963511334, players run 50963909874).

**Explicitly not doing:** tonight's game (no per-frame source for a current game was found; see the session doc), an MP4, a full mutation run of the new page, anything that ships.

**Result:** 34,890 triangles per player (the drive-chart rig is about 2,400), 773,948 for 22 players and the ball, 1.25 to 1.36 million triangles drawn per frame with the stadium and the shadow pass (counted by `renderer.info`, under a software renderer: a count, not a frame rate). 11 of 11 browser checks pass, and a narrow-lens mutant turns all six framing checks red. The first build of the Action and Ball cameras failed the framing check (27 of 26,070 and 20 of 5,488 promised points outside the canvas) because smoothing the camera poses gave up containment; the fix smooths the look-at point and derives the distance from the closed-form `needDistance`, which holds by construction.

**Not measured:** frame rate on a real GPU, whether the stance and stride look right to someone who knows the game (they are drawn from speed, not captured), and the terms of the raw tracking frames (Rule 45: not assessed here; the owner's call).

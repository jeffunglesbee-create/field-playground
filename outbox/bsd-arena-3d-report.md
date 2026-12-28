# BSD Arena 3D Probe Report

- **Probed at:** 2026-12-28T21:05:47.508Z
- **arena.bzzoiro.com:** HTTP 200 (20063 bytes) — title: `Arena3D — the 3D football match viewer, included with BSD`
- **sports.bzzoiro.com:** HTTP 200 (15 Arena mentions)
- **Canvases on landing:** 0 | **Iframes:** 1 | **WebSockets observed:** 0
- **WebGL:** none detected
- **JS bundles scanned:** 3
- **Console errors / page errors:** 0 / 0

## Response Headers (`arena.bzzoiro.com`)
```json
{
  "content-type": "text/html; charset=utf-8",
  "x-frame-options": "DENY",
  "server": "nginx"
}
```

## Landing Page Text (excerpt)
> ARENA 3D Features Get it Docs Discord Log in Get it on BSD PART OF BSD · LIVE & REPLAY THE MATCH, REBUILT FROM WHAT ACTUALLY HAPPENED Arena 3D replays a football match event by event. The ball follows the real play, shots arc to goal, and a goal sets the whole thing off. Watch it in 3D, or in a flat 2D pitch — live while it is being played, or as a replay afterwards. Get it on BSD → Embed it on your site Included with the Live WebSocket plan — no separate subscription ⚽ REAL MATCH EVENTS 🎬 2D & 3D ⚡ LIVE OR REPLAY ● LIVE DEMO · A REAL MATCH REPLAY This is the actual widget, not a video. Hit play, switch 2D / 3D bottom-right, drag to orbit, and open ⚙ to turn things off. THE VIEWER BUILT TO BE WATCHED, NOT JUST DEMOED 🎬 2D and 3DNEW The 3D broadcast camera, or a flat 2D pitch that stays fluid on any device. One tap between them, and your choice is remembered. 📱 Made for a phoneNEW Held upright, the pitch turns vertical and fills the screen instead of shrinking into a letterbox. 2D loads by default on mobile. ⚡ Live, and smooth Events arrive over a websocket as they happen. The clock tracks the feed instead of racing ahead and stalling between touches. 🎛️ Turn anything offNEW Scoreboard, player names, commentary, event feed, ball trail, pitchside boards — all optional. Press H to clear the screen entirely. 🎥 Fixed centre cameraNEW Lock the view on the whole pitch instead of following the ball. The shot you want on a second screen or a wall display. 📊 Pressure map & stats See where the last minutes of play actually happened, and get xG, shots, possession and territory the moment someone has a go at goal. GETTING IT IT COMES WITH THE WEBSOCKET PLAN Arena 3D has no price of its own. If your Live WebSocket plan is active, it is already yours — on the BSD site, and embeddable on your own. WATCH IT On BSD Open any match with pitch-level coverage on sports.bzzoiro.com and the 3D view is right there on the match page — live while it is played, replay once it is done. No

## Engine & Data Signals in JS Bundles
### `https://sports.bzzoiro.com/cdn-cgi/scripts/5c5dd728/cloudflare-static/email-decode.min.js` (1239 bytes)
- **Engines:** `{}`
- **Data:** `{}`
### `https://analytics.bzzoiro.com/js/script.file-downloads.hash.outbound-links.pageview-props.revenue.tagged-events.js` (3924 bytes)
- **Engines:** `{"domain_lock":"origin"}`
- **Data:** `{}`
### `https://sports.bzzoiro.com/cdn-cgi/challenge-platform/h/g/scripts/jsd/17ee31ac63b7/main.js?ray=a713871dab5d5e61` (46970 bytes)
- **Engines:** `{}`
- **Data:** `{}`

## WebSocket Connections
```json
[]
```

## OpenAPI Arena / Ball / WS Paths
```json
[]
```

## Relay `/bsd/contract` Snapshot
```json
{
  "ok": true,
  "coordinateSystem": {
    "space": "normalized-pitch-per-team",
    "xRange": [
      0,
      100
    ],
    "yRange": [
      0,
      100
    ],
    "origin": "each team's OWN defending goal-line — not a shared pitch",
    "axes": {
      "x": "horizontal, 0 = the goal this team DEFENDS, 100 = the goal it ATTACKS. Per team.",
      "y": "lateral, 0-100, expressed in each team's own attacking direction with the same handedness"
    },
    "sampleRate": {
      "ball": "~5s",
      "stats": "~30s"
    },
    "corrected": {
      "on": "2026-10-10",
      "was": {
        "origin": "home-team-defending-goal-line, bottom-left corner",
        "x": "horizontal, 0 = home goal-line, 100 = away goal-line"
      },
      "why": "Under the old wording an AWAY goalkeeper belongs at x ~ 90. Six keepers across three events, probed via /bsd/events/{id}/average-positions on 2026-10-10, all sit between 9.4 and 12.8. Not one is near 90.",
      "keepers": [
        {
          "event": 223324,
          "side": "away",
          "name": "Everson",
          "x": 10.4,
          "y": 50.4
        },
        {
          "event": 223324,
          "side": "home",
          "name": "Cleiton",
          "x": 10.6,
          "y": 49
        },
        {
          "event": 207987,
          "side": "away",
          "name": "F. Torgnascioli",
          "x": 9.4,
          "y": 52.7
        },
        {
          "event": 207987,
          "side": "home",
          "name": "F. Zenobio",
          "x": 12.8,
          "y": 49.8
        },
        {
          "event": 213708,
          "side": "away",
          "name": "M. Neuer",
          "x": 11.5,
          "y": 50.9
        },
        {
          "event": 213708,
          "side": "home",
          "name": "F. Dahmen",
          "x": 9.4,
          "y": 49.5
        }
      ],
      "outfieldGradient": "Both sides of 213708 run low-defence to high-attack from their OWN keeper — Augsburg 9.4/12.0/22.3/26.2/40.2/48.9/65.9, Bayern 11.5/42.8/47.0/57.6/69.5/84.2 — which a shared axis cannot produce for both.",
      "verifier": "scripts/bsd-coordinate-check.mjs, over scripts/fixtures/bsd-223324-coordinates.json"
    }
  },
  "frames": {
    "average_positions[]": {
      "frame": "own-goal-relative",
      "xZero": "the goal this team DEFENDS",
      "perTeam": true,
      "note": "Keepers read x ~ 10 on BOTH sides. See coordinateSystem.corrected.keepers."
    },
    "shotmap[].pos": {
      "frame": "target-goal-relative",
      "xZero": "the goal this team ATTACKS",
      "perTeam": true,
      "note": "OPPOSITE ORIGIN to average_positions[]. All 24 shots in 223324 fall between x 2.3 and 30.8 for both teams — distance from the goal attacked. The same event's keeper averages read 10.4 and 10.6 under the other convention."
    },
    "incidents[].sequence[].pos": {
      "frame": "shared-pitch",
      "xZero": "the goal the HOME team defends: home attacks toward x = 100, away toward x = 0",
      "perTeam": false,
      "note": "ONE pitch for both sides, so NOT the frame of shotmap[].pos, though the key shape is identical; `.end` and `.gk` are in it too. Mixing the two mirrors the away team silently. Measured 2026-10-16 by scripts/check-bsd-frame-contract.mjs (run 38984129822) over 791 non-shell R2 captures, 74 own goals excluded: home scorers at x >= 50 1212/1212, away scorers at x >= 50 0/969. A field-laboratory census over 427 non-own goals read 246/246 home high and 181/181 away low (docs
```
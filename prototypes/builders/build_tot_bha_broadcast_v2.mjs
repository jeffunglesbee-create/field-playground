import fs from 'node:fs';
import path from 'node:path';

const ART = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/b7526f82-17e1-4609-b828-aa3637c4c6fb';
const babylon = fs.readFileSync(path.join(ART, 'scratch/babylon_pkg/node_modules/babylonjs/babylon.js'), 'utf8');
const scData = fs.readFileSync(path.join(ART, 'scratch/sc_1886347_goal_chain.json'), 'utf8');

// Extract soccer rig + poses + particle systems + ball from build_liv_tot_webgpu.mjs (unescaping template literals)
const srcLines = fs.readFileSync(path.join(ART, 'scratch/build_liv_tot_webgpu.mjs'), 'utf8').split('\n');
const rigAndBallChunk = srcLines
  .slice(396, 575) // procedural particle tex, dustPS, goalPS, POSES, soccerRunPose, createSoccerRig, ballMesh
  .join('\n')
  .replace(/\\`/g, '`')
  .replace(/\\\$/g, '$')
  .replace(
    "const shdMat = new BABYLON.StandardMaterial(pfx + 'shdm', scene);\n    shdMat.diffuseColor = c3('#020617'); shdMat.alpha = 0.36; shdMat.disableLighting = true;\n    shd.material = shdMat; shd.parent = root;",
    "const shdMat = new BABYLON.StandardMaterial(pfx + 'shdm', scene);\n    shdMat.diffuseColor = c3('#020617'); shdMat.alpha = shadowGen ? 0.14 : 0.36; shdMat.disableLighting = true;\n    shd.material = shdMat; shd.parent = root;\n    if (shadowGen) { shadowGen.addShadowCaster(torso, false); shadowGen.addShadowCaster(pel, false); }"
  )
  .replace(
    'const rig = {\n      root,',
    'const rig = {\n      root, shdMat,'
  )
  .replace(
    "const ballMesh = BABYLON.MeshBuilder.CreateSphere('ball', { diameter: 0.92, segments: 14 }, scene);\n  ballMesh.material = ballMat;",
    "const ballMesh = BABYLON.MeshBuilder.CreateSphere('ball', { diameter: 0.92, segments: 14 }, scene);\n  ballMesh.material = ballMat; if (shadowGen) shadowGen.addShadowCaster(ballMesh, false);"
  );

// Verified match data from ESPN EPL summary?event=401879186 (2026-12-29)
const MATCH = {
  venue: 'Tottenham Hotspur Stadium',
  date: '29 Dec 2026',
  eventId: '401879186',
  home: {
    short: 'TOT', name: 'Tottenham Hotspur',
    names: ['A. Kinsky','A. Robertson','M. van de Ven','J. van Hecke','A. Gray','L. Bergvall','M. Fernandes','C. Gallagher','M. Tel','O. Marmoush','P. Porro'],
    nums:  [31,3,37,6,14,15,18,8,11,22,23]
  },
  away: {
    short: 'BHA', name: 'Brighton & Hove Albion',
    names: ['B. Verbruggen','J. Hadjam','P. Struijk','L. Vuskovic','F. Kadioglu','J. Hinshelwood','C. Andrés','P. Gross','M. De Cuyper','C. Kostoulas','D. Gómez'],
    nums:  [1,3,4,44,24,8,14,13,29,19,25]
  },
  stats: [
    ['Venue', 'Tottenham Hotspur Stad.'],
    ['Full Time', '1–1 (HT 1–1)'],
    ['Possession', 'TOT 53.5% · BHA 46.5%'],
    ['Shots (Saves)', '11 (4) · 15 (2)'],
    ['Corners', 'TOT 3 · BHA 4'],
    ['Yellow Cards', 'TOT 4 · BHA 4']
  ],
  storyline: "Early Marmoush strike (4') answered by Kostoulas' close-range set-piece volley (33'). Intense physical duel (8 yellows, 25 fouls) ended in dramatic fashion when Pedro Porro rattled the left post on 83' — points shared at N17.",
  cards: [
    "21' C. Gallagher (TOT) — bad foul",
    "38' O. Marmoush (TOT) · F. Kadıoğlu (BHA)",
    "40' C. Kostoulas (BHA)",
    "52' D. Gómez (BHA) — bad foul",
    "80' J. Maddison (TOT) — bad foul",
    "87' P. Porro (TOT) · 90'+2' M. Wieffer (BHA)"
  ],
  subs: [
    "45' TOT: Bentancur ↔ Gallagher",
    "67–68' BHA: Ayari ↔ Hinshelwood, Wieffer ↔ De Cuyper",
    "72–73' TOT: Solanke ↔ Marmoush, Maddison ↔ Bergvall, Williams-Barnett ↔ Tel",
    "77' BHA: Costinha ↔ Kadıoğlu, Minteh ↔ Gómez",
    "79' TOT: Senesi ↔ Robertson · 82' BHA: Rutter ↔ Kostoulas"
  ],
  maxMin: 94,
  events: [
    { id: 'tb1', min: 2, label: "2'", score: '0–0', kind: 'chance', side: 'away', title: 'Groß fires narrowly wide', phase: 'Open Play', zone: 'Center Box', body: 'Right Foot', finish: 'Missed Left', note: "2' — Attempt missed. Pascal Groß (BHA) right-footed shot from the center of the box misses narrowly to the left.",
      from: [-36, -2], to: [-50, 5.2], h: 1.0, chain: [[-18, 12], [-28, 6], [-36, -2]], actor: 'P. Gross', partner: 'C. Andrés', focusZ: 0 },
    { id: 'tb2', min: 4, label: "4'", score: '1–0', kind: 'goal', side: 'home', title: 'Marmoush 1–0 (Tel)', phase: 'Open Play', zone: 'Left Box', body: 'Left Foot', finish: 'Bottom-Right Corner', note: "4' — GOAL (1–0 TOT): Omar Marmoush finishes left-footed from the left side of the box into the bottom-right corner, assisted by Mathys Tel with a headed pass.",
      from: [39, -11], to: [50, 3.2], h: 0.9, chain: [[14, -8], [28, -16], [42, -13], [39, -11]], actor: 'O. Marmoush', partner: 'M. Tel', focusZ: -8 },
    { id: 'tb3', min: 23, label: "23'", score: '1–0', kind: 'chance', side: 'away', title: 'Gómez header saved (Kinsky)', phase: 'Cross / Aerial', zone: 'Center Box', body: 'Header', finish: 'Saved Top-Center', note: "23' — Diego Gómez (BHA) header from the center of the box is saved top-center by Antonín Kinsky, assisted by Jaouen Hadjam's cross.",
      from: [-39, 1], to: [-48.6, 0.2], h: 2.3, chain: [[-24, 24], [-40, 26], [-39, 1]], actor: 'D. Gómez', partner: 'J. Hadjam', focusZ: 2 },
    { id: 'tb4', min: 28, label: "28'", score: '1–0', kind: 'chance', side: 'away', title: 'Hinshelwood forces save', phase: 'Open Play', zone: 'Outside Box', body: 'Right Foot', finish: 'Saved Center', note: "28' — Jack Hinshelwood (BHA) right-footed effort from outside the box is saved center-goal by Kinsky (assisted by Kadıoğlu).",
      from: [-29, -8], to: [-48.6, -0.4], h: 1.5, chain: [[-18, -20], [-29, -8]], actor: 'J. Hinshelwood', partner: 'F. Kadioglu', focusZ: -4 },
    { id: 'tb5', min: 33, label: "33'", score: '1–1', kind: 'goal', side: 'away', title: 'Kostoulas volley 1–1 (Groß)', phase: 'Set Piece', zone: '6-Yard Box', body: 'Right Volley', finish: 'High Center', note: "33' — GOAL (1–1 BHA): Charalampos Kostoulas volleys right-footed from very close range into the high center of the goal, assisted by Pascal Groß from a set piece.",
      from: [-43.5, -2.5], to: [-50, 0.2], h: 2.2, chain: [[-48.5, -31], [-44, -10], [-43.5, -2.5]], actor: 'C. Kostoulas', partner: 'P. Gross', focusZ: -2, setPiece: true },
    { id: 'tb6', min: 36, label: "36'", score: '1–1', kind: 'chance', side: 'away', title: 'Kostoulas denied by Kinsky', phase: 'Open Play', zone: 'Right Box', body: 'Right Foot', finish: 'Saved Top-Center', note: "36' — Kostoulas (BHA) right-footed shot from the right side of the box is saved top-center by Kinsky (assisted by Gómez).",
      from: [-37, 9], to: [-48.6, 0.6], h: 2.1, chain: [[-22, 16], [-37, 9]], actor: 'C. Kostoulas', partner: 'D. Gómez', focusZ: 4 },
    { id: 'tb7', min: 45, label: "45'+2'", score: '1–1', kind: 'chance', side: 'away', title: 'Vuskovic header & Gómez over', phase: 'Corner', zone: 'Center Box', body: 'Header / Left', finish: 'Blocked / High', note: "45'+2' — Luka Vuskovic header blocked from Groß's cross; Diego Gómez fires the rebound high following the corner.",
      from: [-38, 0], to: [-50, 1.4], h: 3.4, chain: [[-49, 31], [-41, 6], [-38, 0]], actor: 'L. Vuskovic', partner: 'P. Gross', focusZ: 0, setPiece: true },
    { id: 'tb8', min: 63, label: "63'", score: '1–1', kind: 'chance', side: 'home', title: 'Bergvall denied low left', phase: 'Open Play', zone: 'Center Box', body: 'Right Foot', finish: 'Saved Bottom-Left', note: "63' — Lucas Bergvall (TOT) right-footed shot from the center of the box is saved bottom-left by Bart Verbruggen.",
      from: [37, -1], to: [48.6, -3.2], h: 0.7, chain: [[22, 4], [37, -1]], actor: 'L. Bergvall', partner: 'O. Marmoush', focusZ: 0 },
    { id: 'tb9', min: 75, label: "75'", score: '1–1', kind: 'chance', side: 'home', title: 'Solanke tight-angle save', phase: 'Sub Impact', zone: 'Right Box', body: 'Right Foot', finish: 'Saved Center', note: "75' — Dominic Solanke (sub for Marmoush, 72') fires from a difficult angle on the right; Verbruggen holds center-goal (assisted by Porro).",
      from: [41, 12], to: [48.6, 0.4], h: 1.0, chain: [[26, 22], [41, 12]], actor: 'O. Marmoush', partner: 'P. Porro', focusZ: 6 },
    { id: 'tb10', min: 79, label: "79'", score: '1–1', kind: 'chance', side: 'away', title: 'Minteh shot saved (Kinsky)', phase: 'Sub Impact', zone: 'Outside Box', body: 'Left Foot', finish: 'Saved Top-Center', note: "79' — Yankuba Minteh (sub for Gómez, 77') left-footed strike from outside the box is saved top-center by Kinsky (assisted by Chema Andrés).",
      from: [-27, -10], to: [-48.6, 0.3], h: 2.0, chain: [[-14, -6], [-27, -10]], actor: 'D. Gómez', partner: 'C. Andrés', focusZ: -4 },
    { id: 'tb11', min: 83, label: "83'", score: '1–1', kind: 'post', side: 'home', title: 'Porro hits the left post!', phase: 'Open Play', zone: 'Outside Box', body: 'Right Foot', finish: 'Left Post!', note: "83' — Pedro Porro (TOT) smashes a right-footed strike from outside the box against the left post! Nearest miss of the second half.",
      from: [28, 10], to: [49.5, -4.5], h: 1.6, chain: [[14, 18], [28, 10]], actor: 'P. Porro', partner: 'L. Bergvall', focusZ: 4 },
    { id: 'tb12', min: 89, label: "89'", score: '1–1', kind: 'chance', side: 'home', title: 'Gray flashes wide late', phase: 'Late Pressure', zone: 'Right Box', body: 'Left Foot', finish: 'Missed Left', note: "89' — Archie Gray (TOT) right-side box shot flashes wide to the left (assisted by Jan Paul van Hecke).",
      from: [38, 10], to: [50, -5.2], h: 1.1, chain: [[20, 14], [38, 10]], actor: 'A. Gray', partner: 'J. van Hecke', focusZ: 4 }
  ]
};

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>FIELD Broadcast Polish v2 — Tottenham 1–1 Brighton (29 Dec 2026)</title>
  <link rel="icon" href="data:," />
  <style>
    :root {
      --bg: #0b0f17; --card: #121826; --border: #253247; --fg: #e5ecf4; --muted: #93a4bc;
      --accent: #1d283d; --primary: #f59e0b; --primary-fg: #090d16;
      --emerald: #34d399; --amber: #fbbf24; --sky: #38bdf8;
    }
    body.theme-day {
      --bg: #f1f5f9; --card: #ffffff; --border: #cbd5e1; --fg: #0f172a; --muted: #475569;
      --accent: #e2e8f0; --primary: #0f172a; --primary-fg: #f8fafc;
      --emerald: #059669; --amber: #d97706; --sky: #0284c7;
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: var(--bg); color: var(--fg); font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; }
    canvas { touch-action: none; display: block; outline: none; width: 100%; height: 100%; }
    button { font-family: inherit; font-size: 12px; color: var(--fg); background: transparent; border: 1px solid var(--border); border-radius: 6px; padding: 4px 8px; cursor: pointer; transition: opacity 120ms ease, background 120ms ease; line-height: 1.25; }
    button:hover { opacity: 0.9; }
    button:active { transform: scale(0.97); }
    code, .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    .mono-num { font-variant-numeric: tabular-nums; }
    #page-shell { max-width: 1280px; margin: 0 auto; padding: 12px 16px 24px; }
    .hdr { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 10px; padding-bottom: 10px; margin-bottom: 12px; border-bottom: 1px solid var(--border); }
    .hdr-badges { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .eyebrow { font-size: 11px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
    .badge { font-family: ui-monospace, monospace; font-size: 10.5px; padding: 2px 7px; border-radius: 5px; border: 1px solid var(--border); color: var(--muted); }
    .badge-em { border-color: rgba(52,211,153,0.45); color: var(--emerald); }
    .badge-am { border-color: rgba(251,191,36,0.45); color: var(--amber); }
    .badge-sk { border-color: rgba(56,189,248,0.45); color: var(--sky); }
    h1 { margin: 4px 0 0; font-size: 18px; font-weight: 650; letter-spacing: -0.01em; }
    .hdr-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .seg { display: flex; align-items: center; gap: 3px; padding: 3px; border-radius: 8px; background: var(--card); border: 1px solid var(--border); }
    #main-grid { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 14px; align-items: start; }
    #main-grid.theater { grid-template-columns: minmax(0, 1fr); }
    #main-grid.theater #side-col { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    @media (max-width: 960px) { #main-grid, #main-grid.theater #side-col { grid-template-columns: minmax(0, 1fr); } }
    .panel { background: var(--card); border: 1px solid var(--border); border-radius: 12px; overflow: hidden; }
    .toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; padding: 8px 12px; border-bottom: 1px solid var(--border); }
    .toolbar-left, .toolbar-right { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    #score-pill { font-family: ui-monospace, monospace; font-weight: 700; font-size: 12px; padding: 2px 8px; border-radius: 5px; border: 1px solid var(--border); }
    #stage-frame { position: relative; overflow: hidden; aspect-ratio: 16 / 10; min-height: 290px; max-height: 68vh; width: 100%; background: #070b14; transition: aspect-ratio 160ms ease; }
    #stage-frame.ar-21-9 { aspect-ratio: 21 / 9; } #stage-frame.ar-16-9 { aspect-ratio: 16 / 9; }
    #stage-frame.ar-16-10 { aspect-ratio: 16 / 10; } #stage-frame.ar-4-3 { aspect-ratio: 4 / 3; } #stage-frame.ar-1-1 { aspect-ratio: 1 / 1; }
    #stage-frame:fullscreen, #stage-frame:-webkit-full-screen { width: 100vw !important; height: 100vh !important; max-height: none !important; aspect-ratio: auto !important; border-radius: 0; }
    @media (max-width: 640px) { #page-shell { padding: 8px 10px 20px; } h1 { font-size: 15px; } #stage-frame { aspect-ratio: 4 / 3; min-height: 250px; max-height: 58vh; } }
    #gl-canvas { cursor: grab; width: 100%; height: 100%; } #gl-canvas:active { cursor: grabbing; }
    #label-layer { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
    .pname { position: absolute; transform: translate(-50%, -100%); padding: 2px 5px; border-radius: 4px; font-family: ui-monospace, monospace; font-size: 9px; font-weight: 600; line-height: 1.05; white-space: nowrap; border: 1px solid transparent; pointer-events: none; }
    .zoom-pad { position: absolute; right: 10px; top: 10px; display: flex; flex-direction: column; gap: 4px; z-index: 40; }
    .zoom-btn { width: 32px; height: 32px; padding: 0; display: flex; align-items: center; justify-content: center; font-family: ui-monospace, monospace; font-weight: 700; font-size: 13px; border-radius: 6px; }
    #graft-pill { position: absolute; left: 10px; top: 10px; padding: 3px 8px; border-radius: 5px; font-family: ui-monospace, monospace; font-size: 10px; border: 1px solid rgba(56,189,248,0.55); background: rgba(9,13,22,0.84); color: #7dd3fc; display: flex; align-items: center; gap: 6px; pointer-events: none; z-index: 30; }
    #slowmo-badge { position: absolute; left: 10px; top: 36px; padding: 3px 8px; border-radius: 5px; font-family: ui-monospace, monospace; font-size: 10px; font-weight: 700; letter-spacing: 0.08em; border: 1px solid rgba(251,191,36,0.6); background: rgba(15,23,42,0.86); color: #fcd34d; pointer-events: none; z-index: 30; opacity: 0; transition: opacity 150ms ease; }
    #goal-banner { position: absolute; inset: 12px 48px auto 48px; display: flex; justify-content: center; pointer-events: none; z-index: 30; opacity: 0; transition: opacity 150ms ease; }
    #goal-banner-text { padding: 4px 12px; border-radius: 6px; font-family: ui-monospace, monospace; font-size: 12px; font-weight: 700; letter-spacing: 0.04em; border: 1px solid #f59e0b; text-align: center; box-shadow: 0 4px 14px rgba(0,0,0,0.4); }
    #webgl-fallback { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 24px; text-align: center; font-family: ui-monospace, monospace; font-size: 12px; color: var(--muted); background: rgba(7,11,20,0.92); z-index: 50; }
    .hidden { display: none !important; }
    .cap-left { position: absolute; left: 10px; bottom: 8px; padding: 2px 6px; border-radius: 4px; font-family: ui-monospace, monospace; font-size: 10px; pointer-events: none; z-index: 20; }
    .cap-right { position: absolute; right: 10px; bottom: 8px; padding: 2px 6px; border-radius: 4px; font-family: ui-monospace, monospace; font-size: 10px; pointer-events: none; z-index: 20; }
    @media (max-width: 640px) { .cap-right { display: none; } }
    .subbar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 8px 12px; border-top: 1px solid var(--border); }
    .sep-group { display: flex; align-items: center; gap: 4px; padding-left: 8px; border-left: 1px solid var(--border); }
    .scrubber-bar { padding: 10px 14px; border-top: 1px solid var(--border); display: flex; flex-direction: column; gap: 8px; }
    .scrubber-row { display: flex; align-items: center; gap: 10px; }
    #timeline-pins { position: relative; height: 24px; background: var(--bg); border-radius: 6px; border: 1px solid var(--border); }
    .pin-btn { position: absolute; transform: translateX(-50%); border-radius: 999px; padding: 0; min-width: 0; }
    .pin-labels { display: flex; justify-content: space-between; font-family: ui-monospace, monospace; font-size: 10px; color: var(--muted); margin-top: 3px; }
    #side-col { display: flex; flex-direction: column; gap: 12px; }
    .side-card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 14px; font-size: 12px; }
    .side-card-tight { background: var(--card); border: 1px solid var(--border); border-radius: 12px; overflow: hidden; }
    .side-hdr { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    #event-list { max-height: 270px; overflow-y: auto; }
    .ev-btn { width: 100%; text-align: left; display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 8px 14px; border: 0; border-top: 1px solid var(--border); border-radius: 0; }
    .stats-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 12px; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--border); font-size: 11px; }
    .muted { color: var(--muted); } .em { color: var(--emerald); } .am { color: var(--amber); } .sk { color: var(--sky); }
  </style>
</head>
<body>
  <div id="page-shell">
    <div class="hdr">
      <div>
        <div class="hdr-badges">
          <span class="eyebrow font-mono">Babylon.js 9.40 · Tottenham Hotspur Stadium · 29 Dec 2026</span>
          <span id="gpu-badge" class="badge badge-am">INIT...</span>
          <span id="polish-badge" class="badge badge-em">POLISH v2: ACES · IBL · PBR · SHADOWS</span>
          <span id="mode-badge" class="badge badge-sk">OFF-BALL: SKILLCORNER GRAFT</span>
          <span id="loop-badge" class="badge">IDLE</span>
        </div>
        <h1>Tottenham 1–1 Brighton — Broadcast Polish v2 (Whole 90)</h1>
      </div>
      <div class="hdr-actions">
        <button id="theater-btn" class="font-mono" style="background:var(--card);">Theater</button>
        <button id="fs-btn" class="font-mono" style="background:var(--card);">Fullscreen</button>
        <div class="seg">
          <button data-theme-btn="evening">Floodlight</button>
          <button data-theme-btn="daylight">Daylight</button>
        </div>
      </div>
    </div>

    <div id="main-grid">
      <div id="viewer-col" class="panel">
        <div class="toolbar">
          <div class="toolbar-left">
            <span id="score-pill">TOT 0 – BHA 0</span>
            <span id="clock-pill" class="font-mono mono-num muted">2'</span>
            <span id="kind-pill" class="badge">CHANCE</span>
          </div>
          <div class="toolbar-right">
            <button data-cam="full" class="cam-btn">Full</button>
            <button data-cam="broadcast" class="cam-btn">Broadcast</button>
            <button data-cam="ball" class="cam-btn">Follow Ball</button>
            <button data-cam="left" class="cam-btn">← TOT Box</button>
            <button data-cam="right" class="cam-btn">BHA Box →</button>
            <button data-cam="top" class="cam-btn">Top</button>
          </div>
        </div>

        <div id="stage-frame">
          <canvas id="gl-canvas"></canvas>
          <div id="label-layer"></div>
          <div class="zoom-pad">
            <button id="zoom-in" title="Zoom in" class="zoom-btn">+</button>
            <button id="zoom-out" title="Zoom out" class="zoom-btn">−</button>
            <button id="cam-reset" title="Reset view" class="zoom-btn" style="font-size:10px;">RST</button>
            <button id="stage-fs-btn" title="Toggle fullscreen" class="zoom-btn" style="font-size:10px;">FS</button>
          </div>
          <div id="graft-pill"><span id="graft-dot" style="display:inline-block;width:7px;height:7px;border-radius:999px;background:#38bdf8;"></span><span id="graft-text">SKILLCORNER GRAFT</span></div>
          <div id="slowmo-badge">SLOW-MO · 0.35×</div>
          <div id="goal-banner"><div id="goal-banner-text"></div></div>
          <div id="webgl-fallback" class="hidden">WebGPU and WebGL2 unavailable in this preview context.</div>
          <div id="stage-caption" class="cap-left">Drag to orbit · Pinch / +/− to zoom</div>
          <div id="stage-note" class="cap-right">Broadcast Polish v2 · No TAA / No Motion Blur</div>
        </div>

        <div class="subbar">
          <button id="polish-btn" class="font-mono" style="font-weight:700;background:#0284c7;border-color:#0284c7;color:#fff;">Polish: Broadcast v2</button>
          <button id="hybrid-btn" class="font-mono" style="font-weight:700;background:#0f766e;border-color:#0f766e;color:#fff;">Motion: Hybrid Template</button>
          <button id="mode-btn" class="font-mono">View: Timeline</button>
          <button id="labels-btn" class="font-mono">Names: On</button>
          <button id="slowmo-btn" class="font-mono">Slow-Mo: On</button>
          <button id="loop-btn" class="font-mono">Loop: On</button>
          <div class="sep-group font-mono">
            <button id="tot-kit-btn" style="font-size:11px;">TOT: Home</button>
            <button id="bha-kit-btn" style="font-size:11px;">BHA: Home</button>
          </div>
          <div class="sep-group font-mono">
            <span class="muted" style="font-size:11px;margin-right:2px;">AR</span>
            <button data-ar="auto" class="ar-btn" style="font-size:11px;padding:3px 6px;">Auto</button>
            <button data-ar="21-9" class="ar-btn" style="font-size:11px;padding:3px 6px;">21:9</button>
            <button data-ar="16-9" class="ar-btn" style="font-size:11px;padding:3px 6px;">16:9</button>
            <button data-ar="16-10" class="ar-btn" style="font-size:11px;padding:3px 6px;">16:10</button>
            <button data-ar="4-3" class="ar-btn" style="font-size:11px;padding:3px 6px;">4:3</button>
            <button data-ar="1-1" class="ar-btn" style="font-size:11px;padding:3px 6px;">1:1</button>
          </div>
        </div>

        <div class="scrubber-bar">
          <div class="scrubber-row">
            <button id="play-btn" class="font-mono" style="font-weight:700;min-width:74px;padding:6px 10px;">Pause</button>
            <div class="seg" style="padding:2px;gap:2px;flex-shrink:0;" aria-label="Playback speed">
              <button data-spd="0.25" class="spd-btn font-mono" style="font-size:10px;padding:3px 6px;border-color:transparent;">0.25×</button>
              <button data-spd="0.35" class="spd-btn font-mono" style="font-size:10px;padding:3px 6px;border-color:transparent;">0.35×</button>
              <button data-spd="0.5" class="spd-btn font-mono" style="font-size:10px;padding:3px 6px;border-color:transparent;">0.5×</button>
              <button data-spd="1" class="spd-btn font-mono" style="font-size:10px;padding:3px 6px;border-color:transparent;">1×</button>
              <button data-spd="2" class="spd-btn font-mono" style="font-size:10px;padding:3px 6px;border-color:transparent;">2×</button>
            </div>
            <div style="flex:1;min-width:0;">
              <div id="timeline-pins"></div>
              <div class="pin-labels"><span>1'</span><span>4' G</span><span>33' G</span><span>45'</span><span>63'</span><span>83' POST</span><span>90+'</span></div>
            </div>
            <span id="time-readout" class="font-mono mono-num" style="font-weight:700;width:42px;text-align:right;">4'</span>
          </div>
          <div id="ctx-strip" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;"></div>
          <div id="commentary" class="muted" style="font-size:12px;line-height:1.45;min-height:1.8em;"></div>
        </div>
      </div>

      <div id="side-col">
        <div class="side-card">
          <div class="side-hdr">
            <span class="eyebrow font-mono">Match Context &amp; Storyline</span>
            <span class="font-mono em" style="font-size:11px;">ESPN 401879186</span>
          </div>
          <div id="storyline-text" style="font-size:11.5px;line-height:1.45;margin-bottom:8px;"></div>
          <div style="display:flex;flex-direction:column;gap:5px;font-size:11px;line-height:1.4;padding-top:8px;border-top:1px solid var(--border);">
            <div><span class="font-mono em" style="font-weight:700;">ANCHORED:</span> 12 key moments, 2 goals, 83' post hit, 8 yellows, 9 subs, real starting 22.</div>
            <div><span class="font-mono sk" style="font-weight:700;">OFF-BALL GRAFT:</span> ~18–20 off-ball players warped from 10 Hz <strong>SkillCorner</strong> (<code class="font-mono">1886347</code>).</div>
            <div><span class="font-mono am" style="font-weight:700;">POLISH v2:</span> ACES, bloom, 24 KB IBL, turf PBR, ESM shadows, haze, FXAA. <em>No TAA/blur/SSR.</em></div>
          </div>
          <div id="stats-grid" class="stats-grid"></div>
        </div>

        <div class="side-card-tight">
          <div style="padding:10px 14px;display:flex;justify-content:space-between;align-items:center;font-size:12px;">
            <strong style="font-weight:600;">12 Key Moments (Whole 90')</strong>
            <span class="font-mono muted" style="font-size:11px;">Click to jump</span>
          </div>
          <div id="event-list"></div>
        </div>

        <div class="side-card font-mono" style="font-size:10.5px;">
          <div class="eyebrow" style="margin-bottom:6px;">Discipline &amp; Substitutions</div>
          <div id="discipline-readout" class="muted" style="display:flex;flex-direction:column;gap:3px;line-height:1.4;margin-bottom:8px;"></div>
          <div class="eyebrow" style="margin-bottom:6px;padding-top:6px;border-top:1px solid var(--border);">Starters (22 on pitch)</div>
          <div id="roster-readout" class="muted" style="display:flex;flex-direction:column;gap:4px;line-height:1.45;"></div>
        </div>
      </div>
    </div>
  </div>

<script>/*__BABYLON_INLINE__*/</script>
<script>
const MATCH = /*__MATCH_DATA__*/;
const SC = /*__SC_DATA__*/;
(async () => {
  const gpuBadge = document.getElementById('gpu-badge');
  const canvas = document.getElementById('gl-canvas');
  const stageFrame = document.getElementById('stage-frame');
  const labelLayer = document.getElementById('label-layer');
  const loopBadge = document.getElementById('loop-badge');

  if (typeof BABYLON === 'undefined') {
    document.getElementById('webgl-fallback').classList.remove('hidden');
    gpuBadge.textContent = 'NO ENGINE';
    return;
  }

  const initRect = stageFrame.getBoundingClientRect();
  canvas.width = Math.max(320, Math.round(initRect.width || 800));
  canvas.height = Math.max(200, Math.round(initRect.height || 500));
  let engine = null, rendererMode = 'WebGL2';
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('WebGPU init timeout')), ms))]);
  try {
    if (BABYLON.WebGPUEngine && await withTimeout(BABYLON.WebGPUEngine.IsSupportedAsync, 1200)) {
      const wg = new BABYLON.WebGPUEngine(canvas, { antialias: true, adaptToDeviceRatio: true });
      await withTimeout(wg.initAsync(), 2500);
      engine = wg; rendererMode = 'WebGPU';
    }
  } catch (e) { console.warn('WebGPU fallback to WebGL2:', e && e.message); }
  if (!engine) {
    try {
      engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true, adaptToDeviceRatio: true });
      rendererMode = 'WebGL2 Fallback';
    } catch (e) {
      document.getElementById('webgl-fallback').classList.remove('hidden');
      gpuBadge.textContent = 'UNAVAILABLE';
      return;
    }
  }
  gpuBadge.textContent = rendererMode;
  gpuBadge.className = 'badge ' + (rendererMode === 'WebGPU' ? 'badge-em' : 'badge-am');

  const scene = new BABYLON.Scene(engine);
  const c3 = hex => BABYLON.Color3.FromHexString(hex);
  const c4 = (hex, a = 1) => { const c = c3(hex); return new BABYLON.Color4(c.r, c.g, c.b, a); };

  const KITS = {
    TOT: [
      { label: 'Home', jersey: '#f8fafc', shorts: '#132257', socks: '#f8fafc', trim: '#132257', number: '#132257', outline: '#ffffff' },
      { label: 'Away', jersey: '#132257', shorts: '#132257', socks: '#132257', trim: '#94a3b8', number: '#ffffff', outline: '#132257' },
      { label: 'Alt',  jersey: '#0f766e', shorts: '#134e4a', socks: '#0f766e', trim: '#f8fafc', number: '#ffffff', outline: '#134e4a' }
    ],
    BHA: [
      { label: 'Home', jersey: '#0652d6', shorts: '#f8fafc', socks: '#0652d6', trim: '#f8fafc', number: '#ffffff', outline: '#0b1e4a' },
      { label: 'Away', jersey: '#facc15', shorts: '#111827', socks: '#facc15', trim: '#111827', number: '#111827', outline: '#ffffff' },
      { label: 'Alt',  jersey: '#005f60', shorts: '#0f172a', socks: '#005f60', trim: '#e2e8f0', number: '#ffffff', outline: '#0f172a' }
    ]
  };
  const GK_TOT = { jersey: '#facc15', shorts: '#713f12', socks: '#facc15', trim: '#422006', number: '#111827', outline: '#ffffff' };
  const GK_BHA = { jersey: '#22c55e', shorts: '#14532d', socks: '#22c55e', trim: '#052e16', number: '#ffffff', outline: '#14532d' };

  const THEMES = {
    evening: { bg: '#070b14', apron: '#0d1522', bowl: '#0b1220', bowlRim: '#1e293b', turfA: '#1d5a34', turfB: '#184b2b', line: 'rgba(241,245,249,0.90)', hemi: 0.78, dir: 1.25, glow: 0.34, gold: '#f59e0b', teal: '#2dd4bf', muted: '#cbd5e1', pillBg: 'rgba(9,13,22,0.80)', ctrlBg: 'rgba(15,23,42,0.90)', ctrlFg: '#f8fafc', ctrlBorder: 'rgba(148,163,184,0.35)' },
    daylight: { bg: '#dbe7f3', apron: '#b6c9da', bowl: '#cad7e3', bowlRim: '#64748b', turfA: '#31814a', turfB: '#28703f', line: 'rgba(255,255,255,0.94)', hemi: 1.05, dir: 1.00, glow: 0.10, gold: '#d97706', teal: '#0d9488', muted: '#0f172a', pillBg: 'rgba(248,250,252,0.88)', ctrlBg: 'rgba(255,255,255,0.94)', ctrlFg: '#0f172a', ctrlBorder: 'rgba(100,116,139,0.40)' }
  };

  const DEFAULT_CAM = { yaw: 0, pitch: 0.56, radius: 112, tx: 0, tz: 0 };
  const state = {
    theme: 'evening', mode: 'timeline', playIdx: 1, eventT: 0, playing: true, loop: true, slowMo: true, speed: 1,
    polishV2: true, useHybrid: true, showNames: true, aspectMode: 'auto', camMode: 'broadcast', theater: false,
    totKitIdx: 0, bhaKitIdx: 0, lastGoalKey: null, shakeT: 0,
    ...DEFAULT_CAM, targetCam: null, rafId: null, timerId: null
  };

  let glowLayer = null;
  try { glowLayer = new BABYLON.GlowLayer('glow', scene, { blurKernelSize: 24 }); glowLayer.intensity = THEMES.evening.glow; } catch (e) {}

  const camera = new BABYLON.FreeCamera('cam', new BABYLON.Vector3(0, 76, 108), scene);
  camera.minZ = 1; camera.maxZ = 750;

  // Broadcast Polish v2: ACES tone mapping + subtle bloom + FXAA + light sharpen (NO TAA, NO motion blur)
  let pipeline = null;
  try {
    pipeline = new BABYLON.DefaultRenderingPipeline('bcV2', true, scene, [camera]);
    pipeline.fxaaEnabled = true;
    pipeline.samples = 1;
    pipeline.bloomEnabled = true;
    pipeline.bloomThreshold = 0.80;
    pipeline.bloomWeight = 0.22;
    pipeline.bloomKernel = 40;
    pipeline.bloomScale = 0.5;
    pipeline.imageProcessingEnabled = true;
    pipeline.imageProcessing.toneMappingEnabled = true;
    pipeline.imageProcessing.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
    pipeline.imageProcessing.exposure = 1.08;
    pipeline.imageProcessing.contrast = 1.07;
    pipeline.sharpenEnabled = true;
    pipeline.sharpen.edgeAmount = 0.14;
  } catch (e) {
    try { new BABYLON.FxaaPostProcess('fxaa', 1.0, camera); } catch (e2) {}
  }

  // Tiny procedural stadium-dome IBL (6 × 32×32 = 24 KB, zero external HDR fetch)
  let stadiumEnvTex = null;
  try {
    const S = 32;
    const makeFace = fn => {
      const buf = new Uint8Array(S * S * 4);
      for (let y = 0; y < S; y++) {
        const v = (y + 0.5) / S * 2 - 1;
        for (let x = 0; x < S; x++) {
          const u = (x + 0.5) / S * 2 - 1;
          const [r, g, b] = fn(u, v);
          const i = (y * S + x) * 4;
          buf[i] = Math.min(255, Math.max(0, Math.round(r)));
          buf[i+1] = Math.min(255, Math.max(0, Math.round(g)));
          buf[i+2] = Math.min(255, Math.max(0, Math.round(b)));
          buf[i+3] = 255;
        }
      }
      return buf;
    };
    const sideFace = () => makeFace((u, v) => {
      const ring = Math.exp(-Math.pow((v + 0.28) * 5.0, 2)); // overhead floodlight ring
      const ceil = Math.max(0, -v);
      return [18 + ceil * 20 + ring * 135, 24 + ceil * 26 + ring * 145, 38 + ceil * 36 + ring * 155];
    });
    const topFace = makeFace((u, v) => {
      const rim = Math.exp(-Math.pow((Math.hypot(u, v) - 0.65) * 4.5, 2));
      return [16 + rim * 205, 22 + rim * 212, 34 + rim * 224];
    });
    const botFace = makeFace(() => [28, 62, 38]); // subtle turf bounce
    stadiumEnvTex = new BABYLON.RawCubeTexture(
      scene, [sideFace(), sideFace(), topFace, botFace, sideFace(), sideFace()],
      S, false, false, BABYLON.Texture.TRILINEAR_SAMPLINGMODE
    );
    scene.environmentTexture = stadiumEnvTex;
    scene.environmentIntensity = 0.68;
  } catch (e) {}

  const BASE_FOV = 36 * Math.PI / 180, REF_ASPECT = 1.60;
  function fitFov(aspect) {
    if (aspect >= REF_ASPECT) return BASE_FOV;
    const hfov = 2 * Math.atan(Math.tan(BASE_FOV / 2) * REF_ASPECT);
    return Math.min(72 * Math.PI / 180, 2 * Math.atan(Math.tan(hfov / 2) / Math.max(0.55, aspect)));
  }

  const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
  hemi.intensity = THEMES.evening.hemi; hemi.diffuse = c3('#dce8f5'); hemi.groundColor = c3('#1e293b');
  const keyLight = new BABYLON.DirectionalLight('key', new BABYLON.Vector3(0.42, -1, -0.48), scene);
  keyLight.position = new BABYLON.Vector3(-48, 86, 54); keyLight.intensity = THEMES.evening.dir;
  const rimLight = new BABYLON.DirectionalLight('rim', new BABYLON.Vector3(-0.45, -0.6, 0.5), scene);
  rimLight.intensity = 0.44; rimLight.diffuse = c3('#93c5fd');

  // Soft grounded shadow map (1024×1024 blurred ESM)
  let shadowGen = null;
  try {
    shadowGen = new BABYLON.ShadowGenerator(1024, keyLight);
    shadowGen.useBlurExponentialShadowMap = true;
    shadowGen.blurKernel = 18;
    shadowGen.setDarkness(0.40);
    shadowGen.bias = 0.002;
  } catch (e) {}

  const matCache = new Map(), numTexCache = new Map();
  const getMat = (hex, rough = 0.72, spec = 0.14) => {
    const k = hex + '|' + rough + '|' + spec;
    if (!matCache.has(k)) {
      const m = new BABYLON.StandardMaterial('m_' + k, scene);
      m.diffuseColor = c3(hex); m.specularColor = new BABYLON.Color3(spec, spec, spec);
      m.specularPower = Math.max(4, (1 - rough) * 64);
      matCache.set(k, m);
    }
    return matCache.get(k);
  };
  const getNumTex = (num, fill, outline) => {
    const key = num + '|' + fill + '|' + outline;
    if (numTexCache.has(key)) return numTexCache.get(key);
    const dt = new BABYLON.DynamicTexture('num_' + key, { width: 128, height: 128 }, scene, true);
    const g = dt.getContext(); g.clearRect(0, 0, 128, 128);
    g.font = '900 92px "Arial Black", Impact, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 12; g.strokeStyle = outline; g.lineJoin = 'round';
    g.strokeText(String(num), 64, 68); g.fillStyle = fill; g.fillText(String(num), 64, 68);
    dt.hasAlpha = true; dt.update(); numTexCache.set(key, dt); return dt;
  };

  // Stadium bowl & pitch
  const makeSlab = (name, w, d, h, yTop, mat) => {
    const m = BABYLON.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
    m.position.y = yTop - h / 2; m.material = mat; return m;
  };
  const apronMat = new BABYLON.StandardMaterial('apronMat', scene);
  const bowlMat = new BABYLON.StandardMaterial('bowlMat', scene);
  const bowlRimMat = new BABYLON.StandardMaterial('bowlRimMat', scene);
  makeSlab('bowlOuter', 132, 92, 4.0, -2.5, bowlMat);
  makeSlab('bowlMid', 120, 82, 2.8, -1.1, bowlRimMat);
  makeSlab('apron', 110, 74, 1.8, -0.04, apronMat);

  // ── Multi-tier Tottenham Hotspur Stadium Stands & Fieldside Details ─
  const crowdTex = new BABYLON.DynamicTexture('crowdTex', { width: 512, height: 128 }, scene, true);
  {
    const cg = crowdTex.getContext();
    cg.fillStyle = '#0e192e'; cg.fillRect(0, 0, 512, 128);
    // Horizontal seating tiers & aisle stripes
    for (let row = 0; row < 12; row++) {
      const y = row * 10.5;
      cg.fillStyle = row % 2 === 0 ? '#162544' : '#111d36';
      cg.fillRect(0, y, 512, 8);
      // Matchday crowd dots (Lilywhite / navy / Brighton blue / warm skin tones)
      for (let x = 0; x < 512; x += 6) {
        if ((x + row * 17) % 64 < 6) continue; // concrete aisle gap
        const seed = (x * 31 + row * 97) % 100;
        cg.fillStyle = seed < 38 ? 'rgba(241,245,249,0.58)' : (seed < 62 ? 'rgba(30,58,138,0.65)' : (seed < 74 ? 'rgba(56,189,248,0.55)' : 'rgba(226,232,240,0.28)'));
        cg.fillRect(x, y + 1, 4, 5);
      }
    }
    crowdTex.update();
  }
  const standMat = new BABYLON.StandardMaterial('standMat', scene);
  standMat.diffuseTexture = crowdTex; standMat.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05);
  const fasciaMat = new BABYLON.StandardMaterial('fasciaMat', scene);
  fasciaMat.diffuseColor = c3('#132257'); fasciaMat.emissiveColor = c3('#1d4ed8'); fasciaMat.emissiveColor.scaleInPlace(0.35);

  const adTex = new BABYLON.DynamicTexture('adTex', { width: 1024, height: 64 }, scene, true);
  {
    const ag = adTex.getContext();
    ag.fillStyle = '#0c1836'; ag.fillRect(0, 0, 1024, 64);
    ag.fillStyle = '#1e3a8a'; ag.fillRect(0, 0, 1024, 8); ag.fillRect(0, 56, 1024, 8);
    ag.font = '800 28px ui-monospace, monospace'; ag.textAlign = 'center'; ag.textBaseline = 'middle';
    const msgs = ['TOT 1–1 BHA', 'PREMIER LEAGUE', '29 DEC 2026', 'TO DARE IS TO DO', 'N17 · SPURS'];
    msgs.forEach((m, i) => {
      ag.fillStyle = i % 2 === 0 ? '#f8fafc' : '#38bdf8';
      ag.fillText(m, (i + 0.5) * (1024 / msgs.length), 33);
    });
    adTex.update();
  }
  const adMat = new BABYLON.StandardMaterial('adMat', scene);
  adMat.diffuseTexture = adTex; adMat.emissiveTexture = adTex; adMat.emissiveColor = c3('#60a5fa'); adMat.disableLighting = true;

  const mkStandBank = (name, w, d, h, x, y, z, rotY = 0) => {
    const m = BABYLON.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
    m.position.set(x, y, z); m.rotation.y = rotY; m.material = standMat; return m;
  };
  const mkRibbon = (name, w, h, d, x, y, z, mat) => {
    const m = BABYLON.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
    m.position.set(x, y, z); m.material = mat; return m;
  };

  // Far touchline main stand (-Z) — lower + upper tier + glowing fascia
  mkStandBank('stand_N_low', 120, 9, 7.5, 0, 3.6, -42);
  mkRibbon('ribbon_N_mid', 120, 1.1, 0.8, 0, 7.8, -37.8, fasciaMat);
  mkStandBank('stand_N_up', 124, 10, 9.0, 0, 12.2, -49.5);
  mkRibbon('roof_N', 128, 1.0, 14, 0, 17.6, -46.5, bowlRimMat);

  // Left & Right End Stands (TOT North End + BHA South End — South Stand taller single-tier wall feel)
  mkStandBank('stand_W_low', 10, 82, 8.2, -60, 4.0, 0);
  mkRibbon('ribbon_W', 0.8, 1.1, 82, -55.2, 8.4, 0, fasciaMat);
  mkStandBank('stand_W_up', 10, 86, 10.5, -67.5, 13.0, 0);
  mkRibbon('roof_W', 13, 1.0, 88, -64, 18.6, 0, bowlRimMat);

  mkStandBank('stand_E_low', 10, 82, 8.5, 60, 4.1, 0);
  mkRibbon('ribbon_E', 0.8, 1.1, 82, 55.2, 8.8, 0, fasciaMat);
  mkStandBank('stand_E_up', 10, 86, 9.8, 67.5, 12.8, 0);
  mkRibbon('roof_E', 13, 1.0, 88, 64, 18.2, 0, bowlRimMat);

  // Low perimeter LED ad boards around far/left/right touchlines (keeps Broadcast view unobstructed)
  mkRibbon('ad_N', 106, 1.6, 0.4, 0, 0.8, -35.8, adMat);
  mkRibbon('ad_W', 0.4, 1.6, 70, -53.8, 0.8, 0, adMat);
  mkRibbon('ad_E', 0.4, 1.6, 70, 53.8, 0.8, 0, adMat);

  // Team dugouts / technical areas on the far touchline (-Z)
  for (const [dx, nm] of [[-18, 'dugout_TOT'], [18, 'dugout_BHA']]) {
    const canopy = BABYLON.MeshBuilder.CreateBox(nm, { width: 9.5, height: 2.3, depth: 2.6 }, scene);
    canopy.position.set(dx, 1.15, -37.2);
    const dm = new BABYLON.StandardMaterial(nm + 'm', scene);
    dm.diffuseColor = c3('#1e293b'); dm.alpha = 0.72; canopy.material = dm;
  }

  // 4 Corner Floodlight Towers with glowing lamp banks (picks up ACES bloom!)
  const lampBankMat = new BABYLON.StandardMaterial('lampBankMat', scene);
  lampBankMat.diffuseColor = c3('#f8fafc'); lampBankMat.emissiveColor = c3('#e0f2fe'); lampBankMat.disableLighting = true;
  for (const [lx, lz] of [[-58, -39], [58, -39], [-58, 36], [58, 36]]) {
    const mast = BABYLON.MeshBuilder.CreateCylinder('mast_' + lx + '_' + lz, { height: 22, diameterTop: 0.7, diameterBottom: 1.1, tessellation: 8 }, scene);
    mast.position.set(lx, 11, lz); mast.material = bowlRimMat;
    const head = BABYLON.MeshBuilder.CreateBox('lh_' + lx + '_' + lz, { width: 4.8, height: 1.6, depth: 1.2 }, scene);
    head.position.set(lx, 22.2, lz); head.lookAt(new BABYLON.Vector3(0, 0, 0)); head.material = lampBankMat;
  }

  function drawPitchCanvas(tex, th) {
    const W = 2048, H = 1360;
    const g = tex.getContext();
    const sx = x => (x + 50) / 100 * W, sz = z => (z + 34) / 68 * H;
    const sw = dx => dx / 100 * W, sh = dz => dz / 68 * H;
    const stripes = 18;
    for (let i = 0; i < stripes; i++) {
      g.fillStyle = i % 2 === 0 ? th.turfA : th.turfB;
      g.fillRect(i * (W / stripes), 0, W / stripes + 1, H);
    }
    for (const [lx, lz, lr, a] of [[0,0,38,0.11],[-34,0,26,0.08],[34,0,26,0.08]]) {
      const gr = g.createRadialGradient(sx(lx), sz(lz), 10, sx(lx), sz(lz), sw(lr));
      gr.addColorStop(0, \`rgba(255,255,245,\${a})\`); gr.addColorStop(1, 'rgba(255,255,245,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    g.strokeStyle = th.line; g.fillStyle = th.line; g.lineWidth = 7;
    g.strokeRect(sx(-50) + 10, sz(-34) + 10, W - 20, H - 20);
    g.beginPath(); g.moveTo(sx(0), sz(-34) + 10); g.lineTo(sx(0), sz(34) - 10); g.stroke();
    g.beginPath(); g.arc(sx(0), sz(0), sw(8.7), 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(sx(0), sz(0), 11, 0, Math.PI * 2); g.fill();
    for (const dir of [-1, 1]) {
      const xGoal = dir * 50, xPen = dir * (50 - 15.7), xSix = dir * (50 - 5.2), xSpot = dir * (50 - 10.5);
      g.strokeRect(Math.min(sx(xGoal), sx(xPen)) + (dir < 0 ? 10 : -10), sz(-19.2), sw(15.7), sh(38.4));
      g.strokeRect(Math.min(sx(xGoal), sx(xSix)) + (dir < 0 ? 10 : -10), sz(-8.7), sw(5.2), sh(17.4));
      g.beginPath(); g.arc(sx(xSpot), sz(0), 9, 0, Math.PI * 2); g.fill();
      g.beginPath();
      if (dir < 0) g.arc(sx(xSpot), sz(0), sw(8.7), -0.65, 0.65);
      else g.arc(sx(xSpot), sz(0), sw(8.7), Math.PI - 0.65, Math.PI + 0.65);
      g.stroke();
    }
    // Right-side-up pitch end labels facing Broadcast camera
    for (const [label, lx] of [['NORTH STAND (TOT)', -36], ['SOUTH STAND (BHA)', 36]]) {
      g.save();
      g.translate(sx(lx), sz(-30.6)); g.rotate(Math.PI);
      g.fillStyle = 'rgba(255,255,255,0.46)'; g.font = '800 30px ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(label, 0, 0);
      g.restore();
    }
    tex.update();
  }

  const pitchTex = new BABYLON.DynamicTexture('pitchTex', { width: 2048, height: 1360 }, scene, true);
  drawPitchCanvas(pitchTex, THEMES.evening);

  // Subtle procedural mowed-turf grain bump map (hero surface ONLY)
  const turfBumpTex = new BABYLON.DynamicTexture('turfBump', { width: 512, height: 512 }, scene, true);
  {
    const tg = turfBumpTex.getContext();
    tg.fillStyle = '#808080'; tg.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 18; i++) {
      tg.fillStyle = i % 2 === 0 ? '#8a8a8a' : '#767676';
      tg.fillRect(i * (512 / 18), 0, 512 / 18 + 1, 512);
    }
    for (let i = 0; i < 1600; i++) {
      const gx = (i * 97) % 512, gy = (i * 193) % 512;
      tg.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
      tg.fillRect(gx, gy, 2, 3);
    }
    turfBumpTex.update();
  }

  const pitchStdMat = new BABYLON.StandardMaterial('pitchStdMat', scene);
  pitchStdMat.diffuseTexture = pitchTex; pitchStdMat.specularColor = new BABYLON.Color3(0.08, 0.10, 0.08); pitchStdMat.specularPower = 24;
  pitchStdMat.backFaceCulling = false;

  const pitchPbrMat = new BABYLON.PBRMaterial('pitchPbrMat', scene);
  pitchPbrMat.albedoTexture = pitchTex;
  pitchPbrMat.bumpTexture = turfBumpTex;
  pitchPbrMat.bumpTexture.level = 0.18;
  pitchPbrMat.metallic = 0.0;
  pitchPbrMat.roughness = 0.72;
  pitchPbrMat.environmentIntensity = 0.65;
  pitchPbrMat.backFaceCulling = false;
  if (pitchPbrMat.clearCoat) {
    pitchPbrMat.clearCoat.isEnabled = true;
    pitchPbrMat.clearCoat.intensity = 0.16; // subtle night dew sheen
    pitchPbrMat.clearCoat.roughness = 0.38;
  }

  const pitchMesh = BABYLON.MeshBuilder.CreateGround('pitch', { width: 100, height: 68 }, scene);
  pitchMesh.position.y = 0.02; pitchMesh.material = pitchPbrMat;
  pitchMesh.receiveShadows = true;

  // Corner flags
  for (const [fx, fz] of [[-49.5,-33.5],[-49.5,33.5],[49.5,-33.5],[49.5,33.5]]) {
    const pole = BABYLON.MeshBuilder.CreateCylinder('fp_' + fx + '_' + fz, { height: 2.2, diameter: 0.14, tessellation: 8 }, scene);
    pole.position.set(fx, 1.1, fz); pole.material = getMat('#f8fafc', 0.4, 0.2);
    const flag = BABYLON.MeshBuilder.CreateBox('fl_' + fx + '_' + fz, { width: 0.7, height: 0.45, depth: 0.08 }, scene);
    flag.position.set(fx + (fx < 0 ? 0.35 : -0.35), 1.95, fz); flag.material = getMat('#f59e0b', 0.6, 0.05);
  }

  // Selective PBR white goal posts
  const makeGoal = (dir, tag) => {
    const g = new BABYLON.TransformNode('goal_' + tag, scene);
    const pm = new BABYLON.PBRMaterial('gp_' + tag, scene);
    pm.albedoColor = c3('#f8fafc'); pm.metallic = 0.18; pm.roughness = 0.26;
    const nm = new BABYLON.StandardMaterial('gwire_' + tag, scene);
    nm.diffuseColor = c3('#f8fafc'); nm.alpha = 0.32; nm.wireframe = true;
    const gx = dir * 49.5, bk = dir * 52.3, h = 3.2, hw = 4.6;
    const cyl = (p1, p2, r, id) => {
      const v1 = new BABYLON.Vector3(...p1), v2 = new BABYLON.Vector3(...p2);
      const len = BABYLON.Vector3.Distance(v1, v2);
      const m = BABYLON.MeshBuilder.CreateCylinder(tag + '_' + id, { height: len, diameter: r * 2, tessellation: 10 }, scene);
      m.position.copyFrom(v1.add(v2).scale(0.5));
      m.rotationQuaternion = new BABYLON.Quaternion();
      BABYLON.Quaternion.FromUnitVectorsToRef(new BABYLON.Vector3(0,1,0), v2.subtract(v1).normalize(), m.rotationQuaternion);
      m.material = pm; m.parent = g;
      if (shadowGen && (id === 'p1' || id === 'p2')) shadowGen.addShadowCaster(m, false);
    };
    cyl([gx,0,-hw],[gx,h,-hw],0.16,'p1'); cyl([gx,0,hw],[gx,h,hw],0.16,'p2'); cyl([gx,h,-hw],[gx,h,hw],0.16,'cb');
    cyl([gx,h,-hw],[bk,h,-hw],0.11,'t1'); cyl([gx,h,hw],[bk,h,hw],0.11,'t2'); cyl([bk,h,-hw],[bk,h,hw],0.11,'tb');
    cyl([bk,0,-hw],[bk,h,-hw],0.11,'b1'); cyl([bk,0,hw],[bk,h,hw],0.11,'b2'); cyl([bk,0,-hw],[bk,0,hw],0.11,'bb');
    const nb = BABYLON.MeshBuilder.CreateBox(tag + '_net', { width: 2.75, height: h, depth: hw * 2 }, scene);
    nb.position.set(gx + dir * 1.4, h / 2, 0); nb.material = nm; nb.parent = g;
    const gl = new BABYLON.PointLight('gl_' + tag, new BABYLON.Vector3(gx, 2.2, 0), scene);
    gl.diffuse = c3('#f59e0b'); gl.intensity = 0; gl.range = 34;
    return { g, netMat: nm, light: gl };
  };
  const goalLeft = makeGoal(-1, 'L'), goalRight = makeGoal(1, 'R');

${rigAndBallChunk}

  // Formations & SkillCorner 10 Hz role mapping
  const FORM_HOME = [[-47,0],[-26,-21],[-28,-7],[-28,7],[-26,21],[-12,-14],[-12,0],[-12,14],[8,-18],[18,0],[8,18]];
  const FORM_AWAY = [[47,0],[26,21],[28,7],[28,-7],[26,-21],[12,14],[12,0],[12,-14],[-8,18],[-18,0],[-8,-18]];
  const SC_ATK = [0, 6, 1, 8, 7, 10, 2, 3, 5, 4, 9];
  const SC_DEF = [11, 20, 16, 12, 15, 18, 17, 19, 21, 14, 13];

  const scFrames = SC.frames, scN = scFrames.length;
  const catmull = (p0, p1, p2, p3, t) => {
    const t2 = t * t, t3 = t2 * t;
    return 0.5 * ((2*p1) + (-p0 + p2)*t + (2*p0 - 5*p1 + 4*p2 - p3)*t2 + (-p0 + 3*p1 - 3*p2 + p3)*t3);
  };
  function sampleSCTemplate(u) {
    const f = Math.max(0, Math.min(1, u)) * (scN - 1);
    const i1 = Math.floor(f), i0 = Math.max(0, i1 - 1), i2 = Math.min(scN - 1, i1 + 1), i3 = Math.min(scN - 1, i1 + 2), t = f - i1;
    const f0 = scFrames[i0], f1 = scFrames[i1], f2 = scFrames[i2], f3 = scFrames[i3];
    return { f0, f1, f2, f3, t, frameNum: f1.f, bx: catmull(f0.b[0], f1.b[0], f2.b[0], f3.b[0], t), bz: catmull(f0.b[2], f1.b[2], f2.b[2], f3.b[2], t) };
  }
  const wrapAngle = a => { while (a > Math.PI) a -= Math.PI*2; while (a < -Math.PI) a += Math.PI*2; return a; };
  const lerpAngle = (c, t, k) => c + wrapAngle(t - c) * k;
  const clonePose = p => ({ ...p });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeIO = u => u < 0.5 ? 2*u*u : 1 - Math.pow(-2*u + 2, 2)/2;
  const curEv = () => MATCH.events[state.playIdx];

  function sampleCurveSmooth(pts, u) {
    if (!pts || !pts.length) return null;
    if (pts.length === 1) return pts[0].clone();
    const f = clamp(u, 0, 1) * (pts.length - 1);
    const i0 = Math.floor(f), i1 = Math.min(pts.length - 1, i0 + 1);
    return BABYLON.Vector3.Lerp(pts[i0], pts[i1], f - i0);
  }
  function sampleArc(a, b, h, n = 36) {
    const mid = [(a[0]+b[0])/2, 0.45 + h, (a[1]+b[1])/2];
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, omt = 1 - t;
      pts.push(new BABYLON.Vector3(
        omt*omt*a[0] + 2*omt*t*mid[0] + t*t*b[0],
        omt*omt*0.42 + 2*omt*t*mid[1] + t*t*(h > 1.2 ? 1.4 : 0.42),
        omt*omt*a[1] + 2*omt*t*mid[2] + t*t*b[1]
      ));
    }
    return pts;
  }

  const arcsGroup = new BABYLON.TransformNode('arcs', scene);
  let activePlayers = [], activeLabels = [], builtRigKey = null, builtArcKey = null;
  let chainCurvePts = [], shotCurvePts = [], lastBallPos = null;

  function ensureRigs() {
    const want = state.totKitIdx + '|' + state.bhaKitIdx + '|' + state.showNames;
    if (builtRigKey === want && activePlayers.length === 22) return;
    builtRigKey = want;
    for (const p of activePlayers) p.rig.dispose();
    activePlayers = []; activeLabels = []; labelLayer.innerHTML = '';
    const totK = KITS.TOT[state.totKitIdx], bhaK = KITS.BHA[state.bhaKitIdx];
    const addTeam = (side, team, baseForm, kit, gkKit) => {
      team.names.forEach((nm, i) => {
        const isGK = i === 0, b = baseForm[i];
        const rig = createSoccerRig({ kit: isGK ? gkKit : kit, number: team.nums[i], isGK, isActor: false, isPartner: false, idHash: i + (side === 'away' ? 11 : 0) });
        rig.root.position.set(b[0], 0, b[1]);
        const pObj = {
          side, nm, num: team.nums[i], i, isGK, isActor: false, isPartner: false, rig,
          sx: b[0], sz: b[1], ex: b[0], ez: b[1], cx: b[0], cz: b[1],
          yaw: side === 'home' ? 0 : Math.PI, stridePhase: i * 1.13 + (side === 'away' ? 2.4 : 0),
          pose: clonePose(isGK ? POSES.gkReady : POSES.stand), scAtk: SC_ATK[i], scDef: SC_DEF[i]
        };
        activePlayers.push(pObj);
        if (state.showNames) {
          const el = document.createElement('div');
          el.className = 'pname';
          el.textContent = nm.split(' ').slice(-1)[0];
          labelLayer.appendChild(el);
          activeLabels.push({ el, p: pObj });
        }
      });
    };
    addTeam('home', MATCH.home, FORM_HOME, totK, GK_TOT);
    addTeam('away', MATCH.away, FORM_AWAY, bhaK, GK_BHA);
    applyPolishState();
    builtArcKey = null;
  }

  function updateEventArcsAndAnchors(ev) {
    builtArcKey = state.mode + '|' + ev.id + '|' + state.theme;
    const th = THEMES[state.theme];
    for (const ch of arcsGroup.getChildren()) ch.dispose(false, true);
    chainCurvePts = []; shotCurvePts = [];
    const drawRibbon = (pts, hex, r = 0.24, alpha = 0.90) => {
      if (pts.length < 2) return;
      const m = new BABYLON.StandardMaterial('rb_' + Math.random(), scene);
      m.diffuseColor = c3(hex); m.emissiveColor = c3(hex); m.alpha = alpha;
      const tb = BABYLON.MeshBuilder.CreateTube('tb_' + Math.random(), { path: pts, radius: r, tessellation: 10 }, scene);
      tb.material = m; tb.parent = arcsGroup;
    };
    const drawList = state.mode === 'composite' ? MATCH.events : [ev];
    for (const e of drawList) {
      const isCur = e.id === ev.id;
      const sp = sampleArc(e.from, e.to, e.h, 36);
      if (isCur) shotCurvePts = sp;
      const col = e.kind === 'goal' ? th.gold : (e.kind === 'post' ? '#f43f5e' : (e.side === 'home' ? '#38bdf8' : '#94a3b8'));
      drawRibbon(sp, col, isCur ? 0.30 : 0.16, isCur ? 0.94 : 0.36);
      if (isCur && e.chain && e.chain.length >= 2) {
        const chPts = [];
        for (let i = 0; i < e.chain.length - 1; i++) {
          const seg = sampleArc(e.chain[i], e.chain[i+1], 0.35, 22);
          if (i > 0) seg.shift();
          chPts.push(...seg);
        }
        chainCurvePts = chPts;
        drawRibbon(chPts, th.teal, 0.24, 0.88);
      }
    }
    for (const p of activePlayers) {
      const b = (p.side === 'home' ? FORM_HOME : FORM_AWAY)[p.i];
      p.isActor = p.nm === ev.actor; p.isPartner = p.nm === ev.partner;
      const shiftX = ev.side === 'home' ? (p.side === 'home' ? 12 : 10) : (p.side === 'away' ? -12 : -10);
      let sx = p.isGK ? b[0] : clamp(b[0] + shiftX, -44, 44);
      let sz = p.isGK ? b[1] : clamp(b[1] + (ev.focusZ || 0) * 0.25, -30, 30);
      let ex = sx + (ev.side === 'home' ? 6 : -6), ez = sz;
      if (p.isActor) {
        sx = ev.chain && ev.chain.length >= 2 ? ev.chain[0][0] : ev.from[0];
        sz = ev.chain && ev.chain.length >= 2 ? ev.chain[0][1] : ev.from[1];
        ex = ev.from[0]; ez = ev.from[1];
      } else if (p.isPartner && ev.chain && ev.chain.length >= 2) {
        const mid = ev.chain[Math.floor(ev.chain.length / 2)];
        sx = mid[0] + (p.side === 'home' ? -2 : 2); sz = mid[1] + 2;
        ex = mid[0] + (p.side === 'home' ? 3 : -3); ez = mid[1] - 1;
      }
      p.sx = sx; p.sz = sz; p.ex = ex; p.ez = ez;
    }
    for (const item of activeLabels) {
      const p = item.p;
      item.el.textContent = (p.isActor ? '★ ' : '') + p.nm.split(' ').slice(-1)[0];
      item.el.style.background = p.isActor ? 'rgba(217,119,6,0.94)' : (p.side === 'home' ? 'rgba(19,34,87,0.86)' : 'rgba(6,82,214,0.86)');
      item.el.style.color = '#ffffff';
      item.el.style.borderColor = p.isActor ? '#fde047' : (p.isPartner ? '#2dd4bf' : 'rgba(255,255,255,0.28)');
    }
    lastBallPos = null;
  }

  function updateLabels(w, h) {
    if (!state.showNames) return;
    const mat = scene.getTransformMatrix();
    const vp = camera.viewport.toGlobal(w, h);
    const placed = [];
    for (const item of activeLabels) {
      const pos = new BABYLON.Vector3(item.p.cx, 3.85, item.p.cz);
      const proj = BABYLON.Vector3.Project(pos, BABYLON.Matrix.Identity(), mat, vp);
      if (proj.z < 0 || proj.z > 1) { item.el.style.display = 'none'; continue; }
      let px = proj.x, py = proj.y;
      for (const prev of placed) {
        if (Math.abs(px - prev.x) < 52 && Math.abs(py - prev.y) < 14) py = prev.y - 14;
      }
      placed.push({ x: px, y: py });
      item.el.style.display = 'block'; item.el.style.left = px.toFixed(1) + 'px'; item.el.style.top = py.toFixed(1) + 'px';
    }
  }

  function applyPolishState() {
    const th = THEMES[state.theme], on = state.polishV2;
    pitchMesh.material = on ? pitchPbrMat : pitchStdMat;
    pitchMesh.receiveShadows = on && !!shadowGen;
    scene.environmentTexture = on ? stadiumEnvTex : null;
    scene.environmentIntensity = on ? (state.theme === 'evening' ? 0.68 : 0.48) : 0;
    if (pipeline) {
      pipeline.imageProcessingEnabled = on;
      pipeline.bloomEnabled = on;
      pipeline.bloomWeight = state.theme === 'evening' ? 0.22 : 0.08;
      pipeline.sharpenEnabled = on;
    }
    if (shadowGen) keyLight.shadowEnabled = on;
    for (const p of activePlayers) if (p.rig && p.rig.shdMat) p.rig.shdMat.alpha = (on && shadowGen) ? 0.14 : 0.36;
    if (on) {
      scene.fogMode = BABYLON.Scene.FOGMODE_EXP2; scene.fogColor = c3(th.bg);
      scene.fogDensity = state.theme === 'evening' ? 0.0038 : 0.0012;
    } else scene.fogMode = BABYLON.Scene.FOGMODE_NONE;
    const pb = document.getElementById('polish-btn'), pbadge = document.getElementById('polish-badge');
    pb.textContent = on ? 'Polish: Broadcast v2' : 'Polish: Baseline';
    pb.style.background = on ? '#0284c7' : 'transparent'; pb.style.borderColor = on ? '#0284c7' : 'var(--border)'; pb.style.color = on ? '#fff' : 'var(--fg)';
    pbadge.textContent = on ? 'POLISH v2: ACES · IBL · PBR · SHADOWS' : 'POLISH: BASELINE (A/B)';
    pbadge.className = 'badge ' + (on ? 'badge-em' : 'badge-am');
  }

  function applyTheme() {
    const th = THEMES[state.theme];
    document.body.classList.toggle('theme-day', state.theme === 'daylight');
    scene.clearColor = c4(th.bg, 1);
    apronMat.diffuseColor = c3(th.apron); bowlMat.diffuseColor = c3(th.bowl); bowlRimMat.diffuseColor = c3(th.bowlRim);
    if (glowLayer) glowLayer.intensity = th.glow;
    drawPitchCanvas(pitchTex, th);
    hemi.intensity = th.hemi; keyLight.intensity = th.dir;
    ['stage-caption', 'stage-note'].forEach(id => { const el = document.getElementById(id); el.style.color = th.muted; el.style.background = th.pillBg; });
    document.querySelectorAll('.zoom-btn').forEach(btn => { btn.style.background = th.ctrlBg; btn.style.color = th.ctrlFg; btn.style.borderColor = th.ctrlBorder; });
    applyPolishState();
    builtArcKey = null;
  }

  let lastW = 0, lastH = 0;
  function draw(dt = 0.016, simDt = 0.016) {
    const rect = stageFrame.getBoundingClientRect();
    const w = Math.max(220, Math.round(rect.width)), h = Math.max(200, Math.round(rect.height));
    if (w !== lastW || h !== lastH) { lastW = w; lastH = h; engine.setSize(w, h); }
    camera.fov = fitFov(w / h);

    const ev = curEv();
    ensureRigs();
    if (builtArcKey !== (state.mode + '|' + ev.id + '|' + state.theme)) updateEventArcsAndAnchors(ev);

    const t = clamp(state.eventT, 0, 1);
    const ep = easeIO(clamp(t / 0.72, 0, 1));
    const buildShare = chainCurvePts.length > 1 ? 0.56 : 0;
    const shotProg = buildShare > 0 ? clamp((t - buildShare) / (1 - buildShare), 0, 1) : t;
    const isGoal = ev.kind === 'goal' && shotProg >= 0.72;
    const isPost = ev.kind === 'post' && shotProg >= 0.78;
    const inSlowMo = state.slowMo && (ev.kind === 'goal' || ev.kind === 'post') && shotProg >= 0.45 && shotProg <= 0.95;

    let bp = null;
    if (shotProg > 0 && shotCurvePts.length > 1) bp = sampleCurveSmooth(shotCurvePts, shotProg);
    else if (chainCurvePts.length > 1) bp = sampleCurveSmooth(chainCurvePts, clamp(t / buildShare, 0, 1));
    if (bp) {
      ballMesh.position.copyFrom(bp);
      if (lastBallPos) {
        const bdx = bp.x - lastBallPos.x, bdz = bp.z - lastBallPos.z;
        const d = Math.hypot(bdx, bdz);
        if (d > 0.001 && d < 8) { ballMesh.rotation.z -= bdx / 0.46; ballMesh.rotation.x += bdz / 0.46; }
      }
      lastBallPos = bp.clone();
      ballShd.position.set(bp.x, 0.04, bp.z);
      const ss = clamp(1 - (bp.y - 0.42) * 0.09, 0.42, 1.0); ballShd.scaling.set(ss, ss, 1);
    }

    const mirrorX = ev.side === 'home' ? 1 : -1;
    const mirrorZ = (ev.from[1] || 0) >= 0 ? 1 : -1;
    const sc = sampleSCTemplate(t * 0.94);
    const bx = bp ? bp.x : ev.from[0], bz = bp ? bp.z : ev.from[1];
    const anchorOffX = bx - mirrorX * sc.bx, anchorOffZ = bz - mirrorZ * sc.bz;
    const baseBlend = state.useHybrid ? (ev.kind === 'goal' || ev.kind === 'post' ? 0.90 : 0.78) : 0;

    const posK = 1 - Math.exp(-9.0 * dt), yawK = 1 - Math.exp(-10.0 * dt), poseK = 1 - Math.exp(-12.0 * dt);
    const effSimDt = Math.max(0.004, simDt);
    let actorPos = null, actorMoving = false;
    for (const p of activePlayers) {
      const exPos = p.sx + (p.ex - p.sx) * ep, ezPos = p.sz + (p.ez - p.sz) * ep;
      let gxPos = exPos, gzPos = ezPos;
      const pBlend = (p.isActor || p.isPartner || p.isGK) ? 0 : baseBlend;
      if (pBlend > 0) {
        const scIdx = p.side === ev.side ? p.scAtk : p.scDef;
        const p0 = sc.f0.p[scIdx], p1 = sc.f1.p[scIdx], p2 = sc.f2.p[scIdx], p3 = sc.f3.p[scIdx];
        gxPos = clamp(mirrorX * catmull(p0[0], p1[0], p2[0], p3[0], sc.t) + anchorOffX * 0.62, -45.5, 45.5);
        gzPos = clamp(mirrorZ * catmull(p0[1], p1[1], p2[1], p3[1], sc.t) + anchorOffZ * 0.50, -31.5, 31.5);
      }
      const oldX = p.cx, oldZ = p.cz;
      p.cx += ((exPos * (1 - pBlend) + gxPos * pBlend) - p.cx) * posK;
      p.cz += ((ezPos * (1 - pBlend) + gzPos * pBlend) - p.cz) * posK;
      const dx = p.cx - oldX, dz = p.cz - oldZ, spd = Math.hypot(dx, dz) / effSimDt;
      p.rig.root.position.set(p.cx, 0, p.cz);
      const bDist = Math.hypot(bx - p.cx, bz - p.cz);
      if (p.isActor) { actorPos = [p.cx, p.cz]; actorMoving = spd > 1.2 && t < 0.72; }
      const targetYaw = (!p.isGK && spd > 1.4) ? -Math.atan2(dz, dx) : -Math.atan2(bz - p.cz, bx - p.cx);
      p.yaw = lerpAngle(p.yaw, targetYaw, yawK); p.rig.root.rotation.y = p.yaw;
      let targetPose;
      if (p.isGK) targetPose = bDist < 28 ? POSES.gkReady : POSES.stand;
      else {
        const amp = clamp((spd - 0.5) / 7.5, 0, 1);
        p.stridePhase += effSimDt * (2.5 + Math.min(9.5, spd * 0.85));
        targetPose = amp > 0.08 ? lerpPose(POSES.stand, soccerRunPose(p.stridePhase, 0.35 + amp * 0.65), amp) : POSES.stand;
        if (p.side !== ev.side && bDist < 6.5 && !isGoal) targetPose = lerpPose(targetPose, POSES.jockey, 0.68);
        if (p.isActor && shotProg > 0 && shotProg < 0.48) targetPose = lerpPose(targetPose, POSES.kick, Math.sin((shotProg / 0.48) * Math.PI));
      }
      p.pose = lerpPose(p.pose, targetPose, poseK); p.rig.setPose(p.pose);
    }

    if (dustPS) {
      if (actorPos && actorMoving && state.playing) { dustPS.emitter.set(actorPos[0], 0.14, actorPos[1]); dustPS.emitRate = 30; }
      else dustPS.emitRate = 0;
    }
    const burstKey = (isGoal || isPost) ? ev.id : null;
    if (burstKey && state.lastGoalKey !== burstKey) {
      state.lastGoalKey = burstKey; state.shakeT = isPost ? 0.40 : 0.32;
      if (goalPS) { goalPS.emitter.set(ev.to[0] < 0 ? -49.5 : 49.5, 3.2, isPost ? -4.5 : 0); goalPS.emitRate = isPost ? 120 : 170; setTimeout(() => { if (goalPS) goalPS.emitRate = 0; }, 420); }
    } else if (!burstKey && state.lastGoalKey === ev.id) state.lastGoalKey = null;

    if (state.camMode === 'broadcast' || state.camMode === 'ball') {
      const gx = ev.to[0], ck = 1 - Math.exp(-4.5 * dt);
      if (state.camMode === 'broadcast') {
        const tgtTx = clamp(bx * 0.55 + gx * 0.25, -26, 26), tgtTz = clamp(bz * 0.25, -8, 8);
        state.tx += (tgtTx - state.tx) * ck; state.tz += (tgtTz - state.tz) * ck;
        state.yaw += (clamp(-tgtTx * 0.007, -0.25, 0.25) - state.yaw) * ck;
        state.pitch += (0.52 - state.pitch) * ck; state.radius += ((shotProg > 0 ? 78 : 94) - state.radius) * ck;
      } else {
        const tgtTx = clamp(bx * 0.8 + gx * 0.2, -40, 40), tgtTz = clamp(bz * 0.65, -20, 20);
        state.tx += (tgtTx - state.tx) * ck; state.tz += (tgtTz - state.tz) * ck;
        state.yaw += ((gx >= 0 ? -0.40 : 0.40) - state.yaw) * ck;
        state.pitch += (0.36 - state.pitch) * ck; state.radius += ((shotProg > 0 ? 38 : 48) - state.radius) * ck;
      }
    }
    let shX = 0, shY = 0;
    if (state.shakeT > 0 && (state.camMode === 'broadcast' || state.camMode === 'ball')) {
      const amp = state.shakeT * 1.25; shX = Math.sin(t * 95) * amp; shY = Math.cos(t * 110) * amp * 0.6;
    }
    const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch), cy = Math.cos(state.yaw), sy = Math.sin(state.yaw);
    camera.position.set(state.tx + shX + state.radius*cp*sy, 1 + shY + state.radius*sp, state.tz + state.radius*cp*cy);
    camera.setTarget(new BABYLON.Vector3(state.tx, 1.0, state.tz));
    if (state.polishV2) scene.fogDensity = state.pitch > 1.15 ? 0.0005 : (state.theme === 'evening' ? 0.0038 : 0.0012);

    const pulse = isGoal ? Math.abs(Math.sin(t * 28)) : (isPost ? 0.8 : 0);
    goalLeft.light.intensity = ev.to[0] < 0 ? 6.5 * pulse : 0;
    goalRight.light.intensity = ev.to[0] > 0 ? 6.5 * pulse : 0;

    if (engine.beginFrame) engine.beginFrame();
    scene.render();
    if (engine.endFrame) engine.endFrame();
    updateLabels(w, h);

    const pct = Math.round(baseBlend * 100);
    document.getElementById('score-pill').textContent = 'TOT ' + ev.score.replace('–', ' – BHA ');
    document.getElementById('clock-pill').textContent = ev.label;
    document.getElementById('kind-pill').textContent = ev.kind === 'goal' ? 'GOAL' : (ev.kind === 'post' ? 'POST' : 'CHANCE');
    document.getElementById('commentary').textContent = ev.note;
    document.getElementById('time-readout').textContent = ev.label;
    document.getElementById('play-btn').textContent = state.playing ? 'Pause' : "Play 90'";
    const effDispSpeed = inSlowMo ? Math.min(state.speed, 0.35) : state.speed;
    const smBadge = document.getElementById('slowmo-badge');
    smBadge.textContent = 'SLOW-MO · ' + effDispSpeed + '×';
    smBadge.style.opacity = (inSlowMo || state.speed < 1) ? '1' : '0';
    const ctxStrip = document.getElementById('ctx-strip');
    if (ctxStrip) {
      const chip = (txt, bg, fg, bd) => '<span class="font-mono" style="font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;background:' + bg + ';color:' + fg + ';border:1px solid ' + bd + ';white-space:nowrap;">' + txt + '</span>';
      const provChip = state.useHybrid
        ? chip('SKILLCORNER GRAFT', 'rgba(56,189,248,0.14)', '#38bdf8', 'rgba(56,189,248,0.4)')
        : chip('EVENT-ANCHORED', 'rgba(245,158,11,0.14)', '#f59e0b', 'rgba(245,158,11,0.4)');
      const chips = [
        ev.phase ? chip(ev.phase.toUpperCase(), 'rgba(148,163,184,0.12)', 'var(--fg)', 'var(--border)') : '',
        ev.zone ? chip(ev.zone.toUpperCase(), 'rgba(148,163,184,0.10)', 'var(--muted)', 'var(--border)') : '',
        ev.body ? chip(ev.body.toUpperCase(), 'rgba(16,185,129,0.12)', '#34d399', 'rgba(16,185,129,0.35)') : '',
        ev.finish ? chip(ev.finish.toUpperCase(), ev.kind === 'goal' ? 'rgba(245,158,11,0.18)' : (ev.kind === 'post' ? 'rgba(244,63,94,0.18)' : 'rgba(148,163,184,0.12)'), ev.kind === 'goal' ? '#fbbf24' : (ev.kind === 'post' ? '#fb7185' : 'var(--fg)'), ev.kind === 'goal' ? 'rgba(245,158,11,0.45)' : (ev.kind === 'post' ? 'rgba(244,63,94,0.45)' : 'var(--border)')) : '',
        provChip
      ].filter(Boolean);
      ctxStrip.innerHTML = chips.join('');
    }
    document.getElementById('graft-text').textContent = state.useHybrid ? ('SKILLCORNER GRAFT · ' + pct + '% · f' + sc.frameNum + ' (' + (mirrorX>0?'+X':'−X') + ')') : 'EVENT ANCHORED ONLY';
    document.getElementById('graft-dot').style.background = state.useHybrid ? '#38bdf8' : '#f59e0b';

    const gb = document.getElementById('goal-banner'), gbt = document.getElementById('goal-banner-text');
    if (isGoal || isPost) {
      gbt.textContent = (isPost ? 'POST! · ' : 'GOAL ' + MATCH[ev.side].short + ' · ') + ev.title;
      gbt.style.background = isPost ? 'rgba(190,18,60,0.92)' : (ev.side === 'home' ? 'rgba(19,34,87,0.92)' : 'rgba(6,82,214,0.92)');
      gbt.style.color = '#fff'; gb.style.opacity = '1';
    } else gb.style.opacity = '0';
    document.querySelectorAll('.ev-btn').forEach((el, i) => { el.style.background = i === state.playIdx ? 'var(--accent)' : 'transparent'; });
  }

  function setLoopBadge(r) { loopBadge.textContent = r ? 'PLAYING' : 'IDLE'; loopBadge.style.color = r ? THEMES[state.theme].gold : ''; }
  function stopAnimation() {
    if (state.rafId != null) { cancelAnimationFrame(state.rafId); state.rafId = null; }
    if (state.timerId != null) { clearTimeout(state.timerId); state.timerId = null; }
    setLoopBadge(false);
  }
  function startLoop() {
    draw(0.016, 0.016); if (!state.playing && !state.targetCam) { stopAnimation(); return; }
    setLoopBadge(true); if (state.rafId != null || state.timerId != null) return;
    let last = performance.now(), pending = false;
    const schedule = () => {
      if (pending) return; pending = true; let fired = false;
      const run = () => { if (fired) return; fired = true; pending = false; if (state.rafId!=null){cancelAnimationFrame(state.rafId);state.rafId=null;} if (state.timerId!=null){clearTimeout(state.timerId);state.timerId=null;} tick(); };
      if (typeof requestAnimationFrame === 'function') { state.rafId = requestAnimationFrame(run); state.timerId = setTimeout(run, 120); }
      else state.timerId = setTimeout(run, 16);
    };
    const tick = () => {
      const now = performance.now(), rawDt = clamp((now - last) / 1000, 0.008, 0.05); last = now;
      if (state.shakeT > 0) state.shakeT = Math.max(0, state.shakeT - rawDt);
      const ev = curEv();
      const inSlow = state.slowMo && (ev.kind === 'goal' || ev.kind === 'post') && state.eventT >= 0.72 && state.eventT <= 0.96;
      const effSpeed = inSlow ? Math.min(state.speed, 0.35) : state.speed;
      const dt = rawDt * effSpeed;
      let busy = false;
      if (state.playing) {
        state.eventT += dt / 3.8;
        if (state.eventT >= 1) {
          if (state.playIdx < MATCH.events.length - 1) { state.playIdx++; state.eventT = 0; syncUI(); busy = true; }
          else if (state.loop) { state.playIdx = 0; state.eventT = 0; syncUI(); busy = true; }
          else { state.eventT = 1; state.playing = false; }
        } else busy = true;
      }
      if (state.targetCam) {
        const k = 1 - Math.exp(-6.5 * rawDt); let moved = false;
        for (const key of ['yaw','pitch','radius','tx','tz']) { const d = state.targetCam[key] - state[key]; if (Math.abs(d) > 0.02) { state[key] += d*k; moved = true; } else state[key] = state.targetCam[key]; }
        if (moved) busy = true; else state.targetCam = null;
      }
      try { draw(rawDt, dt); } catch (e) { console.error(e); stopAnimation(); return; }
      if (busy) schedule(); else stopAnimation();
    };
    schedule();
  }

  function syncUI() {
    const th = THEMES[state.theme];
    document.querySelectorAll('[data-theme-btn]').forEach(b => { const on = b.dataset.themeBtn === state.theme; b.style.background = on ? 'var(--primary)' : 'transparent'; b.style.color = on ? 'var(--primary-fg)' : 'var(--muted)'; b.style.borderColor = on ? 'var(--primary)' : 'transparent'; });
    document.querySelectorAll('.ar-btn').forEach(b => { const on = b.dataset.ar === state.aspectMode; b.style.background = on ? 'var(--primary)' : 'transparent'; b.style.color = on ? 'var(--primary-fg)' : 'var(--muted)'; });
    document.querySelectorAll('.spd-btn').forEach(b => { const on = Number(b.dataset.spd) === state.speed; b.style.background = on ? '#d97706' : 'transparent'; b.style.color = on ? '#fff' : 'var(--muted)'; b.style.borderColor = on ? '#d97706' : 'transparent'; });
    document.querySelectorAll('.cam-btn').forEach(b => {
      const on = (b.dataset.cam === 'broadcast' && state.camMode === 'broadcast') || (b.dataset.cam === 'ball' && state.camMode === 'ball');
      b.style.background = on ? '#d97706' : 'transparent'; b.style.color = on ? '#fff' : ''; b.style.borderColor = on ? '#d97706' : '';
    });
    const hb = document.getElementById('hybrid-btn'), mb = document.getElementById('mode-badge');
    hb.textContent = state.useHybrid ? 'Motion: Hybrid Template' : 'Motion: Event Anchored';
    hb.style.background = state.useHybrid ? '#0f766e' : '#d97706'; hb.style.borderColor = hb.style.background; hb.style.color = '#fff';
    mb.textContent = state.useHybrid ? 'OFF-BALL: SKILLCORNER GRAFT' : 'OFF-BALL: EVENT ANCHORED';
    document.getElementById('mode-btn').textContent = state.mode === 'timeline' ? 'View: Timeline' : 'View: Composite';
    document.getElementById('labels-btn').textContent = state.showNames ? 'Names: On' : 'Names: Off';
    document.getElementById('slowmo-btn').textContent = state.slowMo ? 'Slow-Mo: On' : 'Slow-Mo: Off';
    document.getElementById('loop-btn').textContent = state.loop ? 'Loop: On' : 'Loop: Off';
    document.getElementById('tot-kit-btn').textContent = 'TOT: ' + KITS.TOT[state.totKitIdx].label;
    document.getElementById('bha-kit-btn').textContent = 'BHA: ' + KITS.BHA[state.bhaKitIdx].label;
    const pins = document.getElementById('timeline-pins');
    pins.innerHTML = MATCH.events.map((ev, i) => {
      const left = Math.max(3, Math.min(97, (ev.min / MATCH.maxMin) * 100));
      const isG = ev.kind === 'goal', isP = ev.kind === 'post', on = i === state.playIdx, sz = (isG || isP) ? (on ? 12 : 10) : (on ? 9 : 7);
      const col = isG ? th.gold : (isP ? '#f43f5e' : '#64748b');
      return '<button data-pin="' + i + '" title="' + ev.label + ' ' + ev.title + '" class="pin-btn" style="left:' + left + '%;top:' + (11-sz/2) + 'px;width:' + sz + 'px;height:' + sz + 'px;background:' + col + ';border-color:' + (on?'#fff':'transparent') + ';"></button>';
    }).join('');
    pins.querySelectorAll('[data-pin]').forEach(btn => btn.addEventListener('click', () => { state.playIdx = Number(btn.dataset.pin); state.eventT = 0; state.playing = true; syncUI(); startLoop(); }));
  }

  document.getElementById('stats-grid').innerHTML = MATCH.stats.map(([k, v]) => '<div><div class="muted">' + k + '</div><div style="font-weight:600;margin-top:2px;">' + v + '</div></div>').join('');
  if (MATCH.storyline) document.getElementById('storyline-text').textContent = MATCH.storyline;
  const discEl = document.getElementById('discipline-readout');
  if (discEl) {
    const cardsHtml = (MATCH.cards || []).map(c => '<div><span style="color:#fbbf24;font-weight:700;">■</span> ' + (typeof c === 'string' ? c : (c.min + ' ' + c.team + ' ' + c.player)) + '</div>').join('');
    const subsHtml = (MATCH.subs || []).map(s => '<div><span style="color:#34d399;font-weight:700;">⇄</span> ' + (typeof s === 'string' ? s : (s.min + ' ' + s.team + ' ' + s.on + ' (for ' + s.off + ')')) + '</div>').join('');
    discEl.innerHTML = cardsHtml + (subsHtml ? '<div style="margin-top:4px;padding-top:4px;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:2px;">' + subsHtml + '</div>' : '');
  }
  document.querySelectorAll('.spd-btn').forEach(b => b.addEventListener('click', () => { state.speed = Number(b.dataset.spd); syncUI(); draw(0.016, 0.016); }));
  document.getElementById('event-list').innerHTML = MATCH.events.map((ev, i) =>
    '<button data-ev="' + i + '" class="ev-btn">' +
    '<div style="min-width:0;"><div style="font-size:12px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + ev.title + '</div><div class="font-mono muted" style="font-size:11px;">' + ev.label + ' · ' + ev.score + ' · ' + MATCH[ev.side].short + '</div></div>' +
    '<span class="font-mono" style="font-size:10px;font-weight:700;flex-shrink:0;color:' + (ev.kind==='goal'?'#d97706':(ev.kind==='post'?'#f43f5e':'var(--muted)')) + '">' + (ev.kind==='goal'?'GOAL':(ev.kind==='post'?'POST':'SHOT')) + '</span></button>'
  ).join('');
  document.querySelectorAll('.ev-btn').forEach(b => b.addEventListener('click', () => { state.playIdx = Number(b.dataset.ev); state.eventT = 0; state.playing = true; syncUI(); startLoop(); }));
  document.getElementById('roster-readout').innerHTML =
    '<div><span style="color:#e2e8f0;font-weight:700;">TOT:</span> ' + MATCH.home.names.map((n,i) => '#' + MATCH.home.nums[i] + ' ' + n.split(' ').slice(-1)[0]).join(', ') + '</div>' +
    '<div><span style="color:#60a5fa;font-weight:700;">BHA:</span> ' + MATCH.away.names.map((n,i) => '#' + MATCH.away.nums[i] + ' ' + n.split(' ').slice(-1)[0]).join(', ') + '</div>';

  document.getElementById('polish-btn').addEventListener('click', () => { state.polishV2 = !state.polishV2; applyPolishState(); draw(0.016, 0.016); });
  document.getElementById('hybrid-btn').addEventListener('click', () => { state.useHybrid = !state.useHybrid; syncUI(); draw(0.016, 0.016); });
  document.getElementById('play-btn').addEventListener('click', () => { if (state.playing) { state.playing = false; stopAnimation(); draw(0.016, 0.016); } else { if (state.playIdx >= MATCH.events.length - 1 && state.eventT >= 1) { state.playIdx = 0; state.eventT = 0; } state.playing = true; startLoop(); } });
  document.getElementById('mode-btn').addEventListener('click', () => { state.mode = state.mode === 'timeline' ? 'composite' : 'timeline'; builtArcKey = null; syncUI(); draw(0.016, 0.016); });
  document.getElementById('labels-btn').addEventListener('click', () => { state.showNames = !state.showNames; builtRigKey = null; syncUI(); draw(0.016, 0.016); });
  document.getElementById('slowmo-btn').addEventListener('click', () => { state.slowMo = !state.slowMo; syncUI(); draw(0.016, 0.016); });
  document.getElementById('loop-btn').addEventListener('click', () => { state.loop = !state.loop; syncUI(); });
  document.getElementById('tot-kit-btn').addEventListener('click', () => { state.totKitIdx = (state.totKitIdx+1)%3; builtRigKey = null; syncUI(); draw(0.016, 0.016); });
  document.getElementById('bha-kit-btn').addEventListener('click', () => { state.bhaKitIdx = (state.bhaKitIdx+1)%3; builtRigKey = null; syncUI(); draw(0.016, 0.016); });
  document.querySelectorAll('[data-theme-btn]').forEach(b => b.addEventListener('click', () => { state.theme = b.dataset.themeBtn; applyTheme(); syncUI(); draw(0.016, 0.016); }));
  document.querySelectorAll('.ar-btn').forEach(b => b.addEventListener('click', () => {
    const mode = b.dataset.ar; state.aspectMode = mode;
    stageFrame.classList.remove('ar-21-9','ar-16-9','ar-16-10','ar-4-3','ar-1-1');
    if (mode !== 'auto') stageFrame.classList.add('ar-' + mode);
    syncUI(); draw(0.016, 0.016); setTimeout(() => draw(0.016, 0.016), 190);
  }));
  document.getElementById('zoom-in').addEventListener('click', () => { state.camMode = 'manual'; state.targetCam = { yaw: state.yaw, pitch: state.pitch, radius: clamp(state.radius*0.78, 18, 260), tx: state.tx, tz: state.tz }; syncUI(); startLoop(); });
  document.getElementById('zoom-out').addEventListener('click', () => { state.camMode = 'manual'; state.targetCam = { yaw: state.yaw, pitch: state.pitch, radius: clamp(state.radius*1.28, 18, 260), tx: state.tx, tz: state.tz }; syncUI(); startLoop(); });
  document.getElementById('cam-reset').addEventListener('click', () => { state.camMode = 'manual'; state.targetCam = { ...DEFAULT_CAM }; syncUI(); startLoop(); });
  document.querySelectorAll('.cam-btn').forEach(b => b.addEventListener('click', () => {
    const m = b.dataset.cam;
    if (m === 'broadcast' || m === 'ball') { state.camMode = m; state.targetCam = null; syncUI(); startLoop(); return; }
    state.camMode = 'manual';
    if (m === 'full') state.targetCam = { ...DEFAULT_CAM };
    else if (m === 'left') state.targetCam = { yaw: -0.22, pitch: 0.54, radius: 70, tx: -34, tz: 0 };
    else if (m === 'right') state.targetCam = { yaw: 0.22, pitch: 0.54, radius: 70, tx: 34, tz: 0 };
    else if (m === 'top') state.targetCam = { yaw: 0, pitch: 1.44, radius: 162, tx: 0, tz: 0 };
    syncUI(); startLoop();
  }));

  const ptrs = new Map(); let lastPinchDist = null, lx = 0, ly = 0;
  canvas.addEventListener('pointerdown', e => {
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); canvas.setPointerCapture(e.pointerId); state.targetCam = null;
    if (state.camMode !== 'manual') { state.camMode = 'manual'; syncUI(); }
    if (ptrs.size === 1) { lx = e.clientX; ly = e.clientY; }
    else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; lastPinchDist = Math.hypot(a.x-b.x, a.y-b.y); }
  });
  canvas.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) { state.yaw -= (e.clientX-lx)*0.008; state.pitch = clamp(state.pitch+(e.clientY-ly)*0.007, 0.14, 1.46); lx = e.clientX; ly = e.clientY; draw(0.016, 0.016); }
    else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x-b.x, a.y-b.y); if (lastPinchDist && d > 0) { state.radius = clamp(state.radius*(lastPinchDist/d), 18, 260); draw(0.016, 0.016); } lastPinchDist = d; }
  });
  const endPtr = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) lastPinchDist = null; };
  canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (state.camMode !== 'manual') { state.camMode = 'manual'; syncUI(); } state.radius = clamp(state.radius + e.deltaY*0.08, 18, 260); state.targetCam = null; draw(0.016, 0.016); }, { passive: false });

  const pageShell = document.getElementById('page-shell'), mainGrid = document.getElementById('main-grid');
  const theaterBtn = document.getElementById('theater-btn'), fsBtn = document.getElementById('fs-btn'), stageFsBtn = document.getElementById('stage-fs-btn');
  function applyTheater() {
    mainGrid.classList.toggle('theater', state.theater);
    if (state.theater) {
      pageShell.style.maxWidth = 'none'; stageFrame.style.maxHeight = '78vh';
      theaterBtn.textContent = 'Exit Theater'; theaterBtn.style.background = '#d97706'; theaterBtn.style.color = '#fff'; theaterBtn.style.borderColor = '#d97706';
    } else {
      pageShell.style.maxWidth = '1280px'; stageFrame.style.maxHeight = '';
      theaterBtn.textContent = 'Theater'; theaterBtn.style.background = 'var(--card)'; theaterBtn.style.color = ''; theaterBtn.style.borderColor = '';
    }
    draw(0.016, 0.016); setTimeout(() => draw(0.016, 0.016), 190);
  }
  theaterBtn.addEventListener('click', () => { state.theater = !state.theater; applyTheater(); });
  const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const syncFsButtons = () => { const on = isFs(); fsBtn.textContent = on ? 'Exit FS' : 'Fullscreen'; stageFsBtn.textContent = on ? '×' : 'FS'; };
  const toggleFs = () => { try { if (isFs()) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document); else { const fn = stageFrame.requestFullscreen || stageFrame.webkitRequestFullscreen; const p = fn?.call(stageFrame); if (p?.catch) p.catch(() => {}); } } catch (e) {} };
  fsBtn.addEventListener('click', toggleFs); stageFsBtn.addEventListener('click', toggleFs);
  document.addEventListener('fullscreenchange', () => { syncFsButtons(); draw(0.016, 0.016); setTimeout(() => draw(0.016, 0.016), 120); });
  window.addEventListener('resize', () => draw(0.016, 0.016));
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => draw(0.016, 0.016)).observe(stageFrame);

  applyTheme(); syncUI(); syncFsButtons(); startLoop();
})().catch(err => {
  console.error(err);
  const fb = document.getElementById('webgl-fallback');
  if (fb) { fb.classList.remove('hidden'); fb.textContent = 'Renderer error: ' + err.message; }
});
</script>
</body>
</html>`;

const outPath = path.join(ART, 'tottenham_brighton_broadcast_v2.html');
const finalHtml = html
  .replace('/*__BABYLON_INLINE__*/', () => babylon)
  .replace('/*__MATCH_DATA__*/', () => JSON.stringify(MATCH))
  .replace('/*__SC_DATA__*/', () => scData);
fs.writeFileSync(outPath, finalHtml);
console.log('Wrote', outPath, 'bytes:', fs.statSync(outPath).size);

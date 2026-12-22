import fs from 'node:fs';
import path from 'node:path';

const ART = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/b7526f82-17e1-4609-b828-aa3637c4c6fb';
const DATA_PATH = '/home/antigravity/jeffunglesbee-create/field-relay-nba/outbox/nhl-2026020582-coords.json';

const raw = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
const babylonJs = fs.readFileSync(path.join(ART, 'scratch/babylon4_pkg/node_modules/babylonjs/babylon.js'), 'utf8');

const toX = x => +(x / 2).toFixed(2);
const toZ = y => +(y / 2).toFixed(2); // left-handed: +Z away from viewer
const netOf = (side, defSide) => defSide === 'left' ? (side === 'nyi' ? 89 : -89) : (side === 'nyi' ? -89 : 89);

const durMap = [[0,3.6],[3.6,7.3],[7.3,11.0],[11.0,14.6],[14.6,18.2],[21.2,25.2],[25.2,30.0]];
const scenes = [];
raw.goals.forEach((g, idx) => {
  const [t0, t1] = durMap[idx];
  const nx = netOf(g.side, g.defendingSide);
  const dist = Math.round(Math.hypot(nx - g.x, g.y) * 10) / 10;
  const from = [toX(g.x), toZ(g.y)];
  const to = [toX(nx), g.y >= 0 ? 1.4 : -1.4];
  const chain = g.leadIn.map(ev => [toX(ev.x), toZ(ev.y)]);
  if (chain.length === 0 || Math.hypot(chain[chain.length-1][0] - from[0], chain[chain.length-1][1] - from[1]) > 0.5) {
    chain.push(from);
  }
  const assists = [g.assist1?.last, g.assist2?.last].filter(Boolean);
  const scorerLbl = `${g.scorer?.last || '?'} #${g.scorer?.sweater ?? ''}`.trim();
  const a1Lbl = g.assist1 ? `${g.assist1.last} #${g.assist1.sweater ?? ''}`.trim() : null;
  const isEN = g.situation === '0651';
  const isPP = g.situation === '1541' && g.side === 'nyr';
  const isSH = g.situation === '1541' && g.side === 'nyi';
  const isOT = g.periodType === 'OT';
  const strength = isOT ? '3v3 OT' : isEN ? '6v5 EA' : isPP ? '5v4 PP' : isSH ? '4v5 SH' : '5v5';
  const pTag = isOT ? `OT ${g.time}` : `P${g.period} ${g.time}`;
  const scoreAfter = `${g.awayScore}–${g.homeScore}`;
  const prevG = idx > 0 ? raw.goals[idx-1] : null;
  const scoreBefore = prevG ? `${prevG.awayScore}–${prevG.homeScore}` : '0–0';

  const nyrCount = isOT ? 3 : isEN ? 6 : 5;
  const nyiCount = isOT ? 3 : (isPP || isSH) ? 4 : 5;
  const uniq = arr => [...new Set(arr)];
  const nyrNames = uniq([
    ...(g.side === 'nyr' ? [scorerLbl, a1Lbl, g.assist2 ? `${g.assist2.last} #${g.assist2.sweater}` : null].filter(Boolean) : []),
    'Fox #23', 'Gavrikov #44', 'Cuylle #50', 'Miller #8', 'Perreault #94', 'Lafrenière #13', 'McLeod #95'
  ]).slice(0, nyrCount);
  const nyiNames = uniq([
    ...(g.side === 'nyi' ? [scorerLbl, a1Lbl, g.assist2 ? `${g.assist2.last} #${g.assist2.sweater}` : null].filter(Boolean) : []),
    'Schaefer #48', 'Barzal #13', 'Finley #12', 'Pageau #44', 'Cizikas #53', 'Holmstrom #10', 'Stanley #64'
  ]).slice(0, nyiCount);

  scenes.push({
    id: `g${idx+1}`, t0, t1, clock: pTag, scoreBefore, scoreAfter,
    side: g.side, strength, kind: isOT ? 'ot' : 'goal',
    defendingSide: g.defendingSide,
    rawX: g.x, rawY: g.y, distFt: dist, shotType: g.shotType, situation: g.situation,
    title: `${g.scorer?.last} #${g.scorer?.sweater} (${dist}ft ${g.shotType})`,
    banner: `${isOT ? 'OT WINNER' : isSH ? 'SHG' : isPP ? 'PPG' : isEN ? '6v5 EA' : 'GOAL'} ${g.side.toUpperCase()} · ${scorerLbl} · ${dist}ft ${g.shotType?.toUpperCase() || ''}`,
    note: `${pTag} [${strength}, sit ${g.situation}, defSide=${g.defendingSide}] — REAL COORD (${g.x}, ${g.y}) → net ${nx} (${dist} ft ${g.shotType}). ${g.scorer?.name} #${g.scorer?.sweater}${assists.length ? ` (${assists.join(', ')})` : ''} on ${g.goalie?.last}.`,
    from, to, h: dist > 25 ? 2.1 : 1.35, chain,
    nyr: nyrNames, nyi: nyiNames,
    actor: scorerLbl, partner: a1Lbl,
    goalieNyi: idx >= 5 ? 'Varlamov #40' : 'Sorokin #30',
    goalieNyr: isEN ? null : 'Garand #70',
    nyrNoGoalie: isEN
  });

  if (idx === 4) {
    scenes.push({
      id: 'chg', t0: 18.2, t1: 21.2, clock: 'P3 ~', scoreBefore: '2–3', scoreAfter: '2–3',
      side: 'nyi', strength: '5v5', kind: 'note', defendingSide: 'left',
      rawX: -89, rawY: 0, distFt: 0, shotType: null, situation: '1551',
      title: 'Sorokin exits → Varlamov #40',
      banner: 'GOALIE CHANGE · VARLAMOV #40 IN',
      note: 'P3 (NYI ahead 3–2) — Ilya Sorokin #30 exits injured (20/22 saves). Semyon Varlamov #40 enters in the left crease (defSide=left).',
      from: [-42.5, 0], to: [-42.5, 0], h: 0, chain: [],
      nyr: ['McLeod #95', 'Lafrenière #13', 'Cuylle #50', 'Gavrikov #44', 'Fox #23'],
      nyi: ['Pageau #44', 'Cizikas #53', 'Schaefer #48', 'Stanley #64', 'Barzal #13'],
      actor: 'Varlamov #40', goalieNyi: 'Varlamov #40', goalieNyr: 'Garand #70', nyrNoGoalie: false
    });
  }
});

const shotsData = raw.shots.map(s => [toX(s.x), toZ(s.y), s.side === 'nyi' ? 1 : 0, s.type === 'goal' ? 1 : 0, s.type === 'shot-on-goal' ? 1 : 0]);

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>FIELD Tonight — Rangers 3–4 (OT) Islanders (Babylon.js 30s Recap — REAL xCoord/yCoord)</title>
  <script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>
  <style>
    * { box-sizing: border-box; }
    canvas { touch-action: none; display: block; outline: none; }
    .mono-num { font-variant-numeric: tabular-nums; }
  </style>
</head>
<body class="bg-[var(--background)] text-[var(--foreground)] antialiased p-0 m-0">
  <div class="max-w-7xl mx-auto p-3 sm:p-5 space-y-3">
    <div class="flex flex-wrap items-end justify-between gap-3 pb-2.5 border-b border-[var(--border)]">
      <div>
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs font-mono tracking-wider uppercase text-[var(--muted-foreground)]">NHL · UBS Arena · Dec 20, 2026 · Babylon.js WebGL 3D · REAL xCoord/yCoord · 122 Shot Attempts</span>
          <span class="text-xs font-mono px-1.5 py-0.5 rounded border border-blue-500/40 text-blue-600 dark:text-blue-400">FINAL / OT · 3–4</span>
          <span id="loop-badge" class="text-xs font-mono px-1.5 py-0.5 rounded border border-[var(--border)] text-[var(--muted-foreground)]">IDLE</span>
        </div>
        <h1 class="text-lg sm:text-xl font-semibold tracking-tight mt-0.5">New York Rangers 3–4 (OT) New York Islanders</h1>
      </div>

      <div class="flex flex-wrap items-center gap-2 text-xs">
        <div class="flex items-center gap-1 p-1 rounded-lg bg-[var(--card)] border border-[var(--border)]">
          <button data-theme-btn="evening" class="px-2 py-1 rounded font-medium transition">Arena Night</button>
          <button data-theme-btn="daylight" class="px-2 py-1 rounded font-medium transition">Daylight</button>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
      <div class="lg:col-span-8 rounded-xl border border-[var(--border)] overflow-hidden bg-[var(--card)]">
        <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-[var(--border)] text-xs">
          <div class="flex items-center gap-2 min-w-0">
            <span id="score-pill" class="font-mono font-semibold px-2 py-0.5 rounded border border-[var(--border)] shrink-0">NYR 0 – NYI 0</span>
            <span id="clock-pill" class="font-mono text-[var(--muted-foreground)] shrink-0">P1 04:11</span>
            <span id="strength-pill" class="font-mono px-1.5 py-0.5 rounded border border-[var(--border)] text-[var(--muted-foreground)] shrink-0">5v5</span>
          </div>
          <div class="flex flex-wrap items-center gap-1">
            <button data-cam="full" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">Full</button>
            <button data-cam="nyi" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">← NYI Net</button>
            <button data-cam="nyr" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">NYR Net →</button>
            <button data-cam="top" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">Top</button>
            <button id="shots-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition ml-0.5">Shot Map: On</button>
            <button id="labels-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Names: On</button>
          </div>
        </div>

        <div id="stage-frame" class="relative w-full overflow-hidden" style="aspect-ratio: 16 / 9; min-height: 380px;">
          <canvas id="renderCanvas" class="w-full h-full cursor-grab active:cursor-grabbing"></canvas>
          <div id="label-layer" class="pointer-events-none absolute inset-0 overflow-hidden"></div>
          <div id="goal-banner" class="pointer-events-none absolute inset-x-0 top-5 flex justify-center opacity-0 transition-opacity duration-150">
            <div id="goal-banner-text" class="px-4 py-1.5 rounded-md font-mono text-xs sm:text-sm font-bold tracking-wider border shadow-md"></div>
          </div>
          <div id="webgl-fallback" class="hidden absolute inset-0 flex items-center justify-center p-6 text-center text-xs font-mono text-[var(--muted-foreground)]">WebGL unavailable in this preview context.</div>
          <div id="stage-caption" class="pointer-events-none absolute left-3 bottom-2 text-[11px] font-mono opacity-80">Drag to orbit · Wheel to zoom · Babylon.js 4.2 WebGL 3D</div>
          <div id="stage-note" class="pointer-events-none absolute right-3 bottom-2 text-[11px] font-mono opacity-80">REAL api-web.nhle.com (xCoord, yCoord) · 122 shots</div>
        </div>

        <div class="px-3.5 py-3 border-t border-[var(--border)] space-y-2 text-xs">
          <div class="flex items-center gap-2.5">
            <button id="play-btn" class="px-3 py-1.5 rounded border border-[var(--border)] font-mono font-semibold shrink-0 hover:opacity-90 transition min-w-[78px]">Play 30s</button>
            <button id="loop-btn" class="px-2 py-1.5 rounded border border-[var(--border)] font-mono text-[11px] shrink-0 hover:opacity-90 transition">Loop: Off</button>
            <div class="flex-1 min-w-0">
              <input id="scrub" type="range" min="0" max="30" step="0.05" value="0" class="w-full accent-amber-500 cursor-pointer" />
              <div class="flex justify-between text-[10px] font-mono text-[var(--muted-foreground)] mt-0.5">
                <span>0s · P1</span><span>3.6s · PP</span><span>7.3s · P2</span><span>14.6s · SHG</span><span>18.2s · Varlamov</span><span>25.2s · 3v3 OT</span><span>30s</span>
              </div>
            </div>
            <span id="time-readout" class="font-mono mono-num font-semibold w-14 text-right shrink-0">0.00s</span>
          </div>
          <div id="commentary" class="text-[var(--muted-foreground)] leading-relaxed min-h-[2rem]"></div>
        </div>

        <div id="legend-bar" class="px-3.5 py-1.5 border-t border-[var(--border)] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-[var(--muted-foreground)]"></div>
      </div>

      <div class="lg:col-span-4 space-y-3">
        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5 space-y-2.5">
          <div class="flex items-center justify-between">
            <span class="text-xs font-mono uppercase tracking-wider text-[var(--muted-foreground)]">Box Score & Context</span>
            <span class="text-[11px] font-mono text-[var(--muted-foreground)]">NHL ID 2026020582</span>
          </div>
          <table class="w-full text-xs font-mono mono-num border-collapse">
            <thead>
              <tr class="text-[var(--muted-foreground)] border-b border-[var(--border)]">
                <th class="text-left py-1 font-normal">Team</th>
                <th class="py-1 font-normal">P1</th><th class="py-1 font-normal">P2</th><th class="py-1 font-normal">P3</th><th class="py-1 font-normal">OT</th><th class="text-right py-1 font-semibold text-[var(--foreground)]">F</th>
              </tr>
            </thead>
            <tbody>
              <tr class="border-b border-[var(--border)]/60">
                <td class="py-1 font-semibold">NYR</td><td class="text-center">1</td><td class="text-center">1</td><td class="text-center">1</td><td class="text-center">0</td><td class="text-right font-bold">3</td>
              </tr>
              <tr>
                <td class="py-1 font-semibold">NYI</td><td class="text-center">0</td><td class="text-center">2</td><td class="text-center">1</td><td class="text-center">1</td><td class="text-right font-bold">4</td>
              </tr>
            </tbody>
          </table>
          <div id="stats-grid" class="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-[var(--border)]"></div>
        </div>

        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          <div class="px-3.5 py-2 border-b border-[var(--border)] flex items-center justify-between text-xs">
            <span class="font-semibold">Real Coords: All 7 Goals + Goalie Swap</span>
            <span class="font-mono text-[var(--muted-foreground)]">Click to jump</span>
          </div>
          <div id="scene-list" class="divide-y divide-[var(--border)] max-h-[300px] overflow-y-auto"></div>
        </div>

        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 space-y-1.5 text-xs">
          <div class="font-mono uppercase tracking-wider text-[11px] text-[var(--muted-foreground)]">Active On-Ice Players</div>
          <div id="roster-readout" class="space-y-1 leading-relaxed text-[11px] font-mono"></div>
        </div>

        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-[11px] text-[var(--muted-foreground)] leading-relaxed">
          <span class="font-medium text-[var(--foreground)]">Honest-absence:</span> All 7 goal origins, 122 shot attempt dots, per-period homeTeamDefendingSide, shot types, distances, jersey #s, and exact sit=0651 (6v5 extra attacker) come straight from api-web.nhle.com game 2026020582. Only non-shooting skaters' positions remain schematic (NHL PBP has event coords, not 10Hz tracking).
        </div>
      </div>
    </div>
  </div>

<script>/*__BABYLON_INLINE__*/</script>
<script>
(() => {
  if (typeof BABYLON === 'undefined') {
    document.getElementById('webgl-fallback').classList.remove('hidden');
    return;
  }

  const THEMES = {
    evening: {
      bg: '#0d1015', wood: '#3b2f23', mat: '#22201c',
      iceBg: '#e4eef4', redLine: '#c43b38', blueLine: '#2359a8',
      crease: 'rgba(65,138,205,0.28)', glass: '#ddeaf4', glassOp: 0.16,
      gold: '#d4b054', teal: '#2dd4bf',
      nyi: '#1a56a8', nyiRim: '#f08c32', nyiHex: '#3b82f6',
      nyr: '#f2efe8', nyrRim: '#1d4ed8',
      hemi: 0.72, dir: 1.05, ink: '#ece8df', muted: '#999285'
    },
    daylight: {
      bg: '#f2ede4', wood: '#cbb390', mat: '#e6dfd3',
      iceBg: '#edf4f8', redLine: '#b83230', blueLine: '#1d4f96',
      crease: 'rgba(58,128,195,0.22)', glass: '#ffffff', glassOp: 0.25,
      gold: '#b4821e', teal: '#0e716a',
      nyi: '#184f8e', nyiRim: '#d96b1f', nyiHex: '#184f8e',
      nyr: '#f6f3ed', nyrRim: '#1d4ed8',
      hemi: 0.85, dir: 0.95, ink: '#1f1e1b', muted: '#6b655a'
    }
  };

  const STATS = [
    ['Venue', 'UBS Arena (Elmont, NY)'],
    ['Shots on Goal', 'NYR 27 · NYI 30'],
    ['Hits / PP', '20–14 · 1/3 vs 0/3'],
    ['Faceoff Leader', 'J.T. Miller (57.1%)'],
    ['NYR Goalie', 'Garand (26/30 saves)'],
    ['NYI Goalies', 'Sorokin 20/22 · Varlamov 4/5'],
    ['NYR Record', '18-16-3 (39 PTS)'],
    ['NYI Record', '17-12-7 (41 PTS)']
  ];

  const SHOTS_DATA = ${JSON.stringify(shotsData)};
  const SCENES = ${JSON.stringify(scenes, null, 2)};

  const state = {
    theme: 'evening',
    time: 0.0,
    playing: true,
    loop: false,
    showNames: true,
    showShots: true,
    targetCam: null,
    rafId: null,
    timerId: null
  };

  const canvas = document.getElementById('renderCanvas');
  const stageFrame = document.getElementById('stage-frame');
  const loopBadge = document.getElementById('loop-badge');
  const scrub = document.getElementById('scrub');

  let engine;
  try {
    engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: false, stencil: true });
  } catch (e) {
    document.getElementById('webgl-fallback').classList.remove('hidden');
    return;
  }

  const scene = new BABYLON.Scene(engine);
  const c3 = hex => BABYLON.Color3.FromHexString(hex);
  const c4 = (hex, a = 1) => { const c = c3(hex); return new BABYLON.Color4(c.r, c.g, c.b, a); };
  scene.clearColor = c4(THEMES.evening.bg, 1);

  const camera = new BABYLON.ArcRotateCamera('cam', -Math.PI / 2 - 0.36, 0.96, 108, new BABYLON.Vector3(0, 1, 0), scene);
  camera.lowerRadiusLimit = 38;
  camera.upperRadiusLimit = 170;
  camera.lowerBetaLimit = 0.14;
  camera.upperBetaLimit = 1.44;
  camera.wheelPrecision = 2.0;
  camera.attachControl(canvas, true);

  const hemiLight = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
  hemiLight.intensity = THEMES.evening.hemi;
  const dirLight = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(0.45, -1, -0.55), scene);
  dirLight.position = new BABYLON.Vector3(-48, 86, 54);
  dirLight.intensity = THEMES.evening.dir;

  const shadowGen = new BABYLON.ShadowGenerator(1024, dirLight);
  shadowGen.useBlurExponentialShadowMap = true;
  shadowGen.blurKernel = 12;

  const goalLightLeft = new BABYLON.PointLight('glL', new BABYLON.Vector3(-44.5, 5.5, 0), scene);
  goalLightLeft.diffuse = new BABYLON.Color3(1, 0.2, 0.2);
  goalLightLeft.intensity = 0;
  const goalLightRight = new BABYLON.PointLight('glR', new BABYLON.Vector3(44.5, 5.5, 0), scene);
  goalLightRight.diffuse = new BABYLON.Color3(1, 0.2, 0.2);
  goalLightRight.intensity = 0;

  function roundedOutline(hx, hz, r, seg = 8) {
    const pts = [];
    const corners = [
      [hx - r, -hz + r, -Math.PI/2, 0],
      [hx - r,  hz - r, 0, Math.PI/2],
      [-hx + r, hz - r, Math.PI/2, Math.PI],
      [-hx + r,-hz + r, Math.PI, Math.PI*1.5]
    ];
    for (const [cx, cz, a0, a1] of corners) {
      for (let i = 0; i <= seg; i++) {
        const a = a0 + (a1 - a0) * (i / seg);
        pts.push(new BABYLON.Vector3(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r));
      }
    }
    return pts;
  }

  function makeIceDynamicTex(th) {
    const tex = new BABYLON.DynamicTexture('iceTex', { width: 2048, height: 1024 }, scene, true);
    const g = tex.getContext();
    const sx = x => (x + 50) / 100 * 2048;
    const sz = z => (1 - (z + 21.25) / 42.5) * 1024;
    const sr = r => r / 100 * 2048;

    g.fillStyle = th.iceBg;
    g.fillRect(0, 0, 2048, 1024);

    g.strokeStyle = 'rgba(120,145,170,0.09)';
    g.lineWidth = 1.5;
    for (let i = 0; i < 160; i++) {
      const rx = (i * 197) % 2048, ry = (i * 313) % 1024;
      g.beginPath(); g.arc(rx, ry, 25 + (i % 55), 0.2, 1.3); g.stroke();
    }

    g.fillStyle = th.redLine;
    g.fillRect(sx(0) - 9, 0, 18, 1024);
    g.fillStyle = 'rgba(255,255,255,0.6)';
    for (let y = 16; y < 1024; y += 64) g.fillRect(sx(0) - 4, y, 8, 28);

    g.fillStyle = th.blueLine;
    g.fillRect(sx(-12.5) - 9, 0, 18, 1024);
    g.fillRect(sx(12.5) - 9, 0, 18, 1024);

    g.strokeStyle = th.blueLine; g.lineWidth = 6;
    g.beginPath(); g.arc(sx(0), sz(0), sr(7.5), 0, Math.PI * 2); g.stroke();
    g.fillStyle = th.blueLine; g.beginPath(); g.arc(sx(0), sz(0), 14, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(24,79,142,0.58)';
    g.font = '800 32px ui-monospace, SFMono-Regular, monospace';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('UBS ARENA · NYI', sx(0), sz(-4.8));

    for (const gx of [-44.5, 44.5]) {
      const dir = gx < 0 ? 1 : -1;
      g.strokeStyle = th.redLine; g.lineWidth = 5;
      g.beginPath(); g.moveTo(sx(gx), 0); g.lineTo(sx(gx), 1024); g.stroke();
      g.fillStyle = th.crease; g.strokeStyle = th.blueLine; g.lineWidth = 4;
      g.beginPath();
      g.arc(sx(gx), sz(0), sr(3.2), dir === 1 ? -Math.PI/2 : Math.PI/2, dir === 1 ? Math.PI/2 : -Math.PI/2);
      g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = th.redLine; g.lineWidth = 4;
      g.beginPath(); g.moveTo(sx(gx), sz(-4.5)); g.lineTo(sx(gx - dir*5.5), sz(-7.4)); g.stroke();
      g.beginPath(); g.moveTo(sx(gx), sz(4.5)); g.lineTo(sx(gx - dir*5.5), sz(7.4)); g.stroke();
    }

    for (const [cx, cz] of [[-33.5,-11],[-33.5,11],[33.5,-11],[33.5,11]]) {
      g.strokeStyle = th.redLine; g.lineWidth = 5;
      g.beginPath(); g.arc(sx(cx), sz(cz), sr(6.8), 0, Math.PI * 2); g.stroke();
      g.fillStyle = th.redLine; g.beginPath(); g.arc(sx(cx), sz(cz), 11, 0, Math.PI * 2); g.fill();
    }
    for (const [cx, cz] of [[-15.2,-11],[-15.2,11],[15.2,-11],[15.2,11]]) {
      g.fillStyle = th.redLine; g.beginPath(); g.arc(sx(cx), sz(cz), 10, 0, Math.PI * 2); g.fill();
    }
    tex.update();
    return tex;
  }

  // Plinth + sub-slab + ice surface
  const plinthMat = new BABYLON.StandardMaterial('plinthMat', scene);
  plinthMat.diffuseColor = c3(THEMES.evening.wood);
  plinthMat.specularColor = new BABYLON.Color3(0.08, 0.08, 0.08);
  const plinth = BABYLON.MeshBuilder.CreateBox('plinth', { width: 114, height: 3.4, depth: 54 }, scene);
  plinth.position.y = -2.1; plinth.material = plinthMat; plinth.receiveShadow = true;

  const matSlabMat = new BABYLON.StandardMaterial('matSlabMat', scene);
  matSlabMat.diffuseColor = c3(THEMES.evening.mat);
  const matSlab = BABYLON.MeshBuilder.CreateBox('matSlab', { width: 106, height: 0.7, depth: 47.5 }, scene);
  matSlab.position.y = -0.4; matSlab.material = matSlabMat; matSlab.receiveShadow = true;

  const iceMat = new BABYLON.StandardMaterial('iceMat', scene);
  iceMat.diffuseTexture = makeIceDynamicTex(THEMES.evening);
  iceMat.specularColor = new BABYLON.Color3(0.28, 0.32, 0.36);
  iceMat.specularPower = 48;
  const ice = BABYLON.MeshBuilder.CreateGround('ice', { width: 100, height: 42.5 }, scene);
  ice.position.y = 0.02; ice.material = iceMat; ice.receiveShadow = true;

  // Rounded dasher boards & glass rim
  const boardMat = new BABYLON.StandardMaterial('boardMat', scene);
  boardMat.diffuseColor = c3('#f4f1ea');
  const glassMat = new BABYLON.StandardMaterial('glassMat', scene);
  glassMat.diffuseColor = c3(THEMES.evening.glass);
  glassMat.alpha = THEMES.evening.glassOp;
  glassMat.backFaceCulling = false;

  const rim = roundedOutline(50, 21.25, 8.0, 8);
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    const len = BABYLON.Vector3.Distance(a, b);
    if (len < 0.05) continue;
    const ang = -Math.atan2(b.z - a.z, b.x - a.x);
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
    const d = BABYLON.MeshBuilder.CreateBox('b'+i, { width: len + 0.08, height: 1.35, depth: 0.25 }, scene);
    d.position.set(mx, 0.68, mz); d.rotation.y = ang; d.material = boardMat;
    const gl = BABYLON.MeshBuilder.CreateBox('g'+i, { width: len + 0.06, height: 2.2, depth: 0.08 }, scene);
    gl.position.set(mx, 2.45, mz); gl.rotation.y = ang; gl.material = glassMat;
  }

  // Team benches (+Z far side) & penalty box (-Z near side)
  const bNyi = BABYLON.MeshBuilder.CreateBox('bNyi', { width: 16, height: 1.5, depth: 2.0 }, scene);
  bNyi.position.set(-16, 0.75, 22.8);
  const bNyiMat = new BABYLON.StandardMaterial('bNyiM', scene); bNyiMat.diffuseColor = c3('#184f8e'); bNyi.material = bNyiMat;
  const bNyr = BABYLON.MeshBuilder.CreateBox('bNyr', { width: 16, height: 1.5, depth: 2.0 }, scene);
  bNyr.position.set(16, 0.75, 22.8);
  const bNyrMat = new BABYLON.StandardMaterial('bNyrM', scene); bNyrMat.diffuseColor = c3('#1d4ed8'); bNyr.material = bNyrMat;
  const pBox = BABYLON.MeshBuilder.CreateBox('pBox', { width: 12, height: 1.1, depth: 1.6 }, scene);
  pBox.position.set(0, 0.55, -22.6);
  const pBoxMat = new BABYLON.StandardMaterial('pBoxM', scene); pBoxMat.diffuseColor = c3('#4b463d'); pBox.material = pBoxMat;

  // 3D Hockey Nets
  function makeNet(dir) {
    const gx = dir * 44.5, back = dir * 46.8, h = 2.4, hw = 2.2;
    const postMat = new BABYLON.StandardMaterial('postM'+dir, scene);
    postMat.diffuseColor = c3('#c83735');
    const netMat = new BABYLON.StandardMaterial('netM'+dir, scene);
    netMat.diffuseColor = c3('#f4f6f8'); netMat.alpha = 0.30; netMat.wireframe = true;

    const mkSeg = (p1, p2, r) => {
      const tube = BABYLON.MeshBuilder.CreateTube('np', { path: [new BABYLON.Vector3(...p1), new BABYLON.Vector3(...p2)], radius: r, tessellation: 8 }, scene);
      tube.material = postMat;
    };
    mkSeg([gx,0,-hw],[gx,h,-hw],0.11); mkSeg([gx,0,hw],[gx,h,hw],0.11); mkSeg([gx,h,-hw],[gx,h,hw],0.11);
    mkSeg([gx,h,-hw],[back,h,-hw],0.09); mkSeg([gx,h,hw],[back,h,hw],0.09); mkSeg([back,h,-hw],[back,h,hw],0.09);
    mkSeg([back,0,-hw],[back,h,-hw],0.09); mkSeg([back,0,hw],[back,h,hw],0.09);
    const box = BABYLON.MeshBuilder.CreateBox('nm'+dir, { width: 2.2, height: h, depth: hw * 2 }, scene);
    box.position.set(gx + dir * 1.15, h / 2, 0); box.material = netMat;
  }
  makeNet(-1); makeNet(1);

  // Dynamic Shot Map (122 real shot attempts!)
  let shotMeshes = [];
  function buildShotMap() {
    shotMeshes.forEach(m => m.dispose());
    shotMeshes = [];
    if (!state.showShots) return;
    const th = THEMES[state.theme];
    const gMat = new BABYLON.StandardMaterial('smG', scene); gMat.emissiveColor = c3(th.gold); gMat.disableLighting = true;
    const nMat = new BABYLON.StandardMaterial('smN', scene); nMat.emissiveColor = c3(th.nyiRim); nMat.alpha = 0.65; nMat.disableLighting = true;
    const rMat = new BABYLON.StandardMaterial('smR', scene); rMat.emissiveColor = c3(th.nyrRim); rMat.alpha = 0.65; rMat.disableLighting = true;
    SHOTS_DATA.forEach(([sx, sz, isNyi, isGoal, isSog]) => {
      const d = BABYLON.MeshBuilder.CreateDisc('sd', { radius: isGoal ? 0.85 : isSog ? 0.45 : 0.28, tessellation: 14 }, scene);
      d.rotation.x = Math.PI / 2;
      d.position.set(sx, isGoal ? 0.14 : 0.06, sz);
      d.material = isGoal ? gMat : (isNyi ? nMat : rMat);
      shotMeshes.push(d);
    });
  }

  // Billboard nameplate helper (high-contrast 512x112, emissiveColor=White for full brightness)
  function makeLabelPlane(text, borderHex, bgStr, textHex) {
    const tex = new BABYLON.DynamicTexture('lbl', { width: 512, height: 112 }, scene, false);
    tex.hasAlpha = true;
    const g = tex.getContext();
    g.clearRect(0, 0, 512, 112);
    g.fillStyle = bgStr;
    g.strokeStyle = borderHex;
    g.lineWidth = 8;
    g.beginPath();
    if (g.roundRect) g.roundRect(14, 12, 484, 88, 18);
    else g.rect(14, 12, 484, 88);
    g.fill();
    g.stroke();
    g.font = '800 44px ui-monospace, SFMono-Regular, monospace';
    g.fillStyle = textHex;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 256, 58);
    tex.update();
    const mat = new BABYLON.StandardMaterial('lblM', scene);
    mat.diffuseTexture = tex;
    mat.emissiveTexture = tex;
    mat.opacityTexture = tex;
    mat.diffuseColor = new BABYLON.Color3(1, 1, 1);
    mat.emissiveColor = new BABYLON.Color3(1, 1, 1);
    mat.specularColor = new BABYLON.Color3(0, 0, 0);
    mat.disableLighting = true;
    mat.backFaceCulling = false;
    const p = BABYLON.MeshBuilder.CreatePlane('lblP', { width: 12.6, height: 2.75 }, scene);
    p.material = mat;
    p.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;
    p.isPickable = false;
    p.renderingGroupId = 1;
    return p;
  }

  const puckMesh = BABYLON.MeshBuilder.CreateCylinder('puck', { diameter: 0.9, height: 0.24, tessellation: 18 }, scene);
  const puckMat = new BABYLON.StandardMaterial('puckM', scene); puckMat.diffuseColor = c3('#111111'); puckMesh.material = puckMat;
  shadowGen.addShadowCaster(puckMesh);

  let dynamicNodes = [];
  let activeEntities = [];
  let activeShotPts = [];
  let activeChainPts = [];
  let shotTube = null;
  let builtSceneId = null;

  function activeScene(t) {
    return SCENES.find(s => t >= s.t0 && t < s.t1) || SCENES[SCENES.length - 1];
  }
  function quadPoints(p0, pm, p1, n = 24) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, iu = 1 - u;
      out.push(new BABYLON.Vector3(
        iu*iu*p0[0] + 2*iu*u*pm[0] + u*u*p1[0],
        iu*iu*p0[1] + 2*iu*u*pm[1] + u*u*p1[1],
        iu*iu*p0[2] + 2*iu*u*pm[2] + u*u*p1[2]
      ));
    }
    return out;
  }

  function buildSkater(team, name, isGoalie, isActor, isPartner, th) {
    const root = new BABYLON.TransformNode('sk', scene);
    dynamicNodes.push(root);
    const isNyi = team === 'nyi';
    const hS = isGoalie ? 1.12 : 1.0;

    if (isActor || isPartner) {
      const r = BABYLON.MeshBuilder.CreateTorus('hr', { diameter: 3.4, thickness: 0.28, tessellation: 28 }, scene);
      const rm = new BABYLON.StandardMaterial('hrm', scene);
      rm.emissiveColor = c3(isActor ? th.gold : th.teal); rm.disableLighting = true;
      r.material = rm; r.position.y = 0.1; r.parent = root;
    }

    const base = BABYLON.MeshBuilder.CreateCylinder('bs', { diameterTop: 1.9, diameterBottom: 2.15, height: 0.32, tessellation: 16 }, scene);
    const bm = new BABYLON.StandardMaterial('bm', scene); bm.diffuseColor = c3(isNyi ? th.nyiRim : th.nyrRim);
    base.material = bm; base.position.y = 0.16; base.parent = root; shadowGen.addShadowCaster(base);

    const torso = BABYLON.MeshBuilder.CreateCylinder('tr', { diameterTop: isGoalie ? 1.7 : 1.24, diameterBottom: isGoalie ? 2.04 : 1.56, height: 2.35 * hS, tessellation: 16 }, scene);
    const tm = new BABYLON.StandardMaterial('tm', scene); tm.diffuseColor = c3(isNyi ? th.nyi : th.nyr);
    torso.material = tm; torso.position.y = 1.45 * hS; torso.parent = root; shadowGen.addShadowCaster(torso);

    const sh = BABYLON.MeshBuilder.CreateSphere('sh', { diameter: isGoalie ? 1.8 : 1.44, segments: 12 }, scene);
    sh.scaling.set(1.25, 0.52, 0.9); sh.material = bm; sh.position.y = 2.62 * hS; sh.parent = root;

    const helm = BABYLON.MeshBuilder.CreateSphere('hm', { diameter: 1.08, segments: 14 }, scene);
    const hm = new BABYLON.StandardMaterial('hmm', scene); hm.diffuseColor = c3(isNyi ? '#103566' : '#1c1c1e');
    helm.material = hm; helm.position.y = 3.35 * hS; helm.parent = root; shadowGen.addShadowCaster(helm);

    const stick = BABYLON.MeshBuilder.CreateBox('st', { width: isGoalie ? 0.22 : 0.12, height: 0.12, depth: isGoalie ? 2.8 : 2.5 }, scene);
    const sm = new BABYLON.StandardMaterial('stm', scene); sm.diffuseColor = c3(isGoalie ? '#d9c3a3' : '#262626');
    stick.material = sm; stick.position.set(isNyi ? 0.95 : -0.95, 0.45, -0.65);
    stick.rotation.y = isNyi ? -0.55 : 0.55; stick.parent = root;

    if (name && state.showNames) {
      const border = isActor ? '#d97706' : (isPartner ? '#0d9488' : (isNyi ? '#ea580c' : '#2563eb'));
      const el = document.createElement('div');
      el.textContent = name;
      el.style.cssText = 'position:absolute;transform:translate(-50%,-100%);padding:1px 6px;border-radius:5px;font:700 10px/1.35 ui-monospace,SFMono-Regular,monospace;white-space:nowrap;background:#ffffff;color:#0f172a;border:1.5px solid ' + border + ';box-shadow:0 1px 4px rgba(0,0,0,0.38);pointer-events:none;z-index:' + (isActor ? 30 : isPartner ? 20 : 10) + ';';
      document.getElementById('label-layer').appendChild(el);
      activeLabelItems.push({ el, node: root, yOff: 4.55 * hS });
    }
    return root;
  }

  let activeLabelItems = [];
  function updateLabels() {
    const rw = engine.getRenderWidth(), rh = engine.getRenderHeight();
    const vp = camera.viewport.toGlobal(rw, rh);
    const idMat = BABYLON.Matrix.Identity();
    const xform = scene.getTransformMatrix();
    const rect = stageFrame.getBoundingClientRect();
    const sx = rect.width / Math.max(1, rw), sy = rect.height / Math.max(1, rh);
    for (const item of activeLabelItems) {
      const pos = item.node.position;
      const proj = BABYLON.Vector3.Project(new BABYLON.Vector3(pos.x, item.yOff, pos.z), idMat, xform, vp);
      if (proj.z < 0 || proj.z > 1) {
        item.el.style.display = 'none';
      } else {
        item.el.style.display = 'block';
        item.el.style.left = (proj.x * sx).toFixed(1) + 'px';
        item.el.style.top = (proj.y * sy).toFixed(1) + 'px';
      }
    }
  }
  camera.onViewMatrixChangedObservable.add(() => { if (activeLabelItems.length) updateLabels(); });

  function rebuildForScene(sc) {
    const th = THEMES[state.theme];
    builtSceneId = sc.id;
    dynamicNodes.forEach(n => n.dispose());
    dynamicNodes = [];
    activeEntities = [];
    activeLabelItems = [];
    document.getElementById('label-layer').innerHTML = '';
    shotTube = null;

    // Faded previous goals
    SCENES.forEach(prev => {
      if (prev.t0 >= sc.t0 || prev.kind === 'note') return;
      const pts = quadPoints([prev.from[0], 0.5, prev.from[1]], [(prev.from[0]+prev.to[0])/2, 0.9 + prev.h, (prev.from[1]+prev.to[1])/2], [prev.to[0], 1.15, prev.to[1]], 18);
      const t = BABYLON.MeshBuilder.CreateTube('pt', { path: pts, radius: 0.14, tessellation: 8 }, scene);
      const m = new BABYLON.StandardMaterial('ptm', scene); m.diffuseColor = c3(prev.side === 'nyi' ? th.nyiRim : th.nyrRim); m.alpha = 0.30;
      t.material = m; dynamicNodes.push(t);
    });

    // Active teal chain
    activeChainPts = [];
    if (sc.chain.length >= 2) {
      for (let i = 0; i < sc.chain.length - 1; i++) {
        const a = sc.chain[i], b = sc.chain[i+1];
        const pts = quadPoints([a[0], 0.28, a[1]], [(a[0]+b[0])/2, 0.45, (a[1]+b[1])/2], [b[0], 0.28, b[1]], 14);
        const t = BABYLON.MeshBuilder.CreateTube('ct', { path: pts, radius: 0.20, tessellation: 8 }, scene);
        const m = new BABYLON.StandardMaterial('ctm', scene); m.emissiveColor = c3(th.teal); m.disableLighting = true;
        t.material = m; dynamicNodes.push(t);
        activeChainPts.push(...pts);
      }
    }

    // Active gold shot arc
    if (sc.kind !== 'note') {
      activeShotPts = quadPoints([sc.from[0], 0.5, sc.from[1]], [(sc.from[0]+sc.to[0])/2, 1.0 + sc.h, (sc.from[1]+sc.to[1])/2], [sc.to[0], 1.25, sc.to[1]], 24);
      shotTube = BABYLON.MeshBuilder.CreateTube('shT', { path: activeShotPts, radius: 0.30, tessellation: 10 }, scene);
      const m = new BABYLON.StandardMaterial('shTm', scene); m.emissiveColor = c3(th.gold); m.disableLighting = true;
      shotTube.material = m; shotTube.isVisible = false; dynamicNodes.push(shotTube);
    } else {
      activeShotPts = [];
    }

    // Goalies at REAL per-period ends using homeTeamDefendingSide!
    const nyiNetX = sc.defendingSide === 'right' ? 42.5 : -42.5;
    const nyrNetX = -nyiNetX;
    const gNyi = buildSkater('nyi', sc.goalieNyi, true, sc.id === 'chg', false, th);
    activeEntities.push({ node: gNyi, sx: nyiNetX, sz: 0, ex: nyiNetX, ez: sc.side === 'nyr' ? Math.max(-1.6, Math.min(1.6, sc.from[1]*0.25)) : 0 });

    if (!sc.nyrNoGoalie && sc.goalieNyr) {
      const gNyr = buildSkater('nyr', sc.goalieNyr, true, false, false, th);
      activeEntities.push({ node: gNyr, sx: nyrNetX, sz: 0, ex: nyrNetX, ez: sc.side === 'nyi' ? Math.max(-1.6, Math.min(1.6, sc.from[1]*0.25)) : 0 });
    }

    const attNetX = sc.side === 'nyi' ? nyrNetX : nyiNetX;
    const placeTeam = (team, names) => {
      const isAtt = team === sc.side;
      const zoneSign = attNetX > 0 ? 1 : -1;
      names.forEach((name, i) => {
        const isActor = isAtt && name === sc.actor;
        const isPartner = isAtt && sc.partner && name === sc.partner;
        const node = buildSkater(team, name, false, isActor, isPartner, th);
        const spreadZ = names.length === 1 ? 0 : -14 + i * (28 / (names.length - 1));
        const sx = isActor ? (sc.chain[0]?.[0] ?? sc.from[0] - zoneSign * 8)
          : isPartner ? (sc.chain[Math.max(0, sc.chain.length - 2)]?.[0] ?? sc.from[0] - zoneSign * 12)
          : (attNetX - zoneSign * (isAtt ? 18 + (i % 3) * 8 : 6 + (i % 3) * 7));
        const sz = isActor ? (sc.chain[0]?.[1] ?? sc.from[1])
          : isPartner ? (sc.chain[Math.max(0, sc.chain.length - 2)]?.[1] ?? (sc.from[1] > 0 ? sc.from[1] - 6 : sc.from[1] + 6))
          : spreadZ;
        const ex = isActor ? sc.from[0] : isPartner ? sc.from[0] - zoneSign * 6 : sx + zoneSign * (isAtt ? 5 : 2);
        const ez = isActor ? sc.from[1] : isPartner ? sc.from[1] + (sc.from[1] > 0 ? -4 : 4) : sz * 0.88;
        activeEntities.push({ node, sx: Math.max(-43, Math.min(43, sx)), sz: Math.max(-19.5, Math.min(19.5, sz)), ex: Math.max(-43, Math.min(43, ex)), ez: Math.max(-19.5, Math.min(19.5, ez)) });
      });
    };
    placeTeam('nyi', sc.nyi);
    placeTeam('nyr', sc.nyr);

    document.getElementById('roster-readout').innerHTML =
      \`<div><span class="font-bold" style="color:\${th.nyiHex}">NYI (\${sc.nyi.length}+G):</span> \${sc.nyi.join(', ')}, \${sc.goalieNyi}</div>\` +
      \`<div><span class="font-bold" style="color:\${state.theme==='evening'?'#93c5fd':'#1d4ed8'}">NYR (\${sc.nyr.length}\${sc.nyrNoGoalie?' EN':'+G'}):</span> \${sc.nyr.join(', ')}\${sc.nyrNoGoalie?' (Empty Net)':', '+sc.goalieNyr}</div>\`;
  }

  function applyTheme() {
    const th = THEMES[state.theme];
    scene.clearColor = c4(th.bg, 1);
    plinthMat.diffuseColor = c3(th.wood);
    matSlabMat.diffuseColor = c3(th.mat);
    iceMat.diffuseTexture.dispose();
    iceMat.diffuseTexture = makeIceDynamicTex(th);
    glassMat.diffuseColor = c3(th.glass); glassMat.alpha = th.glassOp;
    hemiLight.intensity = th.hemi; dirLight.intensity = th.dir;
    document.getElementById('stage-caption').style.color = th.muted;
    document.getElementById('stage-note').style.color = th.muted;
    builtSceneId = null;
    buildShotMap();
  }

  const easeIO = u => u < 0.5 ? 2*u*u : 1 - Math.pow(-2*u + 2, 2)/2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function draw() {
    const rect = stageFrame.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width)), h = Math.max(220, Math.round(rect.height));
    if (canvas.width !== w || canvas.height !== h) engine.setSize(w, h);

    const sc = activeScene(state.time);
    const u = clamp((state.time - sc.t0) / (sc.t1 - sc.t0), 0, 1);
    const ep = easeIO(clamp(u / 0.85, 0, 1));
    if (builtSceneId !== sc.id) rebuildForScene(sc);

    for (const ent of activeEntities) {
      ent.node.position.set(ent.sx + (ent.ex - ent.sx) * ep, 0, ent.sz + (ent.ez - ent.sz) * ep);
    }

    const buildShare = activeChainPts.length ? 0.52 : 0;
    const shotProg = buildShare > 0 ? clamp((u - buildShare) / (1 - buildShare), 0, 1) : u;
    const isScored = sc.kind !== 'note' && shotProg >= 0.72;

    if (sc.kind === 'note') {
      puckMesh.isVisible = false;
    } else if (shotProg > 0 && activeShotPts.length) {
      puckMesh.isVisible = true;
      if (shotTube) shotTube.isVisible = true;
      const idx = Math.min(activeShotPts.length - 1, Math.floor(shotProg * (activeShotPts.length - 1)));
      puckMesh.position.copyFrom(activeShotPts[idx]);
    } else if (activeChainPts.length) {
      puckMesh.isVisible = true;
      if (shotTube) shotTube.isVisible = false;
      const idx = Math.min(activeChainPts.length - 1, Math.floor(clamp(u / buildShare, 0, 1) * (activeChainPts.length - 1)));
      puckMesh.position.copyFrom(activeChainPts[idx]);
    }

    const targetSideX = sc.defendingSide === 'right' ? (sc.side === 'nyi' ? -44.5 : 44.5) : (sc.side === 'nyi' ? 44.5 : -44.5);
    goalLightLeft.intensity = (isScored && targetSideX < 0) ? 8 * Math.abs(Math.sin(state.time * 18)) : 0;
    goalLightRight.intensity = (isScored && targetSideX > 0) ? 8 * Math.abs(Math.sin(state.time * 18)) : 0;

    scene.render();
    updateLabels();

    const score = isScored || sc.kind === 'note' ? sc.scoreAfter : sc.scoreBefore;
    document.getElementById('score-pill').textContent = \`NYR \${score.replace('–', ' – NYI ')}\`;
    document.getElementById('clock-pill').textContent = sc.clock;
    document.getElementById('strength-pill').textContent = sc.strength;
    document.getElementById('commentary').textContent = sc.note;
    document.getElementById('time-readout').textContent = \`\${state.time.toFixed(2)}s\`;
    scrub.value = state.time.toFixed(2);
    document.getElementById('play-btn').textContent = state.playing ? 'Pause' : (state.time >= 30 ? 'Replay' : 'Play 30s');

    const th = THEMES[state.theme];
    const banner = document.getElementById('goal-banner');
    const bTxt = document.getElementById('goal-banner-text');
    bTxt.textContent = sc.banner;
    bTxt.style.background = sc.side === 'nyi' ? 'rgba(24,79,142,0.92)' : 'rgba(29,48,92,0.92)';
    bTxt.style.color = '#f7f3ea';
    bTxt.style.borderColor = sc.side === 'nyi' ? '#f08c32' : th.gold;
    banner.style.opacity = (isScored || (sc.kind === 'note' && u > 0.2 && u < 0.9)) ? '1' : '0';

    document.querySelectorAll('.scene-btn').forEach((el, i) => {
      el.style.background = SCENES[i].id === sc.id ? 'var(--accent)' : 'transparent';
    });
  }

  function setLoopBadge(running) {
    loopBadge.textContent = running ? 'PLAYING' : 'IDLE';
    loopBadge.style.borderColor = running ? THEMES[state.theme].gold : '';
    loopBadge.style.color = running ? THEMES[state.theme].gold : '';
  }
  function stopAnimation() {
    if (state.rafId != null) { cancelAnimationFrame(state.rafId); state.rafId = null; }
    if (state.timerId != null) { clearTimeout(state.timerId); state.timerId = null; }
    setLoopBadge(false);
  }
  function startLoop() {
    draw();
    if (!state.playing && !state.targetCam) { stopAnimation(); return; }
    setLoopBadge(true);
    if (state.rafId != null || state.timerId != null) return;
    let last = Date.now(), pending = false;
    const schedule = () => {
      if (pending) return; pending = true;
      let fired = false;
      const run = () => {
        if (fired) return; fired = true; pending = false;
        if (state.rafId != null) { cancelAnimationFrame(state.rafId); state.rafId = null; }
        if (state.timerId != null) { clearTimeout(state.timerId); state.timerId = null; }
        tick();
      };
      if (typeof requestAnimationFrame === 'function') state.rafId = requestAnimationFrame(run);
      state.timerId = setTimeout(run, 45);
    };
    const tick = () => {
      const now = Date.now();
      const dt = clamp((now - last) / 1000, 0.016, 0.06);
      last = now;
      let busy = false;
      if (state.playing) {
        state.time += dt;
        if (state.time >= 30.0) {
          if (state.loop) state.time = 0.0;
          else { state.time = 30.0; state.playing = false; }
        }
        if (state.playing) busy = true;
      }
      if (state.targetCam) {
        const k = 1 - Math.pow(0.001, dt);
        let moved = false;
        for (const key of ['alpha', 'beta', 'radius']) {
          const d = state.targetCam[key] - camera[key];
          if (Math.abs(d) > 0.01) { camera[key] += d * k; moved = true; }
          else camera[key] = state.targetCam[key];
        }
        const tx = state.targetCam.tx - camera.target.x;
        if (Math.abs(tx) > 0.05) { camera.target.x += tx * k; moved = true; }
        else camera.target.x = state.targetCam.tx;
        if (moved) busy = true; else state.targetCam = null;
      }
      try { draw(); } catch (e) { console.error(e); stopAnimation(); return; }
      if (busy) schedule(); else stopAnimation();
    };
    schedule();
  }

  function syncUI() {
    const th = THEMES[state.theme];
    document.querySelectorAll('[data-theme-btn]').forEach(b => {
      const on = b.dataset.themeBtn === state.theme;
      b.style.background = on ? 'var(--primary)' : 'transparent';
      b.style.color = on ? 'var(--primary-foreground)' : 'var(--muted-foreground)';
    });
    document.getElementById('labels-btn').textContent = state.showNames ? 'Names: On' : 'Names: Off';
    document.getElementById('shots-btn').textContent = state.showShots ? 'Shot Map: On' : 'Shot Map: Off';
    document.getElementById('loop-btn').textContent = state.loop ? 'Loop: On' : 'Loop: Off';
    document.getElementById('legend-bar').innerHTML =
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:#1a56a8"></span>NYI</span>\` +
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:#f2efe8;border:1px solid #1d4ed8"></span>NYR</span>\` +
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:\${th.gold}"></span>Shot / Goal</span>\` +
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:\${th.teal}"></span>Lead-in chain</span>\`;
  }

  document.getElementById('stats-grid').innerHTML = STATS.map(([k, v]) => \`<div><div class="text-[var(--muted-foreground)]">\${k}</div><div class="font-medium mt-0.5">\${v}</div></div>\`).join('');
  document.getElementById('scene-list').innerHTML = SCENES.map((s, i) => \`
    <button data-sc="\${i}" class="scene-btn w-full text-left px-3.5 py-2 flex items-center justify-between gap-2 transition hover:opacity-90">
      <div class="min-w-0">
        <div class="text-xs font-medium truncate">\${s.title}</div>
        <div class="text-[11px] font-mono text-[var(--muted-foreground)]">\${s.clock} · \${s.scoreAfter} · \${s.strength}</div>
      </div>
      <span class="text-[11px] font-mono text-[var(--muted-foreground)] shrink-0">\${s.t0.toFixed(1)}s</span>
    </button>\`).join('');
  document.querySelectorAll('.scene-btn').forEach(b => b.addEventListener('click', () => {
    const sc = SCENES[Number(b.dataset.sc)]; state.time = sc.t0; state.playing = true; syncUI(); startLoop();
  }));

  document.getElementById('play-btn').addEventListener('click', () => {
    if (state.playing) { state.playing = false; stopAnimation(); draw(); }
    else { if (state.time >= 30) state.time = 0; state.playing = true; startLoop(); }
  });
  document.getElementById('loop-btn').addEventListener('click', () => { state.loop = !state.loop; syncUI(); });
  scrub.addEventListener('input', () => { state.playing = false; state.time = Number(scrub.value); stopAnimation(); draw(); });
  document.getElementById('shots-btn').addEventListener('click', () => { state.showShots = !state.showShots; syncUI(); buildShotMap(); draw(); });
  document.getElementById('labels-btn').addEventListener('click', () => { state.showNames = !state.showNames; builtSceneId = null; syncUI(); draw(); });
  document.querySelectorAll('[data-theme-btn]').forEach(b => b.addEventListener('click', () => { state.theme = b.dataset.themeBtn; applyTheme(); syncUI(); draw(); }));
  document.querySelectorAll('.cam-btn').forEach(b => b.addEventListener('click', () => {
    const m = b.dataset.cam;
    if (m === 'full') state.targetCam = { alpha: -Math.PI/2 - 0.36, beta: 0.96, radius: 108, tx: 0 };
    else if (m === 'nyi') state.targetCam = { alpha: -Math.PI/2 - 0.25, beta: 1.05, radius: 64, tx: -28 };
    else if (m === 'nyr') state.targetCam = { alpha: -Math.PI/2 + 0.25, beta: 1.05, radius: 64, tx: 28 };
    else if (m === 'top') state.targetCam = { alpha: -Math.PI/2, beta: 0.16, radius: 102, tx: 0 };
    startLoop();
  }));
  window.addEventListener('resize', () => { engine.resize(); draw(); });

  applyTheme();
  syncUI();
  startLoop();
})();
</script>
</body>
</html>
`.replace('/*__BABYLON_INLINE__*/', () => babylonJs);

const outPath = path.join(ART, 'rangers_islanders_babylon_30s_coords.html');
fs.writeFileSync(outPath, html, 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if (scripts.length !== 2) throw new Error('Expected 2 scripts, got ' + scripts.length);
new Function(scripts[1][1]);
console.log('Built:', outPath, 'bytes:', fs.statSync(outPath).size, 'goals:', scenes.length, 'shots:', shotsData.length, 'SYNTAX OK');

import fs from 'node:fs';
import path from 'node:path';

const ART = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/b7526f82-17e1-4609-b828-aa3637c4c6fb';
const babylonJs = fs.readFileSync(path.join(ART, 'scratch/babylon4_pkg/node_modules/babylonjs/babylon.js'), 'utf8');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>FIELD Tonight — Liverpool 2–1 Tottenham (Babylon.js Whole-90 · 22 Players)</title>
  <script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>
  <style>
    * { box-sizing: border-box; }
    canvas { touch-action: none; display: block; outline: none; }
    .mono-num { font-variant-numeric: tabular-nums; }
  </style>
</head>
<body class="bg-[var(--background)] text-[var(--foreground)] antialiased p-0 m-0">
  <div class="max-w-7xl mx-auto p-3 sm:p-5 space-y-3">
    <!-- Header -->
    <div class="flex flex-wrap items-end justify-between gap-3 pb-2.5 border-b border-[var(--border)]">
      <div>
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs font-mono tracking-wider uppercase text-[var(--muted-foreground)]">Premier League GW16 · Anfield · 19 Dec 2026 · Babylon.js WebGL 3D · 22 Players</span>
          <span class="text-xs font-mono px-1.5 py-0.5 rounded border border-amber-500/40 text-amber-600 dark:text-amber-400">FT · 2–1</span>
          <span id="loop-badge" class="text-xs font-mono px-1.5 py-0.5 rounded border border-[var(--border)] text-[var(--muted-foreground)]">IDLE</span>
        </div>
        <h1 class="text-lg sm:text-xl font-semibold tracking-tight mt-0.5">Liverpool 2–1 Tottenham Hotspur (Babylon.js)</h1>
      </div>

      <div class="flex flex-wrap items-center gap-2 text-xs">
        <div class="flex items-center gap-1 p-1 rounded-lg bg-[var(--card)] border border-[var(--border)]">
          <button data-mode="composite" class="mode-btn px-2.5 py-1 rounded font-medium transition">Composite</button>
          <button data-mode="timeline" class="mode-btn px-2.5 py-1 rounded font-medium transition">Timeline</button>
        </div>
        <div class="flex items-center gap-1 p-1 rounded-lg bg-[var(--card)] border border-[var(--border)]">
          <button data-theme-btn="evening" class="px-2 py-1 rounded font-medium transition">Arena Night</button>
          <button data-theme-btn="daylight" class="px-2 py-1 rounded font-medium transition">Daylight</button>
        </div>
      </div>
    </div>

    <!-- Main Split -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
      <div class="lg:col-span-8 rounded-xl border border-[var(--border)] overflow-hidden bg-[var(--card)]">
        <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-[var(--border)] text-xs">
          <div class="flex items-center gap-2 min-w-0">
            <span id="score-pill" class="font-mono font-semibold px-2 py-0.5 rounded border border-[var(--border)] shrink-0">FT · 2–1</span>
            <span id="clock-pill" class="font-mono text-[var(--muted-foreground)] shrink-0">0'–90+6'</span>
            <span id="stage-subtitle" class="font-medium truncate hidden sm:inline">LIV (→ The Kop) · TOT (← Anfield Rd)</span>
          </div>
          <div class="flex flex-wrap items-center gap-1">
            <button data-cam="full" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">Full</button>
            <button data-cam="left" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">← Anfield Rd</button>
            <button data-cam="right" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">The Kop →</button>
            <button data-cam="top" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">Top</button>
            <button id="details-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition ml-0.5">Details: On</button>
            <button id="labels-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Names: On</button>
          </div>
        </div>

        <div id="stage-frame" class="relative w-full overflow-hidden" style="aspect-ratio: 16 / 10; min-height: 380px;">
          <canvas id="renderCanvas" class="w-full h-full cursor-grab active:cursor-grabbing"></canvas>
          <div id="label-layer" class="pointer-events-none absolute inset-0 overflow-hidden"></div>
          <div id="goal-banner" class="pointer-events-none absolute inset-x-0 top-5 flex justify-center opacity-0 transition-opacity duration-150">
            <div id="goal-banner-text" class="px-4 py-1.5 rounded-md font-mono text-xs sm:text-sm font-bold tracking-wider border shadow-md"></div>
          </div>
          <div id="webgl-fallback" class="hidden absolute inset-0 flex items-center justify-center p-6 text-center text-xs font-mono text-[var(--muted-foreground)]">WebGL unavailable in this preview context.</div>
          <div id="stage-caption" class="pointer-events-none absolute left-3 bottom-2 text-[11px] font-mono opacity-80">Drag to orbit · Wheel to zoom · Babylon.js 4.2 WebGL 3D · 22 players</div>
          <div id="stage-note" class="pointer-events-none absolute right-3 bottom-2 text-[11px] font-mono opacity-80">Verified events · Schematic pitch XY</div>
        </div>

        <!-- 90' Interactive Strip -->
        <div class="px-3.5 py-3 border-t border-[var(--border)] space-y-2 text-xs">
          <div class="flex items-center gap-2.5">
            <button id="play-btn" class="px-3 py-1.5 rounded border border-[var(--border)] font-mono font-semibold shrink-0 hover:opacity-90 transition min-w-[78px]">Play 90'</button>
            <div class="relative flex-1 pt-3 pb-1 min-w-0">
              <div class="h-1.5 w-full rounded-full bg-[var(--border)] relative">
                <div id="timeline-fill" class="h-full rounded-full transition-all duration-100" style="width:100%"></div>
              </div>
              <div id="timeline-pins" class="absolute inset-x-0 top-0 h-5"></div>
              <div class="flex justify-between text-[10px] font-mono text-[var(--muted-foreground)] mt-1">
                <span>0'</span><span>HT 45'</span><span>55' Maddison</span><span>83' Gakpo</span><span>90'+</span>
              </div>
            </div>
            <span id="minute-readout" class="font-mono mono-num font-semibold w-12 text-right shrink-0">FT</span>
          </div>
          <div id="commentary" class="text-[var(--muted-foreground)] leading-relaxed min-h-[2rem]"></div>
        </div>

        <div id="legend-bar" class="px-3.5 py-1.5 border-t border-[var(--border)] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-[var(--muted-foreground)]"></div>
      </div>

      <!-- Context Sidebar -->
      <div class="lg:col-span-4 space-y-3">
        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5 space-y-2">
          <div class="text-xs font-mono uppercase tracking-wider text-[var(--muted-foreground)]">Match Context</div>
          <div id="stats-grid" class="grid grid-cols-2 gap-2 text-xs"></div>
        </div>

        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          <div class="px-3.5 py-2 border-b border-[var(--border)] flex items-center justify-between text-xs">
            <span class="font-semibold">Key Moments (90'+)</span>
            <span class="font-mono text-[var(--muted-foreground)]">10 events</span>
          </div>
          <div id="event-list" class="divide-y divide-[var(--border)] max-h-[340px] overflow-y-auto"></div>
        </div>

        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-[11px] text-[var(--muted-foreground)] leading-relaxed">
          <span class="font-medium text-[var(--foreground)]">Honest-absence:</span> Minutes, scorers, assists, VAR check (56'), bookings, and shots/possession come from Dec 19, 2026 match reports (Guardian, Sky Sports, Premier League, NBC, Sporting Life, Footi). Exact XY positions, off-ball runs, and flight heights are schematic reconstructions.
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
      turfA: '#26422b', turfB: '#213a26', line: 'rgba(238,234,225,0.68)',
      gold: '#d4b054', teal: '#2dd4bf', caution: '#fbbf24', quiet: '#857f73',
      liv: '#b83f3d', livRim: '#6d2322', tot: '#ebe7de', totRim: '#1e3a5f',
      keeper: '#5f6468', keeperRim: '#f59e0b',
      hemi: 0.72, dir: 1.05, ink: '#ece8df', muted: '#999285'
    },
    daylight: {
      bg: '#f2ede4', wood: '#cbb390', mat: '#e6dfd3',
      turfA: '#648f5c', turfB: '#5c8555', line: 'rgba(255,253,248,0.88)',
      gold: '#b4821e', teal: '#0e716a', caution: '#a54c08', quiet: '#7d776c',
      liv: '#9e3a38', livRim: '#6d2322', tot: '#f4f1ea', totRim: '#1e3a5f',
      keeper: '#363b38', keeperRim: '#a54c08',
      hemi: 0.85, dir: 0.95, ink: '#1f1e1b', muted: '#6b655a'
    }
  };

  // Base 4-2-3-1 normalized shape (attacking RIGHT +X; mirrored for TOT attacking LEFT -X)
  const BASE_SHAPE = [
    { role: 'GK',  x: -46.8, z: 0.0,   isGK: true },
    { role: 'LB',  x: -26.0, z: -18.5, line: 'back' },
    { role: 'LCB', x: -30.0, z: -6.5,  line: 'back' },
    { role: 'RCB', x: -30.0, z: 6.5,   line: 'back' },
    { role: 'RB',  x: -26.0, z: 18.5,  line: 'back' },
    { role: 'DM1', x: -11.0, z: -5.5 },
    { role: 'DM2', x: -11.0, z: 5.5 },
    { role: 'LW',  x: 4.0,   z: -19.0 },
    { role: 'AM',  x: 2.0,   z: 0.0 },
    { role: 'RW',  x: 4.0,   z: 19.0 },
    { role: 'ST',  x: 16.0,  z: 0.0 }
  ];

  const MATCH = {
    home: { short: 'LIV', name: 'Liverpool', names: ['Alisson','Kerkez','Araújo','Jacquet','Szoboszlai','Mac Allister','Nyoni','Gakpo','Wirtz','Barcola','Isak'] },
    away: { short: 'TOT', name: 'Tottenham', names: ['Kinský','Robertson','van de Ven','van Hecke','Porro','Tonali','Fernandes','Tel','Maddison','Kudus','Solanke'] },
    stats: [
      ['Venue', 'Anfield (GW16)'],
      ['Full Time', '2–1 (HT 1–0)'],
      ['Possession', 'LIV 48% · TOT 52%'],
      ['Shots (SoT)', '21 (7) · 18 (7)'],
      ['Bookings', '7 yellow cards'],
      ['Context', 'Disputed pen. call late']
    ],
    maxMin: 96,
    events: [
      { id: 'lt1', min: 1, label: "1'", score: '0–0', kind: 'chance', side: 'away', title: 'Solanke skims wide', note: "1' — Solanke beats Alisson through the legs, but the shot skims off the outside of the post.",
        from: [-36, 4], to: [-50, -5.2], h: 0.7, chain: [[-22, 6], [-36, 4]], actor: 'Solanke', defName: 'Alisson', focusZ: 0 },
      { id: 'lt2', min: 30, label: "30'", score: '0–0', kind: 'chance', side: 'away', title: 'Tel rising effort saved', note: "30' — Following Robertson's corner, Tel aims a rising shot toward top-right; Alisson holds.",
        from: [-32, -8], to: [-48.6, 2.2], h: 2.2, chain: [[-49, -32], [-32, -8]], actor: 'Tel', defName: 'Alisson', focusZ: -6, setPiece: true },
      { id: 'lt3', min: 37, label: "37'", score: '1–0', kind: 'goal', side: 'home', title: 'Gakpo 1–0 (Wirtz)', note: "37' — GOAL (1–0): Mac Allister & Wirtz press Fernandes near halfway; Wirtz feeds Gakpo, who slaloms past van de Ven & slots through Kinský.",
        from: [37, -6], to: [50, 0.2], h: 0.9, chain: [[6, 5], [14, -4], [24, -14], [37, -6]], actor: 'Gakpo', partner: 'Wirtz', defName: 'van de Ven', focusZ: -6 },
      { id: 'lt4', min: 50, label: "50'", score: '1–0', kind: 'chance', side: 'away', title: 'Kudus shot parried', note: "50' — Kudus cuts in down the right and whips toward the bottom corner; Alisson parries wide.",
        from: [-33, -15], to: [-48.8, -3.5], h: 1.0, chain: [[-22, -18], [-33, -15]], actor: 'Kudus', defName: 'Alisson', focusZ: -12 },
      { id: 'lt5', min: 53, label: "53'", score: '1–0', kind: 'chance', side: 'away', title: 'Tel forces full-length save', note: "53' — Tel curls toward the top-left corner; Alisson tips around the post for a corner.",
        from: [-30, 10], to: [-48.8, 3.8], h: 2.6, chain: [[-18, 12], [-30, 10]], actor: 'Tel', defName: 'Alisson', focusZ: 8 },
      { id: 'lt6', min: 55, label: "55'", score: '1–1', kind: 'goal', side: 'away', title: 'Maddison 1–1 (Kudus)', note: "55' — GOAL (1–1): After Liverpool clear the 54' corner (unreported regain '?'), Maddison drives inside-right, plays 1–2 with Kudus, beats Jacquet & dinks Alisson (VAR confirmed 56').",
        from: [-44.8, -6.4], to: [-50, 1.4], h: 2.55,
        chain: [[-2, -3], [-6.5, -5.5], [-28, -11.5], [-39.5, -15.5], [-40.5, -8.0], [-44.8, -6.4]],
        leadIn: { corner: [-49, 32, -42, 2], clear: [-42, 2, -2, -3], gap: [-2, -3] },
        actor: 'Maddison', partner: 'Kudus', defName: 'Jacquet', focusZ: -8 },
      { id: 'lt7', min: 58, label: "58'", score: '1–1', kind: 'chance', side: 'home', title: 'Isak snap shot denied', note: "58' — Wirtz heads through for Isak; Kinský makes a sharp reaction save inside the box.",
        from: [38, 3], to: [48.5, -1.0], h: 1.0, chain: [[31, -2], [38, 3]], actor: 'Isak', partner: 'Wirtz', defName: 'Kinský', focusZ: 2 },
      { id: 'lt8', min: 83, label: "83'", score: '2–1', kind: 'goal', side: 'home', title: 'Gakpo 2–1 (Barcola)', note: "83' — GOAL (2–1): Barcola combines with Frimpong on the right and whips a pinpoint cross to the back post for Gakpo to head past Kinský.",
        from: [44, -3.5], to: [50, -2.5], h: 1.6, chain: [[22, 16], [41, 20], [44, -3.5]], actor: 'Gakpo', partner: 'Barcola', defName: 'Kinský', focusZ: 2 },
      { id: 'lt9', min: 86, label: "86'", score: '2–1', kind: 'chance', side: 'away', title: 'Gakpo clears off line', note: "86' — From Porro's corner, Marmoush fires through a crowd; Gakpo blocks it on the goal line.",
        from: [-36, 2], to: [-49.2, 0.5], h: 0.9, chain: [[-49, 32], [-36, 2]], actor: 'Marmoush', defName: 'Gakpo', focusZ: 0, setPiece: true },
      { id: 'lt10', min: 87, label: "87'", score: '2–1', kind: 'chance', side: 'away', title: 'Solanke skies over', note: "87' — Tonali races down the right and pulls back for Solanke on the penalty spot; fired over the bar.",
        from: [-39, 0], to: [-50, 1.0], h: 5.5, chain: [[-26, -18], [-44, -14], [-39, 0]], actor: 'Solanke', defName: 'Alisson', focusZ: -4 }
    ]
  };

  const state = {
    theme: 'evening',
    mode: 'composite',
    showDetails: true,
    showNames: true,
    activeEventId: 'lt6',
    playIdx: 5,
    eventT: 1,
    playing: false,
    targetCam: null,
    rafId: null,
    timerId: null
  };

  const canvas = document.getElementById('renderCanvas');
  const stageFrame = document.getElementById('stage-frame');
  const loopBadge = document.getElementById('loop-badge');
  const labelLayer = document.getElementById('label-layer');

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

  const camera = new BABYLON.ArcRotateCamera('cam', -Math.PI/2 - 0.35, 0.94, 118, new BABYLON.Vector3(0, 1, 0), scene);
  camera.lowerRadiusLimit = 40;
  camera.upperRadiusLimit = 185;
  camera.lowerBetaLimit = 0.14;
  camera.upperBetaLimit = 1.44;
  camera.wheelPrecision = 2.0;
  camera.attachControl(canvas, true);

  const hemiLight = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
  const dirLight = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(0.45, -1, -0.55), scene);
  dirLight.position = new BABYLON.Vector3(-48, 86, 54);
  const shadowGen = new BABYLON.ShadowGenerator(1024, dirLight);
  shadowGen.useBlurExponentialShadowMap = true;
  shadowGen.blurKernel = 12;

  const goalLightLeft = new BABYLON.PointLight('glL', new BABYLON.Vector3(-50, 5.5, 0), scene);
  goalLightLeft.diffuse = new BABYLON.Color3(1, 0.72, 0.25); goalLightLeft.intensity = 0;
  const goalLightRight = new BABYLON.PointLight('glR', new BABYLON.Vector3(50, 5.5, 0), scene);
  goalLightRight.diffuse = new BABYLON.Color3(1, 0.72, 0.25); goalLightRight.intensity = 0;

  // 2048x1024 DynamicTexture Anfield Pitch
  function makePitchTex(th) {
    const tex = new BABYLON.DynamicTexture('pitchTex', { width: 2048, height: 1024 }, scene, true);
    const g = tex.getContext();
    const sx = x => (x + 50) / 100 * 2048;
    const sz = z => (1 - (z + 34) / 68) * 1024;
    const sr = r => r / 100 * 2048;

    for (let i = 0; i < 10; i++) {
      g.fillStyle = i % 2 === 0 ? th.turfA : th.turfB;
      g.fillRect(i * (2048 / 10), 0, 2048 / 10 + 1, 1024);
    }

    g.strokeStyle = th.line; g.lineWidth = 6;
    g.strokeRect(4, 4, 2040, 1016);
    // Halfway line & circle
    g.beginPath(); g.moveTo(sx(0), 0); g.lineTo(sx(0), 1024); g.stroke();
    g.beginPath(); g.arc(sx(0), sz(0), sr(9.15), 0, Math.PI * 2); g.stroke();
    g.fillStyle = th.line; g.beginPath(); g.arc(sx(0), sz(0), 10, 0, Math.PI * 2); g.fill();

    // Pitch thirds (subtle dashed)
    g.save(); g.setLineDash([14, 18]); g.globalAlpha = 0.28; g.lineWidth = 3;
    g.beginPath(); g.moveTo(sx(-16.7), 0); g.lineTo(sx(-16.7), 1024); g.stroke();
    g.beginPath(); g.moveTo(sx(16.7), 0); g.lineTo(sx(16.7), 1024); g.stroke();
    g.restore();

    // Penalty & 6-yd boxes + spots + arcs
    for (const dir of [-1, 1]) {
      const gx = dir * 50;
      g.strokeStyle = th.line; g.lineWidth = 6;
      const x18 = Math.min(sx(gx), sx(gx - dir * 16.5));
      g.strokeRect(x18, sz(20.16), Math.abs(sx(gx) - sx(gx - dir * 16.5)), Math.abs(sz(-20.16) - sz(20.16)));
      const x6 = Math.min(sx(gx), sx(gx - dir * 5.5));
      g.strokeRect(x6, sz(9.16), Math.abs(sx(gx) - sx(gx - dir * 5.5)), Math.abs(sz(-9.16) - sz(9.16)));
      g.fillStyle = th.line;
      g.beginPath(); g.arc(sx(gx - dir * 11), sz(0), 8, 0, Math.PI * 2); g.fill();
      g.beginPath();
      const a0 = dir === 1 ? Math.PI - 0.65 : -0.65;
      g.arc(sx(gx - dir * 11), sz(0), sr(9.15), a0, a0 + 1.3); g.stroke();
    }

    // End labels
    g.font = '800 30px ui-monospace, SFMono-Regular, monospace';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = state.theme === 'evening' ? 'rgba(238,234,225,0.45)' : 'rgba(255,253,248,0.68)';
    g.fillText('← ANFIELD RD (TOT)', sx(-38), sz(-29.5));
    g.fillText('THE KOP (LIV) →', sx(38), sz(-29.5));

    tex.update();
    return tex;
  }

  // Plinth + bevel + pitch
  const plinthMat = new BABYLON.StandardMaterial('plinthM', scene);
  plinthMat.specularColor = new BABYLON.Color3(0.06, 0.06, 0.06);
  const plinth = BABYLON.MeshBuilder.CreateBox('plinth', { width: 114, height: 3.4, depth: 80 }, scene);
  plinth.position.y = -2.1; plinth.material = plinthMat; plinth.receiveShadow = true;

  const matSlabMat = new BABYLON.StandardMaterial('matM', scene);
  const matSlab = BABYLON.MeshBuilder.CreateBox('matSlab', { width: 108, height: 0.7, depth: 74 }, scene);
  matSlab.position.y = -0.4; matSlab.material = matSlabMat; matSlab.receiveShadow = true;

  const pitchMat = new BABYLON.StandardMaterial('pitchM', scene);
  pitchMat.specularColor = new BABYLON.Color3(0.04, 0.04, 0.04);
  const pitch = BABYLON.MeshBuilder.CreateGround('pitch', { width: 100, height: 68 }, scene);
  pitch.position.y = 0.02; pitch.material = pitchMat; pitch.receiveShadow = true;

  // Goals, corner flags, dugouts
  function makeGoal(dir) {
    const gx = dir * 50, back = dir * 52.8, h = 3.2, hw = 4.2;
    const postMat = new BABYLON.StandardMaterial('gp'+dir, scene); postMat.diffuseColor = c3('#f5f3ee');
    const netMat = new BABYLON.StandardMaterial('gn'+dir, scene); netMat.diffuseColor = c3('#f5f3ee'); netMat.alpha = 0.28; netMat.wireframe = true;
    const seg = (p1, p2, r) => {
      const t = BABYLON.MeshBuilder.CreateTube('gt', { path: [new BABYLON.Vector3(...p1), new BABYLON.Vector3(...p2)], radius: r, tessellation: 8 }, scene);
      t.material = postMat;
    };
    seg([gx,0,-hw],[gx,h,-hw],0.16); seg([gx,0,hw],[gx,h,hw],0.16); seg([gx,h,-hw],[gx,h,hw],0.16);
    seg([gx,h,-hw],[back,h,-hw],0.10); seg([gx,h,hw],[back,h,hw],0.10); seg([back,h,-hw],[back,h,hw],0.10);
    seg([back,0,-hw],[back,h,-hw],0.10); seg([back,0,hw],[back,h,hw],0.10);
    const box = BABYLON.MeshBuilder.CreateBox('net'+dir, { width: 2.8, height: h, depth: hw * 2 }, scene);
    box.position.set(gx + dir * 1.4, h/2, 0); box.material = netMat;
  }
  makeGoal(-1); makeGoal(1);

  const detailNodes = [];
  function buildDetails() {
    detailNodes.forEach(n => n.dispose()); detailNodes.length = 0;
    if (!state.showDetails) return;
    // 4 Corner flags
    const poleMat = new BABYLON.StandardMaterial('fp', scene); poleMat.diffuseColor = c3('#f4f1ea');
    const flagMat = new BABYLON.StandardMaterial('ff', scene); flagMat.diffuseColor = c3('#e15726'); flagMat.backFaceCulling = false;
    for (const [cx, cz] of [[-50,-34],[50,-34],[50,34],[-50,34]]) {
      const p = BABYLON.MeshBuilder.CreateCylinder('flP', { diameter: 0.16, height: 2.8, tessellation: 8 }, scene);
      p.position.set(cx, 1.4, cz); p.material = poleMat; detailNodes.push(p);
      const f = BABYLON.MeshBuilder.CreatePlane('flF', { width: 1.4, height: 0.9 }, scene);
      f.position.set(cx + (cx > 0 ? -0.7 : 0.7), 2.3, cz); f.material = flagMat; detailNodes.push(f);
    }
    // Far-side dugouts (+Z)
    for (const [bx, col] of [[-18, '#1e3a5f'], [18, '#6d2322']]) {
      const d = BABYLON.MeshBuilder.CreateBox('dug', { width: 10.5, height: 1.4, depth: 1.6 }, scene);
      const m = new BABYLON.StandardMaterial('dugM', scene); m.diffuseColor = c3(col);
      d.position.set(bx, 0.7, 35.8); d.material = m; detailNodes.push(d);
    }
  }

  const ballMesh = BABYLON.MeshBuilder.CreateSphere('ball', { diameter: 0.95, segments: 16 }, scene);
  const ballMat = new BABYLON.StandardMaterial('ballM', scene); ballMat.diffuseColor = c3('#fffdf8'); ballMat.emissiveColor = c3('#333322'); ballMesh.material = ballMat;
  shadowGen.addShadowCaster(ballMesh);

  let dynamicNodes = [];
  let activeEntities = [];
  let activeLabelItems = [];
  let activeChainPts = [];
  let activeShotPts = [];
  let shotTube = null;
  let builtKey = null;

  const easeIO = u => u < 0.5 ? 2*u*u : 1 - Math.pow(-2*u + 2, 2)/2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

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

  function buildPlayer(side, name, isGK, isActor, isPartner, isDef, th) {
    const root = new BABYLON.TransformNode('pl', scene);
    dynamicNodes.push(root);
    const isHome = side === 'home';
    const hS = isGK ? 1.1 : 1.0;

    if (isActor || isPartner) {
      const r = BABYLON.MeshBuilder.CreateTorus('hr', { diameter: 3.6, thickness: 0.28, tessellation: 28 }, scene);
      const rm = new BABYLON.StandardMaterial('hrm', scene);
      rm.emissiveColor = c3(isActor ? th.gold : th.teal); rm.disableLighting = true;
      r.material = rm; r.position.y = 0.1; r.parent = root;
    }

    const base = BABYLON.MeshBuilder.CreateCylinder('bs', { diameterTop: 1.9, diameterBottom: 2.1, height: 0.34, tessellation: 14 }, scene);
    const bm = new BABYLON.StandardMaterial('bm', scene);
    bm.diffuseColor = c3(isGK ? th.keeperRim : (isHome ? th.livRim : th.totRim));
    base.material = bm; base.position.y = 0.17; base.parent = root; shadowGen.addShadowCaster(base);

    const bodyCol = isGK ? th.keeper : (isHome ? th.liv : th.tot);
    const torso = BABYLON.MeshBuilder.CreateCylinder('tr', { diameterTop: 1.5, diameterBottom: 1.15, height: 2.35 * hS, tessellation: 14 }, scene);
    const tm = new BABYLON.StandardMaterial('tm', scene); tm.diffuseColor = c3(bodyCol);
    torso.material = tm; torso.position.y = 1.5 * hS; torso.parent = root; shadowGen.addShadowCaster(torso);

    const head = BABYLON.MeshBuilder.CreateSphere('hd', { diameter: 1.08, segments: 12 }, scene);
    head.material = tm; head.position.y = 3.25 * hS; head.parent = root; shadowGen.addShadowCaster(head);

    const showLabel = state.showNames && (isActor || isPartner || isDef || isGK);
    if (showLabel && name) {
      const border = isActor ? '#d97706' : (isPartner ? '#0d9488' : (isHome ? '#b83f3d' : '#1e3a5f'));
      const el = document.createElement('div');
      el.textContent = name;
      el.style.cssText = 'position:absolute;transform:translate(-50%,-100%);padding:1px 6px;border-radius:5px;font:700 10px/1.35 ui-monospace,SFMono-Regular,monospace;white-space:nowrap;background:#ffffff;color:#0f172a;border:1.5px solid ' + border + ';box-shadow:0 1px 4px rgba(0,0,0,0.38);pointer-events:none;z-index:' + (isActor ? 30 : isPartner ? 20 : 10) + ';';
      labelLayer.appendChild(el);
      activeLabelItems.push({ el, node: root, yOff: 4.55 * hS });
    }
    return root;
  }

  function rebuildForEvent(ev, idx) {
    const th = THEMES[state.theme];
    builtKey = \`\${ev.id}-\${state.mode}-\${state.theme}-\${state.showNames}-\${state.showDetails}\`;
    dynamicNodes.forEach(n => n.dispose());
    dynamicNodes = [];
    activeEntities = [];
    activeLabelItems = [];
    labelLayer.innerHTML = '';
    shotTube = null;

    // Background composite/timeline arcs
    MATCH.events.forEach((other, oi) => {
      if (other.id === ev.id) return;
      if (state.mode === 'timeline' && oi > idx) return;
      const isGoal = other.kind === 'goal';
      const pts = quadPoints([other.from[0], 0.4, -other.from[1]], [(other.from[0]+other.to[0])/2, 0.8 + other.h, -(other.from[1]+other.to[1])/2], [other.to[0], 1.2, -other.to[1]], 18);
      const t = BABYLON.MeshBuilder.CreateTube('bgT', { path: pts, radius: isGoal ? 0.22 : 0.11, tessellation: 8 }, scene);
      const m = new BABYLON.StandardMaterial('bgTm', scene);
      m.diffuseColor = c3(isGoal ? (other.side === 'home' ? th.liv : th.totRim) : th.quiet);
      m.alpha = state.mode === 'composite' ? (isGoal ? 0.55 : 0.20) : 0.26;
      t.material = m; dynamicNodes.push(t);
    });

    // Maddison 55' lead-in context (corner + clearance + '?' regain)
    if (ev.leadIn) {
      const li = ev.leadIn;
      const cPts = quadPoints([li.corner[0], 0.25, -li.corner[1]], [(li.corner[0]+li.corner[2])/2, 4.5, -(li.corner[1]+li.corner[3])/2], [li.corner[2], 0.25, -li.corner[3]], 18);
      const ct = BABYLON.MeshBuilder.CreateTube('liC', { path: cPts, radius: 0.14, tessellation: 8 }, scene);
      const cm = new BABYLON.StandardMaterial('liCm', scene); cm.diffuseColor = c3(th.quiet); cm.alpha = 0.6; ct.material = cm; dynamicNodes.push(ct);
      const clPts = quadPoints([li.clear[0], 0.25, -li.clear[1]], [(li.clear[0]+li.clear[2])/2, 5.2, -(li.clear[1]+li.clear[3])/2], [li.clear[2], 0.25, -li.clear[3]], 18);
      const clt = BABYLON.MeshBuilder.CreateTube('liCl', { path: clPts, radius: 0.15, tessellation: 8 }, scene);
      const clm = new BABYLON.StandardMaterial('liClm', scene); clm.diffuseColor = c3(th.liv); clm.alpha = 0.65; clt.material = clm; dynamicNodes.push(clt);
      const qr = BABYLON.MeshBuilder.CreateTorus('qR', { diameter: 4.4, thickness: 0.30, tessellation: 24 }, scene);
      const qm = new BABYLON.StandardMaterial('qRm', scene); qm.emissiveColor = c3(th.caution); qm.disableLighting = true;
      qr.material = qm; qr.position.set(li.gap[0], 0.14, -li.gap[1]); dynamicNodes.push(qr);
      if (state.showNames) {
        const el = document.createElement('div');
        el.textContent = '? unreported regain';
        el.style.cssText = 'position:absolute;transform:translate(-50%,-100%);padding:1px 6px;border-radius:5px;font:700 9.5px/1.35 ui-monospace,SFMono-Regular,monospace;white-space:nowrap;background:#fef3c7;color:#92400e;border:1.5px solid #d97706;pointer-events:none;z-index:25;';
        labelLayer.appendChild(el);
        activeLabelItems.push({ el, node: qr, yOff: 1.5 });
      }
    }

    // Active teal chain
    activeChainPts = [];
    if (ev.chain && ev.chain.length >= 2) {
      for (let i = 0; i < ev.chain.length - 1; i++) {
        const a = ev.chain[i], b = ev.chain[i+1];
        const pts = quadPoints([a[0], 0.28, -a[1]], [(a[0]+b[0])/2, 0.52, -(a[1]+b[1])/2], [b[0], 0.28, -b[1]], 14);
        const t = BABYLON.MeshBuilder.CreateTube('chT', { path: pts, radius: 0.22, tessellation: 8 }, scene);
        const m = new BABYLON.StandardMaterial('chTm', scene); m.emissiveColor = c3(th.teal); m.disableLighting = true;
        t.material = m; dynamicNodes.push(t);
        activeChainPts.push(...pts);
      }
    }

    // Active shot arc
    const isGoal = ev.kind === 'goal';
    activeShotPts = quadPoints([ev.from[0], 0.45, -ev.from[1]], [(ev.from[0]+ev.to[0])/2, 0.9 + ev.h, -(ev.from[1]+ev.to[1])/2], [ev.to[0], isGoal ? 1.4 : 1.15, -ev.to[1]], 24);
    shotTube = BABYLON.MeshBuilder.CreateTube('shT', { path: activeShotPts, radius: isGoal ? 0.34 : 0.20, tessellation: 10 }, scene);
    const sm = new BABYLON.StandardMaterial('shTm', scene);
    sm.emissiveColor = c3(isGoal ? th.gold : th.quiet); sm.disableLighting = true;
    shotTube.material = sm; shotTube.isVisible = false; dynamicNodes.push(shotTube);

    // Derive ALL 22 players + live defending back-four line
    const attDir = ev.side === 'home' ? 1 : -1;
    const focusZ = ev.focusZ || ev.from[1] * 0.5;
    const pushAmt = ev.setPiece ? 26 : 20;
    const clampX = x => Math.max(-47.5, Math.min(47.5, x));
    const clampZ = z => Math.max(-31.5, Math.min(31.5, z));
    const defBackNodes = [];

    for (const side of ['home', 'away']) {
      const dir = side === 'home' ? 1 : -1;
      const isAtt = side === ev.side;
      const team = MATCH[side];
      BASE_SHAPE.forEach((slot, idx) => {
        const name = team.names[idx] || '';
        let sx = slot.x * dir, sz = slot.z * (dir === 1 ? 1 : -1);
        let ex = sx, ez = sz;
        if (slot.isGK) {
          if (isAtt) ex = sx + dir * 4.5;
          else { ex = clampX(sx - dir * 1.4); ez = clampZ(ev.from[1] * 0.22); }
        } else {
          const shiftX = isAtt ? (attDir * (slot.role === 'ST' ? pushAmt + 6 : slot.line === 'back' ? pushAmt * 0.55 : pushAmt * 0.85))
                               : (attDir * (slot.line === 'back' ? 14 : 18));
          sx = clampX(sx + shiftX * 0.45); ex = clampX(sx + shiftX * 0.55);
          const pullZ = (focusZ - sz) * (isAtt ? 0.22 : 0.30);
          sz = clampZ(sz + pullZ * 0.35); ez = clampZ(sz + pullZ * 0.65);

          if (isAtt && ev.actor && name === ev.actor && ev.chain && ev.chain.length >= 2) {
            sx = ev.chain[0][0]; sz = ev.chain[0][1]; ex = ev.from[0]; ez = ev.from[1];
          } else if (isAtt && ev.partner && name === ev.partner && ev.chain && ev.chain.length >= 2) {
            const pi = Math.max(0, ev.chain.length - 2);
            sx = clampX(ev.chain[pi][0] - attDir * 5); sz = clampZ(ev.chain[pi][1] + (ev.chain[pi][1] > 0 ? 3.5 : -3.5));
            ex = ev.chain[pi][0]; ez = ev.chain[pi][1];
          } else if (!isAtt && ev.defName && name === ev.defName && !slot.isGK) {
            ex = clampX(ev.from[0] + attDir * 1.6); ez = clampZ(ev.from[1] + (ev.from[1] > 0 ? -1.4 : 1.4));
            sx = clampX(ex - attDir * 4.2); sz = clampZ(ez + (ev.from[1] > 0 ? 1.8 : -1.8));
          }
        }
        const isActor = isAtt && name === ev.actor;
        const isPartner = isAtt && ev.partner && name === ev.partner;
        const isDef = !isAtt && ev.defName && name === ev.defName;
        const node = buildPlayer(side, name, !!slot.isGK, isActor, isPartner, isDef, th);
        activeEntities.push({ node, sx, sz: -sz, ex, ez: -ez, isBack: !isAtt && slot.line === 'back' });
        if (!isAtt && slot.line === 'back') defBackNodes.push({ node, z: -ez });
      });
    }
    defBackNodes.sort((a, b) => a.z - b.z);
    if (state.showDetails && defBackNodes.length >= 2) {
      const defCol = ev.side === 'home' ? th.totRim : th.liv;
      const line = BABYLON.MeshBuilder.CreateLines('defL', {
        points: defBackNodes.map(d => new BABYLON.Vector3(d.node.position.x, 0.14, d.node.position.z)),
        updatable: true
      }, scene);
      line.color = c3(defCol);
      dynamicNodes.push(line);
      window._defLine = { line, nodes: defBackNodes };
    } else {
      window._defLine = null;
    }
  }

  function applyTheme() {
    const th = THEMES[state.theme];
    scene.clearColor = c4(th.bg, 1);
    plinthMat.diffuseColor = c3(th.wood);
    matSlabMat.diffuseColor = c3(th.mat);
    if (pitchMat.diffuseTexture) pitchMat.diffuseTexture.dispose();
    pitchMat.diffuseTexture = makePitchTex(th);
    hemiLight.intensity = th.hemi; dirLight.intensity = th.dir;
    document.getElementById('stage-caption').style.color = th.muted;
    document.getElementById('stage-note').style.color = th.muted;
    builtKey = null;
    buildDetails();
  }

  function draw() {
    const rect = stageFrame.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width)), h = Math.max(220, Math.round(rect.height));
    if (canvas.width !== w || canvas.height !== h) engine.setSize(w, h);

    const evIdx = Math.max(0, MATCH.events.findIndex(e => e.id === state.activeEventId));
    const ev = MATCH.events[evIdx];
    const wantKey = \`\${ev.id}-\${state.mode}-\${state.theme}-\${state.showNames}-\${state.showDetails}\`;
    if (builtKey !== wantKey) rebuildForEvent(ev, evIdx);

    const ep = easeIO(clamp(state.eventT / 0.88, 0, 1));
    for (const ent of activeEntities) {
      ent.node.position.set(ent.sx + (ent.ex - ent.sx) * ep, 0, ent.sz + (ent.ez - ent.sz) * ep);
    }
    if (window._defLine) {
      BABYLON.MeshBuilder.CreateLines('defL', {
        points: window._defLine.nodes.map(d => new BABYLON.Vector3(d.node.position.x, 0.14, d.node.position.z)),
        instance: window._defLine.line
      });
    }

    const buildShare = activeChainPts.length ? 0.56 : 0;
    const shotProg = buildShare > 0 ? clamp((state.eventT - buildShare) / (1 - buildShare), 0, 1) : state.eventT;
    const isGoal = ev.kind === 'goal';
    const isScored = isGoal && shotProg >= 0.72;

    if (shotProg > 0 && activeShotPts.length) {
      if (shotTube) shotTube.isVisible = true;
      const idx = Math.min(activeShotPts.length - 1, Math.floor(shotProg * (activeShotPts.length - 1)));
      ballMesh.position.copyFrom(activeShotPts[idx]);
    } else if (activeChainPts.length) {
      if (shotTube) shotTube.isVisible = false;
      const idx = Math.min(activeChainPts.length - 1, Math.floor(clamp(state.eventT / buildShare, 0, 1) * (activeChainPts.length - 1)));
      ballMesh.position.copyFrom(activeChainPts[idx]);
    }

    goalLightLeft.intensity = (isScored && ev.side === 'away') ? 6 * Math.abs(Math.sin(Date.now() * 0.015)) : 0;
    goalLightRight.intensity = (isScored && ev.side === 'home') ? 6 * Math.abs(Math.sin(Date.now() * 0.015)) : 0;

    scene.render();
    updateLabels();

    const th = THEMES[state.theme];
    document.getElementById('commentary').textContent = ev.note;
    document.getElementById('timeline-fill').style.width = state.mode === 'composite' ? '100%' : \`\${Math.min(100, (ev.min / MATCH.maxMin) * 100)}%\`;
    document.getElementById('timeline-fill').style.background = th.gold;
    document.getElementById('minute-readout').textContent = state.mode === 'composite' ? 'FT' : ev.label;
    document.getElementById('play-btn').textContent = state.playing ? 'Pause' : "Play 90'";
    document.getElementById('score-pill').textContent = state.mode === 'composite' ? 'FT · 2–1' : ev.score;
    document.getElementById('clock-pill').textContent = state.mode === 'composite' ? "0'–90+6'" : \`\${ev.label} · \${MATCH[ev.side].name}\`;

    const banner = document.getElementById('goal-banner');
    const bTxt = document.getElementById('goal-banner-text');
    bTxt.textContent = isGoal ? \`GOAL \${MATCH[ev.side].short} · \${ev.title.toUpperCase()}\` : '';
    bTxt.style.background = ev.side === 'home' ? 'rgba(158,58,56,0.92)' : 'rgba(30,58,95,0.92)';
    bTxt.style.color = '#fffdf8'; bTxt.style.borderColor = th.gold;
    banner.style.opacity = isScored ? '1' : '0';

    document.querySelectorAll('.ev-btn').forEach((el, i) => {
      el.style.background = MATCH.events[i].id === ev.id ? 'var(--accent)' : 'transparent';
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
    const needsTick = state.playing || state.eventT < 1 || !!state.targetCam;
    if (!needsTick) { stopAnimation(); return; }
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
      if (state.eventT < 1) {
        state.eventT = Math.min(1, state.eventT + dt / (state.playing ? 2.2 : 1.7));
        busy = true;
      } else if (state.playing) {
        if (state.playIdx < MATCH.events.length - 1) {
          state.playIdx++;
          state.activeEventId = MATCH.events[state.playIdx].id;
          state.eventT = 0;
          syncUI();
          busy = true;
        } else {
          state.playing = false;
        }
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
    document.querySelectorAll('.mode-btn').forEach(b => {
      const on = b.dataset.mode === state.mode;
      b.style.background = on ? 'var(--primary)' : 'transparent';
      b.style.color = on ? 'var(--primary-foreground)' : 'var(--muted-foreground)';
    });
    document.querySelectorAll('[data-theme-btn]').forEach(b => {
      const on = b.dataset.themeBtn === state.theme;
      b.style.background = on ? 'var(--primary)' : 'transparent';
      b.style.color = on ? 'var(--primary-foreground)' : 'var(--muted-foreground)';
    });
    document.getElementById('details-btn').textContent = state.showDetails ? 'Details: On' : 'Details: Off';
    document.getElementById('labels-btn').textContent = state.showNames ? 'Names: On' : 'Names: Off';
    document.getElementById('legend-bar').innerHTML =
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:\${th.liv}"></span>LIV (→ The Kop)</span>\` +
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:\${th.tot};border:1px solid #1e3a5f"></span>TOT (← Anfield Rd)</span>\` +
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:\${th.gold}"></span>Goal</span>\` +
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:\${th.teal}"></span>Active chain</span>\` +
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:\${th.caution}"></span>? regain (54')</span>\`;

    const pinsEl = document.getElementById('timeline-pins');
    pinsEl.innerHTML = MATCH.events.map((ev, i) => {
      const left = Math.max(2, Math.min(98, (ev.min / MATCH.maxMin) * 100));
      const isG = ev.kind === 'goal';
      const on = ev.id === state.activeEventId;
      const sz = isG ? (on ? 12 : 10) : (on ? 9 : 7);
      return \`<button data-pin="\${i}" title="\${ev.label} \${ev.title}" class="absolute -translate-x-1/2 rounded-full border transition hover:scale-125" style="left:\${left}%;top:\${14-sz/2}px;width:\${sz}px;height:\${sz}px;background:\${isG?th.gold:th.quiet};border-color:\${on?'#fff':th.bg};"></button>\`;
    }).join('');
    pinsEl.querySelectorAll('[data-pin]').forEach(btn => btn.addEventListener('click', () => {
      state.playing = false; state.playIdx = Number(btn.dataset.pin); state.activeEventId = MATCH.events[state.playIdx].id; state.eventT = 0; syncUI(); startLoop();
    }));
  }

  document.getElementById('stats-grid').innerHTML = MATCH.stats.map(([k, v]) => \`<div><div class="text-[var(--muted-foreground)]">\${k}</div><div class="font-medium mt-0.5">\${v}</div></div>\`).join('');
  document.getElementById('event-list').innerHTML = MATCH.events.map((ev, i) => \`
    <button data-ev="\${i}" class="ev-btn w-full text-left px-3.5 py-2 flex items-center justify-between gap-2 transition hover:opacity-90">
      <div class="min-w-0">
        <div class="text-xs font-medium truncate">\${ev.title}</div>
        <div class="text-[11px] font-mono text-[var(--muted-foreground)]">\${ev.label} · \${ev.score} · \${MATCH[ev.side].short}</div>
      </div>
      <span class="text-[11px] font-mono font-semibold shrink-0" style="color:\${ev.kind==='goal'?'#d97706':'var(--muted-foreground)'}">\${ev.kind==='goal'?'GOAL':'SHOT'}</span>
    </button>\`).join('');
  document.querySelectorAll('.ev-btn').forEach(btn => btn.addEventListener('click', () => {
    state.playing = false; state.playIdx = Number(btn.dataset.ev); state.activeEventId = MATCH.events[state.playIdx].id; state.eventT = 0; syncUI(); startLoop();
  }));

  document.querySelectorAll('.mode-btn').forEach(b => b.addEventListener('click', () => {
    state.mode = b.dataset.mode; if (state.mode === 'composite') { state.playing = false; state.eventT = 1; } syncUI(); startLoop();
  }));
  document.querySelectorAll('[data-theme-btn]').forEach(b => b.addEventListener('click', () => {
    state.theme = b.dataset.themeBtn; applyTheme(); syncUI(); draw();
  }));
  document.getElementById('details-btn').addEventListener('click', () => {
    state.showDetails = !state.showDetails; buildDetails(); builtKey = null; syncUI(); draw();
  });
  document.getElementById('labels-btn').addEventListener('click', () => {
    state.showNames = !state.showNames; builtKey = null; syncUI(); draw();
  });
  document.querySelectorAll('.cam-btn').forEach(b => b.addEventListener('click', () => {
    const m = b.dataset.cam;
    if (m === 'full') state.targetCam = { alpha: -Math.PI/2 - 0.35, beta: 0.94, radius: 118, tx: 0 };
    else if (m === 'left') state.targetCam = { alpha: -Math.PI/2 - 0.25, beta: 0.98, radius: 68, tx: -30 };
    else if (m === 'right') state.targetCam = { alpha: -Math.PI/2 + 0.25, beta: 0.98, radius: 68, tx: 30 };
    else if (m === 'top') state.targetCam = { alpha: -Math.PI/2, beta: 0.16, radius: 112, tx: 0 };
    startLoop();
  }));
  document.getElementById('play-btn').addEventListener('click', () => {
    if (state.playing) { state.playing = false; stopAnimation(); draw(); }
    else { state.mode = 'timeline'; state.playing = true; if (state.playIdx >= MATCH.events.length - 1 && state.eventT >= 1) state.playIdx = 0; state.activeEventId = MATCH.events[state.playIdx].id; state.eventT = 0; syncUI(); startLoop(); }
  });
  window.addEventListener('resize', () => { engine.resize(); draw(); });

  applyTheme();
  syncUI();
  startLoop();
})();
</script>
</body>
</html>
`.replace('/*__BABYLON_INLINE__*/', () => babylonJs);

const outPath = path.join(ART, 'liverpool_tottenham_babylon_90.html');
fs.writeFileSync(outPath, html, 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if (scripts.length !== 2) throw new Error('Expected 2 scripts, got ' + scripts.length);
new Function(scripts[1][1]);
console.log('Built:', outPath, 'bytes:', fs.statSync(outPath).size, 'SYNTAX OK');

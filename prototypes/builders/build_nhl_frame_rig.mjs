import fs from 'node:fs';
import path from 'node:path';

const ART = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/b7526f82-17e1-4609-b828-aa3637c4c6fb';
const DATA_PATH = '/home/antigravity/jeffunglesbee-create/field-relay-nba/outbox/nhl-2026020582-coords.json';

const raw = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
const three = fs.readFileSync(path.join(ART, 'scratch/three_pkg/node_modules/three/build/three.min.js'), 'utf8');

const toX = x => +(x / 2).toFixed(2);
const toZ = y => +(-y / 2).toFixed(2); // Three.js right-handed: +Y NHL -> -Z
const netOf = (side, defSide) => defSide === 'left' ? (side === 'nyi' ? 89 : -89) : (side === 'nyi' ? -89 : 89);

const durMap = [[0,3.6],[3.6,7.3],[7.3,11.0],[11.0,14.6],[14.6,18.2],[21.2,25.2],[25.2,30.0]];
const scenes = [];
raw.goals.forEach((g, idx) => {
  const [t0, t1] = durMap[idx];
  const nx = netOf(g.side, g.defendingSide);
  const dist = Math.round(Math.hypot(nx - g.x, g.y) * 10) / 10;
  const from = [toX(g.x), toZ(g.y)];
  const to = [toX(nx), g.y >= 0 ? -1.4 : 1.4];
  const chain = g.leadIn.map(ev => [toX(ev.x), toZ(ev.y)]);
  if (chain.length === 0 || Math.hypot(chain[chain.length-1][0] - from[0], chain[chain.length-1][1] - from[1]) > 0.5) {
    chain.push(from);
  }
  const assists = [g.assist1?.last, g.assist2?.last].filter(Boolean);
  const mkP = p => p ? { n: `${p.last} #${p.sweater ?? ''}`.trim(), j: p.sweater ?? '', pos: p.pos || 'F' } : null;
  const scorer = mkP(g.scorer), a1 = mkP(g.assist1), a2 = mkP(g.assist2);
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
  const dedupe = arr => { const seen = new Set(); return arr.filter(x => x && !seen.has(x.n) && seen.add(x.n)); };
  const nyrPool = dedupe([
    ...(g.side === 'nyr' ? [scorer, a1, a2] : []),
    { n: 'Fox #23', j: 23, pos: 'D' }, { n: 'Gavrikov #44', j: 44, pos: 'D' },
    { n: 'Cuylle #50', j: 50, pos: 'F' }, { n: 'Miller #8', j: 8, pos: 'F' },
    { n: 'Perreault #94', j: 94, pos: 'F' }, { n: 'Lafrenière #13', j: 13, pos: 'F' },
    { n: 'McLeod #95', j: 95, pos: 'F' }
  ]).slice(0, nyrCount);
  const nyiPool = dedupe([
    ...(g.side === 'nyi' ? [scorer, a1, a2] : []),
    { n: 'Schaefer #48', j: 48, pos: 'D' }, { n: 'Barzal #13', j: 13, pos: 'F' },
    { n: 'Finley #12', j: 12, pos: 'F' }, { n: 'Pageau #44', j: 44, pos: 'F' },
    { n: 'Cizikas #53', j: 53, pos: 'F' }, { n: 'Holmstrom #10', j: 10, pos: 'F' },
    { n: 'Stanley #64', j: 64, pos: 'D' }
  ]).slice(0, nyiCount);

  scenes.push({
    id: `g${idx+1}`, t0, t1, clock: pTag, scoreBefore, scoreAfter,
    side: g.side, strength, kind: isOT ? 'ot' : 'goal',
    defendingSide: g.defendingSide,
    rawX: g.x, rawY: g.y, distFt: dist, shotType: g.shotType, situation: g.situation,
    title: `${g.scorer?.last} #${g.scorer?.sweater} (${dist}ft ${g.shotType})`,
    banner: `${isOT ? 'OT WINNER' : isSH ? 'SHG' : isPP ? 'PPG' : isEN ? '6v5 EA' : 'GOAL'} ${g.side.toUpperCase()} · ${scorer.n} · ${dist}ft ${g.shotType?.toUpperCase() || ''}`,
    note: `${pTag} [${strength}, sit ${g.situation}, defSide=${g.defendingSide}] — REAL COORD (${g.x}, ${g.y}) → net ${nx} (${dist} ft ${g.shotType}). ${g.scorer?.name} #${g.scorer?.sweater}${assists.length ? ` (${assists.join(', ')})` : ''} on ${g.goalie?.last}.`,
    from, to, h: dist > 25 ? 2.1 : 1.35, chain,
    nyr: nyrPool, nyi: nyiPool,
    actor: scorer.n, partner: a1?.n || null,
    goalieNyi: idx >= 5 ? { n: 'Varlamov #40', j: 40, pos: 'G' } : { n: 'Sorokin #30', j: 30, pos: 'G' },
    goalieNyr: isEN ? null : { n: 'Garand #70', j: 70, pos: 'G' },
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
      nyr: [{ n: 'McLeod #95', j: 95, pos: 'F' }, { n: 'Lafrenière #13', j: 13, pos: 'F' }, { n: 'Cuylle #50', j: 50, pos: 'F' }, { n: 'Gavrikov #44', j: 44, pos: 'D' }, { n: 'Fox #23', j: 23, pos: 'D' }],
      nyi: [{ n: 'Pageau #44', j: 44, pos: 'F' }, { n: 'Cizikas #53', j: 53, pos: 'F' }, { n: 'Schaefer #48', j: 48, pos: 'D' }, { n: 'Stanley #64', j: 64, pos: 'D' }, { n: 'Barzal #13', j: 13, pos: 'F' }],
      actor: 'Varlamov #40', partner: null,
      goalieNyi: { n: 'Varlamov #40', j: 40, pos: 'G' }, goalieNyr: { n: 'Garand #70', j: 70, pos: 'G' }, nyrNoGoalie: false
    });
  }
});

const shotsData = raw.shots.map(s => [toX(s.x), toZ(s.y), s.side === 'nyi' ? 1 : 0, s.type === 'goal' ? 1 : 0, s.type === 'shot-on-goal' ? 1 : 0]);

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>FIELD Frame Proof — NHL NYR 3–4 (OT) NYI (Articulated Skating Rig)</title>
  <script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>
  <style>
    * { box-sizing: border-box; }
    canvas { touch-action: none; display: block; outline: none; }
    .mono-num { font-variant-numeric: tabular-nums; }
    #stage-frame { aspect-ratio: 2.05 / 1; min-height: 260px; max-height: 68vh; width: 100%; transition: aspect-ratio 160ms ease; }
    #stage-frame.ar-21-9 { aspect-ratio: 21 / 9; }
    #stage-frame.ar-16-9 { aspect-ratio: 16 / 9; }
    #stage-frame.ar-16-10 { aspect-ratio: 16 / 10; }
    #stage-frame.ar-4-3 { aspect-ratio: 4 / 3; }
    #stage-frame.ar-1-1 { aspect-ratio: 1 / 1; }
    #stage-frame:fullscreen, #stage-frame:-webkit-full-screen {
      width: 100vw !important; height: 100vh !important; max-height: none !important; aspect-ratio: auto !important; border-radius: 0;
    }
    @media (max-width: 640px) {
      #stage-frame { aspect-ratio: 4 / 3; min-height: 250px; max-height: 56vh; }
    }
  </style>
</head>
<body class="bg-[var(--background)] text-[var(--foreground)] antialiased p-0 m-0">
  <div id="page-shell" class="max-w-7xl mx-auto p-3 sm:p-5 space-y-3">
    <div class="flex flex-wrap items-end justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-[11px] font-mono tracking-wider uppercase text-[var(--muted-foreground)]">Articulated Skating Rig Frame · Live NHL Adapter (2026020582)</span>
          <span class="text-[11px] font-mono px-1.5 py-0.5 rounded border border-emerald-500/40 text-emerald-600 dark:text-emerald-400">REAL (xCoord, yCoord)</span>
          <span id="loop-badge" class="text-[11px] font-mono px-1.5 py-0.5 rounded border border-[var(--border)] text-[var(--muted-foreground)]">IDLE</span>
        </div>
        <h1 class="text-base sm:text-xl font-semibold tracking-tight mt-0.5">New York Rangers 3–4 (OT) New York Islanders</h1>
      </div>
      <div class="flex flex-wrap items-center gap-1.5 text-xs">
        <button id="theater-btn" class="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] font-mono transition hover:opacity-90">Theater</button>
        <button id="fs-btn" class="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] font-mono transition hover:opacity-90">Fullscreen</button>
        <div class="flex items-center gap-1 p-1 rounded-lg bg-[var(--card)] border border-[var(--border)]">
          <button data-theme-btn="evening" class="px-2 py-1 rounded font-medium transition">Arena Night</button>
          <button data-theme-btn="daylight" class="px-2 py-1 rounded font-medium transition">Daylight</button>
        </div>
      </div>
    </div>

    <div id="main-grid" class="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
      <div id="viewer-col" class="lg:col-span-8 rounded-xl border border-[var(--border)] overflow-hidden bg-[var(--card)]">
        <!-- Toolbar: Score + Camera Presets + Zoom/Reset -->
        <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-[var(--border)] text-xs">
          <div class="flex items-center gap-2 min-w-0">
            <span id="score-pill" class="font-mono font-semibold px-2 py-0.5 rounded border border-[var(--border)] shrink-0">NYR 0 – NYI 0</span>
            <span id="clock-pill" class="font-mono text-[var(--muted-foreground)] shrink-0">P1 04:11</span>
            <span id="strength-pill" class="font-mono px-1.5 py-0.5 rounded border border-[var(--border)] text-[var(--muted-foreground)] shrink-0">5v5</span>
          </div>
          <div class="flex flex-wrap items-center gap-1">
            <button data-cam="full" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">Full</button>
            <button data-cam="broadcast" class="cam-btn px-2 py-1 rounded border border-[var(--border)] font-medium transition">Broadcast</button>
            <button data-cam="puck" class="cam-btn px-2 py-1 rounded border border-[var(--border)] font-medium transition">Follow Puck</button>
            <button data-cam="close" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">Rig Close</button>
            <button data-cam="left" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">← Net</button>
            <button data-cam="right" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">Net →</button>
            <button data-cam="top" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">Top</button>
          </div>
        </div>

        <!-- Viewport -->
        <div id="stage-frame" class="relative overflow-hidden">
          <div id="gl-mount" class="w-full h-full cursor-grab active:cursor-grabbing" style="touch-action:none;"></div>
          <div id="label-layer" class="pointer-events-none absolute inset-0 overflow-hidden"></div>

          <!-- Always-accessible Zoom / Orbit Pad (explicit theme-synced contrast!) -->
          <div class="absolute right-2.5 top-2.5 flex flex-col gap-1 z-40">
            <button id="zoom-in" title="Zoom in" class="zoom-btn w-8 h-8 rounded-md border font-mono text-sm font-bold shadow hover:opacity-90 active:scale-95 transition">+</button>
            <button id="zoom-out" title="Zoom out" class="zoom-btn w-8 h-8 rounded-md border font-mono text-sm font-bold shadow hover:opacity-90 active:scale-95 transition">−</button>
            <button id="cam-reset" title="Reset view" class="zoom-btn w-8 h-8 rounded-md border font-mono text-[10px] font-bold shadow hover:opacity-90 active:scale-95 transition">RST</button>
            <button id="stage-fs-btn" title="Toggle fullscreen" class="zoom-btn w-8 h-8 rounded-md border font-mono text-[10px] font-bold shadow hover:opacity-90 active:scale-95 transition">FS</button>
          </div>

          <div id="goal-banner" class="pointer-events-none absolute inset-x-0 top-3 flex justify-center opacity-0 transition-opacity duration-150 px-12">
            <div id="goal-banner-text" class="px-3 py-1 rounded-md font-mono text-[11px] sm:text-xs font-bold tracking-wider border shadow-md text-center"></div>
          </div>
          <div id="webgl-fallback" class="hidden absolute inset-0 flex items-center justify-center p-6 text-center text-xs font-mono text-[var(--muted-foreground)]">WebGL unavailable in this preview context.</div>
          <div id="stage-caption" class="pointer-events-none absolute left-2.5 bottom-2 px-1.5 py-0.5 rounded text-[10px] sm:text-[11px] font-mono">Drag to orbit · Pinch / +/− to zoom</div>
          <div id="stage-note" class="pointer-events-none absolute right-2.5 bottom-2 px-1.5 py-0.5 rounded text-[10px] sm:text-[11px] font-mono hidden sm:block">Skating V-stride · Real PBP coords</div>
        </div>

        <!-- Secondary Toggle Bar (mobile-friendly wrapping!) -->
        <div class="flex flex-wrap items-center gap-1.5 px-3 py-2 border-t border-[var(--border)] text-xs">
          <button id="shots-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Shots: On</button>
          <button id="body-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Body: On</button>
          <button id="labels-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Names: On</button>
          <button id="loop-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Loop: Off</button>
          <div class="flex items-center gap-1 pl-1 sm:pl-2 sm:border-l border-[var(--border)] font-mono text-[10px] sm:text-[11px]">
            <span class="text-[var(--muted-foreground)] mr-0.5 hidden sm:inline">AR</span>
            <button data-ar="auto" class="ar-btn px-1.5 py-0.5 rounded border border-[var(--border)] transition">Auto</button>
            <button data-ar="21-9" class="ar-btn px-1.5 py-0.5 rounded border border-[var(--border)] transition">21:9</button>
            <button data-ar="16-9" class="ar-btn px-1.5 py-0.5 rounded border border-[var(--border)] transition">16:9</button>
            <button data-ar="16-10" class="ar-btn px-1.5 py-0.5 rounded border border-[var(--border)] transition">16:10</button>
            <button data-ar="4-3" class="ar-btn px-1.5 py-0.5 rounded border border-[var(--border)] transition">4:3</button>
            <button data-ar="1-1" class="ar-btn px-1.5 py-0.5 rounded border border-[var(--border)] transition">1:1</button>
          </div>
          <div id="legend-bar" class="ml-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] sm:text-[11px] font-mono text-[var(--muted-foreground)]"></div>
        </div>

        <!-- Playback & Scrubber -->
        <div class="px-3.5 py-3 border-t border-[var(--border)] space-y-2 text-xs">
          <div class="flex items-center gap-2.5">
            <button id="play-btn" class="px-3 py-1.5 rounded border border-[var(--border)] font-mono font-semibold shrink-0 hover:opacity-90 transition min-w-[78px]">Play 30s</button>
            <div class="flex-1 min-w-0">
              <input id="scrub" type="range" min="0" max="30" step="0.05" value="0" class="w-full accent-amber-500 cursor-pointer" />
              <div class="flex justify-between text-[10px] font-mono text-[var(--muted-foreground)] mt-0.5">
                <span>0s P1</span><span>3.6s PP</span><span>7.3s P2</span><span>14.6s SHG</span><span>18.2s G</span><span>25.2s OT</span><span>30s</span>
              </div>
            </div>
            <span id="time-readout" class="font-mono mono-num font-semibold w-12 text-right shrink-0">0.00s</span>
          </div>
          <div id="commentary" class="text-[var(--muted-foreground)] leading-relaxed min-h-[2rem]"></div>
        </div>
      </div>

      <div id="side-col" class="lg:col-span-4 space-y-3">
        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5 space-y-2 text-xs">
          <div class="flex items-center justify-between">
            <span class="font-mono uppercase tracking-wider text-[var(--muted-foreground)]">Adapter Provenance</span>
            <span class="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">api-web.nhle.com</span>
          </div>
          <div class="space-y-1 text-[11px] leading-relaxed">
            <div><span class="font-mono font-semibold text-emerald-600 dark:text-emerald-400">MEASURED:</span> All 7 goal <code class="font-mono">(xCoord, yCoord)</code>, 122 shot attempt dots, per-period <code class="font-mono">homeTeamDefendingSide</code>, <code class="font-mono">sit=0651</code> (6v5 EA), shot types, distances, jersey #s, and assists.</div>
            <div><span class="font-mono font-semibold text-amber-600 dark:text-amber-400">INFERRED:</span> Non-shooting skaters' XY, lateral hockey skating stride / shoot pose, puck height, and position-based height/weight scaling.</div>
          </div>
          <div id="pool-stats" class="font-mono text-[10px] text-[var(--muted-foreground)] pt-1 border-t border-[var(--border)]"></div>
        </div>

        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          <div class="px-3.5 py-2 border-b border-[var(--border)] flex items-center justify-between text-xs">
            <span class="font-semibold">All 7 Goals + Goalie Swap (30s)</span>
            <span class="font-mono text-[var(--muted-foreground)]">Click to jump</span>
          </div>
          <div id="scene-list" class="divide-y divide-[var(--border)] max-h-[290px] overflow-y-auto"></div>
        </div>

        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 space-y-1 text-[11px] font-mono">
          <div class="uppercase tracking-wider text-[var(--muted-foreground)] mb-1">Active On-Ice Players</div>
          <div id="roster-readout" class="space-y-1 leading-relaxed"></div>
        </div>
      </div>
    </div>
  </div>

<script>/*__THREE_INLINE__*/</script>
<script>
(() => {
  if (typeof THREE === 'undefined') {
    document.getElementById('webgl-fallback').classList.remove('hidden');
    return;
  }

  // ── 1. Luminance-aware kit resolver (ported from Ap) ───────────────
  const luminance = hex => { const c = new THREE.Color(hex); return 0.2126*c.r + 0.7152*c.g + 0.0722*c.b; };
  function resolveKit(primary, secondary, isHome) {
    if (isHome) return { jersey: primary, pants: luminance(secondary) < 0.25 ? secondary : '#122033', helmet: primary, number: luminance(primary) > 0.55 ? '#111111' : '#ffffff', outline: luminance(primary) > 0.55 ? '#ffffff' : '#111111', trim: secondary };
    return { jersey: '#f2f3f5', pants: luminance(primary) > 0.6 ? '#cfd3d9' : primary, helmet: primary, number: luminance(primary) > 0.6 ? '#1b1b1b' : primary, outline: '#ffffff', trim: secondary };
  }

  // ── 2. Shared Pools (materials, decals, geometries) ────────────────
  const matCache = new Map(), numTexCache = new Map();
  const getMat = (color, opts = {}) => {
    const key = color + JSON.stringify(opts);
    if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.04, ...opts }));
    return matCache.get(key);
  };
  const getNumTex = (num, fill, outline) => {
    const key = num + '|' + fill + '|' + outline;
    if (numTexCache.has(key)) return numTexCache.get(key);
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    g.font = '900 94px "Arial Black", Impact, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 12; g.strokeStyle = outline; g.lineJoin = 'round';
    g.strokeText(String(num), 64, 68); g.fillStyle = fill; g.fillText(String(num), 64, 68);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    numTexCache.set(key, tex); return tex;
  };

  const THIGH_L = 0.85, SHIN_L = 0.88, FOOT_H = 0.16;
  const GEO = {
    pelvis: new THREE.BoxGeometry(0.68, 0.36, 0.84),
    torso: new THREE.CylinderGeometry(0.46, 0.36, 1.05, 14),
    pad: new THREE.SphereGeometry(0.28, 12, 10),
    collar: new THREE.BoxGeometry(0.32, 0.12, 0.90),
    neck: new THREE.CylinderGeometry(0.16, 0.18, 0.22, 10),
    helmet: new THREE.SphereGeometry(0.39, 16, 14),
    cageBar: new THREE.BoxGeometry(0.05, 0.04, 0.42),
    upper: new THREE.CylinderGeometry(0.14, 0.12, 0.62, 10),
    fore: new THREE.CylinderGeometry(0.11, 0.10, 0.56, 10),
    glove: new THREE.SphereGeometry(0.14, 10, 8),
    thigh: new THREE.CylinderGeometry(0.18, 0.15, THIGH_L, 10),
    shin: new THREE.CylinderGeometry(0.14, 0.12, SHIN_L, 10),
    skate: new THREE.BoxGeometry(0.48, FOOT_H, 0.20),
    blade: new THREE.BoxGeometry(0.46, 0.07, 0.05),
    stickShaft: new THREE.BoxGeometry(0.09, 0.09, 2.35),
    stickBlade: new THREE.BoxGeometry(0.48, 0.16, 0.10),
    decalFront: new THREE.PlaneGeometry(0.56, 0.56),
    decalBack: new THREE.PlaneGeometry(0.50, 0.50),
    decalTop: new THREE.PlaneGeometry(0.32, 0.32),
    disc: new THREE.CircleGeometry(0.95, 22),
    ring: new THREE.RingGeometry(1.18, 1.52, 28)
  };
  GEO.thigh.translate(0, -THIGH_L/2, 0);
  GEO.shin.translate(0, -SHIN_L/2, 0);
  GEO.upper.translate(0, -0.31, 0);
  GEO.fore.translate(0, -0.28, 0);

  // ── 3. True HOCKEY SKATING poses (lateral V-push + crouch + weight sway) ──
  // Unlike walking/running, skaters stay crouched low, push legs OUTWARD sideways
  // (hip abduction xL/xR), sweep back with toe flick, and sway weight laterally.
  const POSES = {
    glide: { lean: 0.42, sway: 0.0, tL: 0.40, kL: 0.72, xL: 0.10, tR: 0.34, kR: 0.66, xR: -0.10, aL: 0.58, eL: -0.82, aR: 0.46, eR: -0.74, stickYaw: 0.28 },
    goalie: { lean: 0.50, sway: 0.0, tL: 0.55, kL: 1.05, xL: 0.22, tR: 0.55, kR: 1.05, xR: -0.22, aL: 0.66, eL: -0.95, aR: 0.58, eR: -0.88, stickYaw: 0.05 },
    shoot: { lean: 0.48, sway: -0.10, tL: 0.58, kL: 0.78, xL: 0.24, tR: -0.22, kR: 0.58, xR: -0.30, aL: 0.92, eL: -0.38, aR: -0.46, eR: -0.42, stickYaw: -0.38 }
  };
  const lerpPose = (a, b, k) => { const o = {}; for (const key of Object.keys(a)) o[key] = a[key] + (b[key] - a[key]) * k; return o; };
  function hockeySkatePose(ph, amp = 1) {
    // Alternating lateral V-push: pushL > 0 means left skate pushes OUT & BACK while right glides bent underneath
    const s = Math.sin(ph);
    const pushL = Math.max(0, s) * amp;
    const pushR = Math.max(0, -s) * amp;
    return {
      lean: 0.46 + 0.04 * Math.abs(s) * amp,
      sway: -s * 0.11 * amp,                 // lateral weight transfer over gliding edge!
      tL: 0.42 - pushL * 0.76,               // gliding leg bent forward, pushing leg sweeps back
      kL: 0.76 - pushL * 0.52,               // full knee extension at end of push
      xL: -0.06 - pushL * 0.44,              // OUTWARD lateral V-abduction (left leg swings -Z)
      tR: 0.42 - pushR * 0.76,
      kR: 0.76 - pushR * 0.52,
      xR:  0.06 + pushR * 0.44,              // OUTWARD lateral V-abduction (right leg swings +Z)
      aL: 0.56 - s * 0.24 * amp, eL: -0.82,  // lower sweeping hockey arm balance
      aR: 0.56 + s * 0.24 * amp, eR: -0.82,
      stickYaw: 0.26 + s * 0.16 * amp
    };
  }

  function createFieldRig({ kit, number, pos, isActor, isPartner, idHash }) {
    const isG = pos === 'G';
    const root = new THREE.Group();
    const body = new THREE.Group(); root.add(body);
    const hip = new THREE.Group(); body.add(hip);

    const mJersey = getMat(kit.jersey), mPants = getMat(kit.pants), mTrim = getMat(kit.trim);
    const mHelm = getMat(kit.helmet, { roughness: 0.28, metalness: 0.18 });
    const mCage = getMat('#333842', { metalness: 0.65, roughness: 0.38 });
    const mSkate = getMat('#181a1f', { roughness: 0.35 }), mBlade = getMat('#dbeafe', { metalness: 0.85, roughness: 0.18 });
    const mStick = getMat(isG ? '#d8c09b' : '#26282c', { roughness: 0.45 });
    const skin = ['#8a5a3c','#a56f4c','#c68e63','#d8a982'][idHash % 4];
    const mSkin = getMat(skin, { roughness: 0.82 });
    const addM = (g, m, parent) => { const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; parent.add(mesh); return mesh; };

    addM(GEO.pelvis, mPants, hip);
    const torsoPivot = new THREE.Group(); torsoPivot.position.y = 0.16; hip.add(torsoPivot);
    addM(GEO.torso, mJersey, torsoPivot).position.y = 0.56;
    for (const z of [-0.46, 0.46]) addM(GEO.pad, mJersey, torsoPivot).position.set(0, 0.96, z);
    addM(GEO.collar, mTrim, torsoPivot).position.set(0, 1.06, 0);

    const nTex = getNumTex(number, kit.number, kit.outline);
    const nMat = new THREE.MeshBasicMaterial({ map: nTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const dF = new THREE.Mesh(GEO.decalFront, nMat); dF.position.set(0.46, 0.62, 0); dF.rotation.y = Math.PI/2; torsoPivot.add(dF);
    const dB = new THREE.Mesh(GEO.decalBack, nMat);  dB.position.set(-0.46, 0.62, 0); dB.rotation.y = -Math.PI/2; torsoPivot.add(dB);
    const dT = new THREE.Mesh(GEO.decalTop, nMat);   dT.position.set(0, 1.14, 0.34); dT.rotation.x = -Math.PI/2; dT.rotation.z = Math.PI/2; torsoPivot.add(dT);

    addM(GEO.neck, mSkin, torsoPivot).position.set(0.02, 1.18, 0);
    const head = new THREE.Group(); head.position.set(0.04, 1.48, 0); torsoPivot.add(head);
    addM(GEO.helmet, mHelm, head);
    for (const dy of [-0.08, 0.04]) addM(GEO.cageBar, mCage, head).position.set(0.36, dy, 0);

    const mkArm = z => {
      const sh = new THREE.Group(); sh.position.set(0, 0.94, z); torsoPivot.add(sh);
      addM(GEO.upper, mJersey, sh);
      const el = new THREE.Group(); el.position.y = -0.60; sh.add(el);
      addM(GEO.fore, mJersey, el);
      addM(GEO.glove, mTrim, el).position.y = -0.56;
      return { sh, el };
    };
    const armL = mkArm(-0.52), armR = mkArm(0.52);

    const stickGrp = new THREE.Group();
    const sShaft = addM(GEO.stickShaft, mStick, stickGrp);
    sShaft.rotation.y = 0.25; sShaft.position.set(0.95, 0.50, 0.68);
    addM(GEO.stickBlade, mStick, stickGrp).position.set(1.42, 0.14, 1.78);
    root.add(stickGrp);

    const mkLeg = z => {
      const th = new THREE.Group(); th.position.set(0, -0.10, z); hip.add(th);
      const thM = addM(GEO.thigh, mPants, th); if (isG) thM.scale.set(1.45, 1, 1.45);
      const kn = new THREE.Group(); kn.position.y = -THIGH_L; th.add(kn);
      const shM = addM(GEO.shin, mJersey, kn); if (isG) shM.scale.set(1.65, 1, 1.55);
      addM(GEO.skate, mSkate, kn).position.set(0.10, -SHIN_L + 0.04, 0);
      addM(GEO.blade, mBlade, kn).position.set(0.10, -SHIN_L - 0.05, 0);
      return { th, kn };
    };
    const legL = mkLeg(-0.22), legR = mkLeg(0.22);

    const disc = new THREE.Mesh(GEO.disc, new THREE.MeshBasicMaterial({ color: kit.helmet, transparent: true, opacity: 0.34, depthWrite: false }));
    disc.rotation.x = -Math.PI/2; disc.position.y = 0.04; root.add(disc);
    if (isActor || isPartner) {
      const ring = new THREE.Mesh(GEO.ring, new THREE.MeshBasicMaterial({ color: isActor ? 0xf59e0b : 0x2dd4bf, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI/2; ring.position.y = 0.07; root.add(ring);
    }

    const rig = {
      root, body, hip, torsoPivot, head,
      setBody(useRealScale) {
        // Properly proportioned relative to larger 3.8-tall hockey goals!
        const hScale = !useRealScale ? 1.18 : (isG ? 1.24 : pos === 'D' ? 1.26 : 1.15);
        const wScale = !useRealScale ? 1.0  : (isG ? 1.18 : pos === 'D' ? 1.10 : 0.98);
        body.scale.set(hScale * wScale, hScale, hScale * wScale);
        stickGrp.scale.setScalar(hScale * 0.95);
      },
      setPose(p) {
        torsoPivot.rotation.z = -p.lean;
        torsoPivot.rotation.x = p.sway;
        head.rotation.z = p.lean * 0.65;
        legL.th.rotation.z = p.tL; legL.th.rotation.x = p.xL; legL.kn.rotation.z = -p.kL;
        legR.th.rotation.z = p.tR; legR.th.rotation.x = p.xR; legR.kn.rotation.z = -p.kR;
        armL.sh.rotation.z = p.aL; armL.el.rotation.z = p.eL;
        armR.sh.rotation.z = p.aR; armR.el.rotation.z = p.eR;
        stickGrp.rotation.y = p.stickYaw || 0;
        const reach = (t, k, x) => (THIGH_L*Math.cos(t) + SHIN_L*Math.cos(t-k))*Math.cos(x) + FOOT_H;
        hip.position.y = Math.max(reach(p.tL, p.kL, p.xL), reach(p.tR, p.kR, p.xR));
      }
    };
    rig.setBody(true);
    rig.setPose(isG ? POSES.goalie : POSES.glide);
    return rig;
  }

  // ── 4. Data & State ────────────────────────────────────────────────
  const THEMES = {
    evening: { bg: 0x0d1015, wood: 0x3b2f23, mat: 0x22201c, iceBg: '#e4eef4', redLine: '#c43b38', blueLine: '#2359a8', crease: 'rgba(65,138,205,0.32)', glass: 0xddeaf4, glassOp: 0.14, gold: 0xd4b054, goldHex: '#d4b054', teal: 0x2dd4bf, tealHex: '#2dd4bf', nyiRim: 0xf08c32, nyrRim: 0x3b82f6, hemi: 0.85, dir: 1.30, muted: '#e2e8f0', pillBg: 'rgba(15,23,42,0.78)', ctrlBg: 'rgba(30,41,59,0.92)', ctrlFg: '#f8fafc', ctrlBorder: '#64748b' },
    daylight: { bg: 0xf2ede4, wood: 0xcbb390, mat: 0xe6dfd3, iceBg: '#edf4f8', redLine: '#b83230', blueLine: '#1d4f96', crease: 'rgba(58,128,195,0.24)', glass: 0xffffff, glassOp: 0.24, gold: 0xb4821e, goldHex: '#b4821e', teal: 0x0e716a, tealHex: '#0e716a', nyiRim: 0xd96b1f, nyrRim: 0x1d4ed8, hemi: 0.95, dir: 1.15, muted: '#1e293b', pillBg: 'rgba(255,255,255,0.82)', ctrlBg: 'rgba(255,255,255,0.94)', ctrlFg: '#0f172a', ctrlBorder: '#94a3b8' }
  };
  const NYI_KIT = resolveKit('#184f8e', '#f08c32', true);
  const NYR_KIT = resolveKit('#1d4ed8', '#c83e3b', false);
  const SHOTS_DATA = ${JSON.stringify(shotsData)};
  const SCENES = ${JSON.stringify(scenes, null, 2)};

  const DEFAULT_CAM = { yaw: -0.14, pitch: 0.68, radius: 124, tx: 0, tz: 0 };
  const state = {
    theme: 'evening', time: 0.0, playing: true, loop: false,
    showNames: true, showShots: true, realBody: true, aspectMode: 'auto',
    camMode: 'manual', theater: false,
    ...DEFAULT_CAM, targetCam: null, rafId: null, timerId: null
  };

  // ── 5. Three.js Scene, Centered Full-Scale Goals & Responsive FOV ──
  const mount = document.getElementById('gl-mount');
  const stageFrame = document.getElementById('stage-frame');
  const labelLayer = document.getElementById('label-layer');
  const loopBadge = document.getElementById('loop-badge');
  const scrub = document.getElementById('scrub');

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { document.getElementById('webgl-fallback').classList.remove('hidden'); return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 2.05, 1, 700);
  const ambLight = new THREE.AmbientLight(0xdce4ee, 0.85); scene.add(ambLight);
  const keyLight = new THREE.DirectionalLight(0xfff7e8, 1.30);
  keyLight.position.set(-48, 86, 54); keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -68; keyLight.shadow.camera.right = 68;
  keyLight.shadow.camera.top = 42; keyLight.shadow.camera.bottom = -42;
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x88b8f0, 0.50); rimLight.position.set(55, 42, -55); scene.add(rimLight);
  const glLeft = new THREE.PointLight(0xff3030, 0, 32); glLeft.position.set(-44.5, 6.2, 0); scene.add(glLeft);
  const glRight = new THREE.PointLight(0xff3030, 0, 32); glRight.position.set(44.5, 6.2, 0); scene.add(glRight);

  // Horizontal-fit FOV anchored to natural rink proportions (2.05:1) so big screens fill tightly and narrow screens never clip!
  const BASE_FOV = 34, REF_ASPECT = 2.05;
  function fitFov(aspect) {
    if (aspect >= REF_ASPECT) return BASE_FOV;
    const hfov = 2 * Math.atan(Math.tan(BASE_FOV * Math.PI / 360) * REF_ASPECT);
    return Math.min(72, (2 * Math.atan(Math.tan(hfov / 2) / Math.max(0.55, aspect))) * 180 / Math.PI);
  }

  function roundedShape(hx, hz, r) {
    const s = new THREE.Shape();
    s.moveTo(-hx+r,-hz); s.lineTo(hx-r,-hz); s.absarc(hx-r,-hz+r,r,-Math.PI/2,0,false);
    s.lineTo(hx,hz-r); s.absarc(hx-r,hz-r,r,0,Math.PI/2,false);
    s.lineTo(-hx+r,hz); s.absarc(-hx+r,hz-r,r,Math.PI/2,Math.PI,false);
    s.lineTo(-hx,-hz+r); s.absarc(-hx+r,-hz+r,r,Math.PI,Math.PI*1.5,false);
    return s;
  }

  function makeIceTex(th) {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
    const g = c.getContext('2d');
    const sx = x => (x + 50) / 100 * 2048, sz = z => (z + 21.25) / 42.5 * 1024, sr = r => r / 100 * 2048;
    g.fillStyle = th.iceBg; g.fillRect(0, 0, 2048, 1024);
    g.strokeStyle = 'rgba(120,145,170,0.09)'; g.lineWidth = 1.5;
    for (let i = 0; i < 160; i++) { g.beginPath(); g.arc((i*197)%2048,(i*313)%1024,25+(i%55),0.2,1.3); g.stroke(); }
    g.fillStyle = th.redLine; g.fillRect(sx(0)-9, 0, 18, 1024);
    g.fillStyle = 'rgba(255,255,255,0.6)'; for (let y = 16; y < 1024; y += 64) g.fillRect(sx(0)-4, y, 8, 28);
    g.fillStyle = th.blueLine; g.fillRect(sx(-12.5)-9, 0, 18, 1024); g.fillRect(sx(12.5)-9, 0, 18, 1024);
    g.strokeStyle = th.blueLine; g.lineWidth = 6; g.beginPath(); g.arc(sx(0), sz(0), sr(7.5), 0, Math.PI*2); g.stroke();
    g.fillStyle = th.blueLine; g.beginPath(); g.arc(sx(0), sz(0), 14, 0, Math.PI*2); g.fill();
    g.fillStyle = 'rgba(24,79,142,0.58)'; g.font = '800 32px ui-monospace, SFMono-Regular, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('UBS ARENA · NYI', sx(0), sz(4.8));
    for (const gx of [-44.5, 44.5]) {
      const dir = gx < 0 ? 1 : -1;
      g.strokeStyle = th.redLine; g.lineWidth = 6; g.beginPath(); g.moveTo(sx(gx), 0); g.lineTo(sx(gx), 1024); g.stroke();
      g.fillStyle = th.crease; g.strokeStyle = th.blueLine; g.lineWidth = 5;
      g.beginPath(); g.arc(sx(gx), sz(0), sr(3.8), dir===1?-Math.PI/2:Math.PI/2, dir===1?Math.PI/2:-Math.PI/2); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = th.redLine; g.lineWidth = 4;
      g.beginPath(); g.moveTo(sx(gx), sz(-4.5)); g.lineTo(sx(gx-dir*5.5), sz(-7.4)); g.stroke();
      g.beginPath(); g.moveTo(sx(gx), sz(4.5)); g.lineTo(sx(gx-dir*5.5), sz(7.4)); g.stroke();
    }
    for (const [cx, cz] of [[-33.5,-11],[-33.5,11],[33.5,-11],[33.5,11]]) {
      g.strokeStyle = th.redLine; g.lineWidth = 5; g.beginPath(); g.arc(sx(cx), sz(cz), sr(6.8), 0, Math.PI*2); g.stroke();
      g.fillStyle = th.redLine; g.beginPath(); g.arc(sx(cx), sz(cz), 11, 0, Math.PI*2); g.fill();
    }
    for (const [cx, cz] of [[-15.2,-11],[-15.2,11],[15.2,-11],[15.2,11]]) { g.fillStyle = th.redLine; g.beginPath(); g.arc(sx(cx), sz(cz), 10, 0, Math.PI*2); g.fill(); }
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8; tex.colorSpace = THREE.SRGBColorSpace; return tex;
  }

  const plinthMat = new THREE.MeshStandardMaterial({ color: THEMES.evening.wood, roughness: 0.72 });
  const matSlabMat = new THREE.MeshStandardMaterial({ color: THEMES.evening.mat, roughness: 0.85 });
  const iceMat = new THREE.MeshStandardMaterial({ map: makeIceTex(THEMES.evening), roughness: 0.19, metalness: 0.08, side: THREE.DoubleSide });
  const plinthGeo = new THREE.ExtrudeGeometry(roundedShape(57.2, 27.6, 11.5), { depth: 3.4, bevelEnabled: true, bevelThickness: 0.45, bevelSize: 0.45, bevelSegments: 3 });
  plinthGeo.rotateX(Math.PI/2); const plinth = new THREE.Mesh(plinthGeo, plinthMat); plinth.position.y = -0.85; plinth.receiveShadow = true; scene.add(plinth);
  const subGeo = new THREE.ExtrudeGeometry(roundedShape(53.2, 23.8, 9.2), { depth: 0.7, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.18, bevelSegments: 2 });
  subGeo.rotateX(Math.PI/2); const subSlab = new THREE.Mesh(subGeo, matSlabMat); subSlab.position.y = -0.22; subSlab.receiveShadow = true; scene.add(subSlab);
  const iceGeo = new THREE.ShapeGeometry(roundedShape(50, 21.25, 8.0), 24); iceGeo.rotateX(-Math.PI/2);
  const pa = iceGeo.attributes.position, uvs = new Float32Array(pa.count * 2);
  for (let i = 0; i < pa.count; i++) { uvs[i*2] = (pa.getX(i)+50)/100; uvs[i*2+1] = 1 - (pa.getZ(i)+21.25)/42.5; }
  iceGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  const iceMesh = new THREE.Mesh(iceGeo, iceMat); iceMesh.receiveShadow = true; iceMesh.position.y = 0.02; scene.add(iceMesh);

  const ringPts = roundedShape(50, 21.25, 8.0).getPoints(72);
  const boardMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({ color: THEMES.evening.glass, transparent: true, opacity: THEMES.evening.glassOp, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  for (let i = 0; i < ringPts.length - 1; i++) {
    const a = ringPts[i], b = ringPts[i+1], len = Math.hypot(b.x-a.x, b.y-a.y); if (len < 0.01) continue;
    const ang = -Math.atan2(b.y-a.y, b.x-a.x), mx = (a.x+b.x)/2, mz = (a.y+b.y)/2;
    const d = new THREE.Mesh(new THREE.BoxGeometry(len+0.08, 1.35, 0.25), boardMat); d.position.set(mx, 0.68, mz); d.rotation.y = ang; scene.add(d);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(len+0.06, 2.1, 0.08), glassMat); gl.position.set(mx, 2.4, mz); gl.rotation.y = ang; scene.add(gl);
  }

  // Properly proportioned, unmistakably centered NHL hockey goals (x = ±44.5, z = 0)!
  const makeNet = dir => {
    const g = new THREE.Group();
    const pm = new THREE.MeshStandardMaterial({ color: 0xd93836, roughness: 0.30, metalness: 0.25 });
    const nm = new THREE.MeshStandardMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.36, wireframe: true });
    const gx = dir * 44.5, bk = dir * 47.4, h = 3.85, hw = 3.25;
    const c = (p1, p2, r) => {
      const v1 = new THREE.Vector3(...p1), v2 = new THREE.Vector3(...p2);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, v1.distanceTo(v2), 12), pm);
      m.position.copy(v1).add(v2).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), v2.clone().sub(v1).normalize());
      m.castShadow = true; g.add(m);
    };
    c([gx,0,-hw],[gx,h,-hw],0.22); c([gx,0,hw],[gx,h,hw],0.22); c([gx,h,-hw],[gx,h,hw],0.22);
    c([gx,h,-hw],[bk,h,-hw],0.14); c([gx,h,hw],[bk,h,hw],0.14); c([bk,h,-hw],[bk,h,hw],0.14);
    c([bk,0,-hw],[bk,h,-hw],0.14); c([bk,0,hw],[bk,h,hw],0.14); c([bk,0,-hw],[bk,0,hw],0.14);
    const nb = new THREE.Mesh(new THREE.BoxGeometry(2.85, h, hw*2), nm);
    nb.position.set(gx + dir*1.45, h/2, 0); g.add(nb);
    // Goal-line red lamp beacon centered behind net (dark housing + pulsing emissive bulb + soft halo)
    const lampX = bk + dir*0.4, lampY = h + 0.55;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.18, 14), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.5 }));
    base.position.set(lampX, lampY - 0.34, 0); g.add(base);
    const lampMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0xff2a2a, emissiveIntensity: 0.25, roughness: 0.20, metalness: 0.1 });
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.44, 0.62, 16), lampMat);
    lamp.position.set(lampX, lampY, 0); g.add(lamp);
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0, depthWrite: false });
    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.35, 16, 12), haloMat);
    halo.position.set(lampX, lampY, 0); g.add(halo);
    return { g, lampMat, halo, lampPos: [lampX, lampY + 0.2, 0] };
  };
  const netLeft = makeNet(-1), netRight = makeNet(1);
  scene.add(netLeft.g); scene.add(netRight.g);
  glLeft.position.set(...netLeft.lampPos);
  glRight.position.set(...netRight.lampPos);

  const shotsGroup = new THREE.Group(), arcsGroup = new THREE.Group(), playersGroup = new THREE.Group();
  scene.add(shotsGroup); scene.add(arcsGroup); scene.add(playersGroup);
  const puckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.24, 16), getMat('#111111', { roughness: 0.35 }));
  puckMesh.castShadow = true; scene.add(puckMesh);

  function buildShotMap() {
    while (shotsGroup.children.length) shotsGroup.remove(shotsGroup.children[0]);
    if (!state.showShots) return;
    const th = THEMES[state.theme];
    SHOTS_DATA.forEach(([sx, sz, isNyi, isGoal, isSog]) => {
      const d = new THREE.Mesh(new THREE.CircleGeometry(isGoal ? 0.85 : isSog ? 0.45 : 0.28, 14),
        new THREE.MeshBasicMaterial({ color: isGoal ? th.gold : (isNyi ? th.nyiRim : th.nyrRim), transparent: true, opacity: isGoal ? 0.95 : isSog ? 0.55 : 0.25, side: THREE.DoubleSide }));
      d.rotation.x = -Math.PI/2; d.position.set(sx, isGoal ? 0.14 : 0.06, sz); shotsGroup.add(d);
    });
  }

  let activeEntities = [], activeLabelItems = [], activeChainCurves = [], activeShotCurve = null, shotTube = null, builtId = null;
  const activeScene = t => SCENES.find(s => t >= s.t0 && t < s.t1) || SCENES[SCENES.length - 1];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeIO = u => u < 0.5 ? 2*u*u : 1 - Math.pow(-2*u + 2, 2)/2;

  function makeTube(pts, r, col, op = 1) {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    return { curve, mesh: new THREE.Mesh(new THREE.TubeGeometry(curve, 22, r, 8, false), new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, transparent: op < 1, opacity: op })) };
  }

  function rebuildScene(sc) {
    builtId = sc.id;
    const th = THEMES[state.theme];
    while (playersGroup.children.length) playersGroup.remove(playersGroup.children[0]);
    while (arcsGroup.children.length) arcsGroup.remove(arcsGroup.children[0]);
    activeEntities = []; activeLabelItems = []; labelLayer.innerHTML = ''; activeChainCurves = []; shotTube = null;

    SCENES.forEach(prev => {
      if (prev.t0 >= sc.t0 || prev.kind === 'note') return;
      const t = makeTube([[prev.from[0],0.5,prev.from[1]], [(prev.from[0]+prev.to[0])/2, 0.9+prev.h, (prev.from[1]+prev.to[1])/2], [prev.to[0],1.5,prev.to[1]]], 0.14, prev.side==='nyi'?th.nyiRim:th.nyrRim, 0.30);
      arcsGroup.add(t.mesh);
    });
    if (sc.chain.length >= 2) {
      for (let i = 0; i < sc.chain.length - 1; i++) {
        const a = sc.chain[i], b = sc.chain[i+1];
        const t = makeTube([[a[0],0.28,a[1]], [(a[0]+b[0])/2,0.45,(a[1]+b[1])/2], [b[0],0.28,b[1]]], 0.20, th.teal, 0.9);
        arcsGroup.add(t.mesh); activeChainCurves.push(t.curve);
      }
    }
    if (sc.kind !== 'note') {
      const st = makeTube([[sc.from[0],0.5,sc.from[1]], [(sc.from[0]+sc.to[0])/2,1.2+sc.h,(sc.from[1]+sc.to[1])/2], [sc.to[0],1.8,sc.to[1]]], 0.30, th.gold, 1);
      st.mesh.visible = false; arcsGroup.add(st.mesh); shotTube = st.mesh; activeShotCurve = st.curve;
    } else activeShotCurve = null;

    const nyiNetX = sc.defendingSide === 'right' ? 42.2 : -42.2;
    const nyrNetX = -nyiNetX;
    const attNetX = sc.side === 'nyi' ? nyrNetX : nyiNetX;
    const zoneSign = attNetX > 0 ? 1 : -1;

    const addRig = (team, pObj, sx, sz, ex, ez, isActor, isPartner) => {
      const isNyi = team === 'nyi';
      const kit = isNyi ? NYI_KIT : NYR_KIT;
      const rig = createFieldRig({ kit, number: pObj.j, pos: pObj.pos, isActor, isPartner, idHash: Number(pObj.j) || 1 });
      rig.setBody(state.realBody);
      playersGroup.add(rig.root);
      activeEntities.push({ rig, pos: pObj.pos, sx, sz, ex, ez, isActor, isPartner, isGoalie: pObj.pos === 'G', phase: (Number(pObj.j)||1) * 0.7 });
      if (state.showNames) {
        const border = isActor ? '#d97706' : (isPartner ? '#0d9488' : (isNyi ? '#ea580c' : '#2563eb'));
        const el = document.createElement('div');
        el.textContent = pObj.n;
        el.style.cssText = 'position:absolute;transform:translate(-50%,-100%);padding:1px 6px;border-radius:5px;font:700 10px/1.35 ui-monospace,SFMono-Regular,monospace;white-space:nowrap;background:#ffffff;color:#0f172a;border:1.5px solid ' + border + ';box-shadow:0 1px 4px rgba(0,0,0,0.38);pointer-events:none;z-index:' + (isActor?30:isPartner?20:10) + ';';
        labelLayer.appendChild(el);
        activeLabelItems.push({ el, rig, yOff: pObj.pos === 'G' ? 6.0 : 5.6 });
      }
    };

    addRig('nyi', sc.goalieNyi, nyiNetX, 0, nyiNetX, sc.side==='nyr'?clamp(sc.from[1]*0.25,-1.6,1.6):0, sc.id==='chg', false);
    if (!sc.nyrNoGoalie && sc.goalieNyr) {
      addRig('nyr', sc.goalieNyr, nyrNetX, 0, nyrNetX, sc.side==='nyi'?clamp(sc.from[1]*0.25,-1.6,1.6):0, false, false);
    }

    const place = (team, list) => {
      const isAtt = team === sc.side;
      list.forEach((p, i) => {
        const isActor = isAtt && p.n === sc.actor;
        const isPartner = isAtt && sc.partner && p.n === sc.partner;
        const spreadZ = list.length === 1 ? 0 : -14 + i * (28 / (list.length - 1));
        const sx = isActor ? (sc.chain[0]?.[0] ?? sc.from[0] - zoneSign*8) : isPartner ? (sc.chain[Math.max(0,sc.chain.length-2)]?.[0] ?? sc.from[0]-zoneSign*12) : (attNetX - zoneSign*(isAtt ? 18+(i%3)*8 : 6+(i%3)*7));
        const sz = isActor ? (sc.chain[0]?.[1] ?? sc.from[1]) : isPartner ? (sc.chain[Math.max(0,sc.chain.length-2)]?.[1] ?? (sc.from[1]>0?sc.from[1]-6:sc.from[1]+6)) : spreadZ;
        const ex = isActor ? sc.from[0] : isPartner ? sc.from[0]-zoneSign*6 : sx + zoneSign*(isAtt?5:2);
        const ez = isActor ? sc.from[1] : isPartner ? sc.from[1]+(sc.from[1]>0?-4:4) : sz*0.88;
        addRig(team, p, clamp(sx,-43,43), clamp(sz,-19.5,19.5), clamp(ex,-43,43), clamp(ez,-19.5,19.5), isActor, isPartner);
      });
    };
    place('nyi', sc.nyi);
    place('nyr', sc.nyr);

    document.getElementById('pool-stats').textContent = \`Pool: \${matCache.size} mats · \${numTexCache.size} number decals · \${activeEntities.length} active rigs\`;
    document.getElementById('roster-readout').innerHTML =
      \`<div><span class="font-bold text-orange-500">NYI (\${sc.nyi.length}+G):</span> \${sc.nyi.map(x=>x.n).join(', ')}, \${sc.goalieNyi.n}</div>\` +
      \`<div><span class="font-bold text-blue-500">NYR (\${sc.nyr.length}\${sc.nyrNoGoalie?' EN':'+G'}):</span> \${sc.nyr.map(x=>x.n).join(', ')}\${sc.nyrNoGoalie?' (Empty Net)':', '+sc.goalieNyr.n}</div>\`;
  }

  function updateLabels(w, h) {
    for (const item of activeLabelItems) {
      const p = new THREE.Vector3(item.rig.root.position.x, item.yOff, item.rig.root.position.z);
      p.project(camera);
      if (p.z < -1 || p.z > 1) { item.el.style.display = 'none'; }
      else {
        item.el.style.display = 'block';
        item.el.style.left = ((p.x * 0.5 + 0.5) * w).toFixed(1) + 'px';
        item.el.style.top = ((-p.y * 0.5 + 0.5) * h).toFixed(1) + 'px';
      }
    }
  }

  function applyTheme() {
    const th = THEMES[state.theme];
    scene.background = new THREE.Color(th.bg);
    plinthMat.color.setHex(th.wood); matSlabMat.color.setHex(th.mat);
    iceMat.map.dispose(); iceMat.map = makeIceTex(th); iceMat.needsUpdate = true;
    glassMat.color.setHex(th.glass); glassMat.opacity = th.glassOp;
    ambLight.intensity = th.hemi; keyLight.intensity = th.dir;
    ['stage-caption', 'stage-note'].forEach(id => {
      const el = document.getElementById(id);
      el.style.color = th.muted;
      el.style.background = th.pillBg;
    });
    document.querySelectorAll('.zoom-btn').forEach(btn => {
      btn.style.background = th.ctrlBg;
      btn.style.color = th.ctrlFg;
      btn.style.borderColor = th.ctrlBorder;
    });
    builtId = null; buildShotMap();
  }

  function draw() {
    const rect = stageFrame.getBoundingClientRect();
    const w = Math.max(220, Math.round(rect.width)), h = Math.max(200, Math.round(rect.height));
    const aspect = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    camera.fov = fitFov(aspect);
    camera.updateProjectionMatrix();

    const sc = activeScene(state.time);
    const u = clamp((state.time - sc.t0) / (sc.t1 - sc.t0), 0, 1);
    const ep = easeIO(clamp(u / 0.85, 0, 1));
    if (builtId !== sc.id) rebuildScene(sc);

    const buildShare = activeChainCurves.length ? 0.52 : 0;
    const shotProg = buildShare > 0 ? clamp((u - buildShare) / (1 - buildShare), 0, 1) : u;
    const isScored = sc.kind !== 'note' && shotProg >= 0.72;

    for (const e of activeEntities) {
      const nx = e.sx + (e.ex - e.sx) * ep, nz = e.sz + (e.ez - e.sz) * ep;
      e.rig.root.position.set(nx, 0, nz);
      const dx = e.ex - e.sx, dz = e.ez - e.sz, dist = Math.hypot(dx, dz);
      if (e.isGoalie) {
        e.rig.root.rotation.y = sc.defendingSide === 'right' ? Math.PI : 0;
        e.rig.setPose(POSES.goalie);
      } else {
        const yaw = dist > 0.4 ? -Math.atan2(dz, dx) : -Math.atan2(sc.to[1] - nz, sc.to[0] - nx);
        e.rig.root.rotation.y = yaw;
        const movingAmp = dist > 0.5 && u < 0.85 ? clamp(dist / 10, 0.45, 1.0) : 0;
        let pose = movingAmp > 0 ? hockeySkatePose(state.time * 7.8 + e.phase, movingAmp) : POSES.glide;
        if (e.isActor && sc.kind !== 'note' && shotProg > 0 && shotProg < 0.48) {
          pose = lerpPose(pose, POSES.shoot, Math.sin((shotProg / 0.48) * Math.PI));
        }
        e.rig.setPose(pose);
      }
    }

    if (sc.kind === 'note') { puckMesh.visible = false; }
    else if (shotProg > 0 && activeShotCurve) {
      puckMesh.visible = true; if (shotTube) shotTube.visible = true;
      puckMesh.position.copy(activeShotCurve.getPoint(Math.min(1, shotProg)));
    } else if (activeChainCurves.length) {
      puckMesh.visible = true; if (shotTube) shotTube.visible = false;
      const idx = Math.min(activeChainCurves.length-1, Math.floor(clamp(u/buildShare,0,1)*activeChainCurves.length));
      puckMesh.position.copy(activeChainCurves[idx].getPoint(clamp((u/buildShare)*activeChainCurves.length - idx, 0, 1)));
    }

    // Dynamic presentation cameras: Broadcast (TV pan) & Follow Puck (cinematic track)
    if (state.camMode === 'broadcast' || state.camMode === 'puck') {
      const px = puckMesh.visible ? puckMesh.position.x : sc.from[0];
      const pz = puckMesh.visible ? puckMesh.position.z : sc.from[1];
      const goalX = sc.to[0];
      const k = 0.09;
      if (state.camMode === 'broadcast') {
        const tgtTx = clamp(px * 0.55 + goalX * 0.25, -24, 24);
        const tgtTz = clamp(pz * 0.28, -5, 5);
        const tgtYaw = clamp(-tgtTx * 0.0085, -0.26, 0.26);
        const tgtRadius = shotProg > 0 ? 74 : 88;
        state.tx += (tgtTx - state.tx) * k;
        state.tz += (tgtTz - state.tz) * k;
        state.yaw += (tgtYaw - state.yaw) * k;
        state.pitch += (0.50 - state.pitch) * k;
        state.radius += (tgtRadius - state.radius) * k;
      } else {
        const tgtTx = clamp(px * 0.8 + goalX * 0.2, -38, 38);
        const tgtTz = clamp(pz * 0.65, -14, 14);
        const sign = goalX >= 0 ? -1 : 1;
        const tgtYaw = sign * 0.42 + clamp(pz * 0.012, -0.18, 0.18);
        const tgtRadius = shotProg > 0 ? 36 : 46;
        state.tx += (tgtTx - state.tx) * k;
        state.tz += (tgtTz - state.tz) * k;
        state.yaw += (tgtYaw - state.yaw) * k;
        state.pitch += (0.34 - state.pitch) * k;
        state.radius += (tgtRadius - state.radius) * k;
      }
    }

    const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch), cy = Math.cos(state.yaw), sy = Math.sin(state.yaw);
    camera.position.set(state.tx + state.radius*cp*sy, 1 + state.radius*sp, state.tz + state.radius*cp*cy);
    camera.lookAt(state.tx, 1.0, state.tz);

    const tgtSideX = sc.defendingSide === 'right' ? (sc.side==='nyi'?-44.5:44.5) : (sc.side==='nyi'?44.5:-44.5);
    const pulse = isScored ? Math.abs(Math.sin(state.time * 18)) : 0;
    const pL = tgtSideX < 0 ? pulse : 0, pR = tgtSideX > 0 ? pulse : 0;
    glLeft.intensity = 7.5 * pL;
    glRight.intensity = 7.5 * pR;
    netLeft.lampMat.emissiveIntensity = 0.22 + 3.4 * pL;
    netLeft.lampMat.color.setHex(pL > 0.35 ? 0xff7066 : 0x991b1b);
    netLeft.halo.material.opacity = 0.38 * pL;
    netLeft.halo.scale.setScalar(0.85 + 0.55 * pL);
    netRight.lampMat.emissiveIntensity = 0.22 + 3.4 * pR;
    netRight.lampMat.color.setHex(pR > 0.35 ? 0xff7066 : 0x991b1b);
    netRight.halo.material.opacity = 0.38 * pR;
    netRight.halo.scale.setScalar(0.85 + 0.55 * pR);

    renderer.render(scene, camera);
    updateLabels(w, h);

    const score = isScored || sc.kind === 'note' ? sc.scoreAfter : sc.scoreBefore;
    document.getElementById('score-pill').textContent = \`NYR \${score.replace('–', ' – NYI ')}\`;
    document.getElementById('clock-pill').textContent = sc.clock;
    document.getElementById('strength-pill').textContent = sc.strength;
    document.getElementById('commentary').textContent = sc.note;
    document.getElementById('time-readout').textContent = \`\${state.time.toFixed(2)}s\`;
    scrub.value = state.time.toFixed(2);
    document.getElementById('play-btn').textContent = state.playing ? 'Pause' : (state.time>=30 ? 'Replay' : 'Play 30s');
    const b = document.getElementById('goal-banner'), bt = document.getElementById('goal-banner-text');
    bt.textContent = sc.banner;
    bt.style.background = sc.side==='nyi' ? 'rgba(24,79,142,0.92)' : 'rgba(29,48,92,0.92)';
    bt.style.color = '#fffdf8'; bt.style.borderColor = sc.side==='nyi' ? '#f08c32' : THEMES[state.theme].goldHex;
    b.style.opacity = (isScored || (sc.kind==='note' && u>0.2 && u<0.9)) ? '1' : '0';
    document.querySelectorAll('.scene-btn').forEach((el, i) => { el.style.background = SCENES[i].id===sc.id ? 'var(--accent)' : 'transparent'; });
  }

  function setLoopBadge(running) { loopBadge.textContent = running ? 'PLAYING' : 'IDLE'; loopBadge.style.color = running ? THEMES[state.theme].goldHex : ''; }
  function stopAnimation() {
    if (state.rafId != null) { cancelAnimationFrame(state.rafId); state.rafId = null; }
    if (state.timerId != null) { clearTimeout(state.timerId); state.timerId = null; }
    setLoopBadge(false);
  }
  function startLoop() {
    draw(); if (!state.playing && !state.targetCam) { stopAnimation(); return; }
    setLoopBadge(true); if (state.rafId != null || state.timerId != null) return;
    let last = Date.now(), pending = false;
    const schedule = () => {
      if (pending) return; pending = true; let fired = false;
      const run = () => { if (fired) return; fired = true; pending = false; if (state.rafId!=null){cancelAnimationFrame(state.rafId);state.rafId=null;} if (state.timerId!=null){clearTimeout(state.timerId);state.timerId=null;} tick(); };
      if (typeof requestAnimationFrame === 'function') state.rafId = requestAnimationFrame(run);
      state.timerId = setTimeout(run, 45);
    };
    const tick = () => {
      const now = Date.now(), dt = clamp((now-last)/1000, 0.016, 0.06); last = now;
      let busy = false;
      if (state.playing) { state.time += dt; if (state.time >= 30) { if (state.loop) state.time = 0; else { state.time = 30; state.playing = false; } } if (state.playing) busy = true; }
      if (state.targetCam) {
        const k = 1 - Math.pow(0.001, dt); let moved = false;
        for (const key of ['yaw','pitch','radius','tx','tz']) { const d = state.targetCam[key] - state[key]; if (Math.abs(d) > 0.02) { state[key] += d*k; moved = true; } else state[key] = state.targetCam[key]; }
        if (moved) busy = true; else state.targetCam = null;
      }
      try { draw(); } catch (e) { console.error(e); stopAnimation(); return; }
      if (busy) schedule(); else stopAnimation();
    };
    schedule();
  }

  function syncUI() {
    const th = THEMES[state.theme];
    document.querySelectorAll('[data-theme-btn]').forEach(b => { const on = b.dataset.themeBtn === state.theme; b.style.background = on ? 'var(--primary)' : 'transparent'; b.style.color = on ? 'var(--primary-foreground)' : 'var(--muted-foreground)'; });
    document.querySelectorAll('.ar-btn').forEach(b => { const on = b.dataset.ar === state.aspectMode; b.style.background = on ? 'var(--primary)' : 'transparent'; b.style.color = on ? 'var(--primary-foreground)' : 'var(--muted-foreground)'; });
    document.querySelectorAll('.cam-btn').forEach(b => {
      const on = (b.dataset.cam === 'broadcast' && state.camMode === 'broadcast') || (b.dataset.cam === 'puck' && state.camMode === 'puck');
      b.style.background = on ? '#d97706' : 'transparent';
      b.style.color = on ? '#ffffff' : '';
      b.style.borderColor = on ? '#d97706' : '';
    });
    document.getElementById('shots-btn').textContent = state.showShots ? 'Shots: On' : 'Shots: Off';
    document.getElementById('body-btn').textContent = state.realBody ? 'Body: On' : 'Body: Off';
    document.getElementById('labels-btn').textContent = state.showNames ? 'Names: On' : 'Names: Off';
    document.getElementById('loop-btn').textContent = state.loop ? 'Loop: On' : 'Loop: Off';
    document.getElementById('legend-bar').innerHTML =
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:#184f8e"></span>NYI</span>\` +
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:#f2f3f5;border:1px solid #1d4ed8"></span>NYR</span>\` +
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:\${th.goldHex}"></span>Shot/Goal</span>\` +
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:\${th.tealHex}"></span>Lead-in</span>\`;
  }

  document.getElementById('scene-list').innerHTML = SCENES.map((s, i) => \`
    <button data-sc="\${i}" class="scene-btn w-full text-left px-3.5 py-2 flex items-center justify-between gap-2 transition hover:opacity-90">
      <div class="min-w-0"><div class="text-xs font-medium truncate">\${s.title}</div><div class="text-[11px] font-mono text-[var(--muted-foreground)]">\${s.clock} · \${s.scoreAfter} · \${s.strength}</div></div>
      <span class="text-[11px] font-mono text-[var(--muted-foreground)] shrink-0">\${s.t0.toFixed(1)}s</span>
    </button>\`).join('');
  document.querySelectorAll('.scene-btn').forEach(b => b.addEventListener('click', () => { const sc = SCENES[Number(b.dataset.sc)]; state.time = sc.t0; state.playing = true; syncUI(); startLoop(); }));
  document.getElementById('play-btn').addEventListener('click', () => { if (state.playing) { state.playing = false; stopAnimation(); draw(); } else { if (state.time >= 30) state.time = 0; state.playing = true; startLoop(); } });
  document.getElementById('loop-btn').addEventListener('click', () => { state.loop = !state.loop; syncUI(); });
  scrub.addEventListener('input', () => { state.playing = false; state.time = Number(scrub.value); stopAnimation(); draw(); });
  document.getElementById('shots-btn').addEventListener('click', () => { state.showShots = !state.showShots; syncUI(); buildShotMap(); draw(); });
  document.getElementById('body-btn').addEventListener('click', () => { state.realBody = !state.realBody; activeEntities.forEach(e => e.rig.setBody(state.realBody)); syncUI(); draw(); });
  document.getElementById('labels-btn').addEventListener('click', () => { state.showNames = !state.showNames; builtId = null; syncUI(); draw(); });
  document.querySelectorAll('[data-theme-btn]').forEach(b => b.addEventListener('click', () => { state.theme = b.dataset.themeBtn; applyTheme(); syncUI(); draw(); }));
  document.querySelectorAll('.ar-btn').forEach(b => b.addEventListener('click', () => {
    const mode = b.dataset.ar;
    state.aspectMode = mode;
    stageFrame.classList.remove('ar-21-9','ar-16-9','ar-16-10','ar-4-3','ar-1-1');
    if (mode !== 'auto') stageFrame.classList.add('ar-' + mode);
    syncUI();
    draw();
    setTimeout(draw, 190);
  }));

  // Zoom / Reset buttons (explicitly theme-synced & exit dynamic follow mode)
  document.getElementById('zoom-in').addEventListener('click', () => { state.camMode = 'manual'; state.targetCam = { yaw: state.yaw, pitch: state.pitch, radius: clamp(state.radius * 0.78, 18, 260), tx: state.tx, tz: state.tz }; syncUI(); startLoop(); });
  document.getElementById('zoom-out').addEventListener('click', () => { state.camMode = 'manual'; state.targetCam = { yaw: state.yaw, pitch: state.pitch, radius: clamp(state.radius * 1.28, 18, 260), tx: state.tx, tz: state.tz }; syncUI(); startLoop(); });
  document.getElementById('cam-reset').addEventListener('click', () => { state.camMode = 'manual'; state.targetCam = { ...DEFAULT_CAM }; syncUI(); startLoop(); });

  document.querySelectorAll('.cam-btn').forEach(b => b.addEventListener('click', () => {
    const m = b.dataset.cam;
    const sc = activeScene(state.time);
    if (m === 'broadcast' || m === 'puck') {
      state.camMode = m; state.targetCam = null; syncUI(); draw(); startLoop(); return;
    }
    state.camMode = 'manual';
    if (m === 'full') state.targetCam = { ...DEFAULT_CAM };
    else if (m === 'close') state.targetCam = { yaw: -0.55, pitch: 0.30, radius: 26, tx: sc.from[0], tz: sc.from[1] };
    else if (m === 'left') state.targetCam = { yaw: -0.25, pitch: 0.56, radius: 68, tx: -34, tz: 0 };
    else if (m === 'right') state.targetCam = { yaw: 0.25, pitch: 0.56, radius: 68, tx: 34, tz: 0 };
    else if (m === 'top') state.targetCam = { yaw: 0, pitch: 1.44, radius: 155, tx: 0, tz: 0 };
    syncUI(); startLoop();
  }));

  // Pointer orbit + 2-finger pinch-to-zoom (mobile & desktop!)
  const ptrs = new Map();
  let lastPinchDist = null, lx = 0, ly = 0;
  mount.addEventListener('pointerdown', e => {
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    mount.setPointerCapture(e.pointerId);
    state.targetCam = null;
    if (state.camMode !== 'manual') { state.camMode = 'manual'; syncUI(); }
    if (ptrs.size === 1) { lx = e.clientX; ly = e.clientY; }
    else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      lastPinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });
  mount.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) {
      state.yaw -= (e.clientX - lx) * 0.008;
      state.pitch = clamp(state.pitch + (e.clientY - ly) * 0.007, 0.14, 1.46);
      lx = e.clientX; ly = e.clientY; draw();
    } else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (lastPinchDist && d > 0) {
        state.radius = clamp(state.radius * (lastPinchDist / d), 18, 260);
        draw();
      }
      lastPinchDist = d;
    }
  });
  const endPtr = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) lastPinchDist = null; };
  mount.addEventListener('pointerup', endPtr);
  mount.addEventListener('pointercancel', endPtr);
  mount.addEventListener('wheel', e => {
    e.preventDefault();
    if (state.camMode !== 'manual') { state.camMode = 'manual'; syncUI(); }
    state.radius = clamp(state.radius + e.deltaY * 0.08, 18, 260);
    state.targetCam = null; draw();
  }, { passive: false });
  // Theater / full-width toggle (breaks out of max-w-7xl & moves sidebar to 3-col row below)
  const pageShell = document.getElementById('page-shell');
  const viewerCol = document.getElementById('viewer-col');
  const sideCol = document.getElementById('side-col');
  const theaterBtn = document.getElementById('theater-btn');
  const fsBtn = document.getElementById('fs-btn');
  const stageFsBtn = document.getElementById('stage-fs-btn');
  function applyTheater() {
    if (state.theater) {
      pageShell.classList.remove('max-w-7xl');
      pageShell.classList.add('max-w-none');
      viewerCol.classList.remove('lg:col-span-8');
      viewerCol.classList.add('lg:col-span-12');
      sideCol.classList.remove('lg:col-span-4', 'space-y-3');
      sideCol.classList.add('lg:col-span-12', 'grid', 'grid-cols-1', 'md:grid-cols-3', 'gap-3');
      stageFrame.style.maxHeight = '78vh';
      theaterBtn.textContent = 'Exit Theater';
      theaterBtn.style.background = '#d97706';
      theaterBtn.style.color = '#ffffff';
      theaterBtn.style.borderColor = '#d97706';
    } else {
      pageShell.classList.add('max-w-7xl');
      pageShell.classList.remove('max-w-none');
      viewerCol.classList.add('lg:col-span-8');
      viewerCol.classList.remove('lg:col-span-12');
      sideCol.classList.add('lg:col-span-4', 'space-y-3');
      sideCol.classList.remove('lg:col-span-12', 'grid', 'grid-cols-1', 'md:grid-cols-3', 'gap-3');
      stageFrame.style.maxHeight = '';
      theaterBtn.textContent = 'Theater';
      theaterBtn.style.background = '';
      theaterBtn.style.color = '';
      theaterBtn.style.borderColor = '';
    }
    draw();
    setTimeout(draw, 190);
  }
  theaterBtn.addEventListener('click', () => { state.theater = !state.theater; applyTheater(); });

  // Native Fullscreen API (with graceful fallback if sandbox blocks it)
  function isFs() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function syncFsButtons() {
    const on = isFs();
    fsBtn.textContent = on ? 'Exit FS' : 'Fullscreen';
    stageFsBtn.textContent = on ? '×' : 'FS';
  }
  function toggleFullscreen() {
    try {
      if (isFs()) {
        if (document.exitFullscreen) document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else {
        if (stageFrame.requestFullscreen) stageFrame.requestFullscreen().catch(() => {});
        else if (stageFrame.webkitRequestFullscreen) stageFrame.webkitRequestFullscreen();
      }
    } catch (e) {}
  }
  fsBtn.addEventListener('click', toggleFullscreen);
  stageFsBtn.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', () => { syncFsButtons(); draw(); setTimeout(draw, 120); });
  document.addEventListener('webkitfullscreenchange', () => { syncFsButtons(); draw(); setTimeout(draw, 120); });

  window.addEventListener('resize', draw);
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => { draw(); }).observe(stageFrame);
  }

  applyTheme(); syncUI(); syncFsButtons(); startLoop();
})();
</script>
</body>
</html>
`.replace('/*__THREE_INLINE__*/', () => three);

const outPath = path.join(ART, 'nhl_live_frame_rig_30s.html');
fs.writeFileSync(outPath, html, 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if (scripts.length !== 2) throw new Error('Expected 2 scripts, got ' + scripts.length);
new Function(scripts[1][1]);
console.log('Rebuilt:', outPath, 'bytes:', fs.statSync(outPath).size, 'SYNTAX OK');

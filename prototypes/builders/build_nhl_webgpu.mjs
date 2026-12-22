import fs from 'node:fs';
import path from 'node:path';

const ART = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/b7526f82-17e1-4609-b828-aa3637c4c6fb';
const DATA_PATH = '/home/antigravity/jeffunglesbee-create/field-relay-nba/outbox/nhl-2026020582-coords.json';

const raw = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
const TRACKED_SCENES = JSON.parse(fs.readFileSync(path.join(ART, 'scratch/nhl_tracked_compact.json'), 'utf8'));
const babylon = fs.readFileSync(path.join(ART, 'scratch/babylon_pkg/node_modules/babylonjs/babylon.js'), 'utf8');

const toX = x => +(x / 2).toFixed(2);
const toZ = y => +(-y / 2).toFixed(2);
const shotsData = raw.shots.map(s => [toX(s.x), toZ(s.y), s.side === 'nyi' ? 1 : 0, s.type === 'goal' ? 1 : 0, s.type === 'shot-on-goal' ? 1 : 0]);

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>FIELD WebGPU — NHL NYR 3–4 (OT) NYI (Babylon.js 9.40 Tracked Rig)</title>
  <script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>
  <style>
    * { box-sizing: border-box; }
    canvas { touch-action: none; display: block; outline: none; width: 100%; height: 100%; }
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
          <span class="text-[11px] font-mono tracking-wider uppercase text-[var(--muted-foreground)]">Babylon.js 9.40 · Real 10 Hz pptReplay (2026020582)</span>
          <span id="gpu-badge" class="text-[11px] font-mono px-1.5 py-0.5 rounded border border-amber-500/40 text-amber-600 dark:text-amber-400">INIT...</span>
          <span class="text-[11px] font-mono px-1.5 py-0.5 rounded border border-emerald-500/40 text-emerald-600 dark:text-emerald-400">ALL SKATERS TRACKED</span>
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
        <!-- Toolbar -->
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
          <canvas id="gl-canvas" class="cursor-grab active:cursor-grabbing" style="touch-action:none;"></canvas>
          <div id="label-layer" class="pointer-events-none absolute inset-0 overflow-hidden"></div>

          <div class="absolute right-2.5 top-2.5 flex flex-col gap-1 z-40">
            <button id="zoom-in" title="Zoom in" class="zoom-btn w-8 h-8 rounded-md border font-mono text-sm font-bold shadow hover:opacity-90 active:scale-95 transition">+</button>
            <button id="zoom-out" title="Zoom out" class="zoom-btn w-8 h-8 rounded-md border font-mono text-sm font-bold shadow hover:opacity-90 active:scale-95 transition">−</button>
            <button id="cam-reset" title="Reset view" class="zoom-btn w-8 h-8 rounded-md border font-mono text-[10px] font-bold shadow hover:opacity-90 active:scale-95 transition">RST</button>
            <button id="stage-fs-btn" title="Toggle fullscreen" class="zoom-btn w-8 h-8 rounded-md border font-mono text-[10px] font-bold shadow hover:opacity-90 active:scale-95 transition">FS</button>
          </div>

          <div id="slowmo-badge" class="pointer-events-none absolute left-2.5 top-2.5 px-2 py-0.5 rounded font-mono text-[10px] font-bold tracking-widest border border-amber-400/60 bg-slate-900/80 text-amber-300 opacity-0 transition-opacity duration-150 z-30">SLOW-MO · 0.35×</div>
          <div id="goal-banner" class="pointer-events-none absolute inset-x-0 top-3 flex justify-center opacity-0 transition-opacity duration-150 px-12">
            <div id="goal-banner-text" class="px-3 py-1 rounded-md font-mono text-[11px] sm:text-xs font-bold tracking-wider border shadow-md text-center"></div>
          </div>
          <div id="webgl-fallback" class="hidden absolute inset-0 flex items-center justify-center p-6 text-center text-xs font-mono text-[var(--muted-foreground)]">WebGPU and WebGL2 unavailable in this preview context.</div>
          <div id="stage-caption" class="pointer-events-none absolute left-2.5 bottom-2 px-1.5 py-0.5 rounded text-[10px] sm:text-[11px] font-mono">Drag to orbit · Pinch / +/− to zoom</div>
          <div id="stage-note" class="pointer-events-none absolute right-2.5 bottom-2 px-1.5 py-0.5 rounded text-[10px] sm:text-[11px] font-mono hidden sm:block">Babylon.js 9.40 · Real 10 Hz pptReplay</div>
        </div>

        <!-- Secondary Toggle Bar -->
        <div class="flex flex-wrap items-center gap-1.5 px-3 py-2 border-t border-[var(--border)] text-xs">
          <button id="shots-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Shots: On</button>
          <button id="body-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Body: On</button>
          <button id="labels-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Names: On</button>
          <button id="slowmo-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Slow-Mo: On</button>
          <button id="loop-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Loop: Off</button>
          <div class="flex items-center gap-1 pl-1 sm:pl-2 sm:border-l border-[var(--border)] font-mono text-[10px] sm:text-[11px]">
            <button id="nyi-kit-btn" title="Cycle Islanders kit" class="px-1.5 py-0.5 rounded border border-[var(--border)] transition">NYI: 3rd</button>
            <button id="nyr-kit-btn" title="Cycle Rangers kit" class="px-1.5 py-0.5 rounded border border-[var(--border)] transition">NYR: Dark</button>
          </div>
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
                <span>0s P1</span><span>4.2s PP</span><span>8.4s P2</span><span>12.6s P2</span><span>16.8s SHG</span><span>21s 6v5</span><span>25.5s OT</span>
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
            <span class="font-mono uppercase tracking-wider text-[var(--muted-foreground)]">Engine &amp; Provenance</span>
            <span class="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">Babylon.js 9.40</span>
          </div>
          <div class="space-y-1 text-[11px] leading-relaxed">
            <div><span class="font-mono font-semibold text-sky-600 dark:text-sky-400">RENDERER:</span> Tries native <code class="font-mono">BABYLON.WebGPUEngine</code> first (WGSL), with automatic graceful fallback to <code class="font-mono">WebGL2</code> if <code class="font-mono">navigator.gpu</code> is unavailable.</div>
            <div><span class="font-mono font-semibold text-emerald-600 dark:text-emerald-400">MEASURED:</span> Real ~10 Hz <code class="font-mono">wsr.nhle.com/sprites/</code> tracking XY for <strong>every skater, both goalies, and the puck</strong> across all 7 goals (downsampled to 5 Hz &amp; interpolated smoothly), shift rosters, 122 shot dots, and <code class="font-mono">sit=0651</code> (6v5 EA).</div>
            <div><span class="font-mono font-semibold text-amber-600 dark:text-amber-400">INFERRED:</span> Puck elevation (Z), articulated limb skating/shooting pose driven by measured speed &amp; heading, and position-based body scaling.</div>
          </div>
          <div id="pool-stats" class="font-mono text-[10px] text-[var(--muted-foreground)] pt-1 border-t border-[var(--border)]"></div>
        </div>

        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          <div class="px-3.5 py-2 border-b border-[var(--border)] flex items-center justify-between text-xs">
            <span class="font-semibold">All 7 Tracked Goals (30s)</span>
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

<script>/*__BABYLON_INLINE__*/</script>
<script>
(async () => {
  const gpuBadge = document.getElementById('gpu-badge');
  const canvas = document.getElementById('gl-canvas');
  const stageFrame = document.getElementById('stage-frame');
  const labelLayer = document.getElementById('label-layer');
  const loopBadge = document.getElementById('loop-badge');
  const scrub = document.getElementById('scrub');

  if (typeof BABYLON === 'undefined') {
    document.getElementById('webgl-fallback').classList.remove('hidden');
    gpuBadge.textContent = 'NO ENGINE';
    return;
  }

  // ── 0. Initialize WebGPU first, auto-fallback to WebGL2 ────────────
  const initRect = stageFrame.getBoundingClientRect();
  canvas.width = Math.max(320, Math.round(initRect.width || 800));
  canvas.height = Math.max(200, Math.round(initRect.height || 400));
  let engine = null;
  let rendererMode = 'WebGL2';
  try {
    if (BABYLON.WebGPUEngine && await BABYLON.WebGPUEngine.IsSupportedAsync) {
      const wg = new BABYLON.WebGPUEngine(canvas, { antialias: true, adaptToDeviceRatio: true });
      await wg.initAsync();
      engine = wg;
      rendererMode = 'WebGPU';
    }
  } catch (e) {
    console.warn('WebGPU init failed, falling back to WebGL2:', e);
  }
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
  gpuBadge.className = rendererMode === 'WebGPU'
    ? 'text-[11px] font-mono px-1.5 py-0.5 rounded border border-sky-500/50 text-sky-600 dark:text-sky-400 font-semibold'
    : 'text-[11px] font-mono px-1.5 py-0.5 rounded border border-amber-500/50 text-amber-600 dark:text-amber-400';

  const scene = new BABYLON.Scene(engine);
  const c3 = hex => BABYLON.Color3.FromHexString(hex);
  const c4 = (hex, a = 1) => { const c = c3(hex); return new BABYLON.Color4(c.r, c.g, c.b, a); };

  // ── 1. Luminance-aware kit resolver ────────────────────────────────
  const luminance = hex => { const c = c3(hex); return 0.2126*c.r + 0.7152*c.g + 0.0722*c.b; };
  function resolveKit(primary, secondary, isHome) {
    if (isHome) return { jersey: primary, pants: luminance(secondary) < 0.25 ? secondary : '#122033', helmet: primary, number: luminance(primary) > 0.55 ? '#111111' : '#ffffff', outline: luminance(primary) > 0.55 ? '#ffffff' : '#111111', trim: secondary };
    return { jersey: '#f2f3f5', pants: luminance(primary) > 0.6 ? '#cfd3d9' : primary, helmet: primary, number: luminance(primary) > 0.6 ? '#1b1b1b' : primary, outline: '#ffffff', trim: secondary };
  }

  const THEMES = {
    evening: { bg: '#090d14', wood: '#1f2937', mat: '#111827', bowl: '#0f172a', bowlRim: '#1e3a5f', iceBg: '#e4eef4', redLine: '#c43b38', blueLine: '#2359a8', crease: 'rgba(65,138,205,0.34)', glass: '#ddeaf4', glassOp: 0.14, gold: '#d4b054', teal: '#2dd4bf', nyiRim: '#f08c32', nyrRim: '#3b82f6', hemi: 0.92, dir: 1.25, glow: 0.42, muted: '#e2e8f0', pillBg: 'rgba(15,23,42,0.78)', ctrlBg: 'rgba(30,41,59,0.92)', ctrlFg: '#f8fafc', ctrlBorder: '#64748b' },
    daylight: { bg: '#f2ede4', wood: '#cbb390', mat: '#d8d0c3', bowl: '#e5ddd0', bowlRim: '#b8a993', iceBg: '#edf4f8', redLine: '#b83230', blueLine: '#1d4f96', crease: 'rgba(58,128,195,0.24)', glass: '#ffffff', glassOp: 0.24, gold: '#b4821e', teal: '#0e716a', nyiRim: '#d96b1f', nyrRim: '#1d4ed8', hemi: 1.00, dir: 1.05, glow: 0.14, muted: '#1e293b', pillBg: 'rgba(255,255,255,0.82)', ctrlBg: 'rgba(255,255,255,0.94)', ctrlFg: '#0f172a', ctrlBorder: '#94a3b8' }
  };
  // Full 32-team NHL palette (primary, secondary, alt) keyed by teamAbbrev
  const NHL_PALETTE = {
    ANA: { p: '#fc4c02', s: '#000000', a: '#b9975b' },
    BOS: { p: '#ffb81c', s: '#000000', a: '#6e3a20' },
    BUF: { p: '#003087', s: '#ffb81c', a: '#111111' },
    CGY: { p: '#d2001c', s: '#f1be48', a: '#000000' },
    CAR: { p: '#cc0000', s: '#000000', a: '#a2aaad' },
    CHI: { p: '#cf0a2c', s: '#000000', a: '#ffd100' },
    COL: { p: '#6f263d', s: '#236192', a: '#a2aaad' },
    CBJ: { p: '#002654', s: '#ce1126', a: '#5b6770' },
    DAL: { p: '#006847', s: '#111111', a: '#8f8f8c' },
    DET: { p: '#ce1126', s: '#ffffff', a: '#9e1b32' },
    EDM: { p: '#041e42', s: '#ff4c00', a: '#d2b48c' },
    FLA: { p: '#041e42', s: '#c8102e', a: '#b9975b' },
    LAK: { p: '#111111', s: '#a2aaad', a: '#552583' },
    MIN: { p: '#154734', s: '#a6192e', a: '#ddcba4' },
    MTL: { p: '#af1e2d', s: '#192168', a: '#a2aaad' },
    NSH: { p: '#ffb81c', s: '#041e42', a: '#1b365d' },
    NJD: { p: '#ce1126', s: '#000000', a: '#111111' },
    NYI: { p: '#00539b', s: '#f47d30', a: '#0c2340' },
    NYR: { p: '#0038a8', s: '#ce1126', a: '#0c2340' },
    OTT: { p: '#da1a32', s: '#000000', a: '#b79257' },
    PHI: { p: '#f74902', s: '#000000', a: '#111111' },
    PIT: { p: '#000000', s: '#fcb514', a: '#ffb81c' },
    SJS: { p: '#006d75', s: '#000000', a: '#00a3ad' },
    SEA: { p: '#001628', s: '#99d9d9', a: '#355464' },
    STL: { p: '#002f87', s: '#fcb514', a: '#041e42' },
    TBL: { p: '#002868', s: '#ffffff', a: '#0077c8' },
    TOR: { p: '#00205b', s: '#ffffff', a: '#111111' },
    UTA: { p: '#010101', s: '#69b3e7', a: '#71afe5' },
    VAN: { p: '#00205b', s: '#00843d', a: '#000000' },
    VGK: { p: '#b4975a', s: '#333f42', a: '#111111' },
    WSH: { p: '#c8102e', s: '#041e42', a: '#041e42' },
    WPG: { p: '#041e42', s: '#004c97', a: '#ac162c' }
  };
  // Verified Dec 20, 2026 game override (gameId 2026020582):
  // - NYI wore white "Hometown Remix" Fisherman 3rd (teal/navy/orange wave trim, blue pants & helmets)
  // - NYR wore dark royal blue with red trim & pants
  const GAME_KIT_OVERRIDES = {
    '2026020582': {
      NYI: { label: '3rd', kit: { jersey: '#f4f6f8', pants: '#0c2340', helmet: '#0c2340', number: '#0c2340', outline: '#f06422', trim: '#007f82' } },
      NYR: { label: 'Dark', kit: resolveKit(NHL_PALETTE.NYR.p, NHL_PALETTE.NYR.s, true) }
    }
  };
  const getTeamKit = (abbrev, mode) => {
    const pal = NHL_PALETTE[abbrev] || { p: '#1e3a8a', s: '#64748b', a: '#0f172a' };
    if (mode === 'override' && GAME_KIT_OVERRIDES['2026020582']?.[abbrev]) return GAME_KIT_OVERRIDES['2026020582'][abbrev].kit;
    if (mode === 'home') return resolveKit(pal.p, pal.s, true);
    if (mode === 'away') return resolveKit(pal.p, pal.s, false);
    if (mode === 'alt') return resolveKit(pal.a || pal.s, pal.p, true);
    return resolveKit(pal.p, pal.s, true);
  };
  const SHOTS_DATA = ${JSON.stringify(shotsData)};
  const SCENES = ${JSON.stringify(TRACKED_SCENES)};

  const DEFAULT_CAM = { yaw: -0.14, pitch: 0.68, radius: 124, tx: 0, tz: 0 };
  const state = {
    theme: 'evening', time: 0.0, playing: true, loop: false, slowMo: true,
    showNames: true, showShots: true, realBody: true, aspectMode: 'auto',
    camMode: 'manual', theater: false, lastGoalKey: null, shakeT: 0,
    nyiKitMode: 'override', nyrKitMode: 'override',
    ...DEFAULT_CAM, targetCam: null, rafId: null, timerId: null
  };

  let glowLayer = null;
  try {
    glowLayer = new BABYLON.GlowLayer('glow', scene, { blurKernelSize: 28 });
    glowLayer.intensity = THEMES.evening.glow;
  } catch (e) { console.warn('GlowLayer skipped:', e); }

  // ── 2. Camera & Lights ─────────────────────────────────────────────
  const camera = new BABYLON.FreeCamera('cam', new BABYLON.Vector3(0, 75, 110), scene);
  camera.minZ = 1; camera.maxZ = 750;
  const BASE_FOV = 34 * Math.PI / 180, REF_ASPECT = 2.05;
  function fitFov(aspect) {
    if (aspect >= REF_ASPECT) return BASE_FOV;
    const hfov = 2 * Math.atan(Math.tan(BASE_FOV / 2) * REF_ASPECT);
    return Math.min(72 * Math.PI / 180, 2 * Math.atan(Math.tan(hfov / 2) / Math.max(0.55, aspect)));
  }

  const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
  hemi.intensity = THEMES.evening.hemi; hemi.diffuse = c3('#dce4ee'); hemi.groundColor = c3('#475569');
  const keyLight = new BABYLON.DirectionalLight('key', new BABYLON.Vector3(0.45, -1, -0.52), scene);
  keyLight.position = new BABYLON.Vector3(-48, 86, 54);
  keyLight.intensity = THEMES.evening.dir;
  const rimLight = new BABYLON.DirectionalLight('rim', new BABYLON.Vector3(-0.5, -0.6, 0.5), scene);
  rimLight.intensity = 0.42; rimLight.diffuse = c3('#88b8f0');

  const glLeft = new BABYLON.PointLight('glLeft', new BABYLON.Vector3(-47.8, 4.6, 0), scene);
  glLeft.diffuse = c3('#ff2a2a'); glLeft.intensity = 0; glLeft.range = 34;
  const glRight = new BABYLON.PointLight('glRight', new BABYLON.Vector3(47.8, 4.6, 0), scene);
  glRight.diffuse = c3('#ff2a2a'); glRight.intensity = 0; glRight.range = 34;

  // ── 3. Material & Jersey Number Pools ──────────────────────────────
  const matCache = new Map(), numTexCache = new Map();
  const getMat = (hex, rough = 0.72, spec = 0.14) => {
    const k = hex + '|' + rough + '|' + spec;
    if (!matCache.has(k)) {
      const m = new BABYLON.StandardMaterial('m_' + k, scene);
      m.diffuseColor = c3(hex);
      m.specularColor = new BABYLON.Color3(spec, spec, spec);
      m.specularPower = Math.max(4, (1 - rough) * 64);
      matCache.set(k, m);
    }
    return matCache.get(k);
  };
  const getNumTex = (num, fill, outline) => {
    const key = num + '|' + fill + '|' + outline;
    if (numTexCache.has(key)) return numTexCache.get(key);
    const dt = new BABYLON.DynamicTexture('num_' + key, { width: 128, height: 128 }, scene, true);
    const g = dt.getContext();
    g.clearRect(0, 0, 128, 128);
    g.font = '900 94px "Arial Black", Impact, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 12; g.strokeStyle = outline; g.lineJoin = 'round';
    g.strokeText(String(num), 64, 68); g.fillStyle = fill; g.fillText(String(num), 64, 68);
    dt.hasAlpha = true; dt.update();
    numTexCache.set(key, dt);
    return dt;
  };

  // ── 4. Rink Geometry, Visible Ice Markings & Centered Glowing Goals ─
  function roundedPoints(hx, hz, r, segs = 12) {
    const pts = [];
    const corners = [
      [hx - r, -hz + r, -Math.PI/2, 0],
      [hx - r,  hz - r, 0, Math.PI/2],
      [-hx + r, hz - r, Math.PI/2, Math.PI],
      [-hx + r, -hz + r, Math.PI, Math.PI*1.5],
    ];
    for (const [cx, cz, a0, a1] of corners) {
      for (let i = 0; i <= segs; i++) {
        const a = a0 + (a1 - a0) * (i / segs);
        pts.push(new BABYLON.Vector3(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r));
      }
    }
    return pts;
  }

  function makeRoundedSlab(name, hx, hz, r, depth, yTop, mat) {
    // Pure convex rounded-rectangle slab (no earcut dependency!)
    const ring = roundedPoints(hx, hz, r, 10);
    const n = ring.length;
    const pos = [], uvs = [], idx = [];
    // Top cap center (index 0) and ring (1..n)
    pos.push(0, 0, 0); uvs.push(0.5, 0.5);
    for (let i = 0; i < n; i++) {
      pos.push(ring[i].x, 0, ring[i].z);
      uvs.push((ring[i].x + hx) / (2 * hx), (ring[i].z + hz) / (2 * hz));
    }
    for (let i = 0; i < n; i++) {
      idx.push(0, 1 + ((i + 1) % n), 1 + i);
    }
    // Bottom cap center (baseB) and ring
    const baseB = 1 + n;
    pos.push(0, -depth, 0); uvs.push(0.5, 0.5);
    for (let i = 0; i < n; i++) {
      pos.push(ring[i].x, -depth, ring[i].z);
      uvs.push((ring[i].x + hx) / (2 * hx), (ring[i].z + hz) / (2 * hz));
    }
    for (let i = 0; i < n; i++) {
      idx.push(baseB, baseB + 1 + i, baseB + 1 + ((i + 1) % n));
    }
    // Side walls
    const baseS = pos.length / 3;
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n];
      const v0 = baseS + i * 4;
      pos.push(a.x, 0, a.z, b.x, 0, b.z, b.x, -depth, b.z, a.x, -depth, a.z);
      uvs.push(0, 1, 1, 1, 1, 0, 0, 0);
      idx.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
    }
    const vd = new BABYLON.VertexData();
    vd.positions = pos; vd.indices = idx; vd.uvs = uvs;
    const norm = [];
    BABYLON.VertexData.ComputeNormals(pos, idx, norm);
    vd.normals = norm;
    const m = new BABYLON.Mesh(name, scene);
    vd.applyToMesh(m);
    m.position.y = yTop;
    m.material = mat;
    m.material.backFaceCulling = false;
    return m;
  }

  const plinthMat = new BABYLON.StandardMaterial('plinthMat', scene); plinthMat.diffuseColor = c3(THEMES.evening.wood); plinthMat.specularColor = c3('#222222');
  const subMat = new BABYLON.StandardMaterial('subMat', scene); subMat.diffuseColor = c3(THEMES.evening.mat); subMat.specularColor = c3('#111111');
  const bowlMat = new BABYLON.StandardMaterial('bowlMat', scene); bowlMat.diffuseColor = c3(THEMES.evening.bowl); bowlMat.specularColor = c3('#111827');
  const bowlRimMat = new BABYLON.StandardMaterial('bowlRimMat', scene); bowlRimMat.diffuseColor = c3(THEMES.evening.bowlRim); bowlRimMat.specularColor = c3('#334155');
  makeRoundedSlab('bowlOuter', 72.0, 40.5, 16.5, 4.2, -3.2, bowlMat);
  makeRoundedSlab('bowlMid', 64.0, 34.0, 14.0, 3.0, -1.7, bowlRimMat);
  makeRoundedSlab('plinth', 57.2, 27.6, 11.5, 3.6, -0.35, plinthMat);
  makeRoundedSlab('subSlab', 53.2, 23.8, 9.2, 0.30, -0.05, subMat);

  function drawIceCanvas(tex, th) {
    const g = tex.getContext();
    const sx = x => (x + 50) / 100 * 2048, sz = z => (z + 21.25) / 42.5 * 1024, sr = r => r / 100 * 2048;
    g.fillStyle = th.iceBg; g.fillRect(0, 0, 2048, 1024);
    // Subtle overhead arena light pools for broadcast depth
    for (const [lx, lz, lr, a] of [[0, 0, 36, 0.16], [-32, 0, 22, 0.12], [32, 0, 22, 0.12]]) {
      const grad = g.createRadialGradient(sx(lx), sz(lz), 10, sx(lx), sz(lz), sr(lr));
      grad.addColorStop(0, \`rgba(255,255,255,\${a})\`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad; g.fillRect(0, 0, 2048, 1024);
    }
    g.strokeStyle = 'rgba(110,138,168,0.12)'; g.lineWidth = 1.6;
    for (let i = 0; i < 200; i++) { g.beginPath(); g.arc((i*197)%2048,(i*313)%1024,25+(i%55),0.2,1.3); g.stroke(); }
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
    tex.update();
  }

  const iceTex = new BABYLON.DynamicTexture('iceTex', { width: 2048, height: 1024 }, scene, true);
  drawIceCanvas(iceTex, THEMES.evening);
  const iceMat = new BABYLON.StandardMaterial('iceMat', scene);
  iceMat.diffuseTexture = iceTex; iceMat.specularColor = new BABYLON.Color3(0.46, 0.50, 0.56); iceMat.specularPower = 68;
  iceMat.backFaceCulling = false;
  const iceMesh = BABYLON.MeshBuilder.CreateGround('ice', { width: 100, height: 42.5 }, scene);
  iceMesh.position.y = 0.02; iceMesh.material = iceMat;

  // Rounded boards with kick-plate + cap-rail broadcast trim + glass
  const ringPts = roundedPoints(50, 21.25, 8.0, 12);
  const boardMat = getMat('#f4f1ea', 0.48, 0.14);
  const kickMat = getMat('#d4a62a', 0.55, 0.10);
  const railMat = getMat('#184f8e', 0.40, 0.25);
  const glassMat = new BABYLON.StandardMaterial('glassMat', scene);
  glassMat.diffuseColor = c3(THEMES.evening.glass); glassMat.alpha = THEMES.evening.glassOp; glassMat.backFaceCulling = false;
  for (let i = 0; i < ringPts.length; i++) {
    const a = ringPts[i], b = ringPts[(i+1) % ringPts.length];
    const len = BABYLON.Vector3.Distance(a, b); if (len < 0.05) continue;
    const ang = -Math.atan2(b.z - a.z, b.x - a.x), mx = (a.x + b.x)/2, mz = (a.z + b.z)/2;
    const d = BABYLON.MeshBuilder.CreateBox('b_' + i, { width: len + 0.08, height: 1.35, depth: 0.25 }, scene);
    d.position.set(mx, 0.68, mz); d.rotation.y = ang; d.material = boardMat;
    const kp = BABYLON.MeshBuilder.CreateBox('kp_' + i, { width: len + 0.08, height: 0.20, depth: 0.28 }, scene);
    kp.position.set(mx, 0.10, mz); kp.rotation.y = ang; kp.material = kickMat;
    const rl = BABYLON.MeshBuilder.CreateBox('rl_' + i, { width: len + 0.08, height: 0.12, depth: 0.30 }, scene);
    rl.position.set(mx, 1.38, mz); rl.rotation.y = ang; rl.material = railMat;
    const gl = BABYLON.MeshBuilder.CreateBox('g_' + i, { width: len + 0.06, height: 2.1, depth: 0.08 }, scene);
    gl.position.set(mx, 2.46, mz); gl.rotation.y = ang; gl.material = glassMat;
  }

  // Procedural soft radial particle texture (zero external image fetches)
  const pDotTex = new BABYLON.DynamicTexture('pDot', { width: 64, height: 64 }, scene, true);
  {
    const pg = pDotTex.getContext();
    const gr = pg.createRadialGradient(32, 32, 2, 32, 32, 30);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.65)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    pg.fillStyle = gr; pg.fillRect(0, 0, 64, 64);
    pDotTex.hasAlpha = true; pDotTex.update();
  }
  let sprayPS = null, goalPS = null;
  try {
    sprayPS = new BABYLON.ParticleSystem('spray', 80, scene);
    sprayPS.particleTexture = pDotTex;
    sprayPS.emitter = new BABYLON.Vector3(0, 0.18, 0);
    sprayPS.minEmitBox = new BABYLON.Vector3(-0.35, 0, -0.35);
    sprayPS.maxEmitBox = new BABYLON.Vector3(0.35, 0.15, 0.35);
    sprayPS.color1 = new BABYLON.Color4(0.92, 0.97, 1, 0.72);
    sprayPS.color2 = new BABYLON.Color4(0.80, 0.92, 1, 0.45);
    sprayPS.colorDead = new BABYLON.Color4(1, 1, 1, 0);
    sprayPS.minSize = 0.22; sprayPS.maxSize = 0.52;
    sprayPS.minLifeTime = 0.18; sprayPS.maxLifeTime = 0.42;
    sprayPS.emitRate = 28;
    sprayPS.direction1 = new BABYLON.Vector3(-1.8, 1.4, -1.8);
    sprayPS.direction2 = new BABYLON.Vector3(1.8, 2.8, 1.8);
    sprayPS.gravity = new BABYLON.Vector3(0, -6.5, 0);
    sprayPS.start();

    goalPS = new BABYLON.ParticleSystem('goalBurst', 140, scene);
    goalPS.particleTexture = pDotTex;
    goalPS.emitter = new BABYLON.Vector3(0, 4.4, 0);
    goalPS.minEmitBox = new BABYLON.Vector3(-0.4, -0.2, -0.4);
    goalPS.maxEmitBox = new BABYLON.Vector3(0.4, 0.2, 0.4);
    goalPS.color1 = new BABYLON.Color4(1, 0.35, 0.20, 1);
    goalPS.color2 = new BABYLON.Color4(1, 0.85, 0.30, 0.95);
    goalPS.colorDead = new BABYLON.Color4(1, 0.2, 0.1, 0);
    goalPS.minSize = 0.28; goalPS.maxSize = 0.72;
    goalPS.minLifeTime = 0.35; goalPS.maxLifeTime = 0.85;
    goalPS.emitRate = 0;
    goalPS.direction1 = new BABYLON.Vector3(-5, 3, -5);
    goalPS.direction2 = new BABYLON.Vector3(5, 9, 5);
    goalPS.gravity = new BABYLON.Vector3(0, -9.8, 0);
    goalPS.start();
  } catch (e) { console.warn('Particles skipped:', e); }

  // Enlarged centered hockey goals with pulsing red lamp bulb + halo
  const makeNet = (dir, tag) => {
    const g = new BABYLON.TransformNode('net_' + tag, scene);
    const pm = getMat('#d93836', 0.30, 0.28);
    const nm = new BABYLON.StandardMaterial('netWire_' + tag, scene);
    nm.diffuseColor = c3('#f8fafc'); nm.alpha = 0.32; nm.wireframe = true;
    const gx = dir * 44.5, bk = dir * 47.4, h = 3.85, hw = 3.25;
    const cyl = (p1, p2, r, id) => {
      const v1 = new BABYLON.Vector3(...p1), v2 = new BABYLON.Vector3(...p2);
      const len = BABYLON.Vector3.Distance(v1, v2);
      const m = BABYLON.MeshBuilder.CreateCylinder(tag + '_' + id, { height: len, diameter: r * 2, tessellation: 10 }, scene);
      m.position.copyFrom(v1.add(v2).scale(0.5));
      const up = new BABYLON.Vector3(0, 1, 0), dv = v2.subtract(v1).normalize();
      m.rotationQuaternion = new BABYLON.Quaternion();
      BABYLON.Quaternion.FromUnitVectorsToRef(up, dv, m.rotationQuaternion);
      m.material = pm; m.parent = g;
    };
    cyl([gx,0,-hw],[gx,h,-hw],0.22,'p1'); cyl([gx,0,hw],[gx,h,hw],0.22,'p2'); cyl([gx,h,-hw],[gx,h,hw],0.22,'cb');
    cyl([gx,h,-hw],[bk,h,-hw],0.14,'t1'); cyl([gx,h,hw],[bk,h,hw],0.14,'t2'); cyl([bk,h,-hw],[bk,h,hw],0.14,'tb');
    cyl([bk,0,-hw],[bk,h,-hw],0.14,'b1'); cyl([bk,0,hw],[bk,h,hw],0.14,'b2'); cyl([bk,0,-hw],[bk,0,hw],0.14,'bb');
    const nb = BABYLON.MeshBuilder.CreateBox(tag + '_mesh', { width: 2.85, height: h, depth: hw * 2 }, scene);
    nb.position.set(gx + dir * 1.45, h / 2, 0); nb.material = nm; nb.parent = g;

    const lx = bk + dir * 0.4, ly = h + 0.55;
    const base = BABYLON.MeshBuilder.CreateCylinder(tag + '_lbase', { height: 0.18, diameterTop: 0.92, diameterBottom: 1.04, tessellation: 12 }, scene);
    base.position.set(lx, ly - 0.34, 0); base.material = getMat('#1e293b', 0.55, 0.35); base.parent = g;
    const lampMat = new BABYLON.StandardMaterial(tag + '_lmat', scene);
    lampMat.diffuseColor = c3('#991b1b'); lampMat.emissiveColor = c3('#ff2a2a').scale(0.25); lampMat.specularPower = 32;
    const lamp = BABYLON.MeshBuilder.CreateCylinder(tag + '_lbulb', { height: 0.62, diameterTop: 0.80, diameterBottom: 0.88, tessellation: 14 }, scene);
    lamp.position.set(lx, ly, 0); lamp.material = lampMat; lamp.parent = g;
    const haloMat = new BABYLON.StandardMaterial(tag + '_hmat', scene);
    haloMat.diffuseColor = c3('#ff3b30'); haloMat.emissiveColor = c3('#ff3b30'); haloMat.alpha = 0; haloMat.disableLighting = true;
    const halo = BABYLON.MeshBuilder.CreateSphere(tag + '_halo', { diameter: 2.7, segments: 12 }, scene);
    halo.position.set(lx, ly, 0); halo.material = haloMat; halo.parent = g;
    return { g, lampMat, halo, haloMat };
  };
  const netLeft = makeNet(-1, 'L'), netRight = makeNet(1, 'R');

  // ── 5. Articulated Skating FieldRig (Babylon.js) ───────────────────
  const THIGH_L = 0.85, SHIN_L = 0.88, FOOT_H = 0.16;
  const POSES = {
    glide: { lean: 0.42, sway: 0.0, tL: 0.40, kL: 0.72, xL: 0.10, tR: 0.34, kR: 0.66, xR: -0.10, aL: 0.58, eL: -0.82, aR: 0.46, eR: -0.74, stickYaw: 0.28, stickExt: 0.0, stickPitch: 0.0 },
    goalie: { lean: 0.50, sway: 0.0, tL: 0.55, kL: 1.05, xL: 0.22, tR: 0.55, kR: 1.05, xR: -0.22, aL: 0.66, eL: -0.95, aR: 0.58, eR: -0.88, stickYaw: 0.05, stickExt: 0.0, stickPitch: 0.04 },
    shoot: { lean: 0.48, sway: -0.10, tL: 0.58, kL: 0.78, xL: 0.24, tR: -0.22, kR: 0.58, xR: -0.30, aL: 0.96, eL: -0.32, aR: -0.52, eR: -0.38, stickYaw: -0.44, stickExt: 0.36, stickPitch: -0.06 },
    poke: { lean: 0.62, sway: 0.06, tL: 0.62, kL: 0.88, xL: 0.18, tR: -0.34, kR: 0.42, xR: -0.26, aL: 1.24, eL: -0.12, aR: 0.22, eR: -0.92, stickYaw: 0.02, stickExt: 1.15, stickPitch: 0.08 }
  };
  const lerpPose = (a, b, k) => { const o = {}; for (const key of Object.keys(a)) o[key] = a[key] + (b[key] - a[key]) * k; return o; };
  function hockeySkatePose(ph, amp = 1) {
    const s = Math.sin(ph), pushL = Math.max(0, s) * amp, pushR = Math.max(0, -s) * amp;
    return {
      lean: 0.46 + 0.04 * Math.abs(s) * amp,
      sway: -s * 0.11 * amp,
      tL: 0.42 - pushL * 0.76, kL: 0.76 - pushL * 0.52, xL: -0.06 - pushL * 0.44,
      tR: 0.42 - pushR * 0.76, kR: 0.76 - pushR * 0.52, xR:  0.06 + pushR * 0.44,
      aL: 0.56 - s * 0.24 * amp, eL: -0.82,
      aR: 0.56 + s * 0.24 * amp, eR: -0.82,
      stickYaw: 0.26 + s * 0.16 * amp,
      stickExt: 0.05 * Math.abs(s) * amp,
      stickPitch: 0.0
    };
  }

  let rigSeq = 0;
  function createFieldRig({ kit, number, pos, isActor, isPartner, idHash }) {
    const pfx = 'r' + (rigSeq++) + '_';
    const isG = pos === 'G';
    const root = new BABYLON.TransformNode(pfx + 'root', scene);
    const body = new BABYLON.TransformNode(pfx + 'body', scene); body.parent = root;
    const hip = new BABYLON.TransformNode(pfx + 'hip', scene); hip.parent = body;

    const mJersey = getMat(kit.jersey), mPants = getMat(kit.pants), mTrim = getMat(kit.trim);
    const mHelm = getMat(kit.helmet, 0.28, 0.28), mCage = getMat('#333842', 0.35, 0.45);
    const mSkate = getMat('#181a1f', 0.35, 0.25), mBlade = getMat('#dbeafe', 0.18, 0.75);
    const mStick = getMat(isG ? '#d8c09b' : '#26282c', 0.45, 0.18);
    const mSkin = getMat(['#8a5a3c','#a56f4c','#c68e63','#d8a982'][idHash % 4], 0.82, 0.05);

    // Mid-poly contoured pants + waist stripe + rounded jersey hem
    const pel = BABYLON.MeshBuilder.CreateCylinder(pfx + 'pel', { height: 0.42, diameterTop: 0.88, diameterBottom: 0.82, tessellation: 20 }, scene);
    pel.scaling.set(0.84, 1, 1.06); pel.material = mPants; pel.parent = hip;
    const belt = BABYLON.MeshBuilder.CreateCylinder(pfx + 'blt', { height: 0.08, diameterTop: 0.90, diameterBottom: 0.90, tessellation: 20 }, scene);
    belt.position.y = 0.16; belt.scaling.set(0.84, 1, 1.06); belt.material = mTrim; belt.parent = hip;

    const torsoPivot = new BABYLON.TransformNode(pfx + 'tp', scene); torsoPivot.position.y = 0.16; torsoPivot.parent = hip;
    // Lathed tapered athletic torso (20 segments) + subtle hem stripe
    const torsoProf = [
      new BABYLON.Vector3(0.39, 0.00, 0), new BABYLON.Vector3(0.36, 0.22, 0),
      new BABYLON.Vector3(0.41, 0.56, 0), new BABYLON.Vector3(0.49, 0.86, 0),
      new BABYLON.Vector3(0.46, 1.04, 0), new BABYLON.Vector3(0.22, 1.12, 0)
    ];
    const torso = BABYLON.MeshBuilder.CreateLathe(pfx + 'tor', { shape: torsoProf, tessellation: 20, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
    torso.scaling.set(0.88, 1, 1.08); torso.material = mJersey; torso.parent = torsoPivot;
    const hemStripe = BABYLON.MeshBuilder.CreateCylinder(pfx + 'hem', { height: 0.10, diameterTop: 0.78, diameterBottom: 0.80, tessellation: 20 }, scene);
    hemStripe.position.y = 0.08; hemStripe.scaling.set(0.89, 1, 1.09); hemStripe.material = mTrim; hemStripe.parent = torsoPivot;
    for (const z of [-0.46, 0.46]) {
      const pad = BABYLON.MeshBuilder.CreateSphere(pfx + 'pd' + z, { diameter: 0.58, segments: 14 }, scene);
      pad.position.set(0, 0.94, z); pad.scaling.set(0.95, 0.86, 1.02); pad.material = mJersey; pad.parent = torsoPivot;
    }
    const col = BABYLON.MeshBuilder.CreateTorus(pfx + 'col', { diameter: 0.46, thickness: 0.09, tessellation: 20 }, scene);
    col.position.set(0.01, 1.08, 0); col.material = mTrim; col.parent = torsoPivot;

    const nMat = new BABYLON.StandardMaterial(pfx + 'nm', scene);
    nMat.diffuseTexture = getNumTex(number, kit.number, kit.outline);
    nMat.useAlphaFromDiffuseTexture = true; nMat.disableLighting = true; nMat.emissiveTexture = nMat.diffuseTexture; nMat.backFaceCulling = false;
    const dF = BABYLON.MeshBuilder.CreatePlane(pfx + 'dF', { size: 0.56 }, scene);
    dF.position.set(0.45, 0.62, 0); dF.rotation.y = Math.PI/2; dF.material = nMat; dF.parent = torsoPivot;
    const dB = BABYLON.MeshBuilder.CreatePlane(pfx + 'dB', { size: 0.50 }, scene);
    dB.position.set(-0.45, 0.62, 0); dB.rotation.y = -Math.PI/2; dB.material = nMat; dB.parent = torsoPivot;

    const neck = BABYLON.MeshBuilder.CreateCylinder(pfx + 'nk', { height: 0.24, diameterTop: 0.30, diameterBottom: 0.36, tessellation: 14 }, scene);
    neck.position.set(0.02, 1.18, 0); neck.material = mSkin; neck.parent = torsoPivot;
    const head = new BABYLON.TransformNode(pfx + 'hd', scene); head.position.set(0.04, 1.48, 0); head.parent = torsoPivot;
    // Sculpted helmet + face/jawline + visor (skaters) or cage/mask (goalies)
    const helm = BABYLON.MeshBuilder.CreateSphere(pfx + 'hm', { diameter: 0.80, segments: 18 }, scene);
    helm.scaling.set(1.06, 0.98, 0.95); helm.material = mHelm; helm.parent = head;
    const face = BABYLON.MeshBuilder.CreateSphere(pfx + 'fc', { diameter: 0.58, segments: 14 }, scene);
    face.position.set(0.14, -0.10, 0); face.material = mSkin; face.parent = head;
    if (isG) {
      const mMask = getMat('#f1f5f9', 0.25, 0.35);
      const chin = BABYLON.MeshBuilder.CreateCylinder(pfx + 'chin', { height: 0.26, diameterTop: 0.42, diameterBottom: 0.28, tessellation: 14 }, scene);
      chin.position.set(0.28, -0.18, 0); chin.rotation.z = 0.25; chin.material = mMask; chin.parent = head;
      for (const dy of [-0.10, -0.02, 0.06]) {
        const cb = BABYLON.MeshBuilder.CreateBox(pfx + 'cb' + dy, { width: 0.05, height: 0.035, depth: 0.44 }, scene);
        cb.position.set(0.39, dy, 0); cb.material = mCage; cb.parent = head;
      }
    } else {
      const mVisor = new BABYLON.StandardMaterial(pfx + 'vis', scene);
      mVisor.diffuseColor = c3('#bae6fd'); mVisor.alpha = 0.42; mVisor.specularPower = 80;
      const visor = BABYLON.MeshBuilder.CreateCylinder(pfx + 'vsh', { height: 0.20, diameter: 0.72, tessellation: 18, arc: 0.42 }, scene);
      visor.position.set(0.08, -0.02, 0); visor.rotation.y = -Math.PI * 0.21; visor.material = mVisor; visor.parent = head;
    }

    const mkArm = (z, isLeft) => {
      const sh = new BABYLON.TransformNode(pfx + 'sh' + z, scene); sh.position.set(0, 0.94, z); sh.parent = torsoPivot;
      const up = BABYLON.MeshBuilder.CreateCylinder(pfx + 'ua' + z, { height: 0.62, diameterTop: 0.30, diameterBottom: 0.25, tessellation: 16 }, scene);
      up.position.y = -0.31; up.material = mJersey; up.parent = sh;
      const el = new BABYLON.TransformNode(pfx + 'el' + z, scene); el.position.y = -0.60; el.parent = sh;
      // Covered elbow cap so bent arms show zero gap
      const eCap = BABYLON.MeshBuilder.CreateSphere(pfx + 'ec' + z, { diameter: 0.26, segments: 12 }, scene);
      eCap.material = mJersey; eCap.parent = el;
      const fr = BABYLON.MeshBuilder.CreateCylinder(pfx + 'fa' + z, { height: 0.56, diameterTop: 0.24, diameterBottom: 0.20, tessellation: 16 }, scene);
      fr.position.y = -0.28; fr.material = mJersey; fr.parent = el;
      if (isG) {
        if (isLeft) {
          // Goalie catching glove
          const catchG = BABYLON.MeshBuilder.CreateSphere(pfx + 'cg', { diameter: 0.52, segments: 14 }, scene);
          catchG.position.set(0.08, -0.58, -0.06); catchG.scaling.set(0.75, 1.08, 1.15); catchG.material = mTrim; catchG.parent = el;
        } else {
          // Goalie rectangular blocker
          const blk = BABYLON.MeshBuilder.CreateBox(pfx + 'blk', { width: 0.44, height: 0.66, depth: 0.16 }, scene);
          blk.position.set(0.06, -0.58, 0.08); blk.material = getMat('#f8fafc', 0.4, 0.2); blk.parent = el;
        }
      } else {
        const cuff = BABYLON.MeshBuilder.CreateCylinder(pfx + 'cf' + z, { height: 0.16, diameterTop: 0.26, diameterBottom: 0.24, tessellation: 14 }, scene);
        cuff.position.y = -0.48; cuff.material = mPants; cuff.parent = el;
        const gv = BABYLON.MeshBuilder.CreateSphere(pfx + 'gv' + z, { diameter: 0.30, segments: 12 }, scene);
        gv.position.y = -0.60; gv.scaling.set(1.12, 0.92, 0.95); gv.material = mTrim; gv.parent = el;
      }
      return { sh, el };
    };
    const armL = mkArm(-0.52, true), armR = mkArm(0.52, false);

    // Tapered stick shaft + curved blade (wider paddle for goalies)
    const stickGrp = new BABYLON.TransformNode(pfx + 'stk', scene); stickGrp.parent = root;
    const shaft = BABYLON.MeshBuilder.CreateBox(pfx + 'stks', { width: isG ? 0.10 : 0.085, height: 0.09, depth: 2.38 }, scene);
    shaft.rotation.y = 0.25; shaft.position.set(0.95, 0.50, 0.68); shaft.material = mStick; shaft.parent = stickGrp;
    if (isG) {
      const paddle = BABYLON.MeshBuilder.CreateBox(pfx + 'stkp', { width: 0.26, height: 0.85, depth: 0.10 }, scene);
      paddle.position.set(1.36, 0.56, 1.62); paddle.rotation.z = -0.18; paddle.material = mStick; paddle.parent = stickGrp;
    }
    const bladeCurve = [
      new BABYLON.Vector3(1.26, 0.14, 1.72),
      new BABYLON.Vector3(1.48, 0.14, 1.80),
      new BABYLON.Vector3(1.74, 0.16, 1.78)
    ];
    const blade = BABYLON.MeshBuilder.CreateTube(pfx + 'stkb', { path: bladeCurve, radius: isG ? 0.10 : 0.075, tessellation: 10 }, scene);
    blade.scaling.set(1, 1.5, 1); blade.material = mStick; blade.parent = stickGrp;

    const mkLeg = z => {
      const th = new BABYLON.TransformNode(pfx + 'th' + z, scene); th.position.set(0, -0.10, z); th.parent = hip;
      const thM = BABYLON.MeshBuilder.CreateCylinder(pfx + 'thm' + z, { height: THIGH_L, diameterTop: 0.40, diameterBottom: 0.32, tessellation: 16 }, scene);
      thM.position.y = -THIGH_L/2; if (isG) thM.scaling.set(1.45, 1, 1.45); thM.material = mPants; thM.parent = th;
      const kn = new BABYLON.TransformNode(pfx + 'kn' + z, scene); kn.position.y = -THIGH_L; kn.parent = th;
      // Covered knee cap so deep V-strides stay seamless
      const kCap = BABYLON.MeshBuilder.CreateSphere(pfx + 'kc' + z, { diameter: isG ? 0.46 : 0.31, segments: 12 }, scene);
      kCap.material = isG ? getMat('#f8fafc', 0.38, 0.22) : mJersey; kCap.parent = kn;
      const shM = BABYLON.MeshBuilder.CreateCylinder(pfx + 'shm' + z, { height: SHIN_L, diameterTop: 0.30, diameterBottom: 0.23, tessellation: 16 }, scene);
      shM.position.y = -SHIN_L/2;
      if (isG) {
        shM.scaling.set(1.65, 1, 1.55); shM.material = getMat('#f8fafc', 0.38, 0.22);
        // Goalie box-front pad with knee rolls
        const gPad = BABYLON.MeshBuilder.CreateBox(pfx + 'gp' + z, { width: 0.24, height: SHIN_L + 0.34, depth: 0.42 }, scene);
        gPad.position.set(0.20, -SHIN_L/2 + 0.14, 0); gPad.material = getMat('#f8fafc', 0.35, 0.25); gPad.parent = kn;
        const gStripe = BABYLON.MeshBuilder.CreateBox(pfx + 'gs' + z, { width: 0.26, height: 0.14, depth: 0.43 }, scene);
        gStripe.position.set(0.20, -0.06, 0); gStripe.material = mTrim; gStripe.parent = kn;
      } else {
        shM.material = mJersey;
        // Sock stripe
        const sockS = BABYLON.MeshBuilder.CreateCylinder(pfx + 'sks' + z, { height: 0.10, diameterTop: 0.28, diameterBottom: 0.27, tessellation: 16 }, scene);
        sockS.position.y = -SHIN_L * 0.46; sockS.material = mTrim; sockS.parent = kn;
      }
      shM.parent = kn;
      // Contoured skate boot + steel runner blade
      const sk = BABYLON.MeshBuilder.CreateSphere(pfx + 'sk' + z, { diameter: 0.26, segments: 12 }, scene);
      sk.scaling.set(2.05, 0.72, 0.85); sk.position.set(0.11, -SHIN_L + 0.04, 0); sk.material = mSkate; sk.parent = kn;
      const bl = BABYLON.MeshBuilder.CreateBox(pfx + 'bl' + z, { width: 0.50, height: 0.065, depth: 0.04 }, scene);
      bl.position.set(0.11, -SHIN_L - 0.06, 0); bl.material = mBlade; bl.parent = kn;
      return { th, kn };
    };
    const legL = mkLeg(-0.22), legR = mkLeg(0.22);

    const shd = BABYLON.MeshBuilder.CreateDisc(pfx + 'shd', { radius: isG ? 1.35 : 1.05, tessellation: 18 }, scene);
    shd.rotation.x = Math.PI/2; shd.position.y = 0.03;
    const shdMat = new BABYLON.StandardMaterial(pfx + 'shdm', scene);
    shdMat.diffuseColor = c3('#020617'); shdMat.alpha = 0.34; shdMat.disableLighting = true;
    shd.material = shdMat; shd.parent = root;
    const disc = BABYLON.MeshBuilder.CreateDisc(pfx + 'disc', { radius: 0.95, tessellation: 20 }, scene);
    disc.rotation.x = Math.PI/2; disc.position.y = 0.04;
    const dMat = new BABYLON.StandardMaterial(pfx + 'dm', scene);
    dMat.diffuseColor = c3(kit.helmet); dMat.emissiveColor = c3(kit.helmet); dMat.alpha = 0.32; dMat.disableLighting = true;
    disc.material = dMat; disc.parent = root;
    if (isActor || isPartner) {
      const ring = BABYLON.MeshBuilder.CreateTorus(pfx + 'ring', { diameter: 2.7, thickness: 0.22, tessellation: 24 }, scene);
      ring.position.y = 0.08;
      const rMat = new BABYLON.StandardMaterial(pfx + 'rm', scene);
      rMat.diffuseColor = c3(isActor ? '#f59e0b' : '#2dd4bf'); rMat.emissiveColor = rMat.diffuseColor; rMat.disableLighting = true;
      ring.material = rMat; ring.parent = root;
    }

    const rig = {
      root, body, hip,
      setBody(useRealScale) {
        const hScale = !useRealScale ? 1.18 : (isG ? 1.24 : pos === 'D' ? 1.26 : 1.15);
        const wScale = !useRealScale ? 1.0  : (isG ? 1.18 : pos === 'D' ? 1.10 : 0.98);
        body.scaling.set(hScale * wScale, hScale, hScale * wScale);
        stickGrp.scaling.setAll(hScale * 0.95);
      },
      setPose(p) {
        torsoPivot.rotation.z = -p.lean; torsoPivot.rotation.x = p.sway; head.rotation.z = p.lean * 0.65;
        legL.th.rotation.z = p.tL; legL.th.rotation.x = p.xL; legL.kn.rotation.z = -p.kL;
        legR.th.rotation.z = p.tR; legR.th.rotation.x = p.xR; legR.kn.rotation.z = -p.kR;
        armL.sh.rotation.z = p.aL; armL.el.rotation.z = p.eL;
        armR.sh.rotation.z = p.aR; armR.el.rotation.z = p.eR;
        // Anchor stick to skater's lead hand & torso lean/sway so arms and shaft move as one
        const ext = p.stickExt || 0;
        stickGrp.position.set(0.28 + Math.sin(p.lean) * 0.42 + ext, 0.0, -p.sway * 0.9);
        stickGrp.rotation.y = p.stickYaw || 0;
        stickGrp.rotation.z = p.stickPitch || 0;
        const reach = (t, k, x) => (THIGH_L*Math.cos(t) + SHIN_L*Math.cos(t-k))*Math.cos(x) + FOOT_H;
        hip.position.y = Math.max(reach(p.tL, p.kL, p.xL), reach(p.tR, p.kR, p.xR));
      },
      dispose() { root.dispose(false, true); }
    };
    rig.setBody(true); rig.setPose(isG ? POSES.goalie : POSES.glide);
    return rig;
  }

  // ── 6. Puck, Shots & Tracked Scene State ───────────────────────────
  const shotsGroup = new BABYLON.TransformNode('shots', scene);
  const arcsGroup = new BABYLON.TransformNode('arcs', scene);
  const puckMesh = BABYLON.MeshBuilder.CreateCylinder('puck', { height: 0.24, diameter: 0.96, tessellation: 14 }, scene);
  puckMesh.material = getMat('#111111', 0.35, 0.22);

  function buildShotMap() {
    for (const c of [...shotsGroup.getChildren()]) c.dispose(false, true);
    if (!state.showShots) return;
    const th = THEMES[state.theme];
    SHOTS_DATA.forEach(([sx, sz, isNyi, isGoal, isSog], idx) => {
      const d = BABYLON.MeshBuilder.CreateDisc('sd_' + idx, { radius: isGoal ? 0.85 : isSog ? 0.45 : 0.28, tessellation: 12 }, scene);
      d.rotation.x = Math.PI/2; d.position.set(sx, isGoal ? 0.14 : 0.06, sz);
      const sm = new BABYLON.StandardMaterial('sdm_' + idx, scene);
      const hex = isGoal ? th.gold : (isNyi ? th.nyiRim : th.nyrRim);
      sm.diffuseColor = c3(hex); sm.emissiveColor = c3(hex); sm.alpha = isGoal ? 0.95 : isSog ? 0.55 : 0.25; sm.disableLighting = true;
      d.material = sm; d.parent = shotsGroup;
    });
  }

  let activeEntities = [], activeLabelItems = [], builtId = null;
  const activeScene = t => SCENES.find(s => t >= s.t0 && t < s.t1) || SCENES[SCENES.length - 1];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function rebuildScene(sc) {
    builtId = sc.id;
    const th = THEMES[state.theme];
    activeEntities.forEach(e => e.rig.dispose());
    for (const c of [...arcsGroup.getChildren()]) c.dispose(false, true);
    activeEntities = []; activeLabelItems = []; labelLayer.innerHTML = '';

    // Real tracked puck trail tube
    const puckPts = [];
    for (let i = 0; i < sc.frames.length; i++) {
      const p = sc.frames[i].p;
      if (p) puckPts.push(new BABYLON.Vector3(p[0], 0.24, p[1]));
    }
    if (puckPts.length >= 2) {
      const tr = BABYLON.MeshBuilder.CreateTube('trail', { path: puckPts, radius: 0.14, tessellation: 6 }, scene);
      const tm = new BABYLON.StandardMaterial('trailMat', scene);
      tm.diffuseColor = c3(th.teal); tm.emissiveColor = c3(th.teal); tm.alpha = 0.65; tm.disableLighting = true;
      tr.material = tm; tr.parent = arcsGroup;
    }

    sc.entities.forEach(meta => {
      const isNyi = meta.team === 'nyi';
      const kit = isNyi ? getTeamKit('NYI', state.nyiKitMode) : getTeamKit('NYR', state.nyrKitMode);
      const isActor = meta.n === sc.actor;
      const isPartner = sc.partner && meta.n === sc.partner;
      const rig = createFieldRig({ kit, number: meta.j, pos: meta.pos, isActor, isPartner, idHash: Number(meta.j) || 1 });
      rig.setBody(state.realBody);
      activeEntities.push({ key: meta.key, team: meta.team, rig, pos: meta.pos, isActor, isPartner, isGoalie: meta.pos === 'G', phase: (Number(meta.j)||1) * 0.7 });
      if (state.showNames) {
        const border = isActor ? '#d97706' : (isPartner ? '#0d9488' : (isNyi ? '#ea580c' : '#2563eb'));
        const el = document.createElement('div');
        el.textContent = meta.n;
        el.style.cssText = 'position:absolute;transform:translate(-50%,-100%);padding:1px 6px;border-radius:5px;font:700 10px/1.35 ui-monospace,SFMono-Regular,monospace;white-space:nowrap;background:#ffffff;color:#0f172a;border:1.5px solid ' + border + ';box-shadow:0 1px 4px rgba(0,0,0,0.38);pointer-events:none;z-index:' + (isActor?30:isPartner?20:10) + ';';
        labelLayer.appendChild(el);
        activeLabelItems.push({ el, rig, yOff: meta.pos === 'G' ? 6.0 : 5.6 });
      }
    });

    const nyiList = sc.entities.filter(e => e.team === 'nyi').map(e => e.n);
    const nyrList = sc.entities.filter(e => e.team === 'nyr').map(e => e.n);
    document.getElementById('pool-stats').textContent = \`\${rendererMode} · \${matCache.size} mats · \${activeEntities.length} tracked rigs · \${sc.frames.length} frames\`;
    document.getElementById('roster-readout').innerHTML =
      \`<div><span class="font-bold text-orange-500">NYI (\${nyiList.length}):</span> \${nyiList.join(', ')}</div>\` +
      \`<div><span class="font-bold text-blue-500">NYR (\${nyrList.length}):</span> \${nyrList.join(', ')}</div>\`;
  }

  function updateLabels(w, h) {
    const transform = scene.getTransformMatrix();
    const vp = camera.viewport.toGlobal(w, h);
    for (const item of activeLabelItems) {
      if (!item.rig.root.isEnabled()) { item.el.style.display = 'none'; continue; }
      const world = new BABYLON.Vector3(item.rig.root.position.x, item.yOff, item.rig.root.position.z);
      const proj = BABYLON.Vector3.Project(world, BABYLON.Matrix.Identity(), transform, vp);
      if (proj.z < 0 || proj.z > 1) { item.el.style.display = 'none'; }
      else {
        item.el.style.display = 'block';
        item.el.style.left = proj.x.toFixed(1) + 'px';
        item.el.style.top = proj.y.toFixed(1) + 'px';
      }
    }
  }

  function applyTheme() {
    const th = THEMES[state.theme];
    scene.clearColor = c4(th.bg, 1);
    plinthMat.diffuseColor = c3(th.wood); subMat.diffuseColor = c3(th.mat);
    bowlMat.diffuseColor = c3(th.bowl); bowlRimMat.diffuseColor = c3(th.bowlRim);
    if (glowLayer) glowLayer.intensity = th.glow;
    drawIceCanvas(iceTex, th);
    glassMat.diffuseColor = c3(th.glass); glassMat.alpha = th.glassOp;
    hemi.intensity = th.hemi; keyLight.intensity = th.dir;
    ['stage-caption', 'stage-note'].forEach(id => {
      const el = document.getElementById(id);
      el.style.color = th.muted; el.style.background = th.pillBg;
    });
    document.querySelectorAll('.zoom-btn').forEach(btn => {
      btn.style.background = th.ctrlBg; btn.style.color = th.ctrlFg; btn.style.borderColor = th.ctrlBorder;
    });
    builtId = null; buildShotMap();
  }

  let lastW = 0, lastH = 0;
  function draw() {
    const rect = stageFrame.getBoundingClientRect();
    const w = Math.max(220, Math.round(rect.width)), h = Math.max(200, Math.round(rect.height));
    const aspect = w / h;
    if (w !== lastW || h !== lastH) {
      lastW = w; lastH = h;
      engine.setSize(w, h);
    }
    camera.fov = fitFov(aspect);

    const sc = activeScene(state.time);
    const u = clamp((state.time - sc.t0) / (sc.t1 - sc.t0), 0, 1);
    if (builtId !== sc.id) rebuildScene(sc);

    const fMax = sc.frames.length - 1;
    const fPos = u * fMax;
    const f0 = Math.floor(fPos), f1 = Math.min(fMax, f0 + 1), alpha = fPos - f0;
    const fr0 = sc.frames[f0], fr1 = sc.frames[f1];
    const isScored = fPos >= sc.goalFrameIdx;
    const inSlowMo = state.slowMo && fPos >= sc.goalFrameIdx - 5 && fPos <= sc.goalFrameIdx + 4;
    const shotProg = clamp((fPos - (sc.goalFrameIdx - 4)) / 5, 0, 1);

    const interpXY = k => {
      const a = fr0[k], b = fr1[k];
      if (a && b) return [a[0] + (b[0] - a[0]) * alpha, a[1] + (b[1] - a[1]) * alpha, b[0] - a[0], b[1] - a[1]];
      if (a) return [a[0], a[1], 0, 0];
      if (b) return [b[0], b[1], 0, 0];
      return null;
    };

    const pk = interpXY('p');
    if (pk) {
      puckMesh.setEnabled(true);
      const lift = shotProg > 0 && !isScored ? Math.sin(shotProg * Math.PI) * 1.45 : 0;
      puckMesh.position.set(pk[0], 0.16 + lift, pk[1]);
    } else puckMesh.setEnabled(false);

    // Detect puck carrier (closest non-goalie within 2.8 units of live puck)
    let carrierKey = null, carrierTeam = null, bestPkDist = 2.8;
    const entityPos = new Map();
    for (const e of activeEntities) {
      const pos = interpXY(e.key);
      if (!pos) continue;
      entityPos.set(e.key, pos);
      if (pk && !e.isGoalie && !isScored) {
        const pd = Math.hypot(pos[0] - pk[0], pos[1] - pk[1]);
        if (pd < bestPkDist) { bestPkDist = pd; carrierKey = e.key; carrierTeam = e.team; }
      }
    }

    let actorPos = null, actorSpeed = 0;
    for (const e of activeEntities) {
      const pos = entityPos.get(e.key);
      if (!pos) { e.rig.root.setEnabled(false); continue; }
      e.rig.root.setEnabled(true);
      const [nx, nz, vx, vz] = pos;
      e.rig.root.position.set(nx, 0, nz);
      const speed = Math.hypot(vx, vz);
      const pkDist = pk ? Math.hypot(pk[0] - nx, pk[1] - nz) : 99;
      if (e.isActor) { actorPos = [nx, nz]; actorSpeed = speed; }
      if (e.isGoalie) {
        const gYaw = pk ? -Math.atan2(pk[1] - nz, pk[0] - nx) : (sc.defendingSide === 'right' ? Math.PI : 0);
        e.rig.root.rotation.y = gYaw;
        const gPose = { ...POSES.goalie };
        if (pk) {
          // Goalie active paddle & crouch readiness as puck nears the crease
          const ready = clamp(1 - pkDist / 16, 0, 1);
          gPose.lean = 0.48 + ready * 0.14;
          gPose.kL = 1.0 + ready * 0.28; gPose.kR = 1.0 + ready * 0.28;
          gPose.stickYaw = Math.sin(state.time * 4.2 + e.phase) * 0.10 + ready * 0.12;
          gPose.stickExt = ready * 0.22;
        }
        e.rig.setPose(gPose);
      } else {
        const moveYaw = speed > 0.08 ? -Math.atan2(vz, vx) : (pk ? -Math.atan2(pk[1] - nz, pk[0] - nx) : 0);
        e.rig.root.rotation.y = moveYaw;
        const movingAmp = speed > 0.12 ? clamp(speed / 1.4, 0.35, 1.0) : 0;
        let pose = movingAmp > 0 ? hockeySkatePose(state.time * (5.5 + movingAmp * 4.5) + e.phase, movingAmp) : { ...POSES.glide };
        // Puck-carrier stickhandling / toe-drag deke sweep
        if (pk && e.key === carrierKey) {
          const deke = Math.sin(state.time * 15 + e.phase);
          pose.stickYaw = 0.18 + deke * 0.36;
          pose.stickExt = 0.18 + 0.10 * Math.abs(deke);
          pose.aR = 0.50 + deke * 0.22;
          pose.eR = -0.68 - 0.14 * deke;
        }
        // Defensive poke-check / pass-lane stick reach when closing on puck carrier
        else if (pk && !isScored && carrierTeam && e.team !== carrierTeam && pkDist > 1.8 && pkDist < 5.6) {
          const reachK = clamp(1 - (pkDist - 1.8) / 3.8, 0, 1) * 0.85;
          pose = lerpPose(pose, POSES.poke, reachK);
          pose.stickYaw += Math.sin(state.time * 10 + e.phase) * 0.12 * reachK;
        }
        // Goal-scorer wind-up / release follow-through
        if (e.isActor && fPos >= sc.goalFrameIdx - 7 && fPos <= sc.goalFrameIdx + 2) {
          pose = lerpPose(pose, POSES.shoot, Math.sin(clamp((fPos - (sc.goalFrameIdx - 7)) / 9, 0, 1) * Math.PI));
        }
        e.rig.setPose(pose);
      }
    }

    // Update ice-spray behind actor & goal-horn spark burst at net
    if (sprayPS) {
      if (actorPos && actorSpeed > 0.35 && state.playing) {
        sprayPS.emitter.set(actorPos[0], 0.14, actorPos[1]);
        sprayPS.emitRate = clamp(actorSpeed * 40, 15, 75);
      } else sprayPS.emitRate = 0;
    }
    const goalKey = isScored ? sc.id : null;
    if (goalKey && state.lastGoalKey !== goalKey) {
      state.lastGoalKey = goalKey;
      state.shakeT = 0.35;
      if (goalPS) {
        goalPS.emitter.set(sc.goalPos[0] < 0 ? -47.8 : 47.8, 4.4, 0);
        goalPS.emitRate = 180;
        setTimeout(() => { if (goalPS) goalPS.emitRate = 0; }, 420);
      }
    } else if (!isScored && state.lastGoalKey === sc.id) {
      state.lastGoalKey = null;
    }

    if (state.camMode === 'broadcast' || state.camMode === 'puck') {
      const px = pk ? pk[0] : sc.shotFrom[0], pz = pk ? pk[1] : sc.shotFrom[1], goalX = sc.goalPos[0], k = 0.09;
      if (state.camMode === 'broadcast') {
        const tgtTx = clamp(px * 0.55 + goalX * 0.25, -24, 24), tgtTz = clamp(pz * 0.28, -5, 5);
        state.tx += (tgtTx - state.tx) * k; state.tz += (tgtTz - state.tz) * k;
        state.yaw += (clamp(-tgtTx * 0.0085, -0.26, 0.26) - state.yaw) * k;
        state.pitch += (0.50 - state.pitch) * k; state.radius += ((shotProg > 0 ? 74 : 88) - state.radius) * k;
      } else {
        const tgtTx = clamp(px * 0.8 + goalX * 0.2, -38, 38), tgtTz = clamp(pz * 0.65, -14, 14);
        const sign = goalX >= 0 ? -1 : 1;
        state.tx += (tgtTx - state.tx) * k; state.tz += (tgtTz - state.tz) * k;
        state.yaw += ((sign * 0.42 + clamp(pz * 0.012, -0.18, 0.18)) - state.yaw) * k;
        state.pitch += (0.34 - state.pitch) * k; state.radius += ((shotProg > 0 ? 36 : 46) - state.radius) * k;
      }
    }

    let shX = 0, shY = 0;
    if (state.shakeT > 0 && (state.camMode === 'broadcast' || state.camMode === 'puck')) {
      const amp = state.shakeT * 1.4;
      shX = Math.sin(state.time * 95) * amp;
      shY = Math.cos(state.time * 110) * amp * 0.6;
    }

    const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch), cy = Math.cos(state.yaw), sy = Math.sin(state.yaw);
    camera.position.set(state.tx + shX + state.radius*cp*sy, 1 + shY + state.radius*sp, state.tz + state.radius*cp*cy);
    camera.setTarget(new BABYLON.Vector3(state.tx, 1.0, state.tz));

    const tgtSideX = sc.goalPos[0];
    const pulse = isScored ? Math.abs(Math.sin(state.time * 18)) : 0;
    const pL = tgtSideX < 0 ? pulse : 0, pR = tgtSideX > 0 ? pulse : 0;
    glLeft.intensity = 6.5 * pL; glRight.intensity = 6.5 * pR;
    netLeft.lampMat.emissiveColor = c3(pL > 0.35 ? '#ff7066' : '#ff2a2a').scale(0.22 + 3.0 * pL);
    netLeft.haloMat.alpha = 0.38 * pL; netLeft.halo.scaling.setAll(0.85 + 0.55 * pL);
    netRight.lampMat.emissiveColor = c3(pR > 0.35 ? '#ff7066' : '#ff2a2a').scale(0.22 + 3.0 * pR);
    netRight.haloMat.alpha = 0.38 * pR; netRight.halo.scaling.setAll(0.85 + 0.55 * pR);

    if (engine.beginFrame) engine.beginFrame();
    scene.render();
    if (engine.endFrame) engine.endFrame();
    updateLabels(w, h);

    const score = isScored ? sc.scoreAfter : sc.scoreBefore;
    document.getElementById('score-pill').textContent = \`NYR \${score.replace('–', ' – NYI ')}\`;
    document.getElementById('clock-pill').textContent = sc.clock;
    document.getElementById('strength-pill').textContent = sc.strength;
    document.getElementById('commentary').textContent = sc.note;
    document.getElementById('time-readout').textContent = \`\${state.time.toFixed(2)}s\`;
    scrub.value = state.time.toFixed(2);
    document.getElementById('play-btn').textContent = state.playing ? 'Pause' : (state.time>=30 ? 'Replay' : 'Play 30s');
    document.getElementById('slowmo-badge').style.opacity = inSlowMo ? '1' : '0';
    const b = document.getElementById('goal-banner'), bt = document.getElementById('goal-banner-text');
    bt.textContent = sc.banner;
    bt.style.background = sc.side==='nyi' ? 'rgba(24,79,142,0.92)' : 'rgba(29,48,92,0.92)';
    bt.style.color = '#fffdf8'; bt.style.borderColor = sc.side==='nyi' ? '#f08c32' : THEMES[state.theme].gold;
    b.style.opacity = isScored ? '1' : '0';
    document.querySelectorAll('.scene-btn').forEach((el, i) => { el.style.background = SCENES[i].id===sc.id ? 'var(--accent)' : 'transparent'; });
  }

  function setLoopBadge(running) { loopBadge.textContent = running ? 'PLAYING' : 'IDLE'; loopBadge.style.color = running ? THEMES[state.theme].gold : ''; }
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
      const now = Date.now(), rawDt = clamp((now-last)/1000, 0.016, 0.06); last = now;
      if (state.shakeT > 0) state.shakeT = Math.max(0, state.shakeT - rawDt);
      const scNow = activeScene(state.time);
      const uNow = clamp((state.time - scNow.t0) / (scNow.t1 - scNow.t0), 0, 1);
      const fNow = uNow * (scNow.frames.length - 1);
      const dt = (state.slowMo && fNow >= scNow.goalFrameIdx - 5 && fNow <= scNow.goalFrameIdx + 4) ? rawDt * 0.35 : rawDt;
      let busy = false;
      if (state.playing) { state.time += dt; if (state.time >= 30) { if (state.loop) state.time = 0; else { state.time = 30; state.playing = false; } } if (state.playing) busy = true; }
      if (state.targetCam) {
        const k = 1 - Math.pow(0.001, rawDt); let moved = false;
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
      b.style.background = on ? '#d97706' : 'transparent'; b.style.color = on ? '#ffffff' : ''; b.style.borderColor = on ? '#d97706' : '';
    });
    document.getElementById('shots-btn').textContent = state.showShots ? 'Shots: On' : 'Shots: Off';
    document.getElementById('body-btn').textContent = state.realBody ? 'Body: On' : 'Body: Off';
    document.getElementById('labels-btn').textContent = state.showNames ? 'Names: On' : 'Names: Off';
    document.getElementById('slowmo-btn').textContent = state.slowMo ? 'Slow-Mo: On' : 'Slow-Mo: Off';
    document.getElementById('loop-btn').textContent = state.loop ? 'Loop: On' : 'Loop: Off';
    const nyiKit = getTeamKit('NYI', state.nyiKitMode), nyrKit = getTeamKit('NYR', state.nyrKitMode);
    const modeLbl = (abbr, m) => m === 'override' ? (GAME_KIT_OVERRIDES['2026020582']?.[abbr]?.label || '3rd') : m === 'home' ? 'Home' : m === 'away' ? 'Away' : 'Alt';
    document.getElementById('nyi-kit-btn').textContent = 'NYI: ' + modeLbl('NYI', state.nyiKitMode);
    document.getElementById('nyr-kit-btn').textContent = 'NYR: ' + modeLbl('NYR', state.nyrKitMode);
    document.getElementById('legend-bar').innerHTML =
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:\${nyiKit.jersey};border:1.5px solid \${nyiKit.trim}"></span>NYI (\${modeLbl('NYI', state.nyiKitMode)})</span>\` +
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:\${nyrKit.jersey};border:1.5px solid \${nyrKit.trim}"></span>NYR (\${modeLbl('NYR', state.nyrKitMode)})</span>\` +
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:\${th.gold}"></span>Shot/Goal</span>\` +
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:\${th.teal}"></span>Puck Path</span>\`;
  }

  document.getElementById('scene-list').innerHTML = SCENES.map((s, i) => \`
    <button data-sc="\${i}" class="scene-btn w-full text-left px-3.5 py-2 flex items-center justify-between gap-2 transition hover:opacity-90">
      <div class="min-w-0"><div class="text-xs font-medium truncate">\${s.title}</div><div class="text-[11px] font-mono text-[var(--muted-foreground)]">\${s.clock} · \${s.scoreAfter} · \${s.strength}</div></div>
      <span class="text-[11px] font-mono text-[var(--muted-foreground)] shrink-0">\${s.t0.toFixed(1)}s</span>
    </button>\`).join('');
  document.querySelectorAll('.scene-btn').forEach(b => b.addEventListener('click', () => { const sc = SCENES[Number(b.dataset.sc)]; state.time = sc.t0; state.playing = true; syncUI(); startLoop(); }));
  document.getElementById('play-btn').addEventListener('click', () => { if (state.playing) { state.playing = false; stopAnimation(); draw(); } else { if (state.time >= 30) state.time = 0; state.playing = true; startLoop(); } });
  document.getElementById('slowmo-btn').addEventListener('click', () => { state.slowMo = !state.slowMo; syncUI(); draw(); });
  document.getElementById('loop-btn').addEventListener('click', () => { state.loop = !state.loop; syncUI(); });
  const KIT_CYCLE = ['override', 'home', 'away', 'alt'];
  document.getElementById('nyi-kit-btn').addEventListener('click', () => { state.nyiKitMode = KIT_CYCLE[(KIT_CYCLE.indexOf(state.nyiKitMode) + 1) % KIT_CYCLE.length]; builtId = null; syncUI(); draw(); });
  document.getElementById('nyr-kit-btn').addEventListener('click', () => { state.nyrKitMode = KIT_CYCLE[(KIT_CYCLE.indexOf(state.nyrKitMode) + 1) % KIT_CYCLE.length]; builtId = null; syncUI(); draw(); });
  scrub.addEventListener('input', () => { state.playing = false; state.time = Number(scrub.value); stopAnimation(); draw(); });
  document.getElementById('shots-btn').addEventListener('click', () => { state.showShots = !state.showShots; syncUI(); buildShotMap(); draw(); });
  document.getElementById('body-btn').addEventListener('click', () => { state.realBody = !state.realBody; activeEntities.forEach(e => e.rig.setBody(state.realBody)); syncUI(); draw(); });
  document.getElementById('labels-btn').addEventListener('click', () => { state.showNames = !state.showNames; builtId = null; syncUI(); draw(); });
  document.querySelectorAll('[data-theme-btn]').forEach(b => b.addEventListener('click', () => { state.theme = b.dataset.themeBtn; applyTheme(); syncUI(); draw(); }));
  document.querySelectorAll('.ar-btn').forEach(b => b.addEventListener('click', () => {
    const mode = b.dataset.ar; state.aspectMode = mode;
    stageFrame.classList.remove('ar-21-9','ar-16-9','ar-16-10','ar-4-3','ar-1-1');
    if (mode !== 'auto') stageFrame.classList.add('ar-' + mode);
    syncUI(); draw(); setTimeout(draw, 190);
  }));

  document.getElementById('zoom-in').addEventListener('click', () => { state.camMode = 'manual'; state.targetCam = { yaw: state.yaw, pitch: state.pitch, radius: clamp(state.radius * 0.78, 18, 260), tx: state.tx, tz: state.tz }; syncUI(); startLoop(); });
  document.getElementById('zoom-out').addEventListener('click', () => { state.camMode = 'manual'; state.targetCam = { yaw: state.yaw, pitch: state.pitch, radius: clamp(state.radius * 1.28, 18, 260), tx: state.tx, tz: state.tz }; syncUI(); startLoop(); });
  document.getElementById('cam-reset').addEventListener('click', () => { state.camMode = 'manual'; state.targetCam = { ...DEFAULT_CAM }; syncUI(); startLoop(); });

  document.querySelectorAll('.cam-btn').forEach(b => b.addEventListener('click', () => {
    const m = b.dataset.cam, sc = activeScene(state.time);
    if (m === 'broadcast' || m === 'puck') { state.camMode = m; state.targetCam = null; syncUI(); draw(); startLoop(); return; }
    state.camMode = 'manual';
    if (m === 'full') state.targetCam = { ...DEFAULT_CAM };
    else if (m === 'close') state.targetCam = { yaw: -0.55, pitch: 0.30, radius: 26, tx: sc.shotFrom[0], tz: sc.shotFrom[1] };
    else if (m === 'left') state.targetCam = { yaw: -0.25, pitch: 0.56, radius: 68, tx: -34, tz: 0 };
    else if (m === 'right') state.targetCam = { yaw: 0.25, pitch: 0.56, radius: 68, tx: 34, tz: 0 };
    else if (m === 'top') state.targetCam = { yaw: 0, pitch: 1.44, radius: 155, tx: 0, tz: 0 };
    syncUI(); startLoop();
  }));

  // Pointer orbit + 2-finger pinch-to-zoom
  const ptrs = new Map(); let lastPinchDist = null, lx = 0, ly = 0;
  canvas.addEventListener('pointerdown', e => {
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId); state.targetCam = null;
    if (state.camMode !== 'manual') { state.camMode = 'manual'; syncUI(); }
    if (ptrs.size === 1) { lx = e.clientX; ly = e.clientY; }
    else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; lastPinchDist = Math.hypot(a.x - b.x, a.y - b.y); }
  });
  canvas.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) {
      state.yaw -= (e.clientX - lx) * 0.008;
      state.pitch = clamp(state.pitch + (e.clientY - ly) * 0.007, 0.14, 1.46);
      lx = e.clientX; ly = e.clientY; draw();
    } else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (lastPinchDist && d > 0) { state.radius = clamp(state.radius * (lastPinchDist / d), 18, 260); draw(); }
      lastPinchDist = d;
    }
  });
  const endPtr = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) lastPinchDist = null; };
  canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    if (state.camMode !== 'manual') { state.camMode = 'manual'; syncUI(); }
    state.radius = clamp(state.radius + e.deltaY * 0.08, 18, 260);
    state.targetCam = null; draw();
  }, { passive: false });

  // Theater / Fullscreen / ResizeObserver
  const pageShell = document.getElementById('page-shell'), viewerCol = document.getElementById('viewer-col'), sideCol = document.getElementById('side-col');
  const theaterBtn = document.getElementById('theater-btn'), fsBtn = document.getElementById('fs-btn'), stageFsBtn = document.getElementById('stage-fs-btn');
  function applyTheater() {
    if (state.theater) {
      pageShell.classList.replace('max-w-7xl', 'max-w-none');
      viewerCol.classList.replace('lg:col-span-8', 'lg:col-span-12');
      sideCol.classList.remove('lg:col-span-4', 'space-y-3'); sideCol.classList.add('lg:col-span-12', 'grid', 'grid-cols-1', 'md:grid-cols-3', 'gap-3');
      stageFrame.style.maxHeight = '78vh';
      theaterBtn.textContent = 'Exit Theater'; theaterBtn.style.background = '#d97706'; theaterBtn.style.color = '#ffffff'; theaterBtn.style.borderColor = '#d97706';
    } else {
      pageShell.classList.replace('max-w-none', 'max-w-7xl');
      viewerCol.classList.replace('lg:col-span-12', 'lg:col-span-8');
      sideCol.classList.add('lg:col-span-4', 'space-y-3'); sideCol.classList.remove('lg:col-span-12', 'grid', 'grid-cols-1', 'md:grid-cols-3', 'gap-3');
      stageFrame.style.maxHeight = '';
      theaterBtn.textContent = 'Theater'; theaterBtn.style.background = ''; theaterBtn.style.color = ''; theaterBtn.style.borderColor = '';
    }
    draw(); setTimeout(draw, 190);
  }
  theaterBtn.addEventListener('click', () => { state.theater = !state.theater; applyTheater(); });
  const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const syncFsButtons = () => { const on = isFs(); fsBtn.textContent = on ? 'Exit FS' : 'Fullscreen'; stageFsBtn.textContent = on ? '×' : 'FS'; };
  const toggleFs = () => {
    try {
      if (isFs()) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
      else { const fn = stageFrame.requestFullscreen || stageFrame.webkitRequestFullscreen; const p = fn?.call(stageFrame); if (p?.catch) p.catch(() => {}); }
    } catch (e) {}
  };
  fsBtn.addEventListener('click', toggleFs); stageFsBtn.addEventListener('click', toggleFs);
  document.addEventListener('fullscreenchange', () => { syncFsButtons(); draw(); setTimeout(draw, 120); });
  document.addEventListener('webkitfullscreenchange', () => { syncFsButtons(); draw(); setTimeout(draw, 120); });
  window.addEventListener('resize', draw);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => draw()).observe(stageFrame);

  applyTheme(); syncUI(); syncFsButtons(); startLoop();
})().catch(err => {
  console.error(err);
  const fb = document.getElementById('webgl-fallback');
  const gb = document.getElementById('gpu-badge');
  if (gb) gb.textContent = 'ERR';
  if (fb) { fb.classList.remove('hidden'); fb.textContent = 'Render error: ' + (err && err.message ? err.message : String(err)); }
});
</script>
</body>
</html>
`.replace('/*__BABYLON_INLINE__*/', () => babylon);

const outPath = path.join(ART, 'nhl_live_tracked_webgpu_30s.html');
fs.writeFileSync(outPath, html, 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if (scripts.length !== 2) throw new Error('Expected 2 scripts, got ' + scripts.length);
new Function(scripts[1][1]);
console.log('Built:', outPath, 'bytes:', fs.statSync(outPath).size, 'SYNTAX OK');

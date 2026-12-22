import fs from 'node:fs';
import path from 'node:path';

const ART = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/b7526f82-17e1-4609-b828-aa3637c4c6fb';
const babylon = fs.readFileSync(path.join(ART, 'scratch/babylon_pkg/node_modules/babylonjs/babylon.js'), 'utf8');
const matchSrc = fs.readFileSync(path.join(ART, 'scratch/liv_tot_match.js'), 'utf8');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>FIELD WebGPU — Liverpool 2–1 Tottenham (Babylon.js 9.40 · 22 Players)</title>
  <script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>
  <style>
    * { box-sizing: border-box; }
    canvas { touch-action: none; display: block; outline: none; width: 100%; height: 100%; }
    .mono-num { font-variant-numeric: tabular-nums; }
    #stage-frame { aspect-ratio: 16 / 10; min-height: 270px; max-height: 68vh; width: 100%; transition: aspect-ratio 160ms ease; }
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
          <span class="text-[11px] font-mono tracking-wider uppercase text-[var(--muted-foreground)]">Babylon.js 9.40 · Anfield GW16 · 19 Dec 2026</span>
          <span id="gpu-badge" class="text-[11px] font-mono px-1.5 py-0.5 rounded border border-amber-500/40 text-amber-600 dark:text-amber-400">INIT...</span>
          <span class="text-[11px] font-mono px-1.5 py-0.5 rounded border border-amber-500/40 text-amber-600 dark:text-amber-400">22 PLAYERS · EVENT-ANCHORED</span>
          <span id="loop-badge" class="text-[11px] font-mono px-1.5 py-0.5 rounded border border-[var(--border)] text-[var(--muted-foreground)]">IDLE</span>
        </div>
        <h1 class="text-base sm:text-xl font-semibold tracking-tight mt-0.5">Liverpool 2–1 Tottenham Hotspur</h1>
      </div>
      <div class="flex flex-wrap items-center gap-1.5 text-xs">
        <button id="theater-btn" class="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] font-mono transition hover:opacity-90">Theater</button>
        <button id="fs-btn" class="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] font-mono transition hover:opacity-90">Fullscreen</button>
        <div class="flex items-center gap-1 p-1 rounded-lg bg-[var(--card)] border border-[var(--border)]">
          <button data-theme-btn="evening" class="px-2 py-1 rounded font-medium transition">Floodlight</button>
          <button data-theme-btn="daylight" class="px-2 py-1 rounded font-medium transition">Daylight</button>
        </div>
      </div>
    </div>

    <div id="main-grid" class="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
      <div id="viewer-col" class="lg:col-span-8 rounded-xl border border-[var(--border)] overflow-hidden bg-[var(--card)]">
        <!-- Toolbar -->
        <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-[var(--border)] text-xs">
          <div class="flex items-center gap-2 min-w-0">
            <span id="score-pill" class="font-mono font-semibold px-2 py-0.5 rounded border border-[var(--border)] shrink-0">LIV 0 – TOT 0</span>
            <span id="clock-pill" class="font-mono text-[var(--muted-foreground)] shrink-0">1'</span>
            <span id="kind-pill" class="font-mono px-1.5 py-0.5 rounded border border-[var(--border)] text-[var(--muted-foreground)] shrink-0">CHANCE</span>
          </div>
          <div class="flex flex-wrap items-center gap-1">
            <button data-cam="full" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">Full</button>
            <button data-cam="broadcast" class="cam-btn px-2 py-1 rounded border border-[var(--border)] font-medium transition">Broadcast</button>
            <button data-cam="ball" class="cam-btn px-2 py-1 rounded border border-[var(--border)] font-medium transition">Follow Ball</button>
            <button data-cam="close" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">Rig Close</button>
            <button data-cam="left" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">← Goal</button>
            <button data-cam="right" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">Goal →</button>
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
          <div id="stage-note" class="pointer-events-none absolute right-2.5 bottom-2 px-1.5 py-0.5 rounded text-[10px] sm:text-[11px] font-mono hidden sm:block">Anfield · Mid-poly WebGPU Rig</div>
        </div>

        <!-- Secondary Toggle Bar -->
        <div class="flex flex-wrap items-center gap-1.5 px-3 py-2 border-t border-[var(--border)] text-xs">
          <button id="mode-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">View: Timeline</button>
          <button id="labels-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Names: On</button>
          <button id="slowmo-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Slow-Mo: On</button>
          <button id="loop-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Loop: Off</button>
          <div class="flex items-center gap-1 pl-1 sm:pl-2 sm:border-l border-[var(--border)] font-mono text-[10px] sm:text-[11px]">
            <button id="liv-kit-btn" title="Cycle Liverpool kit" class="px-1.5 py-0.5 rounded border border-[var(--border)] transition">LIV: Home</button>
            <button id="tot-kit-btn" title="Cycle Tottenham kit" class="px-1.5 py-0.5 rounded border border-[var(--border)] transition">TOT: Away</button>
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
            <button id="play-btn" class="px-3 py-1.5 rounded border border-[var(--border)] font-mono font-semibold shrink-0 hover:opacity-90 transition min-w-[82px]">Play 90'</button>
            <div class="flex-1 min-w-0">
              <div id="timeline-pins" class="relative h-6 bg-[var(--background)]/40 rounded border border-[var(--border)]"></div>
              <div class="flex justify-between text-[10px] font-mono text-[var(--muted-foreground)] mt-0.5">
                <span>1'</span><span>30'</span><span>37' G</span><span>55' G</span><span>83' G</span><span>90+'</span>
              </div>
            </div>
            <span id="time-readout" class="font-mono mono-num font-semibold w-10 text-right shrink-0">1'</span>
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
            <div><span class="font-mono font-semibold text-sky-600 dark:text-sky-400">RENDERER:</span> Native <code class="font-mono">BABYLON.WebGPUEngine</code> first, auto-fallback to <code class="font-mono">WebGL2</code>.</div>
            <div><span class="font-mono font-semibold text-emerald-600 dark:text-emerald-400">ANCHORED:</span> GW16 match events, 3 goal chains, 54' unreported regain marker (<code class="font-mono">?</code>), Anfield end orientations, and 22-player lineups.</div>
            <div><span class="font-mono font-semibold text-amber-600 dark:text-amber-400">INFERRED:</span> Off-ball 22-player XY trajectories, running/kick/press/GK poses, and ball elevation. Ready for 10–25 Hz tracking drop-in later.</div>
          </div>
          <div id="stats-grid" class="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-2 border-t border-[var(--border)] text-[11px]"></div>
        </div>

        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          <div class="px-3.5 py-2 border-b border-[var(--border)] flex items-center justify-between text-xs">
            <span class="font-semibold">All 10 Key Moments (90')</span>
            <span class="font-mono text-[var(--muted-foreground)]">Click to jump</span>
          </div>
          <div id="event-list" class="divide-y divide-[var(--border)] max-h-[290px] overflow-y-auto"></div>
        </div>

        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 space-y-1 text-[11px] font-mono">
          <div class="uppercase tracking-wider text-[var(--muted-foreground)] mb-1">Lineups (22 on pitch)</div>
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

  if (typeof BABYLON === 'undefined') {
    document.getElementById('webgl-fallback').classList.remove('hidden');
    gpuBadge.textContent = 'NO ENGINE';
    return;
  }

  // ── 0. WebGPU first, automatic WebGL2 fallback ─────────────────────
  const initRect = stageFrame.getBoundingClientRect();
  canvas.width = Math.max(320, Math.round(initRect.width || 800));
  canvas.height = Math.max(200, Math.round(initRect.height || 500));
  let engine = null, rendererMode = 'WebGL2';
  try {
    if (BABYLON.WebGPUEngine && await BABYLON.WebGPUEngine.IsSupportedAsync) {
      const wg = new BABYLON.WebGPUEngine(canvas, { antialias: true, adaptToDeviceRatio: true });
      await wg.initAsync();
      engine = wg; rendererMode = 'WebGPU';
    }
  } catch (e) { console.warn('WebGPU fallback to WebGL2:', e); }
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
  const luminance = hex => { const c = c3(hex); return 0.2126*c.r + 0.7152*c.g + 0.0722*c.b; };
  function resolveKit(primary, secondary, isHome) {
    if (isHome) return { jersey: primary, shorts: luminance(secondary) < 0.28 ? secondary : primary, socks: primary, number: luminance(primary) > 0.55 ? '#111111' : '#ffffff', outline: luminance(primary) > 0.55 ? '#ffffff' : '#111111', trim: secondary };
    return { jersey: '#f4f5f7', shorts: luminance(primary) > 0.65 ? '#cbd5e1' : primary, socks: '#f4f5f7', number: luminance(primary) > 0.65 ? '#1e293b' : primary, outline: '#ffffff', trim: secondary };
  }

  // ── 1. Premier League Palette & Match Data ─────────────────────────
  const PL_PALETTE = {
    ARS: { p: '#ef0107', s: '#ffffff', a: '#063672' }, AVL: { p: '#670e36', s: '#95bfe5', a: '#111827' },
    BOU: { p: '#da291c', s: '#000000', a: '#f8fafc' }, BRE: { p: '#e30613', s: '#000000', a: '#0f172a' },
    BHA: { p: '#0057b8', s: '#ffffff', a: '#ffcd00' }, CHE: { p: '#034694', s: '#ffffff', a: '#111827' },
    CRY: { p: '#1b458f', s: '#c4122e', a: '#0f172a' }, EVE: { p: '#003399', s: '#ffffff', a: '#1e293b' },
    FUL: { p: '#ffffff', s: '#000000', a: '#cc0000' }, IPS: { p: '#0044a9', s: '#ffffff', a: '#111827' },
    LEI: { p: '#003090', s: '#fdbe11', a: '#111827' }, LIV: { p: '#c8102e', s: '#00b2a9', a: '#1f2937' },
    MCI: { p: '#6cabdd', s: '#1c2c5b', a: '#6b1a2a' }, MUN: { p: '#da291c', s: '#000000', a: '#1e293b' },
    NEW: { p: '#241f20', s: '#ffffff', a: '#41b6e6' }, NFO: { p: '#dd0000', s: '#ffffff', a: '#1e293b' },
    SOU: { p: '#d71920', s: '#000000', a: '#ffdd00' }, TOT: { p: '#132257', s: '#ffffff', a: '#007f82' },
    WHU: { p: '#7a263a', s: '#1bb1e7', a: '#111827' }, WOL: { p: '#fdb913', s: '#231f20', a: '#111827' }
  };
  const getTeamKit = (abbr, mode) => {
    const pal = PL_PALETTE[abbr] || { p: '#1e3a8a', s: '#64748b', a: '#0f172a' };
    if (abbr === 'TOT' && mode === 'away') return { jersey: '#f4f5f7', shorts: '#132257', socks: '#f4f5f7', number: '#132257', outline: '#ffffff', trim: '#132257' };
    if (abbr === 'TOT' && mode === 'home') return { jersey: '#132257', shorts: '#132257', socks: '#132257', number: '#ffffff', outline: '#132257', trim: '#94a3b8' };
    if (mode === 'home') return resolveKit(pal.p, pal.s, true);
    if (mode === 'away') return resolveKit(pal.p, pal.s, false);
    return resolveKit(pal.a || pal.s, pal.p, true);
  };
  const GK_LIV = { jersey: '#22c55e', shorts: '#14532d', socks: '#22c55e', number: '#ffffff', outline: '#14532d', trim: '#052e16' };
  const GK_TOT = { jersey: '#eab308', shorts: '#713f12', socks: '#eab308', number: '#1e293b', outline: '#ffffff', trim: '#422006' };

  const THEMES = {
    evening: { bg: '#090f14', apron: '#16241d', bowl: '#0f172a', bowlRim: '#7f1d1d', turfA: '#235c36', turfB: '#1f5331', line: 'rgba(255,255,255,0.88)', gold: '#eab308', teal: '#2dd4bf', caution: '#f59e0b', hemi: 0.92, dir: 1.25, glow: 0.36, muted: '#e2e8f0', pillBg: 'rgba(15,23,42,0.78)', ctrlBg: 'rgba(30,41,59,0.92)', ctrlFg: '#f8fafc', ctrlBorder: '#64748b' },
    daylight: { bg: '#eae6dc', apron: '#c7d2c2', bowl: '#dfd8ca', bowlRim: '#b5aa98', turfA: '#3d8b4e', turfB: '#357e46', line: 'rgba(255,255,255,0.94)', gold: '#b4821e', teal: '#0d9488', caution: '#d97706', hemi: 1.05, dir: 1.05, glow: 0.14, muted: '#1e293b', pillBg: 'rgba(255,255,255,0.82)', ctrlBg: 'rgba(255,255,255,0.94)', ctrlFg: '#0f172a', ctrlBorder: '#94a3b8' }
  };

  ${matchSrc}

  const DEFAULT_CAM = { yaw: -0.22, pitch: 0.72, radius: 132, tx: 0, tz: 0 };
  const state = {
    theme: 'evening', mode: 'timeline', playIdx: 0, eventT: 0, playing: true, loop: false, slowMo: true,
    showNames: true, aspectMode: 'auto', camMode: 'manual', theater: false,
    livKitMode: 'home', totKitMode: 'away', lastGoalKey: null, shakeT: 0,
    ...DEFAULT_CAM, targetCam: null, rafId: null, timerId: null
  };

  let glowLayer = null;
  try { glowLayer = new BABYLON.GlowLayer('glow', scene, { blurKernelSize: 28 }); glowLayer.intensity = THEMES.evening.glow; } catch (e) {}

  const camera = new BABYLON.FreeCamera('cam', new BABYLON.Vector3(0, 82, 110), scene);
  camera.minZ = 1; camera.maxZ = 750;
  const BASE_FOV = 36 * Math.PI / 180, REF_ASPECT = 1.60;
  function fitFov(aspect) {
    if (aspect >= REF_ASPECT) return BASE_FOV;
    const hfov = 2 * Math.atan(Math.tan(BASE_FOV / 2) * REF_ASPECT);
    return Math.min(72 * Math.PI / 180, 2 * Math.atan(Math.tan(hfov / 2) / Math.max(0.55, aspect)));
  }

  const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
  hemi.intensity = THEMES.evening.hemi; hemi.diffuse = c3('#dce4ee'); hemi.groundColor = c3('#1e293b');
  const keyLight = new BABYLON.DirectionalLight('key', new BABYLON.Vector3(0.42, -1, -0.48), scene);
  keyLight.position = new BABYLON.Vector3(-48, 86, 54); keyLight.intensity = THEMES.evening.dir;
  const rimLight = new BABYLON.DirectionalLight('rim', new BABYLON.Vector3(-0.45, -0.6, 0.5), scene);
  rimLight.intensity = 0.42; rimLight.diffuse = c3('#93c5fd');

  // ── 2. Shared Pools ────────────────────────────────────────────────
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

  // ── 3. Anfield Pitch, Stepped Bowl & White Soccer Goals ────────────
  function makeRectSlab(name, w, d, h, yTop, mat) {
    const m = BABYLON.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
    m.position.y = yTop - h / 2; m.material = mat; return m;
  }
  const apronMat = new BABYLON.StandardMaterial('apronMat', scene); apronMat.diffuseColor = c3(THEMES.evening.apron);
  const bowlMat = new BABYLON.StandardMaterial('bowlMat', scene); bowlMat.diffuseColor = c3(THEMES.evening.bowl);
  const bowlRimMat = new BABYLON.StandardMaterial('bowlRimMat', scene); bowlRimMat.diffuseColor = c3(THEMES.evening.bowlRim);
  makeRectSlab('bowlOuter', 132, 92, 4.0, -2.5, bowlMat);
  makeRectSlab('bowlMid', 120, 82, 2.8, -1.1, bowlRimMat);
  makeRectSlab('apron', 110, 74, 1.8, -0.04, apronMat);

  function drawPitchCanvas(tex, th) {
    const W = 2048, H = 1360;
    const g = tex.getContext();
    const sx = x => (x + 50) / 100 * W, sz = z => (z + 34) / 68 * H;
    const sw = dx => dx / 100 * W, sh = dz => dz / 68 * H;
    // Mowed alternating turf stripes
    const stripes = 18;
    for (let i = 0; i < stripes; i++) {
      g.fillStyle = i % 2 === 0 ? th.turfA : th.turfB;
      g.fillRect(i * (W / stripes), 0, W / stripes + 1, H);
    }
    // Subtle floodlight pools
    for (const [lx, lz, lr, a] of [[0,0,38,0.10],[-34,0,26,0.08],[34,0,26,0.08]]) {
      const gr = g.createRadialGradient(sx(lx), sz(lz), 10, sx(lx), sz(lz), sw(lr));
      gr.addColorStop(0, \`rgba(255,255,240,\${a})\`); gr.addColorStop(1, 'rgba(255,255,240,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    g.strokeStyle = th.line; g.fillStyle = th.line; g.lineWidth = 7;
    // Outer pitch lines
    g.strokeRect(sx(-50) + 10, sz(-34) + 10, W - 20, H - 20);
    // Halfway line & center circle
    g.beginPath(); g.moveTo(sx(0), sz(-34) + 10); g.lineTo(sx(0), sz(34) - 10); g.stroke();
    g.beginPath(); g.arc(sx(0), sz(0), sw(8.7), 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(sx(0), sz(0), 11, 0, Math.PI * 2); g.fill();
    // Penalty boxes, 6-yard boxes, penalty spots & arcs
    for (const dir of [-1, 1]) {
      const xGoal = dir * 50, xPen = dir * (50 - 15.7), xSix = dir * (50 - 5.2), xSpot = dir * (50 - 10.5);
      const pxL = Math.min(sx(xGoal), sx(xPen)) + (dir < 0 ? 10 : -10);
      g.strokeRect(pxL, sz(-19.2), sw(15.7), sh(38.4));
      const sxL = Math.min(sx(xGoal), sx(xSix)) + (dir < 0 ? 10 : -10);
      g.strokeRect(sxL, sz(-8.7), sw(5.2), sh(17.4));
      g.beginPath(); g.arc(sx(xSpot), sz(0), 9, 0, Math.PI * 2); g.fill();
      g.beginPath();
      if (dir < 0) g.arc(sx(xSpot), sz(0), sw(8.7), -0.65, 0.65);
      else g.arc(sx(xSpot), sz(0), sw(8.7), Math.PI - 0.65, Math.PI + 0.65);
      g.stroke();
    }
    // Stand labels
    g.fillStyle = 'rgba(255,255,255,0.42)'; g.font = '800 30px ui-monospace, SFMono-Regular, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('ANFIELD RD END', sx(-40), sz(30.5));
    g.fillText('THE KOP END', sx(40), sz(30.5));
    tex.update();
  }

  const pitchTex = new BABYLON.DynamicTexture('pitchTex', { width: 2048, height: 1360 }, scene, true);
  drawPitchCanvas(pitchTex, THEMES.evening);
  const pitchMat = new BABYLON.StandardMaterial('pitchMat', scene);
  pitchMat.diffuseTexture = pitchTex; pitchMat.specularColor = new BABYLON.Color3(0.08, 0.10, 0.08); pitchMat.specularPower = 24;
  pitchMat.backFaceCulling = false;
  const pitchMesh = BABYLON.MeshBuilder.CreateGround('pitch', { width: 100, height: 68 }, scene);
  pitchMesh.position.y = 0.02; pitchMesh.material = pitchMat;

  // Corner flags
  for (const [fx, fz] of [[-49.5,-33.5],[-49.5,33.5],[49.5,-33.5],[49.5,33.5]]) {
    const pole = BABYLON.MeshBuilder.CreateCylinder('fp_' + fx + '_' + fz, { height: 2.2, diameter: 0.14, tessellation: 8 }, scene);
    pole.position.set(fx, 1.1, fz); pole.material = getMat('#f8fafc', 0.4, 0.2);
    const flag = BABYLON.MeshBuilder.CreateBox('fl_' + fx + '_' + fz, { width: 0.7, height: 0.45, depth: 0.08 }, scene);
    flag.position.set(fx + (fx < 0 ? 0.35 : -0.35), 1.95, fz); flag.material = getMat('#ef4444', 0.6, 0.05);
  }

  // Full-scale white soccer goals (centered at x = ±49.8, z = 0)
  const makeGoal = (dir, tag) => {
    const g = new BABYLON.TransformNode('goal_' + tag, scene);
    const pm = getMat('#f8fafc', 0.30, 0.28);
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

  // Procedural radial particle texture (turf dust + goal celebration sparks)
  const pDotTex = new BABYLON.DynamicTexture('pDot', { width: 64, height: 64 }, scene, true);
  {
    const pg = pDotTex.getContext();
    const gr = pg.createRadialGradient(32, 32, 2, 32, 32, 30);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.65)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    pg.fillStyle = gr; pg.fillRect(0, 0, 64, 64); pDotTex.hasAlpha = true; pDotTex.update();
  }
  let dustPS = null, goalPS = null;
  try {
    dustPS = new BABYLON.ParticleSystem('dust', 60, scene);
    dustPS.particleTexture = pDotTex; dustPS.emitter = new BABYLON.Vector3(0, 0.14, 0);
    dustPS.color1 = new BABYLON.Color4(0.82, 0.90, 0.72, 0.55); dustPS.color2 = new BABYLON.Color4(0.65, 0.78, 0.55, 0.30);
    dustPS.colorDead = new BABYLON.Color4(0.7, 0.8, 0.6, 0);
    dustPS.minSize = 0.22; dustPS.maxSize = 0.48; dustPS.minLifeTime = 0.18; dustPS.maxLifeTime = 0.38; dustPS.emitRate = 0;
    dustPS.direction1 = new BABYLON.Vector3(-1.5, 1.2, -1.5); dustPS.direction2 = new BABYLON.Vector3(1.5, 2.2, 1.5);
    dustPS.gravity = new BABYLON.Vector3(0, -6.0, 0); dustPS.start();

    goalPS = new BABYLON.ParticleSystem('goalBurst', 140, scene);
    goalPS.particleTexture = pDotTex; goalPS.emitter = new BABYLON.Vector3(0, 3.6, 0);
    goalPS.color1 = new BABYLON.Color4(1, 0.82, 0.25, 1); goalPS.color2 = new BABYLON.Color4(1, 0.32, 0.20, 0.95);
    goalPS.colorDead = new BABYLON.Color4(1, 0.4, 0.1, 0);
    goalPS.minSize = 0.28; goalPS.maxSize = 0.70; goalPS.minLifeTime = 0.35; goalPS.maxLifeTime = 0.85; goalPS.emitRate = 0;
    goalPS.direction1 = new BABYLON.Vector3(-5, 3, -5); goalPS.direction2 = new BABYLON.Vector3(5, 9, 5);
    goalPS.gravity = new BABYLON.Vector3(0, -9.8, 0); goalPS.start();
  } catch (e) {}

  // ── 4. Mid-Poly Soccer FieldRig (no helmet/stick/skates) ───────────
  const THIGH_L = 0.86, SHIN_L = 0.88, FOOT_H = 0.14;
  const POSES = {
    stand:   { lean: 0.08, sway: 0.0, tL: 0.06, kL: 0.10, tR: -0.04, kR: 0.08, aL: 0.12, eL: -0.25, aR: -0.10, eR: -0.22 },
    gkReady: { lean: 0.30, sway: 0.0, tL: 0.42, kL: 0.80, tR: 0.42, kR: 0.80, aL: 0.55, eL: -0.95, aR: 0.55, eR: -0.95 },
    jockey:  { lean: 0.28, sway: 0.05, tL: 0.38, kL: 0.70, tR: -0.20, kR: 0.42, aL: 0.45, eL: -0.75, aR: -0.28, eR: -0.55 },
    kick:    { lean: 0.22, sway: -0.12, tL: 0.18, kL: 0.24, tR: 0.96, kR: 0.28, aL: -0.55, eL: -0.45, aR: 0.78, eR: -0.35 }
  };
  const lerpPose = (a, b, k) => { const o = {}; for (const key of Object.keys(a)) o[key] = a[key] + (b[key] - a[key]) * k; return o; };
  function soccerRunPose(ph, amp = 1) {
    const s = Math.sin(ph), c = Math.cos(ph);
    return {
      lean: 0.18 + 0.06 * amp,
      sway: c * 0.04 * amp,
      tL: s * 0.62 * amp, kL: Math.max(0.08, -s * 0.82 * amp + 0.22),
      tR: -s * 0.62 * amp, kR: Math.max(0.08, s * 0.82 * amp + 0.22),
      aL: -s * 0.56 * amp, eL: -0.65,
      aR: s * 0.56 * amp, eR: -0.65
    };
  }

  let rigSeq = 0;
  function createSoccerRig({ kit, number, isGK, isActor, isPartner, idHash }) {
    const pfx = 's' + (rigSeq++) + '_';
    const root = new BABYLON.TransformNode(pfx + 'root', scene);
    const body = new BABYLON.TransformNode(pfx + 'body', scene); body.parent = root;
    const hip = new BABYLON.TransformNode(pfx + 'hip', scene); hip.parent = body;

    const mJersey = getMat(kit.jersey), mShorts = getMat(kit.shorts), mSocks = getMat(kit.socks), mTrim = getMat(kit.trim);
    const mSkin = getMat(['#5c3a21','#8d5524','#c68642','#e0ac69','#f1c27d'][idHash % 5], 0.80, 0.06);
    const mHair = getMat(['#111827','#292524','#4a3728','#713f12','#92400e'][idHash % 5], 0.85, 0.05);
    const mBoot = getMat(isActor ? '#f59e0b' : '#111827', 0.35, 0.30);

    const pel = BABYLON.MeshBuilder.CreateCylinder(pfx + 'pel', { height: 0.42, diameterTop: 0.84, diameterBottom: 0.82, tessellation: 18 }, scene);
    pel.scaling.set(0.84, 1, 1.04); pel.material = mShorts; pel.parent = hip;
    const torsoPivot = new BABYLON.TransformNode(pfx + 'tp', scene); torsoPivot.position.y = 0.16; torsoPivot.parent = hip;
    const prof = [
      new BABYLON.Vector3(0.36, 0.00, 0), new BABYLON.Vector3(0.34, 0.24, 0),
      new BABYLON.Vector3(0.39, 0.58, 0), new BABYLON.Vector3(0.45, 0.88, 0),
      new BABYLON.Vector3(0.41, 1.04, 0), new BABYLON.Vector3(0.20, 1.12, 0)
    ];
    const torso = BABYLON.MeshBuilder.CreateLathe(pfx + 'tor', { shape: prof, tessellation: 18, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
    torso.scaling.set(0.86, 1, 1.04); torso.material = mJersey; torso.parent = torsoPivot;
    const col = BABYLON.MeshBuilder.CreateTorus(pfx + 'col', { diameter: 0.42, thickness: 0.08, tessellation: 18 }, scene);
    col.position.set(0.01, 1.08, 0); col.material = mTrim; col.parent = torsoPivot;

    const nMat = new BABYLON.StandardMaterial(pfx + 'nm', scene);
    nMat.diffuseTexture = getNumTex(number, kit.number, kit.outline);
    nMat.useAlphaFromDiffuseTexture = true; nMat.disableLighting = true; nMat.emissiveTexture = nMat.diffuseTexture; nMat.backFaceCulling = false;
    const dB = BABYLON.MeshBuilder.CreatePlane(pfx + 'dB', { size: 0.52 }, scene);
    dB.position.set(-0.42, 0.62, 0); dB.rotation.y = -Math.PI/2; dB.material = nMat; dB.parent = torsoPivot;
    const dF = BABYLON.MeshBuilder.CreatePlane(pfx + 'dF', { size: 0.44 }, scene);
    dF.position.set(0.42, 0.64, 0); dF.rotation.y = Math.PI/2; dF.material = nMat; dF.parent = torsoPivot;

    const neck = BABYLON.MeshBuilder.CreateCylinder(pfx + 'nk', { height: 0.22, diameterTop: 0.28, diameterBottom: 0.34, tessellation: 12 }, scene);
    neck.position.set(0.02, 1.18, 0); neck.material = mSkin; neck.parent = torsoPivot;
    const head = new BABYLON.TransformNode(pfx + 'hd', scene); head.position.set(0.04, 1.46, 0); head.parent = torsoPivot;
    const skull = BABYLON.MeshBuilder.CreateSphere(pfx + 'sk', { diameter: 0.68, segments: 14 }, scene);
    skull.scaling.set(0.98, 1.06, 0.94); skull.material = mSkin; skull.parent = head;
    const hair = BABYLON.MeshBuilder.CreateSphere(pfx + 'hr', { diameter: 0.71, segments: 14 }, scene);
    hair.position.set(-0.04, 0.08, 0); hair.scaling.set(1.0, 0.85, 0.96); hair.material = mHair; hair.parent = head;

    const mkArm = z => {
      const sh = new BABYLON.TransformNode(pfx + 'sh' + z, scene); sh.position.set(0, 0.92, z); sh.parent = torsoPivot;
      const sleeve = BABYLON.MeshBuilder.CreateCylinder(pfx + 'sl' + z, { height: 0.34, diameterTop: 0.28, diameterBottom: 0.25, tessellation: 12 }, scene);
      sleeve.position.y = -0.17; sleeve.material = mJersey; sleeve.parent = sh;
      const ua = BABYLON.MeshBuilder.CreateCylinder(pfx + 'ua' + z, { height: 0.30, diameterTop: 0.23, diameterBottom: 0.21, tessellation: 12 }, scene);
      ua.position.y = -0.47; ua.material = mSkin; ua.parent = sh;
      const el = new BABYLON.TransformNode(pfx + 'el' + z, scene); el.position.y = -0.60; el.parent = sh;
      const ec = BABYLON.MeshBuilder.CreateSphere(pfx + 'ec' + z, { diameter: 0.21, segments: 10 }, scene);
      ec.material = mSkin; ec.parent = el;
      const fa = BABYLON.MeshBuilder.CreateCylinder(pfx + 'fa' + z, { height: 0.54, diameterTop: 0.20, diameterBottom: 0.17, tessellation: 12 }, scene);
      fa.position.y = -0.27; fa.material = isGK ? mJersey : mSkin; fa.parent = el;
      const hd = BABYLON.MeshBuilder.CreateSphere(pfx + 'hnd' + z, { diameter: isGK ? 0.34 : 0.22, segments: 10 }, scene);
      hd.position.y = -0.56; hd.material = isGK ? getMat('#f8fafc', 0.4, 0.2) : mSkin; hd.parent = el;
      return { sh, el };
    };
    const armL = mkArm(-0.46), armR = mkArm(0.46);

    const mkLeg = z => {
      const th = new BABYLON.TransformNode(pfx + 'th' + z, scene); th.position.set(0, -0.08, z); th.parent = hip;
      const shortLeg = BABYLON.MeshBuilder.CreateCylinder(pfx + 'shl' + z, { height: 0.46, diameterTop: 0.37, diameterBottom: 0.34, tessellation: 14 }, scene);
      shortLeg.position.y = -0.23; shortLeg.material = mShorts; shortLeg.parent = th;
      const thigh = BABYLON.MeshBuilder.CreateCylinder(pfx + 'thm' + z, { height: 0.42, diameterTop: 0.30, diameterBottom: 0.26, tessellation: 14 }, scene);
      thigh.position.y = -0.65; thigh.material = mSkin; thigh.parent = th;
      const kn = new BABYLON.TransformNode(pfx + 'kn' + z, scene); kn.position.y = -THIGH_L; kn.parent = th;
      const kc = BABYLON.MeshBuilder.CreateSphere(pfx + 'kc' + z, { diameter: 0.26, segments: 10 }, scene);
      kc.material = mSkin; kc.parent = kn;
      const sock = BABYLON.MeshBuilder.CreateCylinder(pfx + 'sks' + z, { height: SHIN_L, diameterTop: 0.26, diameterBottom: 0.20, tessellation: 14 }, scene);
      sock.position.y = -SHIN_L/2; sock.material = mSocks; sock.parent = kn;
      const stripe = BABYLON.MeshBuilder.CreateCylinder(pfx + 'str' + z, { height: 0.12, diameterTop: 0.27, diameterBottom: 0.26, tessellation: 14 }, scene);
      stripe.position.y = -0.18; stripe.material = mTrim; stripe.parent = kn;
      const boot = BABYLON.MeshBuilder.CreateSphere(pfx + 'bt' + z, { diameter: 0.26, segments: 10 }, scene);
      boot.scaling.set(2.05, 0.72, 0.85); boot.position.set(0.11, -SHIN_L + 0.02, 0); boot.material = mBoot; boot.parent = kn;
      return { th, kn };
    };
    const legL = mkLeg(-0.20), legR = mkLeg(0.20);

    const shd = BABYLON.MeshBuilder.CreateDisc(pfx + 'shd', { radius: 1.05, tessellation: 16 }, scene);
    shd.rotation.x = Math.PI/2; shd.position.y = 0.03;
    const shdMat = new BABYLON.StandardMaterial(pfx + 'shdm', scene);
    shdMat.diffuseColor = c3('#020617'); shdMat.alpha = 0.36; shdMat.disableLighting = true;
    shd.material = shdMat; shd.parent = root;
    const disc = BABYLON.MeshBuilder.CreateDisc(pfx + 'disc', { radius: 0.90, tessellation: 18 }, scene);
    disc.rotation.x = Math.PI/2; disc.position.y = 0.04;
    const dMat = new BABYLON.StandardMaterial(pfx + 'dm', scene);
    dMat.diffuseColor = c3(kit.jersey); dMat.emissiveColor = c3(kit.jersey); dMat.alpha = 0.28; dMat.disableLighting = true;
    disc.material = dMat; disc.parent = root;
    if (isActor || isPartner) {
      const ring = BABYLON.MeshBuilder.CreateTorus(pfx + 'ring', { diameter: 2.6, thickness: 0.20, tessellation: 22 }, scene);
      ring.position.y = 0.08;
      const rMat = new BABYLON.StandardMaterial(pfx + 'rm', scene);
      rMat.diffuseColor = c3(isActor ? '#f59e0b' : '#2dd4bf'); rMat.emissiveColor = rMat.diffuseColor; rMat.disableLighting = true;
      ring.material = rMat; ring.parent = root;
    }

    const hScale = isGK ? 1.24 : 1.15;
    body.scaling.set(hScale, hScale, hScale);
    const rig = {
      root,
      setPose(p) {
        torsoPivot.rotation.z = -p.lean; torsoPivot.rotation.x = p.sway; head.rotation.z = p.lean * 0.5;
        legL.th.rotation.z = p.tL; legL.kn.rotation.z = -p.kL;
        legR.th.rotation.z = p.tR; legR.kn.rotation.z = -p.kR;
        armL.sh.rotation.z = p.aL; armL.el.rotation.z = p.eL;
        armR.sh.rotation.z = p.aR; armR.el.rotation.z = p.eR;
        const reach = (t, k) => THIGH_L*Math.cos(t) + SHIN_L*Math.cos(t-k) + FOOT_H;
        hip.position.y = Math.max(reach(p.tL, p.kL), reach(p.tR, p.kR));
      },
      dispose() { root.dispose(false, true); }
    };
    rig.setPose(isGK ? POSES.gkReady : POSES.stand);
    return rig;
  }

  // ── 5. Textured Soccer Ball + Ground Shadow ────────────────────────
  const ballTex = new BABYLON.DynamicTexture('ballTex', { width: 128, height: 64 }, scene, true);
  {
    const bg = ballTex.getContext();
    bg.fillStyle = '#f8fafc'; bg.fillRect(0, 0, 128, 64);
    bg.fillStyle = '#111827';
    for (const [bx, by] of [[24,18],[64,32],[104,18],[44,52],[84,52]]) {
      bg.beginPath(); bg.arc(bx, by, 9, 0, Math.PI * 2); bg.fill();
    }
    ballTex.update();
  }
  const ballMat = new BABYLON.StandardMaterial('ballMat', scene); ballMat.diffuseTexture = ballTex; ballMat.specularPower = 32;
  const ballMesh = BABYLON.MeshBuilder.CreateSphere('ball', { diameter: 0.92, segments: 14 }, scene);
  ballMesh.material = ballMat;
  const ballShd = BABYLON.MeshBuilder.CreateDisc('ballShd', { radius: 0.62, tessellation: 14 }, scene);
  ballShd.rotation.x = Math.PI/2; ballShd.position.y = 0.04;
  const bsMat = new BABYLON.StandardMaterial('bsm', scene); bsMat.diffuseColor = c3('#020617'); bsMat.alpha = 0.38; bsMat.disableLighting = true;
  ballShd.material = bsMat;

  // ── 6. 22-Player Formation, Scene Builder & Animation ──────────────
  const FORM_HOME = [[-47,0],[-26,-21],[-28,-7],[-28,7],[-26,21],[-12,-14],[-12,0],[-12,14],[8,-18],[8,18],[18,0]];
  const FORM_AWAY = [[47,0],[26,21],[28,7],[28,-7],[26,-21],[12,14],[12,0],[12,-14],[-8,18],[-8,-18],[-18,0]];
  const NUM_HOME = [1,6,4,5,8,10,80,18,7,29,9];
  const NUM_AWAY = [31,20,37,6,23,8,19,11,10,20,19];

  const arcsGroup = new BABYLON.TransformNode('arcs', scene);
  let activePlayers = [], activeLabels = [], builtKey = null, chainCurvePts = [], shotCurvePts = [];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeIO = u => u < 0.5 ? 2*u*u : 1 - Math.pow(-2*u + 2, 2)/2;
  const curEv = () => MATCH.events[state.playIdx];

  function sampleArc(a, b, h, n = 22) {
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

  function rebuildScene(ev) {
    builtKey = state.mode + '|' + ev.id + '|' + state.livKitMode + '|' + state.totKitMode;
    const th = THEMES[state.theme];
    activePlayers.forEach(p => p.rig.dispose());
    for (const c of [...arcsGroup.getChildren()]) c.dispose(false, true);
    activePlayers = []; activeLabels = []; labelLayer.innerHTML = '';

    // Composite mode shows all 10 event arcs
    if (state.mode === 'composite') {
      MATCH.events.forEach(item => {
        const pts = sampleArc(item.from, item.to, item.h, 18);
        const col = item.kind === 'goal' ? th.gold : (item.side === 'home' ? '#ef4444' : '#cbd5e1');
        const tr = BABYLON.MeshBuilder.CreateTube('c_' + item.id, { path: pts, radius: item.kind === 'goal' ? 0.34 : 0.16, tessellation: 6 }, scene);
        const tm = new BABYLON.StandardMaterial('cm_' + item.id, scene);
        tm.diffuseColor = c3(col); tm.emissiveColor = c3(col); tm.alpha = item.kind === 'goal' ? 0.92 : 0.38; tm.disableLighting = true;
        tr.material = tm; tr.parent = arcsGroup;
      });
    }

    // Active build-up chain & shot arc
    chainCurvePts = [];
    if (ev.leadIn) {
      const lc = sampleArc([ev.leadIn.corner[0], ev.leadIn.corner[1]], [ev.leadIn.corner[2], ev.leadIn.corner[3]], 2.2, 14);
      const t = BABYLON.MeshBuilder.CreateTube('liC', { path: lc, radius: 0.16, tessellation: 6 }, scene);
      const m = new BABYLON.StandardMaterial('liCm', scene); m.diffuseColor = c3(th.caution); m.emissiveColor = c3(th.caution); m.alpha = 0.7; m.disableLighting = true; t.material = m; t.parent = arcsGroup;
      const lr = sampleArc([ev.leadIn.clear[0], ev.leadIn.clear[1]], [ev.leadIn.clear[2], ev.leadIn.clear[3]], 1.4, 14);
      const t2 = BABYLON.MeshBuilder.CreateTube('liR', { path: lr, radius: 0.16, tessellation: 6 }, scene);
      t2.material = m; t2.parent = arcsGroup;
      const gap = BABYLON.MeshBuilder.CreateTorus('gap', { diameter: 3.4, thickness: 0.24, tessellation: 20 }, scene);
      gap.position.set(ev.leadIn.gap[0], 0.12, ev.leadIn.gap[1]); gap.material = m; gap.parent = arcsGroup;
    }
    if (ev.chain && ev.chain.length >= 2) {
      for (let i = 0; i < ev.chain.length - 1; i++) {
        const pts = sampleArc(ev.chain[i], ev.chain[i+1], 0.35, 10);
        chainCurvePts.push(...pts.slice(i === 0 ? 0 : 1));
      }
      const tr = BABYLON.MeshBuilder.CreateTube('chain', { path: chainCurvePts, radius: 0.22, tessellation: 6 }, scene);
      const tm = new BABYLON.StandardMaterial('chainM', scene); tm.diffuseColor = c3(th.teal); tm.emissiveColor = c3(th.teal); tm.alpha = 0.88; tm.disableLighting = true;
      tr.material = tm; tr.parent = arcsGroup;
    }
    shotCurvePts = sampleArc(ev.from, ev.to, ev.h, 24);
    const st = BABYLON.MeshBuilder.CreateTube('shotArc', { path: shotCurvePts, radius: ev.kind === 'goal' ? 0.32 : 0.20, tessellation: 7 }, scene);
    const sm = new BABYLON.StandardMaterial('shotM', scene); sm.diffuseColor = c3(ev.kind === 'goal' ? th.gold : '#ffffff'); sm.emissiveColor = sm.diffuseColor; sm.alpha = 0.90; sm.disableLighting = true;
    st.material = sm; st.parent = arcsGroup;

    // 22 articulated mid-poly soccer rigs
    const attShift = ev.side === 'home' ? 14 : -14;
    const placeTeam = (side, names, baseForm, nums) => {
      const isHome = side === 'home';
      names.forEach((name, idx) => {
        const isGK = idx === 0;
        const isActor = name === ev.actor;
        const isPartner = ev.partner && name === ev.partner;
        const kit = isGK ? (isHome ? GK_LIV : GK_TOT) : (isHome ? getTeamKit('LIV', state.livKitMode) : getTeamKit('TOT', state.totKitMode));
        const rig = createSoccerRig({ kit, number: nums[idx] || idx + 1, isGK, isActor, isPartner, idHash: idx * 3 + (isHome ? 0 : 1) });
        let [bx, bz] = baseForm[idx];
        let sx = isGK ? bx : clamp(bx + attShift * 0.55, -45, 45);
        let sz = bz;
        let ex = isGK ? bx : clamp(bx + attShift * 0.95, -46, 46);
        let ez = isGK ? clamp(ev.to[1] * 0.25, -2.5, 2.5) : bz * 0.90;
        if (isActor) { sx = ev.chain?.[0]?.[0] ?? ev.from[0] - (isHome ? 10 : -10); sz = ev.chain?.[0]?.[1] ?? ev.from[1]; ex = ev.from[0]; ez = ev.from[1]; }
        else if (isPartner && ev.chain?.length >= 2) { const p = ev.chain[ev.chain.length - 2]; sx = p[0] - (isHome ? 5 : -5); sz = p[1]; ex = p[0]; ez = p[1]; }
        activePlayers.push({ side, name, rig, isGK, isActor, isPartner, sx, sz, ex, ez, phase: idx * 0.8 + (isHome ? 0 : 1.7) });
        if (state.showNames) {
          const border = isActor ? '#d97706' : (isPartner ? '#0d9488' : (isHome ? '#dc2626' : '#1e3a5f'));
          const el = document.createElement('div');
          el.textContent = name;
          el.style.cssText = 'position:absolute;transform:translate(-50%,-100%);padding:1px 6px;border-radius:5px;font:700 10px/1.35 ui-monospace,SFMono-Regular,monospace;white-space:nowrap;background:#ffffff;color:#0f172a;border:1.5px solid ' + border + ';box-shadow:0 1px 4px rgba(0,0,0,0.38);pointer-events:none;z-index:' + (isActor?30:isPartner?20:10) + ';';
          labelLayer.appendChild(el);
          activeLabels.push({ el, rig, yOff: isGK ? 5.6 : 5.2 });
        }
      });
    };
    placeTeam('home', MATCH.home.names, FORM_HOME, NUM_HOME);
    placeTeam('away', MATCH.away.names, FORM_AWAY, NUM_AWAY);
    document.getElementById('roster-readout').innerHTML =
      \`<div><span class="font-bold text-red-500">LIV (11):</span> \${MATCH.home.names.join(', ')}</div>\` +
      \`<div><span class="font-bold text-slate-500">TOT (11):</span> \${MATCH.away.names.join(', ')}</div>\`;
  }

  function updateLabels(w, h) {
    const transform = scene.getTransformMatrix();
    const vp = camera.viewport.toGlobal(w, h);
    for (const item of activeLabels) {
      const world = new BABYLON.Vector3(item.rig.root.position.x, item.yOff, item.rig.root.position.z);
      const proj = BABYLON.Vector3.Project(world, BABYLON.Matrix.Identity(), transform, vp);
      if (proj.z < 0 || proj.z > 1) item.el.style.display = 'none';
      else { item.el.style.display = 'block'; item.el.style.left = proj.x.toFixed(1) + 'px'; item.el.style.top = proj.y.toFixed(1) + 'px'; }
    }
  }

  function applyTheme() {
    const th = THEMES[state.theme];
    scene.clearColor = c4(th.bg, 1);
    apronMat.diffuseColor = c3(th.apron); bowlMat.diffuseColor = c3(th.bowl); bowlRimMat.diffuseColor = c3(th.bowlRim);
    if (glowLayer) glowLayer.intensity = th.glow;
    drawPitchCanvas(pitchTex, th);
    hemi.intensity = th.hemi; keyLight.intensity = th.dir;
    ['stage-caption', 'stage-note'].forEach(id => { const el = document.getElementById(id); el.style.color = th.muted; el.style.background = th.pillBg; });
    document.querySelectorAll('.zoom-btn').forEach(btn => { btn.style.background = th.ctrlBg; btn.style.color = th.ctrlFg; btn.style.borderColor = th.ctrlBorder; });
    builtKey = null;
  }

  let lastW = 0, lastH = 0;
  function draw() {
    const rect = stageFrame.getBoundingClientRect();
    const w = Math.max(220, Math.round(rect.width)), h = Math.max(200, Math.round(rect.height));
    if (w !== lastW || h !== lastH) { lastW = w; lastH = h; engine.setSize(w, h); }
    camera.fov = fitFov(w / h);

    const ev = curEv();
    const wantKey = state.mode + '|' + ev.id + '|' + state.livKitMode + '|' + state.totKitMode;
    if (builtKey !== wantKey) rebuildScene(ev);

    const t = clamp(state.eventT, 0, 1);
    const ep = easeIO(clamp(t / 0.72, 0, 1));
    const buildShare = chainCurvePts.length > 1 ? 0.56 : 0;
    const shotProg = buildShare > 0 ? clamp((t - buildShare) / (1 - buildShare), 0, 1) : t;
    const isGoal = ev.kind === 'goal' && shotProg >= 0.72;
    const inSlowMo = state.slowMo && ev.kind === 'goal' && shotProg >= 0.45 && shotProg <= 0.95;

    let bp = null;
    if (shotProg > 0 && shotCurvePts.length > 1) {
      const idx = Math.min(shotCurvePts.length - 1, Math.floor(shotProg * (shotCurvePts.length - 1)));
      bp = shotCurvePts[idx];
    } else if (chainCurvePts.length > 1) {
      const idx = Math.min(chainCurvePts.length - 1, Math.floor(clamp(t / buildShare, 0, 1) * (chainCurvePts.length - 1)));
      bp = chainCurvePts[idx];
    }
    if (bp) {
      ballMesh.position.copyFrom(bp);
      ballMesh.rotation.x += 0.14; ballMesh.rotation.z += 0.08;
      ballShd.position.set(bp.x, 0.04, bp.z);
    }

    let actorPos = null, actorMoving = false;
    for (const p of activePlayers) {
      const nx = p.sx + (p.ex - p.sx) * ep, nz = p.sz + (p.ez - p.sz) * ep;
      p.rig.root.position.set(nx, 0, nz);
      const dx = p.ex - p.sx, dz = p.ez - p.sz, dist = Math.hypot(dx, dz);
      const bDist = bp ? Math.hypot(bp.x - nx, bp.z - nz) : 99;
      if (p.isActor) { actorPos = [nx, nz]; actorMoving = dist > 0.6 && t < 0.72; }
      if (p.isGK) {
        p.rig.root.rotation.y = bp ? -Math.atan2(bp.z - nz, bp.x - nx) : (p.side === 'home' ? 0 : Math.PI);
        p.rig.setPose(POSES.gkReady);
      } else {
        p.rig.root.rotation.y = dist > 0.4 ? -Math.atan2(dz, dx) : (bp ? -Math.atan2(bp.z - nz, bp.x - nx) : 0);
        const moving = dist > 0.5 && t < 0.72;
        let pose = moving ? soccerRunPose(t * 18 + p.phase, clamp(dist / 8, 0.5, 1.0)) : POSES.stand;
        if (bp && p.side !== ev.side && bDist < 6.0 && !isGoal) pose = lerpPose(pose, POSES.jockey, 0.7);
        if (p.isActor && shotProg > 0 && shotProg < 0.5) pose = lerpPose(pose, POSES.kick, Math.sin((shotProg / 0.5) * Math.PI));
        p.rig.setPose(pose);
      }
    }

    if (dustPS) {
      if (actorPos && actorMoving && state.playing) { dustPS.emitter.set(actorPos[0], 0.14, actorPos[1]); dustPS.emitRate = 32; }
      else dustPS.emitRate = 0;
    }
    const gKey = isGoal ? ev.id : null;
    if (gKey && state.lastGoalKey !== gKey) {
      state.lastGoalKey = gKey; state.shakeT = 0.35;
      if (goalPS) { goalPS.emitter.set(ev.to[0] < 0 ? -49.5 : 49.5, 3.6, 0); goalPS.emitRate = 170; setTimeout(() => { if (goalPS) goalPS.emitRate = 0; }, 420); }
    } else if (!isGoal && state.lastGoalKey === ev.id) state.lastGoalKey = null;

    if (state.camMode === 'broadcast' || state.camMode === 'ball') {
      const bx = bp ? bp.x : ev.from[0], bz = bp ? bp.z : ev.from[1], gx = ev.to[0], k = 0.09;
      if (state.camMode === 'broadcast') {
        const tgtTx = clamp(bx * 0.55 + gx * 0.25, -26, 26), tgtTz = clamp(bz * 0.25, -8, 8);
        state.tx += (tgtTx - state.tx) * k; state.tz += (tgtTz - state.tz) * k;
        state.yaw += (clamp(-tgtTx * 0.007, -0.25, 0.25) - state.yaw) * k;
        state.pitch += (0.52 - state.pitch) * k; state.radius += ((shotProg > 0 ? 78 : 94) - state.radius) * k;
      } else {
        const tgtTx = clamp(bx * 0.8 + gx * 0.2, -40, 40), tgtTz = clamp(bz * 0.65, -20, 20);
        state.tx += (tgtTx - state.tx) * k; state.tz += (tgtTz - state.tz) * k;
        state.yaw += ((gx >= 0 ? -0.40 : 0.40) - state.yaw) * k;
        state.pitch += (0.36 - state.pitch) * k; state.radius += ((shotProg > 0 ? 38 : 48) - state.radius) * k;
      }
    }
    let shX = 0, shY = 0;
    if (state.shakeT > 0 && (state.camMode === 'broadcast' || state.camMode === 'ball')) {
      const amp = state.shakeT * 1.4; shX = Math.sin(t * 95) * amp; shY = Math.cos(t * 110) * amp * 0.6;
    }
    const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch), cy = Math.cos(state.yaw), sy = Math.sin(state.yaw);
    camera.position.set(state.tx + shX + state.radius*cp*sy, 1 + shY + state.radius*sp, state.tz + state.radius*cp*cy);
    camera.setTarget(new BABYLON.Vector3(state.tx, 1.0, state.tz));

    const pulse = isGoal ? Math.abs(Math.sin(t * 28)) : 0;
    goalLeft.light.intensity = ev.to[0] < 0 ? 6.5 * pulse : 0;
    goalRight.light.intensity = ev.to[0] > 0 ? 6.5 * pulse : 0;

    if (engine.beginFrame) engine.beginFrame();
    scene.render();
    if (engine.endFrame) engine.endFrame();
    updateLabels(w, h);

    document.getElementById('score-pill').textContent = \`LIV \${ev.score.replace('–', ' – TOT ')}\`;
    document.getElementById('clock-pill').textContent = ev.label;
    document.getElementById('kind-pill').textContent = ev.kind === 'goal' ? 'GOAL' : 'CHANCE';
    document.getElementById('commentary').textContent = ev.note;
    document.getElementById('time-readout').textContent = ev.label;
    document.getElementById('play-btn').textContent = state.playing ? 'Pause' : "Play 90'";
    document.getElementById('slowmo-badge').style.opacity = inSlowMo ? '1' : '0';
    const b = document.getElementById('goal-banner'), bt = document.getElementById('goal-banner-text');
    bt.textContent = \`GOAL \${MATCH[ev.side].short} · \${ev.title}\`;
    bt.style.background = ev.side === 'home' ? 'rgba(200,16,46,0.92)' : 'rgba(19,34,87,0.92)';
    bt.style.color = '#fffdf8'; bt.style.borderColor = THEMES[state.theme].gold;
    b.style.opacity = isGoal ? '1' : '0';
    document.querySelectorAll('.ev-btn').forEach((el, i) => { el.style.background = i === state.playIdx ? 'var(--accent)' : 'transparent'; });
  }

  function setLoopBadge(r) { loopBadge.textContent = r ? 'PLAYING' : 'IDLE'; loopBadge.style.color = r ? THEMES[state.theme].gold : ''; }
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
      const now = Date.now(), rawDt = clamp((now - last) / 1000, 0.016, 0.06); last = now;
      if (state.shakeT > 0) state.shakeT = Math.max(0, state.shakeT - rawDt);
      const ev = curEv();
      const inSlow = state.slowMo && ev.kind === 'goal' && state.eventT >= 0.75 && state.eventT <= 0.96;
      const dt = inSlow ? rawDt * 0.35 : rawDt;
      let busy = false;
      if (state.playing) {
        state.eventT += dt / 3.4;
        if (state.eventT >= 1) {
          if (state.playIdx < MATCH.events.length - 1) { state.playIdx++; state.eventT = 0; syncUI(); busy = true; }
          else if (state.loop) { state.playIdx = 0; state.eventT = 0; syncUI(); busy = true; }
          else { state.eventT = 1; state.playing = false; }
        } else busy = true;
      }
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
      const on = (b.dataset.cam === 'broadcast' && state.camMode === 'broadcast') || (b.dataset.cam === 'ball' && state.camMode === 'ball');
      b.style.background = on ? '#d97706' : 'transparent'; b.style.color = on ? '#ffffff' : ''; b.style.borderColor = on ? '#d97706' : '';
    });
    document.getElementById('mode-btn').textContent = state.mode === 'timeline' ? 'View: Timeline' : 'View: Composite';
    document.getElementById('labels-btn').textContent = state.showNames ? 'Names: On' : 'Names: Off';
    document.getElementById('slowmo-btn').textContent = state.slowMo ? 'Slow-Mo: On' : 'Slow-Mo: Off';
    document.getElementById('loop-btn').textContent = state.loop ? 'Loop: On' : 'Loop: Off';
    const livK = getTeamKit('LIV', state.livKitMode), totK = getTeamKit('TOT', state.totKitMode);
    const lbl = m => m === 'home' ? 'Home' : m === 'away' ? 'Away' : 'Alt';
    document.getElementById('liv-kit-btn').textContent = 'LIV: ' + lbl(state.livKitMode);
    document.getElementById('tot-kit-btn').textContent = 'TOT: ' + lbl(state.totKitMode);
    document.getElementById('legend-bar').innerHTML =
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:\${livK.jersey};border:1px solid \${livK.trim}"></span>LIV</span>\` +
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:\${totK.jersey};border:1px solid \${totK.trim}"></span>TOT</span>\` +
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:\${th.gold}"></span>Goal</span>\` +
      \`<span><span class="inline-block w-2 h-2 rounded-full mr-1" style="background:\${th.teal}"></span>Chain</span>\`;
    const pins = document.getElementById('timeline-pins');
    pins.innerHTML = MATCH.events.map((ev, i) => {
      const left = Math.max(2, Math.min(98, (ev.min / MATCH.maxMin) * 100)), isG = ev.kind === 'goal', on = i === state.playIdx, sz = isG ? (on ? 12 : 10) : (on ? 9 : 7);
      return \`<button data-pin="\${i}" title="\${ev.label} \${ev.title}" class="absolute -translate-x-1/2 rounded-full border transition hover:scale-125" style="left:\${left}%;top:\${12-sz/2}px;width:\${sz}px;height:\${sz}px;background:\${isG?th.gold:'#64748b'};border-color:\${on?'#fff':'transparent'};"></button>\`;
    }).join('');
    pins.querySelectorAll('[data-pin]').forEach(btn => btn.addEventListener('click', () => { state.playIdx = Number(btn.dataset.pin); state.eventT = 0; state.playing = true; syncUI(); startLoop(); }));
  }

  document.getElementById('stats-grid').innerHTML = MATCH.stats.map(([k, v]) => \`<div><div class="text-[var(--muted-foreground)]">\${k}</div><div class="font-medium mt-0.5">\${v}</div></div>\`).join('');
  document.getElementById('event-list').innerHTML = MATCH.events.map((ev, i) => \`
    <button data-ev="\${i}" class="ev-btn w-full text-left px-3.5 py-2 flex items-center justify-between gap-2 transition hover:opacity-90">
      <div class="min-w-0"><div class="text-xs font-medium truncate">\${ev.title}</div><div class="text-[11px] font-mono text-[var(--muted-foreground)]">\${ev.label} · \${ev.score} · \${MATCH[ev.side].short}</div></div>
      <span class="text-[11px] font-mono font-semibold shrink-0" style="color:\${ev.kind==='goal'?'#d97706':'var(--muted-foreground)'}">\${ev.kind==='goal'?'GOAL':'SHOT'}</span>
    </button>\`).join('');
  document.querySelectorAll('.ev-btn').forEach(b => b.addEventListener('click', () => { state.playIdx = Number(b.dataset.ev); state.eventT = 0; state.playing = true; syncUI(); startLoop(); }));

  document.getElementById('play-btn').addEventListener('click', () => { if (state.playing) { state.playing = false; stopAnimation(); draw(); } else { if (state.playIdx >= MATCH.events.length - 1 && state.eventT >= 1) { state.playIdx = 0; state.eventT = 0; } state.playing = true; startLoop(); } });
  document.getElementById('mode-btn').addEventListener('click', () => { state.mode = state.mode === 'timeline' ? 'composite' : 'timeline'; builtKey = null; syncUI(); draw(); });
  document.getElementById('labels-btn').addEventListener('click', () => { state.showNames = !state.showNames; builtKey = null; syncUI(); draw(); });
  document.getElementById('slowmo-btn').addEventListener('click', () => { state.slowMo = !state.slowMo; syncUI(); draw(); });
  document.getElementById('loop-btn').addEventListener('click', () => { state.loop = !state.loop; syncUI(); });
  const KCYC = ['home', 'away', 'alt'];
  document.getElementById('liv-kit-btn').addEventListener('click', () => { state.livKitMode = KCYC[(KCYC.indexOf(state.livKitMode)+1)%3]; builtKey = null; syncUI(); draw(); });
  document.getElementById('tot-kit-btn').addEventListener('click', () => { state.totKitMode = KCYC[(KCYC.indexOf(state.totKitMode)+1)%3]; builtKey = null; syncUI(); draw(); });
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
    const m = b.dataset.cam, ev = curEv();
    if (m === 'broadcast' || m === 'ball') { state.camMode = m; state.targetCam = null; syncUI(); draw(); startLoop(); return; }
    state.camMode = 'manual';
    if (m === 'full') state.targetCam = { ...DEFAULT_CAM };
    else if (m === 'close') state.targetCam = { yaw: -0.55, pitch: 0.30, radius: 28, tx: ev.from[0], tz: ev.from[1] };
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
    if (ptrs.size === 1) { state.yaw -= (e.clientX-lx)*0.008; state.pitch = clamp(state.pitch+(e.clientY-ly)*0.007, 0.14, 1.46); lx = e.clientX; ly = e.clientY; draw(); }
    else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x-b.x, a.y-b.y); if (lastPinchDist && d > 0) { state.radius = clamp(state.radius*(lastPinchDist/d), 18, 260); draw(); } lastPinchDist = d; }
  });
  const endPtr = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) lastPinchDist = null; };
  canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (state.camMode !== 'manual') { state.camMode = 'manual'; syncUI(); } state.radius = clamp(state.radius + e.deltaY*0.08, 18, 260); state.targetCam = null; draw(); }, { passive: false });

  const pageShell = document.getElementById('page-shell'), viewerCol = document.getElementById('viewer-col'), sideCol = document.getElementById('side-col');
  const theaterBtn = document.getElementById('theater-btn'), fsBtn = document.getElementById('fs-btn'), stageFsBtn = document.getElementById('stage-fs-btn');
  function applyTheater() {
    if (state.theater) {
      pageShell.classList.replace('max-w-7xl', 'max-w-none'); viewerCol.classList.replace('lg:col-span-8', 'lg:col-span-12');
      sideCol.classList.remove('lg:col-span-4', 'space-y-3'); sideCol.classList.add('lg:col-span-12', 'grid', 'grid-cols-1', 'md:grid-cols-3', 'gap-3');
      stageFrame.style.maxHeight = '78vh'; theaterBtn.textContent = 'Exit Theater'; theaterBtn.style.background = '#d97706'; theaterBtn.style.color = '#fff'; theaterBtn.style.borderColor = '#d97706';
    } else {
      pageShell.classList.replace('max-w-none', 'max-w-7xl'); viewerCol.classList.replace('lg:col-span-12', 'lg:col-span-8');
      sideCol.classList.add('lg:col-span-4', 'space-y-3'); sideCol.classList.remove('lg:col-span-12', 'grid', 'grid-cols-1', 'md:grid-cols-3', 'gap-3');
      stageFrame.style.maxHeight = ''; theaterBtn.textContent = 'Theater'; theaterBtn.style.background = ''; theaterBtn.style.color = ''; theaterBtn.style.borderColor = '';
    }
    draw(); setTimeout(draw, 190);
  }
  theaterBtn.addEventListener('click', () => { state.theater = !state.theater; applyTheater(); });
  const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const syncFsButtons = () => { const on = isFs(); fsBtn.textContent = on ? 'Exit FS' : 'Fullscreen'; stageFsBtn.textContent = on ? '×' : 'FS'; };
  const toggleFs = () => { try { if (isFs()) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document); else { const fn = stageFrame.requestFullscreen || stageFrame.webkitRequestFullscreen; const p = fn?.call(stageFrame); if (p?.catch) p.catch(() => {}); } } catch (e) {} };
  fsBtn.addEventListener('click', toggleFs); stageFsBtn.addEventListener('click', toggleFs);
  document.addEventListener('fullscreenchange', () => { syncFsButtons(); draw(); setTimeout(draw, 120); });
  document.addEventListener('webkitfullscreenchange', () => { syncFsButtons(); draw(); setTimeout(draw, 120); });
  window.addEventListener('resize', draw);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => draw()).observe(stageFrame);

  applyTheme(); syncUI(); syncFsButtons(); startLoop();
})().catch(err => {
  console.error(err);
  const fb = document.getElementById('webgl-fallback'), gb = document.getElementById('gpu-badge');
  if (gb) gb.textContent = 'ERR';
  if (fb) { fb.classList.remove('hidden'); fb.textContent = 'Render error: ' + (err && err.message ? err.message : String(err)); }
});
</script>
</body>
</html>
`.replace('/*__BABYLON_INLINE__*/', () => babylon);

const outPath = path.join(ART, 'liverpool_tottenham_webgpu_90.html');
fs.writeFileSync(outPath, html, 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if (scripts.length !== 2) throw new Error('Expected 2 scripts, got ' + scripts.length);
new Function(scripts[1][1]);
console.log('Built:', outPath, 'bytes:', fs.statSync(outPath).size, 'SYNTAX OK');

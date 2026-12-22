import fs from 'node:fs';
import path from 'node:path';

const ART = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/b7526f82-17e1-4609-b828-aa3637c4c6fb';
const babylon = fs.readFileSync(path.join(ART, 'scratch/babylon_pkg/node_modules/babylonjs/babylon.js'), 'utf8');
const matchSrc = fs.readFileSync(path.join(ART, 'scratch/liv_tot_match.js'), 'utf8');
const scData = fs.readFileSync(path.join(ART, 'scratch/sc_1886347_goal_chain.json'), 'utf8');
const srcLines = fs.readFileSync(path.join(ART, 'scratch/build_liv_tot_webgpu.mjs'), 'utf8').split('\n');
const sharedEngineChunk = srcLines
  .slice(272, 575)
  .join('\n')
  .replace(/\\`/g, '`')
  .replace(/\\\$/g, '$');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>FIELD WebGPU — Liverpool 2–1 Tottenham (Whole 90 Frankenstein · SkillCorner Graft)</title>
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
          <span class="text-[11px] font-mono tracking-wider uppercase text-[var(--muted-foreground)]">Frankenstein Hybrid · Anfield GW16 · 19 Dec 2026</span>
          <span id="gpu-badge" class="text-[11px] font-mono px-1.5 py-0.5 rounded border border-amber-500/40 text-amber-600 dark:text-amber-400">INIT...</span>
          <span class="text-[11px] font-mono px-1.5 py-0.5 rounded border border-emerald-500/40 text-emerald-600 dark:text-emerald-400">EVENTS &amp; CHAINS: ANCHORED</span>
          <span id="mode-badge" class="text-[11px] font-mono px-1.5 py-0.5 rounded border border-sky-500/40 text-sky-600 dark:text-sky-400">OFF-BALL: SKILLCORNER GRAFT</span>
          <span id="loop-badge" class="text-[11px] font-mono px-1.5 py-0.5 rounded border border-[var(--border)] text-[var(--muted-foreground)]">IDLE</span>
        </div>
        <h1 class="text-base sm:text-xl font-semibold tracking-tight mt-0.5">Liverpool 2–1 Tottenham Hotspur — Whole 90 Frankenstein (SkillCorner Template)</h1>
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

          <div id="graft-pill" class="pointer-events-none absolute left-2.5 top-2.5 px-2 py-1 rounded font-mono text-[10px] border z-30 flex items-center gap-1.5">
            <span id="graft-dot" class="inline-block w-2 h-2 rounded-full"></span>
            <span id="graft-text">SKILLCORNER GRAFT</span>
          </div>
          <div id="slowmo-badge" class="pointer-events-none absolute left-2.5 top-10 px-2 py-0.5 rounded font-mono text-[10px] font-bold tracking-widest border border-amber-400/60 bg-slate-900/80 text-amber-300 opacity-0 transition-opacity duration-150 z-30">SLOW-MO · 0.35×</div>
          <div id="goal-banner" class="pointer-events-none absolute inset-x-0 top-3 flex justify-center opacity-0 transition-opacity duration-150 px-12">
            <div id="goal-banner-text" class="px-3 py-1 rounded-md font-mono text-[11px] sm:text-xs font-bold tracking-wider border shadow-md text-center"></div>
          </div>
          <div id="webgl-fallback" class="hidden absolute inset-0 flex items-center justify-center p-6 text-center text-xs font-mono text-[var(--muted-foreground)]">WebGPU and WebGL2 unavailable in this preview context.</div>
          <div id="stage-caption" class="pointer-events-none absolute left-2.5 bottom-2 px-1.5 py-0.5 rounded text-[10px] sm:text-[11px] font-mono">Drag to orbit · Pinch / +/− to zoom</div>
          <div id="stage-note" class="pointer-events-none absolute right-2.5 bottom-2 px-1.5 py-0.5 rounded text-[10px] sm:text-[11px] font-mono hidden sm:block">Anfield 90' × SkillCorner 10 Hz Graft</div>
        </div>

        <!-- Secondary Toggle Bar -->
        <div class="flex flex-wrap items-center gap-1.5 px-3 py-2 border-t border-[var(--border)] text-xs">
          <button id="hybrid-btn" class="px-2.5 py-1 rounded border font-mono font-semibold transition">Motion: Hybrid Template</button>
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
        <!-- Live Graft Blend Card -->
        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5 space-y-2.5 text-xs">
          <div class="flex items-center justify-between">
            <span class="font-mono uppercase tracking-wider text-[var(--muted-foreground)]">Live Template Graft</span>
            <span id="blend-pct" class="font-mono mono-num font-semibold text-sky-500">0% Graft</span>
          </div>
          <div class="h-2.5 rounded-full overflow-hidden bg-[var(--background)] border border-[var(--border)]">
            <div id="blend-bar" class="h-full bg-gradient-to-r from-amber-500 to-sky-400 transition-all duration-100" style="width:0%"></div>
          </div>
          <div class="flex justify-between text-[10px] font-mono text-[var(--muted-foreground)]">
            <span>Event Anchored</span>
            <span>SkillCorner 10 Hz Graft</span>
          </div>
          <div id="telemetry" class="pt-2 border-t border-[var(--border)] space-y-0.5 text-[11px] font-mono text-[var(--muted-foreground)]"></div>
        </div>

        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5 space-y-2 text-xs">
          <div class="flex items-center justify-between">
            <span class="font-mono uppercase tracking-wider text-[var(--muted-foreground)]">Frankenstein Provenance</span>
            <span class="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">Whole 90</span>
          </div>
          <div class="space-y-1 text-[11px] leading-relaxed">
            <div><span class="font-mono font-semibold text-emerald-600 dark:text-emerald-400">ANCHORED:</span> Anfield GW16 events, 3 goal chains, 54' unreported regain (<code class="font-mono">?</code>), named shot/assist actors, and 22-player lineups.</div>
            <div><span class="font-mono font-semibold text-sky-600 dark:text-sky-400">OFF-BALL GRAFT:</span> The other ~18–20 players are driven by the real 10 Hz <strong>SkillCorner</strong> 22-player motion cluster (<code class="font-mono">match 1886347</code>), mirrored by attacking end &amp; anchored to the live ball.</div>
            <div><span class="font-mono font-semibold text-amber-600 dark:text-amber-400">A/B COMPARE:</span> Toggle <strong>Motion: Hybrid Template / Event Anchored</strong> to see true curved runs &amp; defensive compression vs. the original straight interpolation.</div>
          </div>
          <div id="stats-grid" class="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-2 border-t border-[var(--border)] text-[11px]"></div>
        </div>

        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          <div class="px-3.5 py-2 border-b border-[var(--border)] flex items-center justify-between text-xs">
            <span class="font-semibold">All 10 Key Moments (90')</span>
            <span class="font-mono text-[var(--muted-foreground)]">Click to jump</span>
          </div>
          <div id="event-list" class="divide-y divide-[var(--border)] max-h-[250px] overflow-y-auto"></div>
        </div>
      </div>
    </div>
  </div>

<script>/*__BABYLON_INLINE__*/</script>
<script>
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
  gpuBadge.className = 'text-[11px] font-mono px-1.5 py-0.5 rounded border ' + (rendererMode === 'WebGPU' ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400' : 'border-amber-500/40 text-amber-600 dark:text-amber-400');

  const scene = new BABYLON.Scene(engine);
  const c3 = hex => BABYLON.Color3.FromHexString(hex);
  const c4 = (hex, a = 1) => { const c = c3(hex); return new BABYLON.Color4(c.r, c.g, c.b, a); };
  const luminance = hex => { const c = c3(hex); return 0.2126*c.r + 0.7152*c.g + 0.0722*c.b; };
  function resolveKit(primary, secondary, isHome) {
    if (isHome) return { jersey: primary, shorts: luminance(secondary) < 0.28 ? secondary : primary, socks: primary, number: luminance(primary) > 0.55 ? '#111111' : '#ffffff', outline: luminance(primary) > 0.55 ? '#ffffff' : '#111111', trim: secondary };
    return { jersey: '#f4f5f7', shorts: luminance(primary) > 0.65 ? '#cbd5e1' : primary, socks: '#f4f5f7', number: luminance(primary) > 0.65 ? '#1e293b' : primary, outline: '#ffffff', trim: secondary };
  }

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
    theme: 'evening', mode: 'timeline', playIdx: 2, eventT: 0, playing: true, loop: true, slowMo: true,
    useHybrid: true, showNames: true, aspectMode: 'auto', camMode: 'broadcast', theater: false,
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

${sharedEngineChunk}

  // Role-bound SkillCorner 1886347 indices (0..21) for LIV (home) & TOT (away)
  const FORM_HOME = [[-47,0],[-26,-21],[-28,-7],[-28,7],[-26,21],[-12,-14],[-12,0],[-12,14],[8,-18],[8,18],[18,0]];
  const FORM_AWAY = [[47,0],[26,21],[28,7],[28,-7],[26,-21],[12,14],[12,0],[12,-14],[-8,18],[-8,-18],[-18,0]];
  const NUM_HOME = [1,6,4,5,8,10,80,18,7,29,9];
  const NUM_AWAY = [31,20,37,6,23,8,19,11,10,20,19];
  // Attacking indices (SC home 0..10) & defending indices (SC away 11..21)
  const SC_ATK = [0, 6, 1, 8, 7, 10, 2, 3, 5, 9, 4];
  const SC_DEF = [11, 20, 16, 12, 15, 18, 17, 19, 21, 13, 14];

  const scFrames = SC.frames, scN = scFrames.length, scDur = SC.duration;
  const catmull = (p0, p1, p2, p3, t) => {
    const t2 = t * t, t3 = t2 * t;
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2*p0 - 5*p1 + 4*p2 - p3) * t2 + (-p0 + 3*p1 - 3*p2 + p3) * t3);
  };
  function sampleSCTemplate(u) {
    // Catmull-Rom cubic interpolation across SkillCorner's 10 Hz frames for silky 60+ fps curves
    const f = Math.max(0, Math.min(1, u)) * (scN - 1);
    const i1 = Math.floor(f);
    const i0 = Math.max(0, i1 - 1);
    const i2 = Math.min(scN - 1, i1 + 1);
    const i3 = Math.min(scN - 1, i1 + 2);
    const t = f - i1;
    const f0 = scFrames[i0], f1 = scFrames[i1], f2 = scFrames[i2], f3 = scFrames[i3];
    return {
      f0, f1, f2, f3, t, frameNum: f1.f,
      bx: catmull(f0.b[0], f1.b[0], f2.b[0], f3.b[0], t),
      bz: catmull(f0.b[2], f1.b[2], f2.b[2], f3.b[2], t)
    };
  }
  const wrapAngle = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
  const lerpAngle = (cur, tgt, k) => cur + wrapAngle(tgt - cur) * k;
  const clonePose = p => ({ ...p });

  const arcsGroup = new BABYLON.TransformNode('arcs', scene);
  let activePlayers = [], activeLabels = [], builtArcKey = null, builtRigKey = null;
  let chainCurvePts = [], shotCurvePts = [], lastBallPos = null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeIO = u => u < 0.5 ? 2*u*u : 1 - Math.pow(-2*u + 2, 2)/2;
  const curEv = () => MATCH.events[state.playIdx];

  function sampleCurveSmooth(pts, u) {
    if (!pts || pts.length === 0) return null;
    if (pts.length === 1) return pts[0].clone();
    const f = clamp(u, 0, 1) * (pts.length - 1);
    const i0 = Math.floor(f), i1 = Math.min(pts.length - 1, i0 + 1), a = f - i0;
    return BABYLON.Vector3.Lerp(pts[i0], pts[i1], a);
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

  // Optional anti-aliasing post-process for crisp pitch lines
  try { new BABYLON.FxaaPostProcess('fxaa', 1.0, camera); } catch (e) {}

  function ensureRigs() {
    const want = state.livKitMode + '|' + state.totKitMode + '|' + state.showNames;
    if (builtRigKey === want && activePlayers.length === 22) return;
    builtRigKey = want;
    for (const p of activePlayers) p.rig.dispose();
    activePlayers = []; activeLabels = []; labelLayer.innerHTML = '';

    const livK = getTeamKit('LIV', state.livKitMode), totK = getTeamKit('TOT', state.totKitMode);
    const addTeam = (side, names, baseForm, nums, kit, gkKit) => {
      names.forEach((nm, i) => {
        const isGK = i === 0;
        const b = baseForm[i];
        const rig = createSoccerRig({ kit: isGK ? gkKit : kit, number: nums[i], isGK, isActor: false, isPartner: false, idHash: i + (side === 'away' ? 11 : 0) });
        rig.root.position.set(b[0], 0, b[1]);
        const pObj = {
          side, nm, i, isGK, isActor: false, isPartner: false, rig,
          sx: b[0], sz: b[1], ex: b[0], ez: b[1], cx: b[0], cz: b[1],
          yaw: side === 'home' ? 0 : Math.PI,
          stridePhase: i * 1.13 + (side === 'away' ? 2.4 : 0),
          pose: clonePose(isGK ? POSES.gkReady : POSES.stand),
          scAtk: SC_ATK[i], scDef: SC_DEF[i]
        };
        activePlayers.push(pObj);
        if (state.showNames) {
          const el = document.createElement('div');
          el.className = 'absolute -translate-x-1/2 -translate-y-full px-1 py-0.5 rounded font-mono text-[9px] leading-none whitespace-nowrap border pointer-events-none';
          el.textContent = nm.split(' ').slice(-1)[0];
          labelLayer.appendChild(el);
          activeLabels.push({ el, p: pObj });
        }
      });
    };
    addTeam('home', MATCH.home.names, FORM_HOME, NUM_HOME, livK, GK_LIV);
    addTeam('away', MATCH.away.names, FORM_AWAY, NUM_AWAY, totK, GK_TOT);
    builtArcKey = null; // refresh actor/partner labels & anchors
  }

  function updateEventArcsAndAnchors(ev, snapPositions) {
    builtArcKey = state.mode + '|' + ev.id + '|' + state.theme;
    const th = THEMES[state.theme];
    for (const child of arcsGroup.getChildren()) child.dispose(false, true);
    chainCurvePts = []; shotCurvePts = [];

    const drawRibbon = (pts, hex, r = 0.24, alpha = 0.90) => {
      if (pts.length < 2) return;
      const m = new BABYLON.StandardMaterial('rb_' + hex + '_' + Math.random(), scene);
      m.diffuseColor = c3(hex); m.emissiveColor = c3(hex); m.alpha = alpha;
      const tube = BABYLON.MeshBuilder.CreateTube('tb_' + Math.random(), { path: pts, radius: r, tessellation: 10 }, scene);
      tube.material = m; tube.parent = arcsGroup;
    };

    const drawList = state.mode === 'composite' ? MATCH.events : [ev];
    for (const e of drawList) {
      const isCur = e.id === ev.id;
      const sp = sampleArc(e.from, e.to, e.h, 36);
      if (isCur) shotCurvePts = sp;
      drawRibbon(sp, e.kind === 'goal' ? th.gold : (e.side === 'home' ? '#ef4444' : '#64748b'), isCur ? 0.30 : 0.16, isCur ? 0.95 : 0.40);
      if (isCur && e.chain && e.chain.length >= 2) {
        const chPts = [];
        for (let i = 0; i < e.chain.length - 1; i++) {
          const seg = sampleArc(e.chain[i], e.chain[i+1], 0.35, 22);
          if (i > 0) seg.shift();
          chPts.push(...seg);
        }
        chainCurvePts = chPts;
        drawRibbon(chPts, th.teal, 0.24, 0.90);
      }
      if (isCur && e.leadIn) {
        const li = e.leadIn;
        drawRibbon(sampleArc([li.corner[0], li.corner[1]], [li.corner[2], li.corner[3]], 2.2, 24), '#f59e0b', 0.18, 0.65);
        drawRibbon(sampleArc([li.clear[0], li.clear[1]], [li.clear[2], li.clear[3]], 0.9, 20), '#94a3b8', 0.16, 0.60);
      }
    }

    // Re-anchor pooled players without destroying rigs (zero hitch!)
    for (const p of activePlayers) {
      const baseForm = p.side === 'home' ? FORM_HOME : FORM_AWAY;
      const b = baseForm[p.i];
      p.isActor = p.nm === ev.actor;
      p.isPartner = p.nm === ev.partner;
      const shiftX = ev.side === 'home' ? (p.side === 'home' ? 12 : 10) : (p.side === 'away' ? -12 : -10);
      let sx = p.isGK ? b[0] : clamp(b[0] + shiftX, -44, 44);
      let sz = p.isGK ? b[1] : clamp(b[1] + (ev.focusZ || 0) * 0.25, -30, 30);
      let ex = sx + (ev.side === 'home' ? 6 : -6);
      let ez = sz;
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
      if (snapPositions) { p.cx = sx; p.cz = sz; }
    }

    // Refresh label styling in place
    for (const item of activeLabels) {
      const p = item.p;
      item.el.textContent = (p.isActor ? '★ ' : '') + p.nm.split(' ').slice(-1)[0];
      item.el.style.background = p.isActor ? 'rgba(217,119,6,0.92)' : (p.side === 'home' ? 'rgba(127,29,29,0.82)' : 'rgba(15,23,42,0.84)');
      item.el.style.color = p.isActor ? '#fff' : '#f8fafc';
      item.el.style.borderColor = p.isActor ? '#fde047' : (p.isPartner ? '#2dd4bf' : 'rgba(255,255,255,0.28)');
    }
    lastBallPos = null;
  }

  function updateLabels(w, h) {
    if (!state.showNames) return;
    const mat = scene.getTransformMatrix();
    const vp = camera.viewport.toGlobal(w, h);
    for (const item of activeLabels) {
      const pos = new BABYLON.Vector3(item.p.cx, 3.85, item.p.cz);
      const proj = BABYLON.Vector3.Project(pos, BABYLON.Matrix.Identity(), mat, vp);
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
    const wantArcKey = state.mode + '|' + ev.id + '|' + state.theme;
    if (builtArcKey !== wantArcKey) updateEventArcsAndAnchors(ev, false);

    const t = clamp(state.eventT, 0, 1);
    const ep = easeIO(clamp(t / 0.72, 0, 1));
    const buildShare = chainCurvePts.length > 1 ? 0.56 : 0;
    const shotProg = buildShare > 0 ? clamp((t - buildShare) / (1 - buildShare), 0, 1) : t;
    const isGoal = ev.kind === 'goal' && shotProg >= 0.72;
    const inSlowMo = state.slowMo && ev.kind === 'goal' && shotProg >= 0.45 && shotProg <= 0.95;

    // Smooth fractional curve interpolation for ball flight (zero stepping in Slow-Mo!)
    let bp = null;
    if (shotProg > 0 && shotCurvePts.length > 1) bp = sampleCurveSmooth(shotCurvePts, shotProg);
    else if (chainCurvePts.length > 1) bp = sampleCurveSmooth(chainCurvePts, clamp(t / buildShare, 0, 1));
    if (bp) {
      ballMesh.position.copyFrom(bp);
      if (lastBallPos) {
        const bdx = bp.x - lastBallPos.x, bdz = bp.z - lastBallPos.z;
        const bDistMove = Math.hypot(bdx, bdz);
        if (bDistMove > 0.001 && bDistMove < 8) {
          ballMesh.rotation.z -= bdx / 0.46;
          ballMesh.rotation.x += bdz / 0.46;
        }
      }
      lastBallPos = bp.clone();
      ballShd.position.set(bp.x, 0.04, bp.z);
      const sScale = clamp(1 - (bp.y - 0.42) * 0.09, 0.42, 1.0);
      ballShd.scaling.set(sScale, sScale, 1);
    }

    // SkillCorner 10 Hz Catmull-Rom graft aligned to event direction & live ball
    const mirrorX = ev.side === 'home' ? 1 : -1;
    const mirrorZ = (ev.from[1] || 0) >= 0 ? 1 : -1;
    const sc = sampleSCTemplate(t * 0.94);
    const bx = bp ? bp.x : ev.from[0], bz = bp ? bp.z : ev.from[1];
    const anchorOffX = bx - mirrorX * sc.bx;
    const anchorOffZ = bz - mirrorZ * sc.bz;
    const baseBlend = state.useHybrid ? (ev.kind === 'goal' ? 0.92 : 0.78) : 0;

    // Exponential smoothing factors (frame-rate independent)
    const posK = 1 - Math.exp(-9.0 * dt);
    const yawK = 1 - Math.exp(-10.0 * dt);
    const poseK = 1 - Math.exp(-12.0 * dt);
    const effSimDt = Math.max(0.004, simDt);

    let actorPos = null, actorMoving = false;
    for (const p of activePlayers) {
      // 1) Original event-anchored interpolation
      const exPos = p.sx + (p.ex - p.sx) * ep;
      const ezPos = p.sz + (p.ez - p.sz) * ep;

      // 2) Grafted SkillCorner 10 Hz Catmull-Rom tracking position
      let gxPos = exPos, gzPos = ezPos;
      const pBlend = (p.isActor || p.isPartner || p.isGK) ? 0 : baseBlend;
      if (pBlend > 0) {
        const scIdx = p.side === ev.side ? p.scAtk : p.scDef;
        const p0 = sc.f0.p[scIdx], p1 = sc.f1.p[scIdx], p2 = sc.f2.p[scIdx], p3 = sc.f3.p[scIdx];
        const rawX = catmull(p0[0], p1[0], p2[0], p3[0], sc.t);
        const rawZ = catmull(p0[1], p1[1], p2[1], p3[1], sc.t);
        gxPos = clamp(mirrorX * rawX + anchorOffX * 0.62, -45.5, 45.5);
        gzPos = clamp(mirrorZ * rawZ + anchorOffZ * 0.50, -31.5, 31.5);
      }

      const tgtX = exPos * (1 - pBlend) + gxPos * pBlend;
      const tgtZ = ezPos * (1 - pBlend) + gzPos * pBlend;
      // Smooth spring-damped motion so event jumps & template toggles glide cleanly
      const oldX = p.cx, oldZ = p.cz;
      p.cx += (tgtX - p.cx) * posK;
      p.cz += (tgtZ - p.cz) * posK;
      const dx = p.cx - oldX, dz = p.cz - oldZ;
      const speed = Math.hypot(dx, dz) / effSimDt;
      p.rig.root.position.set(p.cx, 0, p.cz);

      const bDist = Math.hypot(bx - p.cx, bz - p.cz);
      if (p.isActor) { actorPos = [p.cx, p.cz]; actorMoving = speed > 1.2 && t < 0.72; }

      // Smooth shortest-angle facing (zero snap-flipping!)
      const targetYaw = (!p.isGK && speed > 1.4) ? -Math.atan2(dz, dx) : -Math.atan2(bz - p.cz, bx - p.cx);
      p.yaw = lerpAngle(p.yaw, targetYaw, yawK);
      p.rig.root.rotation.y = p.yaw;

      // Continuous velocity-coupled stride phase & smooth pose blending
      let targetPose;
      if (p.isGK) {
        targetPose = bDist < 28 ? POSES.gkReady : POSES.stand;
      } else {
        const runAmp = clamp((speed - 0.5) / 7.5, 0, 1);
        p.stridePhase += effSimDt * (2.5 + Math.min(9.5, speed * 0.85));
        targetPose = runAmp > 0.08 ? lerpPose(POSES.stand, soccerRunPose(p.stridePhase, 0.35 + runAmp * 0.65), runAmp) : POSES.stand;
        if (p.side !== ev.side && bDist < 6.5 && !isGoal) targetPose = lerpPose(targetPose, POSES.jockey, 0.68);
        if (p.isActor && shotProg > 0 && shotProg < 0.48) targetPose = lerpPose(targetPose, POSES.kick, Math.sin((shotProg / 0.48) * Math.PI));
      }
      p.pose = lerpPose(p.pose, targetPose, poseK);
      p.rig.setPose(p.pose);
    }

    if (dustPS) {
      if (actorPos && actorMoving && state.playing) { dustPS.emitter.set(actorPos[0], 0.14, actorPos[1]); dustPS.emitRate = 30; }
      else dustPS.emitRate = 0;
    }
    const gKey = isGoal ? ev.id : null;
    if (gKey && state.lastGoalKey !== gKey) {
      state.lastGoalKey = gKey; state.shakeT = 0.32;
      if (goalPS) { goalPS.emitter.set(ev.to[0] < 0 ? -49.5 : 49.5, 3.6, 0); goalPS.emitRate = 170; setTimeout(() => { if (goalPS) goalPS.emitRate = 0; }, 420); }
    } else if (!isGoal && state.lastGoalKey === ev.id) state.lastGoalKey = null;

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

    const pulse = isGoal ? Math.abs(Math.sin(t * 28)) : 0;
    goalLeft.light.intensity = ev.to[0] < 0 ? 6.5 * pulse : 0;
    goalRight.light.intensity = ev.to[0] > 0 ? 6.5 * pulse : 0;

    if (engine.beginFrame) engine.beginFrame();
    scene.render();
    if (engine.endFrame) engine.endFrame();
    updateLabels(w, h);

    const pct = Math.round(baseBlend * 100);
    document.getElementById('score-pill').textContent = \`LIV \${ev.score.replace('–', ' – TOT ')}\`;
    document.getElementById('clock-pill').textContent = ev.label;
    document.getElementById('kind-pill').textContent = ev.kind === 'goal' ? 'GOAL' : 'CHANCE';
    document.getElementById('commentary').textContent = ev.note;
    document.getElementById('time-readout').textContent = ev.label;
    document.getElementById('play-btn').textContent = state.playing ? 'Pause' : "Play 90'";
    document.getElementById('slowmo-badge').style.opacity = inSlowMo ? '1' : '0';
    document.getElementById('blend-pct').textContent = pct + '% Graft';
    document.getElementById('blend-bar').style.width = pct + '%';

    const gp = document.getElementById('graft-pill'), gd = document.getElementById('graft-dot'), gt = document.getElementById('graft-text');
    gp.style.background = 'rgba(9,13,22,0.82)';
    gp.style.borderColor = state.useHybrid ? 'rgba(56,189,248,0.6)' : 'rgba(245,158,11,0.5)';
    gp.style.color = state.useHybrid ? '#7dd3fc' : '#fcd34d';
    gd.style.background = state.useHybrid ? '#38bdf8' : '#f59e0b';
    gt.textContent = state.useHybrid ? \`SKILLCORNER GRAFT · \${pct}% · f\${sc.frameNum} (\${mirrorX>0?'+X':'−X'})\` : 'EVENT ANCHORED ONLY (A/B)';

    document.getElementById('telemetry').innerHTML =
      \`<div>Event: <span class="text-[var(--foreground)]">\${ev.label} \${ev.actor}</span> · side: <span class="text-[var(--foreground)]">\${ev.side}</span></div>\` +
      \`<div>Donor frame: <span class="text-[var(--foreground)]">SC f\${sc.frameNum}</span> · mirror: <span class="text-[var(--foreground)]">X:\${mirrorX>0?'+1':'-1'} Z:\${mirrorZ>0?'+1':'-1'}</span></div>\` +
      \`<div>Anchor offset: <span class="text-[var(--foreground)]">(\${anchorOffX.toFixed(1)}, \${anchorOffZ.toFixed(1)})</span></div>\`;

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
    draw(0.016, 0.016); if (!state.playing && !state.targetCam) { stopAnimation(); return; }
    setLoopBadge(true); if (state.rafId != null || state.timerId != null) return;
    let last = performance.now(), pending = false;
    const schedule = () => {
      if (pending) return; pending = true; let fired = false;
      const run = () => {
        if (fired) return; fired = true; pending = false;
        if (state.rafId != null) { cancelAnimationFrame(state.rafId); state.rafId = null; }
        if (state.timerId != null) { clearTimeout(state.timerId); state.timerId = null; }
        tick();
      };
      if (typeof requestAnimationFrame === 'function') {
        state.rafId = requestAnimationFrame(run);
        state.timerId = setTimeout(run, 120); // backup only if rAF is throttled
      } else {
        state.timerId = setTimeout(run, 16);
      }
    };
    const tick = () => {
      const now = performance.now(), rawDt = clamp((now - last) / 1000, 0.008, 0.05); last = now;
      if (state.shakeT > 0) state.shakeT = Math.max(0, state.shakeT - rawDt);
      const ev = curEv();
      const inSlow = state.slowMo && ev.kind === 'goal' && state.eventT >= 0.75 && state.eventT <= 0.96;
      const dt = inSlow ? rawDt * 0.35 : rawDt;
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
    document.querySelectorAll('[data-theme-btn]').forEach(b => { const on = b.dataset.themeBtn === state.theme; b.style.background = on ? 'var(--primary)' : 'transparent'; b.style.color = on ? 'var(--primary-foreground)' : 'var(--muted-foreground)'; });
    document.querySelectorAll('.ar-btn').forEach(b => { const on = b.dataset.ar === state.aspectMode; b.style.background = on ? 'var(--primary)' : 'transparent'; b.style.color = on ? 'var(--primary-foreground)' : 'var(--muted-foreground)'; });
    document.querySelectorAll('.cam-btn').forEach(b => {
      const on = (b.dataset.cam === 'broadcast' && state.camMode === 'broadcast') || (b.dataset.cam === 'ball' && state.camMode === 'ball');
      b.style.background = on ? '#d97706' : 'transparent'; b.style.color = on ? '#ffffff' : ''; b.style.borderColor = on ? '#d97706' : '';
    });
    const hb = document.getElementById('hybrid-btn'), mb = document.getElementById('mode-badge');
    hb.textContent = state.useHybrid ? 'Motion: Hybrid Template' : 'Motion: Event Anchored';
    hb.style.background = state.useHybrid ? '#0284c7' : '#d97706';
    hb.style.color = '#fff'; hb.style.borderColor = state.useHybrid ? '#0284c7' : '#d97706';
    mb.textContent = state.useHybrid ? 'OFF-BALL: SKILLCORNER GRAFT' : 'OFF-BALL: EVENT ANCHORED';
    document.getElementById('mode-btn').textContent = state.mode === 'timeline' ? 'View: Timeline' : 'View: Composite';
    document.getElementById('labels-btn').textContent = state.showNames ? 'Names: On' : 'Names: Off';
    document.getElementById('slowmo-btn').textContent = state.slowMo ? 'Slow-Mo: On' : 'Slow-Mo: Off';
    document.getElementById('loop-btn').textContent = state.loop ? 'Loop: On' : 'Loop: Off';
    const lbl = m => m === 'home' ? 'Home' : m === 'away' ? 'Away' : 'Alt';
    document.getElementById('liv-kit-btn').textContent = 'LIV: ' + lbl(state.livKitMode);
    document.getElementById('tot-kit-btn').textContent = 'TOT: ' + lbl(state.totKitMode);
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

  document.getElementById('hybrid-btn').addEventListener('click', () => { state.useHybrid = !state.useHybrid; syncUI(); draw(); });
  document.getElementById('play-btn').addEventListener('click', () => { if (state.playing) { state.playing = false; stopAnimation(); draw(); } else { if (state.playIdx >= MATCH.events.length - 1 && state.eventT >= 1) { state.playIdx = 0; state.eventT = 0; } state.playing = true; startLoop(); } });
  document.getElementById('mode-btn').addEventListener('click', () => { state.mode = state.mode === 'timeline' ? 'composite' : 'timeline'; builtArcKey = null; syncUI(); draw(); });
  document.getElementById('labels-btn').addEventListener('click', () => { state.showNames = !state.showNames; builtRigKey = null; syncUI(); draw(); });
  document.getElementById('slowmo-btn').addEventListener('click', () => { state.slowMo = !state.slowMo; syncUI(); draw(); });
  document.getElementById('loop-btn').addEventListener('click', () => { state.loop = !state.loop; syncUI(); });
  const KCYC = ['home', 'away', 'alt'];
  document.getElementById('liv-kit-btn').addEventListener('click', () => { state.livKitMode = KCYC[(KCYC.indexOf(state.livKitMode)+1)%3]; builtRigKey = null; syncUI(); draw(); });
  document.getElementById('tot-kit-btn').addEventListener('click', () => { state.totKitMode = KCYC[(KCYC.indexOf(state.totKitMode)+1)%3]; builtRigKey = null; syncUI(); draw(); });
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
  window.addEventListener('resize', draw);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => draw()).observe(stageFrame);

  applyTheme(); syncUI(); syncFsButtons(); startLoop();
})().catch(err => {
  console.error(err);
  const fb = document.getElementById('webgl-fallback');
  if (fb) { fb.classList.remove('hidden'); fb.textContent = 'Renderer error: ' + err.message; }
});
</script>
</body>
</html>`;

const outPath = path.join(ART, 'liverpool_tottenham_frankenstein_90.html');
const finalHtml = html
  .replace('/*__BABYLON_INLINE__*/', () => babylon)
  .replace('/*__SC_DATA__*/', () => scData);
fs.writeFileSync(outPath, finalHtml);
console.log('Wrote', outPath, 'bytes:', fs.statSync(outPath).size);

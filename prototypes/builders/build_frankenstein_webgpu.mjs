import fs from 'node:fs';
import path from 'node:path';

const ART = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/b7526f82-17e1-4609-b828-aa3637c4c6fb';
const babylon = fs.readFileSync(path.join(ART, 'scratch/babylon_pkg/node_modules/babylonjs/babylon.js'), 'utf8');
const bsdData = fs.readFileSync(path.join(ART, 'scratch/bsd_parma_udinese.json'), 'utf8');
const scData = fs.readFileSync(path.join(ART, 'scratch/sc_1886347_goal_chain.json'), 'utf8');
const srcLines = fs.readFileSync(path.join(ART, 'scratch/build_liv_tot_webgpu.mjs'), 'utf8').split('\n');
const sharedEngineChunk = srcLines
  .slice(272, 575)
  .join('\n')
  .replace(/\\`/g, '`')
  .replace(/\\\$/g, '$')
  .replace("'ANFIELD RD END'", "'CURVA NORD (PARMA)'")
  .replace("'THE KOP END'", "'AWAY END (UDINESE)'");

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>FIELD WebGPU — Parma vs Udinese (Frankenstein Hybrid · BSD + SkillCorner Template)</title>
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
          <span class="text-[11px] font-mono tracking-wider uppercase text-[var(--muted-foreground)]">Frankenstein Hybrid · Serie A · BSD 210143 × SkillCorner 1886347</span>
          <span id="gpu-badge" class="text-[11px] font-mono px-1.5 py-0.5 rounded border border-amber-500/40 text-amber-600 dark:text-amber-400">INIT...</span>
          <span class="text-[11px] font-mono px-1.5 py-0.5 rounded border border-emerald-500/40 text-emerald-600 dark:text-emerald-400">BALL: MEASURED (BSD)</span>
          <span id="mode-badge" class="text-[11px] font-mono px-1.5 py-0.5 rounded border border-sky-500/40 text-sky-600 dark:text-sky-400">OFF-BALL: HYBRID TEMPLATE</span>
          <span id="loop-badge" class="text-[11px] font-mono px-1.5 py-0.5 rounded border border-[var(--border)] text-[var(--muted-foreground)]">IDLE</span>
        </div>
        <h1 class="text-base sm:text-xl font-semibold tracking-tight mt-0.5">Parma vs Udinese — BSD Ball + Grafted SkillCorner 22-Player Motion</h1>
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
        <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-[var(--border)] text-xs">
          <div class="flex items-center gap-2 min-w-0">
            <span id="score-pill" class="font-mono font-semibold px-2 py-0.5 rounded border border-[var(--border)] shrink-0">PAR 0 – UDI 0</span>
            <span id="clock-pill" class="font-mono mono-num text-[var(--muted-foreground)] shrink-0">19:36</span>
            <span id="sit-pill" class="font-mono px-1.5 py-0.5 rounded border border-[var(--border)] text-[var(--muted-foreground)] shrink-0 uppercase">ATTACK</span>
          </div>
          <div class="flex flex-wrap items-center gap-1">
            <button data-cam="full" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">Full</button>
            <button data-cam="broadcast" class="cam-btn px-2 py-1 rounded border border-[var(--border)] font-medium transition">Broadcast</button>
            <button data-cam="ball" class="cam-btn px-2 py-1 rounded border border-[var(--border)] font-medium transition">Follow Ball</button>
            <button data-cam="left" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">← PAR Box</button>
            <button data-cam="right" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">UDI Box →</button>
            <button data-cam="top" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">Top</button>
          </div>
        </div>

        <div id="stage-frame" class="relative overflow-hidden">
          <canvas id="gl-canvas" class="cursor-grab active:cursor-grabbing" style="touch-action:none;"></canvas>
          <div id="label-layer" class="pointer-events-none absolute inset-0 overflow-hidden"></div>

          <div class="absolute right-2.5 top-2.5 flex flex-col gap-1 z-40">
            <button id="zoom-in" title="Zoom in" class="zoom-btn w-8 h-8 rounded-md border font-mono text-sm font-bold shadow hover:opacity-90 active:scale-95 transition">+</button>
            <button id="zoom-out" title="Zoom out" class="zoom-btn w-8 h-8 rounded-md border font-mono text-sm font-bold shadow hover:opacity-90 active:scale-95 transition">−</button>
            <button id="cam-reset" title="Reset view" class="zoom-btn w-8 h-8 rounded-md border font-mono text-[10px] font-bold shadow hover:opacity-90 active:scale-95 transition">RST</button>
            <button id="stage-fs-btn" title="Toggle fullscreen" class="zoom-btn w-8 h-8 rounded-md border font-mono text-[10px] font-bold shadow hover:opacity-90 active:scale-95 transition">FS</button>
          </div>

          <!-- Live Graft Indicator -->
          <div id="graft-pill" class="pointer-events-none absolute left-2.5 top-2.5 px-2 py-1 rounded font-mono text-[10px] border z-30 flex items-center gap-1.5 transition-colors">
            <span id="graft-dot" class="inline-block w-2 h-2 rounded-full"></span>
            <span id="graft-text">SOLVER</span>
          </div>

          <div id="event-banner" class="pointer-events-none absolute inset-x-0 top-3 flex justify-center opacity-0 transition-opacity duration-150 px-12">
            <div id="event-banner-text" class="px-3 py-1 rounded-md font-mono text-[11px] sm:text-xs font-bold tracking-wider border shadow-md text-center"></div>
          </div>
          <div id="webgl-fallback" class="hidden absolute inset-0 flex items-center justify-center p-6 text-center text-xs font-mono text-[var(--muted-foreground)]">WebGPU and WebGL2 unavailable in this preview context.</div>
          <div id="stage-caption" class="pointer-events-none absolute left-2.5 bottom-2 px-1.5 py-0.5 rounded text-[10px] sm:text-[11px] font-mono">Drag to orbit · Pinch / +/− to zoom</div>
          <div id="stage-note" class="pointer-events-none absolute right-2.5 bottom-2 px-1.5 py-0.5 rounded text-[10px] sm:text-[11px] font-mono hidden sm:block">BSD Ball × SkillCorner Template</div>
        </div>

        <div class="flex flex-wrap items-center gap-1.5 px-3 py-2 border-t border-[var(--border)] text-xs">
          <button id="hybrid-btn" class="px-2.5 py-1 rounded border font-mono font-semibold transition">Motion: Hybrid Template</button>
          <button id="labels-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Roles: On</button>
          <button id="trail-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">BSD Trail: On</button>
          <button id="speed-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Speed: 1×</button>
          <button id="loop-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Loop: On</button>
          <div class="flex items-center gap-1 pl-1 sm:pl-2 sm:border-l border-[var(--border)] font-mono text-[10px] sm:text-[11px]">
            <button id="par-kit-btn" class="px-1.5 py-0.5 rounded border border-[var(--border)] transition">PAR: Home</button>
            <button id="udi-kit-btn" class="px-1.5 py-0.5 rounded border border-[var(--border)] transition">UDI: Away</button>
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

        <div class="px-3.5 py-3 border-t border-[var(--border)] space-y-2 text-xs">
          <div class="flex items-center gap-2.5">
            <button id="play-btn" class="px-3 py-1.5 rounded border border-[var(--border)] font-mono font-semibold shrink-0 hover:opacity-90 transition min-w-[78px]">Play</button>
            <div class="flex-1 min-w-0">
              <div class="relative flex items-center h-6">
                <input id="scrubber" type="range" min="0" max="1000" value="0" class="w-full accent-amber-500 cursor-pointer" />
              </div>
              <div id="timeline-pins" class="relative h-3.5 -mt-0.5"></div>
            </div>
            <span id="time-readout" class="font-mono mono-num font-semibold w-12 text-right shrink-0">19:36</span>
          </div>
          <div id="commentary" class="text-[var(--muted-foreground)] leading-relaxed min-h-[1.75rem]"></div>
        </div>
      </div>

      <div id="side-col" class="lg:col-span-4 space-y-3">
        <!-- Blend Meter -->
        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5 space-y-2.5 text-xs">
          <div class="flex items-center justify-between">
            <span class="font-mono uppercase tracking-wider text-[var(--muted-foreground)]">Live Motion Blend</span>
            <span id="blend-pct" class="font-mono mono-num font-semibold text-sky-500">0% Template</span>
          </div>
          <div class="h-2.5 rounded-full overflow-hidden bg-[var(--background)] border border-[var(--border)]">
            <div id="blend-bar" class="h-full bg-gradient-to-r from-amber-500 to-sky-400 transition-all duration-100" style="width:0%"></div>
          </div>
          <div class="flex justify-between text-[10px] font-mono text-[var(--muted-foreground)]">
            <span>Tactical Solver (calm)</span>
            <span>SkillCorner Graft (attack)</span>
          </div>
          <div id="telemetry" class="pt-2 border-t border-[var(--border)] space-y-0.5 text-[11px] font-mono text-[var(--muted-foreground)]"></div>
        </div>

        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5 space-y-2 text-xs">
          <div class="flex items-center justify-between">
            <span class="font-mono uppercase tracking-wider text-[var(--muted-foreground)]">How It Stitches Together</span>
            <span class="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">A/B Toggleable</span>
          </div>
          <div class="space-y-1.5 text-[11px] leading-relaxed">
            <div><span class="font-mono font-semibold text-emerald-600 dark:text-emerald-400">1. ANCHOR (BSD 210143):</span> Real ball <code class="font-mono">(x, y)</code>, rolling trail, possession side, restarts, and commentary drive every frame.</div>
            <div><span class="font-mono font-semibold text-sky-600 dark:text-sky-400">2. GRAFT (SKILLCORNER 1886347):</span> During <code class="font-mono">dangerous</code>, <code class="font-mono">shot</code>, and <code class="font-mono">freekick</code> sequences, the real 22-player motion cluster is <strong>mirrored by attacking side</strong>, <strong>role-bound</strong> (<code class="font-mono">GK↔GK, CB↔CB, ST↔ST</code>), and <strong>translated onto the live BSD ball</strong>.</div>
            <div><span class="font-mono font-semibold text-amber-600 dark:text-amber-400">3. HONEST LABELS:</span> Toggle <strong>Motion: Hybrid Template / Solver Only</strong> to compare real curved runs &amp; compact blocks against pure formation shifting.</div>
          </div>
        </div>

        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          <div class="px-3.5 py-2 border-b border-[var(--border)] flex items-center justify-between text-xs">
            <span class="font-semibold">Key Measured Moments</span>
            <span class="font-mono text-[var(--muted-foreground)]">Click to jump</span>
          </div>
          <div id="event-list" class="divide-y divide-[var(--border)] max-h-[240px] overflow-y-auto"></div>
        </div>
      </div>
    </div>
  </div>

<script>/*__BABYLON_INLINE__*/</script>
<script>
const BSD = /*__BSD_DATA__*/;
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

  const THEMES = {
    evening: { bg: '#070b14', apron: '#0d1522', bowl: '#0b1220', bowlRim: '#1e293b', turfA: '#1d5431', turfB: '#184729', line: 'rgba(241,245,249,0.88)', hemi: 0.72, dir: 1.05, glow: 0.55, gold: '#f59e0b', teal: '#14b8a6', muted: '#cbd5e1', pillBg: 'rgba(9,13,22,0.78)', ctrlBg: 'rgba(15,23,42,0.88)', ctrlFg: '#f8fafc', ctrlBorder: 'rgba(148,163,184,0.35)' },
    daylight: { bg: '#dbe7f3', apron: '#c5d6e6', bowl: '#b4c6d8', bowlRim: '#64748b', turfA: '#2d7a45', turfB: '#25693a', line: 'rgba(255,255,255,0.92)', hemi: 1.05, dir: 0.92, glow: 0.12, gold: '#d97706', teal: '#0d9488', muted: '#0f172a', pillBg: 'rgba(248,250,252,0.86)', ctrlBg: 'rgba(255,255,255,0.92)', ctrlFg: '#0f172a', ctrlBorder: 'rgba(100,116,139,0.40)' }
  };

  // Verified kit properties matching createSoccerRig: jersey, shorts, socks, trim, number, outline
  const KITS = {
    PAR: [
      { label: 'Home', jersey: '#f8fafc', trim: '#0c2340', accent: '#f2c200', shorts: '#0c2340', socks: '#f8fafc', number: '#0c2340', outline: '#ffffff' },
      { label: 'Away', jersey: '#f2c200', trim: '#0c2340', accent: '#f8fafc', shorts: '#0c2340', socks: '#f2c200', number: '#0c2340', outline: '#f2c200' },
      { label: 'Third', jersey: '#0c2340', trim: '#f2c200', accent: '#f8fafc', shorts: '#0c2340', socks: '#0c2340', number: '#f2c200', outline: '#0c2340' }
    ],
    UDI: [
      { label: 'Away', jersey: '#111827', trim: '#f1f5f9', accent: '#dc2626', shorts: '#111827', socks: '#111827', number: '#f8fafc', outline: '#111827' },
      { label: 'Home', jersey: '#e2e8f0', trim: '#111827', accent: '#dc2626', shorts: '#111827', socks: '#e2e8f0', number: '#111827', outline: '#ffffff' },
      { label: 'Third', jersey: '#b91c1c', trim: '#111827', accent: '#f8fafc', shorts: '#111827', socks: '#b91c1c', number: '#ffffff', outline: '#111827' }
    ]
  };

  const DEFAULT_CAM = { yaw: 0, pitch: 0.62, radius: 112, tx: 0, tz: 0 };
  const REPLAY_DUR = 42.0;
  const state = {
    theme: 'evening', camMode: 'broadcast', aspectMode: 'auto', theater: false,
    useHybrid: true, showRoles: true, showTrail: true, loop: true, playing: true, speed: 1,
    parKitIdx: 0, udiKitIdx: 0,
    playT: 0, blendW: 0, scClock: 0,
    ...DEFAULT_CAM, targetCam: null, rafId: null, timerId: null
  };

  let glowLayer = null;
  try { glowLayer = new BABYLON.GlowLayer('glow', scene, { blurKernelSize: 24 }); glowLayer.intensity = THEMES.evening.glow; } catch (e) {}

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

  const bsdToX = x => (x - 50);
  const bsdToZ = y => (y - 50) * 0.68;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const frames = BSD.frames;
  const N = frames.length;
  const kf = frames.map((fr, i) => ({
    ...fr,
    u: i / Math.max(1, N - 1),
    wx: bsdToX(fr.pt[0]),
    wz: bsdToZ(fr.pt[1]),
    wTrail: (fr.trail || []).map(p => new BABYLON.Vector3(bsdToX(p[0]), 0.14, bsdToZ(p[1])))
  }));

  const highlights = [
    { u: kf.findIndex(f => f.disp >= '20:03') / (N-1), label: '20:03 · Udinese Dangerous (Template)', side: 'away', sit: 'dangerous' },
    { u: kf.findIndex(f => f.disp >= '21:15') / (N-1), label: '21:15 · Parma Break (Template)', side: 'home', sit: 'dangerous' },
    { u: kf.findIndex(f => f.disp >= '23:45') / (N-1), label: '23:45 · Parma Box Pressure (Template)', side: 'home', sit: 'dangerous' },
    { u: kf.findIndex(f => f.sit === 'shotofftarget') / (N-1), label: '25:48 · Udinese Shot Off Target', side: 'away', sit: 'shot' },
    { u: kf.findIndex(f => f.disp >= '26:36') / (N-1), label: '26:36 · Parma Threat (Template)', side: 'home', sit: 'dangerous' },
    { u: kf.findIndex(f => f.sit === 'shotontarget') / (N-1), label: '27:49 · Shot On Target · GK Save!', side: 'away', sit: 'save' },
    { u: kf.findIndex(f => f.disp >= '28:35') / (N-1), label: '28:35 · Udinese Shooting FK (Template)', side: 'away', sit: 'freekick' },
  ].filter(h => h.u >= 0);

  // Role-bound mapping from SkillCorner 1886347 roster indices -> Parma (home) & Udinese (away) slots
  // SkillCorner Home (attacking +X): 0 GK, 1 LCB, 2 DM, 3 CF, 4 CF, 5 LW, 6 LB, 7 RB, 8 RCB, 9 RW, 10 AM
  // SkillCorner Away (defending +X): 11 GK, 12 RCB, 13 RW, 14 CF, 15 RB, 16 LCB, 17 RDM, 18 LDM, 19 AM, 20 LB, 21 LW
  const HOME_BASE = [
    { role: 'GK',  num: 31, x: -46, z: 0,   scAtk: 0,  scDef: 11 },
    { role: 'LB',  num: 14, x: -24, z: -22, scAtk: 6,  scDef: 20 },
    { role: 'LCB', num: 15, x: -30, z: -8,  scAtk: 1,  scDef: 16 },
    { role: 'RCB', num: 4,  x: -30, z: 8,   scAtk: 8,  scDef: 12 },
    { role: 'RB',  num: 26, x: -24, z: 22,  scAtk: 7,  scDef: 15 },
    { role: 'LCM', num: 19, x: -12, z: -13, scAtk: 10, scDef: 18 },
    { role: 'DM',  num: 16, x: -16, z: 0,   scAtk: 2,  scDef: 17 },
    { role: 'RCM', num: 8,  x: -12, z: 13,  scAtk: 3,  scDef: 19 },
    { role: 'LW',  num: 28, x: 8,   z: -21, scAtk: 5,  scDef: 21 },
    { role: 'ST',  num: 13, x: 14,  z: 0,   scAtk: 4,  scDef: 14 },
    { role: 'RW',  num: 98, x: 8,   z: 21,  scAtk: 9,  scDef: 13 },
  ];
  const AWAY_BASE = [
    { role: 'GK',  num: 40, x: 46,  z: 0,   scAtk: 0,  scDef: 11 },
    { role: 'LCB', num: 30, x: 30,  z: 14,  scAtk: 1,  scDef: 16 },
    { role: 'CB',  num: 29, x: 32,  z: 0,   scAtk: 8,  scDef: 12 },
    { role: 'RCB', num: 31, x: 30,  z: -14, scAtk: 2,  scDef: 17 },
    { role: 'LWB', num: 19, x: 14,  z: 23,  scAtk: 6,  scDef: 20 },
    { role: 'LCM', num: 25, x: 14,  z: 9,   scAtk: 10, scDef: 18 },
    { role: 'DM',  num: 8,  x: 16,  z: 0,   scAtk: 7,  scDef: 15 },
    { role: 'RCM', num: 32, x: 14,  z: -9,  scAtk: 3,  scDef: 19 },
    { role: 'RWB', num: 11, x: 14,  z: -23, scAtk: 9,  scDef: 13 },
    { role: 'LST', num: 9,  x: -12, z: 7,   scAtk: 5,  scDef: 21 },
    { role: 'RST', num: 17, x: -12, z: -7,  scAtk: 4,  scDef: 14 },
  ];

  // SkillCorner template frames (N=161, 16.0s)
  const scFrames = SC.frames, scN = scFrames.length, scDur = SC.duration;
  function sampleSCTemplate(t) {
    const f = ((t % scDur) + scDur) % scDur / scDur * (scN - 1);
    const i0 = Math.floor(f), i1 = Math.min(scN - 1, i0 + 1), a = f - i0;
    const f0 = scFrames[i0], f1 = scFrames[i1];
    return {
      f0, f1, a, frameNum: f0.f,
      bx: f0.b[0] + (f1.b[0] - f0.b[0]) * a,
      bz: f0.b[2] + (f1.b[2] - f0.b[2]) * a,
    };
  }

  let players = [], labels = [], builtKitKey = null, trailMesh = null;
  function buildRigs() {
    builtKitKey = state.parKitIdx + '|' + state.udiKitIdx + '|' + state.showRoles;
    for (const p of players) p.rig.root.dispose();
    players = []; labels = []; labelLayer.innerHTML = '';
    const pk = KITS.PAR[state.parKitIdx], uk = KITS.UDI[state.udiKitIdx];
    const addSide = (list, side, kit) => {
      list.forEach((slot, i) => {
        const isGK = slot.role === 'GK';
        const rig = createSoccerRig({ kit, number: slot.num, isGK, isActor: false, isPartner: false, idHash: i + (side === 'away' ? 11 : 0) });
        rig.root.position.set(slot.x, 0, slot.z);
        players.push({ ...slot, side, isGK, rig, cx: slot.x, cz: slot.z, phase: i * 1.13 + (side === 'away' ? 2.4 : 0) });
        if (state.showRoles) {
          const el = document.createElement('div');
          el.className = 'absolute -translate-x-1/2 -translate-y-full px-1 py-0.5 rounded font-mono text-[9px] leading-none whitespace-nowrap border pointer-events-none';
          el.textContent = slot.role;
          el.style.background = side === 'home' ? 'rgba(12,35,64,0.82)' : 'rgba(17,24,39,0.82)';
          el.style.color = side === 'home' ? '#fde047' : '#f8fafc';
          el.style.borderColor = side === 'home' ? 'rgba(242,194,0,0.45)' : 'rgba(248,250,252,0.35)';
          labelLayer.appendChild(el);
          labels.push({ el, p: players[players.length - 1] });
        }
      });
    };
    addSide(HOME_BASE, 'home', pk);
    addSide(AWAY_BASE, 'away', uk);
  }

  const trailMat = new BABYLON.StandardMaterial('trailMat', scene);
  trailMat.diffuseColor = c3('#14b8a6'); trailMat.emissiveColor = c3('#14b8a6'); trailMat.alpha = 0.85;
  function updateTrail(pts) {
    if (trailMesh) { trailMesh.dispose(); trailMesh = null; }
    if (!state.showTrail || !pts || pts.length < 2) return;
    trailMesh = BABYLON.MeshBuilder.CreateTube('bsdTrail', { path: pts, radius: 0.24, tessellation: 8, updatable: false }, scene);
    trailMesh.material = trailMat;
  }

  function sampleFrame(u) {
    const f = clamp(u, 0, 1) * (N - 1);
    const i0 = Math.floor(f), i1 = Math.min(N - 1, i0 + 1), alpha = f - i0;
    const a = kf[i0], b = kf[i1];
    const dist = Math.hypot(b.wx - a.wx, b.wz - a.wz);
    const isJump = dist > 55 || (a.sit === 'goal_kick' && b.sit !== 'goal_kick');
    const bx = isJump ? (alpha < 0.5 ? a.wx : b.wx) : a.wx + (b.wx - a.wx) * alpha;
    const bz = isJump ? (alpha < 0.5 ? a.wz : b.wz) : a.wz + (b.wz - a.wz) * alpha;
    const loftType = (a.sit === 'shotofftarget' || a.sit === 'shotontarget') ? 3.2 : (a.sit === 'freekick' || a.sit === 'goal_kick' ? 4.0 : 0.0);
    const by = 0.44 + Math.sin(alpha * Math.PI) * loftType;
    return { bx, by, bz, cur: a, next: b, alpha, i0 };
  }

  function updateLabels(w, h) {
    if (!state.showRoles) return;
    const mat = scene.getTransformMatrix();
    const vp = camera.viewport.toGlobal(w, h);
    for (const item of labels) {
      const pos = new BABYLON.Vector3(item.p.cx, 3.8, item.p.cz);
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
  }

  let lastW = 0, lastH = 0, lastTrailIdx = -1;
  function draw(dt = 0.016) {
    const rect = stageFrame.getBoundingClientRect();
    const w = Math.max(220, Math.round(rect.width)), h = Math.max(200, Math.round(rect.height));
    if (w !== lastW || h !== lastH) { lastW = w; lastH = h; engine.setSize(w, h); }
    camera.fov = fitFov(w / h);

    if (builtKitKey !== (state.parKitIdx + '|' + state.udiKitIdx + '|' + state.showRoles)) buildRigs();

    const u = state.playT / REPLAY_DUR;
    const s = sampleFrame(u);
    const { bx, by, bz, cur, i0 } = s;

    ballMesh.position.set(bx, by, bz);
    ballMesh.rotation.x += 0.14; ballMesh.rotation.z += 0.08;
    ballShd.position.set(bx, 0.04, bz);
    const shdScale = Math.max(0.45, 1 - by * 0.08);
    ballShd.scaling.set(shdScale, shdScale, 1);

    if (i0 !== lastTrailIdx || !state.showTrail) {
      lastTrailIdx = i0;
      updateTrail(cur.wTrail);
    }

    const possSide = cur.side || 'home';
    const isDanger = cur.sit === 'dangerous' || cur.sit === 'shotontarget' || cur.sit === 'shotofftarget';
    const isAttack = cur.sit === 'attack' || cur.sit === 'freekick';

    // Target blend weight for SkillCorner template graft
    const targetBlend = !state.useHybrid ? 0 : (isDanger ? 0.90 : (isAttack ? 0.45 : 0.0));
    state.blendW += (targetBlend - state.blendW) * clamp(dt * 3.0, 0.05, 0.4);
    const bw = state.blendW;

    // Mirror template along X when away (Udinese) attacks left (-X), along Z to keep ball in pitch
    const mirrorX = possSide === 'home' ? 1 : -1;
    const mirrorZ = bz >= 0 ? 1 : -1;
    const sc = sampleSCTemplate(state.scClock);
    const anchorOffX = bx - mirrorX * sc.bx;
    const anchorOffZ = bz - mirrorZ * sc.bz;

    // Tactical solver shift params
    const homeShiftX = clamp((bx + (possSide === 'home' ? 12 : -8)) * 0.42, -22, 24);
    const awayShiftX = clamp((bx + (possSide === 'away' ? -12 : 8)) * 0.42, -24, 22);
    const shiftZ = clamp(bz * 0.34, -10, 10);

    let carrier = null, cBest = 999, presser = null, pBest = 999;
    for (const p of players) {
      if (p.isGK) continue;
      const d = Math.hypot(p.cx - bx, p.cz - bz);
      if (p.side === possSide && d < cBest) { cBest = d; carrier = p; }
      if (p.side !== possSide && d < pBest) { pBest = d; presser = p; }
    }

    const lerpK = clamp(dt * 4.5, 0.04, 0.38);
    const nowSec = state.playT;
    for (const p of players) {
      // 1) Tactical Solver target
      let sxT = p.x, szT = p.z;
      if (p.isGK) {
        sxT = p.side === 'home' ? -47.2 : 47.2;
        szT = clamp(bz * 0.14, -3.4, 3.4);
      } else {
        const sx = p.side === 'home' ? homeShiftX : awayShiftX;
        const compact = isDanger && p.side !== possSide ? 0.72 : 1.0;
        sxT = clamp(p.x + sx, -44, 44);
        szT = clamp(p.z * compact + shiftZ, -30, 30);
        if (p === carrier) { sxT = bx + (p.side === 'home' ? -1.1 : 1.1); szT = bz; }
        else if (p === presser) { sxT = clamp(bx + (p.side === 'home' ? -3.0 : 3.0), -45, 45); szT = bz + (p.cz > bz ? 1.2 : -1.2); }
      }

      // 2) SkillCorner Template target (mirrored, role-bound, anchored to live BSD ball)
      let gxT = sxT, gzT = szT;
      if (bw > 0.01) {
        const scIdx = p.side === possSide ? p.scAtk : p.scDef;
        const p0 = sc.f0.p[scIdx], p1 = sc.f1.p[scIdx];
        const rawX = p0[0] + (p1[0] - p0[0]) * sc.a;
        const rawZ = p0[1] + (p1[1] - p0[1]) * sc.a;
        if (p.isGK) {
          // Keep GKs strictly anchored to their own goal line while mirroring angle
          gxT = p.side === 'home' ? -47.0 : 47.0;
          gzT = clamp(mirrorZ * rawZ * 0.35 + bz * 0.08, -3.8, 3.8);
        } else {
          // Warp relative to ball so spacing & curved runs come directly from SkillCorner optical tracking
          const relX = mirrorX * rawX + anchorOffX * 0.65;
          const relZ = mirrorZ * rawZ + anchorOffZ * 0.55;
          gxT = clamp(relX, -45.5, 45.5);
          gzT = clamp(relZ, -31.5, 31.5);
        }
      }

      // Blend Solver ↔ Template smoothly
      const tx = sxT * (1 - bw) + gxT * bw;
      const tz = szT * (1 - bw) + gzT * bw;
      const dx = tx - p.cx, dz = tz - p.cz;
      p.cx += dx * lerpK; p.cz += dz * lerpK;
      const spd = Math.hypot(dx, dz) * 4.5;
      p.rig.root.position.set(p.cx, 0, p.cz);
      const bDist = Math.hypot(bx - p.cx, bz - p.cz);
      if (p.isGK) {
        p.rig.root.rotation.y = -Math.atan2(bz - p.cz, bx - p.cx);
        p.rig.setPose(bDist < 24 || cur.sit === 'goalkeeper_saved' ? POSES.gkReady : POSES.stand);
      } else {
        p.rig.root.rotation.y = spd > 1.0 ? -Math.atan2(dz, dx) : -Math.atan2(bz - p.cz, bx - p.cx);
        let pose = spd > 0.7 ? soccerRunPose(nowSec * (4.5 + Math.min(4.2, spd * 0.28)) + p.phase, clamp(spd / 7, 0.35, 1.0)) : POSES.stand;
        if (p === presser && bDist < 6.0) pose = lerpPose(pose, POSES.jockey, 0.72);
        if (p === carrier && (cur.sit === 'shotontarget' || cur.sit === 'shotofftarget' || cur.sit === 'freekick')) {
          pose = lerpPose(pose, POSES.kick, Math.sin(clamp(s.alpha, 0, 1) * Math.PI));
        }
        p.rig.setPose(pose);
      }
    }

    if (state.camMode === 'broadcast' || state.camMode === 'ball') {
      const k = 0.08;
      if (state.camMode === 'broadcast') {
        const tgtTx = clamp(bx * 0.55, -24, 24), tgtTz = clamp(bz * 0.25, -8, 8);
        state.tx += (tgtTx - state.tx) * k; state.tz += (tgtTz - state.tz) * k;
        state.yaw += (clamp(-tgtTx * 0.008, -0.24, 0.24) - state.yaw) * k;
        state.pitch += (0.56 - state.pitch) * k; state.radius += (94 - state.radius) * k;
      } else {
        const tgtTx = clamp(bx * 0.82, -38, 38), tgtTz = clamp(bz * 0.65, -20, 20);
        state.tx += (tgtTx - state.tx) * k; state.tz += (tgtTz - state.tz) * k;
        state.yaw += ((possSide === 'home' ? -0.35 : 0.35) - state.yaw) * k;
        state.pitch += (0.38 - state.pitch) * k; state.radius += (48 - state.radius) * k;
      }
    }
    const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch), cy = Math.cos(state.yaw), sy = Math.sin(state.yaw);
    camera.position.set(state.tx + state.radius*cp*sy, 1 + state.radius*sp, state.tz + state.radius*cp*cy);
    camera.setTarget(new BABYLON.Vector3(state.tx, 1.0, state.tz));

    if (engine.beginFrame) engine.beginFrame();
    scene.render();
    if (engine.endFrame) engine.endFrame();
    updateLabels(w, h);

    // HUD updates
    const pct = Math.round(bw * 100);
    document.getElementById('clock-pill').textContent = cur.disp;
    document.getElementById('time-readout').textContent = cur.disp;
    document.getElementById('sit-pill').textContent = (cur.sit || 'play').replace('_', ' ').toUpperCase();
    document.getElementById('commentary').textContent = cur.comm || '';
    document.getElementById('scrubber').value = Math.round(u * 1000);
    document.getElementById('play-btn').textContent = state.playing ? 'Pause' : 'Play';
    document.getElementById('blend-pct').textContent = pct + '% Template';
    document.getElementById('blend-bar').style.width = pct + '%';

    const gp = document.getElementById('graft-pill'), gd = document.getElementById('graft-dot'), gt = document.getElementById('graft-text');
    const isTpl = pct >= 35;
    gp.style.background = 'rgba(9,13,22,0.82)';
    gp.style.borderColor = isTpl ? 'rgba(56,189,248,0.6)' : 'rgba(245,158,11,0.5)';
    gp.style.color = isTpl ? '#7dd3fc' : '#fcd34d';
    gd.style.background = isTpl ? '#38bdf8' : '#f59e0b';
    gt.textContent = !state.useHybrid ? 'SOLVER ONLY (A/B)' : (isTpl ? \`SKILLCORNER GRAFT · \${pct}% · f\${sc.frameNum} (\${mirrorX>0?'+X':'−X'})\` : \`SOLVER · \${pct}% blend\`);

    const banner = document.getElementById('event-banner'), bt = document.getElementById('event-banner-text');
    const isBig = cur.sit === 'shotontarget' || cur.sit === 'shotofftarget' || cur.sit === 'goalkeeper_saved';
    if (isBig) {
      bt.textContent = cur.sit === 'goalkeeper_saved' ? 'GK SAVE · PARMA' : (cur.sit === 'shotontarget' ? 'SHOT ON TARGET · UDINESE' : 'SHOT OFF TARGET · UDINESE');
      bt.style.background = cur.sit === 'goalkeeper_saved' ? 'rgba(12,35,64,0.92)' : 'rgba(217,119,6,0.92)';
      bt.style.color = '#fff'; bt.style.borderColor = '#f59e0b';
      banner.style.opacity = '1';
    } else banner.style.opacity = '0';

    document.getElementById('telemetry').innerHTML =
      \`<div>BSD frame: <span class="text-[var(--foreground)]">\${i0+1}/\${N}</span> · pt: <span class="text-[var(--foreground)]">[\${cur.pt[0]},\${cur.pt[1]}]</span> · side: <span class="text-[var(--foreground)]">\${possSide}</span></div>\` +
      \`<div>Donor frame: <span class="text-[var(--foreground)]">SC f\${sc.frameNum}</span> · mirror: <span class="text-[var(--foreground)]">X:\${mirrorX>0?'+1':'-1'} Z:\${mirrorZ>0?'+1':'-1'}</span></div>\` +
      \`<div>Anchor offset: <span class="text-[var(--foreground)]">(\${anchorOffX.toFixed(1)}, \${anchorOffZ.toFixed(1)})</span></div>\`;
  }

  function setLoopBadge(r) { loopBadge.textContent = r ? 'PLAYING' : 'IDLE'; loopBadge.style.color = r ? THEMES[state.theme].gold : ''; }
  function stopAnimation() {
    if (state.rafId != null) { cancelAnimationFrame(state.rafId); state.rafId = null; }
    if (state.timerId != null) { clearTimeout(state.timerId); state.timerId = null; }
    setLoopBadge(false);
  }
  function startLoop() {
    draw(0.016); if (!state.playing && !state.targetCam) { stopAnimation(); return; }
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
      let busy = false;
      if (state.playing) {
        state.playT += rawDt * state.speed;
        state.scClock = (state.scClock + rawDt * state.speed * 0.9) % scDur;
        if (state.playT >= REPLAY_DUR) {
          if (state.loop) state.playT = 0; else { state.playT = REPLAY_DUR; state.playing = false; }
        }
        if (state.playing) busy = true;
      }
      if (state.targetCam) {
        const k = 1 - Math.pow(0.001, rawDt); let moved = false;
        for (const key of ['yaw','pitch','radius','tx','tz']) { const d = state.targetCam[key] - state[key]; if (Math.abs(d) > 0.02) { state[key] += d*k; moved = true; } else state[key] = state.targetCam[key]; }
        if (moved) busy = true; else state.targetCam = null;
      }
      try { draw(rawDt); } catch (e) { console.error(e); stopAnimation(); return; }
      if (busy) schedule(); else stopAnimation();
    };
    schedule();
  }

  function syncUI() {
    document.querySelectorAll('[data-theme-btn]').forEach(b => { const on = b.dataset.themeBtn === state.theme; b.style.background = on ? 'var(--primary)' : 'transparent'; b.style.color = on ? 'var(--primary-foreground)' : 'var(--muted-foreground)'; });
    document.querySelectorAll('.ar-btn').forEach(b => { const on = b.dataset.ar === state.aspectMode; b.style.background = on ? 'var(--primary)' : 'transparent'; b.style.color = on ? 'var(--primary-foreground)' : 'var(--muted-foreground)'; });
    document.querySelectorAll('.cam-btn').forEach(b => {
      const on = (b.dataset.cam === 'broadcast' && state.camMode === 'broadcast') || (b.dataset.cam === 'ball' && state.camMode === 'ball');
      b.style.background = on ? '#d97706' : 'transparent'; b.style.color = on ? '#fff' : ''; b.style.borderColor = on ? '#d97706' : '';
    });
    const hb = document.getElementById('hybrid-btn'), mb = document.getElementById('mode-badge');
    hb.textContent = state.useHybrid ? 'Motion: Hybrid Template' : 'Motion: Solver Only';
    hb.style.background = state.useHybrid ? '#0284c7' : '#d97706';
    hb.style.color = '#fff'; hb.style.borderColor = state.useHybrid ? '#0284c7' : '#d97706';
    mb.textContent = state.useHybrid ? 'OFF-BALL: HYBRID TEMPLATE' : 'OFF-BALL: SOLVER ONLY';
    document.getElementById('labels-btn').textContent = state.showRoles ? 'Roles: On' : 'Roles: Off';
    document.getElementById('trail-btn').textContent = state.showTrail ? 'BSD Trail: On' : 'BSD Trail: Off';
    document.getElementById('speed-btn').textContent = 'Speed: ' + state.speed + '×';
    document.getElementById('loop-btn').textContent = state.loop ? 'Loop: On' : 'Loop: Off';
    document.getElementById('par-kit-btn').textContent = 'PAR: ' + KITS.PAR[state.parKitIdx].label;
    document.getElementById('udi-kit-btn').textContent = 'UDI: ' + KITS.UDI[state.udiKitIdx].label;
  }

  const pinsEl = document.getElementById('timeline-pins');
  pinsEl.innerHTML = highlights.map(h => {
    const col = h.sit === 'save' || h.sit === 'shot' ? '#f59e0b' : (h.side === 'home' ? '#38bdf8' : '#f87171');
    return \`<button data-hu="\${h.u}" title="\${h.label}" class="absolute -translate-x-1/2 rounded-full hover:scale-125 transition" style="left:\${(h.u*100).toFixed(1)}%;top:2px;width:8px;height:8px;background:\${col};"></button>\`;
  }).join('');
  pinsEl.querySelectorAll('[data-hu]').forEach(b => b.addEventListener('click', () => { state.playT = Number(b.dataset.hu) * REPLAY_DUR; state.playing = true; startLoop(); }));

  document.getElementById('event-list').innerHTML = highlights.map(h => \`
    <button data-hu="\${h.u}" class="w-full text-left px-3.5 py-2 flex items-center justify-between gap-2 hover:bg-[var(--accent)] transition">
      <span class="text-xs font-medium truncate">\${h.label}</span>
      <span class="text-[10px] font-mono uppercase shrink-0" style="color:\${h.sit==='save'||h.sit==='shot'?'#d97706':'#38bdf8'}">\${h.sit}</span>
    </button>\`).join('');
  document.getElementById('event-list').querySelectorAll('[data-hu]').forEach(b => b.addEventListener('click', () => { state.playT = Number(b.dataset.hu) * REPLAY_DUR; state.playing = true; startLoop(); }));

  document.getElementById('hybrid-btn').addEventListener('click', () => { state.useHybrid = !state.useHybrid; syncUI(); draw(0.05); });
  document.getElementById('play-btn').addEventListener('click', () => { state.playing = !state.playing; if (state.playing) startLoop(); else { stopAnimation(); draw(0.016); } });
  document.getElementById('scrubber').addEventListener('input', e => { state.playT = (Number(e.target.value)/1000) * REPLAY_DUR; draw(0.05); });
  document.getElementById('labels-btn').addEventListener('click', () => { state.showRoles = !state.showRoles; syncUI(); draw(0.016); });
  document.getElementById('trail-btn').addEventListener('click', () => { state.showTrail = !state.showTrail; lastTrailIdx = -1; syncUI(); draw(0.016); });
  document.getElementById('speed-btn').addEventListener('click', () => { const s = [0.5, 1, 2]; state.speed = s[(s.indexOf(state.speed)+1)%3]; syncUI(); });
  document.getElementById('loop-btn').addEventListener('click', () => { state.loop = !state.loop; syncUI(); });
  document.getElementById('par-kit-btn').addEventListener('click', () => { state.parKitIdx = (state.parKitIdx+1)%3; syncUI(); draw(0.016); });
  document.getElementById('udi-kit-btn').addEventListener('click', () => { state.udiKitIdx = (state.udiKitIdx+1)%3; syncUI(); draw(0.016); });
  document.querySelectorAll('[data-theme-btn]').forEach(b => b.addEventListener('click', () => { state.theme = b.dataset.themeBtn; applyTheme(); syncUI(); draw(0.016); }));
  document.querySelectorAll('.ar-btn').forEach(b => b.addEventListener('click', () => {
    const mode = b.dataset.ar; state.aspectMode = mode;
    stageFrame.classList.remove('ar-21-9','ar-16-9','ar-16-10','ar-4-3','ar-1-1');
    if (mode !== 'auto') stageFrame.classList.add('ar-' + mode);
    syncUI(); draw(0.016); setTimeout(() => draw(0.016), 190);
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
    if (ptrs.size === 1) { state.yaw -= (e.clientX-lx)*0.008; state.pitch = clamp(state.pitch+(e.clientY-ly)*0.007, 0.14, 1.46); lx = e.clientX; ly = e.clientY; draw(0.016); }
    else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x-b.x, a.y-b.y); if (lastPinchDist && d > 0) { state.radius = clamp(state.radius*(lastPinchDist/d), 18, 260); draw(0.016); } lastPinchDist = d; }
  });
  const endPtr = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) lastPinchDist = null; };
  canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (state.camMode !== 'manual') { state.camMode = 'manual'; syncUI(); } state.radius = clamp(state.radius + e.deltaY*0.08, 18, 260); state.targetCam = null; draw(0.016); }, { passive: false });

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
    draw(0.016); setTimeout(() => draw(0.016), 190);
  }
  theaterBtn.addEventListener('click', () => { state.theater = !state.theater; applyTheater(); });
  const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const syncFsButtons = () => { const on = isFs(); fsBtn.textContent = on ? 'Exit FS' : 'Fullscreen'; stageFsBtn.textContent = on ? '×' : 'FS'; };
  const toggleFs = () => { try { if (isFs()) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document); else { const fn = stageFrame.requestFullscreen || stageFrame.webkitRequestFullscreen; const p = fn?.call(stageFrame); if (p?.catch) p.catch(() => {}); } } catch (e) {} };
  fsBtn.addEventListener('click', toggleFs); stageFsBtn.addEventListener('click', toggleFs);
  document.addEventListener('fullscreenchange', () => { syncFsButtons(); draw(0.016); setTimeout(() => draw(0.016), 120); });
  window.addEventListener('resize', () => draw(0.016));
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => draw(0.016)).observe(stageFrame);

  applyTheme(); syncUI(); syncFsButtons(); startLoop();
})().catch(err => {
  console.error(err);
  const fb = document.getElementById('webgl-fallback');
  if (fb) { fb.classList.remove('hidden'); fb.textContent = 'Renderer error: ' + err.message; }
});
</script>
</body>
</html>`;

const outPath = path.join(ART, 'parma_udinese_frankenstein_webgpu.html');
const finalHtml = html
  .replace('/*__BABYLON_INLINE__*/', () => babylon)
  .replace('/*__BSD_DATA__*/', () => bsdData)
  .replace('/*__SC_DATA__*/', () => scData);
fs.writeFileSync(outPath, finalHtml);
console.log('Wrote', outPath, 'bytes:', fs.statSync(outPath).size);

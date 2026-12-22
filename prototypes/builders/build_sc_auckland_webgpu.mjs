import fs from 'node:fs';
import path from 'node:path';

const ART = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/b7526f82-17e1-4609-b828-aa3637c4c6fb';
const babylon = fs.readFileSync(path.join(ART, 'scratch/babylon_pkg/node_modules/babylonjs/babylon.js'), 'utf8');
const scData = fs.readFileSync(path.join(ART, 'scratch/sc_1886347_goal_chain.json'), 'utf8');
const srcLines = fs.readFileSync(path.join(ART, 'scratch/build_liv_tot_webgpu.mjs'), 'utf8').split('\n');
const sharedEngineChunk = srcLines
  .slice(272, 575)
  .join('\n')
  .replace(/\\`/g, '`')
  .replace(/\\\$/g, '$')
  .replace("'ANFIELD RD END'", "'GO MEDIA STADIUM'")
  .replace("'THE KOP END'", "'NORTH END (GOAL)'");

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>FIELD WebGPU — Auckland FC 2–0 Newcastle Jets (SkillCorner 10 Hz Tracking)</title>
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
          <span class="text-[11px] font-mono tracking-wider uppercase text-[var(--muted-foreground)]">A-League 2024/25 · 30 Nov 2024 · Match 1886347</span>
          <span id="gpu-badge" class="text-[11px] font-mono px-1.5 py-0.5 rounded border border-amber-500/40 text-amber-600 dark:text-amber-400">INIT...</span>
          <span class="text-[11px] font-mono px-1.5 py-0.5 rounded border border-emerald-500/40 text-emerald-600 dark:text-emerald-400">22 PLAYERS + 3D BALL: MEASURED (10 Hz)</span>
          <span id="loop-badge" class="text-[11px] font-mono px-1.5 py-0.5 rounded border border-[var(--border)] text-[var(--muted-foreground)]">IDLE</span>
        </div>
        <h1 class="text-base sm:text-xl font-semibold tracking-tight mt-0.5">Auckland FC 2–0 Newcastle Jets — N. Moreno 83' Goal Chain (SkillCorner)</h1>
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
            <span id="score-pill" class="font-mono font-semibold px-2 py-0.5 rounded border border-[var(--border)] shrink-0">AUC 1 – NEW 0</span>
            <span id="clock-pill" class="font-mono mono-num text-[var(--muted-foreground)] shrink-0">82:47</span>
            <span id="frame-pill" class="font-mono mono-num px-1.5 py-0.5 rounded border border-[var(--border)] text-[var(--muted-foreground)] shrink-0">f50470</span>
          </div>
          <div class="flex flex-wrap items-center gap-1">
            <button data-cam="full" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">Full</button>
            <button data-cam="broadcast" class="cam-btn px-2 py-1 rounded border border-[var(--border)] font-medium transition">Broadcast</button>
            <button data-cam="ball" class="cam-btn px-2 py-1 rounded border border-[var(--border)] font-medium transition">Follow Ball</button>
            <button data-cam="close" class="cam-btn px-2 py-1 rounded border border-[var(--border)] transition">Box Close</button>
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

          <div id="slowmo-badge" class="pointer-events-none absolute left-2.5 top-2.5 px-2 py-0.5 rounded font-mono text-[10px] font-bold tracking-widest border border-amber-400/60 bg-slate-900/80 text-amber-300 opacity-0 transition-opacity duration-150 z-30">SLOW-MO · 0.35×</div>
          <div id="goal-banner" class="pointer-events-none absolute inset-x-0 top-3 flex justify-center opacity-0 transition-opacity duration-150 px-12">
            <div class="px-3 py-1 rounded-md font-mono text-[11px] sm:text-xs font-bold tracking-wider border shadow-md text-center bg-blue-700/95 text-white border-amber-400">GOAL · N. MORENO (83') · 2–0 AUCKLAND FC</div>
          </div>
          <div id="webgl-fallback" class="hidden absolute inset-0 flex items-center justify-center p-6 text-center text-xs font-mono text-[var(--muted-foreground)]">WebGPU and WebGL2 unavailable in this preview context.</div>
          <div id="stage-caption" class="pointer-events-none absolute left-2.5 bottom-2 px-1.5 py-0.5 rounded text-[10px] sm:text-[11px] font-mono">Drag to orbit · Pinch / +/− to zoom</div>
          <div id="stage-note" class="pointer-events-none absolute right-2.5 bottom-2 px-1.5 py-0.5 rounded text-[10px] sm:text-[11px] font-mono hidden sm:block">SkillCorner 10 Hz · 22 Tracked Players</div>
        </div>

        <div class="flex flex-wrap items-center gap-1.5 px-3 py-2 border-t border-[var(--border)] text-xs">
          <button id="labels-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Names: On</button>
          <button id="slowmo-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Slow-Mo: On</button>
          <button id="loop-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Loop: On</button>
          <div class="flex items-center gap-1 pl-1 sm:pl-2 sm:border-l border-[var(--border)] font-mono text-[10px] sm:text-[11px]">
            <button id="auc-kit-btn" class="px-1.5 py-0.5 rounded border border-[var(--border)] transition">AUC: Home</button>
            <button id="new-kit-btn" class="px-1.5 py-0.5 rounded border border-[var(--border)] transition">NEW: Away</button>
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
              <input id="scrubber" type="range" min="0" max="1000" value="0" class="w-full accent-amber-500 cursor-pointer" />
              <div id="timeline-pins" class="relative h-3.5 -mt-0.5"></div>
            </div>
            <span id="time-readout" class="font-mono mono-num font-semibold w-12 text-right shrink-0">0.0s</span>
          </div>
          <div id="commentary" class="text-[var(--muted-foreground)] leading-relaxed min-h-[1.5rem]"></div>
        </div>
      </div>

      <div id="side-col" class="lg:col-span-4 space-y-3">
        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5 space-y-2 text-xs">
          <div class="flex items-center justify-between">
            <span class="font-mono uppercase tracking-wider text-[var(--muted-foreground)]">True Tracking Benchmark</span>
            <span class="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">SkillCorner Open</span>
          </div>
          <div class="space-y-1.5 text-[11px] leading-relaxed">
            <div><span class="font-mono font-semibold text-emerald-600 dark:text-emerald-400">MEASURED (10 Hz):</span> 161 real frames (<code class="font-mono">50470→50630</code>, 16.0 s) of <strong>all 22 named players + 3D ball (x, y, z)</strong> from <code class="font-mono">SkillCorner/opendata</code> match <code class="font-mono">1886347</code>.</div>
            <div><span class="font-mono font-semibold text-sky-600 dark:text-sky-400">INTERPOLATED:</span> Linear 60 fps interpolation between 10 Hz optical/broadcast samples. Poses (run stride, jockey, kick, GK crouch) are driven from real measured velocity &amp; ball proximity.</div>
            <div><span class="font-mono font-semibold text-amber-600 dark:text-amber-400">REUSABLE TEMPLATE:</span> This exact 22-player motion cluster can be mirrored/role-bound to drive off-ball runs on BSD/event-only matches.</div>
          </div>
        </div>

        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          <div class="px-3.5 py-2 border-b border-[var(--border)] flex items-center justify-between text-xs">
            <span class="font-semibold">Goal Chain Events (Dynamic Events)</span>
            <span class="font-mono text-[var(--muted-foreground)]">Click to jump</span>
          </div>
          <div id="event-list" class="divide-y divide-[var(--border)]"></div>
        </div>

        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 space-y-1 text-[11px] font-mono">
          <div class="uppercase tracking-wider text-[var(--muted-foreground)] mb-1">22 Measured Players</div>
          <div id="roster-readout" class="space-y-1 leading-relaxed text-[var(--muted-foreground)]"></div>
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

  const THEMES = {
    evening: { bg: '#070b14', apron: '#0d1522', bowl: '#0b1220', bowlRim: '#1e293b', turfA: '#1d5431', turfB: '#184729', line: 'rgba(241,245,249,0.88)', hemi: 0.72, dir: 1.05, glow: 0.55, gold: '#f59e0b', teal: '#14b8a6', muted: '#cbd5e1', pillBg: 'rgba(9,13,22,0.78)', ctrlBg: 'rgba(15,23,42,0.88)', ctrlFg: '#f8fafc', ctrlBorder: 'rgba(148,163,184,0.35)' },
    daylight: { bg: '#dbe7f3', apron: '#c5d6e6', bowl: '#b4c6d8', bowlRim: '#64748b', turfA: '#2d7a45', turfB: '#25693a', line: 'rgba(255,255,255,0.92)', hemi: 1.05, dir: 0.92, glow: 0.12, gold: '#d97706', teal: '#0d9488', muted: '#0f172a', pillBg: 'rgba(248,250,252,0.86)', ctrlBg: 'rgba(255,255,255,0.92)', ctrlFg: '#0f172a', ctrlBorder: 'rgba(100,116,139,0.40)' }
  };

  // Real SkillCorner metadata kit colors: AUC #2800f0 / NEW #f1f5f9
  const KITS = {
    AUC: [
      { label: 'Home', jersey: '#2800f0', trim: '#111827', accent: '#ffffff', shorts: '#111827', socks: '#2800f0', number: '#ffffff', outline: '#111827' },
      { label: 'Away', jersey: '#f8fafc', trim: '#2800f0', accent: '#111827', shorts: '#2800f0', socks: '#f8fafc', number: '#2800f0', outline: '#ffffff' }
    ],
    NEW: [
      { label: 'Away', jersey: '#f1f5f9', trim: '#111827', accent: '#d97706', shorts: '#111827', socks: '#f1f5f9', number: '#111827', outline: '#ffffff' },
      { label: 'Home', jersey: '#111827', trim: '#d97706', accent: '#f1f5f9', shorts: '#111827', socks: '#111827', number: '#f1f5f9', outline: '#111827' }
    ]
  };

  const DEFAULT_CAM = { yaw: -0.22, pitch: 0.56, radius: 102, tx: 14, tz: 0 };
  const state = {
    theme: 'evening', camMode: 'broadcast', aspectMode: 'auto', theater: false,
    showNames: true, slowMo: true, loop: true, playing: true,
    aucKitIdx: 0, newKitIdx: 0, playT: 0, lastGoalBurst: false, shakeT: 0,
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

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const frames = SC.frames, N = frames.length, DUR = SC.duration;
  const KEY_ACTORS = new Set(['N. Moreno', 'L. Gillion', 'F. Gallegos', 'F. De Vries']);
  const KICK_TIMES = SC.events.map(e => e.t);

  let players = [], labels = [], builtKitKey = null;
  function buildRigs() {
    builtKitKey = state.aucKitIdx + '|' + state.newKitIdx + '|' + state.showNames;
    for (const p of players) p.rig.root.dispose();
    players = []; labels = []; labelLayer.innerHTML = '';
    const ak = KITS.AUC[state.aucKitIdx], nk = KITS.NEW[state.newKitIdx];
    SC.roster.forEach((info, i) => {
      const isHome = info.team === 'home';
      const isGK = info.pos === 'GK';
      const rig = createSoccerRig({ kit: isHome ? ak : nk, number: info.num, isGK, isActor: info.name === 'N. Moreno', isPartner: KEY_ACTORS.has(info.name) && info.name !== 'N. Moreno', idHash: i });
      players.push({ ...info, i, isHome, isGK, rig, cx: 0, cz: 0, phase: i * 0.91 });
      if (state.showNames) {
        const el = document.createElement('div');
        el.className = 'absolute -translate-x-1/2 -translate-y-full px-1 py-0.5 rounded font-mono text-[9px] leading-none whitespace-nowrap border pointer-events-none';
        const isStar = info.name === 'N. Moreno';
        el.textContent = info.num + ' ' + info.name.split(' ').slice(-1)[0];
        el.style.background = isStar ? 'rgba(217,119,6,0.92)' : (isHome ? 'rgba(18,16,96,0.82)' : 'rgba(15,23,42,0.82)');
        el.style.color = isStar ? '#ffffff' : (isHome ? '#e0e7ff' : '#f8fafc');
        el.style.borderColor = isStar ? '#fde047' : (isHome ? 'rgba(129,140,248,0.5)' : 'rgba(203,213,225,0.4)');
        labelLayer.appendChild(el);
        labels.push({ el, p: players[players.length - 1] });
      }
    });
  }

  function sampleTracked(t) {
    const f = clamp(t / DUR, 0, 1) * (N - 1);
    const i0 = Math.floor(f), i1 = Math.min(N - 1, i0 + 1);
    const a = f - i0;
    const f0 = frames[i0], f1 = frames[i1];
    const bx = f0.b[0] + (f1.b[0] - f0.b[0]) * a;
    const by = Math.max(0.44, f0.b[1] + (f1.b[1] - f0.b[1]) * a + 0.44);
    const bz = f0.b[2] + (f1.b[2] - f0.b[2]) * a;
    return { i0, i1, a, f0, f1, bx, by, bz };
  }

  function updateLabels(w, h) {
    if (!state.showNames) return;
    const mat = scene.getTransformMatrix();
    const vp = camera.viewport.toGlobal(w, h);
    for (const item of labels) {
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
  }

  let lastW = 0, lastH = 0;
  function draw() {
    const rect = stageFrame.getBoundingClientRect();
    const w = Math.max(220, Math.round(rect.width)), h = Math.max(200, Math.round(rect.height));
    if (w !== lastW || h !== lastH) { lastW = w; lastH = h; engine.setSize(w, h); }
    camera.fov = fitFov(w / h);

    if (builtKitKey !== (state.aucKitIdx + '|' + state.newKitIdx + '|' + state.showNames)) buildRigs();

    const s = sampleTracked(state.playT);
    const { i0, i1, a, f0, f1, bx, by, bz } = s;
    const isGoal = state.playT >= 13.05; // after shot @ 12.9s (frame 50599)
    const inSlowMo = state.slowMo && state.playT >= 12.4 && state.playT <= 14.8;

    ballMesh.position.set(bx, by, bz);
    ballMesh.rotation.x += 0.16; ballMesh.rotation.z += 0.10;
    ballShd.position.set(bx, 0.04, bz);
    const shdScale = Math.max(0.45, 1 - (by - 0.44) * 0.1);
    ballShd.scaling.set(shdScale, shdScale, 1);

    let closestDef = null, defBest = 999, scorerPos = null;
    for (const p of players) {
      const p0 = f0.p[p.i], p1 = f1.p[p.i];
      const nx = p0[0] + (p1[0] - p0[0]) * a;
      const nz = p0[1] + (p1[1] - p0[1]) * a;
      const vx = (p1[0] - p0[0]) * 10.0;
      const vz = (p1[1] - p0[1]) * 10.0;
      const spd = Math.hypot(vx, vz);
      p.cx = nx; p.cz = nz;
      p.rig.root.position.set(nx, 0, nz);
      const bDist = Math.hypot(bx - nx, bz - nz);
      if (!p.isHome && !p.isGK && bDist < defBest) { defBest = bDist; closestDef = p; }
      if (p.name === 'N. Moreno') scorerPos = [nx, nz];
      if (p.isGK) {
        p.rig.root.rotation.y = -Math.atan2(bz - nz, bx - nx);
        p.rig.setPose(bDist < 24 ? POSES.gkReady : POSES.stand);
      } else {
        p.rig.root.rotation.y = spd > 0.6 ? -Math.atan2(vz, vx) : -Math.atan2(bz - nz, bx - nx);
        let pose = spd > 0.45 ? soccerRunPose(state.playT * (3.8 + Math.min(5.2, spd * 0.55)) + p.phase, clamp(spd / 6.5, 0.3, 1.0)) : POSES.stand;
        if (!p.isHome && bDist < 5.5 && !isGoal) pose = lerpPose(pose, POSES.jockey, 0.65);
        for (const kt of KICK_TIMES) {
          if (bDist < 3.6 && Math.abs(state.playT - kt) < 0.35) {
            pose = lerpPose(pose, POSES.kick, Math.cos((state.playT - kt) / 0.35 * Math.PI * 0.5));
          }
        }
        p.rig.setPose(pose);
      }
    }

    if (dustPS) {
      if (scorerPos && state.playing && state.playT > 11.5 && state.playT < 13.5) {
        dustPS.emitter.set(scorerPos[0], 0.14, scorerPos[1]); dustPS.emitRate = 28;
      } else dustPS.emitRate = 0;
    }
    if (isGoal && !state.lastGoalBurst) {
      state.lastGoalBurst = true; state.shakeT = 0.32;
      if (goalPS) { goalPS.emitter.set(49.5, 3.2, 0); goalPS.emitRate = 170; setTimeout(() => { if (goalPS) goalPS.emitRate = 0; }, 450); }
    } else if (!isGoal) state.lastGoalBurst = false;

    if (state.camMode === 'broadcast' || state.camMode === 'ball') {
      const k = 0.09;
      if (state.camMode === 'broadcast') {
        const tgtTx = clamp(bx * 0.72 + 12, -16, 32), tgtTz = clamp(bz * 0.28, -8, 8);
        state.tx += (tgtTx - state.tx) * k; state.tz += (tgtTz - state.tz) * k;
        state.yaw += (clamp(-tgtTx * 0.008, -0.28, 0.20) - state.yaw) * k;
        state.pitch += (0.50 - state.pitch) * k; state.radius += ((state.playT > 10 ? 72 : 88) - state.radius) * k;
      } else {
        const tgtTx = clamp(bx * 0.88 + 6, -30, 42), tgtTz = clamp(bz * 0.65, -20, 20);
        state.tx += (tgtTx - state.tx) * k; state.tz += (tgtTz - state.tz) * k;
        state.yaw += (-0.42 - state.yaw) * k;
        state.pitch += (0.34 - state.pitch) * k; state.radius += ((state.playT > 11 ? 36 : 46) - state.radius) * k;
      }
    }
    let shX = 0, shY = 0;
    if (state.shakeT > 0 && (state.camMode === 'broadcast' || state.camMode === 'ball')) {
      const amp = state.shakeT * 1.4; shX = Math.sin(state.playT * 95) * amp; shY = Math.cos(state.playT * 110) * amp * 0.6;
    }
    const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch), cy = Math.cos(state.yaw), sy = Math.sin(state.yaw);
    camera.position.set(state.tx + shX + state.radius*cp*sy, 1 + shY + state.radius*sp, state.tz + state.radius*cp*cy);
    camera.setTarget(new BABYLON.Vector3(state.tx, 1.0, state.tz));

    goalRight.light.intensity = isGoal ? 7.0 * Math.abs(Math.sin(state.playT * 24)) : 0;

    if (engine.beginFrame) engine.beginFrame();
    scene.render();
    if (engine.endFrame) engine.endFrame();
    updateLabels(w, h);

    document.getElementById('score-pill').textContent = isGoal ? 'AUC 2 – NEW 0' : 'AUC 1 – NEW 0';
    document.getElementById('clock-pill').textContent = f0.ts ? f0.ts.slice(0, 8) : (state.playT.toFixed(1) + 's');
    document.getElementById('frame-pill').textContent = 'f' + f0.f;
    document.getElementById('time-readout').textContent = state.playT.toFixed(1) + 's';
    document.getElementById('scrubber').value = Math.round((state.playT / DUR) * 1000);
    document.getElementById('play-btn').textContent = state.playing ? 'Pause' : 'Play';
    document.getElementById('slowmo-badge').style.opacity = inSlowMo ? '1' : '0';
    document.getElementById('goal-banner').style.opacity = isGoal ? '1' : '0';
    const activeEv = [...SC.events].reverse().find(e => state.playT >= e.t - 0.15) || SC.events[0];
    document.getElementById('commentary').textContent = activeEv.label + ' — ' + activeEv.sub + ' (measured SkillCorner frame ' + f0.f + ').';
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
      const inSlow = state.slowMo && state.playT >= 12.4 && state.playT <= 14.8;
      let busy = false;
      if (state.playing) {
        state.playT += inSlow ? rawDt * 0.35 : rawDt;
        if (state.playT >= DUR) { if (state.loop) state.playT = 0; else { state.playT = DUR; state.playing = false; } }
        if (state.playing) busy = true;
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
    document.querySelectorAll('[data-theme-btn]').forEach(b => { const on = b.dataset.themeBtn === state.theme; b.style.background = on ? 'var(--primary)' : 'transparent'; b.style.color = on ? 'var(--primary-foreground)' : 'var(--muted-foreground)'; });
    document.querySelectorAll('.ar-btn').forEach(b => { const on = b.dataset.ar === state.aspectMode; b.style.background = on ? 'var(--primary)' : 'transparent'; b.style.color = on ? 'var(--primary-foreground)' : 'var(--muted-foreground)'; });
    document.querySelectorAll('.cam-btn').forEach(b => {
      const on = (b.dataset.cam === 'broadcast' && state.camMode === 'broadcast') || (b.dataset.cam === 'ball' && state.camMode === 'ball');
      b.style.background = on ? '#d97706' : 'transparent'; b.style.color = on ? '#fff' : ''; b.style.borderColor = on ? '#d97706' : '';
    });
    document.getElementById('labels-btn').textContent = state.showNames ? 'Names: On' : 'Names: Off';
    document.getElementById('slowmo-btn').textContent = state.slowMo ? 'Slow-Mo: On' : 'Slow-Mo: Off';
    document.getElementById('loop-btn').textContent = state.loop ? 'Loop: On' : 'Loop: Off';
    document.getElementById('auc-kit-btn').textContent = 'AUC: ' + KITS.AUC[state.aucKitIdx].label;
    document.getElementById('new-kit-btn').textContent = 'NEW: ' + KITS.NEW[state.newKitIdx].label;
  }

  document.getElementById('timeline-pins').innerHTML = SC.events.map(e =>
    \`<button data-et="\${e.t}" title="\${e.label}" class="absolute -translate-x-1/2 rounded-full hover:scale-125 transition" style="left:\${(e.t/DUR*100).toFixed(1)}%;top:2px;width:\${e.goal?10:8}px;height:\${e.goal?10:8}px;background:\${e.goal?'#f59e0b':'#38bdf8'};"></button>\`
  ).join('');
  document.getElementById('timeline-pins').querySelectorAll('[data-et]').forEach(b => b.addEventListener('click', () => { state.playT = Number(b.dataset.et); state.playing = true; startLoop(); }));

  document.getElementById('event-list').innerHTML = SC.events.map(e => \`
    <button data-et="\${e.t}" class="w-full text-left px-3.5 py-2 flex items-center justify-between gap-2 hover:bg-[var(--accent)] transition">
      <div class="min-w-0"><div class="text-xs font-medium truncate">\${e.label}</div><div class="text-[11px] font-mono text-[var(--muted-foreground)]">\${e.sub}</div></div>
      <span class="text-[10px] font-mono shrink-0" style="color:\${e.goal?'#d97706':'var(--muted-foreground)'}">\${e.t.toFixed(1)}s</span>
    </button>\`).join('');
  document.getElementById('event-list').querySelectorAll('[data-et]').forEach(b => b.addEventListener('click', () => { state.playT = Number(b.dataset.et); state.playing = true; startLoop(); }));

  const homeList = SC.roster.filter(r => r.team === 'home').map(r => r.num + ' ' + r.name.split(' ').slice(-1)[0]).join(', ');
  const awayList = SC.roster.filter(r => r.team === 'away').map(r => r.num + ' ' + r.name.split(' ').slice(-1)[0]).join(', ');
  document.getElementById('roster-readout').innerHTML =
    \`<div><span class="text-indigo-400 font-semibold">AUC:</span> \${homeList}</div>\` +
    \`<div><span class="text-slate-300 font-semibold">NEW:</span> \${awayList}</div>\`;

  document.getElementById('play-btn').addEventListener('click', () => { state.playing = !state.playing; if (state.playing) startLoop(); else { stopAnimation(); draw(); } });
  document.getElementById('scrubber').addEventListener('input', e => { state.playT = (Number(e.target.value)/1000) * DUR; draw(); });
  document.getElementById('labels-btn').addEventListener('click', () => { state.showNames = !state.showNames; syncUI(); draw(); });
  document.getElementById('slowmo-btn').addEventListener('click', () => { state.slowMo = !state.slowMo; syncUI(); draw(); });
  document.getElementById('loop-btn').addEventListener('click', () => { state.loop = !state.loop; syncUI(); });
  document.getElementById('auc-kit-btn').addEventListener('click', () => { state.aucKitIdx = (state.aucKitIdx+1)%2; syncUI(); draw(); });
  document.getElementById('new-kit-btn').addEventListener('click', () => { state.newKitIdx = (state.newKitIdx+1)%2; syncUI(); draw(); });
  document.querySelectorAll('[data-theme-btn]').forEach(b => b.addEventListener('click', () => { state.theme = b.dataset.themeBtn; applyTheme(); syncUI(); draw(); }));
  document.querySelectorAll('.ar-btn').forEach(b => b.addEventListener('click', () => {
    const mode = b.dataset.ar; state.aspectMode = mode;
    stageFrame.classList.remove('ar-21-9','ar-16-9','ar-16-10','ar-4-3','ar-1-1');
    if (mode !== 'auto') stageFrame.classList.add('ar-' + mode);
    syncUI(); draw(); setTimeout(draw, 190);
  }));
  document.getElementById('zoom-in').addEventListener('click', () => { state.camMode = 'manual'; state.targetCam = { yaw: state.yaw, pitch: state.pitch, radius: clamp(state.radius*0.78, 18, 260), tx: state.tx, tz: state.tz }; syncUI(); startLoop(); });
  document.getElementById('zoom-out').addEventListener('click', () => { state.camMode = 'manual'; state.targetCam = { yaw: state.yaw, pitch: state.pitch, radius: clamp(state.radius*1.28, 18, 260), tx: state.tx, tz: state.tz }; syncUI(); startLoop(); });
  document.getElementById('cam-reset').addEventListener('click', () => { state.camMode = 'manual'; state.targetCam = { ...DEFAULT_CAM }; syncUI(); startLoop(); });
  document.querySelectorAll('.cam-btn').forEach(b => b.addEventListener('click', () => {
    const m = b.dataset.cam;
    if (m === 'broadcast' || m === 'ball') { state.camMode = m; state.targetCam = null; syncUI(); startLoop(); return; }
    state.camMode = 'manual';
    if (m === 'full') state.targetCam = { yaw: 0, pitch: 0.62, radius: 112, tx: 0, tz: 0 };
    else if (m === 'close') state.targetCam = { yaw: -0.45, pitch: 0.34, radius: 42, tx: 34, tz: 0 };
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

const outPath = path.join(ART, 'auckland_jets_skillcorner_webgpu.html');
const finalHtml = html.replace('/*__BABYLON_INLINE__*/', () => babylon).replace('/*__SC_DATA__*/', () => scData);
fs.writeFileSync(outPath, finalHtml);
console.log('Wrote', outPath, 'bytes:', fs.statSync(outPath).size);

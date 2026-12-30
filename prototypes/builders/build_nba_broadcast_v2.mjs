import fs from 'node:fs';
import path from 'node:path';

const ART = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/b7526f82-17e1-4609-b828-aa3637c4c6fb';
const babylon = fs.readFileSync(path.join(ART, 'scratch/babylon_pkg/node_modules/babylonjs/babylon.js'), 'utf8');
const nbaData = fs.readFileSync(path.join(ART, 'scratch/nba_ny_cle_compact.json'), 'utf8');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>FIELD Broadcast Polish v2 — Knicks @ Cavaliers (ACES · IBL · PBR · Shadows)</title>
  <link rel="icon" href="data:," />
  <style>
    :root {
      --bg: #0b0f17;
      --card: #121826;
      --border: #253247;
      --fg: #e5ecf4;
      --muted: #93a4bc;
      --accent: #1d283d;
      --primary: #f59e0b;
      --primary-fg: #090d16;
      --emerald: #34d399;
      --amber: #fbbf24;
      --sky: #38bdf8;
    }
    body.theme-day {
      --bg: #f1f5f9;
      --card: #ffffff;
      --border: #cbd5e1;
      --fg: #0f172a;
      --muted: #475569;
      --accent: #e2e8f0;
      --primary: #0f172a;
      --primary-fg: #f8fafc;
      --emerald: #059669;
      --amber: #d97706;
      --sky: #0284c7;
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
    h1 { margin: 4px 0 0; font-size: 18px; font-weight: 650; letter-spacing: -0.01em; }
    .hdr-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .seg { display: flex; align-items: center; gap: 3px; padding: 3px; border-radius: 8px; background: var(--card); border: 1px solid var(--border); }
    #main-grid { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 14px; align-items: start; }
    #main-grid.theater { grid-template-columns: minmax(0, 1fr); }
    #main-grid.theater #side-col { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    @media (max-width: 960px) {
      #main-grid, #main-grid.theater #side-col { grid-template-columns: minmax(0, 1fr); }
    }
    .panel { background: var(--card); border: 1px solid var(--border); border-radius: 12px; overflow: hidden; }
    .toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; padding: 8px 12px; border-bottom: 1px solid var(--border); }
    .toolbar-left, .toolbar-right { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    #score-pill { font-family: ui-monospace, monospace; font-weight: 700; font-size: 12px; padding: 2px 8px; border-radius: 5px; border: 1px solid var(--border); }
    #stage-frame { position: relative; overflow: hidden; aspect-ratio: 16 / 10; min-height: 290px; max-height: 68vh; width: 100%; background: #070b14; transition: aspect-ratio 160ms ease; }
    #stage-frame.ar-21-9 { aspect-ratio: 21 / 9; }
    #stage-frame.ar-16-9 { aspect-ratio: 16 / 9; }
    #stage-frame.ar-16-10 { aspect-ratio: 16 / 10; }
    #stage-frame.ar-4-3 { aspect-ratio: 4 / 3; }
    #stage-frame.ar-1-1 { aspect-ratio: 1 / 1; }
    #stage-frame:fullscreen, #stage-frame:-webkit-full-screen {
      width: 100vw !important; height: 100vh !important; max-height: none !important; aspect-ratio: auto !important; border-radius: 0;
    }
    @media (max-width: 640px) {
      #page-shell { padding: 8px 10px 20px; }
      h1 { font-size: 15px; }
      #stage-frame { aspect-ratio: 4 / 3; min-height: 250px; max-height: 58vh; }
    }
    #gl-canvas { cursor: grab; width: 100%; height: 100%; }
    #gl-canvas:active { cursor: grabbing; }
    #label-layer { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
    .pname { position: absolute; transform: translate(-50%, -100%); padding: 2px 5px; border-radius: 4px; font-family: ui-monospace, monospace; font-size: 9px; font-weight: 600; line-height: 1.05; white-space: nowrap; border: 1px solid transparent; pointer-events: none; }
    .zoom-pad { position: absolute; right: 10px; top: 10px; display: flex; flex-direction: column; gap: 4px; z-index: 40; }
    .zoom-btn { width: 32px; height: 32px; padding: 0; display: flex; align-items: center; justify-content: center; font-family: ui-monospace, monospace; font-weight: 700; font-size: 13px; border-radius: 6px; }
    #slowmo-badge { position: absolute; left: 10px; top: 10px; padding: 3px 8px; border-radius: 5px; font-family: ui-monospace, monospace; font-size: 10px; font-weight: 700; letter-spacing: 0.08em; border: 1px solid rgba(251,191,36,0.6); background: rgba(15,23,42,0.86); color: #fcd34d; pointer-events: none; z-index: 30; opacity: 0; transition: opacity 150ms ease; }
    #shot-banner { position: absolute; inset: 12px 48px auto 48px; display: flex; justify-content: center; pointer-events: none; z-index: 30; opacity: 0; transition: opacity 150ms ease; }
    #shot-banner-text { padding: 4px 12px; border-radius: 6px; font-family: ui-monospace, monospace; font-size: 12px; font-weight: 700; letter-spacing: 0.04em; border: 1px solid #f59e0b; text-align: center; box-shadow: 0 4px 14px rgba(0,0,0,0.4); }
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
    #event-list { max-height: 260px; overflow-y: auto; }
    .ev-btn { width: 100%; text-align: left; display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 8px 14px; border: 0; border-top: 1px solid var(--border); border-radius: 0; }
    .muted { color: var(--muted); }
    .em { color: var(--emerald); }
    .am { color: var(--amber); }
    .sk { color: var(--sky); }
  </style>
</head>
<body>
  <div id="page-shell">
    <div class="hdr">
      <div>
        <div class="hdr-badges">
          <span class="eyebrow font-mono">Babylon.js 9.40 · Rocket Arena · 21 Dec 2026</span>
          <span id="gpu-badge" class="badge badge-am">INIT...</span>
          <span class="badge badge-em">SHOTS: MEASURED (ESPN)</span>
          <span id="polish-badge" class="badge badge-em">POLISH v2: ACES · IBL · PBR · SHADOWS</span>
          <span id="loop-badge" class="badge">IDLE</span>
        </div>
        <h1>New York Knicks @ Cleveland Cavaliers — Broadcast Polish v2</h1>
      </div>
      <div class="hdr-actions">
        <button id="theater-btn" class="font-mono" style="background:var(--card);">Theater</button>
        <button id="fs-btn" class="font-mono" style="background:var(--card);">Fullscreen</button>
        <div class="seg">
          <button data-theme-btn="evening">Arena Night</button>
          <button data-theme-btn="daylight">Daylight</button>
        </div>
      </div>
    </div>

    <div id="main-grid">
      <div id="viewer-col" class="panel">
        <div class="toolbar">
          <div class="toolbar-left">
            <span id="score-pill">NYK 0 – CLE 0</span>
            <span id="clock-pill" class="font-mono mono-num muted">Q1 11:26</span>
            <span id="kind-pill" class="badge">3PT</span>
          </div>
          <div class="toolbar-right">
            <button data-cam="full" class="cam-btn">Full</button>
            <button data-cam="broadcast" class="cam-btn">Broadcast</button>
            <button data-cam="ball" class="cam-btn">Follow Ball</button>
            <button data-cam="left" class="cam-btn">← NYK Rim</button>
            <button data-cam="right" class="cam-btn">CLE Rim →</button>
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

          <div id="slowmo-badge">SLOW-MO · 0.35×</div>
          <div id="shot-banner"><div id="shot-banner-text"></div></div>
          <div id="webgl-fallback" class="hidden">WebGPU and WebGL2 unavailable in this preview context.</div>
          <div id="stage-caption" class="cap-left">Drag to orbit · Pinch / +/− to zoom</div>
          <div id="stage-note" class="cap-right">Broadcast Polish v2 · No TAA / No Motion Blur</div>
        </div>

        <div class="subbar">
          <button id="polish-btn" class="font-mono" style="font-weight:700;background:#0284c7;border-color:#0284c7;color:#fff;">Polish: Broadcast v2</button>
          <button id="mode-btn" class="font-mono">Arcs: Play</button>
          <button id="labels-btn" class="font-mono">Names: On</button>
          <button id="slowmo-btn" class="font-mono">Slow-Mo: On</button>
          <button id="loop-btn" class="font-mono">Loop: On</button>
          <div class="sep-group font-mono">
            <button id="cle-kit-btn" title="Cycle Cleveland kit" style="font-size:11px;">CLE: Home</button>
            <button id="nyk-kit-btn" title="Cycle New York kit" style="font-size:11px;">NYK: Away</button>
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
            <div style="flex:1;min-width:0;">
              <div id="timeline-pins"></div>
              <div class="pin-labels"><span>Q1</span><span>Q2</span><span>Q3</span><span>Q4 Crunch (4:39 → 2:26)</span></div>
            </div>
            <span id="time-readout" class="font-mono mono-num" style="font-weight:700;width:44px;text-align:right;">1/16</span>
          </div>
          <div id="commentary" class="muted" style="font-size:12px;line-height:1.45;min-height:1.8em;"></div>
        </div>
      </div>

      <div id="side-col">
        <div class="side-card">
          <div class="side-hdr">
            <span class="eyebrow font-mono">Engine &amp; Provenance</span>
            <span class="font-mono em" style="font-size:11px;">Babylon.js 9.40</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;font-size:11.5px;line-height:1.45;">
            <div><span class="font-mono em" style="font-weight:700;">MEASURED (ESPN LIVE):</span> Tonight's <code class="font-mono">NY @ CLE</code> (<code class="font-mono">event 401910160</code>) — exact shot <code class="font-mono">(x, y)</code> feet from rim, shooter/assister, distance, clock, score, and starters (16 curated of 165 shots/steals).</div>
            <div><span class="font-mono am" style="font-weight:700;">SYNTHESIZED:</span> Off-ball 5v5 spacing (corner spacers, dunker spot, help defenders, closeouts), jump-shot / dunk / dribble poses, and ball parabola height.</div>
            <div><span class="font-mono sk" style="font-weight:700;">BROADCAST POLISH v2:</span> ACES tone mapping, subtle bloom, tiny procedural arena IBL, selective PBR (hardwood clearcoat + plank bump, glass, rims), soft shadow map, subtle Arena Night haze, FXAA. <em>Skipped:</em> TAA, motion blur, SSR.</div>
          </div>
          <div id="telemetry" class="font-mono muted" style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border);font-size:11px;"></div>
        </div>

        <div class="side-card-tight">
          <div style="padding:10px 14px;display:flex;justify-content:space-between;align-items:center;font-size:12px;">
            <strong style="font-weight:600;">16 Curated Plays (Q1–Q4 Crunch)</strong>
            <span class="font-mono muted" style="font-size:11px;">Click to jump</span>
          </div>
          <div id="event-list"></div>
        </div>

        <div class="side-card font-mono" style="font-size:11px;">
          <div class="eyebrow" style="margin-bottom:6px;">Starters (5v5 on court)</div>
          <div id="roster-readout" class="muted" style="display:flex;flex-direction:column;gap:4px;line-height:1.45;"></div>
        </div>
      </div>
    </div>
  </div>

<script>/*__BABYLON_INLINE__*/</script>
<script>
const NBA = /*__NBA_DATA__*/;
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
  const lum = hex => { const c = c3(hex); return 0.2126*c.r + 0.7152*c.g + 0.0722*c.b; };
  const makeKit = (p, s) => ({ jersey: p, shorts: p, socks: '#f8fafc', trim: s, number: lum(p) > 0.58 ? '#111827' : '#ffffff', outline: lum(p) > 0.58 ? '#ffffff' : '#111827' });

  // Full 30-team NBA Palette
  const NBA_PALETTE = {
    ATL:{p:'#e03a3e',s:'#c1d32f',a:'#26282a'}, BOS:{p:'#007a33',s:'#ba9653',a:'#111827'}, BKN:{p:'#111827',s:'#ffffff',a:'#64748b'},
    CHA:{p:'#1d1160',s:'#00788c',a:'#a1a1a4'}, CHI:{p:'#ce1141',s:'#111827',a:'#f8fafc'}, CLE:{p:'#860038',s:'#bc945c',a:'#041e42'},
    DAL:{p:'#00538c',s:'#002b5e',a:'#b8c4ca'}, DEN:{p:'#0e2240',s:'#fec524',a:'#8b2131'}, DET:{p:'#c8102e',s:'#1d42ba',a:'#bec0c2'},
    GSW:{p:'#1d428a',s:'#ffc72c',a:'#26282a'}, HOU:{p:'#ce1141',s:'#000000',a:'#c4ced4'}, IND:{p:'#002d62',s:'#fdbb30',a:'#bec0c2'},
    LAC:{p:'#1d428a',s:'#c8102e',a:'#0f172a'}, LAL:{p:'#552583',s:'#fdb927',a:'#111827'}, MEM:{p:'#5d76a9',s:'#12173f',a:'#f5b112'},
    MIA:{p:'#98002e',s:'#f9a01b',a:'#111827'}, MIL:{p:'#00471b',s:'#eee1c6',a:'#0077c0'}, MIN:{p:'#0c2340',s:'#236192',a:'#78be20'},
    NOP:{p:'#0c2340',s:'#c8102e',a:'#85714d'}, NYK:{p:'#1d428a',s:'#f58426',a:'#0f172a'}, OKC:{p:'#007ac1',s:'#ef3b24',a:'#002d62'},
    ORL:{p:'#0077c0',s:'#c4ced4',a:'#111827'}, PHI:{p:'#006bb6',s:'#ed174c',a:'#002b5c'}, PHX:{p:'#1d1160',s:'#e56020',a:'#63727a'},
    POR:{p:'#e03a3e',s:'#111827',a:'#bac3c9'}, SAC:{p:'#5a2d81',s:'#63727a',a:'#111827'}, SAS:{p:'#111827',s:'#c4ced4',a:'#00b2a9'},
    TOR:{p:'#ce1141',s:'#111827',a:'#a1a1a4'}, UTA:{p:'#3e1175',s:'#007dc5',a:'#111827'}, WAS:{p:'#002b5c',s:'#e31837',a:'#c4ced4'}
  };
  const getTeamKit = (abbr, mode) => {
    const pal = NBA_PALETTE[abbr];
    if (mode === 'home') return makeKit(pal.p, pal.s);
    if (mode === 'away') return { jersey: '#f8fafc', shorts: '#f1f5f9', socks: '#f8fafc', trim: pal.p, number: pal.p, outline: '#ffffff' };
    return makeKit(pal.a, pal.s);
  };

  const THEMES = {
    evening: { bg: '#070b14', apron: '#4a0c24', bowl: '#0b1220', bowlRim: '#7a1c3f', woodA: '#c7975d', woodB: '#b9884f', paint: '#6f0b2c', line: 'rgba(255,255,255,0.92)', hemi: 0.85, dir: 1.15, glow: 0.45, gold: '#f59e0b', teal: '#2dd4bf', muted: '#cbd5e1', pillBg: 'rgba(9,13,22,0.80)', ctrlBg: 'rgba(15,23,42,0.90)', ctrlFg: '#f8fafc', ctrlBorder: 'rgba(148,163,184,0.35)' },
    daylight: { bg: '#e4e8ee', apron: '#7b1d3f', bowl: '#cbd5e1', bowlRim: '#94a3b8', woodA: '#d6a96f', woodB: '#c89a60', paint: '#860038', line: 'rgba(255,255,255,0.95)', hemi: 1.05, dir: 0.95, glow: 0.12, gold: '#d97706', teal: '#0d9488', muted: '#0f172a', pillBg: 'rgba(248,250,252,0.88)', ctrlBg: 'rgba(255,255,255,0.94)', ctrlFg: '#0f172a', ctrlBorder: 'rgba(100,116,139,0.40)' }
  };

  const DEFAULT_CAM = { yaw: 0, pitch: 0.62, radius: 108, tx: 0, tz: 0 };
  const state = {
    theme: 'evening', camMode: 'broadcast', aspectMode: 'auto', theater: false,
    mode: 'play', playIdx: 0, eventT: 0, playing: true, loop: true, slowMo: true, showNames: true,
    cleKitMode: 'home', nykKitMode: 'away', polishV2: true, lastBurstKey: null, shakeT: 0,
    ...DEFAULT_CAM, targetCam: null, rafId: null, timerId: null
  };

  let glowLayer = null;
  try { glowLayer = new BABYLON.GlowLayer('glow', scene, { blurKernelSize: 24 }); glowLayer.intensity = THEMES.evening.glow; } catch (e) {}

  const camera = new BABYLON.FreeCamera('cam', new BABYLON.Vector3(0, 74, 102), scene);
  camera.minZ = 1; camera.maxZ = 750;

  // Broadcast Polish v2: ACES Filmic tone mapping + subtle bloom + FXAA (NO TAA, NO motion blur)
  let pipeline = null;
  try {
    pipeline = new BABYLON.DefaultRenderingPipeline('bcV2', true, scene, [camera]);
    pipeline.fxaaEnabled = true;
    pipeline.samples = 1;
    pipeline.bloomEnabled = true;
    pipeline.bloomThreshold = 0.80;
    pipeline.bloomWeight = 0.24;
    pipeline.bloomKernel = 40;
    pipeline.bloomScale = 0.5;
    pipeline.imageProcessingEnabled = true;
    pipeline.imageProcessing.toneMappingEnabled = true;
    pipeline.imageProcessing.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
    pipeline.imageProcessing.exposure = 1.08;
    pipeline.imageProcessing.contrast = 1.08;
    pipeline.sharpenEnabled = true;
    pipeline.sharpen.edgeAmount = 0.16;
  } catch (e) {
    console.warn('DefaultRenderingPipeline fallback to FXAA:', e);
    try { new BABYLON.FxaaPostProcess('fxaa', 1.0, camera); } catch (e2) {}
  }

  // Tiny in-memory procedural Arena Dome IBL (6 × 32×32 RGBA = 24 KB, zero external HDR fetch!)
  let arenaEnvTex = null;
  try {
    const S = 32;
    const makeFace = (fn) => {
      const buf = new Uint8Array(S * S * 4);
      for (let y = 0; y < S; y++) {
        const v = (y + 0.5) / S * 2 - 1;
        for (let x = 0; x < S; x++) {
          const u = (x + 0.5) / S * 2 - 1;
          const [r, g, b] = fn(u, v);
          const idx = (y * S + x) * 4;
          buf[idx] = Math.min(255, Math.max(0, Math.round(r)));
          buf[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
          buf[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
          buf[idx + 3] = 255;
        }
      }
      return buf;
    };
    const sideFace = () => makeFace((u, v) => {
      // Dark upper bowl, warm ribbon band near horizon, subtle wood bounce below
      const horizon = Math.exp(-Math.pow((v - 0.05) * 4.2, 2));
      const ceil = Math.max(0, -v);
      return [
        24 + ceil * 22 + horizon * 68,
        28 + ceil * 26 + horizon * 60,
        42 + ceil * 34 + horizon * 52
      ];
    });
    const topFace = makeFace((u, v) => {
      // Two bright overhead arena light banks + dark rafters
      const strip1 = Math.exp(-Math.pow((v - 0.42) * 5.0, 2)) * (Math.abs(u) < 0.78 ? 1 : 0.2);
      const strip2 = Math.exp(-Math.pow((v + 0.42) * 5.0, 2)) * (Math.abs(u) < 0.78 ? 1 : 0.2);
      const spot = Math.exp(-(u*u + v*v) * 2.2) * 0.45;
      const bank = Math.min(1, strip1 + strip2 + spot);
      return [28 + bank * 225, 32 + bank * 212, 46 + bank * 188];
    });
    const botFace = makeFace(() => [96, 68, 44]); // warm maple bounce
    arenaEnvTex = new BABYLON.RawCubeTexture(
      scene,
      [sideFace(), sideFace(), topFace, botFace, sideFace(), sideFace()],
      S, false, false, BABYLON.Texture.TRILINEAR_SAMPLINGMODE
    );
    scene.environmentTexture = arenaEnvTex;
    scene.environmentIntensity = 0.72;
  } catch (e) { console.warn('Procedural IBL skipped:', e); }

  const BASE_FOV = 36 * Math.PI / 180, REF_ASPECT = 1.60;
  function fitFov(aspect) {
    if (aspect >= REF_ASPECT) return BASE_FOV;
    const hfov = 2 * Math.atan(Math.tan(BASE_FOV / 2) * REF_ASPECT);
    return Math.min(72 * Math.PI / 180, 2 * Math.atan(Math.tan(hfov / 2) / Math.max(0.55, aspect)));
  }

  const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
  hemi.intensity = THEMES.evening.hemi; hemi.diffuse = c3('#fff7ed'); hemi.groundColor = c3('#334155');
  const keyLight = new BABYLON.DirectionalLight('key', new BABYLON.Vector3(0.4, -1, -0.45), scene);
  keyLight.position = new BABYLON.Vector3(-42, 78, 48); keyLight.intensity = THEMES.evening.dir;
  const rimLight = new BABYLON.DirectionalLight('rim', new BABYLON.Vector3(-0.4, -0.6, 0.5), scene);
  rimLight.intensity = 0.42; rimLight.diffuse = c3('#93c5fd');

  // Soft grounded shadow map on keyLight (1024×1024 blurred ESM)
  let shadowGen = null;
  try {
    shadowGen = new BABYLON.ShadowGenerator(1024, keyLight);
    shadowGen.useBlurExponentialShadowMap = true;
    shadowGen.blurKernel = 18;
    shadowGen.setDarkness(0.42);
    shadowGen.bias = 0.002;
  } catch (e) { console.warn('ShadowGenerator skipped:', e); }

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
    g.font = '900 90px "Arial Black", Impact, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 12; g.strokeStyle = outline; g.lineJoin = 'round';
    g.strokeText(String(num), 64, 68); g.fillStyle = fill; g.fillText(String(num), 64, 68);
    dt.hasAlpha = true; dt.update(); numTexCache.set(key, dt); return dt;
  };

  // ── 1. Rocket Arena Hardwood Court (94 × 50 ft) & Bowl ─────────────
  const makeSlab = (name, w, d, h, yTop, mat) => {
    const m = BABYLON.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
    m.position.y = yTop - h / 2; m.material = mat; return m;
  };
  const apronMat = new BABYLON.StandardMaterial('apronMat', scene);
  const bowlMat = new BABYLON.StandardMaterial('bowlMat', scene);
  const bowlRimMat = new BABYLON.StandardMaterial('bowlRimMat', scene);
  makeSlab('bowlOuter', 132, 86, 4.0, -2.5, bowlMat);
  makeSlab('bowlMid', 118, 74, 2.8, -1.1, bowlRimMat);
  makeSlab('apron', 106, 62, 1.8, -0.04, apronMat);

  function drawCourtCanvas(tex, th) {
    const W = 2048, H = 1088; // 94:50 exact ratio
    const g = tex.getContext();
    const sx = x => (x + 47) / 94 * W;
    const sz = z => (z + 25) / 50 * H;
    const sr = ft => ft / 94 * W;

    // Alternating maple plank strips
    for (let i = 0; i < 40; i++) {
      g.fillStyle = i % 2 === 0 ? th.woodA : th.woodB;
      g.fillRect(0, i * (H / 40), W, H / 40 + 1);
    }
    // Glossy overhead spotlight pools
    for (const [lx, lz, lr, a] of [[0,0,34,0.12],[-30,0,22,0.10],[30,0,22,0.10]]) {
      const gr = g.createRadialGradient(sx(lx), sz(lz), 8, sx(lx), sz(lz), sr(lr));
      gr.addColorStop(0, \`rgba(255,250,235,\${a})\`); gr.addColorStop(1, 'rgba(255,250,235,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    // Painted keys (19 ft deep × 16 ft wide)
    g.fillStyle = th.paint;
    g.fillRect(sx(-47), sz(-8), sr(19), sz(8) - sz(-8));
    g.fillRect(sx(28), sz(-8), sr(19), sz(8) - sz(-8));

    // Lines
    g.strokeStyle = th.line; g.fillStyle = th.line; g.lineWidth = 6;
    g.strokeRect(4, 4, W - 8, H - 8);
    // Half court line & center circle
    g.beginPath(); g.moveTo(sx(0), 4); g.lineTo(sx(0), H - 4); g.stroke();
    g.beginPath(); g.arc(sx(0), sz(0), sr(6), 0, Math.PI * 2); g.stroke();
    // Center Cavaliers "C" badge (rotated 180° for Broadcast camera facing -Z)
    g.save();
    g.fillStyle = '#860038'; g.beginPath(); g.arc(sx(0), sz(0), sr(5.4), 0, Math.PI * 2); g.fill();
    g.translate(sx(0), sz(0)); g.rotate(Math.PI);
    g.fillStyle = '#bc945c'; g.font = '900 138px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('C', 0, 6);
    g.restore();

    // Keys, FT circles, restricted area, & NBA 3pt arcs
    for (const dir of [-1, 1]) {
      const xBase = dir * 47, xFT = dir * 28, xHoop = dir * 41.75;
      g.strokeRect(Math.min(sx(xBase), sx(xFT)), sz(-8), sr(19), sz(8) - sz(-8));
      g.beginPath(); g.arc(sx(xFT), sz(0), sr(6), 0, Math.PI * 2); g.stroke();
      // Restricted area (4 ft radius from rim)
      g.beginPath();
      if (dir < 0) g.arc(sx(xHoop), sz(0), sr(4), -Math.PI/2, Math.PI/2);
      else g.arc(sx(xHoop), sz(0), sr(4), Math.PI/2, Math.PI * 1.5);
      g.stroke();
      // Corner 3 lines (±22 ft) + 23.75 ft 3pt arc
      const ang = Math.asin(22 / 23.75);
      const xMeet = xHoop - dir * Math.cos(ang) * 23.75;
      g.beginPath(); g.moveTo(sx(xBase), sz(-22)); g.lineTo(sx(xMeet), sz(-22)); g.stroke();
      g.beginPath(); g.moveTo(sx(xBase), sz(22)); g.lineTo(sx(xMeet), sz(22)); g.stroke();
      g.beginPath();
      if (dir < 0) g.arc(sx(xHoop), sz(0), sr(23.75), -ang, ang);
      else g.arc(sx(xHoop), sz(0), sr(23.75), Math.PI - ang, Math.PI + ang);
      g.stroke();
    }
    // Sideline text right-side-up on the near side facing Broadcast camera
    g.save();
    g.translate(sx(0), sz(-23.4)); g.rotate(Math.PI);
    g.fillStyle = 'rgba(255,255,255,0.52)'; g.font = '800 32px ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('CLEVELAND CAVALIERS  ·  ROCKET ARENA', 0, 0);
    g.restore();
    tex.update();
  }

  const courtTex = new BABYLON.DynamicTexture('courtTex', { width: 2048, height: 1088 }, scene, true);
  drawCourtCanvas(courtTex, THEMES.evening);

  // Tiny procedural plank-seam normal/bump + subtle roughness variation map (hero surface ONLY)
  const plankBumpTex = new BABYLON.DynamicTexture('plankBump', { width: 512, height: 512 }, scene, true);
  {
    const bg = plankBumpTex.getContext();
    bg.fillStyle = '#808080'; bg.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 32; i++) {
      const y = i * 16;
      bg.fillStyle = i % 2 === 0 ? '#868686' : '#7b7b7b'; bg.fillRect(0, y, 512, 15);
      bg.fillStyle = '#525252'; bg.fillRect(0, y + 15, 512, 1);
      // Subtle board end joints
      const jx = (i * 137) % 512;
      bg.fillStyle = '#5e5e5e'; bg.fillRect(jx, y, 2, 15);
    }
    plankBumpTex.update();
  }
  const courtStdMat = new BABYLON.StandardMaterial('courtStdMat', scene);
  courtStdMat.diffuseTexture = courtTex; courtStdMat.specularColor = new BABYLON.Color3(0.30, 0.25, 0.18); courtStdMat.specularPower = 48;
  courtStdMat.backFaceCulling = false;

  const courtPbrMat = new BABYLON.PBRMaterial('courtPbrMat', scene);
  courtPbrMat.albedoTexture = courtTex;
  courtPbrMat.bumpTexture = plankBumpTex;
  courtPbrMat.bumpTexture.level = 0.14;
  courtPbrMat.metallic = 0.0;
  courtPbrMat.roughness = 0.34;
  courtPbrMat.environmentIntensity = 0.90;
  courtPbrMat.backFaceCulling = false;
  if (courtPbrMat.clearCoat) {
    courtPbrMat.clearCoat.isEnabled = true;
    courtPbrMat.clearCoat.intensity = 0.48;
    courtPbrMat.clearCoat.roughness = 0.15;
  }
  const courtMesh = BABYLON.MeshBuilder.CreateGround('court', { width: 94, height: 50 }, scene);
  courtMesh.position.y = 0.02; courtMesh.material = courtPbrMat;
  courtMesh.receiveShadows = true;

  // Full-scale NBA Hoops at x = ±41.75 ft, rim y = 10 ft
  const makeHoop = (dir, tag) => {
    const g = new BABYLON.TransformNode('hoop_' + tag, scene);
    const poleMat = new BABYLON.PBRMaterial('poleM_' + tag, scene);
    poleMat.albedoColor = c3('#1e293b'); poleMat.metallic = 0.62; poleMat.roughness = 0.40;
    const rimMat = new BABYLON.PBRMaterial('rimM_' + tag, scene);
    rimMat.albedoColor = c3('#f97316'); rimMat.emissiveColor = c3('#c2410c'); rimMat.metallic = 0.35; rimMat.roughness = 0.28;
    const glassMat = new BABYLON.PBRMaterial('glM_' + tag, scene);
    glassMat.albedoColor = c3('#e2e8f0'); glassMat.alpha = 0.34; glassMat.metallic = 0.05; glassMat.roughness = 0.08;
    if (glassMat.clearCoat) { glassMat.clearCoat.isEnabled = true; glassMat.clearCoat.intensity = 0.85; glassMat.clearCoat.roughness = 0.05; }
    const netMat = new BABYLON.StandardMaterial('netM_' + tag, scene);
    netMat.diffuseColor = c3('#f8fafc'); netMat.alpha = 0.72; netMat.wireframe = true;

    const hx = dir * 41.75, bx = dir * 43.0, px = dir * 48.2;
    const post = BABYLON.MeshBuilder.CreateBox(tag + '_post', { width: 0.7, height: 12.2, depth: 0.7 }, scene);
    post.position.set(px, 6.1, 0); post.material = poleMat; post.parent = g; if (shadowGen) shadowGen.addShadowCaster(post, true);
    const arm = BABYLON.MeshBuilder.CreateBox(tag + '_arm', { width: Math.abs(px - bx) + 0.4, height: 0.6, depth: 0.6 }, scene);
    arm.position.set((px + bx) / 2, 11.4, 0); arm.material = poleMat; arm.parent = g;
    const board = BABYLON.MeshBuilder.CreateBox(tag + '_bb', { width: 0.16, height: 3.5, depth: 6.0 }, scene);
    board.position.set(bx, 11.2, 0); board.material = glassMat; board.parent = g;
    // Red rim & shooter square
    const sq = BABYLON.MeshBuilder.CreateBox(tag + '_sq', { width: 0.22, height: 1.5, depth: 2.0 }, scene);
    sq.position.set(bx - dir * 0.04, 10.6, 0);
    const sqMat = new BABYLON.StandardMaterial(tag + '_sqm', scene); sqMat.diffuseColor = c3('#ef4444'); sqMat.alpha = 0.65; sq.material = sqMat; sq.parent = g;
    const rim = BABYLON.MeshBuilder.CreateTorus(tag + '_rim', { diameter: 1.65, thickness: 0.16, tessellation: 22 }, scene);
    rim.position.set(hx, 10.0, 0); rim.material = rimMat; rim.parent = g;
    const net = BABYLON.MeshBuilder.CreateCylinder(tag + '_net', { height: 1.55, diameterTop: 1.55, diameterBottom: 0.85, tessellation: 12 }, scene);
    net.position.set(hx, 9.2, 0); net.material = netMat; net.parent = g;
    const gl = new BABYLON.PointLight('hl_' + tag, new BABYLON.Vector3(hx, 10.2, 0), scene);
    gl.diffuse = c3('#f59e0b'); gl.intensity = 0; gl.range = 28;
    return { g, rimMat, netMat, light: gl };
  };
  const hoopLeft = makeHoop(-1, 'L'), hoopRight = makeHoop(1, 'R');

  // Procedural celebration burst
  const pDotTex = new BABYLON.DynamicTexture('pDot', { width: 64, height: 64 }, scene, true);
  {
    const pg = pDotTex.getContext();
    const gr = pg.createRadialGradient(32, 32, 2, 32, 32, 30);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    pg.fillStyle = gr; pg.fillRect(0, 0, 64, 64); pDotTex.hasAlpha = true; pDotTex.update();
  }
  let makePS = null;
  try {
    makePS = new BABYLON.ParticleSystem('swishBurst', 120, scene);
    makePS.particleTexture = pDotTex; makePS.emitter = new BABYLON.Vector3(0, 10.2, 0);
    makePS.color1 = new BABYLON.Color4(1, 0.84, 0.25, 1); makePS.color2 = new BABYLON.Color4(0.98, 0.45, 0.16, 0.9);
    makePS.colorDead = new BABYLON.Color4(1, 0.5, 0.1, 0);
    makePS.minSize = 0.25; makePS.maxSize = 0.65; makePS.minLifeTime = 0.3; makePS.maxLifeTime = 0.75; makePS.emitRate = 0;
    makePS.direction1 = new BABYLON.Vector3(-4, 2, -4); makePS.direction2 = new BABYLON.Vector3(4, 7, 4);
    makePS.gravity = new BABYLON.Vector3(0, -10.5, 0); makePS.start();
  } catch (e) {}

  // ── 2. Mid-Poly Basketball Rigs (5v5) ──────────────────────────────
  const THIGH_L = 0.98, SHIN_L = 1.0, FOOT_H = 0.15;
  const POSES = {
    stand:    { lean: 0.06, sway: 0.0, tL: 0.06, kL: 0.10, tR: -0.04, kR: 0.08, aL: 0.10, eL: -0.25, aR: -0.10, eR: -0.25, lift: 0 },
    defend:   { lean: 0.28, sway: 0.0, tL: 0.42, kL: 0.78, tR: -0.22, kR: 0.55, aL: 0.75, eL: -0.45, aR: -0.55, eR: -0.40, lift: 0 },
    dribble:  { lean: 0.22, sway: 0.04, tL: 0.30, kL: 0.52, tR: -0.16, kR: 0.35, aL: 0.40, eL: -0.85, aR: 0.62, eR: -0.55, lift: 0 },
    jumpShot: { lean: 0.04, sway: 0.0, tL: 0.12, kL: 0.16, tR: 0.18, kR: 0.22, aL: 1.95, eL: -0.42, aR: 2.15, eR: -0.25, lift: 2.1 },
    dunk:     { lean: 0.24, sway: 0.0, tL: 0.48, kL: 0.72, tR: -0.25, kR: 0.40, aL: 1.10, eL: -0.40, aR: 2.55, eR: -0.10, lift: 2.8 }
  };
  const lerpPose = (a, b, k) => { const o = {}; for (const key of Object.keys(a)) o[key] = a[key] + (b[key] - a[key]) * k; return o; };
  function runPose(ph, amp = 1) {
    const s = Math.sin(ph), c = Math.cos(ph);
    return {
      lean: 0.16 + 0.05 * amp, sway: c * 0.04 * amp,
      tL: s * 0.62 * amp, kL: Math.max(0.08, -s * 0.78 * amp + 0.20),
      tR: -s * 0.62 * amp, kR: Math.max(0.08, s * 0.78 * amp + 0.20),
      aL: -s * 0.52 * amp, eL: -0.62, aR: s * 0.52 * amp, eR: -0.62, lift: 0
    };
  }

  let rigSeq = 0;
  function createBallerRig({ kit, number, idHash, isTall }) {
    const pfx = 'b' + (rigSeq++) + '_';
    const root = new BABYLON.TransformNode(pfx + 'root', scene);
    const body = new BABYLON.TransformNode(pfx + 'body', scene); body.parent = root;
    const hip = new BABYLON.TransformNode(pfx + 'hip', scene); hip.parent = body;

    const mJersey = getMat(kit.jersey), mShorts = getMat(kit.shorts), mSocks = getMat(kit.socks), mTrim = getMat(kit.trim);
    const mSkin = getMat(['#5c3a21','#7a4b2a','#8d5524','#c68642','#e0ac69'][idHash % 5], 0.78, 0.08);
    const mHair = getMat(['#111827','#1c1917','#292524','#451a03'][idHash % 4], 0.85, 0.05);
    const mShoe = getMat(idHash % 2 === 0 ? '#f8fafc' : kit.trim, 0.35, 0.28);

    const pel = BABYLON.MeshBuilder.CreateCylinder(pfx + 'pel', { height: 0.44, diameterTop: 0.88, diameterBottom: 0.86, tessellation: 18 }, scene);
    pel.scaling.set(0.84, 1, 1.05); pel.material = mShorts; pel.parent = hip;
    const torsoPivot = new BABYLON.TransformNode(pfx + 'tp', scene); torsoPivot.position.y = 0.18; torsoPivot.parent = hip;
    const prof = [
      new BABYLON.Vector3(0.36, 0.0, 0), new BABYLON.Vector3(0.35, 0.28, 0),
      new BABYLON.Vector3(0.41, 0.62, 0), new BABYLON.Vector3(0.46, 0.94, 0),
      new BABYLON.Vector3(0.40, 1.12, 0), new BABYLON.Vector3(0.22, 1.20, 0)
    ];
    const torso = BABYLON.MeshBuilder.CreateLathe(pfx + 'tor', { shape: prof, tessellation: 18, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
    torso.scaling.set(0.86, 1, 1.04); torso.material = mJersey; torso.parent = torsoPivot;
    const col = BABYLON.MeshBuilder.CreateTorus(pfx + 'col', { diameter: 0.44, thickness: 0.09, tessellation: 18 }, scene);
    col.position.set(0.01, 1.15, 0); col.material = mTrim; col.parent = torsoPivot;

    const nMat = new BABYLON.StandardMaterial(pfx + 'nm', scene);
    nMat.diffuseTexture = getNumTex(number, kit.number, kit.outline);
    nMat.useAlphaFromDiffuseTexture = true; nMat.disableLighting = true; nMat.emissiveTexture = nMat.diffuseTexture; nMat.backFaceCulling = false;
    const dB = BABYLON.MeshBuilder.CreatePlane(pfx + 'dB', { size: 0.56 }, scene);
    dB.position.set(-0.43, 0.66, 0); dB.rotation.y = -Math.PI/2; dB.material = nMat; dB.parent = torsoPivot;
    const dF = BABYLON.MeshBuilder.CreatePlane(pfx + 'dF', { size: 0.48 }, scene);
    dF.position.set(0.43, 0.68, 0); dF.rotation.y = Math.PI/2; dF.material = nMat; dF.parent = torsoPivot;

    const neck = BABYLON.MeshBuilder.CreateCylinder(pfx + 'nk', { height: 0.24, diameterTop: 0.28, diameterBottom: 0.34, tessellation: 12 }, scene);
    neck.position.set(0.02, 1.26, 0); neck.material = mSkin; neck.parent = torsoPivot;
    const head = new BABYLON.TransformNode(pfx + 'hd', scene); head.position.set(0.04, 1.56, 0); head.parent = torsoPivot;
    const skull = BABYLON.MeshBuilder.CreateSphere(pfx + 'sk', { diameter: 0.68, segments: 14 }, scene);
    skull.scaling.set(0.98, 1.06, 0.94); skull.material = mSkin; skull.parent = head;
    const hair = BABYLON.MeshBuilder.CreateSphere(pfx + 'hr', { diameter: 0.71, segments: 14 }, scene);
    hair.position.set(-0.03, 0.09, 0); hair.scaling.set(1.0, 0.80, 0.96); hair.material = mHair; hair.parent = head;

    const mkArm = z => {
      const sh = new BABYLON.TransformNode(pfx + 'sh' + z, scene); sh.position.set(0, 1.0, z); sh.parent = torsoPivot;
      const ua = BABYLON.MeshBuilder.CreateCylinder(pfx + 'ua' + z, { height: 0.68, diameterTop: 0.24, diameterBottom: 0.21, tessellation: 12 }, scene);
      ua.position.y = -0.34; ua.material = mSkin; ua.parent = sh;
      const el = new BABYLON.TransformNode(pfx + 'el' + z, scene); el.position.y = -0.68; el.parent = sh;
      const ec = BABYLON.MeshBuilder.CreateSphere(pfx + 'ec' + z, { diameter: 0.21, segments: 10 }, scene); ec.material = mSkin; ec.parent = el;
      const fa = BABYLON.MeshBuilder.CreateCylinder(pfx + 'fa' + z, { height: 0.60, diameterTop: 0.20, diameterBottom: 0.17, tessellation: 12 }, scene);
      fa.position.y = -0.30; fa.material = mSkin; fa.parent = el;
      const hd = BABYLON.MeshBuilder.CreateSphere(pfx + 'hnd' + z, { diameter: 0.22, segments: 10 }, scene);
      hd.position.y = -0.62; hd.material = mSkin; hd.parent = el;
      return { sh, el };
    };
    const armL = mkArm(-0.46), armR = mkArm(0.46);

    const mkLeg = z => {
      const th = new BABYLON.TransformNode(pfx + 'th' + z, scene); th.position.set(0, -0.08, z); th.parent = hip;
      const shrt = BABYLON.MeshBuilder.CreateCylinder(pfx + 'shl' + z, { height: 0.56, diameterTop: 0.38, diameterBottom: 0.34, tessellation: 14 }, scene);
      shrt.position.y = -0.28; shrt.material = mShorts; shrt.parent = th;
      const thigh = BABYLON.MeshBuilder.CreateCylinder(pfx + 'thm' + z, { height: 0.44, diameterTop: 0.30, diameterBottom: 0.25, tessellation: 14 }, scene);
      thigh.position.y = -0.76; thigh.material = mSkin; thigh.parent = th;
      const kn = new BABYLON.TransformNode(pfx + 'kn' + z, scene); kn.position.y = -THIGH_L; kn.parent = th;
      const kc = BABYLON.MeshBuilder.CreateSphere(pfx + 'kc' + z, { diameter: 0.26, segments: 10 }, scene); kc.material = mSkin; kc.parent = kn;
      const calf = BABYLON.MeshBuilder.CreateCylinder(pfx + 'cf' + z, { height: 0.62, diameterTop: 0.25, diameterBottom: 0.21, tessellation: 12 }, scene);
      calf.position.y = -0.31; calf.material = mSkin; calf.parent = kn;
      const sock = BABYLON.MeshBuilder.CreateCylinder(pfx + 'sks' + z, { height: 0.38, diameterTop: 0.23, diameterBottom: 0.20, tessellation: 12 }, scene);
      sock.position.y = -0.81; sock.material = mSocks; sock.parent = kn;
      const shoe = BABYLON.MeshBuilder.CreateSphere(pfx + 'bt' + z, { diameter: 0.28, segments: 10 }, scene);
      shoe.scaling.set(2.15, 0.78, 0.90); shoe.position.set(0.12, -SHIN_L + 0.02, 0); shoe.material = mShoe; shoe.parent = kn;
      return { th, kn };
    };
    const legL = mkLeg(-0.21), legR = mkLeg(0.21);

    const shd = BABYLON.MeshBuilder.CreateDisc(pfx + 'shd', { radius: 1.05, tessellation: 16 }, scene);
    shd.rotation.x = Math.PI/2; shd.position.y = 0.03;
    const shdMat = new BABYLON.StandardMaterial(pfx + 'shdm', scene);
    shdMat.diffuseColor = c3('#020617'); shdMat.alpha = shadowGen ? 0.16 : 0.38; shdMat.disableLighting = true;
    shd.material = shdMat; shd.parent = root;
    if (shadowGen) { shadowGen.addShadowCaster(torso, false); shadowGen.addShadowCaster(pel, false); }

    const ring = BABYLON.MeshBuilder.CreateTorus(pfx + 'ring', { diameter: 2.55, thickness: 0.18, tessellation: 22 }, scene);
    ring.position.y = 0.08;
    const rMat = new BABYLON.StandardMaterial(pfx + 'rm', scene);
    rMat.diffuseColor = c3('#f59e0b'); rMat.emissiveColor = c3('#f59e0b'); rMat.disableLighting = true;
    ring.material = rMat; ring.parent = root; ring.setEnabled(false);

    const hScale = isTall ? 1.56 : 1.44;
    body.scaling.set(hScale, hScale, hScale);
    return {
      root, body, ring, rMat, shdMat,
      setPose(p) {
        torsoPivot.rotation.z = -p.lean; torsoPivot.rotation.x = p.sway; head.rotation.z = p.lean * 0.4;
        legL.th.rotation.z = p.tL; legL.kn.rotation.z = -p.kL;
        legR.th.rotation.z = p.tR; legR.kn.rotation.z = -p.kR;
        armL.sh.rotation.z = p.aL; armL.el.rotation.z = p.eL;
        armR.sh.rotation.z = p.aR; armR.el.rotation.z = p.eR;
        const reach = (t, k) => THIGH_L*Math.cos(t) + SHIN_L*Math.cos(t-k) + FOOT_H;
        hip.position.y = Math.max(reach(p.tL, p.kL), reach(p.tR, p.kR));
        body.position.y = p.lift || 0;
      },
      dispose() { root.dispose(false, true); }
    };
  }

  // Textured Basketball + ground shadow
  const ballTex = new BABYLON.DynamicTexture('bballTex', { width: 128, height: 64 }, scene, true);
  {
    const g = ballTex.getContext(); g.fillStyle = '#ea580c'; g.fillRect(0, 0, 128, 64);
    g.strokeStyle = '#1f2937'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, 32); g.lineTo(128, 32); g.stroke();
    g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 64); g.stroke();
    g.beginPath(); g.arc(32, 32, 22, -Math.PI/2, Math.PI/2); g.stroke();
    g.beginPath(); g.arc(96, 32, 22, Math.PI/2, Math.PI*1.5); g.stroke();
    ballTex.update();
  }
  const ballMat = new BABYLON.StandardMaterial('ballMat', scene); ballMat.diffuseTexture = ballTex; ballMat.specularPower = 24;
  const ballMesh = BABYLON.MeshBuilder.CreateSphere('ball', { diameter: 1.02, segments: 14 }, scene); ballMesh.material = ballMat; if (shadowGen) shadowGen.addShadowCaster(ballMesh, false);
  const ballShd = BABYLON.MeshBuilder.CreateDisc('ballShd', { radius: 0.65, tessellation: 14 }, scene);
  ballShd.rotation.x = Math.PI/2; ballShd.position.y = 0.04;
  const bsMat = new BABYLON.StandardMaterial('bsm', scene); bsMat.diffuseColor = c3('#020617'); bsMat.alpha = 0.36; bsMat.disableLighting = true; ballShd.material = bsMat;

  // ── 3. Persistent 10-Player Pool & Smooth Animation Engine ─────────
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wrapAngle = a => { while (a > Math.PI) a -= Math.PI*2; while (a < -Math.PI) a += Math.PI*2; return a; };
  const lerpAngle = (c, t, k) => c + wrapAngle(t - c) * k;
  const clonePose = p => ({ ...p });
  const curEv = () => NBA.events[state.playIdx];

  const arcsGroup = new BABYLON.TransformNode('arcs', scene);
  let players = [], labels = [], builtRigKey = null, builtArcKey = null, shotPts = [], lastBallPos = null;

  function sampleShotArc(a, b, peakH, made, n = 40) {
    const endY = made ? 10.1 : 10.3;
    const tx = made ? b[0] : b[0] + (a[0] < b[0] ? -0.9 : 0.9);
    const tz = made ? b[1] : b[1] + (a[1] >= 0 ? 0.9 : -0.9);
    const mid = [(a[0]+tx)/2, peakH, (a[1]+tz)/2];
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, omt = 1 - t;
      pts.push(new BABYLON.Vector3(
        omt*omt*a[0] + 2*omt*t*mid[0] + t*t*tx,
        omt*omt*7.2 + 2*omt*t*mid[1] + t*t*endY,
        omt*omt*a[1] + 2*omt*t*mid[2] + t*t*tz
      ));
    }
    return pts;
  }
  function sampleCurveSmooth(pts, u) {
    const f = clamp(u, 0, 1) * (pts.length - 1);
    const i0 = Math.floor(f), i1 = Math.min(pts.length - 1, i0 + 1);
    return BABYLON.Vector3.Lerp(pts[i0], pts[i1], f - i0);
  }

  function ensureRigs() {
    const want = state.cleKitMode + '|' + state.nykKitMode + '|' + state.showNames;
    if (builtRigKey === want && players.length === 10) return;
    builtRigKey = want;
    for (const p of players) p.rig.dispose();
    players = []; labels = []; labelLayer.innerHTML = '';
    const addTeam = (side, roster, kit) => {
      roster.forEach((r, i) => {
        const rig = createBallerRig({ kit, number: r.num, idHash: i + (side === 'away' ? 5 : 0), isTall: r.pos === 'C' || r.pos === 'F' });
        const pObj = {
          ...r, side, i, rig, cx: 0, cz: 0, tx: 0, tz: 0,
          yaw: side === 'home' ? 0 : Math.PI, stridePhase: i * 1.1, pose: clonePose(POSES.stand),
          isShooter: false, isAssister: false
        };
        players.push(pObj);
        if (state.showNames) {
          const el = document.createElement('div');
          el.className = 'absolute -translate-x-1/2 -translate-y-full px-1 py-0.5 rounded font-mono text-[9px] leading-none whitespace-nowrap border pointer-events-none';
          el.textContent = '#' + r.num + ' ' + r.short.split(' ').slice(-1)[0];
          labelLayer.appendChild(el);
          labels.push({ el, p: pObj });
        }
      });
    };
    addTeam('home', NBA.home.roster, getTeamKit('CLE', state.cleKitMode));
    addTeam('away', NBA.away.roster, getTeamKit('NYK', state.nykKitMode));
    builtArcKey = null;
  }

  // 5-out half-court offsets relative to attacked hoop
  const OFF_SLOTS = [[0,0],[-14,-21],[-14,21],[-26,-11],[-26,11]];
  function updatePlayArcs(ev) {
    builtArcKey = state.mode + '|' + ev.id + '|' + state.theme;
    const th = THEMES[state.theme];
    for (const ch of arcsGroup.getChildren()) ch.dispose(false, true);

    const drawList = state.mode === 'all' ? NBA.events : [ev];
    for (const e of drawList) {
      const isCur = e.id === ev.id;
      const peak = e.isDunk ? 11.8 : (e.isLayup ? 12.6 : Math.min(24, 14 + e.distFt * 0.32));
      const pts = sampleShotArc(e.from, e.to, peak, e.made, isCur ? 44 : 20);
      if (isCur) shotPts = pts;
      const m = new BABYLON.StandardMaterial('arc_' + e.id, scene);
      const col = e.made ? (e.is3 ? th.gold : '#22c55e') : '#94a3b8';
      m.diffuseColor = c3(col); m.emissiveColor = c3(col); m.alpha = isCur ? 0.92 : 0.32;
      const tube = BABYLON.MeshBuilder.CreateTube('tb_' + e.id, { path: pts, radius: isCur ? 0.24 : 0.14, tessellation: 10 }, scene);
      tube.material = m; tube.parent = arcsGroup;
    }

    // Assign shooter & assister (if starter matches; otherwise nearest wing/guard slot)
    const dir = ev.side === 'home' ? 1 : -1;
    const hx = ev.to[0];
    let shooterObj = players.find(p => p.side === ev.side && p.short === ev.shooter) || players.find(p => p.side === ev.side && p.i === 3);
    let assistObj = players.find(p => p.side === ev.side && p.short === ev.assister && p !== shooterObj) || null;
    for (const p of players) {
      p.isShooter = p === shooterObj;
      p.isAssister = p === assistObj;
      p.rig.ring.setEnabled(p.isShooter || p.isAssister);
      p.rig.rMat.diffuseColor = c3(p.isShooter ? '#f59e0b' : '#2dd4bf');
      p.rig.rMat.emissiveColor = p.rig.rMat.diffuseColor;

      if (p.side === ev.side) {
        if (p.isShooter) { p.tx = ev.from[0]; p.tz = ev.from[1]; }
        else if (p.isAssister) { p.tx = clamp(hx - dir * 24, -40, 40); p.tz = ev.from[1] >= 0 ? -8 : 8; }
        else { const s = OFF_SLOTS[p.i]; p.tx = clamp(hx - dir * (10 + Math.abs(s[0]) * 0.8), -40, 40); p.tz = clamp(s[1], -22, 22); }
      } else {
        // Defender matches corresponding slot closer to rim
        const mate = players.find(m => m.side === ev.side && m.i === p.i);
        const mx = mate ? mate.tx : hx - dir * 18, mz = mate ? mate.tz : 0;
        if (mate && mate.isShooter) {
          // Close out between shooter and hoop
          p.tx = mx + (hx - mx) * 0.24;
          p.tz = mz + (0 - mz) * 0.24;
        } else {
          p.tx = mx + (hx - mx) * 0.28;
          p.tz = mz * 0.82;
        }
      }
    }
    for (const item of labels) {
      const p = item.p;
      item.el.textContent = (p.isShooter ? '★ ' : '') + '#' + p.num + ' ' + p.short.split(' ').slice(-1)[0];
      item.el.style.background = p.isShooter ? 'rgba(217,119,6,0.94)' : (p.side === 'home' ? 'rgba(134,0,56,0.84)' : 'rgba(29,66,138,0.84)');
      item.el.style.color = '#ffffff';
      item.el.style.borderColor = p.isShooter ? '#fde047' : (p.isAssister ? '#2dd4bf' : 'rgba(255,255,255,0.28)');
    }
    lastBallPos = null;
  }

  function updateLabels(w, h) {
    if (!state.showNames) return;
    const mat = scene.getTransformMatrix();
    const vp = camera.viewport.toGlobal(w, h);
    const placed = [];
    for (const item of labels) {
      const lift = item.p.pose.lift || 0;
      const pos = new BABYLON.Vector3(item.p.cx, 5.2 + lift, item.p.cz);
      const proj = BABYLON.Vector3.Project(pos, BABYLON.Matrix.Identity(), mat, vp);
      if (proj.z < 0 || proj.z > 1) { item.el.style.display = 'none'; continue; }
      let px = proj.x, py = proj.y;
      for (const prev of placed) {
        if (Math.abs(px - prev.x) < 58 && Math.abs(py - prev.y) < 16) py = prev.y - 16;
      }
      placed.push({ x: px, y: py });
      item.el.className = 'pname';
      item.el.style.display = 'block';
      item.el.style.left = px.toFixed(1) + 'px';
      item.el.style.top = py.toFixed(1) + 'px';
    }
  }

  function applyPolishState() {
    const th = THEMES[state.theme];
    const on = state.polishV2;
    courtMesh.material = on ? courtPbrMat : courtStdMat;
    courtMesh.receiveShadows = on && !!shadowGen;
    scene.environmentTexture = on ? arenaEnvTex : null;
    scene.environmentIntensity = on ? (state.theme === 'evening' ? 0.76 : 0.56) : 0;
    if (pipeline) {
      pipeline.imageProcessingEnabled = on;
      pipeline.bloomEnabled = on;
      pipeline.bloomWeight = state.theme === 'evening' ? 0.24 : 0.08;
      pipeline.sharpenEnabled = on;
    }
    if (shadowGen) keyLight.shadowEnabled = on;
    for (const p of players) if (p.rig && p.rig.shdMat) p.rig.shdMat.alpha = (on && shadowGen) ? 0.16 : 0.38;
    // Subtle atmospheric depth haze (reduced automatically in Top tactical view)
    if (on) {
      scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
      scene.fogColor = c3(th.bg);
      scene.fogDensity = state.theme === 'evening' ? 0.0040 : 0.0014;
    } else {
      scene.fogMode = BABYLON.Scene.FOGMODE_NONE;
    }
    const pb = document.getElementById('polish-btn'), pbadge = document.getElementById('polish-badge');
    if (pb) {
      pb.textContent = on ? 'Polish: Broadcast v2' : 'Polish: Baseline';
      pb.style.background = on ? '#0284c7' : 'transparent';
      pb.style.borderColor = on ? '#0284c7' : 'var(--border)';
      pb.style.color = on ? '#ffffff' : 'var(--fg)';
    }
    if (pbadge) {
      pbadge.textContent = on ? 'POLISH v2: ACES · IBL · PBR · SHADOWS' : 'POLISH: BASELINE (A/B)';
      pbadge.className = 'badge ' + (on ? 'badge-em' : 'badge-am');
    }
  }

  function applyTheme() {
    const th = THEMES[state.theme];
    document.body.classList.toggle('theme-day', state.theme === 'daylight');
    scene.clearColor = c4(th.bg, 1);
    apronMat.diffuseColor = c3(th.apron); bowlMat.diffuseColor = c3(th.bowl); bowlRimMat.diffuseColor = c3(th.bowlRim);
    if (glowLayer) glowLayer.intensity = th.glow;
    drawCourtCanvas(courtTex, th);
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
    if (builtArcKey !== (state.mode + '|' + ev.id + '|' + state.theme)) updatePlayArcs(ev);

    const t = clamp(state.eventT, 0, 1);
    const shotStart = 0.36, shotEnd = 0.86;
    const shotU = clamp((t - shotStart) / (shotEnd - shotStart), 0, 1);
    const isScoreFlash = ev.made && t >= shotEnd - 0.04;
    const inSlowMo = state.slowMo && ev.made && (ev.is3 || ev.isDunk) && t >= 0.44 && t <= 0.88;

    let bx = ev.from[0], by = 4.2, bz = ev.from[1];
    if (t < shotStart) {
      // Dribble bounce before release
      bx = ev.from[0]; bz = ev.from[1];
      by = 0.65 + Math.abs(Math.sin(t * 18)) * 3.1;
    } else if (shotPts.length > 1) {
      const bp = sampleCurveSmooth(shotPts, shotU);
      bx = bp.x; by = bp.y; bz = bp.z;
      if (t > shotEnd && ev.made) {
        // Drop straight through the net to the hardwood
        const dropU = clamp((t - shotEnd) / (1 - shotEnd), 0, 1);
        by = Math.max(0.55, 10.1 - dropU * dropU * 9.55);
      }
    }
    ballMesh.position.set(bx, by, bz);
    if (lastBallPos) {
      const bdx = bx - lastBallPos.x, bdz = bz - lastBallPos.z;
      ballMesh.rotation.z -= bdx / 0.51; ballMesh.rotation.x += bdz / 0.51;
    }
    lastBallPos = new BABYLON.Vector3(bx, by, bz);
    ballShd.position.set(bx, 0.04, bz);
    const ss = clamp(1 - (by - 0.5) * 0.045, 0.38, 1.0);
    ballShd.scaling.set(ss, ss, 1);

    const posK = 1 - Math.exp(-8.5 * dt);
    const yawK = 1 - Math.exp(-10.0 * dt);
    const poseK = 1 - Math.exp(-12.0 * dt);
    const effSimDt = Math.max(0.004, simDt);

    for (const p of players) {
      const oldX = p.cx, oldZ = p.cz;
      p.cx += (p.tx - p.cx) * posK;
      p.cz += (p.tz - p.cz) * posK;
      const dx = p.cx - oldX, dz = p.cz - oldZ;
      const spd = Math.hypot(dx, dz) / effSimDt;
      p.rig.root.position.set(p.cx, 0, p.cz);

      const faceYaw = (!p.isShooter && spd > 2.2) ? -Math.atan2(dz, dx) : -Math.atan2((p.isShooter ? ev.to[1] : bz) - p.cz, (p.isShooter ? ev.to[0] : bx) - p.cx);
      p.yaw = lerpAngle(p.yaw, faceYaw, yawK);
      p.rig.root.rotation.y = p.yaw;

      let tgtPose;
      if (p.isShooter) {
        if (t < shotStart) tgtPose = POSES.dribble;
        else if (t < shotEnd) tgtPose = ev.isDunk ? POSES.dunk : POSES.jumpShot;
        else tgtPose = POSES.stand;
      } else if (p.side !== ev.side && spd < 3.0) {
        tgtPose = POSES.defend;
      } else {
        const amp = clamp((spd - 0.8) / 10, 0, 1);
        p.stridePhase += effSimDt * (2.5 + Math.min(9.5, spd * 0.7));
        tgtPose = amp > 0.08 ? lerpPose(POSES.stand, runPose(p.stridePhase, 0.35 + amp * 0.65), amp) : POSES.stand;
      }
      p.pose = lerpPose(p.pose, tgtPose, poseK);
      p.rig.setPose(p.pose);
    }

    if (isScoreFlash && state.lastBurstKey !== ev.id) {
      state.lastBurstKey = ev.id; state.shakeT = 0.28;
      if (makePS) { makePS.emitter.set(ev.to[0], 10.1, ev.to[1]); makePS.emitRate = 150; setTimeout(() => { if (makePS) makePS.emitRate = 0; }, 380); }
    } else if (!isScoreFlash && state.lastBurstKey === ev.id) state.lastBurstKey = null;

    if (state.camMode === 'broadcast' || state.camMode === 'ball') {
      const hx = ev.to[0], ck = 1 - Math.exp(-4.5 * dt);
      if (state.camMode === 'broadcast') {
        const tgtTx = clamp(bx * 0.50 + hx * 0.25, -24, 24), tgtTz = clamp(bz * 0.25, -6, 6);
        state.tx += (tgtTx - state.tx) * ck; state.tz += (tgtTz - state.tz) * ck;
        state.yaw += (clamp(-tgtTx * 0.009, -0.24, 0.24) - state.yaw) * ck;
        state.pitch += (0.52 - state.pitch) * ck; state.radius += ((t >= shotStart ? 76 : 92) - state.radius) * ck;
      } else {
        const tgtTx = clamp(bx * 0.78 + hx * 0.22, -36, 36), tgtTz = clamp(bz * 0.58, -16, 16);
        state.tx += (tgtTx - state.tx) * ck; state.tz += (tgtTz - state.tz) * ck;
        state.yaw += ((hx > 0 ? -0.42 : 0.42) - state.yaw) * ck;
        state.pitch += (0.34 - state.pitch) * ck; state.radius += (48 - state.radius) * ck;
      }
    }
    let shX = 0, shY = 0;
    if (state.shakeT > 0 && (state.camMode === 'broadcast' || state.camMode === 'ball')) {
      const amp = state.shakeT * 1.1; shX = Math.sin(t * 95) * amp; shY = Math.cos(t * 110) * amp * 0.6;
    }
    const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch), cy = Math.cos(state.yaw), sy = Math.sin(state.yaw);
    camera.position.set(state.tx + shX + state.radius*cp*sy, 2 + shY + state.radius*sp, state.tz + state.radius*cp*cy);
    camera.setTarget(new BABYLON.Vector3(state.tx, 3.0, state.tz));
    if (state.polishV2) {
      const topEase = state.pitch > 1.15 ? 0.0005 : (state.theme === 'evening' ? 0.0040 : 0.0014);
      scene.fogDensity = topEase;
    }

    const pulse = isScoreFlash ? Math.abs(Math.sin(t * 24)) : 0;
    hoopLeft.light.intensity = ev.to[0] < 0 ? 5.5 * pulse : 0;
    hoopRight.light.intensity = ev.to[0] > 0 ? 5.5 * pulse : 0;

    if (engine.beginFrame) engine.beginFrame();
    scene.render();
    if (engine.endFrame) engine.endFrame();
    updateLabels(w, h);

    document.getElementById('score-pill').textContent = 'NYK ' + ev.score.replace('–', ' – CLE ');
    document.getElementById('clock-pill').textContent = 'Q' + ev.per + ' ' + ev.clk;
    document.getElementById('kind-pill').textContent = ev.isDunk ? 'DUNK' : (ev.is3 ? (ev.made ? '3PT MADE' : '3PT MISS') : (ev.made ? '2PT MADE' : 'MISS'));
    document.getElementById('commentary').textContent = ev.text;
    document.getElementById('time-readout').textContent = (state.playIdx + 1) + '/' + NBA.events.length;
    document.getElementById('play-btn').textContent = state.playing ? 'Pause' : 'Play';
    document.getElementById('slowmo-badge').style.opacity = inSlowMo ? '1' : '0';

    const sb = document.getElementById('shot-banner'), sbt = document.getElementById('shot-banner-text');
    sbt.textContent = (ev.side === 'home' ? 'CLE' : 'NYK') + ' · ' + (ev.is3 ? '3-POINTER! ' : ev.isDunk ? 'SLAM DUNK! ' : 'BUCKET! ') + ev.shooter + ' (' + ev.distFt + ' ft)';
    sbt.style.background = ev.side === 'home' ? 'rgba(134,0,56,0.92)' : 'rgba(29,66,138,0.92)';
    sbt.style.color = '#fff'; sbt.style.borderColor = '#f59e0b';
    sb.style.opacity = isScoreFlash ? '1' : '0';

    document.getElementById('telemetry').innerHTML =
      '<div>ESPN raw: <span class="text-[var(--foreground)]">[' + ev.raw[0] + ', ' + ev.raw[1] + ']</span> · dist: <span class="text-[var(--foreground)]">' + ev.distFt + ' ft</span></div>' +
      '<div>Court XYZ: <span class="text-[var(--foreground)]">(' + ev.from[0].toFixed(1) + ', ' + ev.from[1].toFixed(1) + ') → (' + ev.to[0] + ', 0)</span></div>';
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
      const inSlow = state.slowMo && ev.made && (ev.is3 || ev.isDunk) && state.eventT >= 0.44 && state.eventT <= 0.88;
      const dt = inSlow ? rawDt * 0.35 : rawDt;
      let busy = false;
      if (state.playing) {
        state.eventT += dt / 3.2;
        if (state.eventT >= 1) {
          if (state.playIdx < NBA.events.length - 1) { state.playIdx++; state.eventT = 0; syncUI(); busy = true; }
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
    document.querySelectorAll('.cam-btn').forEach(b => {
      const on = (b.dataset.cam === 'broadcast' && state.camMode === 'broadcast') || (b.dataset.cam === 'ball' && state.camMode === 'ball');
      b.style.background = on ? '#d97706' : 'transparent'; b.style.color = on ? '#fff' : ''; b.style.borderColor = on ? '#d97706' : '';
    });
    document.getElementById('mode-btn').textContent = state.mode === 'play' ? 'Arcs: Play' : 'Arcs: All (Chart)';
    document.getElementById('labels-btn').textContent = state.showNames ? 'Names: On' : 'Names: Off';
    document.getElementById('slowmo-btn').textContent = state.slowMo ? 'Slow-Mo: On' : 'Slow-Mo: Off';
    document.getElementById('loop-btn').textContent = state.loop ? 'Loop: On' : 'Loop: Off';
    const lbl = m => m === 'home' ? 'Home' : m === 'away' ? 'Away' : 'Alt';
    document.getElementById('cle-kit-btn').textContent = 'CLE: ' + lbl(state.cleKitMode);
    document.getElementById('nyk-kit-btn').textContent = 'NYK: ' + lbl(state.nykKitMode);
    const pins = document.getElementById('timeline-pins');
    pins.innerHTML = NBA.events.map((ev, i) => {
      const left = 4 + (i / Math.max(1, NBA.events.length - 1)) * 92;
      const on = i === state.playIdx, col = ev.made ? (ev.is3 ? th.gold : '#22c55e') : '#64748b', sz = on ? 12 : 9;
      return '<button data-pin="' + i + '" title="Q' + ev.per + ' ' + ev.clk + ' ' + ev.shooter + '" class="pin-btn" style="left:' + left + '%;top:' + (11 - sz/2) + 'px;width:' + sz + 'px;height:' + sz + 'px;background:' + col + ';border-color:' + (on ? '#fff' : 'transparent') + ';"></button>';
    }).join('');
    pins.querySelectorAll('[data-pin]').forEach(btn => btn.addEventListener('click', () => { state.playIdx = Number(btn.dataset.pin); state.eventT = 0; state.playing = true; syncUI(); startLoop(); }));
  }

  document.getElementById('event-list').innerHTML = NBA.events.map((ev, i) =>
    '<button data-ev="' + i + '" class="ev-btn">' +
    '<div style="min-width:0;"><div style="font-size:12px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Q' + ev.per + ' ' + ev.clk + ' · ' + ev.shooter + '</div><div class="font-mono muted" style="font-size:11px;">' + ev.score + ' · ' + (ev.side === 'home' ? 'CLE' : 'NYK') + ' · ' + ev.distFt + ' ft</div></div>' +
    '<span class="font-mono" style="font-size:10px;font-weight:700;flex-shrink:0;color:' + (ev.made ? (ev.is3 ? '#d97706' : '#16a34a') : '#64748b') + '">' + (ev.isDunk ? 'DUNK' : ev.made ? (ev.is3 ? '3PT' : '2PT') : 'MISS') + '</span></button>'
  ).join('');
  document.querySelectorAll('.ev-btn').forEach(b => b.addEventListener('click', () => { state.playIdx = Number(b.dataset.ev); state.eventT = 0; state.playing = true; syncUI(); startLoop(); }));

  document.getElementById('roster-readout').innerHTML =
    '<div><span style="color:#fb7185;font-weight:700;">CLE:</span> ' + NBA.home.roster.map(r => '#' + r.num + ' ' + r.short).join(', ') + '</div>' +
    '<div><span style="color:#60a5fa;font-weight:700;">NYK:</span> ' + NBA.away.roster.map(r => '#' + r.num + ' ' + r.short).join(', ') + '</div>';

  document.getElementById('polish-btn').addEventListener('click', () => { state.polishV2 = !state.polishV2; applyPolishState(); draw(0.016, 0.016); });
  document.getElementById('play-btn').addEventListener('click', () => { state.playing = !state.playing; if (state.playing) startLoop(); else { stopAnimation(); draw(0.016, 0.016); } });
  document.getElementById('mode-btn').addEventListener('click', () => { state.mode = state.mode === 'play' ? 'all' : 'play'; builtArcKey = null; syncUI(); draw(0.016, 0.016); });
  document.getElementById('labels-btn').addEventListener('click', () => { state.showNames = !state.showNames; builtRigKey = null; syncUI(); draw(0.016, 0.016); });
  document.getElementById('slowmo-btn').addEventListener('click', () => { state.slowMo = !state.slowMo; syncUI(); });
  document.getElementById('loop-btn').addEventListener('click', () => { state.loop = !state.loop; syncUI(); });
  const KCYC = ['home', 'away', 'alt'];
  document.getElementById('cle-kit-btn').addEventListener('click', () => { state.cleKitMode = KCYC[(KCYC.indexOf(state.cleKitMode)+1)%3]; builtRigKey = null; syncUI(); draw(0.016, 0.016); });
  document.getElementById('nyk-kit-btn').addEventListener('click', () => { state.nykKitMode = KCYC[(KCYC.indexOf(state.nykKitMode)+1)%3]; builtRigKey = null; syncUI(); draw(0.016, 0.016); });
  document.querySelectorAll('[data-theme-btn]').forEach(b => b.addEventListener('click', () => { state.theme = b.dataset.themeBtn; applyTheme(); syncUI(); draw(0.016, 0.016); }));
  document.querySelectorAll('.ar-btn').forEach(b => b.addEventListener('click', () => {
    const mode = b.dataset.ar; state.aspectMode = mode;
    stageFrame.classList.remove('ar-21-9','ar-16-9','ar-16-10','ar-4-3','ar-1-1');
    if (mode !== 'auto') stageFrame.classList.add('ar-' + mode);
    syncUI(); draw(0.016, 0.016); setTimeout(() => draw(0.016, 0.016), 190);
  }));
  document.getElementById('zoom-in').addEventListener('click', () => { state.camMode = 'manual'; state.targetCam = { yaw: state.yaw, pitch: state.pitch, radius: clamp(state.radius*0.78, 18, 240), tx: state.tx, tz: state.tz }; syncUI(); startLoop(); });
  document.getElementById('zoom-out').addEventListener('click', () => { state.camMode = 'manual'; state.targetCam = { yaw: state.yaw, pitch: state.pitch, radius: clamp(state.radius*1.28, 18, 240), tx: state.tx, tz: state.tz }; syncUI(); startLoop(); });
  document.getElementById('cam-reset').addEventListener('click', () => { state.camMode = 'manual'; state.targetCam = { ...DEFAULT_CAM }; syncUI(); startLoop(); });
  document.querySelectorAll('.cam-btn').forEach(b => b.addEventListener('click', () => {
    const m = b.dataset.cam;
    if (m === 'broadcast' || m === 'ball') { state.camMode = m; state.targetCam = null; syncUI(); startLoop(); return; }
    state.camMode = 'manual';
    if (m === 'full') state.targetCam = { ...DEFAULT_CAM };
    else if (m === 'left') state.targetCam = { yaw: -0.22, pitch: 0.48, radius: 56, tx: -30, tz: 0 };
    else if (m === 'right') state.targetCam = { yaw: 0.22, pitch: 0.48, radius: 56, tx: 30, tz: 0 };
    else if (m === 'top') state.targetCam = { yaw: 0, pitch: 1.44, radius: 148, tx: 0, tz: 0 };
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
    else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x-b.x, a.y-b.y); if (lastPinchDist && d > 0) { state.radius = clamp(state.radius*(lastPinchDist/d), 18, 240); draw(0.016, 0.016); } lastPinchDist = d; }
  });
  const endPtr = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) lastPinchDist = null; };
  canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (state.camMode !== 'manual') { state.camMode = 'manual'; syncUI(); } state.radius = clamp(state.radius + e.deltaY*0.08, 18, 240); state.targetCam = null; draw(0.016, 0.016); }, { passive: false });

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

const outPath = path.join(ART, 'knicks_cavs_nba_broadcast_v2.html');
const finalHtml = html
  .replace('/*__BABYLON_INLINE__*/', () => babylon)
  .replace('/*__NBA_DATA__*/', () => nbaData);
fs.writeFileSync(outPath, finalHtml);
console.log('Wrote', outPath, 'bytes:', fs.statSync(outPath).size);

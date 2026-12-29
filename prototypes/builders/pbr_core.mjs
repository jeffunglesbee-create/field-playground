// Shared zero-dependency WebGL2 Broadcast PBR engine + self-contained HTML shell
// Used by non-10Hz Broadcast PBR gallery prototypes (MLB, NBA, Soccer AR, NFL Weather Twin, Tennis, Golf)

export function buildBroadcastPbrHtml({
  title,
  brandSub,
  matchBadgeHtml,
  provenanceHtml,
  camButtonsHtml,
  extraFooterHtml = '',
  inspectorExtraHtml = '',
  defaultWetness = 45,
  wetnessLabel = 'Surface Gloss / Dew',
  defaultBloom = 60,
  defaultExposure = 110,
  defaultDof = 52,
  enableRelayContext = false,
  enableGameGraph = false,
  dataJson,
  sceneScript,
}) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover" />
<link rel="icon" href="data:," />
<title>${title}</title>
<style>
  :root {
    --bg: #080d17; --card: #0f1726; --card2: #162135; --border: #24334d;
    --fg: #edf3fa; --muted: #8ea1bd; --primary: #38bdf8; --primary-fg: #04131f;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: 100%; width: 100%; overflow: hidden;
    background: var(--bg); color: var(--fg);
    font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 12px; -webkit-font-smoothing: antialiased; user-select: none;
  }
  body { display: flex; flex-direction: column; }
  .hidden { display: none !important; }
  .muted { color: var(--muted); }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; }
  header {
    flex-shrink: 0; border-bottom: 1px solid var(--border); background: var(--card);
    padding: 8px 12px; padding-top: max(8px, env(safe-area-inset-top));
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
  }
  .h-left, .h-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
  .back-link { color: var(--primary); text-decoration: none; font-weight: 600; padding-right: 4px; }
  .back-link:hover { text-decoration: underline; }
  .brand { display: flex; align-items: center; gap: 6px; font-weight: 700; letter-spacing: -0.01em; }
  .dot-live { width: 8px; height: 8px; border-radius: 999px; background: #34d399; display: inline-block; box-shadow: 0 0 8px rgba(52,211,153,0.65); }
  .score-bug {
    display: inline-flex; align-items: center; gap: 6px;
    background: var(--bg); border: 1px solid var(--border); border-radius: 6px; padding: 3px 8px;
  }
  .swatch { width: 8px; height: 8px; border-radius: 2px; display: inline-block; }
  #calloutPill {
    display: inline-flex; align-items: center; gap: 6px;
    background: var(--bg); border: 1px solid var(--border); border-radius: 6px; padding: 3px 9px;
    max-width: 440px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  @media (max-width: 900px) { #calloutPill { display: none; } }
  .seg { display: inline-flex; background: var(--bg); border: 1px solid var(--border); border-radius: 7px; padding: 2px; gap: 2px; }
  button {
    font: inherit; cursor: pointer; border: none; background: transparent; color: var(--muted);
    border-radius: 5px; transition: 120ms ease; -webkit-tap-highlight-color: transparent;
  }
  button:hover { color: var(--fg); }
  .rmode-btn { padding: 4px 8px; font-weight: 500; }
  .rmode-btn.is-active, .spd-btn.is-active, .mode-btn.is-active {
    background: var(--primary); color: var(--primary-fg); font-weight: 700;
  }
  #toggleInspector {
    padding: 5px 10px; border: 1px solid var(--border); background: var(--bg); color: var(--fg); font-weight: 500; border-radius: 7px;
  }
  #toggleInspector:hover { background: var(--card2); }
  #fpsBadge { color: var(--muted); padding: 0 4px; }

  main { position: relative; flex: 1; min-height: 0; width: 100%; overflow: hidden; background: #000; }
  canvas#gl { display: block; width: 100%; height: 100%; touch-action: none; cursor: grab; }
  canvas#gl:active { cursor: grabbing; }
  #labelsLayer { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 10; }
  .tag3d {
    position: absolute; transform: translate(-50%, -100%); pointer-events: none; white-space: nowrap;
    font-size: 11px; line-height: 1.2; font-weight: 600; padding: 2px 7px; border-radius: 5px;
    background: rgba(10,17,32,0.84); border: 1px solid rgba(148,163,184,0.38); color: #f8fafc;
    text-shadow: 0 1px 2px rgba(0,0,0,0.85); will-change: transform;
  }
  .tag3d.gold { background: rgba(250,204,21,0.92); border-color: #fff; color: #09111f; text-shadow: none; }
  .tag3d.cyan { background: rgba(14,116,144,0.88); border-color: rgba(56,189,248,0.75); color: #f0f9ff; }
  .tag3d.rose { background: rgba(136,19,55,0.86); border-color: rgba(251,113,133,0.7); color: #fff1f2; }

  .wipe-line {
    position: absolute; top: 0; bottom: 0; width: 2px; background: rgba(255,255,255,0.92);
    box-shadow: 0 0 12px rgba(0,0,0,0.75), 0 0 2px #fff; pointer-events: none; z-index: 20;
  }
  .wipe-handle {
    position: absolute; top: 50%; transform: translate(-50%, -50%);
    width: 36px; height: 36px; border-radius: 9999px; background: rgba(15,23,42,0.9); color: #fff;
    border: 2px solid rgba(255,255,255,0.92); display: flex; align-items: center; justify-content: center;
    font-size: 12px; font-weight: 700; letter-spacing: -1px; cursor: ew-resize; pointer-events: auto;
    box-shadow: 0 4px 16px rgba(0,0,0,0.55); touch-action: none;
  }
  .wipe-badge {
    position: absolute; top: 12px; padding: 4px 10px; border-radius: 999px;
    font-size: 11px; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase;
    pointer-events: none; z-index: 21; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
  }
  #bannerTop {
    pointer-events: none; position: absolute; top: 14px; left: 50%; transform: translateX(-50%);
    z-index: 25; transition: opacity 260ms ease;
  }
  .banner-pill {
    padding: 5px 14px; border-radius: 999px; font-weight: 700; letter-spacing: 0.04em;
    display: flex; align-items: center; gap: 8px; white-space: nowrap;
    background: rgba(11,18,32,0.86); color: #f8fafc;
    border: 1px solid rgba(56,189,248,0.45); box-shadow: 0 8px 24px rgba(0,0,0,0.45);
    backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
  }
  #telemetryHud {
    pointer-events: none; position: absolute; bottom: 12px; left: 12px; z-index: 20;
    display: flex; flex-wrap: wrap; gap: 6px; max-width: calc(100% - 24px);
  }
  .hud-pill {
    padding: 3px 8px; border-radius: 5px; background: rgba(11,18,32,0.80); color: #e2e8f0;
    border: 1px solid rgba(148,163,184,0.3); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
  }
  .hud-pill-blue { color: #93c5fd; border-color: rgba(56,189,248,0.35); }
  .hud-pill-gold { color: #fde047; border-color: rgba(250,204,21,0.4); }
  #playFade {
    pointer-events: none; position: absolute; inset: 0; z-index: 23; opacity: 0;
    background: radial-gradient(circle at 50% 45%, rgba(8,13,23,0.42), rgba(5,9,18,0.92));
    will-change: opacity;
  }
  #transCard {
    pointer-events: none; position: absolute; top: 50%; left: 50%; z-index: 26;
    transform: translate(-50%, -44%) scale(0.96); opacity: 0;
    padding: 9px 18px; border-radius: 10px; text-align: center;
    background: rgba(11,18,32,0.88); border: 1px solid rgba(56,189,248,0.5);
    box-shadow: 0 12px 32px rgba(0,0,0,0.55);
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
    display: flex; flex-direction: column; gap: 2px; will-change: opacity, transform;
  }
  .trans-kicker { font-size: 10px; font-weight: 700; letter-spacing: 0.11em; text-transform: uppercase; color: #38bdf8; }
  .trans-title { font-size: 14px; font-weight: 800; color: #f8fafc; white-space: nowrap; }
  .trans-sub { font-size: 11px; color: #94a3b8; white-space: nowrap; }
  #playProgress {
    pointer-events: none; position: absolute; bottom: 0; left: 0; height: 2px; width: 0%;
    z-index: 24; background: linear-gradient(90deg, #38bdf8, #fbbf24); opacity: 0.85;
  }

  #inspectorDrawer {
    position: absolute; top: 12px; right: 12px; z-index: 30;
    width: 272px; max-width: calc(100% - 24px); max-height: calc(100% - 24px); overflow-y: auto;
    border-radius: 10px; border: 1px solid var(--border); background: rgba(15,23,38,0.94); padding: 12px;
    box-shadow: 0 18px 42px rgba(0,0,0,0.6); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
    display: flex; flex-direction: column; gap: 9px;
  }
  .ins-head { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border); padding-bottom: 6px; font-weight: 600; }
  .ins-row { display: flex; flex-direction: column; gap: 3px; }
  .ins-lbl { display: flex; justify-content: space-between; align-items: center; }
  .ins-sec { border-top: 1px solid var(--border); padding-top: 8px; display: flex; flex-direction: column; gap: 6px; }
  .ins-chk { display: flex; align-items: center; justify-content: space-between; cursor: pointer; }
  #toggleContext {
    padding: 5px 10px; border: 1px solid rgba(56,189,248,0.38); background: rgba(56,189,248,0.08);
    color: #bae6fd; font-weight: 600; border-radius: 7px;
  }
  #toggleContext:hover, #toggleContext.is-active { background: rgba(56,189,248,0.20); color: #fff; }
  #contextDrawer {
    position: absolute; top: 12px; right: 12px; z-index: 31;
    width: 340px; max-width: calc(100% - 24px); max-height: calc(100% - 24px); overflow-y: auto;
    border-radius: 10px; border: 1px solid var(--border); background: rgba(12,19,34,0.96); padding: 12px;
    box-shadow: 0 18px 42px rgba(0,0,0,0.65); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
    display: flex; flex-direction: column; gap: 10px; user-select: text;
  }
  .ctx-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; font-size: 10.5px; }
  .ctx-card {
    background: rgba(22,33,53,0.72); border: 1px solid var(--border); border-radius: 7px;
    padding: 8px 9px; display: flex; flex-direction: column; gap: 4px;
  }
  .ctx-card-h { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-weight: 600; color: #e2e8f0; }
  .ctx-type { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; padding: 1px 5px; border-radius: 4px; background: rgba(56,189,248,0.16); color: #7dd3fc; }
  .ctx-body { font-size: 11.5px; line-height: 1.45; color: #cbd5e1; white-space: pre-wrap; word-break: break-word; }
  .ctx-kv { display: flex; justify-content: space-between; gap: 8px; font-size: 11px; color: #cbd5e1; }
  .ctx-warn { border-color: rgba(245,158,11,0.45); background: rgba(245,158,11,0.08); color: #fde68a; }
  .ctx-empty { color: var(--muted); font-size: 11.5px; line-height: 1.45; padding: 4px 0; }
  .ctx-btn { padding: 2px 6px; border: 1px solid var(--border); border-radius: 5px; background: var(--bg); color: var(--muted); font-size: 11px; }
  .ctx-btn:hover { color: var(--fg); border-color: var(--primary); }
  #toggleLayers {
    padding: 5px 9px; border: 1px solid var(--border); background: var(--bg); color: var(--fg);
    font-weight: 600; border-radius: 7px;
  }
  #toggleLayers:hover, #toggleLayers.is-active { background: var(--card2); border-color: var(--primary); color: #fff; }
  .view-btn, .q-btn { padding: 3px 8px; font-weight: 600; }
  .view-btn.is-active, .q-btn.is-active { background: var(--primary); color: var(--primary-fg); font-weight: 700; }
  #layersDrawer {
    position: absolute; top: 12px; right: 12px; z-index: 32;
    width: 248px; max-width: calc(100% - 24px); max-height: calc(100% - 24px); overflow-y: auto;
    border-radius: 10px; border: 1px solid var(--border); background: rgba(12,19,34,0.96); padding: 11px 12px;
    box-shadow: 0 18px 42px rgba(0,0,0,0.65); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
    display: flex; flex-direction: column; gap: 8px;
  }
  #gameGraphStrip {
    display: flex; flex-direction: column; gap: 4px;
    padding: 5px 8px 4px; border-radius: 7px;
    background: rgba(8,13,23,0.92); border: 1px solid var(--border);
  }
  .gg-stats {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 6px; font-size: 10.5px; line-height: 1.25;
  }
  .gg-side { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .gg-chip {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 1px 6px; border-radius: 4px; border: 1px solid var(--border);
    background: rgba(22,33,53,0.85); color: #e2e8f0; white-space: nowrap;
  }
  .gg-chip-div { border-color: rgba(192,132,252,0.48); background: rgba(126,34,206,0.20); color: #e9d5ff; }
  .gg-canvas-wrap { position: relative; width: 100%; height: 42px; cursor: pointer; }
  #ggCanvas { display: block; width: 100%; height: 42px; border-radius: 4px; }
  #ggTooltip {
    pointer-events: none; position: absolute; bottom: 70px; transform: translateX(-50%);
    padding: 2px 7px; border-radius: 4px; font-size: 10.5px; white-space: nowrap;
    background: rgba(11,18,32,0.96); border: 1px solid rgba(56,189,248,0.50); color: #f8fafc;
    box-shadow: 0 4px 12px rgba(0,0,0,0.55); z-index: 40; display: none;
  }
  #cinemaHint {
    position: fixed; top: 10px; right: 12px; z-index: 60; display: none;
    padding: 4px 9px; border-radius: 999px; font-size: 11px; font-weight: 600;
    background: rgba(11,18,32,0.80); border: 1px solid rgba(148,163,184,0.4); color: #e2e8f0;
    backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); cursor: pointer;
  }
  body.cinema-mode header, body.cinema-mode footer, body.cinema-mode #telemetryHud,
  body.cinema-mode #labelsLayer, body.cinema-mode #inspectorDrawer,
  body.cinema-mode #contextDrawer, body.cinema-mode #layersDrawer,
  body.cinema-mode #playProgress { display: none !important; }
  body.cinema-mode #cinemaHint { display: inline-flex; }
  body.hide-hud #telemetryHud { display: none !important; }
  body.hide-scoreboard .score-bug { display: none !important; }
  select {
    background: var(--bg); color: var(--fg); border: 1px solid var(--border);
    border-radius: 5px; padding: 3px 6px; font: inherit;
  }
  input[type="range"] { accent-color: var(--primary); width: 100%; margin: 0; }
  #errBox {
    position: absolute; inset: 16px; z-index: 50; border-radius: 8px;
    border: 1px solid rgba(239,68,68,0.6); background: rgba(6,10,18,0.95);
    padding: 16px; color: #fecaca; overflow: auto;
  }

  footer {
    flex-shrink: 0; border-top: 1px solid var(--border); background: var(--card);
    padding: 8px 12px; padding-bottom: max(8px, env(safe-area-inset-bottom));
    display: flex; flex-direction: column; gap: 7px;
  }
  .tr-row1 { display: flex; align-items: center; gap: 10px; }
  #btnPlay {
    width: 34px; height: 28px; flex-shrink: 0; border-radius: 6px;
    background: var(--primary); color: var(--primary-fg); font-weight: 800;
    display: flex; align-items: center; justify-content: center;
  }
  .scrub-wrap { position: relative; flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; }
  input[type="range"].scrubber { -webkit-appearance: none; appearance: none; background: transparent; cursor: pointer; }
  input[type="range"].scrubber::-webkit-slider-runnable-track { height: 6px; border-radius: 999px; background: rgba(148,163,184,0.32); }
  input[type="range"].scrubber::-webkit-slider-thumb {
    -webkit-appearance: none; appearance: none; width: 15px; height: 15px; border-radius: 999px;
    background: var(--primary); border: 2px solid #fff; margin-top: -4.5px; box-shadow: 0 1px 5px rgba(0,0,0,0.45);
  }
  .spd-btn, .mode-btn { padding: 3px 7px; }
  .tr-row2 { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
  .cam-strip { display: flex; align-items: center; gap: 5px; overflow-x: auto; max-width: 100%; scrollbar-width: none; }
  .cam-strip::-webkit-scrollbar { display: none; }
  .cam-btn, .light-btn, .chip-btn {
    flex-shrink: 0; padding: 3px 9px; border-radius: 5px;
    border: 1px solid var(--border); background: var(--bg); color: var(--muted);
  }
  .cam-btn.is-active, .light-btn.is-active, .chip-btn.is-active {
    border-color: var(--primary); background: var(--primary); color: var(--primary-fg); font-weight: 700;
  }
  .prov-strip { display: flex; align-items: center; gap: 6px; overflow-x: auto; scrollbar-width: none; font-size: 11px; }
  .prov-strip::-webkit-scrollbar { display: none; }
  .p-badge { padding: 2px 7px; border-radius: 4px; white-space: nowrap; border: 1px solid transparent; }
  .p-meas { background: rgba(16,185,129,0.14); color: #34d399; border-color: rgba(16,185,129,0.32); font-weight: 600; }
  .p-inf  { background: rgba(245,158,11,0.14); color: #fbbf24; border-color: rgba(245,158,11,0.32); }
  .p-proc { background: rgba(56,189,248,0.14); color: #38bdf8; border-color: rgba(56,189,248,0.32); }
</style>
</head>
<body>
  <header>
    <div class="h-left">
      <a class="back-link" href="./" title="Back to FIELD 3D Gallery">← Gallery</a>
      <div class="brand">
        <span class="dot-live"></span>
        <span>FIELD</span>
        <span class="muted" style="font-weight:400;">${brandSub}</span>
      </div>
      ${matchBadgeHtml}
      <div id="calloutPill"><span class="muted">Live PBR Scene</span></div>
    </div>
    <div class="h-right">
      <div class="seg" role="group" aria-label="Render mode">
        <button data-rmode="0" class="rmode-btn is-active">Broadcast PBR</button>
        <button data-rmode="2" class="rmode-btn">Split A/B</button>
        <button data-rmode="1" class="rmode-btn">Flat Baseline</button>
      </div>
      ${enableGameGraph ? '<div class="seg" role="group" aria-label="View dimension"><button data-view="2d" class="view-btn">2D</button><button data-view="3d" class="view-btn is-active">3D</button></div><button id="toggleLayers" title="Layers &amp; quality (press H to hide HUD)">⚙</button>' : ''}
      ${enableRelayContext ? '<button id="toggleContext" title="Fetch relay editorial &amp; archive context (/context/game/{id})">Context</button>' : ''}
      <button id="toggleInspector">PBR Controls</button>
      <span id="fpsBadge" class="mono">-- fps</span>
    </div>
  </header>

  <main>
    <canvas id="gl"></canvas>
    <div id="labelsLayer"></div>
    <div id="wipeOverlay" class="hidden">
      <div id="wipeLine" class="wipe-line" style="left:50%">
        <div id="wipeHandle" class="wipe-handle" title="Drag to compare Flat Baseline vs Broadcast PBR">◀▶</div>
      </div>
      <div class="wipe-badge" style="left:12px; background:rgba(15,23,42,0.76); color:#cbd5e1; border:1px solid rgba(148,163,184,0.35);">
        Flat Baseline · No IBL / No Shadows
      </div>
      <div class="wipe-badge" style="right:12px; background:rgba(15,23,42,0.82); color:#38bdf8; border:1px solid rgba(56,189,248,0.45);">
        Broadcast PBR · Skinned + Crowd + DoF + ACES
      </div>
    </div>
    <div id="bannerTop" style="opacity:0;"><div id="bannerPill" class="banner-pill"></div></div>
    <div id="playFade"></div>
    <div id="transCard">
      <div id="transKicker" class="trans-kicker"></div>
      <div id="transTitle" class="trans-title"></div>
      <div id="transSub" class="trans-sub"></div>
    </div>
    <div id="playProgress"></div>
    <div id="telemetryHud" class="mono">
      <span id="hudPrimary" class="hud-pill">--</span>
      <span id="hudSecondary" class="hud-pill hud-pill-blue">--</span>
    </div>
    <aside id="inspectorDrawer" class="hidden">
      <div class="ins-head">
        <span>Broadcast PBR Controls</span>
        <button id="closeInspector" style="padding:2px 6px;">✕</button>
      </div>
      <div class="ins-row">
        <div class="ins-lbl"><span class="muted">${wetnessLabel}</span><span id="valWetness" class="mono">${defaultWetness}%</span></div>
        <input id="slWetness" type="range" min="0" max="100" value="${defaultWetness}" />
      </div>
      <div class="ins-row">
        <div class="ins-lbl"><span class="muted">HDR Bloom</span><span id="valBloom" class="mono">${defaultBloom}%</span></div>
        <input id="slBloom" type="range" min="0" max="100" value="${defaultBloom}" />
      </div>
      <div class="ins-row">
        <div class="ins-lbl"><span class="muted">Exposure (EV)</span><span id="valExposure" class="mono">${(defaultExposure/100).toFixed(2)}</span></div>
        <input id="slExposure" type="range" min="65" max="165" value="${defaultExposure}" />
      </div>
      <div class="ins-row">
        <div class="ins-lbl"><span class="muted">Telephoto Depth-of-Field</span><span id="valDof" class="mono">${defaultDof}%</span></div>
        <input id="slDof" type="range" min="0" max="100" value="${defaultDof}" />
      </div>
      ${inspectorExtraHtml}
      <div class="ins-sec">
        <label class="ins-chk"><span class="muted">Camera Depth-of-Field (Bokeh)</span><input id="chkDof" type="checkbox" checked /></label>
        <label class="ins-chk"><span class="muted">PCF Soft Shadows (2048px)</span><input id="chkShadows" type="checkbox" checked /></label>
        <label class="ins-chk"><span class="muted">3D Callout Labels</span><input id="chkLabels" type="checkbox" checked /></label>
      </div>
      <div class="ins-sec muted" style="font-size:11px;line-height:1.35;">
        Drag canvas to orbit · Scroll/pinch to zoom · Space to play/pause
      </div>
    </aside>
    ${enableRelayContext ? `<aside id="contextDrawer" class="hidden" aria-label="Game editorial and archive context">
      <div class="ins-head">
        <span>Relay Context Graph</span>
        <div style="display:flex;align-items:center;gap:4px;">
          <button id="refreshContext" class="ctx-btn" title="Refresh /context/game/{id}">↻</button>
          <button id="closeContext" style="padding:2px 6px;">✕</button>
        </div>
      </div>
      <div id="contextMeta" class="ctx-meta mono"></div>
      <div id="contextBody" style="display:flex;flex-direction:column;gap:8px;"><div class="ctx-empty">Open to load relay <code>/context/game/{id}</code> briefs, odds movement, drama summary, and series context where available.</div></div>
    </aside>` : ''}
    ${enableGameGraph ? `<aside id="layersDrawer" class="hidden" aria-label="Layers and quality settings">
      <div class="ins-head">
        <span>Layers &amp; Quality</span>
        <button id="closeLayers" style="padding:2px 6px;">✕</button>
      </div>
      <div class="ins-sec" style="border-top:none;padding-top:0;">
        <label class="ins-chk"><span class="muted">GameGraph Sparkline</span><input id="lyrGraph" type="checkbox" checked /></label>
        <label class="ins-chk"><span class="muted">Ball / Puck Trail</span><input id="lyrTrail" type="checkbox" checked /></label>
        <label class="ins-chk"><span class="muted">Pressure / Zone Map</span><input id="lyrPressure" type="checkbox" /></label>
        <label class="ins-chk"><span class="muted">3D Player Labels</span><input id="lyrLabels" type="checkbox" checked /></label>
        <label class="ins-chk"><span class="muted">Telemetry HUD</span><input id="lyrHud" type="checkbox" checked /></label>
        <label class="ins-chk"><span class="muted">Scoreboard</span><input id="lyrScore" type="checkbox" checked /></label>
      </div>
      <div class="ins-sec">
        <div class="muted" style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.06em;">Render Quality</div>
        <div class="seg" style="justify-content:space-between;">
          <button data-q="low" class="q-btn" style="flex:1;">Low</button>
          <button data-q="med" class="q-btn" style="flex:1;">Med</button>
          <button data-q="high" class="q-btn is-active" style="flex:1;">High</button>
        </div>
      </div>
      <div class="ins-sec muted" style="display:block;font-size:11px;line-height:1.4;">
        Press <strong style="color:var(--fg);">H</strong> to hide all HUD · Click any point on the GameGraph to jump
      </div>
    </aside>
    <button id="cinemaHint" title="Press H or click to show controls">Show HUD (H)</button>` : ''}
    <div id="errBox" class="hidden mono"></div>
  </main>

  <footer>
    ${enableGameGraph ? `<div id="gameGraphStrip">
      <div class="gg-stats mono">
        <div id="ggStatLeft" class="gg-side"></div>
        <div id="ggStatRight" class="gg-side"></div>
      </div>
      <div class="gg-canvas-wrap">
        <canvas id="ggCanvas"></canvas>
        <div id="ggTooltip" class="mono"></div>
      </div>
    </div>` : ''}
    <div class="tr-row1">
      <button id="btnPlay" title="Play / Pause (Space)">❚❚</button>
      <div class="scrub-wrap">
        <input id="scrubber" type="range" min="0" max="1000" value="0" class="scrubber" />
      </div>
      ${extraFooterHtml}
    </div>
    <div class="tr-row2">
      <div class="cam-strip">
        <span class="muted">Cam:</span>
        ${camButtonsHtml}
        <span style="color:var(--border);margin:0 2px;">|</span>
        <span class="muted">Light:</span>
        <button data-light="night" class="light-btn is-active">Night</button>
        <button data-light="dusk" class="light-btn">Dusk</button>
        <button data-light="day" class="light-btn">Daylight</button>
      </div>
      <div class="prov-strip">${provenanceHtml}</div>
    </div>
  </footer>

<script>
(function () {
  'use strict';
  const DATA = ${dataJson};
  const errBox = document.getElementById('errBox');
  function showErr(m) { errBox.textContent = String(m); errBox.classList.remove('hidden'); }
  window.addEventListener('error', (e) => showErr('Runtime error: ' + (e.message || e.error)));

  // ---- Linear Algebra ----
  const M4 = {
    create: () => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]),
    identity(o) { o.fill(0); o[0]=o[5]=o[10]=o[15]=1; return o; },
    multiply(o, a, b) {
      const a00=a[0],a01=a[1],a02=a[2],a03=a[3], a10=a[4],a11=a[5],a12=a[6],a13=a[7],
            a20=a[8],a21=a[9],a22=a[10],a23=a[11], a30=a[12],a31=a[13],a32=a[14],a33=a[15];
      for (let i = 0; i < 4; i++) {
        const b0=b[i*4], b1=b[i*4+1], b2=b[i*4+2], b3=b[i*4+3];
        o[i*4]   = b0*a00 + b1*a10 + b2*a20 + b3*a30;
        o[i*4+1] = b0*a01 + b1*a11 + b2*a21 + b3*a31;
        o[i*4+2] = b0*a02 + b1*a12 + b2*a22 + b3*a32;
        o[i*4+3] = b0*a03 + b1*a13 + b2*a23 + b3*a33;
      }
      return o;
    },
    perspective(o, fovy, aspect, near, far) {
      const f = 1.0 / Math.tan(fovy * 0.5);
      o.fill(0);
      o[0] = f / aspect; o[5] = f;
      o[10] = (far + near) / (near - far); o[11] = -1;
      o[14] = (2 * far * near) / (near - far);
      return o;
    },
    ortho(o, l, r, b, t, n, f) {
      o.fill(0);
      o[0] = 2/(r-l); o[5] = 2/(t-b); o[10] = -2/(f-n);
      o[12] = -(r+l)/(r-l); o[13] = -(t+b)/(t-b); o[14] = -(f+n)/(f-n); o[15] = 1;
      return o;
    },
    lookAt(o, eye, ctr, up) {
      let zx=eye[0]-ctr[0], zy=eye[1]-ctr[1], zz=eye[2]-ctr[2];
      let rl=1/(Math.hypot(zx,zy,zz)||1); zx*=rl; zy*=rl; zz*=rl;
      let xx=up[1]*zz-up[2]*zy, xy=up[2]*zx-up[0]*zz, xz=up[0]*zy-up[1]*zx;
      rl=1/(Math.hypot(xx,xy,xz)||1); xx*=rl; xy*=rl; xz*=rl;
      let yx=zy*xz-zz*xy, yy=zz*xx-zx*xz, yz=zx*xy-zy*xx;
      o[0]=xx; o[1]=yx; o[2]=zx; o[3]=0;
      o[4]=xy; o[5]=yy; o[6]=zy; o[7]=0;
      o[8]=xz; o[9]=yz; o[10]=zz; o[11]=0;
      o[12]=-(xx*eye[0]+xy*eye[1]+xz*eye[2]);
      o[13]=-(yx*eye[0]+yy*eye[1]+yz*eye[2]);
      o[14]=-(zx*eye[0]+zy*eye[1]+zz*eye[2]);
      o[15]=1;
      return o;
    },
    trs(o, tx, ty, tz, rx, ry, rz, sx, sy, sz) {
      const cy=Math.cos(ry), sy_=Math.sin(ry), cx=Math.cos(rx), sx_=Math.sin(rx), cz=Math.cos(rz), sz_=Math.sin(rz);
      const r00 = cy*cz + sy_*sx_*sz_, r01 = -cy*sz_ + sy_*sx_*cz, r02 = sy_*cx;
      const r10 = cx*sz_,              r11 = cx*cz,                r12 = -sx_;
      const r20 = -sy_*cz + cy*sx_*sz_,r21 = sy_*sz_ + cy*sx_*cz,  r22 = cy*cx;
      o[0]=r00*sx; o[1]=r10*sx; o[2]=r20*sx; o[3]=0;
      o[4]=r01*sy; o[5]=r11*sy; o[6]=r21*sy; o[7]=0;
      o[8]=r02*sz; o[9]=r12*sz; o[10]=r22*sz; o[11]=0;
      o[12]=tx;    o[13]=ty;    o[14]=tz;    o[15]=1;
      return o;
    },
    mulPoint(m, x, y, z) {
      const cx = m[0]*x + m[4]*y + m[8]*z + m[12];
      const cy = m[1]*x + m[5]*y + m[9]*z + m[13];
      const cw = m[3]*x + m[7]*y + m[11]*z + m[15];
      return { cx, cy, cw };
    }
  };

  function mulberry32(a) {
    return function() {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // ---- WebGL2 Broadcast PBR Engine ----
  const canvas = document.getElementById('gl');
  let gl = null;
  try {
    gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: true, stencil: false })
      || canvas.getContext('webgl2');
  } catch (_) { gl = null; }
  if (!gl) {
    showErr('WebGL2 is required for GPU Broadcast PBR. Open this HTTPS link in Safari, Chrome, or Edge.');
    return;
  }

  const hasHalfFloat = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  const anisoExt = gl.getExtension('EXT_texture_filter_anisotropic');
  const maxAniso = anisoExt ? Math.min(8, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1;

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error('Shader error: ' + gl.getShaderInfoLog(sh));
    return sh;
  }
  function createProgram(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link error: ' + gl.getProgramInfoLog(p));
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(p, i).name.replace(/\\[0\\]$/, '');
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }

  const SHADOW_VS = \`#version 300 es
  precision highp float;
  layout(location=0) in vec3 aPos;
  uniform mat4 uLightVP;
  uniform mat4 uModel;
  void main() { gl_Position = uLightVP * uModel * vec4(aPos, 1.0); }\`;
  const SKIN_SHADOW_VS = \`#version 300 es
  precision highp float;
  layout(location=0) in vec3 aPos;
  layout(location=3) in vec4 aJoints;
  layout(location=4) in vec4 aWeights;
  uniform mat4 uLightVP;
  uniform mat4 uModel;
  uniform mat4 uBones[16];
  void main() {
    mat4 sm = aWeights.x * uBones[int(aJoints.x + 0.5)]
            + aWeights.y * uBones[int(aJoints.y + 0.5)]
            + aWeights.z * uBones[int(aJoints.z + 0.5)]
            + aWeights.w * uBones[int(aJoints.w + 0.5)];
    gl_Position = uLightVP * uModel * sm * vec4(aPos, 1.0);
  }\`;
  const SHADOW_FS = \`#version 300 es
  precision mediump float;
  out vec4 o;
  void main() { o = vec4(1.0); }\`;

  const PBR_VS = \`#version 300 es
  precision highp float;
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec3 aNorm;
  layout(location=2) in vec2 aUV;
  uniform mat4 uVP;
  uniform mat4 uModel;
  uniform mat4 uLightVP;
  out vec3 vWorldPos;
  out vec3 vNormal;
  out vec2 vUV;
  out vec4 vShadowPos;
  flat out int vRegion;
  void main() {
    vec4 wp = uModel * vec4(aPos, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(transpose(inverse(mat3(uModel))) * aNorm);
    vUV = aUV;
    vShadowPos = uLightVP * wp;
    vRegion = -1;
    gl_Position = uVP * wp;
  }\`;

  const SKIN_PBR_VS = \`#version 300 es
  precision highp float;
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec3 aNorm;
  layout(location=2) in vec2 aUV;
  layout(location=3) in vec4 aJoints;
  layout(location=4) in vec4 aWeights;
  layout(location=5) in float aRegion;
  uniform mat4 uVP;
  uniform mat4 uModel;
  uniform mat4 uLightVP;
  uniform mat4 uBones[16];
  out vec3 vWorldPos;
  out vec3 vNormal;
  out vec2 vUV;
  out vec4 vShadowPos;
  flat out int vRegion;
  void main() {
    mat4 sm = aWeights.x * uBones[int(aJoints.x + 0.5)]
            + aWeights.y * uBones[int(aJoints.y + 0.5)]
            + aWeights.z * uBones[int(aJoints.z + 0.5)]
            + aWeights.w * uBones[int(aJoints.w + 0.5)];
    vec4 lp = sm * vec4(aPos, 1.0);
    vec4 wp = uModel * lp;
    mat3 nm = mat3(uModel) * mat3(sm);
    vWorldPos = wp.xyz;
    vNormal = normalize(nm * aNorm);
    vUV = aUV;
    vShadowPos = uLightVP * wp;
    vRegion = int(aRegion + 0.5);
    gl_Position = uVP * wp;
  }\`;

  const PBR_FS = \`#version 300 es
  precision highp float;
  in vec3 vWorldPos;
  in vec3 vNormal;
  in vec2 vUV;
  in vec4 vShadowPos;
  flat in int vRegion;

  uniform vec3 uCamPos;
  uniform vec3 uAlbedo;
  uniform float uRoughness;
  uniform float uMetallic;
  uniform vec3 uEmissive;
  uniform float uAlpha;
  uniform int uMatType; // 0=solid PBR, 1=textured surface PBR, 2=textured sign, 3=net grid, 4=animated stadium crowd
  uniform float uWetness;
  uniform float uShadowsOn;
  uniform vec2 uResolution;
  uniform int uRenderMode;
  uniform float uSplitX;
  uniform float uTime;
  uniform float uExcitement;

  // Stadium Crowd Uniforms (matType == 4)
  uniform vec3 uCrowdColA;
  uniform vec3 uCrowdColB;
  uniform vec2 uCrowdGrid;

  // Skinned Athlete Multi-Region Palette Uniforms (vRegion >= 0)
  uniform vec3 uKitSkin;
  uniform vec3 uKitJersey;
  uniform vec3 uKitAccent;
  uniform vec3 uKitPants;
  uniform vec3 uKitSocks;
  uniform vec3 uKitShoe;
  uniform vec3 uKitHair;
  uniform float uSleeves;

  uniform vec3 uSkyZenith;
  uniform vec3 uSkyHorizon;
  uniform vec3 uGroundBounce;
  uniform vec3 uKeyDir;
  uniform vec3 uKeyColor;
  uniform vec3 uFloodColor;
  uniform float uFloodInt;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform vec3 uTowers[4];
  uniform vec3 uBallPos;
  uniform float uBallShadowOn;

  uniform sampler2D uTexAlbedo;
  uniform sampler2D uTexNormal;
  uniform sampler2D uShadowMap;

  out vec4 fragColor;
  const float PI = 3.14159265359;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float D_GGX(float NdotH, float r) {
    float a = r * r; float a2 = a * a;
    float d = NdotH * NdotH * (a2 - 1.0) + 1.0;
    return a2 / max(PI * d * d, 0.0001);
  }
  float G_Schlick(float NdotV, float r) {
    float k = (r + 1.0); k = k * k * 0.125;
    return NdotV / max(NdotV * (1.0 - k) + k, 0.0001);
  }
  float G_Smith(float NdotV, float NdotL, float r) { return G_Schlick(NdotV, r) * G_Schlick(NdotL, r); }
  vec3 F_Schlick(float c, vec3 F0) { return F0 + (1.0 - F0) * pow(clamp(1.0 - c, 0.0, 1.0), 5.0); }
  vec3 F_SchlickR(float c, vec3 F0, float r) { return F0 + (max(vec3(1.0 - r), F0) - F0) * pow(clamp(1.0 - c, 0.0, 1.0), 5.0); }

  vec3 sampleIBL(vec3 dir, float rough) {
    float y = clamp(dir.y, -1.0, 1.0);
    vec3 sky = mix(uSkyHorizon, uSkyZenith, pow(max(y, 0.0), 0.55));
    vec3 env = mix(uGroundBounce, sky, smoothstep(-0.18, 0.14, y));
    float specExp = mix(130.0, 8.0, rough * rough);
    float gain = mix(2.2, 0.08, rough);
    for (int i = 0; i < 4; i++) {
      vec3 td = normalize(uTowers[i] - vWorldPos);
      env += uFloodColor * (pow(max(dot(dir, td), 0.0), specExp) * gain * uFloodInt);
    }
    return env;
  }

  float sampleShadow(vec4 sp, vec3 N, vec3 L) {
    if (uShadowsOn < 0.5) return 1.0;
    vec3 proj = sp.xyz / sp.w * 0.5 + 0.5;
    if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.999) return 1.0;
    float bias = max(0.002 * (1.0 - dot(N, L)), 0.0006);
    vec2 txl = vec2(1.0 / 2048.0);
    float s = 0.0;
    const vec2 offs[9] = vec2[9](
      vec2(-1.0,-1.0), vec2(0.0,-1.2), vec2(1.0,-1.0),
      vec2(-1.2, 0.0), vec2(0.0, 0.0), vec2(1.2, 0.0),
      vec2(-1.0, 1.0), vec2(0.0, 1.2), vec2(1.0, 1.0)
    );
    for (int i = 0; i < 9; i++) {
      float d = texture(uShadowMap, proj.xy + offs[i] * txl * 1.4).r;
      s += (proj.z - bias <= d) ? 1.0 : 0.0;
    }
    return s / 9.0;
  }

  vec3 evalLight(vec3 N, vec3 V, vec3 L, vec3 rad, vec3 alb, float r, float m, vec3 F0) {
    float NdotL = max(dot(N, L), 0.0);
    if (NdotL <= 0.0) return vec3(0.0);
    float NdotV = max(dot(N, V), 0.001);
    vec3 H = normalize(V + L);
    float D = D_GGX(max(dot(N, H), 0.0), r);
    float G = G_Smith(NdotV, NdotL, r);
    vec3  F = F_Schlick(max(dot(H, V), 0.0), F0);
    vec3 spec = (D * G * F) / max(4.0 * NdotV * NdotL, 0.001);
    vec3 kD = (vec3(1.0) - F) * (1.0 - m);
    return (kD * alb / PI + spec) * rad * NdotL;
  }

  void main() {
    float sx = gl_FragCoord.x / max(uResolution.x, 1.0);
    bool isFlat = (uRenderMode == 1) || (uRenderMode == 2 && sx < uSplitX);

    vec3 N = normalize(vNormal);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(uCamPos - vWorldPos);

    vec3 albedo = isFlat ? uAlbedo : pow(max(uAlbedo, vec3(0.0)), vec3(2.2));
    float rough = uRoughness;
    float metal = uMetallic;
    vec3 emissive = uEmissive;
    float ao = 1.0;
    float clothSheen = 0.0;
    float skinSSS = 0.0;

    // Skinned Organic Athlete Per-Region PBR Material (0=skin, 1=jersey, 2=accent, 3=pants, 4=socks, 5=shoe, 6=hair, 7=sleeve)
    if (vRegion >= 0) {
      vec3 baseSrgb = uKitSkin;
      if (vRegion == 0) { baseSrgb = uKitSkin; rough = 0.48; metal = 0.0; skinSSS = 1.0; }
      else if (vRegion == 1) { baseSrgb = uKitJersey; rough = 0.66; metal = 0.02; clothSheen = 0.28; }
      else if (vRegion == 2) { baseSrgb = uKitAccent; rough = 0.54; metal = 0.06; clothSheen = 0.22; }
      else if (vRegion == 3) { baseSrgb = uKitPants; rough = 0.72; metal = 0.02; clothSheen = 0.20; }
      else if (vRegion == 4) { baseSrgb = uKitSocks; rough = 0.74; metal = 0.02; clothSheen = 0.18; }
      else if (vRegion == 5) { baseSrgb = uKitShoe; rough = 0.24; metal = 0.22; }
      else if (vRegion == 6) { baseSrgb = uKitHair; rough = 0.62; metal = 0.04; }
      else if (vRegion == 7) {
        if (uSleeves > 0.5) { baseSrgb = uKitJersey; rough = 0.66; clothSheen = 0.26; }
        else { baseSrgb = uKitSkin; rough = 0.48; skinSSS = 1.0; }
      }
      // Subtle cloth weave / jersey seam variation
      float micro = sin(vUV.y * 90.0) * 0.025 + cos(vUV.x * 60.0) * 0.015;
      baseSrgb = clamp(baseSrgb + micro * clothSheen, 0.0, 1.0);
      albedo = isFlat ? baseSrgb : pow(max(baseSrgb, vec3(0.0)), vec3(2.2));
    } else if (uMatType == 1) {
      vec4 tA = texture(uTexAlbedo, vUV);
      vec4 tN = texture(uTexNormal, vUV);
      if (isFlat) {
        albedo = mix(tA.rgb * 0.88, vec3(0.92), tN.b * 0.85);
      } else {
        albedo = pow(tA.rgb, vec3(2.2));
        float lineMask = tN.b;
        float roughMap = tN.a;
        vec2 nXY = (tN.rg * 2.0 - 1.0) * 0.16;
        N = normalize(vec3(nXY.x, 1.0, nXY.y));
        float surfR = mix(rough, max(0.10, rough * 0.28), uWetness) + roughMap * 0.14;
        rough = mix(clamp(surfR, 0.09, 0.94), max(0.35, rough), lineMask);
        albedo *= mix(1.0, 0.88, uWetness * (1.0 - lineMask));
        if (uBallShadowOn > 0.5) {
          vec2 bd = vWorldPos.xz - uBallPos.xz;
          float bRad = 0.25 + max(uBallPos.y, 0.0) * 0.12;
          float bFade = clamp(0.70 - max(uBallPos.y, 0.0) * 0.05, 0.15, 0.72);
          ao *= mix(1.0 - bFade, 1.0, smoothstep(0.015, bRad * bRad, dot(bd, bd)));
        }
      }
    } else if (uMatType == 2) {
      vec4 tA = texture(uTexAlbedo, vUV);
      albedo = isFlat ? tA.rgb : pow(tA.rgb, vec3(2.2));
    } else if (uMatType == 3) {
      vec2 grid = abs(fract(vUV * vec2(30.0, 12.0) - 0.5) - 0.5);
      float line = 1.0 - smoothstep(0.024, 0.058, min(grid.x, grid.y));
      if (line < 0.14) discard;
      albedo = isFlat ? uAlbedo : pow(max(uAlbedo, vec3(0.0)), vec3(2.2));
      rough = 0.68;
      emissive = vec3(0.03) * uFloodInt;
    } else if (uMatType == 4) {
      // Animated Procedural 3D Stadium Crowd (Stepped Tiers + Concrete Aisles + Team Fans + Camera Flashes)
      if (!isFlat) {
        vec2 grid = max(uCrowdGrid, vec2(80.0, 16.0));
        vec2 crowdUV = vec2(vUV.x, 1.0 - vUV.y);
        vec2 cell = floor(crowdUV * grid);
        vec2 f = fract(crowdUV * grid);
        float isAisle = step(mod(cell.x, 26.0), 1.4);
        float isWalk  = step(mod(cell.y, 13.0), 0.7);
        float h1 = hash21(cell);
        float h2 = hash21(cell + vec2(17.3, 9.1));
        float h3 = hash21(cell + vec2(41.7, 23.4));
        // Concrete tier riser / aisle
        vec3 baseCrowd = vec3(0.075, 0.085, 0.105);
        if (isAisle > 0.5 || isWalk > 0.5) {
          float stepShade = 0.75 + 0.25 * smoothstep(0.15, 0.5, f.y);
          baseCrowd = vec3(0.16, 0.18, 0.21) * stepShade;
          ao = 0.85;
        } else {
          // Tiered row depth shadow
          float rowAO = mix(0.45, 1.0, smoothstep(0.0, 0.45, f.y));
          // Animated fan bobbing & standing cheer wave on excitement!
          float wave = sin(uTime * (2.4 + h2 * 2.2) + cell.x * 0.35 + cell.y * 0.7) * (0.045 + 0.11 * uExcitement);
          float rise = uExcitement * (0.08 + 0.07 * h3);
          vec2 p = vec2(f.x - 0.5, f.y - 0.5 - wave - rise);
          float occupied = step(0.11, h1);
          // Fan torso & shoulders silhouette
          float torso = smoothstep(0.38, 0.22, length(vec2(p.x * 1.15, (p.y + 0.18) * 1.35)));
          // Fan head silhouette
          float head  = smoothstep(0.19, 0.11, length(vec2(p.x * 1.25, (p.y - 0.16) * 1.25)));
          // Raised cheering arms when excitement surges (natural subset of fans waving!)
          float armsUp = uExcitement * smoothstep(0.11, 0.04, abs(abs(p.x) - 0.27)) * step(-0.04, p.y) * step(p.y, 0.30) * step(0.58, h2);

          // Authentic spectator wardrobe distribution (home team, secondary/away, dark jackets, light shirts)
          vec3 fanShirt = (h2 < 0.40) ? uCrowdColA
                        : (h2 < 0.62) ? uCrowdColB
                        : (h2 < 0.82) ? vec3(0.14, 0.16, 0.22) + vec3(0.08 * h3)
                        : vec3(0.76, 0.79, 0.84) * (0.75 + 0.25 * h3);
          vec3 fanSkin = mix(vec3(0.36, 0.22, 0.15), vec3(0.84, 0.65, 0.52), h3);
          vec3 seatBack = mix(vec3(0.09, 0.11, 0.16), uCrowdColA * 0.25, 0.35);

          vec3 c = seatBack;
          if (occupied > 0.5) {
            c = mix(c, fanShirt, max(torso, armsUp * 0.85));
            c = mix(c, fanSkin, head);
          }
          // Subtle upper-deck roof shadow gradient
          float deckFade = mix(0.72, 1.10, clamp(1.0 - crowdUV.y * 0.48, 0.0, 1.0));
          baseCrowd = c * rowAO * deckFade;
          ao = rowAO;

          // Stadium Camera Flashes (short HDR burst -> blooms into bokeh!)
          float flashSlot = floor(uTime * 5.0 + h1 * 97.0);
          float flashRnd = hash21(cell + vec2(flashSlot * 13.7, flashSlot * 7.3));
          float flashThresh = mix(0.9988, 0.9945, uExcitement);
          if (flashRnd > flashThresh && length(p) < 0.22) {
            emissive += vec3(5.5, 5.8, 6.5);
          }
        }
        albedo = pow(max(baseCrowd, vec3(0.0)), vec3(2.2));
        rough = 0.82;
        // Subtle ambient stadium spill light so night crowds stay richly legible
        emissive += albedo * (0.28 + 0.14 * uFloodInt);
      }
    }

    if (isFlat) {
      vec3 L = normalize(vec3(0.4, 0.85, 0.35));
      vec3 lin = albedo * (0.45 + 0.55 * max(dot(N, L), 0.0)) + emissive * 0.45;
      fragColor = vec4(clamp(lin, 0.0, 1.0), uAlpha);
      return;
    }

    vec3 F0 = mix(vec3(0.04), albedo, metal);
    float shad = sampleShadow(vShadowPos, N, normalize(uKeyDir));
    vec3 keyL = normalize(uKeyDir);
    vec3 Lo = evalLight(N, V, keyL, uKeyColor, albedo, rough, metal, F0) * mix(0.28, 1.0, shad);

    // Warm Subsurface Scattering approximation on organic athlete skin
    if (skinSSS > 0.5) {
      float wrapL = max((dot(N, keyL) + 0.38) / 1.38, 0.0);
      Lo += albedo * vec3(1.15, 0.62, 0.45) * uKeyColor * (wrapL * 0.16 * mix(0.4, 1.0, shad));
    }

    for (int i = 0; i < 4; i++) {
      vec3 toL = uTowers[i] - vWorldPos;
      float dist = length(toL);
      float atten = 900.0 / (dist * dist + 620.0);
      Lo += evalLight(N, V, toL / max(dist, 0.001), uFloodColor * (uFloodInt * atten), albedo, rough, metal, F0);
    }

    float NdotV = max(dot(N, V), 0.001);
    vec3 R = reflect(-V, N);
    vec3 F_ibl = F_SchlickR(NdotV, F0, rough);
    vec3 kD = (vec3(1.0) - F_ibl) * (1.0 - metal);
    vec3 ambient = kD * sampleIBL(N, 0.94) * albedo * 0.55 + sampleIBL(R, rough) * F_ibl * mix(0.82, 0.14, rough);

    // Athletic fabric Fresnel rim sheen on skinned jerseys & shorts
    if (clothSheen > 0.01) {
      float rim = pow(1.0 - NdotV, 3.6);
      ambient += (albedo * 0.65 + vec3(0.12)) * uFloodColor * (rim * clothSheen * (0.35 + 0.45 * uFloodInt));
    }

    vec3 color = (ambient * ao) + Lo * mix(0.65, 1.0, ao) + emissive;
    float camDist = length(uCamPos - vWorldPos);
    float fog = 1.0 - exp(-camDist * uFogDensity);
    color = mix(color, uFogColor, clamp(fog, 0.0, 0.62));
    fragColor = vec4(color, uAlpha);
  }\`;

  const FULL_VS = \`#version 300 es
  precision highp float;
  out vec2 vUV;
  void main() {
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    vUV = p;
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  }\`;
  const BLOOM_EX_FS = \`#version 300 es
  precision highp float;
  in vec2 vUV; uniform sampler2D uTex; out vec4 o;
  void main() {
    vec3 c = texture(uTex, vUV).rgb;
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    o = vec4(c * smoothstep(0.85, 1.75, l), 1.0);
  }\`;
  const BLUR_FS = \`#version 300 es
  precision highp float;
  in vec2 vUV; uniform sampler2D uTex; uniform vec2 uDir; out vec4 o;
  void main() {
    vec3 s = texture(uTex, vUV).rgb * 0.227027;
    s += texture(uTex, vUV + uDir * 1.3846).rgb * 0.316216;
    s += texture(uTex, vUV - uDir * 1.3846).rgb * 0.316216;
    s += texture(uTex, vUV + uDir * 3.2307).rgb * 0.070270;
    s += texture(uTex, vUV - uDir * 3.2307).rgb * 0.070270;
    o = vec4(s, 1.0);
  }\`;
  const COMP_FS = \`#version 300 es
  precision highp float;
  in vec2 vUV;
  uniform sampler2D uScene; uniform sampler2D uBloom; uniform sampler2D uDepth;
  uniform float uExposure; uniform float uBloomAmt;
  uniform int uRenderMode; uniform float uSplitX;
  uniform vec2 uTexelSize;
  uniform float uNear; uniform float uFar;
  uniform float uFocusDist; uniform float uDofAmt;
  out vec4 o;

  vec3 aces(vec3 x) { return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
  float linDepth(float d) {
    float z = d * 2.0 - 1.0;
    return (2.0 * uNear * uFar) / max(uFar + uNear - z * (uFar - uNear), 0.0001);
  }
  float calcCoC(float zLin) {
    // Physical focal dead-zone (±16% around uFocusDist stays 100% tack-sharp!)
    float rel = abs(zLin - uFocusDist) / max(uFocusDist, 2.0);
    float raw = smoothstep(0.16, 1.15, rel);
    return clamp(raw * uDofAmt, 0.0, 1.0);
  }

  void main() {
    bool isFlat = (uRenderMode == 1) || (uRenderMode == 2 && vUV.x < uSplitX);
    vec3 col = texture(uScene, vUV).rgb;
    if (isFlat) { o = vec4(col, 1.0); return; }

    // Broadcast Telephoto Camera Depth-of-Field (16-tap Golden-Angle Vogel Disk Bokeh)
    if (uDofAmt > 0.01) {
      float zCenter = linDepth(texture(uDepth, vUV).r);
      float coc = calcCoC(zCenter);
      if (coc > 0.025) {
        float maxRadPx = coc * (7.5 * uDofAmt);
        vec3 acc = col;
        float wSum = 1.0;
        const float GOLDEN = 2.39996323;
        for (int i = 1; i <= 16; i++) {
          float fi = float(i);
          float r = sqrt(fi / 16.0) * maxRadPx;
          float ang = fi * GOLDEN;
          vec2 suv = clamp(vUV + vec2(cos(ang), sin(ang)) * r * uTexelSize, vec2(0.001), vec2(0.999));
          float zTap = linDepth(texture(uDepth, suv).r);
          float tapCoc = calcCoC(zTap);
          // Prevent sharp foreground silhouettes from bleeding into blurred background
          float w = (zTap >= zCenter - 1.2) ? 1.0 : smoothstep(0.05, 0.45, tapCoc);
          // Slight bokeh highlight weight boost so floodlights & crowd flashes form creamy discs
          vec3 tapCol = texture(uScene, suv).rgb;
          float lumBoost = 1.0 + 0.35 * smoothstep(0.9, 2.2, max(tapCol.r, max(tapCol.g, tapCol.b)));
          float wt = w * lumBoost;
          acc += tapCol * wt;
          wSum += wt;
        }
        col = acc / max(wSum, 0.001);
      }
    }

    col += texture(uBloom, vUV).rgb * (uBloomAmt * 0.72);
    col = aces(col * uExposure);
    vec2 d = vUV - 0.5;
    col *= clamp(1.0 - dot(d, d) * 0.38, 0.74, 1.0);
    o = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), 1.0);
  }\`;

  const progShadow     = createProgram(SHADOW_VS, SHADOW_FS);
  const progSkinShadow = createProgram(SKIN_SHADOW_VS, SHADOW_FS);
  const progPbr        = createProgram(PBR_VS, PBR_FS);
  const progSkinPbr    = createProgram(SKIN_PBR_VS, PBR_FS);
  const progEx         = createProgram(FULL_VS, BLOOM_EX_FS);
  const progBlur       = createProgram(FULL_VS, BLUR_FS);
  const progComp       = createProgram(FULL_VS, COMP_FS);

  // ---- Geometry Builders (Outward CCW) ----
  function createMesh(pos, norm, uv, idx) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const bind = (loc, arr, sz) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, sz, gl.FLOAT, false, 0, 0);
    };
    bind(0, pos, 3); bind(1, norm, 3); bind(2, uv, 2);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    const use32 = (pos.length / 3) > 65000;
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, use32 ? new Uint32Array(idx) : new Uint16Array(idx), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count: idx.length, idxType: use32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
  }

  function makePlane(w, h) {
    const hw = w * 0.5, hh = h * 0.5;
    return createMesh([-hw,0,-hh, hw,0,-hh, hw,0,hh, -hw,0,hh], [0,1,0,0,1,0,0,1,0,0,1,0], [0,0,1,0,1,1,0,1], [0,2,1, 0,3,2]);
  }
  function makeBox(w=1, h=1, d=1, uvX=1, uvY=1) {
    const x=w*0.5, y=h*0.5, z=d*0.5;
    const faces = [
      [[ x,-y, z],[ x,-y,-z],[ x, y,-z],[ x, y, z], [ 1,0,0]],
      [[-x,-y,-z],[-x,-y, z],[-x, y, z],[-x, y,-z], [-1,0,0]],
      [[-x, y, z],[ x, y, z],[ x, y,-z],[-x, y,-z], [ 0,1,0]],
      [[-x,-y,-z],[ x,-y,-z],[ x,-y, z],[-x,-y, z], [ 0,-1,0]],
      [[-x,-y, z],[ x,-y, z],[ x, y, z],[-x, y, z], [ 0,0,1]],
      [[ x,-y,-z],[-x,-y,-z],[-x, y,-z],[ x, y,-z], [ 0,0,-1]],
    ];
    const p=[], n=[], uv=[], idx=[]; let v=0;
    for (const f of faces) {
      for (let i=0;i<4;i++) { p.push(...f[i]); n.push(...f[4]); }
      uv.push(0,uvY, uvX,uvY, uvX,0, 0,0);
      idx.push(v,v+1,v+2, v,v+2,v+3); v+=4;
    }
    return createMesh(p, n, uv, idx);
  }
  function makeCylinder(rTop, rBot, h, seg=14, openEnded=false) {
    const p=[], n=[], uv=[], idx=[]; const hh=h*0.5, slope=(rBot-rTop)/h;
    for (let i=0;i<=seg;i++) {
      const a=(i/seg)*Math.PI*2, ca=Math.cos(a), sa=Math.sin(a), nl=1/Math.hypot(ca,slope,sa);
      p.push(rTop*ca,hh,rTop*sa, rBot*ca,-hh,rBot*sa);
      n.push(ca*nl,slope*nl,sa*nl, ca*nl,slope*nl,sa*nl);
      uv.push(i/seg,0, i/seg,1);
    }
    for (let i=0;i<seg;i++) { const k=i*2; idx.push(k,k+2,k+1, k+2,k+3,k+1); }
    if (!openEnded) {
      const cap = (y, r, ny) => {
        const c = p.length/3; p.push(0,y,0); n.push(0,ny,0); uv.push(0.5,0.5);
        for (let i=0;i<=seg;i++) {
          const a=(i/seg)*Math.PI*2; p.push(r*Math.cos(a),y,r*Math.sin(a)); n.push(0,ny,0); uv.push(0.5,0.5);
        }
        for (let i=0;i<seg;i++) {
          if (ny>0) idx.push(c,c+1+i+1,c+1+i); else idx.push(c,c+1+i,c+1+i+1);
        }
      };
      if (rTop>0.001) cap(hh,rTop,1); if (rBot>0.001) cap(-hh,rBot,-1);
    }
    return createMesh(p, n, uv, idx);
  }
  function makeSphere(r=1, lat=12, lon=18) {
    const p=[], n=[], uv=[], idx=[];
    for (let y=0;y<=lat;y++) {
      const v=y/lat, phi=v*Math.PI, sp=Math.sin(phi), cp=Math.cos(phi);
      for (let x=0;x<=lon;x++) {
        const u=x/lon, th=u*Math.PI*2, nx=sp*Math.cos(th), ny=cp, nz=sp*Math.sin(th);
        p.push(r*nx,r*ny,r*nz); n.push(nx,ny,nz); uv.push(u,v);
      }
    }
    for (let y=0;y<lat;y++) for (let x=0;x<lon;x++) {
      const a=y*(lon+1)+x, b=a+lon+1;
      idx.push(a,a+1,b, b,a+1,b+1);
    }
    return createMesh(p, n, uv, idx);
  }
  // 3D Tube along array of [x,y,z] points with per-point radius (great for pitch/shot/pass/wind arcs!)
  function makeTube(pts, rFn, seg=8) {
    const p=[], n=[], uv=[], idx=[];
    const N = pts.length;
    for (let i=0;i<N;i++) {
      const prev = pts[Math.max(0,i-1)], next = pts[Math.min(N-1,i+1)], cur = pts[i];
      let tx=next[0]-prev[0], ty=next[1]-prev[1], tz=next[2]-prev[2];
      const tl=Math.hypot(tx,ty,tz)||1; tx/=tl; ty/=tl; tz/=tl;
      let ux=0, uy=1, uz=0;
      if (Math.abs(ty) > 0.92) { ux=1; uy=0; }
      let bx=ty*uz-tz*uy, by=tz*ux-tx*uz, bz=tx*uy-ty*ux;
      const bl=Math.hypot(bx,by,bz)||1; bx/=bl; by/=bl; bz/=bl;
      let nx=by*tz-bz*ty, ny=bz*tx-bx*tz, nz=bx*ty-by*tx;
      const r = typeof rFn === 'function' ? rFn(i/(N-1)) : rFn;
      for (let s=0;s<=seg;s++) {
        const a=(s/seg)*Math.PI*2, ca=Math.cos(a), sa=Math.sin(a);
        const dx=bx*ca+nx*sa, dy=by*ca+ny*sa, dz=bz*ca+nz*sa;
        p.push(cur[0]+dx*r, cur[1]+dy*r, cur[2]+dz*r);
        n.push(dx,dy,dz);
        uv.push(i/(N-1), s/seg);
      }
    }
    const row = seg + 1;
    for (let i=0;i<N-1;i++) for (let s=0;s<seg;s++) {
      const a=i*row+s, b=(i+1)*row+s;
      idx.push(a,b,a+1, b,b+1,a+1);
    }
    return createMesh(p, n, uv, idx);
  }

  function makeTextureFromCanvas(cvs, repeat=false) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cvs);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    if (anisoExt) gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
    return tex;
  }

  function makeDefaultTex(r, g, b, a=255) {
    const c = document.createElement('canvas'); c.width=2; c.height=2;
    const x = c.getContext('2d'); x.fillStyle=\`rgba(\${r},\${g},\${b},\${a/255})\`; x.fillRect(0,0,2,2);
    return makeTextureFromCanvas(c, false);
  }
  const texWhite = makeDefaultTex(255,255,255,255);
  const texFlatNrm = makeDefaultTex(128,128,0,128);

  // ---- Framebuffers (2048px Shadow + HDR + Bloom) ----
  const SHADOW_SIZE = 2048;
  const shadowFBO = gl.createFramebuffer();
  const shadowTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadowTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFBO);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
  gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  const shadowReady = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  let useHalf = hasHalfFloat;
  function createRT(w, h, withDepth) {
    const build = (hdr) => {
      const fbo = gl.createFramebuffer(), tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, hdr ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      let depthTex = null;
      if (withDepth) {
        depthTex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, depthTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthTex, 0);
      }
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!ok) { gl.deleteFramebuffer(fbo); gl.deleteTexture(tex); if (depthTex) gl.deleteTexture(depthTex); return null; }
      return { fbo, tex, depthTex, w, h };
    };
    if (useHalf) { const r = build(true); if (r) return r; useHalf = false; }
    return build(false);
  }

  let rtScene=null, rtBloomA=null, rtBloomB=null, curW=0, curH=0;
  function ensureSize() {
    const dpr = Math.min(window.devicePixelRatio || 1, ui.dprCap || 2);
    const w = Math.max(2, Math.floor(canvas.clientWidth * dpr));
    const h = Math.max(2, Math.floor(canvas.clientHeight * dpr));
    if (w === curW && h === curH) return;
    curW = w; curH = h; canvas.width = w; canvas.height = h;
    for (const rt of [rtScene, rtBloomA, rtBloomB]) {
      if (!rt) continue; gl.deleteFramebuffer(rt.fbo); gl.deleteTexture(rt.tex); if (rt.depthTex) gl.deleteTexture(rt.depthTex);
    }
    rtScene = createRT(w, h, true);
    const bw = Math.max(2, Math.floor(w * 0.5)), bh = Math.max(2, Math.floor(h * 0.5));
    rtBloomA = createRT(bw, bh, false);
    rtBloomB = createRT(bw, bh, false);
  }

  const LIGHTS = {
    night: { skyZ:[0.014,0.025,0.06], skyH:[0.05,0.08,0.14], gnd:[0.03,0.065,0.04], keyDir:[36,38,-32], keyCol:[1.5,1.62,1.86], flCol:[0.95,0.98,1.08], flInt:1.35, fogCol:[0.035,0.055,0.10], fogD:0.0038, bg:[0.015,0.026,0.058] },
    dusk:  { skyZ:[0.065,0.11,0.25], skyH:[0.56,0.26,0.14], gnd:[0.06,0.09,0.05], keyDir:[-44,18,-30], keyCol:[2.55,1.42,0.80], flCol:[1.0,0.96,0.92], flInt:0.92, fogCol:[0.24,0.145,0.13], fogD:0.0032, bg:[0.09,0.095,0.18] },
    day:   { skyZ:[0.25,0.45,0.72], skyH:[0.58,0.68,0.78], gnd:[0.11,0.16,0.09], keyDir:[30,48,-24], keyCol:[2.35,2.28,2.14], flCol:[0.96,0.98,1.0], flInt:0.20, fogCol:[0.48,0.56,0.66], fogD:0.0020, bg:[0.30,0.47,0.70] },
  };

  const ui = {
    playing: true, renderMode: 0, splitX: 0.5, lightMode: 'night',
    wetness: ${defaultWetness/100}, bloom: ${defaultBloom/100}, exposure: ${defaultExposure/100},
    dof: ${defaultDof/100}, dofOn: true,
    shadowsOn: true, labelsOn: true,
    camMode: 'default', camSnap: true,
    camEye: [0, 12, 30], camCtr: [0, 1, 0], camFov: 32,
    orbitYaw: 0.4, orbitPitch: 0.35, orbitDist: 38, orbitTarget: [0, 1, 0],
  };

  // ---- Shared UI Wiring ----
  const btnPlay = document.getElementById('btnPlay');
  const scrubber = document.getElementById('scrubber');
  const fpsBadge = document.getElementById('fpsBadge');
  const labelsLayer = document.getElementById('labelsLayer');
  const calloutPill = document.getElementById('calloutPill');
  const bannerTop = document.getElementById('bannerTop');
  const playFade = document.getElementById('playFade');
  const transCard = document.getElementById('transCard');
  const transKicker = document.getElementById('transKicker');
  const transTitle = document.getElementById('transTitle');
  const transSub = document.getElementById('transSub');
  const playProgress = document.getElementById('playProgress');
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const easeOutCubic = (x) => { const t = clamp01(x); return 1 - (1 - t) * (1 - t) * (1 - t); };
  const easeInOutCubic = (x) => { const t = clamp01(x); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  function setPlayTransition(dipAlpha, cardAlpha, kicker, title, sub, progPct) {
    if (playFade) playFade.style.opacity = dipAlpha > 0.005 ? dipAlpha.toFixed(3) : '0';
    if (transCard) {
      const ca = clamp01(cardAlpha || 0);
      const isFlip = dipAlpha > 0.01;
      transCard.style.opacity = ca > 0.005 ? ca.toFixed(3) : '0';
      transCard.style.top = isFlip ? '50%' : '54px';
      transCard.style.transform = isFlip
        ? ('translate(-50%, ' + (-46 + (1 - ca) * 6).toFixed(2) + '%) scale(' + (0.96 + ca * 0.04).toFixed(3) + ')')
        : ('translate(-50%, ' + ((1 - ca) * -8).toFixed(2) + 'px) scale(' + (0.97 + ca * 0.03).toFixed(3) + ')');
      if (ca > 0.01) {
        if (transKicker) transKicker.textContent = kicker || '';
        if (transTitle) transTitle.textContent = title || '';
        if (transSub) transSub.textContent = sub || '';
      }
    }
    if (playProgress && Number.isFinite(progPct)) {
      playProgress.style.width = (clamp01(progPct) * 100).toFixed(1) + '%';
    }
  }
  const bannerPill = document.getElementById('bannerPill');
  const hudPrimary = document.getElementById('hudPrimary');
  const hudSecondary = document.getElementById('hudSecondary');

  const wipeOverlay = document.getElementById('wipeOverlay');
  const wipeLine = document.getElementById('wipeLine');
  const wipeHandle = document.getElementById('wipeHandle');
  function setRenderMode(m) {
    ui.renderMode = m;
    wipeOverlay.classList.toggle('hidden', m !== 2);
    document.querySelectorAll('.rmode-btn').forEach(b => b.classList.toggle('is-active', parseInt(b.dataset.rmode,10) === m));
  }
  document.querySelectorAll('.rmode-btn').forEach(b => b.addEventListener('click', () => setRenderMode(parseInt(b.dataset.rmode,10))));

  let draggingWipe = false;
  wipeHandle.addEventListener('pointerdown', (e) => { draggingWipe=true; wipeHandle.setPointerCapture(e.pointerId); e.stopPropagation(); });
  window.addEventListener('pointermove', (e) => {
    if (!draggingWipe) return;
    const r = canvas.getBoundingClientRect();
    ui.splitX = Math.max(0.05, Math.min(0.95, (e.clientX - r.left) / Math.max(r.width, 1)));
    wipeLine.style.left = (ui.splitX * 100).toFixed(2) + '%';
  });
  window.addEventListener('pointerup', () => { draggingWipe = false; });

  const drawer = document.getElementById('inspectorDrawer');
  const ctxDrawer = document.getElementById('contextDrawer');
  const ctxBtn = document.getElementById('toggleContext');
  document.getElementById('toggleInspector').addEventListener('click', () => {
    const opening = drawer.classList.contains('hidden');
    drawer.classList.toggle('hidden');
    if (opening && ctxDrawer) { ctxDrawer.classList.add('hidden'); if (ctxBtn) ctxBtn.classList.remove('is-active'); }
  });
  document.getElementById('closeInspector').addEventListener('click', () => drawer.classList.add('hidden'));
  if (ctxDrawer && ctxBtn) {
    const ctxMeta = document.getElementById('contextMeta');
    const ctxBody = document.getElementById('contextBody');
    const ctxRefresh = document.getElementById('refreshContext');
    const ctxClose = document.getElementById('closeContext');
    const CTX_RELAY = 'https://field-relay-nba.jeffunglesbee.workers.dev';
    const ctxCache = new Map();
    const ctxState = { id: '', status: 'idle', data: null, error: '' };
    const esc = (s) => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    function renderCtx() {
      const id = ctxState.id || '—';
      let badgeCls = 'p-proc', badgeTxt = 'IDLE';
      if (ctxState.status === 'loading') { badgeCls = 'p-proc'; badgeTxt = 'LOADING…'; }
      else if (ctxState.status === 'ok') { badgeCls = 'p-meas'; badgeTxt = (ctxState.data && ctxState.data._errors && ctxState.data._errors.length) ? 'PARTIAL (_ERRORS)' : 'RESOLVED'; }
      else if (ctxState.status === 'unresolved') { badgeCls = 'p-inf'; badgeTxt = 'NO ARCHIVE ROW'; }
      else if (ctxState.status === 'error') { badgeCls = 'p-inf'; badgeTxt = 'UNREACHABLE'; }
      ctxMeta.innerHTML = '<span class="p-badge ' + badgeCls + '">' + badgeTxt + '</span>'
        + '<span class="p-badge p-proc" title="Canonical relay context ID">' + esc(id) + '</span>'
        + (ctxState.data && ctxState.data.id_form ? '<span class="muted">form: ' + esc(ctxState.data.id_form) + '</span>' : '');
      if (ctxState.status === 'loading') {
        ctxBody.innerHTML = '<div class="ctx-empty">Fetching <code>/context/game/' + esc(id) + '</code> from relay…</div>';
        return;
      }
      if (ctxState.status === 'error') {
        ctxBody.innerHTML = '<div class="ctx-card ctx-warn"><div class="ctx-card-h"><span>Relay unavailable</span></div><div class="ctx-body">' + esc(ctxState.error || 'Request failed') + '</div></div>';
        return;
      }
      const d = ctxState.data;
      if (!d) {
        ctxBody.innerHTML = '<div class="ctx-empty">Open to fetch relay editorial briefs, odds movement, drama summary, and series context where available.</div>';
        return;
      }
      const parts = [];
      if (d._errors && d._errors.length) {
        parts.push('<div class="ctx-card ctx-warn"><div class="ctx-card-h"><span>Partial relay response</span></div><div class="ctx-body">'
          + d._errors.map(function(e){ return esc(e.source) + ': ' + esc(e.reason); }).join('\\n') + '</div></div>');
      }
      if (d.game) {
        const g = d.game;
        const rows = [];
        if (g.away || g.home) rows.push('<div class="ctx-kv"><span class="muted">Matchup</span><span>' + esc((g.away||'') + ' @ ' + (g.home||'')) + (g.date ? ' · ' + esc(g.date) : '') + '</span></div>');
        if (g.home_score != null || g.away_score != null) rows.push('<div class="ctx-kv"><span class="muted">Archive Score</span><span>' + esc((g.away_score??'—') + '–' + (g.home_score??'—')) + '</span></div>');
        if (g.lineMovement) {
          const lm = g.lineMovement;
          rows.push('<div class="ctx-kv"><span class="muted">Spread Move</span><span>' + esc(lm.spreadOpen??'—') + ' → ' + esc(lm.spreadClose??'—') + (lm.moved ? ' (moved)' : '') + '</span></div>');
        }
        if (g.drama_arc_parsed && typeof g.drama_arc_parsed === 'object') {
          const da = g.drama_arc_parsed;
          const summary = da.label || da.archetype || da.headline || (da.peak != null ? ('peak ' + da.peak) : '');
          if (summary) rows.push('<div class="ctx-kv"><span class="muted">Drama Arc</span><span>' + esc(summary) + '</span></div>');
        }
        if (rows.length) parts.push('<div class="ctx-card"><div class="ctx-card-h"><span>Game &amp; Market Context</span><span class="ctx-type">archive</span></div>' + rows.join('') + '</div>');
      }
      const briefs = (d.archive && Array.isArray(d.archive.gameBriefs)) ? d.archive.gameBriefs : [];
      if (briefs.length) {
        briefs.forEach(function(b) {
          const metaBits = [];
          if (b.quality_score != null) metaBits.push('Q' + b.quality_score);
          if (b.word_count) metaBits.push(b.word_count + 'w');
          if (b.model) metaBits.push(b.model);
          parts.push('<div class="ctx-card"><div class="ctx-card-h"><span class="ctx-type">' + esc(b.brief_type || 'brief') + '</span><span class="muted" style="font-size:10px;">' + esc(metaBits.join(' · ')) + '</span></div><div class="ctx-body">' + esc(b.brief_text || '') + '</div></div>');
        });
      }
      if (d.archive && d.archive.slateBrief && d.archive.slateBrief.brief_text) {
        parts.push('<div class="ctx-card"><div class="ctx-card-h"><span class="ctx-type">slate brief</span></div><div class="ctx-body">' + esc(d.archive.slateBrief.brief_text) + '</div></div>');
      }
      if (d.series && d.series.series) {
        const sr = d.series.series;
        const mg = Array.isArray(d.series.margins) ? d.series.margins.join(', ') : '';
        parts.push('<div class="ctx-card"><div class="ctx-card-h"><span>Postseason Series</span><span class="ctx-type">series</span></div><div class="ctx-body">'
          + esc(sr.title || sr.series_key || 'Active series') + (mg ? ('\\nMargins: ' + esc(mg)) : '') + '</div></div>');
      }
      if (d.enrichment && d.enrichment.wcMatchup && d.enrichment.wcMatchup.brief_text) {
        parts.push('<div class="ctx-card"><div class="ctx-card-h"><span class="ctx-type">wc matchup</span></div><div class="ctx-body">' + esc(d.enrichment.wcMatchup.brief_text) + '</div></div>');
      }
      if (d.bracketDelta && typeof d.bracketDelta === 'object') {
        parts.push('<div class="ctx-card"><div class="ctx-card-h"><span class="ctx-type">bracket delta</span></div><div class="ctx-body">' + esc(JSON.stringify(d.bracketDelta)) + '</div></div>');
      }
      if (!parts.length) {
        const reason = d.resolved === false
          ? ('No archive row for <code>' + esc(id) + '</code> yet (<code>id_form: ' + esc(d.id_form || 'unknown') + '</code>).')
          : ('Archive row resolved for <code>' + esc(id) + '</code>, with no stored journalism briefs yet.');
        parts.push('<div class="ctx-empty">' + reason + '</div>');
      }
      ctxBody.innerHTML = parts.join('');
    }
    async function loadCtx(force) {
      if (!ctxState.id) { ctxState.status = 'idle'; renderCtx(); return; }
      if (!force && ctxCache.has(ctxState.id)) {
        const cached = ctxCache.get(ctxState.id);
        ctxState.data = cached;
        ctxState.status = cached.resolved || (cached.archive && cached.archive.gameBriefs && cached.archive.gameBriefs.length) ? 'ok' : 'unresolved';
        renderCtx();
        return;
      }
      const reqId = ctxState.id;
      ctxState.status = 'loading'; ctxState.error = ''; renderCtx();
      try {
        const r = await fetch(CTX_RELAY + '/context/game/' + encodeURIComponent(reqId), { cache: force ? 'no-cache' : 'default' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const j = await r.json();
        if (ctxState.id !== reqId) return;
        ctxState.data = j;
        ctxState.status = (j.resolved || (j.archive && j.archive.gameBriefs && j.archive.gameBriefs.length)) ? 'ok' : 'unresolved';
        if (!j._errors || !j._errors.length) ctxCache.set(reqId, j);
        window.__FIELD_GG?.setContextData(j);
      } catch (e) {
        if (ctxState.id !== reqId) return;
        ctxState.data = null; ctxState.status = 'error'; ctxState.error = String(e && e.message || e);
      }
      renderCtx();
    }
    const openCtx = () => {
      drawer.classList.add('hidden');
      document.getElementById('layersDrawer')?.classList.add('hidden');
      document.getElementById('toggleLayers')?.classList.remove('is-active');
      ctxDrawer.classList.remove('hidden');
      ctxBtn.classList.add('is-active');
      loadCtx(false);
    };
    const closeCtx = () => {
      ctxDrawer.classList.add('hidden');
      ctxBtn.classList.remove('is-active');
    };
    ctxBtn.addEventListener('click', () => {
      if (ctxDrawer.classList.contains('hidden')) openCtx(); else closeCtx();
    });
    ctxClose.addEventListener('click', closeCtx);
    ctxRefresh.addEventListener('click', () => loadCtx(true));
    window.__FIELD_CTX = {
      setGameId: (newId) => {
        const clean = newId ? String(newId) : '';
        if (clean === ctxState.id) return;
        ctxState.id = clean; ctxState.data = null; ctxState.error = '';
        if (ctxCache.has(clean)) {
          const cached = ctxCache.get(clean);
          ctxState.data = cached;
          ctxState.status = cached.resolved ? 'ok' : 'unresolved';
          window.__FIELD_GG?.setContextData(cached);
        } else {
          ctxState.status = 'idle';
          window.__FIELD_GG?.setContextData(null);
        }
        if (!ctxDrawer.classList.contains('hidden') || window.__FIELD_GG) loadCtx(false);
        else renderCtx();
      },
      open: openCtx,
      close: closeCtx,
      refresh: () => loadCtx(true),
      getState: () => ({ id: ctxState.id, status: ctxState.status, resolved: Boolean(ctxState.data && ctxState.data.resolved), briefCount: (ctxState.data && ctxState.data.archive && Array.isArray(ctxState.data.archive.gameBriefs)) ? ctxState.data.archive.gameBriefs.length : 0 }),
    };
  }
  const ggStrip = document.getElementById('gameGraphStrip');
  const layersDrawer = document.getElementById('layersDrawer');
  const layersBtn = document.getElementById('toggleLayers');
  if (ggStrip && layersDrawer && layersBtn) {
    const PREF_KEY = 'field.pbr.prefs.v1';
    const defPrefs = { graph: true, trail: true, pressure: false, labels: true, hud: true, scoreboard: true, view: '3d', quality: 'high' };
    let prefs = { ...defPrefs };
    try { const raw = localStorage.getItem(PREF_KEY); if (raw) Object.assign(prefs, JSON.parse(raw)); } catch (_) {}
    const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (_) {} };
    const ggCanvas = document.getElementById('ggCanvas');
    const ggTip = document.getElementById('ggTooltip');
    const ggLeft = document.getElementById('ggStatLeft');
    const ggRight = document.getElementById('ggStatRight');
    const ggEsc = (s) => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    const ggState = {
      series: null, ctxData: null, idx: 0, frac: 0, cinema: false,
      lastKey: '', hoverIdx: -1, onViewChange: null,
    };
    const applyQuality = (q) => {
      prefs.quality = (q === 'low' || q === 'med') ? q : 'high';
      if (prefs.quality === 'low') { ui.dprCap = 1.0; ui.dofOn = false; ui.shadowsOn = false; }
      else if (prefs.quality === 'med') { ui.dprCap = 1.5; ui.dofOn = false; ui.shadowsOn = true; }
      else { ui.dprCap = 2.0; ui.dofOn = true; ui.shadowsOn = true; }
      const cd = document.getElementById('chkDof'), cs = document.getElementById('chkShadows');
      if (cd) cd.checked = ui.dofOn;
      if (cs) cs.checked = ui.shadowsOn;
      document.querySelectorAll('.q-btn').forEach(b => b.classList.toggle('is-active', b.dataset.q === prefs.quality));
      savePrefs();
    };
    const applyPrefs = () => {
      ggStrip.classList.toggle('hidden', !prefs.graph);
      ui.labelsOn = Boolean(prefs.labels);
      if (!ui.labelsOn) labelsLayer.innerHTML = '';
      const cl = document.getElementById('chkLabels'); if (cl) cl.checked = ui.labelsOn;
      document.body.classList.toggle('hide-hud', !prefs.hud);
      document.body.classList.toggle('hide-scoreboard', !prefs.scoreboard);
      const mapIds = { lyrGraph:'graph', lyrTrail:'trail', lyrPressure:'pressure', lyrLabels:'labels', lyrHud:'hud', lyrScore:'scoreboard' };
      for (const [elId, pk] of Object.entries(mapIds)) {
        const el = document.getElementById(elId); if (el) el.checked = Boolean(prefs[pk]);
      }
      document.querySelectorAll('.view-btn').forEach(b => b.classList.toggle('is-active', b.dataset.view === prefs.view));
      applyQuality(prefs.quality);
    };
    const setView = (v) => {
      prefs.view = v === '2d' ? '2d' : '3d';
      document.querySelectorAll('.view-btn').forEach(b => b.classList.toggle('is-active', b.dataset.view === prefs.view));
      savePrefs();
      if (typeof ggState.onViewChange === 'function') ggState.onViewChange(prefs.view);
    };
    const setCinema = (on) => {
      ggState.cinema = Boolean(on);
      document.body.classList.toggle('cinema-mode', ggState.cinema);
    };
    layersBtn.addEventListener('click', () => {
      const opening = layersDrawer.classList.contains('hidden');
      layersDrawer.classList.toggle('hidden');
      layersBtn.classList.toggle('is-active', opening);
      if (opening) {
        drawer.classList.add('hidden');
        if (ctxDrawer) { ctxDrawer.classList.add('hidden'); if (ctxBtn) ctxBtn.classList.remove('is-active'); }
      }
    });
    document.getElementById('closeLayers')?.addEventListener('click', () => { layersDrawer.classList.add('hidden'); layersBtn.classList.remove('is-active'); });
    document.getElementById('toggleInspector')?.addEventListener('click', () => {
      layersDrawer.classList.add('hidden'); layersBtn.classList.remove('is-active');
    });
    document.getElementById('cinemaHint')?.addEventListener('click', () => setCinema(false));
    for (const [elId, pk] of Object.entries({ lyrGraph:'graph', lyrTrail:'trail', lyrPressure:'pressure', lyrLabels:'labels', lyrHud:'hud', lyrScore:'scoreboard' })) {
      document.getElementById(elId)?.addEventListener('change', (e) => { prefs[pk] = e.target.checked; savePrefs(); applyPrefs(); ggState.lastKey = ''; drawGG(); });
    }
    document.querySelectorAll('.q-btn').forEach(b => b.addEventListener('click', () => applyQuality(b.dataset.q)));
    document.querySelectorAll('.view-btn').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
    window.addEventListener('keydown', (e) => {
      if ((e.key === 'h' || e.key === 'H') && e.target.tagName !== 'INPUT' && e.target.tagName !== 'SELECT') {
        e.preventDefault(); setCinema(!ggState.cinema);
      }
    });

    function buildCtxSummary() {
      const d = ggState.ctxData;
      if (!d) return { chip: '', hasMarker: false, note: '' };
      if (d.resolved === false) return { chip: '<span class="gg-chip">CTX: NO ARCHIVE ROW</span>', hasMarker: false, note: '' };
      const bits = [];
      if (d.game && d.game.lineMovement) {
        const lm = d.game.lineMovement;
        bits.push('LINE ' + (lm.spreadOpen ?? '—') + '→' + (lm.spreadClose ?? '—') + (lm.moved ? ' MOVED' : ''));
      }
      if (d.game && d.game.drama_arc_parsed) {
        const da = d.game.drama_arc_parsed;
        if (da.archetype || da.label) bits.push(da.archetype || da.label);
      }
      const briefs = (d.archive && Array.isArray(d.archive.gameBriefs)) ? d.archive.gameBriefs.length : 0;
      if (briefs) bits.push(briefs + ' BRIEF' + (briefs > 1 ? 'S' : ''));
      if (d._errors && d._errors.length) bits.push('PARTIAL');
      if (!bits.length) return { chip: '<span class="gg-chip">CTX: RESOLVED</span>', hasMarker: false, note: '' };
      return {
        chip: '<span class="gg-chip gg-chip-div">' + ggEsc(bits.join(' · ')) + '</span>',
        hasMarker: true,
        note: bits.join(' · '),
      };
    }

    function drawGG() {
      const s = ggState.series;
      if (!s || !s.points || !s.points.length || !prefs.graph) return;
      const pts = s.points;
      const n = pts.length;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.max(120, ggCanvas.clientWidth || 640);
      const cssH = 42;
      if (ggCanvas.width !== Math.round(cssW * dpr) || ggCanvas.height !== Math.round(cssH * dpr)) {
        ggCanvas.width = Math.round(cssW * dpr); ggCanvas.height = Math.round(cssH * dpr);
      }
      const g = ggCanvas.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, cssW, cssH);

      // Subtle midline + end-to-end rails
      g.fillStyle = 'rgba(15,23,42,0.72)'; g.fillRect(0, 0, cssW, cssH);
      g.strokeStyle = 'rgba(148,163,184,0.22)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(0, cssH * 0.5); g.lineTo(cssW, cssH * 0.5); g.stroke();

      const maxVal = Math.max(0.25, ...pts.map(p => Math.max(p.homeCum || 0, p.awayCum || 0)));
      const xAt = (i) => n <= 1 ? cssW * 0.5 : (i / (n - 1)) * (cssW - 16) + 8;
      const mid = cssH * 0.5;
      const amp = cssH * 0.40;

      // Home cumulative threat area (top half)
      g.beginPath(); g.moveTo(xAt(0), mid);
      for (let i = 0; i < n; i++) g.lineTo(xAt(i), mid - ((pts[i].homeCum || 0) / maxVal) * amp);
      g.lineTo(xAt(n - 1), mid); g.closePath();
      g.fillStyle = s.homeFill || 'rgba(56,189,248,0.24)'; g.fill();
      g.beginPath();
      for (let i = 0; i < n; i++) { const x = xAt(i), y = mid - ((pts[i].homeCum || 0) / maxVal) * amp; i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.strokeStyle = s.homeStroke || '#38bdf8'; g.lineWidth = 1.6; g.stroke();

      // Away cumulative threat area (bottom half)
      g.beginPath(); g.moveTo(xAt(0), mid);
      for (let i = 0; i < n; i++) g.lineTo(xAt(i), mid + ((pts[i].awayCum || 0) / maxVal) * amp);
      g.lineTo(xAt(n - 1), mid); g.closePath();
      g.fillStyle = s.awayFill || 'rgba(248,113,113,0.24)'; g.fill();
      g.beginPath();
      for (let i = 0; i < n; i++) { const x = xAt(i), y = mid + ((pts[i].awayCum || 0) / maxVal) * amp; i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.strokeStyle = s.awayStroke || '#f87171'; g.lineWidth = 1.6; g.stroke();

      // Event ticks (goal/big-chance/woodwork/divergence)
      for (let i = 0; i < n; i++) {
        const pt = pts[i];
        const x = xAt(i);
        if (pt.kind === 'goal') {
          g.strokeStyle = 'rgba(250,204,21,0.75)'; g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(x, 4); g.lineTo(x, cssH - 4); g.stroke();
          g.fillStyle = '#facc15'; g.beginPath(); g.arc(x, pt.isHome ? 7 : cssH - 7, 3.6, 0, Math.PI * 2); g.fill();
          if (pt.has10hz) {
            g.strokeStyle = '#34d399'; g.lineWidth = 1.7;
            g.beginPath(); g.arc(x, pt.isHome ? 7 : cssH - 7, 6.2, 0, Math.PI * 2); g.stroke();
          }
        } else if (pt.kind === 'woodwork' || pt.kind === 'divergence') {
          g.fillStyle = pt.kind === 'divergence' ? '#c084fc' : '#fb7185';
          const cy = mid;
          g.beginPath(); g.moveTo(x, cy - 4); g.lineTo(x + 4, cy); g.lineTo(x, cy + 4); g.lineTo(x - 4, cy); g.closePath(); g.fill();
        } else if (pt.kind === 'save' || pt.kind === 'slot') {
          g.strokeStyle = 'rgba(56,189,248,0.60)'; g.lineWidth = 1.2;
          g.beginPath(); g.moveTo(x, mid - 5); g.lineTo(x, mid + 5); g.stroke();
        }
      }

      // Context/Market diamond marker on peak drama moment if archive returned context
      const ctxSum = buildCtxSummary();
      if (ctxSum.hasMarker) {
        const goalIdx = pts.findIndex(p => p.kind === 'goal');
        const px = xAt(goalIdx >= 0 ? goalIdx : Math.floor(n * 0.5));
        g.fillStyle = '#c084fc';
        g.beginPath(); g.moveTo(px, mid - 5.5); g.lineTo(px + 5.5, mid); g.lineTo(px, mid + 5.5); g.lineTo(px - 5.5, mid); g.closePath(); g.fill();
      }

      // Live playhead
      const pf = Math.max(0, Math.min(n - 1, ggState.idx + ggState.frac));
      const phX = n <= 1 ? cssW * 0.5 : (pf / (n - 1)) * (cssW - 16) + 8;
      g.strokeStyle = '#ffffff'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(phX, 1); g.lineTo(phX, cssH - 1); g.stroke();

      // Update rolling stat strip
      const statInfo = typeof s.statsAt === 'function' ? s.statsAt(ggState.idx) : null;
      if (statInfo && ggLeft) ggLeft.innerHTML = statInfo.leftHtml || '';
      if (ggRight) {
        ggRight.innerHTML = (statInfo && statInfo.rightHtml ? statInfo.rightHtml : '') + ctxSum.chip + (s.provHtml || '');
      }
    }

    const pickIdx = (clientX) => {
      const s = ggState.series;
      if (!s || !s.points || !s.points.length) return -1;
      const r = ggCanvas.getBoundingClientRect();
      const u = Math.max(0, Math.min(1, (clientX - r.left - 8) / Math.max(1, r.width - 16)));
      return Math.min(s.points.length - 1, Math.round(u * (s.points.length - 1)));
    };
    let ggDrag = false;
    ggCanvas.addEventListener('pointerdown', (e) => {
      ggDrag = true; ggCanvas.setPointerCapture(e.pointerId);
      const i = pickIdx(e.clientX);
      if (i >= 0 && ggState.series && typeof ggState.series.onJump === 'function') ggState.series.onJump(i);
    });
    ggCanvas.addEventListener('pointermove', (e) => {
      const i = pickIdx(e.clientX);
      if (i < 0 || !ggState.series) return;
      const pt = ggState.series.points[i];
      if (ggDrag && typeof ggState.series.onJump === 'function') ggState.series.onJump(i);
      const r = ggCanvas.getBoundingClientRect();
      const xPct = Math.max(12, Math.min(88, ((e.clientX - r.left) / Math.max(1, r.width)) * 100));
      ggTip.style.display = 'block';
      ggTip.style.left = xPct.toFixed(1) + '%';
      ggTip.textContent = pt.tip || (pt.label || ('#' + (i + 1)));
    });
    ggCanvas.addEventListener('pointerup', () => { ggDrag = false; });
    ggCanvas.addEventListener('pointerleave', () => { ggDrag = false; ggTip.style.display = 'none'; });
    window.addEventListener('resize', () => { if (ggState.series && prefs.graph) { ggState.lastKey = ''; drawGG(); } });

    applyPrefs();
    window.__FIELD_GG = {
      setSeries: (seriesObj) => { ggState.series = seriesObj; ggState.lastKey = ''; drawGG(); },
      setContextData: (ctx) => { ggState.ctxData = ctx; ggState.lastKey = ''; drawGG(); },
      onViewChange: (fn) => { ggState.onViewChange = fn; if (prefs.view === '2d') fn('2d'); },
      updatePlayhead: (idx, frac) => {
        ggState.idx = idx | 0; ggState.frac = frac || 0;
        const k = ggState.idx + ':' + Math.round(ggState.frac * 20) + ':' + (ggState.series ? ggState.series.points.length : 0);
        if (k !== ggState.lastKey) { ggState.lastKey = k; drawGG(); }
      },
      getPrefs: () => prefs,
      setView, setQuality: applyQuality, setCinema,
      setLayer: (k, v) => { if (k in prefs) { prefs[k] = Boolean(v); savePrefs(); applyPrefs(); ggState.lastKey = ''; drawGG(); } },
      getState: () => ({ prefs: { ...prefs }, cinema: ggState.cinema, idx: ggState.idx, points: ggState.series?.points?.length || 0, hasCtx: Boolean(ggState.ctxData && ggState.ctxData.resolved) }),
    };
  }
  const bindSlider = (id, vid, fmt, fn) => {
    const el = document.getElementById(id), v = document.getElementById(vid);
    if (!el) return;
    el.addEventListener('input', () => { const n = parseFloat(el.value); if (v) v.textContent = fmt(n); fn(n); });
  };
  bindSlider('slWetness', 'valWetness', n => Math.round(n)+'%', n => ui.wetness = n/100);
  bindSlider('slBloom',   'valBloom',   n => Math.round(n)+'%', n => ui.bloom = n/100);
  bindSlider('slExposure','valExposure',n => (n/100).toFixed(2), n => ui.exposure = n/100);
  bindSlider('slDof',     'valDof',     n => Math.round(n)+'%', n => ui.dof = n/100);
  document.getElementById('chkDof').addEventListener('change', e => ui.dofOn = e.target.checked);
  document.getElementById('chkShadows').addEventListener('change', e => ui.shadowsOn = e.target.checked);
  document.getElementById('chkLabels').addEventListener('change', e => { ui.labelsOn = e.target.checked; if (!ui.labelsOn) labelsLayer.innerHTML = ''; });

  function syncOrbitFromCam() {
    const dx = ui.camEye[0]-ui.camCtr[0], dy = ui.camEye[1]-ui.camCtr[1], dz = ui.camEye[2]-ui.camCtr[2];
    ui.orbitDist = Math.max(4, Math.hypot(dx, dy, dz));
    ui.orbitYaw = Math.atan2(dx, dz);
    ui.orbitPitch = Math.max(0.05, Math.min(1.45, Math.asin(Math.max(-0.92, Math.min(0.92, dy / ui.orbitDist)))));
    ui.orbitTarget = [...ui.camCtr];
  }
  function setCamBtn(mode) {
    if (mode === 'orbit' && ui.camMode !== 'orbit') syncOrbitFromCam();
    ui.camMode = mode;
    if (mode !== 'orbit') ui.camSnap = true;
    document.querySelectorAll('.cam-btn').forEach(b => b.classList.toggle('is-active', b.dataset.cam === mode));
  }
  document.querySelectorAll('.cam-btn').forEach(b => b.addEventListener('click', () => setCamBtn(b.dataset.cam)));
  function setLightMode(mode) {
    ui.lightMode = mode;
    document.querySelectorAll('.light-btn').forEach(b => b.classList.toggle('is-active', b.dataset.light === mode));
  }
  document.querySelectorAll('.light-btn').forEach(b => b.addEventListener('click', () => setLightMode(b.dataset.light)));

  btnPlay.addEventListener('click', () => { ui.playing = !ui.playing; btnPlay.textContent = ui.playing ? '❚❚' : '▶'; });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'SELECT') {
      e.preventDefault(); ui.playing = !ui.playing; btnPlay.textContent = ui.playing ? '❚❚' : '▶';
    }
  });

  // Free orbit drag + scroll zoom
  let dragCam = false, lx = 0, ly = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (draggingWipe) return;
    dragCam = true; lx = e.clientX; ly = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    if (ui.camMode !== 'orbit') setCamBtn('orbit');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragCam) return;
    ui.orbitYaw -= (e.clientX - lx) * 0.006;
    ui.orbitPitch = Math.max(0.04, Math.min(1.48, ui.orbitPitch + (e.clientY - ly) * 0.005));
    lx = e.clientX; ly = e.clientY;
  });
  canvas.addEventListener('pointerup', () => { dragCam = false; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (ui.camMode !== 'orbit') setCamBtn('orbit');
    ui.orbitDist = Math.max(4, Math.min(220, ui.orbitDist * (1 + e.deltaY * 0.001)));
  }, { passive: false });

  // ---- Generic Multi-Pass PBR Frame Renderer ----
  const mView = M4.create(), mProj = M4.create(), mVP = M4.create();
  const mLightV = M4.create(), mLightP = M4.create(), mLightVP = M4.create();
  const mIdent = M4.create();

  function drawMesh(m) {
    gl.bindVertexArray(m.vao);
    gl.drawElements(gl.TRIANGLES, m.count, m.idxType, 0);
  }

  function bindSharedPbrUniforms(u, L, doShad, towers, ballPos, ballShadowOn, timeSec, excitement) {
    gl.uniformMatrix4fv(u.uVP, false, mVP);
    gl.uniformMatrix4fv(u.uLightVP, false, mLightVP);
    gl.uniform3fv(u.uCamPos, ui.camEye);
    gl.uniform2f(u.uResolution, curW, curH);
    gl.uniform1i(u.uRenderMode, ui.renderMode);
    gl.uniform1f(u.uSplitX, ui.splitX);
    gl.uniform1f(u.uWetness, ui.wetness);
    gl.uniform1f(u.uShadowsOn, doShad ? 1.0 : 0.0);
    gl.uniform1f(u.uTime, timeSec);
    gl.uniform1f(u.uExcitement, excitement);
    gl.uniform3fv(u.uSkyZenith, L.skyZ);
    gl.uniform3fv(u.uSkyHorizon, L.skyH);
    gl.uniform3fv(u.uGroundBounce, L.gnd);
    gl.uniform3fv(u.uKeyDir, L.keyDir);
    gl.uniform3fv(u.uKeyColor, L.keyCol);
    gl.uniform3fv(u.uFloodColor, L.flCol);
    gl.uniform1f(u.uFloodInt, L.flInt);
    gl.uniform3fv(u.uFogColor, L.fogCol);
    gl.uniform1f(u.uFogDensity, L.fogD);
    const tFlat = new Float32Array(12);
    for (let i=0;i<4;i++) { tFlat[i*3]=towers[i][0]; tFlat[i*3+1]=towers[i][1]; tFlat[i*3+2]=towers[i][2]; }
    gl.uniform3fv(u.uTowers, tFlat);
    gl.uniform3fv(u.uBallPos, ballPos);
    gl.uniform1f(u.uBallShadowOn, ballShadowOn ? 1.0 : 0.0);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.uniform1i(u.uShadowMap, 2);
  }

  function renderPbrFrame({ opaqueList, transList = [], towers, shadowBounds = [-45,45,-45,45,5,160], shadowCtr = [0,0,0], ballPos = [0,-10,0], ballShadowOn = false, excitement = 0.0, focusDist = null }) {
    ensureSize();
    const L = LIGHTS[ui.lightMode];
    const timeSec = performance.now() * 0.001;
    const aspect = curW / curH;
    const effFov = aspect < 1.0 ? Math.min(58, ui.camFov / Math.pow(aspect, 0.52)) : ui.camFov;
    const zNear = 0.25, zFar = 420.0;
    M4.lookAt(mView, ui.camEye, ui.camCtr, [0,1,0]);
    M4.perspective(mProj, effFov * Math.PI / 180, aspect, zNear, zFar);
    M4.multiply(mVP, mProj, mView);

    const lEye = [shadowCtr[0] + L.keyDir[0]*1.5, shadowCtr[1] + L.keyDir[1]*1.5, shadowCtr[2] + L.keyDir[2]*1.5];
    M4.lookAt(mLightV, lEye, shadowCtr, [0,1,0]);
    M4.ortho(mLightP, shadowBounds[0], shadowBounds[1], shadowBounds[2], shadowBounds[3], shadowBounds[4], shadowBounds[5]);
    M4.multiply(mLightVP, mLightP, mLightV);

    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);

    const rigidOpaque = [];
    const skinnedOpaque = [];
    for (const o of opaqueList) {
      if (o.isSkinned) skinnedOpaque.push(o);
      else rigidOpaque.push(o);
    }

    // ---- Pass 1: 2048px PCF Shadow Map (Rigid + GPU-Skinned Athletes!) ----
    const doShad = shadowReady && ui.shadowsOn && ui.renderMode !== 1;
    if (doShad) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFBO);
      gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.cullFace(gl.FRONT);
      gl.useProgram(progShadow.p);
      gl.uniformMatrix4fv(progShadow.u.uLightVP, false, mLightVP);
      for (const o of rigidOpaque) {
        if (!o.castShadow) continue;
        gl.uniformMatrix4fv(progShadow.u.uModel, false, o.m || mIdent);
        drawMesh(o.mesh);
      }
      if (skinnedOpaque.length) {
        gl.useProgram(progSkinShadow.p);
        gl.uniformMatrix4fv(progSkinShadow.u.uLightVP, false, mLightVP);
        for (const o of skinnedOpaque) {
          if (!o.castShadow) continue;
          gl.uniformMatrix4fv(progSkinShadow.u.uModel, false, o.m || mIdent);
          gl.uniformMatrix4fv(progSkinShadow.u.uBones, false, o.bones);
          drawMesh(o.mesh);
        }
      }
      gl.cullFace(gl.BACK);
    }

    // ---- Pass 2: HDR Scene + Depth Texture ----
    gl.bindFramebuffer(gl.FRAMEBUFFER, rtScene.fbo);
    gl.viewport(0, 0, curW, curH);
    const bg = ui.renderMode === 1 ? [0.09, 0.12, 0.16] : L.bg;
    gl.clearColor(bg[0], bg[1], bg[2], 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // 2a. Rigid Opaque Objects + Animated Stadium Crowds
    gl.useProgram(progPbr.p);
    const u = progPbr.u;
    bindSharedPbrUniforms(u, L, doShad, towers, ballPos, ballShadowOn, timeSec, excitement);

    const drawObj = (o) => {
      if (o.doubleSided) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.texA || texWhite); gl.uniform1i(u.uTexAlbedo, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, o.texN || texFlatNrm); gl.uniform1i(u.uTexNormal, 1);
      gl.uniformMatrix4fv(u.uModel, false, o.m || mIdent);
      gl.uniform3fv(u.uAlbedo, o.albedo || [1,1,1]);
      gl.uniform1f(u.uRoughness, o.rough ?? 0.55);
      gl.uniform1f(u.uMetallic, o.metal ?? 0.0);
      gl.uniform3fv(u.uEmissive, o.emissive || [0,0,0]);
      gl.uniform1f(u.uAlpha, o.alpha ?? 1.0);
      gl.uniform1i(u.uMatType, o.matType ?? 0);
      if (o.matType === 4) {
        gl.uniform3fv(u.uCrowdColA, o.crowdColA || [0.16, 0.36, 0.78]);
        gl.uniform3fv(u.uCrowdColB, o.crowdColB || [0.85, 0.22, 0.24]);
        gl.uniform2fv(u.uCrowdGrid, o.crowdGrid || [140.0, 22.0]);
      }
      drawMesh(o.mesh);
    };

    for (const o of rigidOpaque) drawObj(o);

    // 2b. GPU Linear-Blend Skinned Organic Athletes
    if (skinnedOpaque.length) {
      gl.enable(gl.CULL_FACE);
      gl.useProgram(progSkinPbr.p);
      const us = progSkinPbr.u;
      bindSharedPbrUniforms(us, L, doShad, towers, ballPos, ballShadowOn, timeSec, excitement);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texWhite); gl.uniform1i(us.uTexAlbedo, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texFlatNrm); gl.uniform1i(us.uTexNormal, 1);
      gl.uniform1i(us.uMatType, 0);
      gl.uniform1f(us.uAlpha, 1.0);
      gl.uniform3fv(us.uEmissive, [0,0,0]);
      for (const o of skinnedOpaque) {
        gl.uniformMatrix4fv(us.uModel, false, o.m || mIdent);
        gl.uniformMatrix4fv(us.uBones, false, o.bones);
        gl.uniform3fv(us.uKitSkin,   o.kit.skin);
        gl.uniform3fv(us.uKitJersey, o.kit.jersey);
        gl.uniform3fv(us.uKitAccent, o.kit.accent);
        gl.uniform3fv(us.uKitPants,  o.kit.pants);
        gl.uniform3fv(us.uKitSocks,  o.kit.socks);
        gl.uniform3fv(us.uKitShoe,   o.kit.shoe);
        gl.uniform3fv(us.uKitHair,   o.kit.hair);
        gl.uniform1f(us.uSleeves,    o.kit.sleeves ? 1.0 : 0.0);
        drawMesh(o.mesh);
      }
      gl.useProgram(progPbr.p);
    }

    // 2c. Translucent & Additive Broadcast AR Overlays
    if (transList.length) {
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      for (const o of transList) {
        if (o.additive) gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        drawObj(o);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }

    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(null);

    // ---- Pass 3: Separable HDR Bloom ----
    if (ui.bloom > 0.01 && ui.renderMode !== 1) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, rtBloomA.fbo);
      gl.viewport(0, 0, rtBloomA.w, rtBloomA.h);
      gl.useProgram(progEx.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rtScene.tex); gl.uniform1i(progEx.u.uTex, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, rtBloomB.fbo);
      gl.useProgram(progBlur.p);
      gl.bindTexture(gl.TEXTURE_2D, rtBloomA.tex); gl.uniform1i(progBlur.u.uTex, 0);
      gl.uniform2f(progBlur.u.uDir, 1.8 / rtBloomA.w, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, rtBloomA.fbo);
      gl.bindTexture(gl.TEXTURE_2D, rtBloomB.tex);
      gl.uniform2f(progBlur.u.uDir, 0, 1.8 / rtBloomA.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // ---- Pass 4: Telephoto Camera Depth-of-Field Bokeh + Bloom + ACES Composite ----
    const autoFocus = focusDist ?? Math.hypot(ui.camEye[0]-ui.camCtr[0], ui.camEye[1]-ui.camCtr[1], ui.camEye[2]-ui.camCtr[2]);
    const effDof = (ui.dofOn && ui.renderMode !== 1 && rtScene.depthTex) ? ui.dof : 0.0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, curW, curH);
    gl.useProgram(progComp.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rtScene.tex); gl.uniform1i(progComp.u.uScene, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, rtBloomA.tex); gl.uniform1i(progComp.u.uBloom, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, rtScene.depthTex || texWhite); gl.uniform1i(progComp.u.uDepth, 2);
    gl.uniform1f(progComp.u.uExposure, ui.exposure);
    gl.uniform1f(progComp.u.uBloomAmt, ui.bloom);
    gl.uniform1i(progComp.u.uRenderMode, ui.renderMode);
    gl.uniform1f(progComp.u.uSplitX, ui.splitX);
    gl.uniform2f(progComp.u.uTexelSize, 1.0 / Math.max(curW, 1), 1.0 / Math.max(curH, 1));
    gl.uniform1f(progComp.u.uNear, zNear);
    gl.uniform1f(progComp.u.uFar, zFar);
    gl.uniform1f(progComp.u.uFocusDist, Math.max(2.0, autoFocus));
    gl.uniform1f(progComp.u.uDofAmt, effDof);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function projectLabels(tags) {
    if (!ui.labelsOn) { labelsLayer.innerHTML = ''; return; }
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    let html = '';
    const placed = [];
    for (const tg of tags) {
      const p = M4.mulPoint(mVP, tg.x, tg.y, tg.z);
      if (p.cw <= 0.25) continue;
      const sx = (p.cx / p.cw * 0.5 + 0.5) * cw;
      let sy = (1 - (p.cy / p.cw * 0.5 + 0.5)) * ch;
      if (sx < 20 || sx > cw - 20 || sy < 20 || sy > ch - 20) continue;
      for (const q of placed) if (Math.abs(q.x - sx) < 92 && Math.abs(q.y - sy) < 20) sy -= 20;
      placed.push({ x: sx, y: sy });
      html += \`<div class="tag3d \${tg.cls||''}" style="left:\${sx.toFixed(1)}px;top:\${sy.toFixed(1)}px;">\${tg.text}</div>\`;
    }
    labelsLayer.innerHTML = html;
  }

  // ============================================================================
  // TRUE 16-BONE GPU-SKINNED ORGANIC ATHLETE MESH + HIERARCHICAL FK POSE SOLVER
  // ============================================================================
  // Bones: 0=Pelvis, 1=Chest, 2=Head, 3=LUpArm, 4=LForearm, 5=LHand,
  //        6=RUpArm, 7=RForearm, 8=RHand, 9=LThigh, 10=LShin, 11=LFoot,
  //        12=RThigh, 13=RShin, 14=RFoot, 15=Extra
  const SKEL_PARENT = [-1, 0, 1, 1, 3, 4, 1, 6, 7, 0, 9, 10, 0, 12, 13, 8];
  const SKEL_BIND = [
    [ 0.00, 0.92, 0.00], // 0 Pelvis
    [ 0.00, 1.18, 0.00], // 1 Spine/Chest
    [ 0.00, 1.54, 0.00], // 2 Neck/Head
    [-0.21, 1.44, 0.00], // 3 L Shoulder
    [-0.22, 1.16, 0.00], // 4 L Elbow
    [-0.22, 0.90, 0.00], // 5 L Wrist/Hand
    [ 0.21, 1.44, 0.00], // 6 R Shoulder
    [ 0.22, 1.16, 0.00], // 7 R Elbow
    [ 0.22, 0.90, 0.00], // 8 R Wrist/Hand
    [-0.105, 0.88, 0.00], // 9 L Hip
    [-0.105, 0.46, 0.00], // 10 L Knee
    [-0.105, 0.08, 0.00], // 11 L Ankle
    [ 0.105, 0.88, 0.00], // 12 R Hip
    [ 0.105, 0.46, 0.00], // 13 R Knee
    [ 0.105, 0.08, 0.00], // 14 R Ankle
    [ 0.22, 0.90, 0.00],  // 15 Prop
  ];
  const SKEL_OFF = SKEL_BIND.map((b, i) => {
    const p = SKEL_PARENT[i];
    return p < 0 ? [...b] : [b[0]-SKEL_BIND[p][0], b[1]-SKEL_BIND[p][1], b[2]-SKEL_BIND[p][2]];
  });

  function buildSkinnedAthleteMesh() {
    const pos=[], norm=[], uv=[], jnts=[], wgts=[], regs=[], idx=[];
    // Smooth organic loft helper along Y rings (outward CCW winding, smooth per-ring bone blending)
    function addLoft(rings, segs=12) {
      const base = pos.length / 3;
      const nR = rings.length;
      for (let r = 0; r < nR; r++) {
        const rg = rings[r];
        const prev = rings[Math.max(0, r-1)], next = rings[Math.min(nR-1, r+1)];
        const dy = Math.max(0.001, Math.abs(next.y - prev.y));
        const drx = (next.rx - prev.rx) / dy;
        const drz = (next.rz - prev.rz) / dy;
        const vCoord = r / Math.max(1, nR - 1);
        for (let s = 0; s <= segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          const ca = Math.cos(a), sa = Math.sin(a);
          const px = rg.cx + ca * rg.rx;
          const py = rg.y;
          const pz = (rg.cz || 0) + sa * rg.rz;
          let nx = ca / Math.max(rg.rx, 0.015);
          let nz = sa / Math.max(rg.rz, 0.015);
          let ny = -(drx * ca * ca + drz * sa * sa) * (next.y >= prev.y ? 1 : -1) * 0.55;
          if (rg.capNy !== undefined) { nx = ca * 0.2; ny = rg.capNy; nz = sa * 0.2; }
          const nl = Math.hypot(nx, ny, nz) || 1;
          pos.push(px, py, pz);
          norm.push(nx/nl, ny/nl, nz/nl);
          uv.push(s/segs, vCoord);
          jnts.push(rg.j0, rg.j1 ?? rg.j0, 0, 0);
          wgts.push(rg.w0 ?? 1.0, rg.w1 ?? 0.0, 0, 0);
          regs.push(rg.reg);
        }
      }
      const stride = segs + 1;
      for (let r = 0; r < nR - 1; r++) {
        for (let s = 0; s < segs; s++) {
          const a = base + r * stride + s;
          const b = a + stride;
          // Outward CCW winding for p=(cx+rx*cos(a), y, cz+rz*sin(a)): dp/dy x dp/da points outward!
          if (rings[r+1].y >= rings[r].y) idx.push(a, b, a+1, b, b+1, a+1);
          else                            idx.push(a, a+1, b, b, a+1, b+1);
        }
      }
    }

    // 1. Continuous Organic Torso + Pelvis + Neck + Sculpted Head (regions: 3=pants, 1=jersey, 2=collar trim, 0=skin, 6=hair)
    addLoft([
      { y: 0.78, cx: 0, rx: 0.01, rz: 0.01, j0: 0, w0: 1.0, reg: 3, capNy: -1 },
      { y: 0.80, cx: 0, rx: 0.16, rz: 0.115, j0: 0, w0: 1.0, reg: 3 },
      { y: 0.90, cx: 0, rx: 0.175, rz: 0.125, j0: 0, w0: 0.90, j1: 1, w1: 0.10, reg: 3 },
      { y: 1.00, cx: 0, rx: 0.158, rz: 0.112, j0: 0, w0: 0.55, j1: 1, w1: 0.45, reg: 1 },
      { y: 1.12, cx: 0, rx: 0.168, rz: 0.118, j0: 0, w0: 0.20, j1: 1, w1: 0.80, reg: 1 },
      { y: 1.24, cx: 0, rx: 0.195, rz: 0.130, j0: 1, w0: 1.0, reg: 1 },
      { y: 1.35, cx: 0, rx: 0.215, rz: 0.132, j0: 1, w0: 1.0, reg: 1 },
      { y: 1.44, cx: 0, rx: 0.228, rz: 0.122, j0: 1, w0: 0.95, j1: 2, w1: 0.05, reg: 1 },
      { y: 1.50, cx: 0, rx: 0.135, rz: 0.095, j0: 1, w0: 0.55, j1: 2, w1: 0.45, reg: 2 }, // crisp collar trim
      { y: 1.54, cx: 0, rx: 0.062, rz: 0.060, j0: 1, w0: 0.25, j1: 2, w1: 0.75, reg: 0 },
      { y: 1.60, cx: 0, rx: 0.060, rz: 0.060, j0: 2, w0: 1.0, reg: 0 },
      { y: 1.63, cx: 0, cz: 0.012, rx: 0.088, rz: 0.098, j0: 2, w0: 1.0, reg: 0 }, // jawline
      { y: 1.69, cx: 0, cz: 0.015, rx: 0.104, rz: 0.114, j0: 2, w0: 1.0, reg: 0 }, // cheeks/brow
      { y: 1.75, cx: 0, cz: 0.005, rx: 0.102, rz: 0.112, j0: 2, w0: 1.0, reg: 6 }, // hair/cranium
      { y: 1.80, cx: 0, cz: 0.000, rx: 0.072, rz: 0.082, j0: 2, w0: 1.0, reg: 6 },
      { y: 1.825, cx: 0, cz: 0.000, rx: 0.008, rz: 0.008, j0: 2, w0: 1.0, reg: 6, capNy: 1 },
    ], 14);

    // 2. Organic Skinned Left & Right Arms (smooth deltoid -> bicep -> elbow blend -> forearm -> hand!)
    for (const side of [-1, 1]) {
      const jSh = side < 0 ? 3 : 6, jEl = side < 0 ? 4 : 7, jHd = side < 0 ? 5 : 8;
      const sx = side * 0.215;
      addLoft([
        { y: 1.495, cx: side*0.18, rx: 0.01, rz: 0.01, j0: 1, w0: 0.7, j1: jSh, w1: 0.3, reg: 7, capNy: 1 },
        { y: 1.46,  cx: sx, rx: 0.072, rz: 0.068, j0: 1, w0: 0.35, j1: jSh, w1: 0.65, reg: 7 }, // deltoid cap
        { y: 1.36,  cx: side*0.22, rx: 0.062, rz: 0.060, j0: jSh, w0: 1.0, reg: 7 }, // upper sleeve/bicep
        { y: 1.24,  cx: side*0.22, rx: 0.056, rz: 0.054, j0: jSh, w0: 0.85, j1: jEl, w1: 0.15, reg: 0 },
        { y: 1.16,  cx: side*0.22, rx: 0.050, rz: 0.048, j0: jSh, w0: 0.50, j1: jEl, w1: 0.50, reg: 0 }, // smooth elbow!
        { y: 1.06,  cx: side*0.22, rx: 0.050, rz: 0.048, j0: jEl, w0: 0.90, j1: jSh, w1: 0.10, reg: 0 }, // forearm
        { y: 0.94,  cx: side*0.22, rx: 0.038, rz: 0.036, j0: jEl, w0: 0.55, j1: jHd, w1: 0.45, reg: 0 }, // wrist
        { y: 0.86,  cx: side*0.22, cz: 0.015, rx: 0.044, rz: 0.034, j0: jHd, w0: 1.0, reg: 0 }, // hand
        { y: 0.81,  cx: side*0.22, cz: 0.015, rx: 0.008, rz: 0.008, j0: jHd, w0: 1.0, reg: 0, capNy: -1 },
      ], 10);
    }

    // 3. Organic Skinned Left & Right Legs + Cleats/Sneakers (hip -> muscular quad -> smooth knee -> calf -> shoe!)
    for (const side of [-1, 1]) {
      const jHi = side < 0 ? 9 : 12, jKn = side < 0 ? 10 : 13, jFt = side < 0 ? 11 : 14;
      const lx = side * 0.105;
      addLoft([
        { y: 0.92, cx: lx, rx: 0.01, rz: 0.01, j0: 0, w0: 0.7, j1: jHi, w1: 0.3, reg: 3, capNy: 1 },
        { y: 0.86, cx: lx, rx: 0.092, rz: 0.092, j0: 0, w0: 0.35, j1: jHi, w1: 0.65, reg: 3 }, // upper hip/shorts
        { y: 0.70, cx: lx, rx: 0.082, rz: 0.084, j0: jHi, w0: 1.0, reg: 3 }, // muscular quad
        { y: 0.56, cx: lx, rx: 0.068, rz: 0.070, j0: jHi, w0: 0.85, j1: jKn, w1: 0.15, reg: 3 },
        { y: 0.46, cx: lx, rx: 0.060, rz: 0.062, j0: jHi, w0: 0.50, j1: jKn, w1: 0.50, reg: 4 }, // smooth knee!
        { y: 0.34, cx: lx, rx: 0.062, rz: 0.066, j0: jKn, w0: 0.92, j1: jHi, w1: 0.08, reg: 4 }, // athletic calf
        { y: 0.16, cx: lx, rx: 0.044, rz: 0.046, j0: jKn, w0: 0.85, j1: jFt, w1: 0.15, reg: 4 }, // lower shin/sock
        { y: 0.08, cx: lx, cz: 0.02, rx: 0.050, rz: 0.065, j0: jKn, w0: 0.25, j1: jFt, w1: 0.75, reg: 5 }, // ankle collar
        { y: 0.03, cx: lx, cz: 0.055, rx: 0.056, rz: 0.125, j0: jFt, w0: 1.0, reg: 5 }, // athletic sneaker/cleat
        { y: 0.00, cx: lx, cz: 0.055, rx: 0.052, rz: 0.120, j0: jFt, w0: 1.0, reg: 5 }, // sole
        { y: 0.00, cx: lx, cz: 0.055, rx: 0.006, rz: 0.006, j0: jFt, w0: 1.0, reg: 5, capNy: -1 },
      ], 10);
    }

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const bind = (loc, arr, sz) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, sz, gl.FLOAT, false, 0, 0);
    };
    bind(0, pos, 3); bind(1, norm, 3); bind(2, uv, 2);
    bind(3, jnts, 4); bind(4, wgts, 4); bind(5, regs, 1);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count: idx.length, idxType: gl.UNSIGNED_SHORT };
  }

  const SKIN_ATHLETE_MESH = buildSkinnedAthleteMesh();
  const P_PROP = {
    cap:    makeCylinder(0.106, 0.112, 0.072, 14),
    helmet: makeSphere(0.122, 10, 14),
    brim:   makeBox(0.155, 0.022, 0.125),
    bat:    makeCylinder(0.033, 0.014, 0.88, 12),
    glove:  makeSphere(0.095, 10, 12),
    pad:    makeBox(0.36, 0.44, 0.15),
    racketShaft: makeCylinder(0.012, 0.012, 0.34, 8),
    racketHead:  makeCylinder(0.145, 0.145, 0.018, 18, true),
    clubShaft:   makeCylinder(0.009, 0.009, 1.00, 8),
    clubHead:    makeBox(0.09, 0.055, 0.12),
  };

  // Hierarchical Forward-Kinematics Bone Solver -> returns 16 skinning matrices + world bone transforms for props
  function computeSkeletonPose(o) {
    const crouch = o.crouch || 0;
    const leanX  = o.leanX || 0;
    const twistY = o.twistY || 0;
    const stance = Math.max(0, (o.stanceSpread || 0.11) - 0.11) * 1.1;
    const kneeBend = crouch * 2.15;
    const lHipRx = -(o.legL || 0) - kneeBend * 0.72;
    const lKnRx  = (o.kneeL ?? (kneeBend * 1.45));
    const rHipRx = -(o.legR || 0) - kneeBend * 0.72;
    const rKnRx  = (o.kneeR ?? (kneeBend * 1.45));

    // Arms: positive armLX/armRX raises arm forward/upward; elbowL/elbowR bends elbow naturally forward!
    const lShRx = -(o.armLX ?? 0.16), lShRz = -(o.armLZ ??  0.16);
    const lElRx = -(o.elbowL ?? 0.35);
    const rShRx = -(o.armRX ?? 0.16), rShRz = -(o.armRZ ?? -0.16);
    const rElRx = -(o.elbowR ?? 0.35);

    const rot = [
      [leanX * 0.35, 0, 0],                    // 0 Pelvis
      [leanX * 0.65, twistY, 0],               // 1 Spine/Chest
      [-leanX * 0.45, (o.headYaw||0) - twistY*0.65, 0], // 2 Head (keeps eyes locked on target!)
      [lShRx, 0, lShRz],                       // 3 L Shoulder
      [lElRx, 0, 0],                           // 4 L Elbow
      [0, 0, 0],                               // 5 L Hand
      [rShRx, 0, rShRz],                       // 6 R Shoulder
      [rElRx, 0, 0],                           // 7 R Elbow
      [0, 0, 0],                               // 8 R Hand
      [lHipRx, 0, -stance],                    // 9 L Hip
      [lKnRx, 0, stance * 0.5],                // 10 L Knee
      [-(lHipRx + lKnRx) * 0.6, 0, 0],         // 11 L Foot (keeps flat on ground!)
      [rHipRx, 0,  stance],                    // 12 R Hip
      [rKnRx, 0, -stance * 0.5],               // 13 R Knee
      [-(rHipRx + rKnRx) * 0.6, 0, 0],         // 14 R Foot
      [0, 0, 0],                               // 15 Prop
    ];

    const worldB = new Array(16);
    const bonesFlat = new Float32Array(16 * 16);
    const tmpLoc = M4.create(), tmpInv = M4.create(), tmpSkin = M4.create();

    for (let i = 0; i < 16; i++) {
      const off = SKEL_OFF[i];
      const oy = (i === 0) ? (off[1] - crouch) : off[1];
      M4.trs(tmpLoc, off[0], oy, off[2], rot[i][0], rot[i][1], rot[i][2], 1, 1, 1);
      if (SKEL_PARENT[i] < 0) {
        worldB[i] = new Float32Array(tmpLoc);
      } else {
        worldB[i] = M4.multiply(M4.create(), worldB[SKEL_PARENT[i]], tmpLoc);
      }
      // Skinning matrix = worldB[i] * translate(-bind[i])
      const b = SKEL_BIND[i];
      M4.trs(tmpInv, -b[0], -b[1], -b[2], 0, 0, 0, 1, 1, 1);
      M4.multiply(tmpSkin, worldB[i], tmpInv);
      bonesFlat.set(tmpSkin, i * 16);
    }
    return { bonesFlat, worldB };
  }

  function pushPbrPlayer(list, o) {
    const sc = o.scale ?? 1.0;
    const x = o.x || 0, y = o.y || 0, z = o.z || 0, yaw = o.yaw || 0;
    const cast = o.castShadow ?? true;
    const mRoot = M4.trs(M4.create(), x, y, z, 0, yaw, 0, sc, sc, sc);
    const { bonesFlat, worldB } = computeSkeletonPose(o);

    const pants = o.pants || [0.92, 0.93, 0.95];
    const skin  = o.skin  || [0.76, 0.54, 0.40];
    const socks = o.socks || (o.longPants ? pants : skin);
    const kit = {
      skin,
      jersey: o.jersey || [0.15, 0.35, 0.85],
      accent: o.accent || [0.95, 0.78, 0.20],
      pants,
      socks,
      shoe:   o.shoe || [0.10, 0.12, 0.16],
      hair:   o.hairCol || [0.09, 0.07, 0.06],
      sleeves: o.sleeves ?? true,
    };

    // 1 single GPU-skinned draw call for the entire organic articulated athlete!
    list.push({
      mesh: SKIN_ATHLETE_MESH,
      isSkinned: true,
      m: mRoot,
      bones: bonesFlat,
      kit,
      castShadow: cast,
    });

    // Attach bone-locked rigid accessories using exact FK bone world matrices
    const attach = (boneIdx, mesh, lx, ly, lz, rx, ry, rz, sx, sy, sz, col, rough=0.45, metal=0.06) => {
      const mRel = M4.trs(M4.create(), lx, ly, lz, rx, ry, rz, sx, sy, sz);
      const mLocal = M4.multiply(M4.create(), worldB[boneIdx], mRel);
      const mWorld = M4.multiply(M4.create(), mRoot, mLocal);
      list.push({ mesh, m: mWorld, albedo: col, rough, metal, castShadow: cast });
    };
    // Pivot a handheld shaft/bat/club around its grip right inside the player's hand bone!
    const attachGrip = (boneIdx, mesh, rx, ry, rz, distY, sx, sy, sz, col, rough=0.32, metal=0.10, extraRx=0) => {
      const mPivot = M4.trs(M4.create(), 0, -0.04, 0.02, rx, ry, rz, 1, 1, 1);
      const mOff   = M4.trs(M4.create(), 0, distY, 0, extraRx, 0, 0, sx, sy, sz);
      const mRel   = M4.multiply(M4.create(), mPivot, mOff);
      const mLocal = M4.multiply(M4.create(), worldB[boneIdx], mRel);
      const mWorld = M4.multiply(M4.create(), mRoot, mLocal);
      list.push({ mesh, m: mWorld, albedo: col, rough, metal, castShadow: cast });
    };

    if (o.capCol) {
      attach(2, P_PROP.cap,  0, 0.245, 0.005, -0.06, 0, 0, 1.0, 1.0, 1.06, o.capCol, 0.55, 0.04);
      attach(2, P_PROP.brim, 0, 0.222, 0.115,  0.06, 0, 0, 1.0, 1.0, 1.0,  o.capCol, 0.55, 0.04);
    } else if (o.helmetCol) {
      attach(2, P_PROP.helmet, 0, 0.195, 0.005, 0, 0, 0, 1.02, 1.02, 1.08, o.helmetCol, 0.20, 0.22);
      attach(2, P_PROP.brim,   0, 0.215, 0.122, 0.08, 0, 0, 1.04, 1.0, 1.04, o.helmetCol, 0.20, 0.22);
    }
    if (o.chestPad) {
      attach(1, P_PROP.pad, 0, 0.14, 0.14, 0, 0, 0, 1, 1, 1, kit.accent, 0.44, 0.16);
    }
    if (o.gloveSide === 'L') {
      attach(5, P_PROP.glove, 0, -0.04, 0.03, 0, 0, 0, 1.15, 1.0, 0.85, [0.46, 0.26, 0.13], 0.72, 0.04);
    } else if (o.gloveSide === 'R') {
      attach(8, P_PROP.glove, 0, -0.04, 0.03, 0, 0, 0, 1.15, 1.0, 0.85, [0.46, 0.26, 0.13], 0.72, 0.04);
    }
    if (o.bat) {
      // Knob sits locked in right fist (bone 8), barrel extends 0.88m outward along grip pivot!
      attachGrip(8, P_PROP.bat, o.batPitch ?? -0.55, o.batYaw ?? 0.20, o.batRoll ?? -0.45, 0.42, 1, 1, 1, [0.76, 0.56, 0.32], 0.26, 0.06);
    }
    if (o.racket) {
      attachGrip(8, P_PROP.racketShaft, 1.55, 0, 0, 0.17, 1, 1, 1, [0.14, 0.16, 0.20], 0.32, 0.55);
      attachGrip(8, P_PROP.racketHead,  1.55, 0, 0, 0.47, 1.0, 1.0, 1.25, [0.95, 0.22, 0.18], 0.30, 0.45, Math.PI * 0.5);
    }
    if (o.club) {
      attachGrip(8, P_PROP.clubShaft, 1.65, 0, -0.18, 0.50, 1, 1, 1, [0.75, 0.78, 0.82], 0.22, 0.85);
      attachGrip(8, P_PROP.clubHead,  1.65, 0, -0.18, 1.00, 1, 1, 1, [0.16, 0.18, 0.22], 0.18, 0.90);
    }
  }

  // ---- Scene-Specific Code ----
  ${sceneScript}
})();
</script>
</body>
</html>`;
}

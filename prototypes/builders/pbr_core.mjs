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
        Broadcast PBR · GGX + IBL + PCF + ACES
      </div>
    </div>
    <div id="bannerTop" style="opacity:0;"><div id="bannerPill" class="banner-pill"></div></div>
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
      ${inspectorExtraHtml}
      <div class="ins-sec">
        <label class="ins-chk"><span class="muted">PCF Soft Shadows (2048px)</span><input id="chkShadows" type="checkbox" checked /></label>
        <label class="ins-chk"><span class="muted">3D Callout Labels</span><input id="chkLabels" type="checkbox" checked /></label>
      </div>
      <div class="ins-sec muted" style="font-size:11px;line-height:1.35;">
        Drag canvas to orbit · Scroll/pinch to zoom · Space to play/pause
      </div>
    </aside>
    <div id="errBox" class="hidden mono"></div>
  </main>

  <footer>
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
  void main() {
    vec4 wp = uModel * vec4(aPos, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(transpose(inverse(mat3(uModel))) * aNorm);
    vUV = aUV;
    vShadowPos = uLightVP * wp;
    gl_Position = uVP * wp;
  }\`;

  const PBR_FS = \`#version 300 es
  precision highp float;
  in vec3 vWorldPos;
  in vec3 vNormal;
  in vec2 vUV;
  in vec4 vShadowPos;

  uniform vec3 uCamPos;
  uniform vec3 uAlbedo;
  uniform float uRoughness;
  uniform float uMetallic;
  uniform vec3 uEmissive;
  uniform float uAlpha;
  uniform int uMatType; // 0=solid PBR, 1=textured surface PBR (albedo+normal/rough), 2=textured crowd/sign, 3=net grid
  uniform float uWetness;
  uniform float uShadowsOn;
  uniform vec2 uResolution;
  uniform int uRenderMode;
  uniform float uSplitX;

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

    if (uMatType == 1) {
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
    }

    if (isFlat) {
      vec3 L = normalize(vec3(0.4, 0.85, 0.35));
      vec3 lin = albedo * (0.45 + 0.55 * max(dot(N, L), 0.0)) + emissive * 0.45;
      fragColor = vec4(clamp(lin, 0.0, 1.0), uAlpha);
      return;
    }

    vec3 F0 = mix(vec3(0.04), albedo, metal);
    float shad = sampleShadow(vShadowPos, N, normalize(uKeyDir));
    vec3 Lo = evalLight(N, V, normalize(uKeyDir), uKeyColor, albedo, rough, metal, F0) * mix(0.28, 1.0, shad);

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
  uniform sampler2D uScene; uniform sampler2D uBloom;
  uniform float uExposure; uniform float uBloomAmt;
  uniform int uRenderMode; uniform float uSplitX;
  out vec4 o;
  vec3 aces(vec3 x) { return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
  void main() {
    bool isFlat = (uRenderMode == 1) || (uRenderMode == 2 && vUV.x < uSplitX);
    vec3 col = texture(uScene, vUV).rgb;
    if (isFlat) { o = vec4(col, 1.0); return; }
    col += texture(uBloom, vUV).rgb * (uBloomAmt * 0.72);
    col = aces(col * uExposure);
    vec2 d = vUV - 0.5;
    col *= clamp(1.0 - dot(d, d) * 0.38, 0.74, 1.0);
    o = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), 1.0);
  }\`;

  const progShadow = createProgram(SHADOW_VS, SHADOW_FS);
  const progPbr    = createProgram(PBR_VS, PBR_FS);
  const progEx     = createProgram(FULL_VS, BLOOM_EX_FS);
  const progBlur   = createProgram(FULL_VS, BLUR_FS);
  const progComp   = createProgram(FULL_VS, COMP_FS);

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
      let rb = null;
      if (withDepth) {
        rb = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.FRAMEBUFFER, rb);
      }
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!ok) { gl.deleteFramebuffer(fbo); gl.deleteTexture(tex); if (rb) gl.deleteRenderbuffer(rb); return null; }
      return { fbo, tex, rb, w, h };
    };
    if (useHalf) { const r = build(true); if (r) return r; useHalf = false; }
    return build(false);
  }

  let rtScene=null, rtBloomA=null, rtBloomB=null, curW=0, curH=0;
  function ensureSize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(2, Math.floor(canvas.clientWidth * dpr));
    const h = Math.max(2, Math.floor(canvas.clientHeight * dpr));
    if (w === curW && h === curH) return;
    curW = w; curH = h; canvas.width = w; canvas.height = h;
    for (const rt of [rtScene, rtBloomA, rtBloomB]) {
      if (!rt) continue; gl.deleteFramebuffer(rt.fbo); gl.deleteTexture(rt.tex); if (rt.rb) gl.deleteRenderbuffer(rt.rb);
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
  document.getElementById('toggleInspector').addEventListener('click', () => drawer.classList.toggle('hidden'));
  document.getElementById('closeInspector').addEventListener('click', () => drawer.classList.add('hidden'));
  const bindSlider = (id, vid, fmt, fn) => {
    const el = document.getElementById(id), v = document.getElementById(vid);
    if (!el) return;
    el.addEventListener('input', () => { const n = parseFloat(el.value); if (v) v.textContent = fmt(n); fn(n); });
  };
  bindSlider('slWetness', 'valWetness', n => Math.round(n)+'%', n => ui.wetness = n/100);
  bindSlider('slBloom',   'valBloom',   n => Math.round(n)+'%', n => ui.bloom = n/100);
  bindSlider('slExposure','valExposure',n => (n/100).toFixed(2), n => ui.exposure = n/100);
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

  function renderPbrFrame({ opaqueList, transList = [], towers, shadowBounds = [-45,45,-45,45,5,160], shadowCtr = [0,0,0], ballPos = [0,-10,0], ballShadowOn = false }) {
    ensureSize();
    const L = LIGHTS[ui.lightMode];
    const aspect = curW / curH;
    const effFov = aspect < 1.0 ? Math.min(58, ui.camFov / Math.pow(aspect, 0.52)) : ui.camFov;
    M4.lookAt(mView, ui.camEye, ui.camCtr, [0,1,0]);
    M4.perspective(mProj, effFov * Math.PI / 180, aspect, 0.25, 420);
    M4.multiply(mVP, mProj, mView);

    const lEye = [shadowCtr[0] + L.keyDir[0]*1.5, shadowCtr[1] + L.keyDir[1]*1.5, shadowCtr[2] + L.keyDir[2]*1.5];
    M4.lookAt(mLightV, lEye, shadowCtr, [0,1,0]);
    M4.ortho(mLightP, shadowBounds[0], shadowBounds[1], shadowBounds[2], shadowBounds[3], shadowBounds[4], shadowBounds[5]);
    M4.multiply(mLightVP, mLightP, mLightV);

    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);

    const doShad = shadowReady && ui.shadowsOn && ui.renderMode !== 1;
    if (doShad) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFBO);
      gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(progShadow.p);
      gl.uniformMatrix4fv(progShadow.u.uLightVP, false, mLightVP);
      gl.cullFace(gl.FRONT);
      for (const o of opaqueList) {
        if (!o.castShadow) continue;
        gl.uniformMatrix4fv(progShadow.u.uModel, false, o.m || mIdent);
        drawMesh(o.mesh);
      }
      gl.cullFace(gl.BACK);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, rtScene.fbo);
    gl.viewport(0, 0, curW, curH);
    const bg = ui.renderMode === 1 ? [0.09, 0.12, 0.16] : L.bg;
    gl.clearColor(bg[0], bg[1], bg[2], 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.useProgram(progPbr.p);
    const u = progPbr.u;
    gl.uniformMatrix4fv(u.uVP, false, mVP);
    gl.uniformMatrix4fv(u.uLightVP, false, mLightVP);
    gl.uniform3fv(u.uCamPos, ui.camEye);
    gl.uniform2f(u.uResolution, curW, curH);
    gl.uniform1i(u.uRenderMode, ui.renderMode);
    gl.uniform1f(u.uSplitX, ui.splitX);
    gl.uniform1f(u.uWetness, ui.wetness);
    gl.uniform1f(u.uShadowsOn, doShad ? 1.0 : 0.0);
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
      drawMesh(o.mesh);
    };

    for (const o of opaqueList) drawObj(o);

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

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, curW, curH);
    gl.useProgram(progComp.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rtScene.tex); gl.uniform1i(progComp.u.uScene, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, rtBloomA.tex); gl.uniform1i(progComp.u.uBloom, 1);
    gl.uniform1f(progComp.u.uExposure, ui.exposure);
    gl.uniform1f(progComp.u.uBloomAmt, ui.bloom);
    gl.uniform1i(progComp.u.uRenderMode, ui.renderMode);
    gl.uniform1f(progComp.u.uSplitX, ui.splitX);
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

  // ---- Shared Articulated PBR Athlete Helper (scale=1.0 meters, ~3.35 for NBA feet) ----
  const P_MESH = {
    torso:  makeCylinder(0.21, 0.16, 0.52, 12),
    pelvis: makeCylinder(0.165, 0.17, 0.22, 12),
    limb:   makeCylinder(0.064, 0.048, 0.42, 8),
    arm:    makeCylinder(0.056, 0.044, 0.36, 8),
    head:   makeSphere(0.115, 10, 14),
    shoe:   makeBox(0.11, 0.08, 0.24),
    cap:    makeCylinder(0.115, 0.122, 0.075, 12),
    brim:   makeBox(0.16, 0.022, 0.12),
    bat:    makeCylinder(0.033, 0.014, 0.86, 10),
    glove:  makeSphere(0.095, 8, 10),
    pad:    makeBox(0.36, 0.44, 0.16),
  };

  function pushPbrPlayer(list, o) {
    const sc = o.scale ?? 1.0;
    const x = o.x || 0, y = o.y || 0, z = o.z || 0, yaw = o.yaw || 0;
    const crouch = o.crouch || 0; // 0..0.45m drop
    const leanX = o.leanX || 0;
    const jersey = o.jersey || [0.15, 0.35, 0.85];
    const pants  = o.pants  || [0.92, 0.93, 0.95];
    const accent = o.accent || [0.95, 0.78, 0.20];
    const skin   = o.skin   || [0.76, 0.54, 0.40];
    const shoe   = o.shoe   || [0.10, 0.12, 0.16];
    const sleeves = o.sleeves ?? true;
    const cast = o.castShadow ?? true;

    const mRoot = M4.trs(M4.create(), x, y, z, 0, yaw, 0, sc, sc, sc);
    const emit = (mesh, lx, ly, lz, rx, ry, rz, sx, sy, sz, col, rough=0.62, metal=0.04) => {
      const ml = M4.trs(M4.create(), lx, ly, lz, rx, ry, rz, sx, sy, sz);
      const mw = M4.multiply(M4.create(), mRoot, ml);
      list.push({ mesh, m: mw, albedo: col, rough, metal, castShadow: cast });
      return mw;
    };

    const hipY = 0.88 - crouch;
    const torsoY = hipY + 0.35;
    const headY = torsoY + 0.365;

    // Pelvis / Shorts + Torso / Jersey + Neck
    emit(P_MESH.pelvis, 0, hipY, 0, leanX*0.4, 0, 0, 1, 1, 1, pants, 0.72, 0.02);
    emit(P_MESH.torso,  0, torsoY, Math.sin(leanX)*0.08, leanX, 0, 0, 1, 1, 0.78, jersey, 0.64, 0.03);
    emit(P_MESH.torso,  0, torsoY + 0.04, Math.sin(leanX)*0.08, leanX, 0, 0, 1.03, 0.22, 0.82, accent, 0.52, 0.05);
    emit(P_MESH.arm,    0, torsoY + 0.27, Math.sin(leanX)*0.14, 0, 0, 0, 1.15, 0.34, 1.15, skin, 0.50, 0.02);

    // Optional Catcher Chest Protector
    if (o.chestPad) {
      emit(P_MESH.pad, 0, torsoY - 0.02, 0.14 + Math.sin(leanX)*0.08, leanX, 0, 0, 1, 1, 1, accent, 0.45, 0.15);
    }

    // Head + Hair / Cap / Helmet
    emit(P_MESH.head, 0, headY, Math.sin(leanX)*0.16, 0, 0, 0, 1, 1.06, 1, skin, 0.50, 0.02);
    if (o.capCol) {
      emit(P_MESH.cap, 0, headY + 0.075, Math.sin(leanX)*0.16, -0.08, 0, 0, 1.04, 1.05, 1.04, o.capCol, 0.55, 0.05);
      emit(P_MESH.brim, 0, headY + 0.05, Math.sin(leanX)*0.16 + 0.12, 0.06, 0, 0, 1, 1, 1, o.capCol, 0.55, 0.05);
    } else if (o.helmetCol) {
      emit(P_MESH.head, 0, headY + 0.02, Math.sin(leanX)*0.16, 0, 0, 0, 1.16, 1.12, 1.16, o.helmetCol, 0.24, 0.18);
      emit(P_MESH.brim, 0, headY + 0.04, Math.sin(leanX)*0.16 + 0.13, 0.08, 0, 0, 1.05, 1, 1.05, o.helmetCol, 0.24, 0.18);
    } else {
      emit(P_MESH.head, 0, headY + 0.045, Math.sin(leanX)*0.16 - 0.015, 0, 0, 0, 1.03, 0.85, 1.03, o.hairCol || [0.09, 0.07, 0.06], 0.65, 0.02);
    }

    // Articulated Legs
    const legs = [
      { side: -1, ang: o.legL || 0, spread: o.stanceSpread || 0.11 },
      { side:  1, ang: o.legR || 0, spread: o.stanceSpread || 0.11 },
    ];
    for (const lg of legs) {
      const sx = lg.side * lg.spread;
      const kneeBend = crouch * 1.6;
      const thighAng = lg.ang - kneeBend * 0.7;
      const shinAng  = lg.ang + kneeBend * 0.8;
      const kx = sx, ky = hipY - 0.04 - Math.cos(thighAng)*0.36, kz = Math.sin(thighAng)*0.36;
      emit(P_MESH.limb, sx, (hipY - 0.04 + ky)*0.5, kz*0.5, -thighAng, 0, 0, 1.05, 0.94, 1.05, pants, 0.70, 0.02);
      const ay = Math.max(0.05, ky - Math.cos(shinAng)*0.38);
      const az = kz + Math.sin(shinAng)*0.36;
      emit(P_MESH.limb, sx, (ky + ay)*0.5, (kz + az)*0.5, -shinAng, 0, 0, 0.86, 0.96, 0.86, o.longPants ? pants : skin, 0.62, 0.02);
      emit(P_MESH.shoe, sx, 0.045, az + 0.05, 0, 0, 0, 1, 1, 1, shoe, 0.42, 0.08);
    }

    // Articulated Arms (exact rotation-matched joint chain so shoulders & elbows stay connected!)
    const arms = [
      { side: -1, rx: o.armLX ?? 0.15, rz: -(o.armLZ ??  0.18), glove: o.gloveSide === 'L' },
      { side:  1, rx: o.armRX ?? 0.15, rz: -(o.armRZ ?? -0.18), glove: o.gloveSide === 'R' },
    ];
    for (const ar of arms) {
      const shX = ar.side * 0.22, shY = torsoY + 0.18, shZ = Math.sin(leanX)*0.11;
      const upCol = sleeves ? jersey : skin;
      // M4.trs(-rx, 0, rz) maps downward local (0, -L, 0) to (+sin(rz)*L, -cos(rx)*cos(rz)*L, +sin(rx)*cos(rz)*L)
      const L1 = 0.28, L2 = 0.27;
      const ux = Math.sin(ar.rz), uy = -Math.cos(ar.rx)*Math.cos(ar.rz), uz = Math.sin(ar.rx)*Math.cos(ar.rz);
      const elX = shX + ux*L1, elY = shY + uy*L1, elZ = shZ + uz*L1;
      emit(P_MESH.arm, (shX+elX)*0.5, (shY+elY)*0.5, (shZ+elZ)*0.5, -ar.rx, 0, ar.rz, 1.0, 0.86, 1.0, upCol, 0.62, 0.02);
      const hX = elX + ux*L2, hY = elY + uy*L2, hZ = elZ + uz*L2;
      emit(P_MESH.arm, (elX+hX)*0.5, (elY+hY)*0.5, (elZ+hZ)*0.5, -ar.rx, 0, ar.rz, 0.84, 0.84, 0.84, skin, 0.52, 0.02);
      if (ar.glove) {
        emit(P_MESH.glove, hX, hY, hZ, 0, 0, 0, 1.1, 1.0, 0.85, [0.46, 0.26, 0.13], 0.72, 0.04);
      }
      if (o.bat && ar.side === 1) {
        const bRotY = o.batYaw ?? 0.3;
        const bRotZ = o.batRoll ?? -1.05;
        const bRotX = o.batPitch ?? 0.2;
        emit(P_MESH.bat, hX + (o.batOffX||0.18), hY + (o.batOffY||0.16), hZ + (o.batOffZ||0.22), bRotX, bRotY, bRotZ, 1.0, 1.0, 1.0, [0.76, 0.56, 0.32], 0.28, 0.06);
      }
    }
  }

  // ---- Scene-Specific Code ----
  ${sceneScript}
})();
</script>
</body>
</html>`;
}

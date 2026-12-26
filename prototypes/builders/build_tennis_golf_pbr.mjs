import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildBroadcastPbrHtml } from './pbr_core.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..');

// ============================================================================
// 5. TENNIS — HAWK-EYE SERVE CONES, BOUNCE MACRO & HARD/CLAY/GRASS PBR
// ============================================================================
function buildTennis() {
  // Regulation court: length 23.77m (z: -11.885..+11.885), singles width 8.23m (x: -4.115..+4.115), doubles 10.97m
  // Service line at z = ±6.40m, net at z = 0 (height 0.914m center, 1.07m posts)
  const tennisData = {
    serves: [
      { id: 's1', name: '134 mph Flat Ace · Down the T', mph: 134, rpm: 1450, call: 'IN BY 1.8 cm · ACE',
        col: [0.98, 0.84, 0.16], from: [-0.85, 2.75, 11.88], bounce: [0.06, 0.03, -6.34], end: [0.35, 1.35, -13.5], apex: 1.52, isIn: true },
      { id: 's2', name: '119 mph Kick Serve · Wide Deuce', mph: 119, rpm: 3420, call: 'IN BY 4.2 cm · SERVICE WINNER',
        col: [0.22, 0.82, 1.0], from: [-1.25, 2.72, 11.88], bounce: [3.98, 0.03, -5.65], end: [6.45, 2.15, -12.6], apex: 2.18, isIn: true },
      { id: 's3', name: '126 mph Slider · Ad Corner', mph: 126, rpm: 2680, call: 'OUT BY 0.9 cm · FAULT',
        col: [0.96, 0.34, 0.46], from: [1.15, 2.70, 11.88], bounce: [-4.16, 0.03, -6.12], end: [-6.10, 1.45, -12.8], apex: 1.72, isIn: false },
      { id: 's4', name: '131 mph Body Hammer · T-Edge', mph: 131, rpm: 1890, call: 'IN · PAINTED LINE',
        col: [0.32, 0.94, 0.56], from: [0.78, 2.76, 11.88], bounce: [-0.14, 0.03, -6.32], end: [-0.45, 1.40, -13.4], apex: 1.56, isIn: true },
    ],
  };

  const sceneScript = `
  // Build 3 authentic switchable Championship Surfaces: Hard (US Open), Clay (Roland-Garros), Grass (Wimbledon)
  function buildCourtTex(surface) {
    const W = 1024, H = 2048;
    const cA = document.createElement('canvas'); cA.width=W; cA.height=H; const g = cA.getContext('2d');
    const cN = document.createElement('canvas'); cN.width=W; cN.height=H; const gn = cN.getContext('2d');
    const AW = 22, AH = 38;
    const wx = x => ((x + AW*0.5)/AW)*W, wz = z => ((z + AH*0.5)/AH)*H;
    const sx = W/AW, sz = H/AH;

    if (surface === 'hard') {
      g.fillStyle = '#1f5b46'; g.fillRect(0,0,W,H); // US Open outer green
      g.fillStyle = '#20528c'; g.fillRect(wx(-5.485), wz(-11.885), 10.97*sx, 23.77*sz); // Inner championship blue
    } else if (surface === 'clay') {
      g.fillStyle = '#9c4b2b'; g.fillRect(0,0,W,H);
      g.fillStyle = '#b45732'; g.fillRect(wx(-5.485), wz(-11.885), 10.97*sx, 23.77*sz);
    } else {
      g.fillStyle = '#1b4720'; g.fillRect(0,0,W,H);
      for (let i=0;i<16;i++) {
        g.fillStyle = (i%2===0) ? '#215627' : '#2a6830';
        g.fillRect(wx(-11), wz(-19 + i*(38/16)), 22*sx, (38/16)*sz + 1);
      }
      // Worn baseline turf patches
      g.fillStyle = 'rgba(138,108,68,0.45)';
      g.beginPath(); g.ellipse(wx(0), wz(11.9), 3.6*sx, 1.3*sz, 0, 0, Math.PI*2); g.fill();
      g.beginPath(); g.ellipse(wx(0), wz(-11.9), 3.6*sx, 1.3*sz, 0, 0, Math.PI*2); g.fill();
    }

    const rand = mulberry32(surface === 'clay' ? 202 : (surface === 'grass' ? 303 : 101));
    const iA = g.getImageData(0,0,W,H), dA = iA.data;
    const iN = gn.createImageData(W,H), dN = iN.data;
    for (let y=0;y<H;y++) {
      for (let x=0;x<W;x++) {
        const k = (y*W+x)*4;
        const gr = (rand()-0.5) * (surface === 'clay' ? 22 : (surface === 'grass' ? 14 : 9));
        dA[k]   = Math.max(0, Math.min(255, dA[k]+gr));
        dA[k+1] = Math.max(0, Math.min(255, dA[k+1]+gr));
        dA[k+2] = Math.max(0, Math.min(255, dA[k+2]+gr*0.8));
        dN[k]   = Math.max(0, Math.min(255, 128 + (rand()-0.5)*(surface==='clay'?36:18)));
        dN[k+1] = Math.max(0, Math.min(255, 128 + (rand()-0.5)*(surface==='clay'?36:18)));
        dN[k+2] = 0;
        dN[k+3] = surface === 'hard' ? 58 : (surface === 'clay' ? 215 : 110);
      }
    }
    g.putImageData(iA, 0, 0); gn.putImageData(iN, 0, 0);

    const drawLines = (ctx, col, lw) => {
      ctx.strokeStyle = col; ctx.lineWidth = lw;
      // Doubles outer
      ctx.strokeRect(wx(-5.485), wz(-11.885), 10.97*sx, 23.77*sz);
      // Singles sidelines
      ctx.beginPath();
      ctx.moveTo(wx(-4.115), wz(-11.885)); ctx.lineTo(wx(-4.115), wz(11.885));
      ctx.moveTo(wx( 4.115), wz(-11.885)); ctx.lineTo(wx( 4.115), wz(11.885));
      // Service lines & Center Service T
      ctx.moveTo(wx(-4.115), wz(-6.40)); ctx.lineTo(wx(4.115), wz(-6.40));
      ctx.moveTo(wx(-4.115), wz( 6.40)); ctx.lineTo(wx(4.115), wz( 6.40));
      ctx.moveTo(wx(0), wz(-6.40)); ctx.lineTo(wx(0), wz(6.40));
      // Center marks
      ctx.moveTo(wx(0), wz(-11.885)); ctx.lineTo(wx(0), wz(-11.55));
      ctx.moveTo(wx(0), wz( 11.885)); ctx.lineTo(wx(0), wz( 11.55));
      ctx.stroke();
    };
    drawLines(g, '#f8fafc', 3.4);
    gn.globalCompositeOperation = 'lighter';
    drawLines(gn, 'rgb(0,0,255)', 3.8);
    gn.globalCompositeOperation = 'source-over';
    return { a: makeTextureFromCanvas(cA), n: makeTextureFromCanvas(cN) };
  }

  const surfTex = { hard: buildCourtTex('hard'), clay: buildCourtTex('clay'), grass: buildCourtTex('grass') };
  const courtMesh = makePlane(22, 38);
  const boxMesh = makeBox(1,1,1);
  const postMesh = makeCylinder(0.06, 0.06, 1, 10);
  const ballMesh = makeSphere(0.068, 12, 16); // slightly enlarged for broadcast readability
  const markMesh = makeCylinder(0.11, 0.11, 0.015, 24);
  const coneMesh = makeCylinder(0.04, 0.55, 1.0, 16, true);

  const TOWERS = [[-16, 18, -22], [16, 18, -22], [-16, 18, 22], [16, 18, 22]];
  const stadiumStatic = [
    // Net posts & white top tape + net mesh
    { mesh: postMesh, m: M4.trs(M4.create(), -6.1, 0.54, 0, 0,0,0, 1, 1.08, 1), albedo: [0.14,0.16,0.20], rough: 0.3, metal: 0.7, castShadow: true },
    { mesh: postMesh, m: M4.trs(M4.create(),  6.1, 0.54, 0, 0,0,0, 1, 1.08, 1), albedo: [0.14,0.16,0.20], rough: 0.3, metal: 0.7, castShadow: true },
    { mesh: boxMesh,  m: M4.trs(M4.create(),  0.0, 0.94, 0, 0,0,0, 12.2, 0.08, 0.06), albedo: [0.96,0.97,0.99], rough: 0.5, castShadow: true },
    { mesh: boxMesh,  m: M4.trs(M4.create(),  0.0, 0.46, 0, 0,0,0, 12.1, 0.90, 0.03), albedo: [0.12,0.14,0.18], rough: 0.7, matType: 3, doubleSided: true },
    // Umpire chair
    { mesh: boxMesh,  m: M4.trs(M4.create(), -7.4, 1.1, 0, 0,0,0, 0.85, 2.2, 0.85), albedo: [0.14,0.18,0.24], rough: 0.45, metal: 0.4, castShadow: true },
    // Packed Animated Championship Stadium Crowd Bowl (matType: 4)
    { mesh: boxMesh, m: M4.trs(M4.create(), 0, 3.6, -24, -0.45, 0, 0, 38, 10, 2.0), albedo: [0.10,0.13,0.20], rough: 0.85, matType: 4, crowdColA: [0.16,0.44,0.34], crowdColB: [0.92,0.90,0.84], crowdGrid: [88, 16] },
    { mesh: boxMesh, m: M4.trs(M4.create(), 0, 3.6,  24,  0.45, 0, 0, 38, 10, 2.0), albedo: [0.10,0.13,0.20], rough: 0.85, matType: 4, crowdColA: [0.16,0.44,0.34], crowdColB: [0.92,0.90,0.84], crowdGrid: [88, 16] },
    { mesh: boxMesh, m: M4.trs(M4.create(), -17, 3.6, 0, 0.45, -Math.PI/2, 0, 48, 10, 2.0), albedo: [0.10,0.13,0.20], rough: 0.85, matType: 4, crowdColA: [0.16,0.44,0.34], crowdColB: [0.92,0.90,0.84], crowdGrid: [108, 16] },
    { mesh: boxMesh, m: M4.trs(M4.create(),  17, 3.6, 0, 0.45,  Math.PI/2, 0, 48, 10, 2.0), albedo: [0.10,0.13,0.20], rough: 0.85, matType: 4, crowdColA: [0.16,0.44,0.34], crowdColB: [0.92,0.90,0.84], crowdGrid: [108, 16] },
  ];
  for (const [tx, ty, tz] of TOWERS) {
    stadiumStatic.push({ mesh: boxMesh, m: M4.trs(M4.create(), tx, ty, tz, 0.45, Math.atan2(-tx,-tz), 0, 3.2, 1.1, 0.4), albedo: [1,1,1], emissive: [5.5,5.8,6.5], rough: 0.2 });
  }

  function evalServe(s, u) {
    if (u <= 0.62) {
      const k = u / 0.62;
      return [
        s.from[0] + (s.bounce[0] - s.from[0])*k,
        (1-k)*(1-k)*s.from[1] + 2*(1-k)*k*s.apex + k*k*s.bounce[1],
        s.from[2] + (s.bounce[2] - s.from[2])*k,
      ];
    }
    const k = (u - 0.62) / 0.38;
    const postApex = s.end[1] * 1.15;
    return [
      s.bounce[0] + (s.end[0] - s.bounce[0])*k,
      (1-k)*(1-k)*s.bounce[1] + 2*(1-k)*k*postApex + k*k*s.end[1],
      s.bounce[2] + (s.end[2] - s.bounce[2])*k,
    ];
  }

  const serveObjs = DATA.serves.map(s => {
    const pts = [];
    for (let i=0;i<=48;i++) pts.push(evalServe(s, i/48));
    return { s, tube: makeTube(pts, u => 0.032 + 0.025*Math.sin(u*Math.PI), 8) };
  });

  const st = { surf: 'hard', mode: 'single', idx: 0, t: 0 };
  ui.camMode = 'baseline';
  document.getElementById('selSurf').addEventListener('change', e => { st.surf = e.target.value; });
  document.querySelectorAll('.mode-btn').forEach(b => b.addEventListener('click', () => {
    st.mode = b.dataset.mode;
    document.querySelectorAll('.mode-btn').forEach(x => x.classList.toggle('is-active', x === b));
  }));
  scrubber.addEventListener('input', () => {
    const u = parseFloat(scrubber.value)/1000;
    st.idx = Math.min(serveObjs.length-1, Math.floor(u*serveObjs.length));
    st.t = (u*serveObjs.length - st.idx)*2.2;
  });

  function updateCam(cur, dt) {
    const damp = 1 - Math.exp(-4.0 * Math.max(dt, 0.016));
    let eye, ctr, fov;
    if (ui.camMode === 'baseline') {
      eye = [0, 7.2, 20.5]; ctr = [0, 0.8, -2.5]; fov = 34;
    } else if (ui.camMode === 'hawkeye') {
      const b = cur.s.bounce;
      eye = [b[0] + (b[0] >= 0 ? 1.8 : -1.8), 0.72, b[2] + 2.4];
      ctr = [b[0], 0.06, b[2]];
      fov = 26;
    } else if (ui.camMode === 'net') {
      eye = [8.6, 2.05, 2.2]; ctr = [0, 0.85, -4.5]; fov = 33;
    } else if (ui.camMode === 'overhead') {
      eye = [0, 26, 2.5]; ctr = [0, 0, -2.0]; fov = 42;
    } else {
      const cy = Math.cos(ui.orbitPitch);
      eye = [ui.orbitTarget[0]+Math.sin(ui.orbitYaw)*cy*ui.orbitDist, Math.max(0.4, ui.orbitTarget[1]+Math.sin(ui.orbitPitch)*ui.orbitDist), ui.orbitTarget[2]+Math.cos(ui.orbitYaw)*cy*ui.orbitDist];
      ctr = ui.orbitTarget; fov = 34;
    }
    const k = (ui.camMode === 'orbit' || ui.camSnap) ? 1 : damp;
    ui.camSnap = false;
    for (let i=0;i<3;i++) { ui.camEye[i]+=(eye[i]-ui.camEye[i])*k; ui.camCtr[i]+=(ctr[i]-ui.camCtr[i])*k; }
    ui.camFov += (fov - ui.camFov) * k;
  }

  let lastNow = performance.now(), fpsA = 0, fpsC = 0;
  window.__FIELD_PBR = {
    getState: () => ({ sport: 'tennis', surf: st.surf, mode: st.mode, idx: st.idx, camMode: ui.camMode }),
    setRenderMode, setCam: setCamBtn, setMode: (m) => { st.mode = m; document.querySelectorAll('.mode-btn').forEach(x => x.classList.toggle('is-active', x.dataset.mode === m)); },
  };

  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastNow)/1000));
    lastNow = now;
    fpsA += dt; fpsC++;
    if (fpsA >= 0.5) { fpsBadge.textContent = Math.round(fpsC/fpsA) + ' fps · GL2'; fpsA=0; fpsC=0; }

    const dur = 2.4;
    if (ui.playing) {
      st.t += dt;
      if (st.t >= dur) { st.t = 0; st.idx = (st.idx + 1) % serveObjs.length; }
      scrubber.value = Math.round(((st.idx + st.t/dur)/serveObjs.length)*1000);
    }

    const tex = surfTex[st.surf];
    const baseRough = st.surf === 'hard' ? 0.36 : (st.surf === 'clay' ? 0.88 : 0.65);
    const opaque = [{ mesh: courtMesh, texA: tex.a, texN: tex.n, rough: baseRough, matType: 1 }, ...stadiumStatic];
    const trans = [];
    const labels = [];

    const cur = serveObjs[st.idx];
    const u = Math.min(1, st.t / 1.45);
    const ball = evalServe(cur.s, u);

    // 16-bone GPU-skinned Server & Returner with bone-locked tennis rackets (hidden in Hawk-Eye line-call macro)
    if (ui.camMode !== 'hawkeye') {
      const srvProg = Math.min(1, u / 0.25);
      const srvJump = Math.sin(srvProg * Math.PI) * 0.32;
      pushPbrPlayer(opaque, {
        x: cur.s.from[0], y: srvJump, z: 12.15 - srvProg * 0.45, yaw: Math.PI,
        crouch: 0.06, leanX: 0.14 + srvProg * 0.16, twistY: -0.35 + srvProg * 0.75,
        armRX: 2.55 - srvProg * 1.45, armRZ: -0.25, elbowR: 0.25 + srvProg * 0.35,
        armLX: 1.45 - srvProg * 0.95, armLZ: 0.28, elbowL: 0.45,
        jersey: [0.95, 0.96, 0.98], accent: [0.14, 0.46, 0.86], pants: [0.12, 0.18, 0.30], shoe: [0.94, 0.95, 0.98],
        racket: true, sleeves: false, skin: [0.78, 0.57, 0.44],
      });
      const rxSign = cur.s.from[0] < 0 ? 1 : -1;
      pushPbrPlayer(opaque, {
        x: rxSign * 2.2, y: 0, z: -12.4, yaw: 0,
        crouch: 0.22, leanX: 0.22, stanceSpread: 0.22,
        armRX: 0.72, armRZ: -0.18, elbowR: 0.85, armLX: 0.70, armLZ: 0.18, elbowL: 0.85,
        jersey: [0.14, 0.22, 0.42], accent: [0.94, 0.74, 0.18], pants: [0.94, 0.95, 0.97], shoe: [0.22, 0.65, 0.95],
        racket: true, sleeves: false, skin: [0.64, 0.43, 0.30],
      });
    }

    const drawList = st.mode === 'all' ? serveObjs : [cur];
    for (const item of drawList) {
      trans.push({ mesh: item.tube, albedo: item.s.col, emissive: item.s.col.map(v=>v*1.5), rough: 0.2, alpha: 0.72, additive: true });
      const b = item.s.bounce;
      const mCol = item.s.isIn ? [0.22, 0.94, 0.55] : [0.98, 0.28, 0.38];
      opaque.push({ mesh: markMesh, m: M4.trs(M4.create(), b[0], 0.015, b[2], 0,0,0, 0.85, 1, 1.55), albedo: mCol, emissive: mCol.map(v=>v*1.2), rough: 0.2 });
      if (ui.camMode !== 'hawkeye') {
        trans.push({ mesh: coneMesh, m: M4.trs(M4.create(), b[0], 0.55, b[2], 0,0,0, 1.0, 1.1, 1.0), albedo: item.s.col, emissive: item.s.col.map(v=>v*0.9), rough: 0.2, alpha: 0.22, additive: true, doubleSided: true });
      }
      labels.push({ x: b[0], y: ui.camMode === 'hawkeye' ? 0.28 : 0.45, z: b[2], text: item.s.mph + ' mph · ' + (item.s.isIn ? 'IN' : 'OUT'), cls: item.s.isIn ? 'gold' : 'rose' });
    }
    if (st.mode !== 'all') {
      opaque.push({ mesh: ballMesh, m: M4.trs(M4.create(), ball[0], ball[1], ball[2], 0,0,0, 1.2,1.2,1.2), albedo: [0.84,0.96,0.18], emissive: [0.45,0.55,0.05], rough: 0.45, castShadow: true });
    }

    calloutPill.innerHTML = '<strong>' + cur.s.mph + ' mph ' + (cur.s.id==='s1'?'Flat Ace':(cur.s.id==='s2'?'Kick Serve':(cur.s.id==='s3'?'Ad Slider':'Body Hammer'))) + '</strong><span class="muted"> · ' + cur.s.call + '</span>';
    hudPrimary.textContent = cur.s.mph + ' MPH · ' + cur.s.rpm + ' RPM · ' + st.surf.toUpperCase();
    hudSecondary.textContent = cur.s.call;
    bannerPill.textContent = 'HAWK-EYE CALL: ' + cur.s.call;
    const isAceCall = (u >= 0.60 && st.mode !== 'all');
    bannerTop.style.opacity = isAceCall ? '1' : '0';

    updateCam(cur, dt);
    const fDist = ui.camMode === 'hawkeye' ? Math.hypot(ui.camEye[0]-cur.s.bounce[0], ui.camEye[1]-cur.s.bounce[1], ui.camEye[2]-cur.s.bounce[2]) : null;
    renderPbrFrame({
      opaqueList: opaque, transList: trans, towers: TOWERS,
      shadowBounds: [-16, 16, -22, 22, 2, 70], shadowCtr: [0, 0, 0],
      ballPos: ball, ballShadowOn: st.mode !== 'all',
      excitement: (isAceCall && cur.s.isIn) ? 0.85 : 0.15,
      focusDist: fDist,
    });
    projectLabels(labels);
    requestAnimationFrame(tick);
  }
  setCamBtn('baseline');
  requestAnimationFrame(tick);
  `;

  const html = buildBroadcastPbrHtml({
    title: 'FIELD · Tennis Hawk-Eye Serve Cones & Surface PBR (Broadcast PBR)',
    brandSub: 'Tennis Hawk-Eye PBR',
    matchBadgeHtml: `<div class="score-bug mono"><span class="swatch" style="background:#d9f99d"></span><strong>CHAMPIONSHIP COURT</strong><span class="muted">Hard / Clay / Grass</span></div>`,
    provenanceHtml: `<span class="p-badge p-inf">HAWK-EYE KINEMATICS · ILLUSTRATIVE SERVES</span><span class="p-badge p-proc">SKINNED PLAYERS · CROWD · DoF</span>`,
    camButtonsHtml: `
      <button data-cam="baseline" class="cam-btn is-active">Broadcast Baseline</button>
      <button data-cam="hawkeye" class="cam-btn">Hawk-Eye Line Call</button>
      <button data-cam="net" class="cam-btn">Net Post Low</button>
      <button data-cam="overhead" class="cam-btn">Overhead Box</button>
      <button data-cam="orbit" class="cam-btn">Free Orbit</button>`,
    extraFooterHtml: `
      <select id="selSurf"><option value="hard">Hardcourt (Blue)</option><option value="clay">Red Clay</option><option value="grass">Grass Court</option></select>
      <div class="seg">
        <button data-mode="single" class="mode-btn is-active">Serve Replay</button>
        <button data-mode="all" class="mode-btn">All Serve Cones</button>
      </div>`,
    wetnessLabel: 'Court Specular Polish',
    defaultWetness: 42,
    dataJson: JSON.stringify(tennisData),
    sceneScript,
  });

  const out = path.join(OUT_DIR, 'tennis_hawkeye_pbr.html');
  fs.writeFileSync(out, html, 'utf8');
  console.log('Built:', path.basename(out), (html.length/1024).toFixed(1), 'KB');
}

// ============================================================================
// 6. GOLF — CHAMPIONSHIP PAR-5 HOLE FLYOVER & WIND SHOT-TRACER PBR
// ============================================================================
function buildGolf() {
  // World units = yards scaled 1:3 (1 world unit = 3 yards, so 535 yd Par-5 fits cleanly in z: -90..+90!)
  // Tee at (0, 0.2, 82), dogleg left fairway landing at (-4, 0.2, -16), water hazard guarding front-right of green, green at (-14, 0.6, -74)
  const golfData = {
    hole: 'Hole 18 · Par 5 · 535 yds',
    shots: [
      { id: 'g1', club: 'Driver · 312 yds', ballMph: 178, apexFt: 104, from: [0, 0.3, 82], to: [-4, 0.2, -16], apex: 16.5, curve: -4.2, col: [0.98, 0.84, 0.18], dur: 4.8 },
      { id: 'g2', club: '4-Iron Approach · 223 yds', ballMph: 144, apexFt: 112, from: [-4, 0.2, -16], to: [-13.2, 0.72, -73.0], apex: 18.0, curve: 2.0, col: [0.22, 0.84, 1.0], dur: 4.4 },
      { id: 'g3', club: 'Eagle Putt · 9 ft (2.1° Break)', ballMph: 9, apexFt: 0, from: [-13.2, 0.72, -73.0], to: [-14.0, 0.72, -76.0], apex: 0.74, curve: 0.55, col: [0.30, 0.96, 0.58], dur: 2.2 },
    ],
  };

  const sceneScript = `
  // Procedural Championship Par-5 Course PBR Texture (Mowed Fairway + Rough + Sand Bunkers + Water + Green)
  function buildGolfTex() {
    const W = 1024, H = 2048;
    const cA = document.createElement('canvas'); cA.width=W; cA.height=H; const g = cA.getContext('2d');
    const cN = document.createElement('canvas'); cN.width=W; cN.height=H; const gn = cN.getContext('2d');
    const AW = 110, AH = 210;
    const wx = x => ((x + AW*0.5)/AW)*W, wz = z => ((z + AH*0.5)/AH)*H;
    const sx = W/AW, sz = H/AH;

    // Deep championship rough base
    g.fillStyle = '#15361a'; g.fillRect(0,0,W,H);

    // Mowed curved Par-5 fairway corridor
    g.save();
    g.beginPath();
    g.moveTo(wx(-8), wz(88)); g.quadraticCurveTo(wx(-16), wz(25), wx(-18), wz(-22));
    g.quadraticCurveTo(wx(-22), wz(-58), wx(-26), wz(-82));
    g.lineTo(wx(-2), wz(-82)); g.quadraticCurveTo(wx(6), wz(-45), wx(10), wz(-14));
    g.quadraticCurveTo(wx(14), wz(32), wx(8), wz(88)); g.closePath();
    g.clip();
    for (let i=0;i<42;i++) {
      g.fillStyle = (i%2===0) ? '#26612a' : '#2f7232';
      g.fillRect(0, i*(H/42), W, H/42 + 1);
    }
    g.restore();

    // Tee box manicured rectangle
    g.fillStyle = '#337c36'; g.fillRect(wx(-5), wz(78), 10*sx, 9*sz);

    // Sculpted white-sand bunkers guarding landing zone & left of green
    g.fillStyle = '#e5d4b3';
    for (const [bx, bz, rx, rz] of [[-16, -8, 4.5, 8.5], [11, -24, 4.0, 7.0], [-24, -74, 4.8, 7.5]]) {
      g.beginPath(); g.ellipse(wx(bx), wz(bz), rx*sx, rz*sz, 0.25, 0, Math.PI*2); g.fill();
      g.strokeStyle = '#c9b48d'; g.lineWidth = 5; g.stroke();
    }

    // Mirror-gloss Water Hazard guarding front-right of the 18th green!
    g.fillStyle = '#0c304a';
    g.beginPath(); g.ellipse(wx(6), wz(-62), 18*sx, 22*sz, -0.2, 0, Math.PI*2); g.fill();
    g.strokeStyle = '#8b7b62'; g.lineWidth = 4; g.stroke();

    // Championship Bentgrass Green
    g.fillStyle = '#37883a';
    g.beginPath(); g.ellipse(wx(-14), wz(-74), 10.5*sx, 9.5*sz, 0.15, 0, Math.PI*2); g.fill();

    // Normal & roughness map (water = mirror-smooth low roughness 12; sand = high 235; green = silky 65)
    const rand = mulberry32(18535);
    const iA = g.getImageData(0,0,W,H), dA = iA.data;
    const iN = gn.createImageData(W,H), dN = iN.data;
    for (let y=0;y<H;y++) {
      const zW = (y/H - 0.5)*AH;
      for (let x=0;x<W;x++) {
        const xW = (x/W - 0.5)*AW;
        const k = (y*W+x)*4;
        const isWater = dA[k+2] > dA[k+1] && dA[k] < 35;
        const isSand  = dA[k] > 180 && dA[k+1] > 160;
        const gr = isWater ? 0 : (rand()-0.5)*11;
        dA[k]   = Math.max(0, Math.min(255, dA[k]+gr));
        dA[k+1] = Math.max(0, Math.min(255, dA[k+1]+gr));
        dN[k]   = Math.max(0, Math.min(255, 128 + (isWater ? Math.sin(xW*1.8+zW*2.2)*8 : Math.sin(xW*2.4)*16 + (rand()-0.5)*14)));
        dN[k+1] = Math.max(0, Math.min(255, 128 + (isWater ? Math.cos(zW*2.0)*8 : Math.cos(zW*2.4)*16 + (rand()-0.5)*14)));
        dN[k+2] = 0;
        dN[k+3] = isWater ? 8 : (isSand ? 235 : 85);
      }
    }
    g.putImageData(iA, 0, 0); gn.putImageData(iN, 0, 0);
    return { a: makeTextureFromCanvas(cA), n: makeTextureFromCanvas(cN) };
  }

  const gTex = buildGolfTex();
  const groundMesh = makePlane(110, 210);
  const greenMound = makeCylinder(9.5, 11.2, 0.72, 48);
  const cupMesh = makeCylinder(0.22, 0.22, 0.04, 16);
  const pinMesh = makeCylinder(0.06, 0.06, 3.6, 8);
  const flagMesh = makeBox(1.1, 0.65, 0.05);
  const trunkMesh = makeCylinder(0.28, 0.42, 3.2, 8);
  const canopyMesh = makeCylinder(0.2, 3.2, 9.5, 10);
  const ballMesh = makeSphere(0.32, 12, 16);
  const boxMesh = makeBox(1,1,1);

  // Build glowing topographic green-reading slope contour grid on the 18th green (center -14, 0.75, -74)
  const greenGridLines = [];
  const gx0 = -14.0, gz0 = -74.0, gRad = 8.4;
  for (let o = -6; o <= 6; o += 2) {
    const span = Math.sqrt(Math.max(0, gRad*gRad - o*o));
    if (span < 1.0) continue;
    // East-West & North-South contour grid lines across green surface
    greenGridLines.push({ mesh: boxMesh, m: M4.trs(M4.create(), gx0, 0.75, gz0 + o, 0,0,0, span*2, 0.03, 0.06), albedo: [0.35, 0.96, 0.65], emissive: [0.22, 0.95, 0.55], rough: 0.2, alpha: 0.48, additive: true });
    greenGridLines.push({ mesh: boxMesh, m: M4.trs(M4.create(), gx0 + o, 0.75, gz0, 0,0,0, 0.06, 0.03, span*2), albedo: [0.35, 0.96, 0.65], emissive: [0.22, 0.95, 0.55], rough: 0.2, alpha: 0.48, additive: true });
  }
  // Subtle elevation contour rings highlighting the 2.1 deg break toward the water hazard
  for (const r of [2.6, 5.2, 7.6]) {
    const pts = [];
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      pts.push([gx0 + Math.cos(a)*r, 0.76, gz0 + Math.sin(a)*r]);
    }
    greenGridLines.push({ mesh: makeTube(pts, 0.045, 5), albedo: [0.98, 0.82, 0.22], emissive: [0.85, 0.65, 0.15], rough: 0.2, alpha: 0.42, additive: true });
  }

  const TOWERS = [[-45, 55, 40], [45, 55, 40], [-45, 55, -75], [45, 55, -75]];
  const staticList = [
    { mesh: groundMesh, texA: gTex.a, texN: gTex.n, rough: 0.64, matType: 1 },
    // Smooth 48-seg elevated green platform + cup + pin + flag
    { mesh: greenMound, m: M4.trs(M4.create(), -14, 0.36, -74, 0,0,0, 1,1,1), albedo: [0.22,0.54,0.23], rough: 0.52 },
    { mesh: cupMesh, m: M4.trs(M4.create(), -14.0, 0.725, -76.0, 0,0,0, 1,1,1), albedo: [0.04,0.05,0.06], rough: 0.9 },
    { mesh: pinMesh, m: M4.trs(M4.create(), -14.0, 2.5, -76.0, 0,0,0, 1,1,1), albedo: [0.96,0.97,0.98], rough: 0.25, metal: 0.4, castShadow: true },
    { mesh: flagMesh, m: M4.trs(M4.create(), -13.4, 3.95, -76.0, 0,0,0, 1,1,1), albedo: [0.92,0.16,0.18], emissive: [0.28,0.03,0.03], rough: 0.55 },
    // Championship 18th-Green Hospitality & Animated Spectator Gallery Grandstands!
    { mesh: boxMesh, m: M4.trs(M4.create(), -14, 3.4, -90, -0.42, 0, 0, 26, 7.5, 2.0), albedo: [0.14,0.18,0.16], rough: 0.85, matType: 4, crowdColA: [0.16,0.52,0.28], crowdColB: [0.95,0.88,0.68], crowdGrid: [64, 14] },
    { mesh: boxMesh, m: M4.trs(M4.create(), -31, 3.4, -74, 0.42, -Math.PI/2, 0, 22, 7.5, 2.0), albedo: [0.14,0.18,0.16], rough: 0.85, matType: 4, crowdColA: [0.16,0.52,0.28], crowdColB: [0.95,0.88,0.68], crowdGrid: [54, 14] },
  ];
  // Championship cypress/pine tree corridor framing the hole
  const randT = mulberry32(1818);
  const treeCoords = [];
  for (let z = 82; z >= -86; z -= 11) {
    treeCoords.push([-32 - randT()*12, z + (randT()-0.5)*5]);
    if (z > -38 || z < -82) treeCoords.push([24 + randT()*12, z + (randT()-0.5)*5]);
  }
  for (const [tx, tz] of treeCoords) {
    const sc = 0.85 + randT()*0.55;
    staticList.push({ mesh: trunkMesh, m: M4.trs(M4.create(), tx, 1.5*sc, tz, 0,0,0, sc, sc, sc), albedo: [0.32,0.22,0.15], rough: 0.9, castShadow: true });
    staticList.push({ mesh: canopyMesh, m: M4.trs(M4.create(), tx, 6.2*sc, tz, 0,0,0, sc, sc, sc), albedo: [0.10,0.26,0.13], rough: 0.85, castShadow: true });
  }

  // Interactive Wind State (bends flight path smoothly while chaining landing -> next shot cleanly!)
  const st = { windMph: 11, windDeg: 35, idx: 0, t: 0, phase: 0 };
  ui.camMode = 'flyover';
  setLightMode('dusk'); // Golden hour golf is iconic!

  // Compute seamlessly chained wind-adjusted waypoints so Shot 1 -> Shot 2 -> Shot 3 never disconnect!
  let chainedShots = [];
  function evalShotPoint(cs, u) {
    const isPutt = cs.s.id === 'g3';
    const bend = Math.sin(u * Math.PI);
    const x = cs.from[0] + (cs.to[0] - cs.from[0])*u + bend * (cs.s.curve + cs.midWindX);
    const z = cs.from[2] + (cs.to[2] - cs.from[2])*u + bend * cs.midWindZ;
    const y = isPutt ? 0.77 : ((1-u)*(1-u)*cs.from[1] + 2*(1-u)*u*cs.s.apex + u*u*cs.to[1]);
    return [x, y, z];
  }

  let shotTubes = [];
  function rebuildTracers() {
    const wRad = st.windDeg * Math.PI / 180;
    const wx = Math.cos(wRad) * st.windMph;
    const wz = Math.sin(wRad) * st.windMph;
    const s0 = DATA.shots[0], s1 = DATA.shots[1], s2 = DATA.shots[2];
    const p0 = [...s0.from];
    const p1 = [Math.max(-13, Math.min(5, s0.to[0] + wx * 0.22)), s0.to[1], s0.to[2] + wz * 0.18];
    const gxOff = Math.max(-4.5, Math.min(4.5, (s1.to[0] - (-14)) + wx * 0.14));
    const gzOff = Math.max(-4.5, Math.min(4.5, (s1.to[2] - (-74)) + wz * 0.12));
    const p2 = [-14.0 + gxOff, 0.76, -74.0 + gzOff];
    const p3 = [...s2.to];
    chainedShots = [
      { s: s0, from: p0, to: p1, midWindX: wx * 0.16, midWindZ: wz * 0.08 },
      { s: s1, from: p1, to: p2, midWindX: wx * 0.14, midWindZ: wz * 0.08 },
      { s: s2, from: p2, to: p3, midWindX: 0, midWindZ: 0 },
    ];
    shotTubes = chainedShots.map(cs => {
      const pts = [];
      for (let i=0;i<=44;i++) pts.push(evalShotPoint(cs, i/44));
      return { cs, s: cs.s, tube: makeTube(pts, u => (cs.s.id==='g3' ? 0.075 : 0.15 + 0.16*Math.sin(u*Math.PI)), 8), end: pts[pts.length-1] };
    });
  }
  rebuildTracers();

  bindSlider('slWind', 'valWind', n => Math.round(n)+' mph', n => { st.windMph = n; rebuildTracers(); });
  bindSlider('slWindDir', 'valWindDir', n => Math.round(n)+'°', n => { st.windDeg = n; rebuildTracers(); });
  scrubber.addEventListener('input', () => {
    const u = parseFloat(scrubber.value)/1000;
    st.idx = Math.min(shotTubes.length-1, Math.floor(u*shotTubes.length));
    st.t = (u*shotTubes.length - st.idx)*DATA.shots[st.idx].dur;
  });

  function updateCam(ball, dt) {
    const damp = 1 - Math.exp(-3.4 * Math.max(dt, 0.016));
    let eye, ctr, fov;
    if (ui.camMode === 'flyover') {
      const p = (st.phase * 0.055) % 1.0;
      const zCam = 98 - p * 145;
      eye = [12 - p * 18, 22 - p * 9, zCam];
      ctr = [-8, 1.0, zCam - 48];
      fov = 38;
    } else if (ui.camMode === 'tee') {
      eye = [2.5, 2.8, 94]; ctr = [-6, 5.5, -18]; fov = 32;
    } else if (ui.camMode === 'approach') {
      eye = [-2.0, 5.5, 4.0]; ctr = [-13.5, 2.0, -74.0]; fov = 30;
    } else if (ui.camMode === 'green') {
      eye = [-4.0, 6.8, -56.5]; ctr = [-14.0, 1.0, -74.5]; fov = 35;
    } else {
      const cy = Math.cos(ui.orbitPitch);
      eye = [ui.orbitTarget[0]+Math.sin(ui.orbitYaw)*cy*ui.orbitDist, Math.max(1.5, ui.orbitTarget[1]+Math.sin(ui.orbitPitch)*ui.orbitDist), ui.orbitTarget[2]+Math.cos(ui.orbitYaw)*cy*ui.orbitDist];
      ctr = ui.orbitTarget; fov = 36;
    }
    const k = (ui.camMode === 'orbit' || ui.camSnap) ? 1 : damp;
    ui.camSnap = false;
    for (let i=0;i<3;i++) { ui.camEye[i]+=(eye[i]-ui.camEye[i])*k; ui.camCtr[i]+=(ctr[i]-ui.camCtr[i])*k; }
    ui.camFov += (fov - ui.camFov) * k;
  }

  let lastNow = performance.now(), fpsA = 0, fpsC = 0;
  window.__FIELD_PBR = {
    getState: () => ({ sport: 'golf', hole: DATA.hole, windMph: st.windMph, idx: st.idx, camMode: ui.camMode }),
    setRenderMode, setCam: setCamBtn,
  };

  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastNow)/1000));
    lastNow = now;
    fpsA += dt; fpsC++;
    if (fpsA >= 0.5) { fpsBadge.textContent = Math.round(fpsC/fpsA) + ' fps · GL2'; fpsA=0; fpsC=0; }

    const cur = shotTubes[st.idx];
    if (ui.playing) {
      st.phase += dt;
      st.t += dt;
      if (st.t >= cur.s.dur) { st.t = 0; st.idx = (st.idx + 1) % shotTubes.length; }
      scrubber.value = Math.round(((st.idx + st.t/cur.s.dur)/shotTubes.length)*1000);
    }

    const opaque = [...staticList];
    const trans = [...greenGridLines];
    const labels = [];

    // 16-Bone GPU-Skinned Golfer swinging on the active shot's tee/approach/green spot!
    const u = Math.min(1, st.t / (cur.s.dur * 0.85));
    const sw = Math.min(1, u / 0.18);
    const gFrom = cur.cs.from;
    const gTo = cur.cs.to;
    const shotYaw = Math.atan2(gTo[0] - gFrom[0], gTo[2] - gFrom[2]);
    const isPutt = cur.s.id === 'g3';
    pushPbrPlayer(opaque, {
      scale: 1.45,
      x: gFrom[0] - Math.cos(shotYaw) * 0.95, y: Math.max(0, gFrom[1] - 0.15), z: gFrom[2] + Math.sin(shotYaw) * 0.95,
      yaw: shotYaw + Math.PI * 0.5,
      crouch: 0.12, leanX: isPutt ? 0.36 : 0.24, twistY: isPutt ? 0.0 : (-0.65 + sw * 1.55),
      armRX: isPutt ? 0.52 : (0.55 + sw * 1.45), armRZ:  0.22, elbowR: isPutt ? 0.45 : (0.45 + sw * 0.45),
      armLX: isPutt ? 0.52 : (0.55 + sw * 1.35), armLZ: -0.22, elbowL: isPutt ? 0.45 : (0.35 + sw * 0.55),
      jersey: [0.84, 0.14, 0.18], accent: [0.96, 0.96, 0.98], pants: [0.14, 0.16, 0.20], capCol: [0.95, 0.96, 0.98],
      shoe: [0.95, 0.96, 0.98], longPants: true, club: true, skin: [0.78, 0.58, 0.45],
    });

    // Draw all 3 chained Eagle-sequence tracers (active brightest, non-stacking label)
    for (let i = 0; i < shotTubes.length; i++) {
      const sh = shotTubes[i];
      const active = (i === st.idx);
      trans.push({ mesh: sh.tube, albedo: sh.s.col, emissive: sh.s.col.map(v=>v*(active?1.75:0.70)), rough: 0.2, alpha: active ? 0.84 : 0.36, additive: true });
      if (active) {
        labels.push({ x: sh.end[0], y: sh.end[1] + 2.2, z: sh.end[2], text: sh.s.club, cls: 'gold' });
      }
    }
    if (st.idx !== 2 && ui.camMode === 'green') {
      labels.push({ x: -14.0, y: 4.4, z: -76.0, text: '18th Pin · 2.1° R→L Slope', cls: 'cyan' });
    }
    const ball = evalShotPoint(cur.cs, u);
    opaque.push({ mesh: ballMesh, m: M4.trs(M4.create(), ball[0], ball[1], ball[2], 0,0,0, 1.3,1.3,1.3), albedo: [1,1,1], emissive: [1.5,1.4,0.8], rough: 0.2, castShadow: true });

    // Live 3D wind ribbons across the water hazard & fairway
    if (st.windMph > 1) {
      const wRad = st.windDeg * Math.PI / 180;
      const wx = Math.cos(wRad), wz = Math.sin(wRad), yaw = Math.atan2(wx, wz);
      for (let i=0;i<10;i++) {
        const ph = ((st.phase * st.windMph * 0.035) + i*0.23) % 1.0;
        const x = -18 + (i%3)*18 + (ph-0.5)*28*wx;
        const z = 55 - Math.floor(i/3)*48 + (ph-0.5)*28*wz;
        trans.push({ mesh: boxMesh, m: M4.trs(M4.create(), x, 7 + (i%3)*3.5, z, 0, yaw, 0, 0.14, 0.14, 6 + st.windMph*0.35), albedo: [0.7,0.92,1.0], emissive: [0.35,0.75,1.15], rough: 0.2, alpha: 0.32, additive: true });
      }
    }

    calloutPill.innerHTML = '<strong>' + cur.s.club + '</strong><span class="muted"> · Ball ' + cur.s.ballMph + ' mph · Wind ' + Math.round(st.windMph) + ' mph</span>';
    hudPrimary.textContent = DATA.hole + ' · ' + cur.s.club;
    hudSecondary.textContent = 'Wind: ' + Math.round(st.windMph) + ' mph @ ' + Math.round(st.windDeg) + '° · Green Slope Grid Active';

    updateCam(ball, dt);
    const isEagleCheer = (st.idx === 2 && u > 0.72);
    renderPbrFrame({
      opaqueList: opaque, transList: trans, towers: TOWERS,
      shadowBounds: [-55, 55, -100, 100, 5, 210], shadowCtr: [-5, 0, 0],
      ballPos: ball, ballShadowOn: true,
      excitement: isEagleCheer ? 1.0 : 0.20,
    });
    projectLabels(labels);
    requestAnimationFrame(tick);
  }
  setCamBtn('flyover');
  requestAnimationFrame(tick);
  `;

  const html = buildBroadcastPbrHtml({
    title: 'FIELD · Golf Par-5 Hole Flyover & Wind Shot-Tracer (Broadcast PBR)',
    brandSub: 'Golf Flyover PBR',
    matchBadgeHtml: `<div class="score-bug mono"><span class="swatch" style="background:#34d399"></span><strong>HOLE 18 · PAR 5</strong><span class="muted">535 yds</span></div>`,
    provenanceHtml: `<span class="p-badge p-inf">SHOT TRACER · ILLUSTRATIVE EAGLE SEQUENCE</span><span class="p-badge p-proc">COURSE & WATER: PROCEDURAL PBR</span>`,
    camButtonsHtml: `
      <button data-cam="flyover" class="cam-btn is-active">Hole Flyover</button>
      <button data-cam="tee" class="cam-btn">Tee Tracer</button>
      <button data-cam="approach" class="cam-btn">Approach Over Water</button>
      <button data-cam="green" class="cam-btn">18th Green</button>
      <button data-cam="orbit" class="cam-btn">Free Orbit</button>`,
    inspectorExtraHtml: `
      <div class="ins-sec">
        <div class="ins-row">
          <div class="ins-lbl"><span class="muted">Course Wind Speed</span><span id="valWind" class="mono">11 mph</span></div>
          <input id="slWind" type="range" min="0" max="26" value="11" />
        </div>
        <div class="ins-row">
          <div class="ins-lbl"><span class="muted">Wind Direction</span><span id="valWindDir" class="mono">35°</span></div>
          <input id="slWindDir" type="range" min="0" max="360" value="35" />
        </div>
      </div>`,
    wetnessLabel: 'Water & Fairway Dew',
    defaultWetness: 52,
    dataJson: JSON.stringify(golfData),
    sceneScript,
  });

  const out = path.join(OUT_DIR, 'golf_flyover_tracer_pbr.html');
  fs.writeFileSync(out, html, 'utf8');
  console.log('Built:', path.basename(out), (html.length/1024).toFixed(1), 'KB');
}

buildTennis();
buildGolf();

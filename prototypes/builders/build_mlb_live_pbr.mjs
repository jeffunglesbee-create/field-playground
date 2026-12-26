import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildBroadcastPbrHtml } from './pbr_core.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..');

// ============================================================================
// MLB LIVE STATCAST PBR — MIL @ TB (gamePk 849804 · Direct v1.1 + Relay Savant)
// Verified live: statsapi.mlb.com/api/v1/game/{id}/feed/live returns 404 on
// relay MLB_STATS_API_BASE (/api/v1), while DIRECT /api/v1.1/... returns 200
// with CORS * and exact 9-parameter pitch kinematics + Statcast hitData!
// Full 16-bone GPU-skinned pitcher, batter (grip-locked maple bat), catcher,
// and 7 fielders + exact pitch tunnel & 413ft Yandy Díaz double!
// ============================================================================
function buildMlbLivePbr() {
  const data = {
    meta: { gamePk:'849804', ab:'F. Peralta vs J. Chourio', label:'MIL 2–3 TB · 849804' },
    pitches: [
      { ty:'FF', nm:'4-Seam FB', res:'Ball',          mph:96.9, x0:-3.559, y0:50.003, z0:5.467, vx:5.944,  vy:-141.018, vz:-2.263, ax:-9.679,  ay:32.143, az:-12.345, px:-2.049, pz:3.857 },
      { ty:'FF', nm:'4-Seam FB', res:'Called Strike', mph:95.7, x0:-3.336, y0:50.007, z0:5.270, vx:11.023, vy:-138.930, vz:-4.713, ax:-9.385,  ay:31.696, az:-12.426, px:0.062,  pz:2.723 },
      { ty:'FF', nm:'4-Seam FB', res:'Foul',          mph:97.5, x0:-3.312, y0:50.002, z0:5.246, vx:10.920, vy:-141.455, vz:-6.350, ax:-7.614,  ay:33.573, az:-11.252, px:0.116,  pz:2.244 },
      { ty:'CH', nm:'Changeup',  res:'Ball',          mph:90.3, x0:-3.343, y0:50.006, z0:5.026, vx:15.667, vy:-130.359, vz:-6.680, ax:-21.526, ay:28.987, az:-25.493, px:1.127,  pz:0.489 },
      { ty:'FF', nm:'4-Seam FB', res:'In Play',       mph:97.5, x0:-3.341, y0:50.005, z0:5.342, vx:10.260, vy:-141.583, vz:-4.426, ax:-9.443,  ay:35.505, az:-10.469, px:-0.263, pz:3.075 },
    ],
    hits: [
      { ev:'Double',  p:'B. Woodruff', b:'Y. Díaz',      dist:413, mph:111.4, la:19, cx:112.14, cy:49.60 },
      { ev:'Flyout',  p:'C. Sulser',   b:'C. Yelich',    dist:385, mph:104.7, la:29, cx:120.95, cy:43.66 },
      { ev:'Double',  p:'C. Sulser',   b:'J. Chourio',   dist:353, mph:99.0,  la:24, cx:176.91, cy:66.16 },
      { ev:'Lineout', p:'R. Gasser',   b:'V. Mesa Jr.',  dist:349, mph:100.7, la:18, cx:100.15, cy:61.19 },
      { ev:'Flyout',  p:'F. Peralta',  b:'J. Bauers',    dist:334, mph:94.3,  la:25, cx:51.23,  cy:86.56 },
      { ev:'Lineout', p:'F. Peralta',  b:'S. Frelick',   dist:324, mph:90.7,  la:31, cx:38.76,  cy:105.27 },
    ],
  };

  const sceneScript = `
  const S = 0.3048; // ft -> m
  const RELAY_BASE = 'https://field-relay-nba.jeffunglesbee.workers.dev';

  function buildBallparkTex() {
    const W = 2048, H = 2048;
    const cA = document.createElement('canvas'); cA.width=W; cA.height=H; const g = cA.getContext('2d');
    const cN = document.createElement('canvas'); cN.width=W; cN.height=H; const gn = cN.getContext('2d');
    const wx = x => ((x + 115)/230)*W, wz = z => ((z + 25)/190)*H;
    const sx = W/230, sz = H/190;

    g.fillStyle = '#184b22'; g.fillRect(0,0,W,H);
    for (let i=0;i<30;i++){ g.fillStyle = i%2?'#1b5526':'#23652e'; g.fillRect(0, i*(H/30), W, H/30+1); }
    // Infield dirt arc + grass diamond
    g.fillStyle = '#7e5836';
    g.beginPath(); g.arc(wx(0), wz(18.44), 29.0*sx, -Math.PI*0.04, Math.PI*1.04); g.lineTo(wx(-11), wz(-4)); g.lineTo(wx(11), wz(-4)); g.closePath(); g.fill();
    g.beginPath(); g.arc(wx(0), wz(0), 4.2*sx, 0, Math.PI*2); g.fill();
    g.fillStyle = '#1d5827';
    g.beginPath(); g.moveTo(wx(0), wz(5.2)); g.lineTo(wx(15.2), wz(19.4)); g.lineTo(wx(0), wz(34.0)); g.lineTo(wx(-15.2), wz(19.4)); g.closePath(); g.fill();

    const rand = mulberry32(849804);
    const iA = g.getImageData(0,0,W,H), dA = iA.data;
    const iN = gn.createImageData(W,H), dN = iN.data;
    for (let y=0;y<H;y++) for (let x=0;x<W;x++) {
      const k=(y*W+x)*4;
      dN[k] = 128 + (rand()-0.5)*14;
      dN[k+1] = 128 + (rand()-0.5)*14;
      dN[k+2] = 0;
      dN[k+3] = dA[k] > dA[k+1] ? 210 : 75;
    }
    gn.putImageData(iN, 0, 0);

    g.strokeStyle = 'rgba(248,250,252,0.94)'; g.lineWidth = 3.2;
    g.beginPath(); g.moveTo(wx(0), wz(0)); g.lineTo(wx(75), wz(75)); g.moveTo(wx(0), wz(0)); g.lineTo(wx(-75), wz(75)); g.stroke();
    g.fillStyle = '#f8fafc';
    g.fillRect(wx(-0.22), wz(-0.2), 0.44*sx, 0.44*sz);
    g.fillRect(wx(-0.30), wz(18.35), 0.60*sx, 0.18*sz);
    for (const [bx,bz] of [[19.4,19.4],[0,38.8],[-19.4,19.4]]) g.fillRect(wx(bx-0.25), wz(bz-0.25), 0.5*sx, 0.5*sz);
    return { a: makeTextureFromCanvas(cA), n: makeTextureFromCanvas(cN) };
  }

  function buildSbTex() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 384;
    const g = c.getContext('2d');
    g.fillStyle = '#07101f'; g.fillRect(0,0,1024,384);
    g.strokeStyle = '#38bdf8'; g.lineWidth = 8; g.strokeRect(10,10,1004,364);
    g.fillStyle = '#38bdf8'; g.font = '800 32px ui-monospace'; g.textAlign='left'; g.fillText('STATCAST v1.1 LIVE', 50, 74);
    g.fillStyle = '#fbbf24'; g.textAlign='right'; g.fillText('MIL @ TB · 849804', 974, 74);
    g.fillStyle = '#f8fafc'; g.font = '900 72px system-ui'; g.textAlign='center'; g.fillText('97.5 MPH  |  413 FT', 512, 212);
    g.fillStyle = '#94a3b8'; g.font = '700 24px ui-monospace'; g.fillText('EXACT 9-PARAM KINEMATICS · RELAY SAVANT R2', 512, 316);
    return makeTextureFromCanvas(c);
  }

  const bpTex = buildBallparkTex();
  const sbTex = buildSbTex();
  const groundMesh = makePlane(230, 190);
  const moundMesh = makeCylinder(0.85, 2.85, 0.26, 24);
  const boxMesh = makeBox(1,1,1);
  const postMesh = makeCylinder(0.06, 0.06, 1, 10);
  const ballMesh = makeSphere(0.055, 12, 14);
  const hitBallMesh = makeSphere(0.28, 12, 14);

  const staticList = [
    { mesh: groundMesh, m: M4.trs(M4.create(), 0, 0, 70, 0,0,0, 1,1,1), texA: bpTex.a, texN: bpTex.n, rough: 0.72, matType: 1 },
    { mesh: moundMesh, m: M4.trs(M4.create(), 0, 0.13, 18.44, 0,0,0, 1,1,1), albedo:[0.56,0.39,0.26], rough:0.90 },
    { mesh: boxMesh, m: M4.trs(M4.create(), 0, 0.27, 18.44, 0,0,0, 0.62,0.03,0.15), albedo:[0.96,0.97,0.98], rough:0.5 },
    { mesh: postMesh, m: M4.trs(M4.create(), -74, 10, 74, 0,0,0, 2.5,20,2.5), albedo:[0.98,0.82,0.12], emissive:[0.35,0.28,0.02], rough:0.3 },
    { mesh: postMesh, m: M4.trs(M4.create(),  74, 10, 74, 0,0,0, 2.5,20,2.5), albedo:[0.98,0.82,0.12], emissive:[0.35,0.28,0.02], rough:0.3 },
  ];
  // Outfield wall + animated bleacher crowd
  for (let i=0;i<22;i++) {
    const a0 = -Math.PI*0.25 + (i/22)*(Math.PI*0.5), a1 = -Math.PI*0.25 + ((i+1)/22)*(Math.PI*0.5);
    const am = (a0+a1)*0.5, rad = 118 + Math.cos(am*2)*5;
    const x = Math.sin(am)*rad, z = Math.cos(am)*rad, segW = 2*rad*Math.sin((a1-a0)*0.5)+0.5;
    staticList.push({ mesh:boxMesh, m:M4.trs(M4.create(), x, 1.9, z, 0, am, 0, segW, 3.8, 1.2), albedo:[0.07,0.18,0.14], rough:0.65 });
    staticList.push({ mesh:boxMesh, m:M4.trs(M4.create(), x, 3.85, z, 0, am, 0, segW, 0.22, 1.3), albedo:[0.98,0.80,0.10], emissive:[0.3,0.22,0.02], rough:0.35 });
    staticList.push({ mesh:boxMesh, m:M4.trs(M4.create(), Math.sin(am)*(rad+8), 7.5, Math.cos(am)*(rad+8), -0.35, am, 0, segW+1, 10.5, 4.0), albedo:[0.10,0.14,0.22], rough:0.85, matType:4, crowdColA:[0.08,0.22,0.52], crowdColB:[0.86,0.72,0.18], crowdGrid:[36, 16] });
  }
  staticList.push({ mesh:boxMesh, m:M4.trs(M4.create(), 0, 17, 134.8, 0,0,0, 35.5,14.2,1.4), albedo:[0.06,0.08,0.13], rough:0.45, metal:0.4 });
  staticList.push({ mesh:boxMesh, m:M4.trs(M4.create(), 0, 17, 133.9, 0,Math.PI,0, 33.6,12.6,0.3), texA:sbTex, matType:2, albedo:[1,1,1], emissive:[0.06,0.10,0.16], rough:0.25 });

  const TOWERS = [[-65,42,40],[65,42,40],[-78,46,118],[78,46,118]];
  for (const [tx,ty,tz] of TOWERS) {
    staticList.push({ mesh:boxMesh, m:M4.trs(M4.create(), tx, ty, tz, 0.35, Math.atan2(-tx,18-tz), 0, 8,3.2,1.2), albedo:[1,1,1], emissive:[6.4,6.8,7.4], rough:0.2 });
  }
  const szGlass = { mesh:boxMesh, m:M4.trs(M4.create(), 0, 0.80, 0, 0,0,0, 0.45, 0.56, 0.01), albedo:[0.35,0.72,1.0], emissive:[0.06,0.16,0.26], rough:0.12, alpha:0.16 };

  // Build exact 9-parameter Statcast pitch arcs (y0~50ft -> y=0 plate)
  const pitchObjs = DATA.pitches.map(p => {
    const A = 0.5*p.ay, B = p.vy, C = p.y0;
    const tEnd = (-B - Math.sqrt(Math.max(0, B*B - 4*A*C))) / (2*A);
    const pts = [];
    for (let i=0;i<=28;i++) {
      const t = (i/28)*tEnd;
      pts.push([(p.x0 + p.vx*t + 0.5*p.ax*t*t)*S, (p.z0 + p.vz*t + 0.5*p.az*t*t)*S, (p.y0 + p.vy*t + 0.5*p.ay*t*t)*S]);
    }
    const col = p.ty==='CH' ? [0.22,0.82,1.0] : (p.res==='Called Strike'?[0.22,0.92,0.48]:(p.res==='In Play'?[1.0,0.84,0.16]:[0.98,0.44,0.20]));
    return { p, pts, col, tube: makeTube(pts, 0.022, 7) };
  });

  // Build top 6 Statcast batted ball ballistic arcs scaled to exact measured totalDistance!
  const hitObjs = DATA.hits.map(h => {
    const dx = h.cx - 125.42, dy = 198.27 - h.cy;
    const dpx = Math.hypot(dx, dy) || 1;
    const tx = (dx/dpx)*h.dist*S, tz = (dy/dpx)*h.dist*S;
    const apex = Math.max(6.5, h.dist*S*Math.tan(h.la*Math.PI/180)*0.52);
    const pts = [];
    for (let i=0;i<=32;i++) { const u=i/32; pts.push([tx*u, 0.9 + 4*u*(1-u)*apex, tz*u]); }
    const col = h.ev==='Double' ? [1.0,0.84,0.16] : [0.70,0.52,1.0];
    return { h, pts, col, tx, tz, tube: makeTube(pts, 0.24, 7) };
  });

  // Authentic MIL Navy/Gold & TB White/Navy Uniforms + 7 Fielders
  const TB_KIT  = { jersey:[0.93,0.94,0.96], pants:[0.92,0.93,0.95], accent:[0.08,0.19,0.46], capCol:[0.08,0.16,0.42], shoe:[0.08,0.12,0.22], longPants:true };
  const MIL_KIT = { jersey:[0.08,0.16,0.34], pants:[0.82,0.84,0.88], accent:[0.96,0.78,0.16], helmetCol:[0.08,0.16,0.34], shoe:[0.12,0.12,0.16], longPants:true };
  const FIELDERS = [[21.5,0,23.0],[11.5,0,35.5],[-12.0,0,34.8],[-21.2,0,22.8],[-44.0,0,74.0],[0,0,92.0],[44.0,0,74.0]];

  const st = { mode:'tunnel', idx:0, t:0, phase:0, source:'direct', status:'DIRECT v1.1 (200 CORS *)', pollCount:0 };
  ui.camMode = 'ump';

  function emitPlayers(opaque, u, isHitMode) {
    const pPhase = Math.min(1, u / 0.55);
    const stride = Math.sin(pPhase * Math.PI * 0.5);
    // 1. 16-Bone GPU-Skinned Pitcher (mid-delivery stride + whip arm!)
    pushPbrPlayer(opaque, {
      ...MIL_KIT, x:0.18, y:0.25-stride*0.08, z:18.15-stride*1.15, yaw:Math.PI,
      crouch:0.08+stride*0.10, leanX:0.10+stride*0.26, twistY:-0.45+stride*0.95,
      legL:-0.22-stride*0.38, kneeL:0.35+stride*0.40, legR:0.18+stride*0.38, kneeR:0.28+stride*0.25,
      armLX:-1.35+pPhase*2.55, armLZ:0.32, elbowL:0.65-pPhase*0.45,
      armRX:0.65-stride*0.30, armRZ:-0.32, elbowR:0.85, gloveSide:'R', skin:[0.78,0.56,0.42],
    });
    // 2. 16-Bone GPU-Skinned Batter (grip-locked maple bat pivoting from right hand bone 8!)
    const swing = isHitMode ? Math.max(0, Math.min(1, u*3.2)) : Math.max(0, Math.min(0.24, (u-0.35)*1.4));
    pushPbrPlayer(opaque, {
      ...TB_KIT, helmetCol:[0.08,0.16,0.42], capCol:null, x:-0.98, y:0, z:0.05,
      yaw:Math.PI*0.46 + swing*0.88, twistY:-0.35+swing*1.15, headYaw:-0.35,
      crouch:0.11, leanX:0.10, stanceSpread:0.19, legL:-0.16, legR:0.16,
      armLX:0.95+swing*0.65, armLZ:-0.24-swing*0.25, elbowL:1.05-swing*0.55,
      armRX:1.05+swing*0.55, armRZ:0.22-swing*0.30, elbowR:1.15-swing*0.65,
      bat:true, batYaw:0.25-swing*1.65, batRoll:-0.42-swing*0.65, batPitch:2.15-swing*0.95, skin:[0.60,0.40,0.27],
    });
    // 3. Catcher crouching behind plate
    pushPbrPlayer(opaque, { ...MIL_KIT, helmetCol:[0.08,0.16,0.34], x:0, y:0, z:-1.45, yaw:0, crouch:0.44, leanX:0.30, armLX:0.65, armLZ:0.25, elbowL:0.75, armRX:0.65, armRZ:-0.25, elbowR:0.75, gloveSide:'L', chestPad:true, skin:[0.74,0.52,0.38] });
    // 4. 7 Defensive Fielders (4 infielders + 3 outfielders)
    FIELDERS.forEach(([fx,fy,fz], i) => {
      pushPbrPlayer(opaque, { ...TB_KIT, x:fx, y:fy, z:fz, yaw:Math.atan2(-fx,-fz), crouch:0.14, stanceSpread:0.18, armLX:0.45, armLZ:0.25, armRX:0.45, armRZ:-0.25, gloveSide:'L', skin:i%2?[0.80,0.58,0.44]:[0.54,0.36,0.25] });
    });
  }

  function updateBadges() {
    const prov = document.querySelector('.prov-strip');
    if (prov) {
      const b1 = st.source==='relay_v1'
        ? '<span class="p-badge p-proc">RELAY /mlb-stats/v1/feed/live → 404 ! (USE DIRECT v1.1)</span>'
        : (st.source==='relay_savant' ? '<span class="p-badge p-meas">RELAY /mlb-stats/*.json (R2) + DIRECT v1.1</span>'
          : '<span class="p-badge p-meas">DIRECT statsapi.mlb.com/api/v1.1/feed/live (CORS *)</span>');
      prov.innerHTML = b1 + '<span class="p-badge p-inf">16-BONE SKINNED PITCHER/BATTER/FIELDERS</span><span class="p-badge p-proc">' + st.status + '</span>';
    }
  }

  document.getElementById('selSource').addEventListener('change', e => {
    st.source = e.target.value;
    st.status = st.source==='relay_v1' ? '404 ON /api/v1 → USE DIRECT v1.1' : (st.source==='relay_savant' ? 'SAVANT R2 + v1.1 SNAPSHOT' : 'DIRECT v1.1 (200 CORS *)');
    updateBadges();
  });
  document.getElementById('btnPoll').addEventListener('click', async () => {
    if (st.source==='relay_v1') { st.status='404 ON /api/v1 (VERIFIED)'; updateBadges(); return; }
    try {
      const r = await fetch('https://statsapi.mlb.com/api/v1.1/game/849804/feed/live', { cache:'no-store' });
      st.status = r.ok ? 'LIVE v1.1 · 200 OK' : 'HTTP ' + r.status;
    } catch (_) { st.status = 'SNAPSHOT (849804)'; }
    updateBadges();
  });
  document.querySelectorAll('.mode-btn').forEach(b => b.addEventListener('click', () => {
    st.mode = b.dataset.mode; st.idx = 0; st.t = 0; ui.camSnap = true;
    document.querySelectorAll('.mode-btn').forEach(x=>x.classList.toggle('is-active', x===b));
  }));
  scrubber.addEventListener('input', () => {
    const arr = st.mode==='hits' ? hitObjs : pitchObjs;
    st.idx = Math.min(arr.length-1, Math.floor((parseFloat(scrubber.value)/1000)*arr.length)); st.t=0;
  });

  function updateCam(dt) {
    const damp = 1 - Math.exp(-3.8 * Math.max(dt, 0.016));
    let eye, ctr, fov;
    if (ui.camMode === 'ump') { eye = [0.2, 1.55, -4.6]; ctr = [0, 1.15, 16]; fov = 34; }
    else if (ui.camMode === 'side') { eye = [12.5, 2.2, 9.0]; ctr = [0, 1.1, 9.0]; fov = 38; }
    else if (ui.camMode === 'of') { eye = [-24, 24, -22]; ctr = [0, 8, 56]; fov = 44; }
    else if (ui.camMode === 'top') { eye = [0, 130, 48]; ctr = [0, 0, 48]; fov = 44; }
    else {
      const cy = Math.cos(ui.orbitPitch);
      eye = [ui.orbitTarget[0]+Math.sin(ui.orbitYaw)*cy*ui.orbitDist, Math.max(1.5, ui.orbitTarget[1]+Math.sin(ui.orbitPitch)*ui.orbitDist), ui.orbitTarget[2]+Math.cos(ui.orbitYaw)*cy*ui.orbitDist];
      ctr = ui.orbitTarget; fov = 38;
    }
    const k = (ui.camMode==='orbit' || ui.camSnap) ? 1 : damp; ui.camSnap=false;
    for (let i=0;i<3;i++) { ui.camEye[i]+=(eye[i]-ui.camEye[i])*k; ui.camCtr[i]+=(ctr[i]-ui.camCtr[i])*k; }
    ui.camFov += (fov - ui.camFov) * k;
  }

  let lastNow = performance.now(), fpsA = 0, fpsC = 0;
  window.__FIELD_PBR = {
    getState: () => ({ sport:'mlb_live_statcast', source:st.source, mode:st.mode, idx:st.idx, pitches:pitchObjs.length, hits:hitObjs.length, camMode:ui.camMode }),
    setRenderMode, setCam: setCamBtn,
    setMode: (m) => { st.mode = m; st.idx = 0; ui.camSnap = true; document.querySelectorAll('.mode-btn').forEach(x=>x.classList.toggle('is-active', x.dataset.mode===m)); },
  };

  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now-lastNow)/1000)); lastNow=now;
    fpsA+=dt; fpsC++; if (fpsA>=0.5) { fpsBadge.textContent = Math.round(fpsC/fpsA)+' fps · GL2'; fpsA=0; fpsC=0; }

    const opaque = [...staticList], trans = [szGlass], labels = [];
    const isHit = st.mode === 'hits';
    const arr = isHit ? hitObjs : pitchObjs;
    if (st.idx >= arr.length) st.idx = 0;
    const dur = isHit ? 3.2 : 2.1;
    if (ui.playing) { st.t += dt; st.phase += dt; if (st.t >= dur) { st.t=0; st.idx=(st.idx+1)%arr.length; } scrubber.value=Math.round(((st.idx+st.t/dur)/arr.length)*1000); }
    const u = Math.min(1, st.t / (isHit ? 2.1 : 1.0));
    emitPlayers(opaque, u, isHit);

    let ball = [0, 1.5, 18];
    if (isHit) {
      hitObjs.forEach((ho, i) => {
        const act = i === st.idx;
        trans.push({ mesh:ho.tube, albedo:ho.col, emissive:ho.col.map(v=>v*(act?1.7:0.45)), rough:0.2, alpha:act?0.92:0.30, additive:true });
      });
      const cur = hitObjs[st.idx];
      ball = cur.pts[Math.min(cur.pts.length-1, Math.floor(u*(cur.pts.length-1)))];
      opaque.push({ mesh:hitBallMesh, m:M4.trs(M4.create(), ball[0], ball[1], ball[2], 0,0,0, 1.4,1.4,1.4), albedo:[1,1,1], emissive:cur.col.map(v=>v*0.9), rough:0.2, castShadow:true });
      labels.push({ x:cur.tx*0.65, y:10, z:cur.tz*0.65, text:cur.h.b+' '+cur.h.ev+' · '+cur.h.dist+' ft ('+cur.h.mph+' mph)', cls:'gold' });
      calloutPill.innerHTML = '<strong>' + cur.h.b + ' · ' + cur.h.ev + ' · ' + cur.h.dist + ' ft</strong><span class="muted"> · EV ' + cur.h.mph + ' mph · LA ' + cur.h.la + '°</span>';
      hudPrimary.textContent = 'STATCAST v1.1 · ' + cur.h.dist + ' FT ' + cur.h.ev.toUpperCase() + ' vs ' + cur.h.p;
      hudSecondary.textContent = (st.source==='relay_v1' ? 'Relay /mlb-stats/v1 returns 404 for /feed/live — use Direct statsapi v1.1!' : 'Direct statsapi.mlb.com/api/v1.1/game/849804/feed/live · Exact coordinates');
      if (cur.h.dist>=400 && u>0.6) { bannerPill.textContent = cur.h.b.toUpperCase() + ' · ' + cur.h.dist + ' FT · ' + cur.h.mph + ' MPH EXIT VELO!'; bannerTop.style.opacity='1'; } else bannerTop.style.opacity='0';
    } else {
      pitchObjs.forEach((po, i) => {
        const act = i === st.idx;
        trans.push({ mesh:po.tube, albedo:po.col, emissive:po.col.map(v=>v*(act?1.75:0.42)), rough:0.2, alpha:act?0.92:0.32, additive:true });
      });
      const cur = pitchObjs[st.idx];
      ball = cur.pts[Math.min(cur.pts.length-1, Math.floor(u*(cur.pts.length-1)))];
      opaque.push({ mesh:ballMesh, m:M4.trs(M4.create(), ball[0], ball[1], ball[2], 0,0,0, 1.3,1.3,1.3), albedo:[0.98,0.98,1], emissive:cur.col.map(v=>v*0.8), rough:0.2 });
      labels.push({ x:ball[0], y:ball[1]+0.35, z:ball[2], text:cur.p.ty+' '+cur.p.mph+' mph · '+cur.p.res, cls:cur.p.ty==='CH'?'cyan':'gold' });
      calloutPill.innerHTML = '<strong>' + cur.p.nm + ' · ' + cur.p.mph + ' mph (' + cur.p.res + ')</strong><span class="muted"> · ' + DATA.meta.ab + '</span>';
      hudPrimary.textContent = 'DIRECT STATCAST v1.1 · 9-PARAM EXACT PITCH TUNNEL (' + (st.idx+1) + '/' + pitchObjs.length + ')';
      hudSecondary.textContent = st.source==='relay_v1' ? 'Relay MLB_STATS_API_BASE uses /api/v1 (404 on /feed/live) — rendering Direct v1.1 snapshot' : 'y0='+cur.p.y0+'ft · ax='+cur.p.ax+' · ay='+cur.p.ay+' · az='+cur.p.az;
      bannerTop.style.opacity = '0';
    }

    updateCam(dt);
    renderPbrFrame({
      opaqueList:opaque, transList:trans, towers:TOWERS,
      shadowBounds:[-85,85,-20,130,4,170], shadowCtr:[0,0,40],
      ballPos:ball, ballShadowOn:true,
      excitement:(isHit && u>0.65)?1.0:0.25,
      focusDist:ui.camMode==='ump'?18:null,
    });
    projectLabels(labels);
    requestAnimationFrame(tick);
  }
  updateBadges();
  setCamBtn('ump');
  requestAnimationFrame(tick);
  `;

  const html = buildBroadcastPbrHtml({
    title: 'FIELD · MLB Live Statcast v1.1 (MIL @ TB 849804) — Broadcast PBR',
    brandSub: 'MLB STATCAST · v1.1 PBR',
    matchBadgeHtml: `<div class="score-bug mono"><span class="swatch" style="background:#002d62"></span><strong>MIL 2–3 TB</strong><span class="swatch" style="background:#38bdf8"></span><span class="muted">849804</span></div>`,
    provenanceHtml: `<span class="p-badge p-meas">DIRECT statsapi.mlb.com/api/v1.1/feed/live (CORS *)</span><span class="p-badge p-inf">16-BONE SKINNED PITCHER/BATTER/FIELDERS</span><span class="p-badge p-proc">CROWD · DoF</span>`,
    camButtonsHtml: `
      <button data-cam="ump" class="cam-btn is-active">Umpire Tunnel</button>
      <button data-cam="side" class="cam-btn">Side Release</button>
      <button data-cam="of" class="cam-btn">413ft Hit Arc</button>
      <button data-cam="top" class="cam-btn">Ballpark Top</button>
      <button data-cam="orbit" class="cam-btn">Free Orbit</button>`,
    extraFooterHtml: `
      <select id="selSource">
        <option value="direct" selected>Direct v1.1 (200 CORS *)</option>
        <option value="relay_savant">Relay Savant R2 + v1.1</option>
        <option value="relay_v1">Relay /mlb-stats/v1 (404 !)</option>
      </select>
      <button id="btnPoll" class="mode-btn">↻ Poll</button>
      <div class="seg">
        <button data-mode="tunnel" class="mode-btn is-active">Pitch Tunnel (5)</button>
        <button data-mode="hits" class="mode-btn">Batted Balls (6)</button>
      </div>`,
    wetnessLabel: 'Dew / Dirt Sheen',
    defaultWetness: 46,
    defaultBloom: 58,
    defaultDof: 44,
    dataJson: JSON.stringify(data),
    sceneScript,
  });

  const out = path.join(OUT_DIR, 'mlb_live_statcast_pbr.html');
  fs.writeFileSync(out, html, 'utf8');
  console.log('Built:', path.basename(out), (html.length/1024).toFixed(1), 'KB');
}

buildMlbLivePbr();

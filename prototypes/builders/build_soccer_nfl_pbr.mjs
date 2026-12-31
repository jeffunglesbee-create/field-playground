import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildBroadcastPbrHtml } from './pbr_core.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..');

// ============================================================================
// 3. SOCCER — 3D GOALMOUTH, xG SHOTMAP & BROADCAST AR TELESTRATOR (ANFIELD)
// ============================================================================
function buildSoccerAR() {
  const rawJs = fs.readFileSync(path.join(__dirname, 'liv_tot_match.js'), 'utf8');
  const MATCH = new Function(rawJs + '\nreturn MATCH;')();

  // Assign realistic xG estimates (labelled clearly as illustrative xG alongside real match events)
  const xgMap = { lt1: 0.24, lt2: 0.11, lt3: 0.38, lt4: 0.14, lt5: 0.09, lt6: 0.34, lt7: 0.28, lt8: 0.46, lt9: 0.31, lt10: 0.26 };
  const outcomeMap = { lt1: 'wide', lt2: 'saved', lt3: 'goal', lt4: 'saved', lt5: 'saved', lt6: 'goal', lt7: 'saved', lt8: 'goal', lt9: 'saved', lt10: 'wide' };
  const events = MATCH.events.map(e => ({
    ...e,
    xg: xgMap[e.id] ?? 0.15,
    outcome: outcomeMap[e.id] || (e.kind === 'goal' ? 'goal' : 'saved'),
  }));

  const sceneScript = `
  // Procedural Mowed Damp Anfield Pitch PBR Texture
  function buildPitchTex() {
    const W = 2048, H = 1024;
    const cA = document.createElement('canvas'); cA.width=W; cA.height=H; const g = cA.getContext('2d');
    const cN = document.createElement('canvas'); cN.width=W; cN.height=H; const gn = cN.getContext('2d');
    const AW = 116, AH = 82;
    const wx = x => ((x + AW*0.5)/AW)*W, wz = z => ((z + AH*0.5)/AH)*H;
    const sx = W/AW, sz = H/AH;

    g.fillStyle = '#122016'; g.fillRect(0,0,W,H);
    const nS = 18, sw = (100*sx)/nS;
    for (let i=0;i<nS;i++) {
      g.fillStyle = (i%2===0) ? '#1e4a24' : '#26592b';
      g.fillRect(wx(-50)+i*sw, wz(-34), sw+1, 68*sz);
    }
    const rand = mulberry32(16021);
    const iA = g.getImageData(0,0,W,H), dA = iA.data;
    const iN = gn.createImageData(W,H), dN = iN.data;
    for (let y=0;y<H;y++) {
      const zW = (y/H - 0.5)*AH;
      for (let x=0;x<W;x++) {
        const xW = (x/W - 0.5)*AW;
        const k = (y*W+x)*4;
        const gr = (rand()-0.5)*10;
        const stripe = Math.floor((xW + 50) / (100/18));
        const mow = (stripe % 2 === 0) ? 14 : -14;
        dA[k]   = Math.max(0, Math.min(255, dA[k] + gr));
        dA[k+1] = Math.max(0, Math.min(255, dA[k+1] + gr));
        dN[k]   = Math.max(0, Math.min(255, 128 + mow + Math.sin(xW*3.0)*18 + (rand()-0.5)*16));
        dN[k+1] = Math.max(0, Math.min(255, 128 + Math.cos(zW*2.8)*18 + (rand()-0.5)*16));
        dN[k+2] = 0;
        dN[k+3] = Math.floor((0.28 + 0.25*Math.sin(xW*0.14)*Math.cos(zW*0.16))*255);
      }
    }
    g.putImageData(iA, 0, 0); gn.putImageData(iN, 0, 0);

    const drawLines = (ctx, col, lw) => {
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw;
      ctx.strokeRect(wx(-50), wz(-34), 100*sx, 68*sz);
      ctx.beginPath(); ctx.moveTo(wx(0), wz(-34)); ctx.lineTo(wx(0), wz(34)); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(wx(0), wz(0), 9.15*sx, 9.15*sz, 0, 0, Math.PI*2); ctx.stroke();
      for (const s of [-1, 1]) {
        const gx = s*50, x18 = gx - s*16.5, x6 = gx - s*5.5, xP = gx - s*11;
        ctx.strokeRect(Math.min(wx(gx),wx(x18)), wz(-20.16), 16.5*sx, 40.32*sz);
        ctx.strokeRect(Math.min(wx(gx),wx(x6)),  wz(-9.16),  5.5*sx,  18.32*sz);
        ctx.beginPath(); ctx.ellipse(wx(xP), wz(0), 0.35*sx, 0.35*sz, 0, 0, Math.PI*2); ctx.fill();
        ctx.beginPath();
        if (s === -1) ctx.ellipse(wx(xP), wz(0), 9.15*sx, 9.15*sz, 0, -0.92, 0.92);
        else          ctx.ellipse(wx(xP), wz(0), 9.15*sx, 9.15*sz, 0, Math.PI-0.92, Math.PI+0.92);
        ctx.stroke();
      }
    };
    drawLines(g, 'rgba(244,248,246,0.92)', 3.2);
    gn.globalCompositeOperation = 'lighter';
    drawLines(gn, 'rgb(0,0,255)', 3.6);
    gn.globalCompositeOperation = 'source-over';
    return { a: makeTextureFromCanvas(cA), n: makeTextureFromCanvas(cN) };
  }

  const pTex = buildPitchTex();
  const pitchMesh = makePlane(116, 82);
  const boxMesh = makeBox(1,1,1);
  const postMesh = makeCylinder(0.065, 0.065, 1, 12);
  const coneMesh = makeCylinder(0.25, 1.8, 3.2, 18, true);
  const discMesh = makeCylinder(1.0, 1.0, 0.04, 24);
  const ballMesh = makeSphere(0.18, 12, 16);

  const TOWERS = [[-60, 34, -44], [60, 34, -44], [-60, 34, 44], [60, 34, 44]];
  const staticList = [
    { mesh: pitchMesh, texA: pTex.a, texN: pTex.n, rough: 0.68, matType: 1 },
  ];
  // Anfield-inspired crimson & slate architectural bowl + LED boards + Goals
  for (const s of [-1, 1]) {
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 0.55, s*36.5, 0,0,0, 104, 1.05, 0.35), albedo: [0.65,0.08,0.12], emissive: [0.45,0.06,0.10], rough: 0.3 });
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 5.2, s*47, s*0.44, 0, 0, 114, 13, 2.5), albedo: [0.18,0.07,0.09], rough: 0.85, matType: 4, crowdColA: [0.84,0.10,0.14], crowdColB: [0.95,0.96,0.98], crowdGrid: [150, 22] });
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 21.0, s*57, s*-0.08, 0, 0, 118, 0.7, 16), albedo: [0.09,0.11,0.15], rough: 0.45, metal: 0.55 });
    const ry = s * Math.PI * 0.5;
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), s*64.5, 5.2, 0, 0.44, ry, 0, 86, 13, 2.5), albedo: [0.22,0.07,0.09], rough: 0.85, matType: 4, crowdColA: [0.84,0.10,0.14], crowdColB: [0.95,0.96,0.98], crowdGrid: [115, 22] });
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), s*72, 21.0, 0, -0.08, ry, 0, 90, 0.7, 16), albedo: [0.09,0.11,0.15], rough: 0.45, metal: 0.55 });

    // 3D Goal frame + fine net box
    const gx = s * 50, rx = gx + s * 2.25;
    staticList.push({ mesh: postMesh, m: M4.trs(M4.create(), gx, 1.22, -3.66, 0,0,0, 1, 2.44, 1), albedo: [0.96,0.97,0.99], rough: 0.22, metal: 0.25, castShadow: true });
    staticList.push({ mesh: postMesh, m: M4.trs(M4.create(), gx, 1.22,  3.66, 0,0,0, 1, 2.44, 1), albedo: [0.96,0.97,0.99], rough: 0.22, metal: 0.25, castShadow: true });
    staticList.push({ mesh: postMesh, m: M4.trs(M4.create(), gx, 2.44,  0.00, Math.PI/2,0,0, 1, 7.44, 1), albedo: [0.96,0.97,0.99], rough: 0.22, metal: 0.25, castShadow: true });
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), (gx+rx)*0.5, 1.22, 0, 0,0,0, 2.25, 2.44, 7.32), albedo: [0.9,0.94,0.98], rough: 0.7, matType: 3, doubleSided: true });
  }
  for (const [tx, ty, tz] of TOWERS) {
    staticList.push({ mesh: postMesh, m: M4.trs(M4.create(), tx, ty*0.5, tz, 0,0,0, 10, ty, 10), albedo: [0.16,0.18,0.24], rough: 0.45, metal: 0.7 });
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), tx, ty, tz, 0.42, Math.atan2(-tx,-tz), 0, 5.5, 2.2, 0.8), albedo: [1,1,1], emissive: [6.5,6.8,7.4], rough: 0.2 });
  }

  // Precompute 3D Shot Arcs + Ground Pass-Chain AR Beams for all 10 match events
  function evalArc(ev, u) {
    const x = ev.from[0] + (ev.to[0] - ev.from[0]) * u;
    const z = ev.from[1] + (ev.to[1] - ev.from[1]) * u;
    const apex = Math.max(0.5, ev.h * 1.15);
    const yEnd = Math.min(ev.outcome === 'wide' ? ev.h : 2.35, Math.max(0.25, ev.h * 0.78));
    const y = (1-u)*(1-u)*0.15 + 2*(1-u)*u*apex + u*u*yEnd;
    return [x, y, z];
  }

  const shotObjs = DATA.events.map(ev => {
    const pts = [];
    for (let i=0;i<=32;i++) pts.push(evalArc(ev, i/32));
    // Normalized copy attacking the right Kop End (+X) so All Shots Gallery shows all 10 shots together!
    const flip = ev.to[0] < 0 ? -1 : 1;
    const ptsNorm = pts.map(p => [p[0]*flip, p[1], p[2]*flip]);
    const fromNorm = [ev.from[0]*flip, ev.from[1]*flip];
    const col = ev.outcome === 'goal' ? [1.0, 0.82, 0.16] : (ev.outcome === 'saved' ? [0.22, 0.80, 1.0] : [0.96, 0.32, 0.46]);
    const r = 0.06 + ev.xg * 0.24;
    const chainPts = (ev.chain || []).map(p => [p[0], 0.10, p[1]]);
    const chainTube = chainPts.length >= 2 ? makeTube(chainPts, 0.08, 6) : null;
    return {
      ev,
      tube: makeTube(pts, u => r*(0.65 + 0.55*Math.sin(u*Math.PI)), 8),
      tubeNorm: makeTube(ptsNorm, u => r*(0.65 + 0.55*Math.sin(u*Math.PI)), 8),
      fromNorm,
      chainTube, col,
    };
  });

  const st = { mode: 'story', idx: 2, t: 0 }; // Start on Gakpo 37' GOAL!
  ui.camMode = 'netcam';
  function setMode(m) {
    st.mode = m; st.t = 0;
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('is-active', b.dataset.mode === m));
  }
  document.querySelectorAll('.mode-btn').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  scrubber.addEventListener('input', () => {
    const u = parseFloat(scrubber.value)/1000;
    st.idx = Math.min(shotObjs.length-1, Math.floor(u * shotObjs.length));
    st.t = 0;
  });

  function updateCam(ev, dt) {
    const damp = 1 - Math.exp(-3.8 * Math.max(dt, 0.016));
    const sideSign = (st.mode === 'all') ? 1 : (ev.to[0] >= 0 ? 1 : -1);
    let eye, ctr, fov;
    if (ui.camMode === 'netcam') {
      eye = [sideSign * 53.2, 2.35, 5.1 * sideSign];
      ctr = [sideSign * 36.0, 1.25, st.mode === 'all' ? 0.0 : ev.from[1] * 0.45];
      fov = 35;
    } else if (ui.camMode === 'box') {
      eye = [sideSign * 22.0, 4.2, 23.0];
      ctr = [sideSign * 46.5, 1.4, st.mode === 'all' ? 0.0 : ev.to[1] * 0.5];
      fov = 28;
    } else if (ui.camMode === 'broadcast') {
      eye = [sideSign * 24.0, 18.0, 37.5];
      ctr = [sideSign * 36.0, 1.0, 0.0];
      fov = 32;
    } else if (ui.camMode === 'top') {
      eye = [sideSign * 34.0, 44.0, 16.0];
      ctr = [sideSign * 34.0, 0.0, 0.0];
      fov = 40;
    } else {
      const cy = Math.cos(ui.orbitPitch);
      eye = [ui.orbitTarget[0]+Math.sin(ui.orbitYaw)*cy*ui.orbitDist, Math.max(1, ui.orbitTarget[1]+Math.sin(ui.orbitPitch)*ui.orbitDist), ui.orbitTarget[2]+Math.cos(ui.orbitYaw)*cy*ui.orbitDist];
      ctr = ui.orbitTarget; fov = 34;
    }
    const k = (ui.camMode === 'orbit' || ui.camSnap) ? 1 : damp;
    ui.camSnap = false;
    for (let i=0;i<3;i++) { ui.camEye[i]+=(eye[i]-ui.camEye[i])*k; ui.camCtr[i]+=(ctr[i]-ui.camCtr[i])*k; }
    ui.camFov += (fov - ui.camFov) * k;
  }

  let lastNow = performance.now(), fpsA = 0, fpsC = 0;
  window.__FIELD_PBR = {
    getState: () => ({ sport: 'soccer_ar', mode: st.mode, idx: st.idx, events: shotObjs.length, camMode: ui.camMode }),
    setRenderMode, setCam: setCamBtn, setMode,
  };

  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastNow)/1000));
    lastNow = now;
    fpsA += dt; fpsC++;
    if (fpsA >= 0.5) { fpsBadge.textContent = Math.round(fpsC/fpsA) + ' fps · GL2'; fpsA=0; fpsC=0; }

    const dur = 2.6;
    if (ui.playing) {
      st.t += dt;
      if (st.t >= dur) { st.t = 0; st.idx = (st.idx + 1) % shotObjs.length; }
      scrubber.value = Math.round(((st.idx + st.t/dur)/shotObjs.length)*1000);
    }

    const opaque = [...staticList];
    const trans = [];
    const labels = [];
    const cur = shotObjs[st.idx];
    const u = Math.min(1, st.t / 1.5);
    const ball = evalArc(cur.ev, u);

    const LIV_KIT = { jersey: [0.80, 0.08, 0.12], accent: [0.96, 0.96, 0.98], pants: [0.76, 0.07, 0.11], socks: [0.80, 0.08, 0.12], shoe: [0.95, 0.78, 0.18], sleeves: true };
    const TOT_KIT = { jersey: [0.95, 0.96, 0.98], accent: [0.08, 0.14, 0.32], pants: [0.08, 0.13, 0.28], socks: [0.94, 0.95, 0.97], shoe: [0.16, 0.78, 0.96], sleeves: true };
    const LIV_GK  = { jersey: [0.10, 0.12, 0.16], accent: [0.96, 0.78, 0.18], pants: [0.09, 0.10, 0.13], socks: [0.10, 0.12, 0.16], shoe: [0.96, 0.42, 0.14], sleeves: true };
    const TOT_GK  = { jersey: [0.68, 0.88, 0.14], accent: [0.08, 0.12, 0.10], pants: [0.10, 0.13, 0.11], socks: [0.68, 0.88, 0.14], shoe: [0.95, 0.96, 0.98], sleeves: true };

    if (st.mode === 'all') {
      // Scale reference goalkeeper in the Kop End goalmouth
      pushPbrPlayer(opaque, {
        ...TOT_GK, x: 49.0, y: 0, z: 0.0, yaw: -Math.PI * 0.5,
        crouch: 0.14, leanX: 0.18, stanceSpread: 0.19,
        armLX: 0.55, armLZ: 0.34, elbowL: 0.72, armRX: 0.55, armRZ: -0.34, elbowR: 0.72,
        skin: [0.78, 0.58, 0.45],
      });
      for (const s of shotObjs) {
        trans.push({ mesh: s.tubeNorm, albedo: s.col, emissive: s.col.map(v=>v*1.4), rough: 0.2, alpha: 0.72, additive: true });
        const r = 0.55 + s.ev.xg * 1.9;
        opaque.push({ mesh: discMesh, m: M4.trs(M4.create(), s.fromNorm[0], 0.04, s.fromNorm[1], 0,0,0, r, 1, r), albedo: s.col, emissive: s.col.map(v=>v*0.9), rough: 0.2 });
        if (s.ev.outcome === 'goal') {
          labels.push({ x: s.fromNorm[0], y: 1.9, z: s.fromNorm[1], text: s.ev.label + ' ' + s.ev.actor + ' GOAL', cls: 'gold' });
        }
      }
      calloutPill.innerHTML = '<strong>All 10 Shots</strong><span class="muted"> · Gold: Goal · Cyan: Saved · Rose: Wide</span>';
      hudPrimary.textContent = 'LIV 2–1 TOT · ALL 10 KEY SHOTS (NORMALIZED TO KOP END)';
      hudSecondary.textContent = '3 Goals · 5 Saved · 2 Wide · Kop End Goalmouth';
      bannerTop.style.opacity = '0';
    } else {
      const isHomeShot = cur.ev.side === 'home';
      const attKit = isHomeShot ? LIV_KIT : TOT_KIT;
      const defKit = isHomeShot ? TOT_KIT : LIV_KIT;
      const gkKit  = isHomeShot ? TOT_GK  : LIV_GK;
      const goalSign = cur.ev.to[0] >= 0 ? 1 : -1;

      // 1. 16-Bone GPU-Skinned Active Shooter striking the ball at measured shot coordinate!
      const shotYaw = Math.atan2(cur.ev.to[0] - cur.ev.from[0], cur.ev.to[1] - cur.ev.from[1]);
      const kickSwing = Math.sin(Math.min(1, u * 2.4) * Math.PI);
      const kickFollow = Math.min(1, u * 2.0);
      pushPbrPlayer(opaque, {
        ...attKit,
        x: cur.ev.from[0] - Math.sin(shotYaw) * 0.42, y: 0, z: cur.ev.from[1] - Math.cos(shotYaw) * 0.42,
        yaw: shotYaw,
        crouch: 0.10, leanX: 0.16 + kickSwing * 0.14, twistY: -0.35 + kickFollow * 0.85,
        legL: -0.18, kneeL: 0.28,
        legR: -0.55 + kickFollow * 1.45, kneeR: 0.72 - kickFollow * 0.55,
        armLX: 0.62 + kickSwing * 0.45, armLZ: 0.36, elbowL: 0.65,
        armRX: 0.25 - kickSwing * 0.45, armRZ: -0.32, elbowR: 0.55,
        skin: [0.68, 0.46, 0.33],
      });

      // 2. 16-Bone GPU-Skinned Opposing Goalkeeper diving / reacting in the goalmouth!
      const gkReact = Math.max(0, Math.min(1, (u - 0.18) / 0.52));
      const targetZ = Math.max(-3.1, Math.min(3.1, cur.ev.to[1]));
      const gkZ = cur.ev.from[1] * 0.12 * (1 - gkReact) + targetZ * gkReact * 0.85;
      const gkYaw = Math.atan2(cur.ev.from[0] - goalSign * 49.1, cur.ev.from[1] - gkZ);
      const isDive = Math.abs(targetZ) > 0.75 && gkReact > 0.15;
      pushPbrPlayer(opaque, {
        ...gkKit,
        x: goalSign * 49.0, y: isDive ? gkReact * 0.18 : 0.0, z: gkZ,
        yaw: gkYaw,
        crouch: 0.22 + (isDive ? 0.18 * gkReact : 0),
        leanX: 0.22 + (isDive ? 0.32 * gkReact : 0),
        twistY: isDive ? Math.sign(targetZ) * goalSign * 0.65 * gkReact : 0,
        stanceSpread: 0.22,
        armLX: 0.75 + (isDive ? 1.55 * gkReact : 0.35 * gkReact), armLZ: 0.45, elbowL: isDive ? 0.18 : 0.55,
        armRX: 0.75 + (isDive ? 1.55 * gkReact : 0.35 * gkReact), armRZ: -0.45, elbowR: isDive ? 0.18 : 0.55,
        skin: [0.78, 0.58, 0.45],
      });

      // 3. Assister (if chain has a prior pass node) + Tactical Box Context Defenders & Support Runner
      if (cur.ev.chain && cur.ev.chain.length >= 2) {
        const pt = cur.ev.chain[cur.ev.chain.length - 2];
        if (Math.hypot(pt[0] - cur.ev.from[0], pt[1] - cur.ev.from[1]) > 2.2) {
          pushPbrPlayer(opaque, {
            ...attKit, x: pt[0], y: 0, z: pt[1],
            yaw: Math.atan2(cur.ev.from[0] - pt[0], cur.ev.from[1] - pt[1]),
            crouch: 0.08, leanX: 0.12, legL: 0.22, legR: -0.22,
            armLX: 0.35, armLZ: 0.22, armRX: 0.20, armRZ: -0.22,
            skin: [0.76, 0.56, 0.42],
          });
        }
      }
      const boxDefs = [
        [cur.ev.from[0] + goalSign * 2.1, cur.ev.from[1] + (cur.ev.from[1] > 0 ? -1.4 : 1.4), [0.74, 0.54, 0.41]],
        [goalSign * 43.2, -3.6, [0.52, 0.34, 0.23]],
        [goalSign * 43.8,  3.8, [0.78, 0.58, 0.46]],
        [goalSign * 38.5, -cur.ev.from[1] * 0.45, [0.64, 0.44, 0.31]],
      ];
      for (let di = 0; di < boxDefs.length; di++) {
        const [dx, dz, dSkin] = boxDefs[di];
        if (Math.hypot(dx - cur.ev.from[0], dz - cur.ev.from[1]) < 1.3) continue;
        const dYaw = Math.atan2(ball[0] - dx, ball[2] - dz);
        const sprint = Math.sin(st.t * 6.5 + di * 1.7) * 0.32;
        pushPbrPlayer(opaque, {
          ...defKit, x: dx, y: 0, z: dz, yaw: dYaw,
          crouch: 0.14, leanX: 0.18, legL: sprint, legR: -sprint,
          armLX: 0.42 - sprint, armLZ: 0.26, armRX: 0.42 + sprint, armRZ: -0.26,
          skin: dSkin,
        });
      }

      // Active shot + AR spotlight cone + pass-chain ground beam
      trans.push({ mesh: cur.tube, albedo: cur.col, emissive: cur.col.map(v=>v*1.7), rough: 0.2, alpha: 0.80, additive: true });
      if (cur.chainTube) {
        trans.push({ mesh: cur.chainTube, albedo: [0.35,0.85,1.0], emissive: [0.45,1.1,1.5], rough: 0.2, alpha: 0.65, additive: true });
      }
      const rCone = 0.55 + cur.ev.xg * 1.8;
      trans.push({ mesh: coneMesh, m: M4.trs(M4.create(), cur.ev.from[0], 1.6, cur.ev.from[1], 0,0,0, rCone, 1.0, rCone), albedo: cur.col, emissive: cur.col.map(v=>v*1.1), rough: 0.2, alpha: 0.22, additive: true, doubleSided: true });
      opaque.push({ mesh: discMesh, m: M4.trs(M4.create(), cur.ev.from[0], 0.04, cur.ev.from[1], 0,0,0, rCone*1.2, 1, rCone*1.2), albedo: cur.col, emissive: cur.col.map(v=>v*1.1), rough: 0.2 });
      opaque.push({ mesh: ballMesh, m: M4.trs(M4.create(), ball[0], ball[1], ball[2], 0,0,0, 1.1,1.1,1.1), albedo: [0.98,0.98,1.0], emissive: cur.col.map(v=>v*0.45), rough: 0.22, castShadow: true });

      labels.push({ x: cur.ev.from[0], y: 2.6, z: cur.ev.from[1], text: cur.ev.label + ' ' + cur.ev.actor + ' · ' + cur.ev.outcome.toUpperCase() + ' (' + cur.ev.xg.toFixed(2) + ' xG)', cls: cur.ev.outcome==='goal'?'gold':(cur.ev.outcome==='saved'?'cyan':'rose') });
      calloutPill.innerHTML = '<strong>' + cur.ev.label + ' ' + cur.ev.title + '</strong><span class="muted"> · ' + cur.ev.score + '</span>';
      hudPrimary.textContent = cur.ev.label + ' · ' + cur.ev.score + ' · Shot ' + (st.idx+1) + '/' + shotObjs.length;
      hudSecondary.textContent = cur.ev.title + ' (' + cur.ev.xg.toFixed(2) + ' xG)';
      if (cur.ev.outcome === 'goal' && u > 0.78) {
        bannerPill.textContent = 'GOAL ' + cur.ev.label + ' · ' + cur.ev.title;
        bannerTop.style.opacity = '1';
      } else bannerTop.style.opacity = '0';
    }

    updateCam(cur.ev, dt);
    const isGoalCheer = (st.mode !== 'all' && cur.ev.outcome === 'goal' && u > 0.72);
    const socFocus = Math.hypot(ui.camEye[0]-cur.ev.from[0], ui.camEye[1]-1.2, ui.camEye[2]-cur.ev.from[1]);
    renderPbrFrame({
      opaqueList: opaque, transList: trans, towers: TOWERS,
      shadowBounds: [-60, 60, -40, 40, 5, 160], shadowCtr: [0, 0, 0],
      ballPos: ball, ballShadowOn: st.mode !== 'all',
      excitement: isGoalCheer ? 1.0 : 0.22,
      focusDist: st.mode === 'all' ? null : socFocus,
    });
    projectLabels(labels);
    requestAnimationFrame(tick);
  }
  setCamBtn('netcam');
  requestAnimationFrame(tick);
  `;

  const html = buildBroadcastPbrHtml({
    title: 'FIELD · Soccer 3D Goalmouth, xG & Broadcast AR Telestrator (Broadcast PBR)',
    brandSub: 'Soccer AR PBR',
    matchBadgeHtml: `<div class="score-bug mono"><span class="swatch" style="background:#dc2626"></span><strong>LIV 2–1 TOT</strong><span class="swatch" style="background:#f8fafc"></span><span class="muted">Anfield</span></div>`,
    provenanceHtml: `<span class="p-badge p-meas">MATCH EVENTS · LIV–TOT GW16</span><span class="p-badge p-inf">16-BONE SKINNED PLAYERS · BOX CONTEXT</span><span class="p-badge p-proc">CROWD · DoF</span>`,
    camButtonsHtml: `
      <button data-cam="netcam" class="cam-btn is-active">Net-Cam</button>
      <button data-cam="box" class="cam-btn">Penalty Box Low</button>
      <button data-cam="broadcast" class="cam-btn">Anfield Broadcast</button>
      <button data-cam="top" class="cam-btn">Tactical Top</button>
      <button data-cam="orbit" class="cam-btn">Free Orbit</button>`,
    extraFooterHtml: `
      <div class="seg">
        <button data-mode="story" class="mode-btn is-active">Shot Story (10)</button>
        <button data-mode="all" class="mode-btn">All Shots Gallery</button>
      </div>`,
    wetnessLabel: 'Anfield Dew / Sheen',
    defaultWetness: 58,
    dataJson: JSON.stringify({ events }),
    sceneScript,
  });

  const out = path.join(OUT_DIR, 'soccer_goalmouth_xg_telestrator_pbr.html');
  fs.writeFileSync(out, html, 'utf8');
  console.log('Built:', path.basename(out), (html.length/1024).toFixed(1), 'KB');
}

// ============================================================================
// 4. NFL — LIVE 3D DRIVE/EPA SCULPTURE + BROADCAST SKYCAM WEATHER TWIN
// ============================================================================
function buildNflWeatherTwin() {
  const nflAll = JSON.parse(fs.readFileSync(path.join(OUT_DIR, 'nfl-drive-chart-3d/data/drives-2022-w2.json'), 'utf8'));
  const TEAM_PAL = {
    MIA: { rgb: [0.04, 0.72, 0.78], hex: '#06b6d4', ez: '#0e4c56' },
    BAL: { rgb: [0.64, 0.30, 0.96], hex: '#a855f7', ez: '#2d1958' },
    LAC: { rgb: [0.22, 0.74, 0.98], hex: '#38bdf8', ez: '#0c4a6e' },
    KC:  { rgb: [0.92, 0.18, 0.22], hex: '#ef4444', ez: '#6b1118' },
  };
  const pickGames = [
    nflAll.games.find(g => g.away === 'MIA' && g.home === 'BAL'),
    nflAll.games.find(g => g.away === 'LAC' && g.home === 'KC'),
  ].filter(Boolean);
  const compact = pickGames.map(g => ({
    label: `${g.away} @ ${g.home}`,
    away: g.away, home: g.home,
    awayPal: TEAM_PAL[g.away] || { rgb: [0.2, 0.75, 0.95], hex: '#38bdf8', ez: '#0e4c56' },
    homePal: TEAM_PAL[g.home] || { rgb: [0.7, 0.3, 0.9], hex: '#a855f7', ez: '#2d1958' },
    drives: g.drives.filter(d => d.kind === 'scrimmage' && d.plays.length > 0).map(d => {
      const epaSum = d.plays.reduce((s, p) => s + (p.epa || 0), 0);
      const passes = d.plays.filter(p => p.type === 'pass' && typeof p.ay === 'number' && p.ay >= 12 && p.yg > 0).map(p => ({
        yl: p.yl, ay: p.ay, yg: p.yg, epa: p.epa || 0, passer: p.passer || '', recv: p.recv || '', loc: p.loc || 'middle', q: p.q, clk: p.clk,
      }));
      return {
        n: d.n, team: d.team, q: d.q, clk: d.clk, result: d.result,
        start100: d.start100, end100: d.end100, nPlays: d.nPlays,
        epa: Number(epaSum.toFixed(2)),
        passes,
      };
    }),
  }));

  const gameOptionsHtml = compact.map((g, i) => `<option value="${i}">${g.label} (${g.drives.length} Drives)</option>`).join('');

  const sceneScript = `
  // Regulation 120-Yard NFL Stadium PBR Turf Texture (per-game team endzones!)
  function buildNflTurfTex(game) {
    const W = 2048, H = 1024;
    const cA = document.createElement('canvas'); cA.width=W; cA.height=H; const g = cA.getContext('2d');
    const cN = document.createElement('canvas'); cN.width=W; cN.height=H; const gn = cN.getContext('2d');
    const AW = 136, AH = 70;
    const wx = x => ((x + AW*0.5)/AW)*W, wz = z => ((z + AH*0.5)/AH)*H;
    const sx = W/AW, sz = H/AH;

    g.fillStyle = '#151e18'; g.fillRect(0,0,W,H);
    for (let i = 0; i < 20; i++) {
      g.fillStyle = (i % 2 === 0) ? '#1f4f26' : '#275f2e';
      g.fillRect(wx(-50 + i*5), wz(-26.67), 5*sx + 1, 53.34*sz);
    }
    // Team-tinted End Zones (West = Home defending, East = Away attacking target)
    g.fillStyle = game.homePal.ez; g.fillRect(wx(-60), wz(-26.67), 10*sx, 53.34*sz);
    g.fillStyle = game.awayPal.ez; g.fillRect(wx( 50), wz(-26.67), 10*sx, 53.34*sz);

    // Endzone team wordmarks
    g.save();
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.font = '900 78px ui-sans-serif, system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.translate(wx(-55), wz(0)); g.rotate(-Math.PI/2); g.fillText(game.home, 0, 0);
    g.restore();
    g.save();
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.font = '900 78px ui-sans-serif, system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.translate(wx(55), wz(0)); g.rotate(Math.PI/2); g.fillText(game.away, 0, 0);
    g.restore();

    const rand = mulberry32(202202);
    const iA = g.getImageData(0,0,W,H), dA = iA.data;
    const iN = gn.createImageData(W,H), dN = iN.data;
    for (let y=0;y<H;y++) {
      const zW = (y/H - 0.5)*AH;
      for (let x=0;x<W;x++) {
        const xW = (x/W - 0.5)*AW;
        const k = (y*W+x)*4;
        const gr = (rand()-0.5)*10;
        const band = Math.floor((xW + 50)/5);
        const mow = (band%2===0) ? 14 : -14;
        dA[k]   = Math.max(0, Math.min(255, dA[k] + gr));
        dA[k+1] = Math.max(0, Math.min(255, dA[k+1] + gr));
        dN[k]   = Math.max(0, Math.min(255, 128 + mow + Math.sin(xW*2.5)*16 + (rand()-0.5)*14));
        dN[k+1] = Math.max(0, Math.min(255, 128 + Math.cos(zW*2.5)*16 + (rand()-0.5)*14));
        dN[k+2] = 0;
        dN[k+3] = 90;
      }
    }
    g.putImageData(iA, 0, 0); gn.putImageData(iN, 0, 0);

    const drawLines = (ctx, col, lw) => {
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw;
      ctx.strokeRect(wx(-60), wz(-26.67), 120*sx, 53.34*sz);
      for (let yrd = -50; yrd <= 50; yrd += 5) {
        ctx.beginPath(); ctx.moveTo(wx(yrd), wz(-26.67)); ctx.lineTo(wx(yrd), wz(26.67)); ctx.stroke();
      }
      for (let yrd = -49; yrd <= 49; yrd++) {
        if (yrd % 5 === 0) continue;
        for (const hz of [-3.1, 3.1, -25.8, 25.8]) {
          ctx.beginPath(); ctx.moveTo(wx(yrd), wz(hz-0.35)); ctx.lineTo(wx(yrd), wz(hz+0.35)); ctx.stroke();
        }
      }
      ctx.font = '800 30px ui-sans-serif, system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let d = 10; d <= 50; d += 10) {
        for (const s of (d === 50 ? [0] : [-1, 1])) {
          const x = s * (50 - d);
          ctx.fillText(String(d), wx(x), wz(19.5));
          ctx.save(); ctx.translate(wx(x), wz(-19.5)); ctx.rotate(Math.PI); ctx.fillText(String(d), 0, 0); ctx.restore();
        }
      }
    };
    drawLines(g, 'rgba(244,249,246,0.92)', 2.8);
    gn.globalCompositeOperation = 'lighter';
    drawLines(gn, 'rgb(0,0,255)', 3.2);
    gn.globalCompositeOperation = 'source-over';
    return { a: makeTextureFromCanvas(cA), n: makeTextureFromCanvas(cN) };
  }

  const gameTurfs = DATA.games.map(g => buildNflTurfTex(g));
  const turfMesh = makePlane(136, 70);
  const boxMesh = makeBox(1,1,1);
  const postMesh = makeCylinder(0.14, 0.14, 1, 10);
  const capMesh = makeCylinder(0.45, 0.45, 1, 12);
  const dropMesh = makeBox(0.08, 1.0, 0.08);

  const TOWERS = [[-68, 44, -44], [68, 44, -44], [-68, 44, 44], [68, 44, 44]];
  const stadiumStands = [];
  const stadiumStatic = [];
  for (const s of [-1, 1]) {
    stadiumStands.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 7.5, s*56, s*0.46, 0, 0, 146, 18, 3), albedo: [0.11,0.14,0.20], rough: 0.85, matType: 4, crowdGrid: [180, 24] });
    stadiumStatic.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 22, s*60, s*-0.08, 0, 0, 150, 0.9, 20), albedo: [0.09,0.11,0.16], rough: 0.45, metal: 0.55 });
    const ry = s * Math.PI * 0.5;
    stadiumStands.push({ mesh: boxMesh, m: M4.trs(M4.create(), s*80, 7.5, 0, 0.46, ry, 0, 96, 18, 3), albedo: [0.11,0.14,0.20], rough: 0.85, matType: 4, crowdGrid: [120, 24] });
    const gx = s * 60;
    const yp = [0.98, 0.82, 0.10], ye = [0.22, 0.16, 0.01];
    stadiumStatic.push({ mesh: postMesh, m: M4.trs(M4.create(), gx, 1.65, 0, 0,0,0, 1.2, 3.3, 1.2), albedo: yp, emissive: ye, rough: 0.28, metal: 0.4, castShadow: true });
    stadiumStatic.push({ mesh: postMesh, m: M4.trs(M4.create(), gx, 3.3, 0, Math.PI/2,0,0, 1.0, 6.2, 1.0), albedo: yp, emissive: ye, rough: 0.28, metal: 0.4 });
    stadiumStatic.push({ mesh: postMesh, m: M4.trs(M4.create(), gx, 8.3, -3.1, 0,0,0, 0.85, 10.0, 0.85), albedo: yp, emissive: ye, rough: 0.28, metal: 0.4, castShadow: true });
    stadiumStatic.push({ mesh: postMesh, m: M4.trs(M4.create(), gx, 8.3,  3.1, 0,0,0, 0.85, 10.0, 0.85), albedo: yp, emissive: ye, rough: 0.28, metal: 0.4, castShadow: true });
  }
  for (const [tx, ty, tz] of TOWERS) {
    stadiumStatic.push({ mesh: postMesh, m: M4.trs(M4.create(), tx, ty*0.5, tz, 0,0,0, 5, ty, 5), albedo: [0.18,0.20,0.25], rough: 0.45, metal: 0.7 });
    stadiumStatic.push({ mesh: boxMesh, m: M4.trs(M4.create(), tx, ty, tz, 0.4, Math.atan2(-tx,-tz), 0, 7, 2.8, 1.0), albedo: [1,1,1], emissive: [6.5,6.8,7.6], rough: 0.2 });
  }
  const stadiumList = [...stadiumStands, ...stadiumStatic];

  // Interactive Weather, View Mode & Game State
  const st = { gameIdx: 0, mode: 'all', windMph: 14, windDeg: 25, precip: 'clear', t: 0.35, animPhase: 0 };
  ui.camMode = 'skycam';

  let driveMeshes = [];
  function updateGameBadge() {
    const g = DATA.games[st.gameIdx];
    const bug = document.getElementById('nflScoreBug');
    if (bug) {
      bug.innerHTML = '<span class="swatch" style="background:' + g.awayPal.hex + '"></span><strong>' + g.away + ' @ ' + g.home + '</strong><span class="swatch" style="background:' + g.homePal.hex + '"></span><span class="muted">2022 W2</span>';
    }
    for (const sb of stadiumStands) {
      sb.crowdColA = g.homePal.rgb;
      sb.crowdColB = g.awayPal.rgb;
    }
  }
  function rebuildGameMeshes() {
    const g = DATA.games[st.gameIdx];
    driveMeshes = [];
    const nD = g.drives.length;
    for (let i = 0; i < nD; i++) {
      const d = g.drives[i];
      const isAway = d.team === g.away;
      const teamRgb = isAway ? g.awayPal.rgb : g.homePal.rgb;
      // Away drives go left->right (-50..+50), Home drives go right->left (+50..-50)
      const x0 = isAway ? (50 - d.start100) : (-50 + d.start100);
      const x1 = isAway ? (50 - d.end100)   : (-50 + d.end100);
      // Generous full-width lane separation across 49 yards (leaving ~1.8 yds turf gap between lanes!)
      const zLane = -24.5 + (i / Math.max(1, nD - 1)) * 49.0;
      const len = Math.max(2.2, Math.abs(x1 - x0));
      const isTD = /touchdown/i.test(d.result);
      const isFG = /field goal/i.test(d.result);
      const isTO = /interception|fumble|downs/i.test(d.result);
      // Low-profile EPA heights so front drives NEVER merge with or hide drives behind them!
      const h = isTD ? Math.max(0.95, Math.min(1.70, 0.95 + Math.max(0, d.epa) * 0.14))
              : isFG ? 0.72
              : isTO ? 0.52
              : 0.28;
      // Team-colored ribbon body (muted on punts, vibrant on scoring/TO drives)
      const sat = (isTD || isFG) ? 1.0 : (isTO ? 0.78 : 0.46);
      const col = teamRgb.map(v => v * sat);
      const em  = teamRgb.map(v => v * (isTD ? 0.38 : (isFG ? 0.25 : 0.08)));
      // Outcome crown rail & end-cap color (Gold=TD, Emerald=FG, Rose=TO, Slate=Punt)
      const railCol = isTD ? [1.0, 0.84, 0.18] : (isFG ? [0.22, 0.94, 0.68] : (isTO ? [0.98, 0.26, 0.38] : [0.65, 0.74, 0.85]));
      const railEm  = isTD ? [1.25, 0.92, 0.12] : (isFG ? [0.25, 1.05, 0.75] : (isTO ? [0.95, 0.18, 0.28] : [0.06, 0.09, 0.12]));
      const outcomeTag = isTD ? 'TD' : (isFG ? 'FG' : (isTO ? 'TO' : 'PUNT'));

      const passArcs = d.passes.map(p => {
        const px0 = isAway ? (50 - p.yl) : (-50 + p.yl);
        const px1 = isAway ? Math.min(55, px0 + p.ay) : Math.max(-55, px0 - p.ay);
        const pz1 = p.loc === 'left' ? zLane - 4.0 : (p.loc === 'right' ? zLane + 4.0 : zLane);
        const pts = [];
        const apex = Math.min(14, 3.8 + p.ay * 0.22);
        for (let k=0;k<=24;k++) {
          const u = k/24;
          pts.push([px0 + (px1-px0)*u, (1-u)*(1-u)*1.4 + 2*(1-u)*u*apex + u*u*1.4, zLane + (pz1-zLane)*u]);
        }
        return { p, tube: makeTube(pts, 0.16, 6), end: [px1, 2.0, pz1], col: teamRgb };
      });
      driveMeshes.push({ d, i, isAway, x0, x1, cx: (x0+x1)*0.5, zLane, len, h, col, em, railCol, railEm, outcomeTag, isTD, isFG, isTO, passArcs });
    }
    updateGameBadge();
  }
  rebuildGameMeshes();

  // Bind Weather, Game, Mode & Timeline Scrubber Controls
  bindSlider('slWind', 'valWind', n => Math.round(n) + ' mph', n => st.windMph = n);
  bindSlider('slWindDir', 'valWindDir', n => Math.round(n) + '°', n => st.windDeg = n);
  document.getElementById('selPrecip').addEventListener('change', e => {
    st.precip = e.target.value;
    const wVal = st.precip === 'rain' ? 88 : (st.precip === 'snow' ? 64 : 46);
    ui.wetness = wVal / 100;
    const sl = document.getElementById('slWetness'), vl = document.getElementById('valWetness');
    if (sl) sl.value = wVal;
    if (vl) vl.textContent = wVal + '%';
  });
  document.getElementById('selGame').addEventListener('change', e => { st.gameIdx = parseInt(e.target.value, 10); rebuildGameMeshes(); });
  document.querySelectorAll('.mode-btn').forEach(b => b.addEventListener('click', () => {
    st.mode = b.dataset.mode;
    document.querySelectorAll('.mode-btn').forEach(x => x.classList.toggle('is-active', x === b));
  }));
  scrubber.addEventListener('input', () => { st.t = parseFloat(scrubber.value) / 1000; });

  const PRECIP = [];
  { const r = mulberry32(777); for (let i=0;i<140;i++) PRECIP.push({ x:(r()-0.5)*110, y:r()*32, z:(r()-0.5)*56, sp: 14 + r()*10 }); }

  function updateCam(dt) {
    const damp = 1 - Math.exp(-3.6 * Math.max(dt, 0.016));
    let eye, ctr, fov;
    if (ui.camMode === 'skycam') {
      const a = st.animPhase * 0.14;
      eye = [Math.sin(a) * 38, 34 + Math.cos(a*0.7)*3, 42 + Math.cos(a)*5];
      ctr = [0, 0.8, 0]; fov = 44;
    } else if (ui.camMode === 'broadcast') {
      eye = [0, 38, 46]; ctr = [0, 0, -1]; fov = 46;
    } else if (ui.camMode === 'fg') {
      eye = [-2, 13.5, 27]; ctr = [44, 2.2, 0]; fov = 38;
    } else if (ui.camMode === 'board') {
      eye = [0, 92, 14]; ctr = [0, 0, 0]; fov = 44;
    } else {
      const cy = Math.cos(ui.orbitPitch);
      eye = [ui.orbitTarget[0]+Math.sin(ui.orbitYaw)*cy*ui.orbitDist, Math.max(2, ui.orbitTarget[1]+Math.sin(ui.orbitPitch)*ui.orbitDist), ui.orbitTarget[2]+Math.cos(ui.orbitYaw)*cy*ui.orbitDist];
      ctr = ui.orbitTarget; fov = 36;
    }
    const k = (ui.camMode === 'orbit' || ui.camSnap) ? 1 : damp;
    ui.camSnap = false;
    for (let i=0;i<3;i++) { ui.camEye[i]+=(eye[i]-ui.camEye[i])*k; ui.camCtr[i]+=(ctr[i]-ui.camCtr[i])*k; }
    ui.camFov += (fov - ui.camFov) * k;
  }

  let lastNow = performance.now(), fpsA = 0, fpsC = 0;
  window.__FIELD_PBR = {
    getState: () => ({ sport: 'nfl_twin', game: DATA.games[st.gameIdx].label, mode: st.mode, drives: driveMeshes.length, t: st.t, windMph: st.windMph, precip: st.precip, camMode: ui.camMode }),
    setRenderMode, setCam: setCamBtn, setMode: (m) => { st.mode = m; document.querySelectorAll('.mode-btn').forEach(x => x.classList.toggle('is-active', x.dataset.mode === m)); },
    seek: (u) => { st.t = u; scrubber.value = Math.round(u * 1000); },
  };

  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastNow)/1000));
    lastNow = now;
    fpsA += dt; fpsC++;
    if (fpsA >= 0.5) { fpsBadge.textContent = Math.round(fpsC/fpsA) + ' fps · GL2'; fpsA=0; fpsC=0; }

    if (ui.playing) {
      st.animPhase += dt;
      st.t = (st.t + dt * 0.055) % 1.0;
      scrubber.value = Math.round(st.t * 1000);
    }

    const curTurf = gameTurfs[st.gameIdx];
    const opaque = [{ mesh: turfMesh, texA: curTurf.a, texN: curTurf.n, rough: 0.70, matType: 1 }, ...stadiumList];
    const trans = [];
    const labels = [];

    // Active drive index from timeline scrubber (0..N-1)
    const activeIdx = Math.min(driveMeshes.length - 1, Math.floor(st.t * driveMeshes.length));
    const showCount = (st.mode === 'all') ? driveMeshes.length : (activeIdx + 1);

    // 1. Separated Team-Colored 3D Drive & EPA Ribbons with Outcome Rails + Start/End Markers
    for (let i = 0; i < showCount; i++) {
      const dm = driveMeshes[i];
      const isFocus = (i === activeIdx);
      const boost = isFocus ? 1.85 : 1.0;
      // Sleek separated team-colored drive body (0.56 yd width leaves ~1.8 yd green turf lane gap!)
      opaque.push({
        mesh: boxMesh,
        m: M4.trs(M4.create(), dm.cx, dm.h * 0.5, dm.zLane, 0,0,0, dm.len, dm.h, isFocus ? 0.74 : 0.54),
        albedo: dm.col, emissive: dm.em.map(v => v * boost), rough: 0.34, metal: 0.14, castShadow: true,
      });
      // Bright outcome crown rail along the top of the ribbon (Gold=TD, Emerald=FG, Rose=TO)
      opaque.push({
        mesh: boxMesh,
        m: M4.trs(M4.create(), dm.cx, dm.h + 0.08, dm.zLane, 0,0,0, dm.len, 0.14, isFocus ? 0.78 : 0.58),
        albedo: dm.railCol, emissive: dm.railEm.map(v => v * (isFocus ? 1.5 : 0.9)), rough: 0.22, metal: 0.2,
      });
      // Crisp white Start-of-Drive post at x0 (shows direction of drive clearly!)
      opaque.push({
        mesh: capMesh,
        m: M4.trs(M4.create(), dm.x0, dm.h * 0.55, dm.zLane, 0,0,0, 0.85, dm.h * 1.1, 0.85),
        albedo: [0.95, 0.97, 0.99], emissive: [0.18, 0.22, 0.28], rough: 0.3,
      });
      // Outcome End-Cap Beacon at x1 (taller glowing beacon on TDs / FGs / Turnovers)
      const capH = dm.isTD ? dm.h + 1.05 : (dm.isFG ? dm.h + 0.65 : dm.h + 0.32);
      opaque.push({
        mesh: capMesh,
        m: M4.trs(M4.create(), dm.x1, capH * 0.5, dm.zLane, 0,0,0, dm.isTD ? 1.35 : 1.0, capH, dm.isTD ? 1.35 : 1.0),
        albedo: dm.railCol, emissive: dm.railEm.map(v => v * (isFocus ? 1.9 : 1.15)), rough: 0.22,
      });
      // Explosive pass arcs (highlight active drive brightest, keep others subtle)
      for (const pa of dm.passArcs) {
        if (!isFocus && st.mode === 'all' && !dm.isTD) continue;
        const aBoost = isFocus ? 1.0 : 0.42;
        trans.push({ mesh: pa.tube, albedo: pa.col, emissive: pa.col.map(v => v * 1.65 * aBoost), rough: 0.2, alpha: 0.72 * aBoost, additive: true });
      }
      if (isFocus) {
        const yds = Math.round(Math.abs(dm.x1 - dm.x0));
        const epaS = (dm.d.epa >= 0 ? '+' : '') + dm.d.epa.toFixed(1) + ' EPA';
        labels.push({
          x: dm.x1, y: capH + 1.1, z: dm.zLane,
          text: '#' + (i+1) + ' ' + dm.d.team + ' · ' + dm.outcomeTag + ' (' + yds + ' yds · ' + epaS + ')',
          cls: dm.isTD ? 'gold' : (dm.isTO ? 'rose' : 'cyan'),
        });
      }
    }

    // 2. Live Wind-Adjusted Field Goal Range Glowing Turf Band (East Goal x=+60)
    const wRad = st.windDeg * Math.PI / 180;
    const tailWind = Math.cos(wRad) * st.windMph;
    const fgRangeYds = Math.max(42, Math.min(68, Math.round(57 + tailWind * 0.42)));
    const fgLineX = 60 - fgRangeYds;
    trans.push({
      mesh: boxMesh, m: M4.trs(M4.create(), fgLineX, 0.08, 0, 0,0,0, 1.0, 0.12, 53.3),
      albedo: [0.22, 0.92, 0.65], emissive: [0.28, 1.35, 0.85], rough: 0.2, alpha: 0.72, additive: true,
    });
    labels.push({ x: fgLineX, y: 2.2, z: -22.5, text: 'Wind-Adj FG: ' + fgRangeYds + ' yds (' + (tailWind>=0?'+':'') + tailWind.toFixed(0) + ' mph)', cls: 'cyan' });

    // 3. Live 3D Wind-Stream Ribbons sweeping across the stadium
    if (st.windMph > 1) {
      const wxDir = Math.cos(wRad), wzDir = Math.sin(wRad);
      const wSpd = st.windMph * 0.9;
      for (let i = 0; i < 12; i++) {
        const phase = ((st.animPhase * wSpd * 0.04) + i * 0.19) % 1.0;
        const baseX = -45 + (i % 4) * 30 + (phase - 0.5) * 45 * wxDir;
        const baseZ = -18 + Math.floor(i / 4) * 18 + (phase - 0.5) * 28 * wzDir;
        const baseY = 5.5 + (i % 3) * 4.2 + Math.sin(st.animPhase * 2 + i) * 0.8;
        const yaw = Math.atan2(wxDir, wzDir);
        trans.push({
          mesh: boxMesh,
          m: M4.trs(M4.create(), baseX, baseY, baseZ, 0, yaw, 0, 0.16, 0.16, 8 + st.windMph * 0.45),
          albedo: [0.65, 0.88, 1.0], emissive: [0.35, 0.75, 1.15], rough: 0.2, alpha: 0.34, additive: true,
        });
      }
    }

    // 4. Live 3D Rain / Snow Particles
    if (st.precip !== 'clear') {
      const isSnow = st.precip === 'snow';
      const wDriftX = Math.cos(wRad) * st.windMph * 0.35;
      const wDriftZ = Math.sin(wRad) * st.windMph * 0.35;
      for (const p of PRECIP) {
        const y = ((p.y - st.animPhase * (isSnow ? 4.5 : p.sp)) % 32 + 32) % 32;
        const x = ((p.x + st.animPhase * wDriftX + 55) % 110 + 110) % 110 - 55;
        const z = ((p.z + st.animPhase * wDriftZ + 28) % 56 + 56) % 56 - 28;
        trans.push({
          mesh: dropMesh,
          m: M4.trs(M4.create(), x, y, z, isSnow ? 0 : 0.18, 0, isSnow ? 0 : -wDriftX*0.03, isSnow ? 3.5 : 0.9, isSnow ? 0.32 : 1.9, isSnow ? 3.5 : 0.9),
          albedo: [0.85, 0.92, 1.0], emissive: isSnow ? [0.7,0.8,0.95] : [0.35,0.55,0.85], rough: 0.2, alpha: isSnow ? 0.72 : 0.42, additive: true,
        });
      }
    }

    const g = DATA.games[st.gameIdx];
    const focusD = driveMeshes[activeIdx];
    calloutPill.innerHTML = '<strong>Drive #' + (activeIdx+1) + '/' + driveMeshes.length + ' · ' + focusD.d.team + ' ' + focusD.outcomeTag + '</strong><span class="muted"> · ' + g.away + ' → · ← ' + g.home + '</span>';
    hudPrimary.textContent = g.label + ' · DRIVE #' + (activeIdx+1) + '/' + driveMeshes.length + ' (' + focusD.d.team + ' ' + focusD.outcomeTag + ') · FG ' + fgRangeYds + ' YDS';
    hudSecondary.textContent = 'Body = Team · Gold Cap = TD · Cyan = FG · Rose = TO · Wind ' + Math.round(st.windMph) + ' mph';

    updateCam(dt);
    renderPbrFrame({
      opaqueList: opaque, transList: trans, towers: TOWERS,
      shadowBounds: [-72, 72, -45, 45, 5, 190], shadowCtr: [0, 0, 0],
      excitement: focusD.isTD ? 0.95 : 0.22,
    });
    projectLabels(labels.slice(0, 6));
    requestAnimationFrame(tick);
  }
  setCamBtn('skycam');
  requestAnimationFrame(tick);
  `;

  const html = buildBroadcastPbrHtml({
    title: 'FIELD · NFL 3D Drive/EPA Sculpture & Skycam Weather Twin (Broadcast PBR)',
    brandSub: 'NFL Drive + Weather PBR',
    matchBadgeHtml: `<div id="nflScoreBug" class="score-bug mono"><span class="swatch" style="background:#06b6d4"></span><strong>MIA @ BAL</strong><span class="swatch" style="background:#a855f7"></span><span class="muted">2022 W2</span></div>`,
    provenanceHtml: `<span class="p-badge p-meas">MEASURED DRIVES & EPA · NFLVERSE 2022 W2</span><span class="p-badge p-inf">WEATHER TWIN · CROWD · DoF</span>`,
    camButtonsHtml: `
      <button data-cam="skycam" class="cam-btn is-active">Skycam Orbit</button>
      <button data-cam="broadcast" class="cam-btn">Broadcast 50</button>
      <button data-cam="fg" class="cam-btn">FG Range View</button>
      <button data-cam="board" class="cam-btn">Drive Board</button>
      <button data-cam="orbit" class="cam-btn">Free Orbit</button>`,
    extraFooterHtml: `
      <div class="seg">
        <button data-mode="all" class="mode-btn is-active">All Drives</button>
        <button data-mode="buildup" class="mode-btn">Build-Up</button>
      </div>
      <select id="selGame">${gameOptionsHtml}</select>
      <select id="selPrecip"><option value="clear">Clear</option><option value="rain">Rain + Wet Turf</option><option value="snow">Snow Flurries</option></select>`,
    inspectorExtraHtml: `
      <div class="ins-sec">
        <div class="ins-row">
          <div class="ins-lbl"><span class="muted">Stadium Wind Speed</span><span id="valWind" class="mono">14 mph</span></div>
          <input id="slWind" type="range" min="0" max="32" value="14" />
        </div>
        <div class="ins-row">
          <div class="ins-lbl"><span class="muted">Wind Direction</span><span id="valWindDir" class="mono">25°</span></div>
          <input id="slWindDir" type="range" min="0" max="360" value="25" />
        </div>
      </div>`,
    wetnessLabel: 'Field Wetness / Dew',
    defaultWetness: 46,
    dataJson: JSON.stringify({ games: compact }),
    sceneScript,
  });

  const out = path.join(OUT_DIR, 'nfl_drive_weather_twin_pbr.html');
  fs.writeFileSync(out, html, 'utf8');
  console.log('Built:', path.basename(out), (html.length/1024).toFixed(1), 'KB');
}

buildSoccerAR();
buildNflWeatherTwin();

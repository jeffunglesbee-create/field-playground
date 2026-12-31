import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildBroadcastPbrHtml } from './pbr_core.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..');

// ============================================================================
// 1. MLB — STATCAST PITCH TUNNELING & HOME RUN BALLISTICS (BROADCAST PBR)
// ============================================================================
function buildMlb() {
  // Real Statcast 3D kinematic equations in meters (origin = home plate front tip, +Z = toward pitcher's mound at 18.44m, +Y = up, +X = catcher's right)
  const mlbData = {
    matchup: '9th Inning · 2 Out · Full Count',
    pitches: [
      { id: 'ff', name: '4-Seam Fastball', mph: 99.4, rpm: 2480, col: [0.98, 0.34, 0.28], hex: '#fb5647',
        // Release ~16.76m (55ft), slight arm-side run + high ride (less drop than gravity)
        p0: [0.58, 1.88, 16.76], v0: [-1.15, -1.65, -44.2], a: [2.6, -3.4, 8.8], dur: 0.40,
        call: 'Called Strike 1 · Top Rail', badge: '99.4 mph · 2480 rpm · 18" iVB' },
      { id: 'sw', name: 'Sweeper Slider', mph: 85.8, rpm: 2890, col: [0.22, 0.78, 0.98], hex: '#38c7fa',
        // Matches 4-seam tunnel through decision point (~7.2m from plate) then sweeps 17" glove-side!
        p0: [0.58, 1.88, 16.76], v0: [0.65, -1.05, -38.1], a: [-6.8, -8.8, 7.2], dur: 0.46,
        call: 'Swinging Strike 2 · 17" Sweep', badge: '85.8 mph · 2890 rpm · 17" Horz Break' },
      { id: 'fs', name: 'Splitter', mph: 88.2, rpm: 1320, col: [0.98, 0.78, 0.16], hex: '#fac729',
        p0: [0.56, 1.86, 16.76], v0: [-0.85, -0.55, -39.2], a: [2.1, -11.9, 7.6], dur: 0.45,
        call: 'Ball 1 · Bottom Drop-Off', badge: '88.2 mph · 1320 rpm · 34" Drop' },
      { id: 'kc', name: 'Knuckle-Curve', mph: 81.4, rpm: 2740, col: [0.72, 0.48, 0.98], hex: '#b87afa',
        p0: [0.54, 1.92, 16.76], v0: [-0.15, 0.75, -36.1], a: [-3.9, -14.2, 6.8], dur: 0.49,
        call: 'Ball 2 · 12–6 Hammer', badge: '81.4 mph · 2740 rpm · 54" Drop' },
      { id: 'hr', name: 'Walk-Off HR (112.4 mph)', mph: 97.8, rpm: 2410, col: [1.0, 0.84, 0.18], hex: '#ffd62e',
        p0: [0.56, 1.86, 16.76], v0: [-1.05, -1.85, -43.5], a: [2.2, -4.1, 8.6], dur: 0.405,
        isHR: true, exitMph: 112.4, launchDeg: 28.5, distFt: 438, hangSec: 5.4,
        // Batted ball in meters: leaves plate (0, 0.95, 0.25) toward left-center (+Z, -X)
        hrV0: [-18.5, 24.4, 41.2], hrA: [1.1, -9.55, -2.4],
        call: 'HOME RUN · 112.4 mph · 28.5° · 438 ft', badge: 'EXIT 112.4 mph · 28.5° LA · 438 ft' },
    ],
  };

  const sceneScript = `
  // Procedural Ballpark PBR Surface (Mowed Outfield + Infield Clay + Mound + Chalk)
  function buildBallparkTex() {
    const W = 2048, H = 2048;
    const cA = document.createElement('canvas'); cA.width=W; cA.height=H; const g = cA.getContext('2d');
    const cN = document.createElement('canvas'); cN.width=W; cN.height=H; const gn = cN.getContext('2d');
    // World plane covers x: -115..115, z: -25..165 (home plate at 0,0; pitcher at 0,18.44; CF wall ~122m)
    const wx = x => ((x + 115) / 230) * W;
    const wz = z => ((z + 25) / 190) * H;
    const sx = W / 230, sz = H / 190;

    // Outfield mowed diagonal grass stripes
    g.fillStyle = '#1b4722'; g.fillRect(0,0,W,H);
    g.save();
    g.translate(wx(0), wz(0));
    g.rotate(-Math.PI/4);
    for (let i = -30; i <= 30; i++) {
      g.fillStyle = (i % 2 === 0) ? '#1f5126' : '#26602d';
      g.fillRect(i * 68, -2400, 68, 4800);
    }
    g.restore();

    // Warning track reddish-brown clay ring around outfield wall (~115..124m)
    g.strokeStyle = '#6c4932'; g.lineWidth = 7 * sx;
    g.beginPath(); g.arc(wx(0), wz(0), 119 * sx, Math.PI * 0.22, Math.PI * 0.78); g.stroke();

    // Infield dirt arc (radius ~29m from mound)
    g.fillStyle = '#8b6242';
    g.beginPath(); g.ellipse(wx(0), wz(18.44), 29.2 * sx, 29.2 * sz, 0, 0, Math.PI * 2); g.fill();
    // Home plate dirt circle
    g.beginPath(); g.ellipse(wx(0), wz(0), 4.2 * sx, 4.2 * sz, 0, 0, Math.PI * 2); g.fill();
    // Infield grass diamond inside basepaths (rotated 45 deg)
    g.fillStyle = '#245b2b';
    g.beginPath();
    g.moveTo(wx(0), wz(3.8)); g.lineTo(wx(17.5), wz(19.4)); g.lineTo(wx(0), wz(35.0)); g.lineTo(wx(-17.5), wz(19.4));
    g.closePath(); g.fill();
    // Pitcher's mound dirt circle
    g.fillStyle = '#8a5f3e';
    g.beginPath(); g.ellipse(wx(0), wz(18.44), 2.85 * sx, 2.85 * sz, 0, 0, Math.PI * 2); g.fill();

    // Coherent grass/dirt normal + roughness map
    const rand = mulberry32(9904);
    const iA = g.getImageData(0,0,W,H), dA = iA.data;
    const iN = gn.createImageData(W,H), dN = iN.data;
    for (let y=0;y<H;y++) {
      const zW = (y/H)*190 - 25;
      for (let x=0;x<W;x++) {
        const xW = (x/W)*230 - 115;
        const k = (y*W+x)*4;
        const n1 = Math.sin(xW*1.9 + zW*0.5)*18 + (rand()-0.5)*14;
        dA[k]   = Math.max(0, Math.min(255, dA[k] + n1*0.4));
        dA[k+1] = Math.max(0, Math.min(255, dA[k+1] + n1*0.4));
        dN[k]   = Math.max(0, Math.min(255, 128 + n1));
        dN[k+1] = Math.max(0, Math.min(255, 128 + Math.cos(zW*2.1 - xW*0.7)*18 + (rand()-0.5)*14));
        dN[k+2] = 0;
        // Dirt is rougher than damp grass
        const isDirt = dA[k] > dA[k+1] ? 210 : 75;
        dN[k+3] = isDirt;
      }
    }
    g.putImageData(iA, 0, 0); gn.putImageData(iN, 0, 0);

    // Crisp foul lines, batter's boxes, home plate & bases
    const drawChalk = (ctx, col, lw) => {
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw;
      // Foul lines (45 deg from home plate out to 105m)
      ctx.beginPath();
      ctx.moveTo(wx(0), wz(0)); ctx.lineTo(wx(75), wz(75));
      ctx.moveTo(wx(0), wz(0)); ctx.lineTo(wx(-75), wz(75));
      ctx.stroke();
      // Batter's boxes
      ctx.strokeRect(wx(-1.65), wz(-0.8), 1.2 * sx, 1.85 * sz);
      ctx.strokeRect(wx( 0.45), wz(-0.8), 1.2 * sx, 1.85 * sz);
      // Home plate pentagon + pitcher's rubber + 3 bases
      ctx.fillRect(wx(-0.22), wz(-0.2), 0.44 * sx, 0.44 * sz);
      ctx.fillRect(wx(-0.30), wz(18.35), 0.60 * sx, 0.18 * sz);
      for (const [bx, bz] of [[19.4, 19.4], [0, 38.8], [-19.4, 19.4]]) {
        ctx.fillRect(wx(bx - 0.25), wz(bz - 0.25), 0.50 * sx, 0.50 * sz);
      }
    };
    drawChalk(g, 'rgba(246,249,248,0.94)', 3.0);
    gn.globalCompositeOperation = 'lighter';
    drawChalk(gn, 'rgb(0,0,255)', 3.4);
    gn.globalCompositeOperation = 'source-over';
    return { a: makeTextureFromCanvas(cA), n: makeTextureFromCanvas(cN) };
  }

  const bpTex = buildBallparkTex();
  const groundMesh = makePlane(230, 190);
  const mGround = M4.trs(M4.create(), 0, 0, 70, 0, 0, 0, 1, 1, 1);
  const moundMesh = makeCylinder(0.85, 2.85, 0.26, 24);
  const mMound = M4.trs(M4.create(), 0, 0.13, 18.44, 0, 0, 0, 1, 1, 1);
  const boxMesh = makeBox(1, 1, 1);
  const postMesh = makeCylinder(0.06, 0.06, 1, 10);
  const ballMesh = makeSphere(0.042, 12, 16);
  const markerMesh = makeSphere(0.11, 10, 14);
  const ringMesh = makeCylinder(0.42, 0.42, 0.08, 24, true);

  // Build Curved Outfield Wall & Upper Deck Stand Arc + Foul Poles + Floodlights
  const staticList = [
    { mesh: groundMesh, m: mGround, texA: bpTex.a, texN: bpTex.n, rough: 0.72, matType: 1 },
    { mesh: moundMesh, m: mMound, albedo: [0.56, 0.39, 0.26], rough: 0.90 },
    // Pitcher's rubber on mound top
    { mesh: boxMesh, m: M4.trs(M4.create(), 0, 0.27, 18.44, 0,0,0, 0.62, 0.03, 0.15), albedo: [0.96,0.97,0.98], rough: 0.5 },
    // Foul poles (glowing yellow)
    { mesh: postMesh, m: M4.trs(M4.create(), -74, 10, 74, 0,0,0, 2.5, 20, 2.5), albedo: [0.98,0.82,0.12], rough: 0.3, metal: 0.4, emissive: [0.35,0.28,0.02] },
    { mesh: postMesh, m: M4.trs(M4.create(),  74, 10, 74, 0,0,0, 2.5, 20, 2.5), albedo: [0.98,0.82,0.12], rough: 0.3, metal: 0.4, emissive: [0.35,0.28,0.02] },
  ];

  // Outfield wall segments + upper deck grandstand arc (radius ~122m)
  const wallSegs = 22;
  for (let i = 0; i < wallSegs; i++) {
    const a0 = -Math.PI * 0.25 + (i / wallSegs) * (Math.PI * 0.5);
    const a1 = -Math.PI * 0.25 + ((i + 1) / wallSegs) * (Math.PI * 0.5);
    const am = (a0 + a1) * 0.5;
    const rad = 118 + Math.cos(am * 2) * 5;
    const x = Math.sin(am) * rad, z = Math.cos(am) * rad;
    const segW = 2 * rad * Math.sin((a1 - a0) * 0.5) + 0.5;
    // Padded deep-green/navy outfield wall
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), x, 1.9, z, 0, am, 0, segW, 3.8, 1.2), albedo: [0.07, 0.18, 0.14], rough: 0.65 });
    // Yellow HR top rail
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), x, 3.85, z, 0, am, 0, segW, 0.22, 1.3), albedo: [0.98,0.80,0.10], rough: 0.35, emissive: [0.3,0.22,0.02] });
    // Packed Animated Bleacher Crowd Tier behind outfield wall (matType: 4)
    const sx = Math.sin(am) * (rad + 8), sz = Math.cos(am) * (rad + 8);
    staticList.push({
      mesh: boxMesh, m: M4.trs(M4.create(), sx, 7.5, sz, -0.35, am, 0, segW + 1, 10.5, 4.0),
      albedo: [0.10, 0.14, 0.22], rough: 0.85, matType: 4,
      crowdColA: [0.10, 0.24, 0.58], crowdColB: [0.85, 0.16, 0.22], crowdGrid: [36, 16],
    });
  }
  // Procedural Statcast Center-Field Scoreboard Texture
  function buildScoreboardTex() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 384;
    const g = c.getContext('2d');
    g.fillStyle = '#07101f'; g.fillRect(0, 0, 1024, 384);
    g.strokeStyle = '#38bdf8'; g.lineWidth = 8; g.strokeRect(10, 10, 1004, 364);
    g.fillStyle = '#0e1b33'; g.fillRect(28, 28, 968, 90);
    g.fillStyle = '#38bdf8'; g.font = '800 32px ui-monospace, monospace'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('FIELD STATCAST', 50, 74);
    g.fillStyle = '#fbbf24'; g.textAlign = 'right';
    g.fillText('BOT 9 · 2 OUT · 3-2', 974, 74);
    g.fillStyle = '#f8fafc'; g.font = '900 72px ui-sans-serif, system-ui'; g.textAlign = 'center';
    g.fillText('99.4 MPH  |  438 FT', 512, 212);
    g.fillStyle = '#94a3b8'; g.font = '700 25px ui-monospace, monospace';
    g.fillText('TUNNEL 23.8 FT · 2890 RPM SWEEPER · 112.4 EXIT VELO', 512, 316);
    return makeTextureFromCanvas(c);
  }
  const sbTex = buildScoreboardTex();
  // Center-field giant scoreboard monolith (textured front + dark structural bezel)
  staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 17, 134.8, 0, 0, 0, 35.5, 14.2, 1.4), albedo: [0.06, 0.08, 0.13], rough: 0.45, metal: 0.4 });
  staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 17, 133.9, 0, Math.PI, 0, 33.6, 12.6, 0.3), texA: sbTex, matType: 2, albedo: [1,1,1], rough: 0.25, emissive: [0.06, 0.10, 0.16] });

  // 4 Stadium Floodlight Towers
  const TOWERS = [[-65, 42, 40], [65, 42, 40], [-78, 46, 118], [78, 46, 118]];
  for (const [tx, ty, tz] of TOWERS) {
    staticList.push({ mesh: postMesh, m: M4.trs(M4.create(), tx, ty*0.5, tz, 0,0,0, 14, ty, 14), albedo: [0.18,0.21,0.26], rough: 0.45, metal: 0.7 });
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), tx, ty, tz, 0.35, Math.atan2(-tx, 18-tz), 0, 8, 3.2, 1.2), albedo: [1,1,1], rough: 0.2, emissive: [6.5, 6.8, 7.5] });
  }

  // 3D Glass Strike Zone Frame (at z = 0, width 0.432m [17in], y = 0.52..1.08m)
  const szFrame = [];
  const szW = 0.225, szY0 = 0.52, szY1 = 1.08, szYm = (szY0+szY1)*0.5;
  const barCol = [0.75, 0.92, 1.0], barEm = [0.22, 0.48, 0.72];
  szFrame.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, szY0, 0, 0,0,0, szW*2, 0.012, 0.012), albedo: barCol, emissive: barEm, rough: 0.2 });
  szFrame.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, szY1, 0, 0,0,0, szW*2, 0.012, 0.012), albedo: barCol, emissive: barEm, rough: 0.2 });
  szFrame.push({ mesh: boxMesh, m: M4.trs(M4.create(), -szW, szYm, 0, 0,0,0, 0.012, szY1-szY0, 0.012), albedo: barCol, emissive: barEm, rough: 0.2 });
  szFrame.push({ mesh: boxMesh, m: M4.trs(M4.create(),  szW, szYm, 0, 0,0,0, 0.012, szY1-szY0, 0.012), albedo: barCol, emissive: barEm, rough: 0.2 });
  const szGlass = { mesh: boxMesh, m: M4.trs(M4.create(), 0, szYm, 0, 0,0,0, szW*2, szY1-szY0, 0.008), albedo: [0.35, 0.72, 1.0], emissive: [0.05, 0.14, 0.24], rough: 0.12, alpha: 0.14 };
  const tunnelRing = { mesh: ringMesh, m: M4.trs(M4.create(), 0.25, 1.25, 7.25, Math.PI/2, 0, 0, 1.0, 1.0, 1.0), albedo: [0.35, 0.85, 1.0], emissive: [0.18, 0.55, 0.85], rough: 0.2, alpha: 0.28, additive: true };

  // Home & Away Uniform Palettes + Defensive Fielder Positions (meters)
  const HOME_KIT = { jersey: [0.93, 0.94, 0.96], pants: [0.92, 0.93, 0.95], accent: [0.08, 0.19, 0.46], capCol: [0.08, 0.16, 0.42], shoe: [0.08, 0.12, 0.22], longPants: true };
  const AWAY_KIT = { jersey: [0.76, 0.79, 0.84], pants: [0.76, 0.79, 0.84], accent: [0.84, 0.14, 0.18], helmetCol: [0.78, 0.11, 0.16], shoe: [0.14, 0.10, 0.12], longPants: true };
  const FIELDERS = [
    { pos: [21.5, 0, 23.0],  skin: [0.80,0.58,0.44] },
    { pos: [11.5, 0, 35.5],  skin: [0.58,0.38,0.26] },
    { pos: [-12.0, 0, 34.8], skin: [0.74,0.52,0.38] },
    { pos: [-21.2, 0, 22.8], skin: [0.46,0.29,0.20] },
    { pos: [-44.0, 0, 74.0], skin: [0.78,0.56,0.42] },
    { pos: [  0.0, 0, 92.0], skin: [0.54,0.35,0.24] },
    { pos: [ 44.0, 0, 74.0], skin: [0.82,0.61,0.47] },
  ];

  // Emit 16-bone GPU-skinned PBR baseball players with real torso torque & bent joints
  function emitBaseballPlayers(opaque, tFlight, isHrMode, tCycle, hrDur) {
    // 1. Skinned Pitcher on mound (stride + torso rotation + whip arm follow-through)
    const pPhase = Math.min(1, tFlight / 0.28);
    const stride = Math.sin(pPhase * Math.PI * 0.5);
    const armThrow = -1.35 + pPhase * 2.55;
    pushPbrPlayer(opaque, {
      ...HOME_KIT,
      x: 0.18, y: 0.25 - stride * 0.08, z: 18.15 - stride * 1.15,
      yaw: Math.PI, crouch: 0.08 + stride * 0.10, leanX: 0.10 + stride * 0.26, twistY: -0.45 + stride * 0.95,
      legL: -0.22 - stride * 0.38, kneeL: 0.35 + stride * 0.40,
      legR:  0.18 + stride * 0.38, kneeR: 0.28 + stride * 0.25, stanceSpread: 0.15,
      armLX: armThrow, armLZ: 0.32, elbowL: 0.65 - pPhase * 0.45,
      armRX: 0.65 - stride * 0.30, armRZ: -0.32, elbowR: 0.85, gloveSide: 'R',
      skin: [0.78, 0.56, 0.42],
    });

    // 2. Skinned Right-Handed Batter with hip/shoulder torque & bone-locked maple bat!
    let swingProg = 0;
    if (isHrMode) {
      swingProg = Math.max(0, Math.min(1, (tCycle - (hrDur - 0.16)) / 0.28));
    } else {
      swingProg = Math.max(0, Math.min(0.24, (tFlight - 0.24) / 0.22));
    }
    const hipTurn = swingProg * 1.35;
    pushPbrPlayer(opaque, {
      ...AWAY_KIT,
      x: -0.98, y: 0.0, z: 0.05,
      yaw: Math.PI * 0.46 + hipTurn * 0.65,
      twistY: -0.35 + swingProg * 1.15, headYaw: -0.35,
      crouch: 0.11, leanX: 0.10, stanceSpread: 0.19,
      legL: -0.16, legR: 0.16,
      armLX: 0.95 + swingProg * 0.65, armLZ: -0.24 - swingProg * 0.25, elbowL: 1.05 - swingProg * 0.55,
      armRX: 1.05 + swingProg * 0.55, armRZ:  0.22 - swingProg * 0.30, elbowR: 1.15 - swingProg * 0.65,
      bat: true,
      batYaw: 0.25 - swingProg * 1.65,
      batRoll: -0.42 - swingProg * 0.65,
      batPitch: 2.15 - swingProg * 0.95,
      skin: [0.62, 0.41, 0.28],
    });

    // 3. Skinned Catcher crouching behind home plate
    if (ui.camMode !== 'catcher') {
      pushPbrPlayer(opaque, {
        ...HOME_KIT,
        x: 0.06, y: 0.0, z: -1.48,
        yaw: 0.0, crouch: 0.36, leanX: 0.22, stanceSpread: 0.20,
        chestPad: true, helmetCol: [0.08, 0.16, 0.42], capCol: null,
        armLX: 0.95, armLZ: 0.12, elbowL: 0.65, gloveSide: 'L',
        armRX: 0.45, armRZ: -0.25, elbowR: 0.85,
        skin: [0.76, 0.55, 0.41],
      });
    } else {
      pushPbrPlayer(opaque, {
        ...HOME_KIT,
        x: 0.54, y: -0.14, z: -1.55,
        yaw: -0.24, crouch: 0.38, leanX: 0.24, stanceSpread: 0.20,
        chestPad: true, helmetCol: [0.08, 0.16, 0.42], capCol: null,
        armLX: 1.00, armLZ: 0.16, elbowL: 0.60, gloveSide: 'L',
        armRX: 0.38, armRZ: -0.22, elbowR: 0.85,
        skin: [0.76, 0.55, 0.41],
      });
    }

    // 4. Skinned Defensive Fielders
    for (const f of FIELDERS) {
      const yaw = Math.atan2(-f.pos[0], -f.pos[2]);
      pushPbrPlayer(opaque, {
        ...HOME_KIT,
        x: f.pos[0], y: f.pos[1], z: f.pos[2],
        yaw, crouch: 0.15, leanX: 0.16, stanceSpread: 0.18,
        armLX: 0.42, armLZ: 0.22, elbowL: 0.65, gloveSide: 'L',
        armRX: 0.40, armRZ: -0.22, elbowR: 0.65,
        skin: f.skin,
      });
    }
  }

  // Precompute Statcast 3D pitch & HR trajectory tubes
  function evalPitch(p, t) {
    const tc = Math.max(0, Math.min(p.dur, t));
    return [
      p.p0[0] + p.v0[0]*tc + 0.5*p.a[0]*tc*tc,
      Math.max(0.05, p.p0[1] + p.v0[1]*tc + 0.5*p.a[1]*tc*tc),
      p.p0[2] + p.v0[2]*tc + 0.5*p.a[2]*tc*tc,
    ];
  }
  function evalHR(p, tHit) {
    const tc = Math.max(0, Math.min(p.hangSec, tHit));
    const impact = evalPitch(p, p.dur);
    return [
      impact[0] + p.hrV0[0]*tc + 0.5*p.hrA[0]*tc*tc,
      Math.max(0.08, impact[1] + p.hrV0[1]*tc + 0.5*p.hrA[1]*tc*tc),
      impact[2] + p.hrV0[2]*tc + 0.5*p.hrA[2]*tc*tc,
    ];
  }

  const pitchTubes = DATA.pitches.map(p => {
    const pts = [];
    for (let i=0;i<=40;i++) pts.push(evalPitch(p, (i/40)*p.dur));
    let hrTube = null, hrEnd = null;
    if (p.isHR) {
      const hpts = [];
      for (let i=0;i<=64;i++) hpts.push(evalHR(p, (i/64)*p.hangSec));
      hrTube = makeTube(hpts, u => 0.14 + 0.26 * Math.sin(u * Math.PI), 8);
      hrEnd = hpts[hpts.length - 1];
    }
    return { p, tube: makeTube(pts, u => 0.022 + 0.024*u, 8), end: pts[pts.length-1], hrTube, hrEnd };
  });

  // Playback State: mode = 'tunnel' (all 4 pitches fire simultaneously!) | 'sequence' | 'hr'
  const st = { mode: 'tunnel', activeIdx: 0, t: 0, cycleDur: 2.2 };
  ui.camMode = 'catcher';

  function setMode(m) {
    st.mode = m; st.t = 0;
    st.cycleDur = (m === 'hr') ? 6.6 : 2.2;
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('is-active', b.dataset.mode === m));
    if (m === 'hr') setCamBtn('ballpark');
    else if (ui.camMode === 'ballpark') setCamBtn('catcher');
  }
  document.querySelectorAll('.mode-btn').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));

  scrubber.addEventListener('input', () => { st.t = (parseFloat(scrubber.value)/1000) * st.cycleDur; });

  function updateCam(ball, dt) {
    const damp = 1 - Math.exp(-4.5 * Math.max(dt, 0.016));
    let eye, ctr, fov;
    if (ui.camMode === 'catcher') {
      eye = [-0.15, 1.24, -3.55]; ctr = [0.02, 1.08, 12.0]; fov = 36;
    } else if (ui.camMode === 'side') {
      eye = [-17.8, 2.55, 8.8]; ctr = [0.0, 1.15, 8.8]; fov = 36;
    } else if (ui.camMode === 'pitcher') {
      eye = [0.95, 2.35, 21.8]; ctr = [-0.1, 0.92, 0.0]; fov = 26;
    } else if (ui.camMode === 'ballpark') {
      const follow = (st.mode === 'hr' && st.t > 0.42);
      eye = [-8.0, 17.0, -23.0];
      ctr = follow ? [ball[0]*0.65, Math.max(4, ball[1]*0.55), Math.max(25, ball[2]*0.72)] : [0, 6.0, 56.0];
      fov = follow ? 34 : 38;
    } else {
      const cy = Math.cos(ui.orbitPitch);
      eye = [ui.orbitTarget[0]+Math.sin(ui.orbitYaw)*cy*ui.orbitDist, Math.max(0.8, ui.orbitTarget[1]+Math.sin(ui.orbitPitch)*ui.orbitDist), ui.orbitTarget[2]+Math.cos(ui.orbitYaw)*cy*ui.orbitDist];
      ctr = ui.orbitTarget; fov = 34;
    }
    const k = (ui.camMode === 'orbit' || ui.camSnap) ? 1 : damp;
    ui.camSnap = false;
    for (let i=0;i<3;i++) { ui.camEye[i]+=(eye[i]-ui.camEye[i])*k; ui.camCtr[i]+=(ctr[i]-ui.camCtr[i])*k; }
    ui.camFov += (fov - ui.camFov) * k;
  }

  let lastNow = performance.now(), fpsA = 0, fpsC = 0;
  window.__FIELD_PBR = {
    getState: () => ({ sport: 'mlb', mode: st.mode, t: st.t, camMode: ui.camMode, renderMode: ui.renderMode }),
    setRenderMode, setCam: setCamBtn, setMode, seek: (u) => { st.t = u * st.cycleDur; },
  };

  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastNow)/1000));
    lastNow = now;
    fpsA += dt; fpsC++;
    if (fpsA >= 0.5) { fpsBadge.textContent = Math.round(fpsC/fpsA) + ' fps · GL2'; fpsA=0; fpsC=0; }

    if (ui.playing) {
      st.t += dt * (st.mode === 'hr' ? 1.0 : 0.42);
      if (st.t >= st.cycleDur) {
        st.t = 0;
        if (st.mode === 'sequence') st.activeIdx = (st.activeIdx + 1) % 4;
      }
      scrubber.value = Math.round((st.t / st.cycleDur) * 1000);
    }

    const opaque = [...staticList, ...szFrame];
    const trans = [szGlass];
    const labels = [];
    let focusBall = [0, 1.0, 9.0];

    if (st.mode === 'tunnel') {
      trans.push(tunnelRing);
      const tFlight = Math.min(0.49, st.t * 0.45);
      emitBaseballPlayers(opaque, tFlight, false, st.t, 0.405);
      for (let i = 0; i < 4; i++) {
        const pt = pitchTubes[i];
        const bp = evalPitch(pt.p, tFlight);
        opaque.push({ mesh: ballMesh, m: M4.trs(M4.create(), bp[0], bp[1], bp[2], 0,0,0, 1.15,1.15,1.15), albedo: [0.98,0.97,0.94], emissive: pt.p.col.map(v=>v*0.55), rough: 0.25, castShadow: true });
        trans.push({ mesh: pt.tube, albedo: pt.p.col, emissive: pt.p.col.map(v=>v*1.4), rough: 0.2, alpha: 0.62, additive: true });
        if (tFlight >= pt.p.dur * 0.85) {
          labels.push({ x: pt.end[0], y: pt.end[1] + 0.08, z: pt.end[2], text: pt.p.name + ' · ' + pt.p.mph + ' mph', cls: i===0?'rose':(i===1?'cyan':'gold') });
        }
      }
      labels.push({ x: 0.25, y: 1.78, z: 7.25, text: 'Tunnel Point (23.8 ft)', cls: 'cyan' });
      calloutPill.innerHTML = '<strong>4-Pitch Tunnel</strong><span class="muted"> · 99.4 FF vs 85.8 Sweeper (17" split)</span>';
      hudPrimary.textContent = 'TUNNEL OVERLAY · ' + (tFlight*1000).toFixed(0) + ' ms';
      hudSecondary.textContent = 'Decision Split: 150 ms before plate';
      bannerTop.style.opacity = '0';
    } else if (st.mode === 'sequence') {
      const pt = pitchTubes[st.activeIdx];
      const tFlight = Math.min(pt.p.dur, st.t * 0.42);
      emitBaseballPlayers(opaque, tFlight, false, st.t, pt.p.dur);
      focusBall = evalPitch(pt.p, tFlight);
      opaque.push({ mesh: ballMesh, m: M4.trs(M4.create(), focusBall[0], focusBall[1], focusBall[2], 0,0,0, 1.3,1.3,1.3), albedo: [0.98,0.97,0.94], emissive: pt.p.col.map(v=>v*0.4), rough: 0.22, castShadow: true });
      trans.push({ mesh: pt.tube, albedo: pt.p.col, emissive: pt.p.col.map(v=>v*1.6), rough: 0.2, alpha: 0.72, additive: true });
      labels.push({ x: focusBall[0], y: focusBall[1] + 0.14, z: focusBall[2], text: pt.p.name + ' · ' + pt.p.mph + ' mph', cls: 'gold' });
      calloutPill.innerHTML = '<strong>' + pt.p.name + '</strong><span class="muted"> · ' + pt.p.call + '</span>';
      hudPrimary.textContent = pt.p.badge;
      hudSecondary.textContent = 'Flight: ' + (tFlight*1000).toFixed(0) + ' / ' + Math.round(pt.p.dur*1000) + ' ms';
      bannerTop.style.opacity = '0';
    } else {
      // Walk-off Home Run Ballistics!
      const hr = pitchTubes[4];
      const tFlight = Math.min(hr.p.dur, st.t);
      emitBaseballPlayers(opaque, tFlight, true, st.t, hr.p.dur);
      let ballScale = 1.35;
      if (st.t <= hr.p.dur) {
        focusBall = evalPitch(hr.p, st.t);
        trans.push({ mesh: hr.tube, albedo: [0.95,0.4,0.3], emissive: [1.2,0.4,0.25], rough: 0.2, alpha: 0.55, additive: true });
      } else {
        const th = st.t - hr.p.dur;
        focusBall = evalHR(hr.p, th);
        const dist = Math.hypot(focusBall[0], focusBall[2]);
        ballScale = 1.45 + Math.min(6.2, dist / 18.0);
        trans.push({ mesh: hr.hrTube, albedo: [1.0, 0.82, 0.22], emissive: [1.8, 1.25, 0.22], rough: 0.2, alpha: 0.78, additive: true });
        opaque.push({ mesh: markerMesh, m: M4.trs(M4.create(), hr.hrEnd[0], hr.hrEnd[1], hr.hrEnd[2], 0,0,0, 8,8,8), albedo: [1,0.85,0.18], emissive: [2.2,1.6,0.2], rough: 0.2 });
        labels.push({ x: hr.hrEnd[0], y: hr.hrEnd[1] + 2.5, z: hr.hrEnd[2], text: '438 ft · 112.4 mph · 28.5°', cls: 'gold' });
      }
      opaque.push({ mesh: ballMesh, m: M4.trs(M4.create(), focusBall[0], focusBall[1], focusBall[2], 0,0,0, ballScale, ballScale, ballScale), albedo: [1,0.98,0.92], emissive: [1.8,1.5,0.6], rough: 0.2, castShadow: true });
      calloutPill.innerHTML = '<strong>WALK-OFF HR</strong><span class="muted"> · 112.4 mph · 28.5° · 438 ft</span>';
      hudPrimary.textContent = 'EXIT 112.4 mph · LA 28.5° · 438 ft';
      hudSecondary.textContent = 'Apex: ' + (focusBall[1]*3.281).toFixed(0) + ' ft · Hang: ' + Math.max(0, st.t - hr.p.dur).toFixed(1) + 's';
      bannerPill.textContent = 'STATCAST MOONSHOT · 112.4 MPH · 438 FT';
      bannerTop.style.opacity = st.t > 0.6 ? '1' : '0';
    }

    updateCam(focusBall, dt);
    const mlbExc = (st.mode === 'hr' && st.t > 0.5) ? 1.0 : 0.18;
    const mlbFocus = ui.camMode === 'catcher' ? 9.5 : (ui.camMode === 'side' ? 17.5 : null);
    renderPbrFrame({
      opaqueList: opaque, transList: trans, towers: TOWERS,
      shadowBounds: [-65, 65, -20, 110, 5, 220], shadowCtr: [0, 0, 35],
      ballPos: focusBall, ballShadowOn: true,
      excitement: mlbExc, focusDist: mlbFocus,
    });
    projectLabels(labels);
    requestAnimationFrame(tick);
  }
  setCamBtn('catcher');
  requestAnimationFrame(tick);
  `;

  const html = buildBroadcastPbrHtml({
    title: 'FIELD · MLB Statcast Pitch Tunneling & HR Ballistics (Broadcast PBR)',
    brandSub: 'MLB Ballistics PBR',
    matchBadgeHtml: `<div class="score-bug mono"><span class="swatch" style="background:#fb5647"></span><strong>STATCAST</strong><span class="muted">9th · 2 Out · 3–2</span></div>`,
    provenanceHtml: `<span class="p-badge p-inf">STATCAST KINEMATICS · ILLUSTRATIVE AT-BAT</span><span class="p-badge p-proc">PLAYERS & BALLPARK: PROCEDURAL PBR</span>`,
    camButtonsHtml: `
      <button data-cam="catcher" class="cam-btn is-active">Catcher Tunnel</button>
      <button data-cam="side" class="cam-btn">Side Break</button>
      <button data-cam="pitcher" class="cam-btn">Pitcher</button>
      <button data-cam="ballpark" class="cam-btn">Ballpark HR</button>
      <button data-cam="orbit" class="cam-btn">Free Orbit</button>`,
    extraFooterHtml: `
      <div class="seg">
        <button data-mode="tunnel" class="mode-btn is-active">4-Pitch Tunnel</button>
        <button data-mode="sequence" class="mode-btn">Pitch-by-Pitch</button>
        <button data-mode="hr" class="mode-btn">438ft HR Arc</button>
      </div>`,
    wetnessLabel: 'Outfield Dew / Sheen',
    defaultWetness: 48,
    dataJson: JSON.stringify(mlbData),
    sceneScript,
  });

  const out = path.join(OUT_DIR, 'mlb_statcast_ballistics_pbr.html');
  fs.writeFileSync(out, html, 'utf8');
  console.log('Built:', path.basename(out), (html.length/1024).toFixed(1), 'KB');
}

// ============================================================================
// 2. NBA — VARNISHED-HARDWOOD 3D SHOT-CHART BARRAGE (REAL ESPN 401910160)
// ============================================================================
function buildNba() {
  const nbaRaw = JSON.parse(fs.readFileSync(path.join(__dirname, 'nba_ny_cle_compact.json'), 'utf8'));
  const sceneScript = `
  // Procedural Varnished Maple Hardwood PBR Court (94 x 50 ft -> world units in feet!)
  function buildHardwoodTex() {
    const W = 2048, H = 1024;
    const cA = document.createElement('canvas'); cA.width=W; cA.height=H; const g = cA.getContext('2d');
    const cN = document.createElement('canvas'); cN.width=W; cN.height=H; const gn = cN.getContext('2d');
    const AW = 114, AH = 70; // apron + court
    const wx = x => ((x + AW*0.5)/AW)*W;
    const wz = z => ((z + AH*0.5)/AH)*H;
    const sx = W/AW, sz = H/AH;

    // Dark Rocket Arena surround floor
    g.fillStyle = '#151924'; g.fillRect(0,0,W,H);
    // Regulation 94x50 maple hardwood planks
    const rand = mulberry32(401910160);
    const x0 = wx(-47), z0 = wz(-25), cw = 94*sx, ch = 50*sz;
    const rows = 56, rowH = ch / rows;
    for (let r = 0; r < rows; r++) {
      let cx = x0;
      while (cx < x0 + cw) {
        const pw = (45 + rand()*90);
        const shade = 0.88 + rand()*0.22;
        g.fillStyle = \`rgb(\${Math.round(212*shade)},\${Math.round(166*shade)},\${Math.round(112*shade)})\`;
        g.fillRect(cx, z0 + r*rowH, Math.min(pw, x0+cw-cx), rowH + 0.6);
        cx += pw;
      }
    }
    // Cavalier wine-red painted keys & apron border
    g.fillStyle = '#6f1d32';
    g.fillRect(wx(-47), wz(-8), 19*sx, 16*sz);
    g.fillRect(wx( 28), wz(-8), 19*sx, 16*sz);
    // Center circle wine & gold emblem
    g.beginPath(); g.ellipse(wx(0), wz(0), 6.2*sx, 6.2*sz, 0, 0, Math.PI*2); g.fill();
    g.strokeStyle = '#e5a93c'; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#e5a93c'; g.font = '900 72px ui-sans-serif, system-ui'; g.textAlign='center'; g.textBaseline='middle';
    g.fillText('CLE', wx(0), wz(0));

    // Plank seam normal + glossy varnish roughness map
    const iN = gn.createImageData(W,H), dN = iN.data;
    for (let y=0;y<H;y++) {
      const seam = ((y % Math.max(2, Math.round(rowH))) === 0) ? 35 : 0;
      for (let x=0;x<W;x++) {
        const k = (y*W+x)*4;
        dN[k]   = 128 + (rand()-0.5)*10;
        dN[k+1] = Math.max(0, Math.min(255, 128 + seam + (rand()-0.5)*10));
        dN[k+2] = 0;
        dN[k+3] = 28; // low roughness -> silky varnished clearcoat reflection!
      }
    }
    gn.putImageData(iN, 0, 0);

    // Regulation court lines (half-court, 3pt arcs, keys, free-throw circles, restricted arcs)
    const drawLines = (ctx, col, lw) => {
      ctx.strokeStyle = col; ctx.lineWidth = lw;
      ctx.strokeRect(wx(-47), wz(-25), 94*sx, 50*sz);
      ctx.beginPath(); ctx.moveTo(wx(0), wz(-25)); ctx.lineTo(wx(0), wz(25)); ctx.stroke();
      for (const s of [-1, 1]) {
        const hx = s * 41.75;
        ctx.strokeRect(Math.min(wx(s*47), wx(s*28)), wz(-8), 19*sx, 16*sz);
        ctx.beginPath(); ctx.ellipse(wx(s*28), wz(0), 6*sx, 6*sz, 0, 0, Math.PI*2); ctx.stroke();
        // 3-point arc (23.75ft radius, 22ft corners)
        ctx.beginPath();
        if (s === -1) {
          ctx.moveTo(wx(-47), wz(-22)); ctx.lineTo(wx(-33), wz(-22));
          ctx.ellipse(wx(hx), wz(0), 23.75*sx, 23.75*sz, 0, -1.18, 1.18);
          ctx.lineTo(wx(-47), wz(22));
        } else {
          ctx.moveTo(wx(47), wz(-22)); ctx.lineTo(wx(33), wz(-22));
          ctx.ellipse(wx(hx), wz(0), 23.75*sx, 23.75*sz, 0, Math.PI+1.18, Math.PI-1.18, true);
          ctx.lineTo(wx(47), wz(22));
        }
        ctx.stroke();
      }
    };
    drawLines(g, '#f8fafc', 3.4);
    gn.globalCompositeOperation = 'lighter';
    drawLines(gn, 'rgb(0,0,255)', 3.8);
    gn.globalCompositeOperation = 'source-over';
    return { a: makeTextureFromCanvas(cA), n: makeTextureFromCanvas(cN) };
  }

  const hwTex = buildHardwoodTex();
  const courtMesh = makePlane(114, 70);
  const boxMesh = makeBox(1, 1, 1);
  const postMesh = makeCylinder(0.25, 0.25, 1, 12);
  const rimMesh = makeCylinder(0.82, 0.82, 0.14, 24, true);
  const netMesh = makeCylinder(0.75, 0.44, 1.45, 16, true);
  const ballMesh = makeSphere(0.42, 14, 18);
  const ringMesh = makeCylinder(1.2, 1.2, 0.08, 20);

  // Procedural Court-Side Arena LED Ribbon Texture
  function buildLedTex() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#240812'; g.fillRect(0, 0, 1024, 128);
    g.fillStyle = '#860038'; g.fillRect(0, 8, 1024, 112);
    g.fillStyle = '#e5a93c'; g.fillRect(0, 8, 1024, 10); g.fillRect(0, 110, 1024, 10);
    g.fillStyle = '#fef3c7'; g.font = '900 44px ui-sans-serif, system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('CLEVELAND CAVALIERS  ·  ROCKET ARENA  ·  NYK @ CLE', 512, 66);
    return makeTextureFromCanvas(c);
  }
  const ledTex = buildLedTex();

  // Arena Lighting Towers (Overhead Arena Rig + Jumbotron Glow)
  const TOWERS = [[-26, 40, -18], [26, 40, -18], [-26, 40, 18], [26, 40, 18]];
  const staticList = [
    { mesh: courtMesh, texA: hwTex.a, texN: hwTex.n, rough: 0.28, matType: 1 },
    // Overhead hanging Jumbotron casting specular reflection onto the varnished hardwood!
    { mesh: boxMesh, m: M4.trs(M4.create(), 0, 34, 0, 0,0,0, 16, 7, 10), albedo: [0.06,0.08,0.14], rough: 0.25, emissive: [0.45, 0.72, 1.15] },
  ];
  // Arena bowl animated crowd stands + Court-side LED ribbon boards + Hoops
  for (const s of [-1, 1]) {
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 1.4, s*30.5, 0, s < 0 ? 0 : Math.PI, 0, 96, 2.6, 0.4), texA: ledTex, matType: 2, albedo: [1,1,1], rough: 0.3, emissive: [0.14, 0.06, 0.04] });
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 8.5, s*44, s*0.48, 0, 0, 124, 22, 2.5), albedo: [0.08, 0.10, 0.15], rough: 0.85, matType: 4, crowdColA: [0.62,0.08,0.24], crowdColB: [0.92,0.72,0.22], crowdGrid: [130, 22] });
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), s*66, 8.5, 0, 0.48, s*Math.PI/2, 0, 84, 22, 2.5), albedo: [0.08, 0.10, 0.15], rough: 0.85, matType: 4, crowdColA: [0.62,0.08,0.24], crowdColB: [0.92,0.72,0.22], crowdGrid: [92, 22] });
    // Stanchion, orange rim, net
    const hx = s * 41.75, bx = s * 43.0, px = s * 49.0;
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), px, 5.5, 0, 0,0,0, 1.4, 11, 1.4), albedo: [0.12,0.14,0.18], rough: 0.35, metal: 0.6, castShadow: true });
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), (px+bx)*0.5, 11.2, 0, 0,0,0, Math.abs(px-bx), 0.7, 0.7), albedo: [0.14,0.16,0.22], rough: 0.35, metal: 0.6 });
    staticList.push({ mesh: rimMesh, m: M4.trs(M4.create(), hx, 10.0, 0, 0,0,0, 1,1,1), albedo: [0.96,0.34,0.06], rough: 0.22, metal: 0.65, emissive: [0.18,0.04,0.0], castShadow: true });
    staticList.push({ mesh: netMesh, m: M4.trs(M4.create(), hx, 9.25, 0, 0,0,0, 1,1,1), albedo: [0.95,0.96,0.98], rough: 0.7, matType: 3, doubleSided: true });
  }
  const glassBoards = [-1, 1].map(s => ({
    mesh: boxMesh, m: M4.trs(M4.create(), s*43.0, 11.5, 0, 0,0,0, 0.18, 3.8, 6.0),
    albedo: [0.65, 0.85, 1.0], emissive: [0.08, 0.16, 0.26], rough: 0.08, alpha: 0.24,
  }));

  // NBA Authentic Uniform Kits (CLE Wine & Gold vs NYK Royal Blue & Orange)
  const CLE_KIT = { jersey: [0.54, 0.05, 0.22], pants: [0.54, 0.05, 0.22], accent: [0.92, 0.72, 0.22], shoe: [0.92, 0.76, 0.26], sleeves: false };
  const NYK_KIT = { jersey: [0.11, 0.27, 0.58], pants: [0.11, 0.27, 0.58], accent: [0.96, 0.50, 0.14], shoe: [0.96, 0.52, 0.16], sleeves: false };
  const SKINS = [[0.45,0.28,0.19], [0.60,0.40,0.27], [0.38,0.23,0.16], [0.74,0.53,0.39], [0.52,0.34,0.23]];

  // Emit 5v5 16-bone GPU-skinned PBR basketball players (active shooter at exact measured ESPN coordinate!)
  function emitNbaPlayers(opaque, ev, u) {
    const offKit = ev.side === 'home' ? CLE_KIT : NYK_KIT;
    const defKit = ev.side === 'home' ? NYK_KIT : CLE_KIT;
    const s = ev.to[0] >= 0 ? 1 : -1;
    const sx = ev.from[0], sz = ev.from[1];
    const hx = ev.to[0], hz = ev.to[1];
    const dx = hx - sx, dz = hz - sz;
    const dist = Math.hypot(dx, dz) || 1;
    const yawToRim = Math.atan2(dx, dz);

    // 1. Skinned Active Shooter with authentic jump-shot knee load & gooseneck shooting elbow!
    const jumpCurve = Math.sin(Math.min(1, u / 0.42) * Math.PI);
    const yJump = ev.isDunk ? jumpCurve * 2.8 : jumpCurve * 1.45;
    const armUp = u < 0.55 ? 2.45 : Math.max(0.6, 2.45 - (u - 0.55) * 3.0);
    const shootElbow = u < 0.15 ? 1.15 : 0.22;
    pushPbrPlayer(opaque, {
      ...offKit, scale: 3.38,
      x: sx, y: yJump, z: sz, yaw: yawToRim,
      crouch: u < 0.08 ? 0.14 : 0.0,
      armRX: armUp, armRZ: -0.08, elbowR: shootElbow,
      armLX: Math.min(2.0, armUp * 0.80), armLZ: 0.16, elbowL: 0.65,
      legL: -jumpCurve * 0.22, kneeL: jumpCurve * 0.45,
      legR:  jumpCurve * 0.14, kneeR: jumpCurve * 0.35,
      skin: SKINS[0],
    });

    // 2. Skinned Closeout Defender contesting ~3.8 ft rim-side
    const closeDist = Math.min(dist * 0.55, 3.9);
    const cx = sx + (dx / dist) * closeDist;
    const cz = sz + (dz / dist) * closeDist;
    const contestJump = Math.sin(Math.min(1, Math.max(0, (u - 0.05) / 0.40)) * Math.PI) * 1.05;
    pushPbrPlayer(opaque, {
      ...defKit, scale: 3.35,
      x: cx, y: contestJump, z: cz, yaw: yawToRim + Math.PI,
      crouch: contestJump > 0.1 ? 0.0 : 0.14,
      armLX: 2.38, armLZ: 0.14, elbowL: 0.18,
      armRX: 0.65, armRZ: -0.35, elbowR: 0.65,
      skin: SKINS[1],
    });

    // 3. Illustrative Half-Court 4 Offensive Teammates + 4 Help Defenders
    const offSpots = [
      [s * 18.0,  -4.0],
      [s * 28.0,  21.0],
      [s * 28.0, -21.0],
      [s * 36.5,  -7.5],
      [s * 22.0,  13.5],
    ];
    let placed = 0;
    for (let i = 0; i < offSpots.length && placed < 4; i++) {
      const [ox, oz] = offSpots[i];
      if (Math.hypot(ox - sx, oz - sz) < 6.5) continue;
      const oYaw = Math.atan2(hx - ox, hz - oz);
      pushPbrPlayer(opaque, {
        ...offKit, scale: 3.30 + (placed % 2) * 0.12,
        x: ox, y: 0, z: oz, yaw: oYaw, crouch: 0.08,
        armLX: 0.52, armLZ: 0.22, elbowL: 0.72,
        armRX: 0.52, armRZ: -0.22, elbowR: 0.72,
        skin: SKINS[(placed + 2) % SKINS.length],
      });
      const ddx = (hx - ox) * 0.26, ddz = (hz - oz) * 0.26;
      const dxp = ox + ddx, dzp = oz + ddz;
      pushPbrPlayer(opaque, {
        ...defKit, scale: 3.32,
        x: dxp, y: 0, z: dzp, yaw: Math.atan2(sx - dxp, sz - dzp), crouch: 0.16, stanceSpread: 0.18,
        armLX: 0.42, armLZ: 0.48, elbowL: 0.55,
        armRX: 0.42, armRZ: -0.48, elbowR: 0.55,
        skin: SKINS[(placed + 3) % SKINS.length],
      });
      placed++;
    }
  }

  // Filter out non-shot events (e.g. turnovers) so every arc is a genuine measured shot attempt!
  const realShots = DATA.events.filter(ev => ev.made || ev.isMiss);

  function evalShot(ev, u) {
    const x0 = ev.from[0], z0 = ev.from[1], x1 = ev.to[0], z1 = ev.to[1];
    const y0 = ev.isDunk ? 8.8 : 7.8;
    const y1 = ev.made ? 10.05 : 10.25;
    const apex = ev.isDunk ? 10.8 : Math.min(22.5, 13.5 + ev.distFt * 0.32);
    const x = x0 + (x1 - x0) * u;
    const z = z0 + (z1 - z0) * u;
    const y = (1-u)*(1-u)*y0 + 2*(1-u)*u*apex + u*u*y1;
    return [x, y, z];
  }
  const shotObjs = realShots.map(ev => {
    const pts = [];
    for (let i=0;i<=36;i++) pts.push(evalShot(ev, i/36));
    const col = ev.made ? (ev.side === 'home' ? [0.98, 0.78, 0.18] : [0.24, 0.78, 1.0]) : [0.95, 0.32, 0.42];
    return { ev, tube: makeTube(pts, u => (ev.made ? 0.13 : 0.09) * (0.6 + 0.6*Math.sin(u*Math.PI)), 8), col };
  });

  const st = { mode: 'barrage', idx: 0, t: 0 };
  ui.camMode = 'arena';
  function setMode(m) {
    st.mode = m; st.t = 0;
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('is-active', b.dataset.mode === m));
  }
  document.querySelectorAll('.mode-btn').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  scrubber.addEventListener('input', () => {
    const u = parseFloat(scrubber.value)/1000;
    st.idx = Math.min(shotObjs.length - 1, Math.floor(u * shotObjs.length));
    st.t = (u * shotObjs.length - st.idx) * 1.4;
  });

  function updateCam(ball, dt) {
    const damp = 1 - Math.exp(-3.8 * Math.max(dt, 0.016));
    let eye, ctr, fov;
    if (ui.camMode === 'arena') {
      eye = [ball[0]*0.35, 25.0, 56.0]; ctr = [ball[0]*0.55, 4.5, 0.0]; fov = 33;
    } else if (ui.camMode === 'baseline') {
      const s = ball[0] >= 0 ? 1 : -1;
      eye = [s * 54.0, 6.4, 24.5]; ctr = [s * 28.0, 6.4, 0.0]; fov = 37;
    } else if (ui.camMode === 'overhead') {
      eye = [0, 76, 18]; ctr = [0, 0, 0]; fov = 42;
    } else {
      const cy = Math.cos(ui.orbitPitch);
      eye = [ui.orbitTarget[0]+Math.sin(ui.orbitYaw)*cy*ui.orbitDist, Math.max(2, ui.orbitTarget[1]+Math.sin(ui.orbitPitch)*ui.orbitDist), ui.orbitTarget[2]+Math.cos(ui.orbitYaw)*cy*ui.orbitDist];
      ctr = ui.orbitTarget; fov = 34;
    }
    const k = (ui.camMode === 'orbit' || ui.camSnap) ? 1 : damp;
    ui.camSnap = false;
    for (let i=0;i<3;i++) { ui.camEye[i]+=(eye[i]-ui.camEye[i])*k; ui.camCtr[i]+=(ctr[i]-ui.camCtr[i])*k; }
    ui.camFov += (fov - ui.camFov) * k;
  }

  let lastNow = performance.now(), fpsA = 0, fpsC = 0;
  window.__FIELD_PBR = {
    getState: () => ({ sport: 'nba', mode: st.mode, shots: shotObjs.length, idx: st.idx, camMode: ui.camMode, renderMode: ui.renderMode }),
    setRenderMode, setCam: setCamBtn, setMode,
  };

  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastNow)/1000));
    lastNow = now;
    fpsA += dt; fpsC++;
    if (fpsA >= 0.5) { fpsBadge.textContent = Math.round(fpsC/fpsA) + ' fps · GL2'; fpsA=0; fpsC=0; }

    const shotDur = st.mode === 'barrage' ? 1.45 : 2.3;
    if (ui.playing) {
      st.t += dt;
      if (st.t >= shotDur) { st.t = 0; st.idx = (st.idx + 1) % shotObjs.length; }
      scrubber.value = Math.round(((st.idx + st.t/shotDur) / shotObjs.length) * 1000);
    }

    const opaque = [...staticList];
    const trans = [...glassBoards];
    const labels = [];
    const cur = shotObjs[st.idx];
    const u = Math.min(1, st.t / (shotDur * 0.78));
    const ball = evalShot(cur.ev, u);
    const isSplash = (st.mode !== 'all' && u > 0.78 && cur.ev.made);

    if (st.mode === 'all') {
      for (const s of shotObjs) {
        trans.push({ mesh: s.tube, albedo: s.col, emissive: s.col.map(v=>v*(s.ev.made?1.25:0.55)), rough: 0.2, alpha: s.ev.made ? 0.65 : 0.28, additive: true });
        opaque.push({ mesh: ringMesh, m: M4.trs(M4.create(), s.ev.from[0], 0.05, s.ev.from[1], 0,0,0, 1,1,1), albedo: s.col, emissive: s.col.map(v=>v*0.9), rough: 0.2 });
      }
      calloutPill.innerHTML = '<strong>All ' + shotObjs.length + ' Measured Shots</strong><span class="muted"> · Gold = CLE · Cyan = NYK · Rose = Miss</span>';
      hudPrimary.textContent = shotObjs.length + ' MEASURED ESPN SHOTS · ROCKET ARENA';
      hudSecondary.textContent = 'Gold = CLE Make · Cyan = NYK Make · Rose = Miss';
      bannerTop.style.opacity = '0';
    } else {
      emitNbaPlayers(opaque, cur.ev, u);
      const showCount = st.mode === 'barrage' ? 5 : 1;
      for (let k = 0; k < showCount; k++) {
        const j = (st.idx - k + shotObjs.length) % shotObjs.length;
        const s = shotObjs[j];
        const fade = Math.pow(0.58, k);
        trans.push({ mesh: s.tube, albedo: s.col, emissive: s.col.map(v=>v*1.45*fade), rough: 0.2, alpha: 0.76 * fade, additive: true });
        opaque.push({ mesh: ringMesh, m: M4.trs(M4.create(), s.ev.from[0], 0.05, s.ev.from[1], 0,0,0, 1.15,1,1.15), albedo: s.col, emissive: s.col.map(v=>v*1.2*fade), rough: 0.2 });
      }
      opaque.push({ mesh: ballMesh, m: M4.trs(M4.create(), ball[0], ball[1], ball[2], 0,0,0, 1.15,1.15,1.15), albedo: [0.92,0.40,0.10], emissive: [0.35,0.12,0.02], rough: 0.35, castShadow: true });
      labels.push({ x: cur.ev.from[0], y: 8.6, z: cur.ev.from[1], text: cur.ev.shooter + ' · ' + cur.ev.distFt.toFixed(0) + ' ft ' + (cur.ev.made ? (cur.ev.is3?'3PT ✓':'2PT ✓') : 'MISS'), cls: cur.ev.made ? (cur.ev.side==='home'?'gold':'cyan') : 'rose' });
      calloutPill.innerHTML = '<strong>' + cur.ev.shooter + '</strong><span class="muted"> · ' + cur.ev.clk + ' Q' + cur.ev.per + ' · ' + cur.ev.distFt.toFixed(1) + ' ft</span>';
      hudPrimary.textContent = 'Q' + cur.ev.per + ' ' + cur.ev.clk + ' · ' + cur.ev.score + ' · Shot ' + (st.idx+1) + '/' + shotObjs.length;
      const shotKind = cur.ev.isDunk ? 'DUNK' : (cur.ev.is3 ? '3PT' : '2PT');
      const astStr = cur.ev.assister ? ' (Ast: ' + cur.ev.assister + ')' : '';
      hudSecondary.textContent = cur.ev.shooter + ' · ' + cur.ev.distFt.toFixed(0) + ' ft ' + shotKind + (cur.ev.made ? ' MAKE' : ' MISS') + astStr;
      if (isSplash) {
        bannerPill.textContent = (cur.ev.is3 ? 'SPLASH 3PT · ' : 'BUCKET · ') + cur.ev.shooter + ' (' + cur.ev.distFt.toFixed(0) + ' ft)';
        bannerTop.style.opacity = '1';
      } else bannerTop.style.opacity = '0';
    }

    updateCam(st.mode === 'all' ? [0, 5, 0] : ball, dt);
    const nbaFocus = (st.mode !== 'all' && ui.camMode === 'baseline') ? Math.hypot(ui.camEye[0]-cur.ev.from[0], ui.camEye[1]-5.0, ui.camEye[2]-cur.ev.from[1]) : null;
    renderPbrFrame({
      opaqueList: opaque, transList: trans, towers: TOWERS,
      shadowBounds: [-58, 58, -36, 36, 4, 120], shadowCtr: [0, 0, 0],
      ballPos: ball, ballShadowOn: st.mode !== 'all',
      excitement: isSplash ? 1.0 : 0.25,
      focusDist: nbaFocus,
    });
    projectLabels(labels);
    requestAnimationFrame(tick);
  }
  setCamBtn('arena');
  requestAnimationFrame(tick);
  `;

  const html = buildBroadcastPbrHtml({
    title: 'FIELD · NBA Varnished-Hardwood 3D Shot Barrage (Broadcast PBR)',
    brandSub: 'NBA Hardwood PBR',
    matchBadgeHtml: `<div class="score-bug mono"><span class="swatch" style="background:#38bdf8"></span><strong>NYK</strong><span style="color:var(--primary);font-weight:700;">@</span><strong>CLE</strong><span class="swatch" style="background:#e5a93c"></span><span class="muted">Rocket Arena</span></div>`,
    provenanceHtml: `<span class="p-badge p-meas">SHOOTER & SHOTS: MEASURED ESPN 401910160</span><span class="p-badge p-inf">9 OTHERS: SKINNED SPACING</span><span class="p-badge p-proc">CROWD · DoF</span>`,
    camButtonsHtml: `
      <button data-cam="arena" class="cam-btn is-active">Broadcast Arena</button>
      <button data-cam="baseline" class="cam-btn">Baseline Gloss</button>
      <button data-cam="overhead" class="cam-btn">Overhead Chart</button>
      <button data-cam="orbit" class="cam-btn">Free Orbit</button>`,
    extraFooterHtml: `
      <div class="seg">
        <button data-mode="barrage" class="mode-btn is-active">Shot Barrage</button>
        <button data-mode="single" class="mode-btn">Single Shot</button>
        <button data-mode="all" class="mode-btn">All 15 Chart</button>
      </div>`,
    wetnessLabel: 'Hardwood Varnish Gloss',
    defaultWetness: 72,
    dataJson: JSON.stringify(nbaRaw),
    sceneScript,
  });

  const out = path.join(OUT_DIR, 'nba_hardwood_shot_barrage_pbr.html');
  fs.writeFileSync(out, html, 'utf8');
  console.log('Built:', path.basename(out), (html.length/1024).toFixed(1), 'KB');
}

buildMlb();
buildNba();

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildBroadcastPbrHtml } from './pbr_core.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..');

// ============================================================================
// TOTTENHAM HOTSPUR 1-0 AFC BOURNEMOUTH — BOXING DAY (DEC 26, 2026 · PL MW17)
// Tottenham Hotspur Stadium, London · 8°C Moderate Rain · Ref: Sam Barrott
// Official Stats: TOT 1.10 xG (0.98 xGOT, 14 shots, 4 SoT) vs BOU 1.24 xG (0.68 xGOT, 11 shots, 3 SoT)
// MOTM: Antonín Kinský #31 (8.4 Sofascore, 3 saves, 0.68 goals prevented)
// ============================================================================
function buildSpursBournemouthPbr() {
  const events = [
    {
      id: 'tb1', min: 2, label: "2'", score: '0–0', side: 'away', outcome: 'saved', kinskySave: true,
      actor: 'J. Kluivert #19', keeper: 'A. Kinský #31',
      title: 'Kluivert curler tipped by Kinský',
      note: "2' — Kluivert unleashes a stinging right-footed drive from outside the box; Kinský flies to the top-left corner.",
      from: [-30.5, 4.5], to: [-49.2, 3.1], h: 2.35, xg: 0.08,
      chain: [[-18.0, 9.5], [-25.5, 6.2], [-30.5, 4.5]],
      shotType: 'kick',
    },
    {
      id: 'tb2', min: 12, label: "12'", score: '0–0', side: 'home', outcome: 'saved',
      actor: 'J. Maddison #10', partner: 'D. Solanke #19', keeper: 'Đ. Petrović #1',
      title: 'Maddison first strike parried by Petrović',
      note: "12' — Kudus' deflected strike finds Solanke (blocked by Silva); Maddison's first low shot is parried by Petrović.",
      from: [38.2, 2.2], to: [49.0, -2.6], h: 0.65, xg: 0.18,
      chain: [[29.5, -9.0], [37.5, -1.8], [38.2, 2.2]],
      shotType: 'kick',
    },
    {
      id: 'tb3', min: 12, label: "12'", score: '1–0', side: 'home', outcome: 'goal',
      actor: 'J. Maddison #10', partner: 'D. Solanke #19', keeper: 'Đ. Petrović #1',
      title: 'GOAL 1–0 · Maddison tucks home rebound!',
      note: "12' — GOAL (1–0): Maddison pounces on Petrović's parry inside the box and buries a low right-footer into the bottom-right corner (0.32 xG / 0.47 xGOT).",
      from: [41.4, 1.4], to: [50.4, -2.85], h: 0.55, xg: 0.32, xgot: 0.47,
      chain: [[37.5, -1.8], [48.2, -1.5], [41.4, 1.4]],
      shotType: 'kick',
    },
    {
      id: 'tb4', min: 37, label: "37'", score: '1–0', side: 'home', outcome: 'saved',
      actor: 'M. Kudus #20', partner: 'S. Tonali #16', keeper: 'Đ. Petrović #1',
      title: 'Kudus cuts inside · saved by Petrović',
      note: "37' — Tonali slides Kudus into the right channel of the box; left-footed drive held cleanly in center by Petrović.",
      from: [38.8, -9.2], to: [49.1, -0.4], h: 1.25, xg: 0.14,
      chain: [[24.0, -4.5], [32.0, -10.5], [38.8, -9.2]],
      shotType: 'kick',
    },
    {
      id: 'tb5', min: 43, label: "43'", score: '1–0', side: 'home', outcome: 'saved',
      actor: 'P. Porro #23', partner: 'J. Maddison #10', keeper: 'Đ. Petrović #1',
      title: 'Porro curling strike held bottom-right',
      note: "43' — Maddison lays off outside the area; Pedro Porro bends a right-footer toward the bottom-right corner, held by Petrović.",
      from: [29.2, -6.5], to: [49.1, -2.5], h: 1.85, xg: 0.07,
      chain: [[24.5, 2.0], [29.2, -6.5]],
      shotType: 'kick',
    },
    {
      id: 'tb6', min: 45, label: "45+1'", score: '1–0', side: 'away', outcome: 'saved', kinskySave: true,
      actor: 'J. Kroupi #22', partner: 'M. Tavernier #16', keeper: 'A. Kinský #31',
      title: 'Kroupi box strike denied by Kinský',
      note: "45+1' — Tavernier threads a sharp through ball for Junior Kroupi in the center of the box; Kinský stands tall to save.",
      from: [-39.0, -1.6], to: [-49.1, 0.3], h: 1.05, xg: 0.22,
      chain: [[-22.0, -9.0], [-30.5, -4.5], [-39.0, -1.6]],
      shotType: 'kick',
    },
    {
      id: 'tb7', min: 48, label: "48'", score: '1–0', side: 'away', outcome: 'wide',
      actor: 'A. Smith #15', partner: 'J. Kluivert #19', keeper: 'A. Kinský #31',
      title: 'Adam Smith misses Bournemouth big chance (0.47 xG)',
      note: "48' — Kluivert whips a pinpoint cross into the center of the box; Adam Smith fires inches wide of the left post (0.47 xG).",
      from: [-41.8, -1.2], to: [-50.5, 4.4], h: 0.95, xg: 0.47,
      chain: [[-35.0, -19.5], [-43.5, -15.5], [-41.8, -1.2]],
      shotType: 'kick',
    },
    {
      id: 'tb8', min: 49, label: "49'", score: '1–0', side: 'away', outcome: 'blocked',
      actor: 'Rayan #37', partner: 'A. Truffert #3', keeper: 'A. Kinský #31',
      title: 'Fernandes crucial deflection over bar on Rayan',
      note: "49' — Truffert cuts back to Rayan at the left six-yard corner; Mateus Fernandes gets a vital touch to deflect over the bar.",
      from: [-45.2, 5.2], to: [-50.0, 1.2], h: 3.15, xg: 0.19,
      chain: [[-38.5, 18.0], [-45.2, 5.2]],
      shotType: 'kick',
    },
    {
      id: 'tb9', min: 52, label: "52'", score: '1–0', side: 'home', outcome: 'wide',
      actor: 'J. Maddison #10', partner: 'D. Solanke #19', keeper: 'Đ. Petrović #1',
      title: 'Maddison drags shot just wide of left post',
      note: "52' — Solanke holds up and tees up Maddison in the center of the box; right-footed curler flashes just wide left.",
      from: [37.6, -2.8], to: [50.4, 4.6], h: 1.15, xg: 0.16,
      chain: [[28.0, 5.5], [39.5, 3.2], [37.6, -2.8]],
      shotType: 'kick',
    },
    {
      id: 'tb10', min: 70, label: "70'", score: '1–0', side: 'away', outcome: 'saved', kinskySave: true,
      actor: 'Evanilson #9', keeper: 'A. Kinský #31',
      title: 'Kinský clutch bottom-left save on Evanilson',
      note: "70' — Sub Evanilson snaps a bobbling left-footed shot from the center of the box; Kinský dives low left to smother at the second attempt.",
      from: [-38.5, 2.4], to: [-49.1, 2.9], h: 0.62, xg: 0.24,
      chain: [[-26.5, 11.0], [-34.0, 5.5], [-38.5, 2.4]],
      shotType: 'kick',
    },
    {
      id: 'tb11', min: 84, label: "84'", score: '1–0', side: 'away', outcome: 'wide',
      actor: 'Evanilson #9', partner: 'T. Adams #12', keeper: 'A. Kinský #31',
      title: 'Evanilson set-piece header over crossbar',
      note: "84' — Tyler Adams lofts a dangerous set-piece delivery to the left six-yard box; Evanilson glances his header high and wide.",
      from: [-45.0, 3.8], to: [-50.2, 4.2], h: 3.45, xg: 0.18,
      chain: [[-33.0, -21.0], [-45.0, 3.8]],
      shotType: 'header',
    },
    {
      id: 'tb12', min: 94, label: "90+4'", score: '1–0', side: 'home', outcome: 'woodwork',
      actor: 'D. Solanke #19', partner: 'D. Kulusevski #21', keeper: 'Đ. Petrović #1',
      title: 'Solanke overhead kick hits post!',
      note: "90+4' — Stoppage-time Spurs counter-attack: Dominic Solanke launches an acrobatic left-footed overhead kick that rattles the post!",
      from: [41.2, 0.8], to: [50.0, 3.60], h: 2.05, xg: 0.14,
      chain: [[14.0, -14.0], [34.0, -11.0], [41.2, 0.8]],
      shotType: 'overhead',
    },
  ];

  const sceneScript = `
  // Procedural Mowed Rain-Slicked Tottenham Hotspur Stadium Pitch PBR Texture
  function buildPitchTex() {
    const W = 2048, H = 1024;
    const cA = document.createElement('canvas'); cA.width=W; cA.height=H; const g = cA.getContext('2d');
    const cN = document.createElement('canvas'); cN.width=W; cN.height=H; const gn = cN.getContext('2d');
    const AW = 116, AH = 82;
    const wx = x => ((x + AW*0.5)/AW)*W, wz = z => ((z + AH*0.5)/AH)*H;
    const sx = W/AW, sz = H/AH;

    g.fillStyle = '#0f1d14'; g.fillRect(0,0,W,H);
    const nS = 18, sw = (100*sx)/nS;
    for (let i=0;i<nS;i++) {
      g.fillStyle = (i%2===0) ? '#1b4722' : '#24582a';
      g.fillRect(wx(-50)+i*sw, wz(-34), sw+1, 68*sz);
    }
    const rand = mulberry32(261226);
    const iA = g.getImageData(0,0,W,H), dA = iA.data;
    const iN = gn.createImageData(W,H), dN = iN.data;
    for (let y=0;y<H;y++) {
      const zW = (y/H - 0.5)*AH;
      for (let x=0;x<W;x++) {
        const xW = (x/W - 0.5)*AW;
        const k = (y*W+x)*4;
        const gr = (rand()-0.5)*9;
        const stripe = Math.floor((xW + 50) / (100/18));
        const mow = (stripe % 2 === 0) ? 14 : -14;
        dA[k]   = Math.max(0, Math.min(255, dA[k] + gr));
        dA[k+1] = Math.max(0, Math.min(255, dA[k+1] + gr));
        dN[k]   = Math.max(0, Math.min(255, 128 + mow + Math.sin(xW*3.0)*16 + (rand()-0.5)*14));
        dN[k+1] = Math.max(0, Math.min(255, 128 + Math.cos(zW*2.8)*16 + (rand()-0.5)*14));
        dN[k+2] = 0;
        // Boxing Day rain damp puddles near touchlines & goalmouth
        const dampPatch = 0.24 + 0.28 * Math.sin(xW*0.13) * Math.cos(zW*0.17);
        dN[k+3] = Math.floor(Math.max(0.05, Math.min(0.95, dampPatch)) * 255);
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
    drawLines(g, 'rgba(246,250,252,0.94)', 3.2);
    gn.globalCompositeOperation = 'lighter';
    drawLines(gn, 'rgb(0,0,255)', 3.6);
    gn.globalCompositeOperation = 'source-over';
    return { a: makeTextureFromCanvas(cA), n: makeTextureFromCanvas(cN) };
  }

  // Procedural Tottenham Hotspur Stadium Perimeter LED Board Texture
  function buildLedTex() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 96;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 1024, 0);
    grd.addColorStop(0, '#0b1838'); grd.addColorStop(0.5, '#13285c'); grd.addColorStop(1, '#0b1838');
    g.fillStyle = grd; g.fillRect(0, 0, 1024, 96);
    g.fillStyle = '#38bdf8'; g.fillRect(0, 0, 1024, 7); g.fillRect(0, 89, 1024, 7);
    g.fillStyle = '#f8fafc'; g.font = 'bold 34px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('TOTTENHAM HOTSPUR STADIUM  ·  BOXING DAY  ·  TOT 1–0 BOU  ·  MW17', 512, 48);
    return makeTextureFromCanvas(c, true);
  }

  const pTex = buildPitchTex();
  const ledTex = buildLedTex();
  const pitchMesh = makePlane(116, 82);
  const boxMesh = makeBox(1,1,1);
  const ledBox = makeBox(1,1,1, 3, 1);
  const postMesh = makeCylinder(0.065, 0.065, 1, 12);
  const coneMesh = makeCylinder(0.25, 1.8, 3.2, 18, true);
  const discMesh = makeCylinder(1.0, 1.0, 0.04, 24);
  const ballMesh = makeSphere(0.18, 12, 16);
  const dropMesh = makeBox(0.014, 0.62, 0.014);

  const TOWERS = [[-60, 35, -44], [60, 35, -44], [-60, 35, 44], [60, 35, 44]];
  const staticList = [
    { mesh: pitchMesh, texA: pTex.a, texN: pTex.n, rough: 0.64, matType: 1 },
  ];

  // Tottenham Hotspur Stadium: Iconic Lilywhite & Navy bowl + steep 17,500-seat South Stand wall + Away Cherries corner
  for (const s of [-1, 1]) {
    staticList.push({ mesh: ledBox, m: M4.trs(M4.create(), 0, 0.56, s*36.6, 0,0,0, 104, 1.08, 0.35), texA: ledTex, albedo: [1,1,1], emissive: [0.04,0.08,0.18], rough: 0.25, matType: 2 });
    // Lower + Upper tiers along sidelines
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 5.2, s*47.0, s*0.44, 0, 0, 114, 13.5, 2.5), albedo: [0.10,0.14,0.24], rough: 0.85, matType: 4, crowdColA: [0.94,0.96,0.99], crowdColB: [0.09,0.16,0.38], crowdGrid: [155, 22] });
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 14.5, s*56.5, s*0.48, 0, 0, 114, 10.5, 2.5), albedo: [0.08,0.12,0.22], rough: 0.85, matType: 4, crowdColA: [0.94,0.96,0.99], crowdColB: [0.09,0.16,0.38], crowdGrid: [155, 18] });
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 22.8, s*58.5, s*-0.08, 0, 0, 120, 0.75, 18), albedo: [0.14,0.17,0.24], rough: 0.38, metal: 0.65 });

    // End stands: +X = towering single-tier South Stand (Wall of White & Navy), -X = North Stand with Cherries red/black away fans!
    const ry = s * Math.PI * 0.5;
    staticList.push({ mesh: ledBox, m: M4.trs(M4.create(), s*53.8, 0.56, -20.5, 0, ry, 0, 31, 1.08, 0.35), texA: ledTex, albedo: [1,1,1], emissive: [0.04,0.08,0.18], rough: 0.25, matType: 2 });
    staticList.push({ mesh: ledBox, m: M4.trs(M4.create(), s*53.8, 0.56,  20.5, 0, ry, 0, 31, 1.08, 0.35), texA: ledTex, albedo: [1,1,1], emissive: [0.04,0.08,0.18], rough: 0.25, matType: 2 });
    const endColA = (s > 0) ? [0.95, 0.97, 0.99] : [0.84, 0.12, 0.16];
    const endColB = (s > 0) ? [0.09, 0.16, 0.38] : [0.94, 0.96, 0.98];
    const endH    = (s > 0) ? 19.5 : 14.5;
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), s*65.5, s > 0 ? 7.8 : 5.6, 0, 0.45, ry, 0, 88, endH, 2.6), albedo: [0.10,0.14,0.24], rough: 0.85, matType: 4, crowdColA: endColA, crowdColB: endColB, crowdGrid: [125, s > 0 ? 30 : 22] });
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), s*74.0, 22.8, 0, -0.08, ry, 0, 92, 0.75, 18), albedo: [0.14,0.17,0.24], rough: 0.38, metal: 0.65 });

    // 3D Regulation Goal frame + fine net box
    const gx = s * 50, rx = gx + s * 2.25;
    staticList.push({ mesh: postMesh, m: M4.trs(M4.create(), gx, 1.22, -3.66, 0,0,0, 1, 2.44, 1), albedo: [0.96,0.97,0.99], rough: 0.22, metal: 0.25, castShadow: true });
    staticList.push({ mesh: postMesh, m: M4.trs(M4.create(), gx, 1.22,  3.66, 0,0,0, 1, 2.44, 1), albedo: [0.96,0.97,0.99], rough: 0.22, metal: 0.25, castShadow: true });
    staticList.push({ mesh: postMesh, m: M4.trs(M4.create(), gx, 2.44,  0.00, Math.PI/2,0,0, 1, 7.44, 1), albedo: [0.96,0.97,0.99], rough: 0.22, metal: 0.25, castShadow: true });
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), (gx+rx)*0.5, 1.22, 0, 0,0,0, 2.25, 2.44, 7.32), albedo: [0.9,0.94,0.98], rough: 0.7, matType: 3, doubleSided: true });
  }
  for (const [tx, ty, tz] of TOWERS) {
    staticList.push({ mesh: postMesh, m: M4.trs(M4.create(), tx, ty*0.5, tz, 0,0,0, 9.5, ty, 9.5), albedo: [0.14,0.17,0.24], rough: 0.42, metal: 0.72 });
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), tx, ty, tz, 0.42, Math.atan2(-tx,-tz), 0, 5.8, 2.2, 0.8), albedo: [1,1,1], emissive: [6.5,6.8,7.6], rough: 0.2 });
  }

  // Deterministic Boxing Day rain streaks (8°C moderate rain)
  const rngR = mulberry32(1226);
  const RAIN = Array.from({ length: 110 }, () => ({
    x: (rngR() - 0.5) * 104, y: rngR() * 26, z: (rngR() - 0.5) * 66, sp: 18 + rngR() * 11,
  }));

  function evalArc(ev, u) {
    if (ev.outcome === 'woodwork' && u > 0.72) {
      // Dramatic rebound off the left post on Solanke's 90+4' overhead kick!
      const ur = (u - 0.72) / 0.28;
      const postX = ev.to[0], postY = Math.min(2.2, ev.h * 0.85), postZ = ev.to[1];
      return [postX - ur * 4.5, Math.max(0.18, postY * (1 - ur * 0.65) + Math.sin(ur * Math.PI) * 0.6), postZ + ur * 3.8];
    }
    const uu = (ev.outcome === 'woodwork') ? Math.min(1, u / 0.72) : u;
    const x = ev.from[0] + (ev.to[0] - ev.from[0]) * uu;
    const z = ev.from[1] + (ev.to[1] - ev.from[1]) * uu;
    const apex = Math.max(0.55, ev.h * 1.15);
    const yEnd = Math.min(ev.outcome === 'wide' || ev.outcome === 'blocked' ? ev.h : 2.32, Math.max(0.24, ev.h * 0.82));
    const y = (1-uu)*(1-uu)*0.18 + 2*(1-uu)*uu*apex + uu*uu*yEnd;
    return [x, y, z];
  }

  const OUTCOME_COL = {
    goal:     [1.00, 0.84, 0.16],
    saved:    [0.20, 0.82, 1.00],
    woodwork: [1.00, 0.52, 0.12],
    blocked:  [0.72, 0.58, 1.00],
    wide:     [0.96, 0.34, 0.48],
  };

  const shotObjs = DATA.events.map(ev => {
    const pts = [];
    for (let i=0;i<=36;i++) pts.push(evalArc(ev, i/36));
    const flip = ev.to[0] < 0 ? -1 : 1;
    const ptsNorm = pts.map(p => [p[0]*flip, p[1], p[2]*flip]);
    const fromNorm = [ev.from[0]*flip, ev.from[1]*flip];
    const col = OUTCOME_COL[ev.outcome] || [0.22, 0.80, 1.0];
    const r = 0.065 + ev.xg * 0.22;
    const chainPts = (ev.chain || []).map(p => [p[0], 0.10, p[1]]);
    const chainTube = chainPts.length >= 2 ? makeTube(chainPts, 0.08, 6) : null;
    return {
      ev,
      tube: makeTube(pts, u => r*(0.65 + 0.55*Math.sin(u*Math.PI)), 8),
      tubeNorm: makeTube(ptsNorm, u => r*(0.65 + 0.55*Math.sin(u*Math.PI)), 8),
      fromNorm, chainTube, col,
    };
  });

  // Start right on 12' Maddison GOAL 1–0!
  const st = { mode: 'story', idx: 2, t: 0, rain: true, phase: 0 };
  ui.camMode = 'box';

  function getActivePool() {
    if (st.mode === 'kinsky') return shotObjs.filter(s => s.ev.kinskySave);
    return shotObjs;
  }
  function setMode(m) {
    st.mode = m; st.t = 0;
    if (m === 'kinsky') st.idx = 0;
    else if (m === 'story') st.idx = 2;
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('is-active', b.dataset.mode === m));
  }
  document.querySelectorAll('.mode-btn').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));

  const selWeather = document.getElementById('selWeather');
  selWeather.addEventListener('change', () => {
    st.rain = selWeather.value === 'rain';
    ui.wetness = st.rain ? 0.72 : 0.28;
    const slW = document.getElementById('slWetness'), vW = document.getElementById('valWetness');
    if (slW) slW.value = Math.round(ui.wetness * 100);
    if (vW) vW.textContent = Math.round(ui.wetness * 100) + '%';
  });

  scrubber.addEventListener('input', () => {
    const pool = getActivePool();
    const u = parseFloat(scrubber.value)/1000;
    st.idx = Math.min(pool.length-1, Math.floor(u * pool.length));
    st.t = 0;
  });

  function updateCam(ev, dt) {
    const damp = 1 - Math.exp(-3.8 * Math.max(dt, 0.016));
    const sideSign = (st.mode === 'all') ? 1 : (ev.to[0] >= 0 ? 1 : -1);
    let eye, ctr, fov;
    if (ui.camMode === 'box') {
      eye = [sideSign * 23.0, 4.4, 21.5];
      ctr = [sideSign * 44.5, 1.35, st.mode === 'all' ? 0.0 : ev.from[1] * 0.45];
      fov = 29;
    } else if (ui.camMode === 'netcam') {
      eye = [sideSign * 53.2, 2.35, 5.1 * sideSign];
      ctr = [sideSign * 37.0, 1.25, st.mode === 'all' ? 0.0 : ev.from[1] * 0.45];
      fov = 35;
    } else if (ui.camMode === 'broadcast') {
      eye = [sideSign * 22.0, 18.5, 38.0];
      ctr = [sideSign * 36.5, 1.0, 0.0];
      fov = 31;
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

  // Authentic Boxing Day Kits (Tottenham Lilywhite/Navy vs Bournemouth Cherries Red/Black)
  const TOT_KIT = { jersey: [0.95, 0.96, 0.99], accent: [0.08, 0.14, 0.34], pants: [0.08, 0.13, 0.30], socks: [0.95, 0.96, 0.99], shoe: [0.16, 0.80, 0.98], sleeves: true };
  const BOU_KIT = { jersey: [0.80, 0.10, 0.14], accent: [0.08, 0.08, 0.10], pants: [0.09, 0.10, 0.12], socks: [0.80, 0.10, 0.14], shoe: [0.96, 0.78, 0.18], sleeves: true };
  const TOT_GK  = { jersey: [0.68, 0.90, 0.14], accent: [0.08, 0.12, 0.10], pants: [0.10, 0.13, 0.11], socks: [0.68, 0.90, 0.14], shoe: [0.95, 0.96, 0.98], sleeves: true };
  const BOU_GK  = { jersey: [0.12, 0.72, 0.90], accent: [0.08, 0.12, 0.18], pants: [0.09, 0.11, 0.16], socks: [0.12, 0.72, 0.90], shoe: [0.96, 0.45, 0.14], sleeves: true };

  let lastNow = performance.now(), fpsA = 0, fpsC = 0;
  window.__FIELD_PBR = {
    getState: () => ({ sport: 'spurs_bournemouth_1226', mode: st.mode, idx: st.idx, events: shotObjs.length, camMode: ui.camMode }),
    setRenderMode, setCam: setCamBtn, setMode,
    selectShot: (i) => { st.idx = i; st.t = 0.55; },
  };

  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastNow)/1000));
    lastNow = now;
    fpsA += dt; fpsC++;
    if (fpsA >= 0.5) { fpsBadge.textContent = Math.round(fpsC/fpsA) + ' fps · GL2'; fpsA=0; fpsC=0; }

    const pool = getActivePool();
    if (st.idx >= pool.length) st.idx = 0;
    const dur = 2.9;
    if (ui.playing) {
      st.t += dt; st.phase += dt;
      if (st.t >= dur) { st.t = 0; st.idx = (st.idx + 1) % pool.length; }
      scrubber.value = Math.round(((st.idx + st.t/dur)/pool.length)*1000);
    }

    const opaque = [...staticList];
    const trans = [];
    const labels = [];
    const cur = pool[st.idx];
    const u = Math.min(1, st.t / 1.6);
    const ball = evalArc(cur.ev, u);

    if (st.mode === 'all') {
      // Scale-reference goalkeeper in South Stand goalmouth
      pushPbrPlayer(opaque, {
        ...BOU_GK, x: 49.0, y: 0, z: 0.0, yaw: -Math.PI * 0.5,
        crouch: 0.14, leanX: 0.18, stanceSpread: 0.19,
        armLX: 0.55, armLZ: 0.34, elbowL: 0.72, armRX: 0.55, armRZ: -0.34, elbowR: 0.72,
        skin: [0.78, 0.58, 0.45],
      });
      for (const s of shotObjs) {
        trans.push({ mesh: s.tubeNorm, albedo: s.col, emissive: s.col.map(v=>v*1.4), rough: 0.2, alpha: 0.72, additive: true });
        const r = 0.55 + s.ev.xg * 1.9;
        opaque.push({ mesh: discMesh, m: M4.trs(M4.create(), s.fromNorm[0], 0.04, s.fromNorm[1], 0,0,0, r, 1, r), albedo: s.col, emissive: s.col.map(v=>v*0.9), rough: 0.2 });
        if (s.ev.outcome === 'goal' || s.ev.outcome === 'woodwork' || s.ev.xg >= 0.4) {
          labels.push({ x: s.fromNorm[0], y: 2.0, z: s.fromNorm[1], text: s.ev.label + ' ' + s.ev.actor.split(' ')[1] + ' · ' + s.ev.outcome.toUpperCase(), cls: s.ev.outcome==='goal'?'gold':'cyan' });
        }
      }
      calloutPill.innerHTML = '<strong>All 12 Key Shots · TOT 1.10 xG vs BOU 1.24 xG</strong><span class="muted"> · Gold: Goal · Cyan: Saved · Amber: Post</span>';
      hudPrimary.textContent = 'TOT 1–0 BOU · ALL 12 KEY SHOTS (NORMALIZED TO SOUTH STAND)';
      hudSecondary.textContent = 'TOT 14 shots (4 SoT, 0.98 xGOT) · BOU 11 shots (3 SoT, 0.68 xGOT) · Kinský 8.4 MOTM';
      bannerTop.style.opacity = '0';
    } else {
      const isHomeShot = cur.ev.side === 'home';
      const attKit = isHomeShot ? TOT_KIT : BOU_KIT;
      const defKit = isHomeShot ? BOU_KIT : TOT_KIT;
      const gkKit  = isHomeShot ? BOU_GK  : TOT_GK;
      const goalSign = cur.ev.to[0] >= 0 ? 1 : -1;

      // 1. 16-Bone GPU-Skinned Active Shooter (Kick, Jumping Header, or Solanke 90+4' Overhead Kick!)
      const shotYaw = Math.atan2(cur.ev.to[0] - cur.ev.from[0], cur.ev.to[1] - cur.ev.from[1]);
      const kickSwing = Math.sin(Math.min(1, u * 2.4) * Math.PI);
      const kickFollow = Math.min(1, u * 2.0);
      if (cur.ev.shotType === 'overhead') {
        // Solanke 90+4' stoppage-time acrobatic overhead kick!
        const jump = Math.sin(Math.min(1, u * 2.1) * Math.PI) * 0.58;
        pushPbrPlayer(opaque, {
          ...attKit,
          x: cur.ev.from[0], y: jump, z: cur.ev.from[1],
          yaw: shotYaw + Math.PI, // back to goal!
          crouch: 0.05, leanX: -0.92, twistY: 0.28,
          legL: 1.55, kneeL: 0.25, legR: 0.45, kneeR: 0.95,
          armLX: 1.45, armLZ: 0.55, elbowL: 0.35, armRX: 1.15, armRZ: -0.55, elbowR: 0.45,
          skin: [0.46, 0.29, 0.19],
        });
      } else if (cur.ev.shotType === 'header') {
        const jump = Math.sin(Math.min(1, u * 2.2) * Math.PI) * 0.62;
        pushPbrPlayer(opaque, {
          ...attKit,
          x: cur.ev.from[0], y: jump, z: cur.ev.from[1],
          yaw: shotYaw,
          crouch: 0.04, leanX: 0.34, twistY: -0.25 + kickFollow * 0.55,
          legL: -0.28, kneeL: 0.65, legR: 0.22, kneeR: 0.55,
          armLX: 0.85, armLZ: 0.55, elbowL: 0.60, armRX: 0.85, armRZ: -0.55, elbowR: 0.60,
          skin: [0.60, 0.41, 0.28],
        });
      } else {
        pushPbrPlayer(opaque, {
          ...attKit,
          x: cur.ev.from[0] - Math.sin(shotYaw) * 0.42, y: 0, z: cur.ev.from[1] - Math.cos(shotYaw) * 0.42,
          yaw: shotYaw,
          crouch: 0.10, leanX: 0.16 + kickSwing * 0.14, twistY: -0.35 + kickFollow * 0.85,
          legL: -0.18, kneeL: 0.28,
          legR: -0.55 + kickFollow * 1.45, kneeR: 0.72 - kickFollow * 0.55,
          armLX: 0.62 + kickSwing * 0.45, armLZ: 0.36, elbowL: 0.65,
          armRX: 0.25 - kickSwing * 0.45, armRZ: -0.32, elbowR: 0.55,
          skin: isHomeShot ? [0.78, 0.58, 0.45] : [0.64, 0.43, 0.30],
        });
      }

      // 2. 16-Bone GPU-Skinned Goalkeeper (Kinský #31 or Petrović #1) diving in the goalmouth!
      const gkReact = Math.max(0, Math.min(1, (u - 0.16) / 0.52));
      const targetZ = Math.max(-3.1, Math.min(3.1, cur.ev.to[1]));
      const gkZ = cur.ev.from[1] * 0.12 * (1 - gkReact) + targetZ * gkReact * 0.88;
      const gkYaw = Math.atan2(cur.ev.from[0] - goalSign * 49.1, cur.ev.from[1] - gkZ);
      const isDive = (Math.abs(targetZ) > 0.70 || cur.ev.outcome === 'saved') && gkReact > 0.15;
      pushPbrPlayer(opaque, {
        ...gkKit,
        x: goalSign * 49.0, y: isDive ? gkReact * 0.22 : 0.0, z: gkZ,
        yaw: gkYaw,
        crouch: 0.22 + (isDive ? 0.18 * gkReact : 0),
        leanX: 0.22 + (isDive ? 0.36 * gkReact : 0),
        twistY: isDive ? Math.sign(targetZ || 1) * goalSign * 0.65 * gkReact : 0,
        stanceSpread: 0.22,
        armLX: 0.78 + (isDive ? 1.62 * gkReact : 0.35 * gkReact), armLZ: 0.46, elbowL: isDive ? 0.15 : 0.55,
        armRX: 0.78 + (isDive ? 1.62 * gkReact : 0.35 * gkReact), armRZ: -0.46, elbowR: isDive ? 0.15 : 0.55,
        skin: [0.80, 0.60, 0.47],
      });

      // 3. Assister along pass chain + 4 Penalty-Box Defenders closing down
      if (cur.ev.chain && cur.ev.chain.length >= 2) {
        const pt = cur.ev.chain[cur.ev.chain.length - 2];
        if (Math.hypot(pt[0] - cur.ev.from[0], pt[1] - cur.ev.from[1]) > 2.2) {
          pushPbrPlayer(opaque, {
            ...attKit, x: pt[0], y: 0, z: pt[1],
            yaw: Math.atan2(cur.ev.from[0] - pt[0], cur.ev.from[1] - pt[1]),
            crouch: 0.08, leanX: 0.12, legL: 0.22, legR: -0.22,
            armLX: 0.35, armLZ: 0.22, armRX: 0.20, armRZ: -0.22,
            skin: [0.68, 0.48, 0.35],
          });
        }
      }
      const boxDefs = [
        [cur.ev.from[0] + goalSign * 2.0, cur.ev.from[1] + (cur.ev.from[1] > 0 ? -1.4 : 1.4), [0.76, 0.56, 0.42]],
        [goalSign * 43.2, -3.5, [0.54, 0.36, 0.25]],
        [goalSign * 43.8,  3.7, [0.79, 0.60, 0.47]],
        [goalSign * 38.2, -cur.ev.from[1] * 0.45, [0.64, 0.44, 0.31]],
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

      // Active shot arc, pass chain beam, xG spotlight cone, and 3D ball
      trans.push({ mesh: cur.tube, albedo: cur.col, emissive: cur.col.map(v=>v*1.75), rough: 0.2, alpha: 0.82, additive: true });
      if (cur.chainTube) {
        trans.push({ mesh: cur.chainTube, albedo: [0.35,0.85,1.0], emissive: [0.45,1.1,1.5], rough: 0.2, alpha: 0.62, additive: true });
      }
      const rCone = 0.55 + cur.ev.xg * 1.8;
      trans.push({ mesh: coneMesh, m: M4.trs(M4.create(), cur.ev.from[0], 1.6, cur.ev.from[1], 0,0,0, rCone, 1.0, rCone), albedo: cur.col, emissive: cur.col.map(v=>v*1.1), rough: 0.2, alpha: 0.22, additive: true, doubleSided: true });
      opaque.push({ mesh: discMesh, m: M4.trs(M4.create(), cur.ev.from[0], 0.04, cur.ev.from[1], 0,0,0, rCone*1.2, 1, rCone*1.2), albedo: cur.col, emissive: cur.col.map(v=>v*1.1), rough: 0.2 });
      opaque.push({ mesh: ballMesh, m: M4.trs(M4.create(), ball[0], ball[1], ball[2], 0,0,0, 1.1,1.1,1.1), albedo: [0.98,0.98,1.0], emissive: cur.col.map(v=>v*0.45), rough: 0.22, castShadow: true });

      const tagCls = cur.ev.outcome==='goal'?'gold':(cur.ev.outcome==='saved'?'cyan':'rose');
      labels.push({ x: cur.ev.from[0], y: 2.6, z: cur.ev.from[1], text: cur.ev.label + ' ' + cur.ev.actor + ' · ' + cur.ev.outcome.toUpperCase() + ' (' + cur.ev.xg.toFixed(2) + ' xG)', cls: tagCls });
      labels.push({ x: goalSign * 49.0, y: 2.6, z: gkZ, text: cur.ev.keeper + (cur.ev.outcome==='saved' ? ' · SAVE' : ''), cls: 'cyan' });

      calloutPill.innerHTML = '<strong>' + cur.ev.label + ' ' + cur.ev.title + '</strong><span class="muted"> · ' + cur.ev.score + '</span>';
      hudPrimary.textContent = cur.ev.label + ' · ' + cur.ev.score + ' · Shot ' + (st.idx+1) + '/' + pool.length + ' · TOT 1.10 xG vs BOU 1.24 xG';
      hudSecondary.textContent = cur.ev.note;
      if (cur.ev.outcome === 'goal' && u > 0.72) {
        bannerPill.textContent = "GOAL 12' · JAMES MADDISON #10 · TOTTENHAM 1–0 BOURNEMOUTH";
        bannerTop.style.opacity = '1';
      } else if (cur.ev.outcome === 'woodwork' && u > 0.68) {
        bannerPill.textContent = "90+4' OFF THE POST! · DOMINIC SOLANKE OVERHEAD KICK";
        bannerTop.style.opacity = '1';
      } else if (cur.ev.kinskySave && u > 0.68) {
        bannerPill.textContent = 'MOTM SAVE · ANTONÍN KINSKÝ #31 (8.4 · 0.68 GOALS PREVENTED)';
        bannerTop.style.opacity = '1';
      } else bannerTop.style.opacity = '0';
    }

    // Live 3D Boxing Day Rain Streaks (8°C moderate rain in London)
    if (st.rain) {
      for (const p of RAIN) {
        const y = ((p.y - st.phase * p.sp) % 26 + 26) % 26;
        const x = ((p.x + st.phase * 3.2 + 52) % 104 + 104) % 104 - 52;
        trans.push({
          mesh: dropMesh,
          m: M4.trs(M4.create(), x, y, p.z, 0.10, 0, -0.14, 0.8, 1.4, 0.8),
          albedo: [0.82, 0.90, 1.0], emissive: [0.28, 0.45, 0.72], rough: 0.2, alpha: 0.32, additive: true,
        });
      }
    }

    updateCam(cur.ev, dt);
    const isCrowdErupt = (st.mode !== 'all' && ((cur.ev.outcome === 'goal' && u > 0.65) || (cur.ev.kinskySave && u > 0.65) || (cur.ev.outcome === 'woodwork' && u > 0.65)));
    const socFocus = Math.hypot(ui.camEye[0]-cur.ev.from[0], ui.camEye[1]-1.2, ui.camEye[2]-cur.ev.from[1]);
    renderPbrFrame({
      opaqueList: opaque, transList: trans, towers: TOWERS,
      shadowBounds: [-60, 60, -40, 40, 5, 160], shadowCtr: [0, 0, 0],
      ballPos: ball, ballShadowOn: st.mode !== 'all',
      excitement: isCrowdErupt ? 1.0 : 0.28,
      focusDist: st.mode === 'all' ? null : socFocus,
    });
    projectLabels(labels);
    requestAnimationFrame(tick);
  }
  setCamBtn('box');
  requestAnimationFrame(tick);
  `;

  const html = buildBroadcastPbrHtml({
    title: 'FIELD · Tottenham 1–0 Bournemouth (12/26/2026 Boxing Day) — Broadcast PBR',
    brandSub: 'TOT 1–0 BOU · 12/26 PBR',
    matchBadgeHtml: `<div class="score-bug mono"><span class="swatch" style="background:#f8fafc"></span><strong>TOT 1–0 BOU</strong><span class="swatch" style="background:#dc2626"></span><span class="muted">12/26 · MW17</span></div>`,
    provenanceHtml: `<span class="p-badge p-meas">REAL EVENTS · PL MW17 12/26/2026 (8°C RAIN)</span><span class="p-badge p-inf">16-BONE SKINNED PLAYERS · BOX CONTEXT</span><span class="p-badge p-proc">CROWD · DoF</span>`,
    camButtonsHtml: `
      <button data-cam="box" class="cam-btn is-active">Penalty Box Low</button>
      <button data-cam="netcam" class="cam-btn">Net-Cam</button>
      <button data-cam="broadcast" class="cam-btn">Spurs Broadcast</button>
      <button data-cam="top" class="cam-btn">Tactical Top</button>
      <button data-cam="orbit" class="cam-btn">Free Orbit</button>`,
    extraFooterHtml: `
      <div class="seg">
        <button data-mode="story" class="mode-btn is-active">Match Story (12)</button>
        <button data-mode="kinsky" class="mode-btn">Kinský Saves (3)</button>
        <button data-mode="all" class="mode-btn">All 12 Shots</button>
      </div>
      <select id="selWeather"><option value="rain" selected>8°C Rain (Boxing Day)</option><option value="dry">Clear Pitch</option></select>`,
    wetnessLabel: 'Boxing Day Rain / Sheen',
    defaultWetness: 72,
    defaultBloom: 62,
    defaultDof: 52,
    dataJson: JSON.stringify({ events }),
    sceneScript,
  });

  const out = path.join(OUT_DIR, 'tottenham_bournemouth_pbr.html');
  fs.writeFileSync(out, html, 'utf8');
  console.log('Built:', path.basename(out), (html.length/1024).toFixed(1), 'KB');
}

buildSpursBournemouthPbr();

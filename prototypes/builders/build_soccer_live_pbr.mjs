import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildBroadcastPbrHtml } from './pbr_core.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..');

// ============================================================================
// FIELD LIVE FEED ADAPTER — SOCCER BROADCAST PBR
// Connects directly to ESPN's CORS-open public soccer endpoints:
//   - Scoreboard: site.api.espn.com/apis/site/v2/sports/soccer/{league}/scoreboard
//   - Summary:    site.api.espn.com/apis/site/v2/sports/soccer/{league}/summary?event={id}
// Falls back cleanly to the embedded verified 12/26/2026 TOT 1–0 BOU snapshot.
// Zero external CDN deps. Honest provenance badges (Live ESPN vs Modelled xG).
// ============================================================================
function buildSoccerLivePbr() {
  const fallbackMeta = {
    eventId: '401878731',
    league: 'eng.1',
    venue: 'Tottenham Hotspur Stadium',
    statusName: 'STATUS_FULL_TIME',
    clock: 'FT',
    home: { abbr: 'TOT', name: 'Tottenham Hotspur', score: 1, color: '#f8fafc', alt: '#0b1b3d' },
    away: { abbr: 'BOU', name: 'AFC Bournemouth', score: 0, color: '#dc2626', alt: '#111827' },
  };

  const fallbackEvents = [
    {
      id: 'tb1', min: 2, label: "2'", score: '0–0', side: 'away', outcome: 'saved',
      actor: 'J. Kluivert #19', keeper: 'A. Kinský #31',
      title: 'Kluivert curler tipped by Kinský',
      note: "2' — Justin Kluivert #19 right-footed drive from outside the box; tipped away by A. Kinský #31.",
      from: [-30.5, 4.5], to: [-49.2, 3.1], h: 2.25, xg: 0.08, shotType: 'kick',
    },
    {
      id: 'tb2', min: 12, label: "12'", score: '0–0', side: 'home', outcome: 'saved',
      actor: 'J. Maddison #10', partner: 'D. Solanke #19', keeper: 'Đ. Petrović #1',
      title: 'Maddison first strike parried by Petrović',
      note: "12' — Solanke #19 sets up Maddison #10; low strike parried by Đ. Petrović #1.",
      from: [38.2, 2.2], to: [49.0, -2.6], h: 0.65, xg: 0.18, shotType: 'kick',
    },
    {
      id: 'tb3', min: 12, label: "12'", score: '1–0', side: 'home', outcome: 'goal',
      actor: 'J. Maddison #10', partner: 'D. Solanke #19', keeper: 'Đ. Petrović #1',
      title: 'GOAL 1–0 · Maddison #10 tucks home rebound!',
      note: "12' — GOAL (1–0): James Maddison #10 right-footed shot from the center of the box (rebound off Đ. Petrović #1).",
      from: [41.4, 1.4], to: [50.4, -2.85], h: 0.55, xg: 0.32, shotType: 'kick',
    },
    {
      id: 'tb4', min: 37, label: "37'", score: '1–0', side: 'home', outcome: 'saved',
      actor: 'M. Kudus #20', partner: 'S. Tonali #16', keeper: 'Đ. Petrović #1',
      title: 'Kudus #20 cuts inside · saved by Petrović #1',
      note: "37' — Tonali #16 slips Kudus #20 into the right channel; left-footed drive held by Đ. Petrović #1.",
      from: [38.8, -9.2], to: [49.1, -0.4], h: 1.25, xg: 0.14, shotType: 'kick',
    },
    {
      id: 'tb5', min: 45, label: "45+1'", score: '1–0', side: 'away', outcome: 'saved',
      actor: 'J. Kroupi #22', partner: 'M. Tavernier #16', keeper: 'A. Kinský #31',
      title: 'Kroupi #22 denied by Kinský #31',
      note: "45+1' — Tavernier #16 threads Kroupi #22 into the box; saved by A. Kinský #31.",
      from: [-39.0, -1.6], to: [-49.1, 0.3], h: 1.05, xg: 0.22, shotType: 'kick',
    },
    {
      id: 'tb6', min: 48, label: "48'", score: '1–0', side: 'away', outcome: 'wide',
      actor: 'A. Smith #15', partner: 'J. Kluivert #19', keeper: 'A. Kinský #31',
      title: 'Adam Smith #15 fires inches wide',
      note: "48' — Kluivert #19 whips a cross; Adam Smith #15 fires just wide of the left post.",
      from: [-41.8, -1.2], to: [-50.5, 4.4], h: 0.95, xg: 0.36, shotType: 'kick',
    },
    {
      id: 'tb7', min: 70, label: "70'", score: '1–0', side: 'away', outcome: 'saved',
      actor: 'Evanilson #9', keeper: 'A. Kinský #31',
      title: 'Kinský #31 low save on Evanilson #9',
      note: "70' — Sub Evanilson #9 snaps a left-footer; A. Kinský #31 smothers bottom-left.",
      from: [-38.5, 2.4], to: [-49.1, 2.9], h: 0.62, xg: 0.24, shotType: 'kick',
    },
    {
      id: 'tb8', min: 94, label: "90+4'", score: '1–0', side: 'home', outcome: 'woodwork',
      actor: 'D. Solanke #19', partner: 'D. Kulusevski #21', keeper: 'Đ. Petrović #1',
      title: 'Solanke #19 overhead kick hits post!',
      note: "90+4' — Kulusevski #21 counters; Dominic Solanke #19 acrobatic overhead rattles the post past Đ. Petrović #1.",
      from: [41.2, 0.8], to: [50.0, 3.60], h: 2.05, xg: 0.14, shotType: 'overhead',
    },
  ];

  const sceneScript = `
  const ESPN_BASE = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
  const RELAY_BASE = 'https://field-relay-nba.jeffunglesbee.workers.dev';
  const POLL_MS = 15000;
  function getSummaryUrl(league, eventId, src) {
    if (src === 'direct') return ESPN_BASE + '/' + league + '/summary?event=' + encodeURIComponent(eventId);
    return RELAY_BASE + '/espn-summary/sports/soccer/' + league + '/summary?event=' + encodeURIComponent(eventId);
  }
  function getAltSummaryUrl(league, eventId, src) {
    return src === 'direct'
      ? RELAY_BASE + '/espn-summary/sports/soccer/' + league + '/summary?event=' + encodeURIComponent(eventId)
      : ESPN_BASE + '/' + league + '/summary?event=' + encodeURIComponent(eventId);
  }

  function hexToRgb01(hex, fallback) {
    if (!hex) return fallback.slice();
    const h = String(hex).replace('#', '').trim();
    if (h.length !== 6) return fallback.slice();
    const n = parseInt(h, 16);
    if (!Number.isFinite(n)) return fallback.slice();
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function rgbLuma(c) { return c[0]*0.2126 + c[1]*0.7152 + c[2]*0.0722; }
  function rgbDist(a, b) { return Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]); }
  function rgbToCss(c) {
    return 'rgb(' + Math.round(c[0]*255) + ',' + Math.round(c[1]*255) + ',' + Math.round(c[2]*255) + ')';
  }
  function makeKit(primaryHex, altHex, defPrimary, defAlt) {
    const j = hexToRgb01(primaryHex, defPrimary);
    let a = hexToRgb01(altHex, defAlt);
    if (rgbDist(j, a) < 0.25) a = rgbLuma(j) > 0.5 ? [0.08, 0.12, 0.22] : [0.92, 0.94, 0.98];
    const shoe = rgbLuma(j) > 0.55 ? [0.16, 0.80, 0.98] : [0.96, 0.78, 0.18];
    return { jersey: j, accent: a, pants: a, socks: j, shoe, sleeves: true };
  }

  // Modelled xG from shot distance & angle (clearly labelled MODELLED, not Opta)
  function modelXg(distM, angleRad, shotType, outcome) {
    let base = 0.72 * Math.exp(-0.115 * distM) * (0.45 + 0.55 * Math.cos(angleRad));
    if (shotType === 'header') base *= 0.68;
    else if (shotType === 'overhead') base *= 0.45;
    if (outcome === 'blocked') base *= 0.75;
    return Math.max(0.02, Math.min(0.82, Math.round(base * 100) / 100));
  }

  // Procedural Mowed Pitch PBR Texture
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
    const rand = mulberry32(421226);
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
        const dampPatch = 0.22 + 0.26 * Math.sin(xW*0.13) * Math.cos(zW*0.17);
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

  function buildLedTex(text) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 96;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 1024, 0);
    grd.addColorStop(0, '#0b1838'); grd.addColorStop(0.5, '#13285c'); grd.addColorStop(1, '#0b1838');
    g.fillStyle = grd; g.fillRect(0, 0, 1024, 96);
    g.fillStyle = '#38bdf8'; g.fillRect(0, 0, 1024, 7); g.fillRect(0, 89, 1024, 7);
    g.fillStyle = '#f8fafc'; g.font = 'bold 32px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 512, 48);
    return makeTextureFromCanvas(c, true);
  }

  const pTex = buildPitchTex();
  let ledTex = buildLedTex('FIELD LIVE  ·  ESPN SOCCER FEED  ·  READY');
  const pitchMesh = makePlane(116, 82);
  const boxMesh = makeBox(1,1,1);
  const ledBox = makeBox(1,1,1, 3, 1);
  const postMesh = makeCylinder(0.065, 0.065, 1, 12);
  const coneMesh = makeCylinder(0.25, 1.8, 3.2, 18, true);
  const discMesh = makeCylinder(1.0, 1.0, 0.04, 24);
  const ballMesh = makeSphere(0.18, 12, 16);
  const dropMesh = makeBox(0.014, 0.62, 0.014);
  const TOWERS = [[-60, 35, -44], [60, 35, -44], [-60, 35, 44], [60, 35, 44]];

  let staticList = [];
  let HOME_KIT = makeKit(DATA.meta.home.color, DATA.meta.home.alt, [0.95,0.96,0.99], [0.08,0.14,0.34]);
  let AWAY_KIT = makeKit(DATA.meta.away.color, DATA.meta.away.alt, [0.80,0.10,0.14], [0.09,0.10,0.12]);
  const HOME_GK = { jersey: [0.68, 0.90, 0.14], accent: [0.08, 0.12, 0.10], pants: [0.10, 0.13, 0.11], socks: [0.68, 0.90, 0.14], shoe: [0.95, 0.96, 0.98], sleeves: true };
  const AWAY_GK = { jersey: [0.12, 0.72, 0.90], accent: [0.08, 0.12, 0.18], pants: [0.09, 0.11, 0.16], socks: [0.12, 0.72, 0.90], shoe: [0.96, 0.45, 0.14], sleeves: true };

  function rebuildStadium(meta) {
    HOME_KIT = makeKit(meta.home.color, meta.home.alt, [0.95,0.96,0.99], [0.08,0.14,0.34]);
    AWAY_KIT = makeKit(meta.away.color, meta.away.alt, [0.80,0.10,0.14], [0.09,0.10,0.12]);
    // Ensure distinct kits if home & away primary colors collide
    if (rgbDist(HOME_KIT.jersey, AWAY_KIT.jersey) < 0.25) {
      AWAY_KIT = makeKit(meta.away.alt, '#f8fafc', [0.80,0.10,0.14], [0.94,0.96,0.99]);
    }
    const label = (meta.venue || 'STADIUM').toUpperCase() + '  ·  ' + meta.home.abbr + ' ' + meta.home.score + '–' + meta.away.score + ' ' + meta.away.abbr + '  ·  ' + (meta.clock || '');
    ledTex = buildLedTex(label);

    const list = [{ mesh: pitchMesh, texA: pTex.a, texN: pTex.n, rough: 0.64, matType: 1 }];
    for (const s of [-1, 1]) {
      list.push({ mesh: ledBox, m: M4.trs(M4.create(), 0, 0.56, s*36.6, 0,0,0, 104, 1.08, 0.35), texA: ledTex, albedo: [1,1,1], emissive: [0.04,0.08,0.18], rough: 0.25, matType: 2 });
      list.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 5.2, s*47.0, s*0.44, 0, 0, 114, 13.5, 2.5), albedo: [0.10,0.14,0.24], rough: 0.85, matType: 4, crowdColA: HOME_KIT.jersey, crowdColB: HOME_KIT.accent, crowdGrid: [155, 22] });
      list.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 14.5, s*56.5, s*0.48, 0, 0, 114, 10.5, 2.5), albedo: [0.08,0.12,0.22], rough: 0.85, matType: 4, crowdColA: HOME_KIT.jersey, crowdColB: HOME_KIT.accent, crowdGrid: [155, 18] });
      list.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 22.8, s*58.5, s*-0.08, 0, 0, 120, 0.75, 18), albedo: [0.14,0.17,0.24], rough: 0.38, metal: 0.65 });

      const ry = s * Math.PI * 0.5;
      list.push({ mesh: ledBox, m: M4.trs(M4.create(), s*53.8, 0.56, -20.5, 0, ry, 0, 31, 1.08, 0.35), texA: ledTex, albedo: [1,1,1], emissive: [0.04,0.08,0.18], rough: 0.25, matType: 2 });
      list.push({ mesh: ledBox, m: M4.trs(M4.create(), s*53.8, 0.56,  20.5, 0, ry, 0, 31, 1.08, 0.35), texA: ledTex, albedo: [1,1,1], emissive: [0.04,0.08,0.18], rough: 0.25, matType: 2 });
      const endColA = (s > 0) ? HOME_KIT.jersey : AWAY_KIT.jersey;
      const endColB = (s > 0) ? HOME_KIT.accent : AWAY_KIT.accent;
      list.push({ mesh: boxMesh, m: M4.trs(M4.create(), s*65.5, s > 0 ? 7.8 : 5.6, 0, 0.45, ry, 0, 88, s > 0 ? 19.5 : 14.5, 2.6), albedo: [0.10,0.14,0.24], rough: 0.85, matType: 4, crowdColA: endColA, crowdColB: endColB, crowdGrid: [125, s > 0 ? 30 : 22] });
      list.push({ mesh: boxMesh, m: M4.trs(M4.create(), s*74.0, 22.8, 0, -0.08, ry, 0, 92, 0.75, 18), albedo: [0.14,0.17,0.24], rough: 0.38, metal: 0.65 });

      const gx = s * 50, rx = gx + s * 2.25;
      list.push({ mesh: postMesh, m: M4.trs(M4.create(), gx, 1.22, -3.66, 0,0,0, 1, 2.44, 1), albedo: [0.96,0.97,0.99], rough: 0.22, metal: 0.25, castShadow: true });
      list.push({ mesh: postMesh, m: M4.trs(M4.create(), gx, 1.22,  3.66, 0,0,0, 1, 2.44, 1), albedo: [0.96,0.97,0.99], rough: 0.22, metal: 0.25, castShadow: true });
      list.push({ mesh: postMesh, m: M4.trs(M4.create(), gx, 2.44,  0.00, Math.PI/2,0,0, 1, 7.44, 1), albedo: [0.96,0.97,0.99], rough: 0.22, metal: 0.25, castShadow: true });
      list.push({ mesh: boxMesh, m: M4.trs(M4.create(), (gx+rx)*0.5, 1.22, 0, 0,0,0, 2.25, 2.44, 7.32), albedo: [0.9,0.94,0.98], rough: 0.7, matType: 3, doubleSided: true });
    }
    for (const [tx, ty, tz] of TOWERS) {
      list.push({ mesh: postMesh, m: M4.trs(M4.create(), tx, ty*0.5, tz, 0,0,0, 9.5, ty, 9.5), albedo: [0.14,0.17,0.24], rough: 0.42, metal: 0.72 });
      list.push({ mesh: boxMesh, m: M4.trs(M4.create(), tx, ty, tz, 0.42, Math.atan2(-tx,-tz), 0, 5.8, 2.2, 0.8), albedo: [1,1,1], emissive: [6.5,6.8,7.6], rough: 0.2 });
    }
    staticList = list;
  }

  const rngR = mulberry32(1226);
  const RAIN = Array.from({ length: 110 }, () => ({
    x: (rngR() - 0.5) * 104, y: rngR() * 26, z: (rngR() - 0.5) * 66, sp: 18 + rngR() * 11,
  }));

  function evalArc(ev, u) {
    if (ev.outcome === 'woodwork' && u > 0.72) {
      const ur = (u - 0.72) / 0.28;
      const postX = ev.to[0], postY = Math.min(2.2, ev.h * 0.85), postZ = ev.to[1];
      return [postX - Math.sign(ev.to[0] || 1) * ur * 4.5, Math.max(0.18, postY * (1 - ur * 0.65) + Math.sin(ur * Math.PI) * 0.6), postZ + ur * 3.8];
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

  function compileShot(ev) {
    const pts = [];
    for (let i=0;i<=36;i++) pts.push(evalArc(ev, i/36));
    const flip = ev.to[0] < 0 ? -1 : 1;
    const ptsNorm = pts.map(p => [p[0]*flip, p[1], p[2]*flip]);
    const fromNorm = [ev.from[0]*flip, ev.from[1]*flip];
    const col = OUTCOME_COL[ev.outcome] || [0.22, 0.80, 1.0];
    const r = 0.065 + ev.xg * 0.22;
    return {
      ev,
      tube: makeTube(pts, u => r*(0.65 + 0.55*Math.sin(u*Math.PI)), 8),
      tubeNorm: makeTube(ptsNorm, u => r*(0.65 + 0.55*Math.sin(u*Math.PI)), 8),
      fromNorm, col,
    };
  }

  let currentMeta = DATA.meta;
  window.__FIELD_CTX?.setGameId('espn:' + currentMeta.eventId);
  let shotObjs = DATA.events.map(compileShot);
  let knownIds = new Set(DATA.events.map(e => e.id));
  rebuildStadium(currentMeta);

  const st = { mode: 'story', idx: Math.min(2, Math.max(0, shotObjs.length - 1)), t: 0, rain: false, phase: 0, prevShot: null, switchAge: 10, lastFlip: false };
  ui.camMode = 'box';

  // ==================== LIVE FEED ADAPTER ====================
  const feedState = {
    league: 'eng.1',
    eventId: currentMeta.eventId,
    dataSource: 'relay', // 'relay' | 'bsd' | 'ws' | 'direct'
    actualTransport: 'snapshot',
    wsState: 'off',
    ws: null,
    bsdInfo: null,
    liveEnabled: true,
    source: 'fallback', // 'live-espn' | 'fallback' | 'error'
    statusText: 'OFFLINE FALLBACK',
    lastUpdated: null,
    pollCount: 0,
    errorCount: 0,
    lastError: null,
    matches: [],
    timerId: null,
    abortCtrl: null,
    isFetching: false,
  };

  function el(id) { return document.getElementById(id); }

  function updateHeaderBadge() {
    const scoreBug = document.querySelector('.score-bug');
    if (scoreBug) {
      const hc = rgbToCss(HOME_KIT.jersey), ac = rgbToCss(AWAY_KIT.jersey);
      const isLiveNow = /IN_PROGRESS|FIRST_HALF|SECOND_HALF|HALFTIME|EXTRA_TIME/i.test(currentMeta.statusName || '');
      const dotCol = feedState.source === 'live-espn' ? (isLiveNow ? '#22c55e' : '#38bdf8') : '#f59e0b';
      const stateTag = feedState.source === 'live-espn' ? (isLiveNow ? 'LIVE ●' : (currentMeta.clock || 'ESPN')) : 'FALLBACK';
      scoreBug.innerHTML =
        '<span class="swatch" style="background:' + hc + '"></span>' +
        '<strong>' + currentMeta.home.abbr + ' ' + currentMeta.home.score + '–' + currentMeta.away.score + ' ' + currentMeta.away.abbr + '</strong>' +
        '<span class="swatch" style="background:' + ac + '"></span>' +
        '<span class="muted" style="color:' + dotCol + ';font-weight:700">' + stateTag + '</span>';
    }
    const prov = document.querySelector('.prov-strip');
    if (prov) {
      const wsTag = feedState.dataSource === 'ws' ? (' · WS ' + feedState.wsState.toUpperCase()) : '';
      const bsdTag = (feedState.dataSource === 'bsd' && feedState.bsdInfo) ? (' · ' + feedState.bsdInfo) : '';
      const srcBadge = feedState.source === 'live-espn'
        ? '<span class="p-badge p-meas">LIVE · ' + feedState.actualTransport.toUpperCase() + wsTag + bsdTag + '</span>'
        : '<span class="p-badge p-inf">SNAPSHOT TOT 1–0 BOU 12/26' + wsTag + bsdTag + '</span>';
      const ts = feedState.lastUpdated ? new Date(feedState.lastUpdated).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit', second:'2-digit' }) : '—';
      prov.innerHTML = srcBadge +
        '<span class="p-badge p-inf">MODELLED xG · 16-BONE SKINNED PLAYERS</span>' +
        '<span class="p-badge p-proc">UPDATED ' + ts + ' · POLLS ' + feedState.pollCount + '</span>';
    }
    const liveBtn = el('btnLiveToggle');
    if (liveBtn) {
      liveBtn.textContent = feedState.liveEnabled ? 'LIVE: ON' : 'REPLAY';
      liveBtn.classList.toggle('is-active', feedState.liveEnabled);
    }
    const btnAll = el('btnModeAll');
    if (btnAll) btnAll.textContent = 'All ' + shotObjs.length + ' Shots';
  }

  function mapOutcome(typeSlug) {
    const s = String(typeSlug || '').toLowerCase();
    if (s.includes('goal') && !s.includes('kick')) return 'goal';
    if (s.includes('woodwork') || s.includes('post') || s.includes('bar')) return 'woodwork';
    if (s.includes('on-target') || s.includes('save')) return 'saved';
    if (s.includes('blocked')) return 'blocked';
    return 'wide';
  }

  function isShotPlay(play) {
    const t = String(play?.type?.type || '').toLowerCase();
    if (!t) return false;
    return t === 'goal' || t === 'penalty---scored' || t === 'own-goal' ||
      t.includes('shot-on-target') || t.includes('shot-off-target') ||
      t.includes('shot-blocked') || t.includes('shot-hit-woodwork') ||
      t.includes('penalty---missed') || t.includes('penalty---saved');
  }

  function normalizeSummary(data) {
    const comp = data?.header?.competitions?.[0];
    if (!comp) throw new Error('Missing header.competitions[0]');
    const homeRaw = comp.competitors.find(c => c.homeAway === 'home') || comp.competitors[0];
    const awayRaw = comp.competitors.find(c => c.homeAway === 'away') || comp.competitors[1];
    const homeName = homeRaw?.team?.displayName || 'Home';
    const meta = {
      eventId: String(comp.id || feedState.eventId),
      league: feedState.league,
      venue: data?.gameInfo?.venue?.fullName || 'Stadium',
      statusName: comp?.status?.type?.name || '',
      clock: comp?.status?.displayClock || comp?.status?.type?.shortDetail || '',
      home: {
        abbr: homeRaw?.team?.abbreviation || 'HOM',
        name: homeName,
        score: parseInt(homeRaw?.score || '0', 10) || 0,
        color: homeRaw?.team?.color || 'f8fafc',
        alt: homeRaw?.team?.alternateColor || '0b1b3d',
      },
      away: {
        abbr: awayRaw?.team?.abbreviation || 'AWY',
        name: awayRaw?.team?.displayName || 'Away',
        score: parseInt(awayRaw?.score || '0', 10) || 0,
        color: awayRaw?.team?.color || 'dc2626',
        alt: awayRaw?.team?.alternateColor || '111827',
      },
    };

    // Collect shot plays from commentary (has full coords) + backfill scoring plays from keyEvents
    const rawPlays = [];
    const seen = new Set();
    for (const c of (data.commentary || [])) {
      const p = c.play;
      if (p && p.id && isShotPlay(p) && !seen.has(String(p.id))) {
        seen.add(String(p.id));
        rawPlays.push(p);
      }
    }
    for (const ke of (data.keyEvents || [])) {
      if (ke && ke.id && isShotPlay(ke) && !seen.has(String(ke.id))) {
        seen.add(String(ke.id));
        rawPlays.push(ke);
      }
    }
    rawPlays.sort((a, b) => (a.clock?.value || 0) - (b.clock?.value || 0));

    // Extract real starting goalkeepers & jersey numbers from ESPN rosters[]
    const jerseyMap = {};
    let homeGK = meta.home.abbr + ' GK', awayGK = meta.away.abbr + ' GK';
    for (const r of (data.rosters || [])) {
      const isH = r.team?.displayName === homeName || r.team?.abbreviation === meta.home.abbr;
      for (const pl of (r.roster || [])) {
        const nm = pl.athlete?.displayName || '';
        if (nm && pl.jersey) jerseyMap[nm] = '#' + pl.jersey;
        const isGk = pl.position?.abbreviation === 'G' || /goalkeeper|keeper/i.test(pl.position?.name || '');
        if (isGk && pl.starter && nm) {
          const full = nm + (pl.jersey ? ' #' + pl.jersey : '');
          if (isH) homeGK = full; else awayGK = full;
        }
      }
    }

    let hScore = 0, aScore = 0;
    const events = rawPlays.map((p, idx) => {
      const tName = p.team?.displayName || '';
      const isHome = tName ? (tName === homeName || tName.includes(meta.home.abbr)) : (idx % 2 === 0);
      const outcome = mapOutcome(p.type?.type);
      if (outcome === 'goal') { if (isHome) hScore++; else aScore++; }

      const sign = isHome ? 1 : -1;
      const fxPct = Number.isFinite(p.fieldPositionX) ? p.fieldPositionX : 86;
      const fyPct = Number.isFinite(p.fieldPositionY) ? p.fieldPositionY : 50;
      const f2xPct = Number.isFinite(p.fieldPosition2X) ? p.fieldPosition2X : (outcome === 'goal' ? 100 : 96);
      const f2yPct = Number.isFinite(p.fieldPosition2Y) ? p.fieldPosition2Y : fyPct;

      const fromX = sign * Math.max(8, Math.min(48.5, fxPct - 50));
      const fromZ = sign * Math.max(-30, Math.min(30, (fyPct - 50) * 0.68));
      let toX = sign * Math.max(fromX * sign + 1.5, Math.min(50.4, f2xPct - 50));
      let toZ = sign * Math.max(-10, Math.min(10, (f2yPct - 50) * 0.68));
      if (outcome === 'goal' || outcome === 'saved' || outcome === 'woodwork') {
        toX = sign * (outcome === 'goal' ? 50.4 : (outcome === 'woodwork' ? 50.0 : 49.1));
        const gy = Number.isFinite(p.goalPositionY) ? p.goalPositionY : 50;
        toZ = sign * Math.max(-3.55, Math.min(3.55, (gy - 50) * 0.68));
        if (outcome === 'woodwork' && Math.abs(toZ) < 2.2) toZ = sign * 3.58;
      } else if (outcome === 'wide') {
        toX = sign * 50.4;
        if (Math.abs(toZ) < 3.9) toZ = sign * (toZ >= 0 ? 4.4 : -4.4);
      }

      const txt = String(p.text || p.shortText || '');
      const shotType = /header|headed/i.test(txt) ? 'header' : (/overhead|bicycle/i.test(txt) ? 'overhead' : 'kick');
      const dxGoal = Math.abs(sign * 50 - fromX);
      const distM = Math.hypot(dxGoal, fromZ);
      const angleRad = Math.abs(Math.atan2(fromZ, Math.max(1, dxGoal)));
      const xg = modelXg(distM, angleRad, shotType, outcome);
      const h = outcome === 'woodwork' ? 2.15 : (shotType === 'header' ? 2.35 : (outcome === 'wide' ? 1.85 : (0.55 + (Math.abs(toZ) / 3.6) * 1.45)));
      const rawActor = p.participants?.[0]?.athlete?.displayName || (isHome ? meta.home.abbr : meta.away.abbr);
      const rawPartner = p.participants?.[1]?.athlete?.displayName || '';
      const actor = rawActor + (jerseyMap[rawActor] ? ' ' + jerseyMap[rawActor] : '');
      const partner = rawPartner ? (rawPartner + (jerseyMap[rawPartner] ? ' ' + jerseyMap[rawPartner] : '')) : '';
      const label = p.clock?.displayValue || (Math.round((p.clock?.value || 0) / 60) + "'");

      return {
        id: String(p.id),
        min: Math.round((p.clock?.value || 0) / 60),
        label,
        score: hScore + '–' + aScore,
        side: isHome ? 'home' : 'away',
        outcome,
        actor,
        partner,
        keeper: isHome ? awayGK : homeGK,
        title: outcome === 'goal' ? ('GOAL ' + hScore + '–' + aScore + ' · ' + actor + (partner ? ' (ast: ' + partner + ')' : '')) : ((p.shortText || '').trim() || (actor + ' · ' + outcome)),
        note: label + ' — ' + txt,
        from: [fromX, fromZ],
        to: [toX, toZ],
        h, xg, shotType,
        isEspn: true,
      };
    });

    if (events.length === 0) {
      // Match hasn't recorded a shot yet (pre-game / early minutes)
      events.push({
        id: 'placeholder-kickoff', min: 0, label: meta.clock || "0'",
        score: meta.home.score + '–' + meta.away.score, side: 'home', outcome: 'wide',
        actor: 'Awaiting first shot', keeper: meta.away.abbr + ' GK',
        title: 'Live feed connected · awaiting shot event',
        note: meta.home.name + ' vs ' + meta.away.name + ' — polling every 15s for live shots & goals.',
        from: [32, 0], to: [49.5, 0], h: 1.2, xg: 0.05, shotType: 'kick', isEspn: true,
      });
    }
    return { meta, events };
  }

  async function fetchScoreboard(league) {
    try {
      const res = await fetch(ESPN_BASE + '/' + league + '/scoreboard', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const evs = (data.events || []).map(e => {
        const c = e.competitions?.[0];
        const home = c?.competitors?.find(t => t.homeAway === 'home');
        const away = c?.competitors?.find(t => t.homeAway === 'away');
        const status = c?.status?.type?.shortDetail || '';
        const isLive = /IN_PROGRESS|FIRST_HALF|SECOND_HALF|HALFTIME/i.test(c?.status?.type?.name || '');
        return {
          id: String(e.id),
          label: (isLive ? '● ' : '') + (home?.team?.abbreviation || 'HOM') + ' ' + (home?.score || '0') + '–' + (away?.score || '0') + ' ' + (away?.team?.abbreviation || 'AWY') + ' (' + status + ')',
          isLive,
        };
      });
      feedState.matches = evs;
      const sel = el('selMatch');
      if (sel && evs.length) {
        sel.innerHTML = evs.map(m => '<option value="' + m.id + '">' + m.label + '</option>').join('');
        if (evs.some(m => m.id === feedState.eventId)) sel.value = feedState.eventId;
      }
      return evs;
    } catch (err) {
      feedState.lastError = String(err.message || err);
      const sel = el('selMatch');
      if (sel && feedState.matches.length === 0) {
        sel.innerHTML = '<option value="' + feedState.eventId + '">Offline: ' + currentMeta.home.abbr + ' ' + currentMeta.home.score + '–' + currentMeta.away.score + ' ' + currentMeta.away.abbr + '</option>';
      }
      return [];
    }
  }

  function closeWs() {
    if (feedState.ws) { try { feedState.ws.close(); } catch (_) {} feedState.ws = null; }
    feedState.wsState = 'off';
  }
  function syncWs() {
    closeWs();
    if (!feedState.liveEnabled || feedState.dataSource !== 'ws') return;
    try {
      const wsUrl = RELAY_BASE.replace(/^http/, 'ws') + '/ws/game/soccer/' + encodeURIComponent(feedState.eventId);
      const ws = new WebSocket(wsUrl);
      feedState.ws = ws;
      feedState.wsState = 'connecting';
      updateHeaderBadge();
      ws.onopen = () => {
        feedState.wsState = 'open';
        try { ws.send(JSON.stringify({ type: 'hello', gameId: feedState.eventId, sport: 'soccer' })); } catch (_) {}
        updateHeaderBadge();
      };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === 'facts') {
            if (Number.isFinite(msg.homeScore)) currentMeta.home.score = msg.homeScore;
            if (Number.isFinite(msg.awayScore)) currentMeta.away.score = msg.awayScore;
            if (msg.clock) currentMeta.clock = msg.clock;
            feedState.wsState = 'live';
            updateHeaderBadge();
            fetchMatchSummary();
          }
        } catch (_) {}
      };
      ws.onerror = () => { feedState.wsState = 'err'; updateHeaderBadge(); };
      ws.onclose = () => { if (feedState.ws === ws) { feedState.ws = null; if (feedState.wsState !== 'err') feedState.wsState = 'closed'; updateHeaderBadge(); } };
    } catch (_) { feedState.wsState = 'err'; updateHeaderBadge(); }
  }
  async function checkBsdContract() {
    try {
      const r = await fetch(RELAY_BASE + '/bsd/contract', { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      feedState.bsdInfo = 'BSD CONTRACT OK (' + (d?.coordinateSystem?.sampleRate?.ball || '~5s') + ' · events ESPN)';
    } catch (e) {
      feedState.bsdInfo = 'BSD CONTRACT ERR (' + String(e.message || e) + ')';
    }
    updateHeaderBadge();
  }

  async function fetchMatchSummary(opts = {}) {
    if (feedState.isFetching) return;
    feedState.isFetching = true;
    if (feedState.abortCtrl) feedState.abortCtrl.abort();
    const ctrl = new AbortController();
    feedState.abortCtrl = ctrl;
    const primaryUrl = getSummaryUrl(feedState.league, feedState.eventId, feedState.dataSource);
    const altUrl = getAltSummaryUrl(feedState.league, feedState.eventId, feedState.dataSource);
    const primaryName = feedState.dataSource === 'direct' ? 'direct espn' : 'relay /espn-summary';
    const altName = feedState.dataSource === 'direct' ? 'relay fallback' : 'direct espn fallback';
    try {
      let res, usedLabel = primaryName;
      try {
        res = await fetch(primaryUrl, { cache: 'no-store', signal: ctrl.signal });
        if (!res.ok) throw new Error('HTTP ' + res.status);
      } catch (e1) {
        if (e1 && e1.name === 'AbortError') return;
        res = await fetch(altUrl, { cache: 'no-store', signal: ctrl.signal });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        usedLabel = altName;
      }
      const data = await res.json();
      const { meta, events } = normalizeSummary(data);

      const prevCount = shotObjs.length;
      const newEvents = events.filter(e => !knownIds.has(e.id));
      const switching = opts.reset === true || meta.eventId !== currentMeta.eventId;

      currentMeta = meta;
      if (meta.eventId) window.__FIELD_CTX?.setGameId('espn:' + meta.eventId);
      shotObjs = events.map(compileShot);
      knownIds = new Set(events.map(e => e.id));
      rebuildStadium(currentMeta);

      feedState.source = 'live-espn';
      feedState.actualTransport = usedLabel;
      feedState.lastUpdated = Date.now();
      feedState.pollCount++;
      feedState.errorCount = 0;
      feedState.lastError = null;
      feedState.statusText = 'LIVE ' + usedLabel.toUpperCase() + ' · ' + shotObjs.length + ' SHOTS';

      if (switching) {
        const firstGoal = shotObjs.findIndex(s => s.ev.outcome === 'goal');
        st.idx = firstGoal >= 0 ? firstGoal : Math.max(0, shotObjs.length - 1);
        st.t = 0;
        ui.camSnap = true;
      } else if (newEvents.length > 0 && prevCount > 0) {
        st.idx = shotObjs.length - 1;
        st.t = 0;
        ui.camSnap = true;
      } else if (st.idx >= shotObjs.length) {
        st.idx = 0;
      }
      updateHeaderBadge();
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      feedState.errorCount++;
      feedState.lastError = String(err.message || err);
      if (feedState.source !== 'live-espn') {
        feedState.source = 'fallback';
        feedState.actualTransport = 'snapshot';
        feedState.statusText = 'SNAPSHOT FALLBACK';
      }
      updateHeaderBadge();
    } finally {
      feedState.isFetching = false;
    }
  }

  function schedulePoll() {
    if (feedState.timerId) { clearTimeout(feedState.timerId); feedState.timerId = null; }
    if (!feedState.liveEnabled) return;
    const backoff = Math.min(60000, POLL_MS * Math.pow(1.5, Math.min(3, feedState.errorCount)));
    feedState.timerId = setTimeout(async () => {
      await fetchMatchSummary();
      schedulePoll();
    }, backoff);
  }

  async function selectEvent(eventId, league) {
    if (league) feedState.league = league;
    feedState.eventId = String(eventId);
    syncWs();
    await fetchMatchSummary({ reset: true });
    schedulePoll();
  }

  async function setLeague(league) {
    feedState.league = league;
    const list = await fetchScoreboard(league);
    if (list.length) {
      const liveFirst = list.find(m => m.isLive) || list[0];
      await selectEvent(liveFirst.id, league);
    }
  }

  function toggleLive(force) {
    feedState.liveEnabled = typeof force === 'boolean' ? force : !feedState.liveEnabled;
    if (feedState.liveEnabled) { syncWs(); fetchMatchSummary(); schedulePoll(); }
    else { closeWs(); if (feedState.timerId) { clearTimeout(feedState.timerId); feedState.timerId = null; } }
    updateHeaderBadge();
  }

  function setMode(m) {
    st.mode = m; st.t = 0; ui.camSnap = true;
    if (m === 'goals') {
      const gi = shotObjs.findIndex(s => s.ev.outcome === 'goal');
      st.idx = gi >= 0 ? 0 : 0;
    }
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('is-active', b.dataset.mode === m));
  }
  function getActivePool() {
    if (st.mode === 'goals') {
      const gs = shotObjs.filter(s => s.ev.outcome === 'goal');
      return gs.length ? gs : shotObjs;
    }
    return shotObjs;
  }

  document.querySelectorAll('.mode-btn').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  el('selSource')?.addEventListener('change', (e) => {
    feedState.dataSource = e.target.value;
    syncWs();
    if (feedState.dataSource === 'bsd') checkBsdContract();
    updateHeaderBadge();
    fetchMatchSummary();
  });
  el('selLeague')?.addEventListener('change', (e) => setLeague(e.target.value));
  el('selMatch')?.addEventListener('change', (e) => selectEvent(e.target.value, feedState.league));
  el('btnLiveToggle')?.addEventListener('click', () => toggleLive());
  el('btnRefresh')?.addEventListener('click', () => fetchMatchSummary());
  el('selWeather')?.addEventListener('change', (e) => {
    st.rain = e.target.value === 'rain';
    ui.wetness = st.rain ? 0.72 : 0.28;
    const slW = el('slWetness'), vW = el('valWetness');
    if (slW) slW.value = Math.round(ui.wetness * 100);
    if (vW) vW.textContent = Math.round(ui.wetness * 100) + '%';
  });

  function advanceSocShot(pool, nextIdx, instant) {
    if (!pool || !pool.length) return;
    const target = ((nextIdx % pool.length) + pool.length) % pool.length;
    const prev = pool[st.idx] || null;
    st.prevShot = instant ? null : prev;
    st.idx = target;
    st.t = instant ? 0.85 : 0;
    st.switchAge = instant ? 10 : 0;
    st.lastFlip = Boolean(prev && (prev.ev.to[0] >= 0) !== (pool[target].ev.to[0] >= 0));
  }

  scrubber.addEventListener('input', () => {
    const pool = getActivePool();
    const u = parseFloat(scrubber.value)/1000;
    advanceSocShot(pool, Math.min(pool.length-1, Math.floor(u * pool.length)), false);
  });

  function updateCam(ev, dt, u) {
    const damp = 1 - Math.exp(-3.2 * Math.max(dt, 0.016));
    const sideSign = (st.mode === 'all') ? 1 : (ev.to[0] >= 0 ? 1 : -1);
    const follow = st.mode === 'all' ? 0 : easeInOutCubic(u || 0);
    const leadX = ev.from[0] * (1 - follow * 0.65) + ev.to[0] * (follow * 0.65);
    const leadZ = ev.from[1] * (1 - follow * 0.55) + ev.to[1] * (follow * 0.55);
    const isBig = ev.outcome === 'goal' || ev.outcome === 'woodwork';
    const zoom = (st.mode !== 'all' && u > 0.62) ? (isBig ? -2.6 : -1.2) * easeOutCubic((u - 0.62) / 0.38) : 0;
    let eye, ctr, fov;
    if (ui.camMode === 'box') {
      eye = [sideSign * (23.0 + follow * 2.2), 4.4 - follow * 0.35, 21.5 - follow * 1.4];
      ctr = [st.mode === 'all' ? sideSign * 44.5 : sideSign * 44.5 * 0.45 + leadX * 0.55, 1.35, st.mode === 'all' ? 0.0 : leadZ * 0.55];
      fov = 29 + zoom;
    } else if (ui.camMode === 'netcam') {
      eye = [sideSign * 53.2, 2.35, 5.1 * sideSign];
      ctr = [st.mode === 'all' ? sideSign * 37.0 : leadX, 1.25, st.mode === 'all' ? 0.0 : leadZ * 0.5];
      fov = 35 + zoom * 0.8;
    } else if (ui.camMode === 'broadcast') {
      eye = [sideSign * 22.0 + leadX * 0.14, 18.5, 38.0];
      ctr = [sideSign * 36.5 * 0.55 + leadX * 0.45, 1.0, leadZ * 0.25];
      fov = 31 + zoom * 0.6;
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
    getState: () => ({
      sport: 'soccer_live_feed',
      mode: st.mode,
      idx: st.idx,
      events: shotObjs.length,
      camMode: ui.camMode,
      meta: currentMeta,
      switchAge: st.switchAge,
      lastFlip: st.lastFlip,
    }),
    setRenderMode, setCam: setCamBtn, setMode,
    selectShot: (i) => advanceSocShot(getActivePool(), Math.max(0, Math.min(getActivePool().length-1, i)), true),
    transitionTo: (i) => advanceSocShot(getActivePool(), Math.max(0, Math.min(getActivePool().length-1, i)), false),
    feed: {
      setLeague, selectEvent, refresh: () => fetchMatchSummary(), toggleLive,
      getFeedState: () => ({
        league: feedState.league, eventId: feedState.eventId,
        liveEnabled: feedState.liveEnabled, source: feedState.source,
        pollCount: feedState.pollCount, errorCount: feedState.errorCount,
        lastError: feedState.lastError, matches: feedState.matches.length,
      }),
    },
  };

  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastNow)/1000));
    lastNow = now;
    fpsA += dt; fpsC++;
    if (fpsA >= 0.5) { fpsBadge.textContent = Math.round(fpsC/fpsA) + ' fps · GL2'; fpsA=0; fpsC=0; }

    const pool = getActivePool();
    if (st.idx >= pool.length) st.idx = 0;
    const dur = 4.0;
    if (ui.playing) {
      st.t += dt; st.phase += dt; st.switchAge += dt;
      if (st.t >= dur) advanceSocShot(pool, st.idx + 1, false);
      scrubber.value = Math.round(((st.idx + st.t/dur)/Math.max(1, pool.length))*1000);
    }

    const opaque = [...staticList];
    const trans = [];
    const labels = [];
    const cur = pool[st.idx];
    const enterT = easeOutCubic(st.t / 0.50);
    const exitT = st.t > dur - 0.65 ? 1 - easeInOutCubic((st.t - (dur - 0.65)) / 0.65) : 1;
    const vis = Math.min(enterT, Math.max(0.24, exitT));
    const glide = clamp01(st.switchAge / 0.72);
    const u = clamp01((st.t - 0.28) / 1.65);
    const ball = evalArc(cur.ev, u);

    if (st.mode === 'all') {
      pushPbrPlayer(opaque, {
        ...AWAY_GK, x: 49.0, y: 0, z: 0.0, yaw: -Math.PI * 0.5,
        crouch: 0.14, leanX: 0.18, stanceSpread: 0.19,
        armLX: 0.55, armLZ: 0.34, elbowL: 0.72, armRX: 0.55, armRZ: -0.34, elbowR: 0.72,
        skin: [0.78, 0.58, 0.45],
      });
      for (const s of shotObjs) {
        trans.push({ mesh: s.tubeNorm, albedo: s.col, emissive: s.col.map(v=>v*1.4), rough: 0.2, alpha: 0.72, additive: true });
        const r = 0.55 + s.ev.xg * 1.9;
        opaque.push({ mesh: discMesh, m: M4.trs(M4.create(), s.fromNorm[0], 0.04, s.fromNorm[1], 0,0,0, r, 1, r), albedo: s.col, emissive: s.col.map(v=>v*0.9), rough: 0.2 });
        if (s.ev.outcome === 'goal' || s.ev.outcome === 'woodwork' || s.ev.xg >= 0.35) {
          const shortActor = s.ev.actor.split(' ').slice(-1)[0];
          labels.push({ x: s.fromNorm[0], y: 2.0, z: s.fromNorm[1], text: s.ev.label + ' ' + shortActor + ' · ' + s.ev.outcome.toUpperCase(), cls: s.ev.outcome==='goal'?'gold':'cyan' });
        }
      }
      const totXg = shotObjs.reduce((a,s)=>a+s.ev.xg, 0).toFixed(2);
      calloutPill.innerHTML = '<strong>All ' + shotObjs.length + ' Shots · ' + currentMeta.home.abbr + ' ' + currentMeta.home.score + '–' + currentMeta.away.score + ' ' + currentMeta.away.abbr + '</strong><span class="muted"> · ' + totXg + ' modelled xG total</span>';
      hudPrimary.textContent = currentMeta.home.abbr + ' ' + currentMeta.home.score + '–' + currentMeta.away.score + ' ' + currentMeta.away.abbr + ' · ALL ' + shotObjs.length + ' SHOTS (NORMALIZED)';
      hudSecondary.textContent = (feedState.source === 'live-espn' ? 'LIVE ESPN FEED' : 'OFFLINE FALLBACK') + ' · ' + currentMeta.venue + ' · Gold: Goal · Cyan: Saved · Purple: Blocked · Rose: Wide';
      bannerTop.style.opacity = '0';
      setPlayTransition(0, 0, '', '', '', 0);
    } else {
      const isHomeShot = cur.ev.side === 'home';
      const attKit = isHomeShot ? HOME_KIT : AWAY_KIT;
      const defKit = isHomeShot ? AWAY_KIT : HOME_KIT;
      const gkKit  = isHomeShot ? AWAY_GK  : HOME_GK;
      const goalSign = cur.ev.to[0] >= 0 ? 1 : -1;

      const canGlide = st.prevShot && !st.lastFlip && glide < 0.999;
      const g = canGlide ? easeInOutCubic(glide) : 1;
      const fx = canGlide ? st.prevShot.ev.from[0] + (cur.ev.from[0] - st.prevShot.ev.from[0]) * g : cur.ev.from[0];
      const fz = canGlide ? st.prevShot.ev.from[1] + (cur.ev.from[1] - st.prevShot.ev.from[1]) * g : cur.ev.from[1];
      const shotYaw = Math.atan2(cur.ev.to[0] - fx, cur.ev.to[1] - fz);
      const kickSwing = Math.sin(Math.min(1, u * 2.4) * Math.PI);
      const kickFollow = Math.min(1, u * 2.0);
      const sprintA = canGlide ? Math.sin(glide * Math.PI * 3.5) * 0.45 * (1 - g) : 0;

      if (cur.ev.shotType === 'overhead' && !canGlide) {
        const jump = Math.sin(Math.min(1, u * 2.1) * Math.PI) * 0.58;
        pushPbrPlayer(opaque, {
          ...attKit, x: fx, y: jump, z: fz, yaw: shotYaw + Math.PI,
          crouch: 0.05, leanX: -0.92, twistY: 0.28, legL: 1.55, kneeL: 0.25, legR: 0.45, kneeR: 0.95,
          armLX: 1.45, armLZ: 0.55, elbowL: 0.35, armRX: 1.15, armRZ: -0.55, elbowR: 0.45, skin: [0.46, 0.29, 0.19],
        });
      } else if (cur.ev.shotType === 'header' && !canGlide) {
        const jump = Math.sin(Math.min(1, u * 2.2) * Math.PI) * 0.62;
        pushPbrPlayer(opaque, {
          ...attKit, x: fx, y: jump, z: fz, yaw: shotYaw,
          crouch: 0.04, leanX: 0.34, twistY: -0.25 + kickFollow * 0.55, legL: -0.28, kneeL: 0.65, legR: 0.22, kneeR: 0.55,
          armLX: 0.85, armLZ: 0.55, elbowL: 0.60, armRX: 0.85, armRZ: -0.55, elbowR: 0.60, skin: [0.60, 0.41, 0.28],
        });
      } else {
        pushPbrPlayer(opaque, {
          ...attKit, x: fx - Math.sin(shotYaw) * 0.42, y: 0, z: fz - Math.cos(shotYaw) * 0.42, yaw: shotYaw,
          crouch: 0.10, leanX: 0.16 + kickSwing * 0.14, twistY: -0.35 + kickFollow * 0.85,
          legL: canGlide ? sprintA : -0.18, kneeL: 0.28,
          legR: canGlide ? -sprintA : (-0.55 + kickFollow * 1.45), kneeR: 0.72 - kickFollow * 0.55,
          armLX: canGlide ? 0.45 - sprintA : (0.62 + kickSwing * 0.45), armLZ: 0.36, elbowL: 0.65,
          armRX: canGlide ? 0.45 + sprintA : (0.25 - kickSwing * 0.45), armRZ: -0.32, elbowR: 0.55,
          skin: isHomeShot ? [0.78, 0.58, 0.45] : [0.64, 0.43, 0.30],
        });
      }

      const gkReact = Math.max(0, Math.min(1, (u - 0.16) / 0.52));
      const targetZ = Math.max(-3.1, Math.min(3.1, cur.ev.to[1]));
      const gkZRaw = cur.ev.from[1] * 0.12 * (1 - gkReact) + targetZ * gkReact * 0.88;
      const gkZ = canGlide ? (Math.max(-3.1, Math.min(3.1, st.prevShot.ev.to[1])) * 0.6) * (1 - g) + gkZRaw * g : gkZRaw;
      const gkYaw = Math.atan2(fx - goalSign * 49.1, fz - gkZ);
      const isDive = (Math.abs(targetZ) > 0.70 || cur.ev.outcome === 'saved') && gkReact > 0.15;
      pushPbrPlayer(opaque, {
        ...gkKit, x: goalSign * 49.0, y: isDive ? gkReact * 0.22 : 0.0, z: gkZ, yaw: gkYaw,
        crouch: 0.22 + (isDive ? 0.18 * gkReact : 0), leanX: 0.22 + (isDive ? 0.36 * gkReact : 0),
        twistY: isDive ? Math.sign(targetZ || 1) * goalSign * 0.65 * gkReact : 0, stanceSpread: 0.22,
        armLX: 0.78 + (isDive ? 1.62 * gkReact : 0.35 * gkReact), armLZ: 0.46, elbowL: isDive ? 0.15 : 0.55,
        armRX: 0.78 + (isDive ? 1.62 * gkReact : 0.35 * gkReact), armRZ: -0.46, elbowR: isDive ? 0.15 : 0.55,
        skin: [0.80, 0.60, 0.47],
      });

      const boxDefs = [
        [fx + goalSign * 2.0, fz + (fz > 0 ? -1.4 : 1.4), [0.76, 0.56, 0.42]],
        [goalSign * 43.2, -3.5, [0.54, 0.36, 0.25]],
        [goalSign * 43.8,  3.7, [0.79, 0.60, 0.47]],
        [goalSign * 38.2, -fz * 0.45, [0.64, 0.44, 0.31]],
      ];
      for (let di = 0; di < boxDefs.length; di++) {
        const [dx, dz, dSkin] = boxDefs[di];
        if (Math.hypot(dx - fx, dz - fz) < 1.3) continue;
        const dYaw = Math.atan2(ball[0] - dx, ball[2] - dz);
        const sprint = Math.sin(st.t * 6.5 + di * 1.7) * 0.32;
        pushPbrPlayer(opaque, {
          ...defKit, x: dx, y: 0, z: dz, yaw: dYaw,
          crouch: 0.14, leanX: 0.18, legL: sprint, legR: -sprint,
          armLX: 0.42 - sprint, armLZ: 0.26, armRX: 0.42 + sprint, armRZ: -0.26, skin: dSkin,
        });
      }

      const ggP = window.__FIELD_GG ? window.__FIELD_GG.getPrefs() : { trail: true, pressure: false };
      if (ggP.pressure) {
        const upTo = Math.min(pool.length - 1, st.idx);
        for (let pi = 0; pi <= upTo; pi++) {
          const pe = pool[pi].ev;
          const pCol = pe.side === 'home' ? [0.22, 0.74, 0.97] : [0.97, 0.44, 0.44];
          const pRad = 2.6 + (pe.xg || 0.08) * 6.5;
          trans.push({ mesh: discMesh, m: M4.trs(M4.create(), pe.from[0], 0.025, pe.from[1], 0,0,0, pRad, 1, pRad), albedo: pCol, emissive: pCol.map(v=>v*0.55), rough: 0.4, alpha: 0.16 + Math.min(0.18, (pe.xg||0.08)*0.45), additive: true });
        }
      }
      if (ggP.trail) {
        if (st.prevShot && st.switchAge < 0.90) {
          const gf = 1 - easeInOutCubic(st.switchAge / 0.90);
          trans.push({ mesh: st.prevShot.tube, albedo: st.prevShot.col, emissive: st.prevShot.col.map(v=>v*0.9), rough: 0.2, alpha: 0.44 * gf, additive: true });
        }
        trans.push({ mesh: cur.tube, albedo: cur.col, emissive: cur.col.map(v=>v*1.75*vis), rough: 0.2, alpha: 0.82*vis, additive: true });
      }
      const rCone = (0.55 + cur.ev.xg * 1.8) * (0.38 + 0.62 * enterT);
      trans.push({ mesh: coneMesh, m: M4.trs(M4.create(), fx, 1.6, fz, 0,0,0, rCone, 1.0, rCone), albedo: cur.col, emissive: cur.col.map(v=>v*1.1*vis), rough: 0.2, alpha: 0.22*vis, additive: true, doubleSided: true });
      opaque.push({ mesh: discMesh, m: M4.trs(M4.create(), fx, 0.04, fz, 0,0,0, rCone*1.2, 1, rCone*1.2), albedo: cur.col, emissive: cur.col.map(v=>v*1.1*vis), rough: 0.2 });
      opaque.push({ mesh: ballMesh, m: M4.trs(M4.create(), ball[0], ball[1], ball[2], 0,0,0, 1.1,1.1,1.1), albedo: [0.98,0.98,1.0], emissive: cur.col.map(v=>v*0.45), rough: 0.22, castShadow: true });

      const tagCls = cur.ev.outcome==='goal'?'gold':(cur.ev.outcome==='saved'?'cyan':'rose');
      labels.push({ x: fx, y: 2.6, z: fz, text: cur.ev.label + ' ' + cur.ev.actor + ' · ' + cur.ev.outcome.toUpperCase() + ' (' + cur.ev.xg.toFixed(2) + ' mxG)', cls: tagCls });
      labels.push({ x: goalSign * 49.0, y: 2.6, z: gkZ, text: cur.ev.keeper + (cur.ev.outcome==='saved' ? ' · SAVE' : ''), cls: 'cyan' });

      calloutPill.innerHTML = '<strong>' + cur.ev.label + ' ' + cur.ev.title + '</strong><span class="muted"> · ' + cur.ev.score + '</span>';
      hudPrimary.textContent = cur.ev.label + ' · ' + cur.ev.score + ' · ' + currentMeta.venue + ' · Shot ' + (st.idx+1) + '/' + pool.length + ' · ' + feedState.statusText;
      hudSecondary.textContent = cur.ev.note + (cur.ev.partner ? (' · Assist/Play: ' + cur.ev.partner) : '');
      if (cur.ev.outcome === 'goal' && u > 0.72 && exitT > 0.5) {
        bannerPill.textContent = 'GOAL ' + cur.ev.label + ' · ' + cur.ev.actor.toUpperCase() + (cur.ev.partner ? ' (AST: ' + cur.ev.partner.toUpperCase() + ')' : '') + ' · ' + currentMeta.home.abbr + ' ' + currentMeta.home.score + '–' + currentMeta.away.score + ' ' + currentMeta.away.abbr;
        bannerTop.style.opacity = '1';
      } else if (cur.ev.outcome === 'woodwork' && u > 0.68 && exitT > 0.5) {
        bannerPill.textContent = cur.ev.label + ' OFF THE POST! · ' + cur.ev.actor.toUpperCase();
        bannerTop.style.opacity = '1';
      } else bannerTop.style.opacity = '0';

      const flipWin = st.lastFlip ? 0.85 : 0.48;
      const transEnv = st.switchAge < flipWin ? Math.sin(clamp01(st.switchAge / flipWin) * Math.PI) : 0;
      const dip = st.lastFlip ? 0.60 * transEnv : 0;
      const cardA = st.lastFlip ? transEnv : (st.switchAge < 0.48 ? 0.82 * transEnv : 0);
      const attTeam = isHomeShot ? currentMeta.home.abbr : currentMeta.away.abbr;
      setPlayTransition(
        dip, cardA,
        st.lastFlip ? (attTeam + ' ATTACK · ' + cur.ev.label) : ('NEXT SHOT · ' + attTeam + ' · ' + cur.ev.label),
        cur.ev.actor,
        cur.ev.outcome.toUpperCase() + ' · ' + cur.ev.xg.toFixed(2) + ' mxG' + (cur.ev.partner ? (' · Ast: ' + cur.ev.partner) : ''),
        st.t / dur
      );
    }

    if (st.rain) {
      for (const p of RAIN) {
        const y = ((p.y - st.phase * p.sp) % 26 + 26) % 26;
        const x = ((p.x + st.phase * 3.2 + 52) % 104 + 104) % 104 - 52;
        trans.push({
          mesh: dropMesh, m: M4.trs(M4.create(), x, y, p.z, 0.10, 0, -0.14, 0.8, 1.4, 0.8),
          albedo: [0.82, 0.90, 1.0], emissive: [0.28, 0.45, 0.72], rough: 0.2, alpha: 0.32, additive: true,
        });
      }
    }

    updateCam(cur.ev, dt, u);
    const isCrowdErupt = (st.mode !== 'all' && ((cur.ev.outcome === 'goal' && u > 0.65) || (cur.ev.outcome === 'woodwork' && u > 0.65)));
    const socFocus = Math.hypot(ui.camEye[0]-cur.ev.from[0], ui.camEye[1]-1.2, ui.camEye[2]-cur.ev.from[1]);
    renderPbrFrame({
      opaqueList: opaque, transList: trans, towers: TOWERS,
      shadowBounds: [-60, 60, -40, 40, 5, 160], shadowCtr: [0, 0, 0],
      ballPos: ball, ballShadowOn: st.mode !== 'all',
      excitement: isCrowdErupt ? 1.0 : 0.28,
      focusDist: st.mode === 'all' ? null : socFocus,
    });
    projectLabels(labels);
    if (window.__FIELD_GG) {
      const sig = pool.length + ':' + (pool[0]?.ev?.id || '') + ':' + currentMeta.home.abbr + ':' + currentMeta.away.abbr + ':' + (feedState.source === 'live-espn' ? 'live' : 'snap');
      if (sig !== st.ggSig) { st.ggSig = sig; syncSoccerGameGraph(pool); }
      window.__FIELD_GG.updatePlayhead(st.idx, st.t / dur);
    }
    requestAnimationFrame(tick);
  }

  function syncSoccerGameGraph(pool) {
    if (!window.__FIELD_GG || !pool || !pool.length) return;
    let hCum = 0, aCum = 0;
    const pts = pool.map((s) => {
      const ev = s.ev;
      if (ev.side === 'home') hCum += (ev.xg || 0.06);
      else aCum += (ev.xg || 0.06);
      const kind = ev.outcome === 'goal' ? 'goal' : (ev.outcome === 'woodwork' ? 'woodwork' : (ev.outcome === 'saved' ? 'save' : 'shot'));
      return {
        homeCum: hCum, awayCum: aCum, kind, isHome: ev.side === 'home',
        label: ev.label,
        tip: ev.label + ' · ' + ev.actor + ' · ' + ev.outcome.toUpperCase() + ' (' + (ev.xg || 0).toFixed(2) + ' mxG)',
      };
    });
    const isLive = feedState.source === 'live-espn';
    window.__FIELD_GG.setSeries({
      points: pts,
      homeStroke: '#38bdf8', homeFill: 'rgba(56,189,248,0.24)',
      awayStroke: '#f87171', awayFill: 'rgba(248,113,113,0.24)',
      provHtml: '<span class="gg-chip">' + (isLive ? 'SPATIAL: ESPN LIVE' : 'SPATIAL: SNAPSHOT') + ' · xG: MODELLED (mxG)</span>',
      onJump: (i) => advanceSocShot(getActivePool(), i, false),
      statsAt: (idx) => {
        const up = Math.min(pool.length - 1, Math.max(0, idx));
        let hSh = 0, aSh = 0, hSot = 0, aSot = 0, hXg = 0, aXg = 0;
        for (let i = 0; i <= up; i++) {
          const ev = pool[i].ev;
          const onT = ev.outcome === 'goal' || ev.outcome === 'saved';
          if (ev.side === 'home') { hSh++; hXg += ev.xg || 0; if (onT) hSot++; }
          else { aSh++; aXg += ev.xg || 0; if (onT) aSot++; }
        }
        const tot = hSh + aSh;
        const hTilt = tot ? Math.round((hSh / tot) * 100) : 50;
        return {
          leftHtml: '<span class="gg-chip"><strong style="color:#38bdf8;">' + currentMeta.home.abbr + '</strong> ' + hXg.toFixed(2) + ' mxG · ' + hSh + ' sh (' + hSot + ' SOT)</span>'
            + '<span class="gg-chip"><strong style="color:#f87171;">' + currentMeta.away.abbr + '</strong> ' + aXg.toFixed(2) + ' mxG · ' + aSh + ' sh (' + aSot + ' SOT)</span>'
            + '<span class="gg-chip">TILT ' + hTilt + '/' + (100 - hTilt) + '%</span>',
          rightHtml: '',
        };
      },
    });
  }

  // Boot: read URL params, fetch scoreboard + live summary, start 15s polling
  const params = new URLSearchParams(location.search);
  const urlLeague = params.get('league');
  const urlEvent = params.get('event');
  const urlSource = params.get('source');
  if (urlSource && ['relay','direct','ws','bsd'].includes(urlSource)) { feedState.dataSource = urlSource; const ss = el('selSource'); if (ss) ss.value = urlSource; }
  if (urlLeague) { feedState.league = urlLeague; const sl = el('selLeague'); if (sl) sl.value = urlLeague; }
  if (urlEvent) feedState.eventId = urlEvent;
  if (params.get('live') === '0') feedState.liveEnabled = false;

  updateHeaderBadge();
  setCamBtn('box');
  window.__FIELD_GG?.onViewChange((v) => setCamBtn(v === '2d' ? 'top' : 'box'));
  requestAnimationFrame(tick);

  (async () => {
    const list = await fetchScoreboard(feedState.league);
    if (!urlEvent && list.length) {
      const liveMatch = list.find(m => m.isLive);
      if (liveMatch) feedState.eventId = liveMatch.id;
      else if (list.some(m => m.id === '401878731')) feedState.eventId = '401878731';
      else feedState.eventId = list[0].id;
    }
    const sel = el('selMatch');
    if (sel && list.some(m => m.id === feedState.eventId)) sel.value = feedState.eventId;
    if (feedState.eventId) window.__FIELD_CTX?.setGameId('espn:' + feedState.eventId);
    syncWs();
    if (feedState.dataSource === 'bsd') checkBsdContract();
    await fetchMatchSummary({ reset: true });
    schedulePoll();
  })();
  `;

  const html = buildBroadcastPbrHtml({
    title: 'FIELD · Live ESPN Soccer Feed — Broadcast PBR',
    brandSub: 'LIVE FEED · SOCCER PBR',
    matchBadgeHtml: `<div class="score-bug mono"><span class="swatch" style="background:#f8fafc"></span><strong>TOT 1–0 BOU</strong><span class="swatch" style="background:#dc2626"></span><span class="muted">LOADING…</span></div>`,
    provenanceHtml: `<span class="p-badge p-meas">LIVE FEED · RELAY ↔ DIRECT ESPN</span><span class="p-badge p-inf">MODELLED xG · 16-BONE SKINNED PLAYERS</span><span class="p-badge p-proc">CROWD · DoF</span>`,
    camButtonsHtml: `
      <button data-cam="box" class="cam-btn is-active">Penalty Box Low</button>
      <button data-cam="netcam" class="cam-btn">Net-Cam</button>
      <button data-cam="broadcast" class="cam-btn">Broadcast</button>
      <button data-cam="top" class="cam-btn">Tactical Top</button>
      <button data-cam="orbit" class="cam-btn">Free Orbit</button>`,
    extraFooterHtml: `
      <select id="selSource" title="Transport">
        <option value="relay" selected>Relay /espn-summary (→Direct)</option>
        <option value="direct">Direct ESPN (→Relay)</option>
        <option value="ws">Relay WS + Summary</option>
        <option value="bsd">Relay + /bsd/contract Check</option>
      </select>
      <select id="selLeague" title="League">
        <option value="eng.1" selected>EPL</option>
        <option value="esp.1">La Liga</option>
        <option value="ita.1">Serie A</option>
        <option value="ger.1">Bundesliga</option>
        <option value="fra.1">Ligue 1</option>
        <option value="usa.1">MLS</option>
        <option value="uefa.champions">UCL</option>
      </select>
      <select id="selMatch" title="Match"><option value="401878731">Loading scoreboard…</option></select>
      <button id="btnLiveToggle" class="mode-btn is-active">LIVE: ON</button>
      <button id="btnRefresh" class="mode-btn" title="Poll ESPN now">↻</button>
      <div class="seg">
        <button data-mode="story" class="mode-btn is-active">Story</button>
        <button data-mode="goals" class="mode-btn">Goals</button>
        <button data-mode="all" id="btnModeAll" class="mode-btn">All Shots</button>
      </div>
      <select id="selWeather"><option value="dry" selected>Clear</option><option value="rain">Rain</option></select>`,
    wetnessLabel: 'Pitch Sheen / Rain',
    defaultWetness: 38,
    defaultBloom: 60,
    defaultDof: 50,
    enableRelayContext: true,
    enableGameGraph: true,
    dataJson: JSON.stringify({ meta: fallbackMeta, events: fallbackEvents }),
    sceneScript,
  });

  const out = path.join(OUT_DIR, 'soccer_live_feed_pbr.html');
  fs.writeFileSync(out, html, 'utf8');
  console.log('Built:', path.basename(out), (html.length/1024).toFixed(1), 'KB');
}

buildSoccerLivePbr();

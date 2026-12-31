import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildBroadcastPbrHtml } from './pbr_core.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..');

// ============================================================================
// NHL LIVE RELAY BROADCAST PBR — VIA field-relay-nba (/nhl/*)
// Official api-web.nhle.com has NO Access-Control-Allow-Origin header, so
// browser playback routes through the relay:
//   - Scoreboard: /nhl/v1/score/{YYYY-MM-DD}
//   - Play-by-Play: /nhl/v1/gamecenter/{id}/play-by-play
//   - Shift Charts: /nhl-stats/shiftcharts?cayenneExp=gameId={id}
//   - Live Score/WP WS: wss://field-relay-nba.jeffunglesbee.workers.dev/ws/game/nhl/{id}
// Falls back to real embedded PHI 4–1 BOS (game 2026020576) snapshot.
// Full 16-bone GPU-skinned skaters + diving/butterfly goalie + icy GGX rink.
// ============================================================================
function buildNhlLivePbr() {
  const data = {
    meta: {
      gameId: '2026020576',
      home: { abbr: 'BOS', name: 'Boston Bruins', score: 1, color: '#f5b814', alt: '#111418' },
      away: { abbr: 'PHI', name: 'Philadelphia Flyers', score: 4, color: '#f05a1e', alt: '#111418' },
      clock: 'FINAL',
      venue: 'TD Garden',
      totalGoals: 5,
    },
    shots: [
      { id:'n1',  l:'P1 07:57', o:'goal',  h:false, x:-73, y:7,   st:'snap',     a:'N. Cates #27',     g:'J. Swayman #1',  ast:'P. Martone #94, C. York #8',  gt:6, r:false },
      { id:'n2',  l:'P1 12:36', o:'goal',  h:false, x:-80, y:1,   st:'poke',     a:'N. Cates #27',     g:'J. Swayman #1',  ast:'J. Drysdale #9',              gt:7, r:true },
      { id:'n3',  l:'P1 16:44', o:'goal',  h:true,  x:84,  y:-3,  st:'wrist',    a:'C. McAvoy #73',    g:'A. Kolosov #35', ast:'C. Mittelstadt #11, I. Ivan', gt:4, r:true },
      { id:'n4',  l:'P2 14:37', o:'goal',  h:false, x:58,  y:13,  st:'snap',     a:'C. Dvorak #22',    g:'J. Swayman #1',  ast:'T. Zegras #46, T. Sanheim #6',gt:8, r:true },
      { id:'n5',  l:'P3 15:54', o:'goal',  h:false, x:-85, y:0,   st:'backhand', a:'M. Bunting #58',   g:'Empty Net',      ast:'S. Couturier #14',            gt:3, r:true },
      { id:'n6',  l:'P1 01:33', o:'miss',  h:true,  x:29,  y:39,  st:'wrist',    a:'J. Aspirot #45',   g:'A. Kolosov #35', ast:'', gt:0, r:false },
      { id:'n7',  l:'P1 02:04', o:'saved', h:true,  x:62,  y:-38, st:'snap',     a:'C. Clifton #75',   g:'A. Kolosov #35', ast:'', gt:0, r:false },
      { id:'n8',  l:'P1 02:25', o:'saved', h:false, x:-58, y:17,  st:'snap',     a:'M. Bunting #58',   g:'J. Swayman #1',  ast:'', gt:0, r:false },
      { id:'n9',  l:'P1 02:47', o:'saved', h:false, x:-51, y:-41, st:'snap',     a:'M. Bunting #58',   g:'J. Swayman #1',  ast:'', gt:0, r:false },
      { id:'n10', l:'P1 02:58', o:'miss',  h:true,  x:70,  y:-15, st:'snap',     a:'P. Zacha #18',     g:'A. Kolosov #35', ast:'', gt:0, r:false },
      { id:'n11', l:'P1 04:10', o:'saved', h:false, x:-68, y:8,   st:'slap',     a:'T. Zegras #46',    g:'J. Swayman #1',  ast:'', gt:0, r:false },
      { id:'n12', l:'P1 04:37', o:'saved', h:false, x:-67, y:22,  st:'slap',     a:'T. Zegras #46',    g:'J. Swayman #1',  ast:'', gt:0, r:false },
      { id:'n13', l:'P1 04:50', o:'saved', h:false, x:-76, y:14,  st:'snap',     a:'M. Michkov #39',   g:'J. Swayman #1',  ast:'', gt:0, r:false },
      { id:'n14', l:'P1 06:32', o:'saved', h:false, x:-66, y:9,   st:'wrist',    a:'C. Knuble #25',    g:'J. Swayman #1',  ast:'', gt:0, r:false },
      { id:'n15', l:'P1 09:34', o:'saved', h:true,  x:12,  y:-2,  st:'wrist',    a:'D. Pastrnak #88',  g:'A. Kolosov #35', ast:'', gt:0, r:false },
      { id:'n16', l:'P1 09:58', o:'saved', h:false, x:-40, y:-4,  st:'snap',     a:'T. Foerster #71',  g:'J. Swayman #1',  ast:'', gt:0, r:false },
      { id:'n17', l:'P1 12:30', o:'saved', h:false, x:-61, y:29,  st:'snap',     a:'N. Acciari #55',   g:'J. Swayman #1',  ast:'', gt:0, r:false },
    ],
  };

  const sceneScript = `
  const RELAY_BASE = 'https://field-relay-nba.jeffunglesbee.workers.dev';
  const S = 0.3048; // exact NHL ft -> meters (200ft x 85ft -> 60.96m x 25.91m)

  // Procedural Glossy NHL Ice Sheet PBR Texture (scuffed ice roughness + regulation paint)
  function buildIceTex() {
    const W = 2048, H = 1024;
    const cA = document.createElement('canvas'); cA.width=W; cA.height=H; const g = cA.getContext('2d');
    const cN = document.createElement('canvas'); cN.width=W; cN.height=H; const gn = cN.getContext('2d');
    const AW = 216, AH = 100;
    const wx = x => ((x + AW*0.5)/AW)*W, wz = z => ((z + AH*0.5)/AH)*H;
    const sx = W/AW, sz = H/AH;

    g.fillStyle = '#ddebf6'; g.fillRect(0,0,W,H);
    const rand = mulberry32(2026020576);
    // Subtle skate carving streaks & arena sheen variation
    for (let i=0;i<280;i++) {
      const px = rand()*W, py = rand()*H, ln = 25 + rand()*110, ang = (rand()-0.5)*0.4;
      g.strokeStyle = rand() > 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(182,208,230,0.22)';
      g.lineWidth = 1 + rand()*1.6;
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(ang)*ln, py + Math.sin(ang)*ln); g.stroke();
    }
    const drawLines = (ctx, isN) => {
      // Goal lines (±89 ft)
      ctx.fillStyle = isN ? 'rgb(128,128,45)' : '#c81e2c';
      ctx.fillRect(wx(-89)-2, wz(-42.5), 4, 85*sz);
      ctx.fillRect(wx( 89)-2, wz(-42.5), 4, 85*sz);
      // Blue lines (±25 ft)
      ctx.fillStyle = isN ? 'rgb(128,128,45)' : '#1d5ba8';
      ctx.fillRect(wx(-25)-5, wz(-42.5), 10, 85*sz);
      ctx.fillRect(wx( 25)-5, wz(-42.5), 10, 85*sz);
      // Center red line
      ctx.fillStyle = isN ? 'rgb(128,128,45)' : '#c81e2c';
      ctx.fillRect(wx(0)-5, wz(-42.5), 10, 85*sz);
      // Center circle & zone faceoff circles
      ctx.strokeStyle = isN ? 'rgb(128,128,45)' : '#1d5ba8'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(wx(0), wz(0), 15*sx, 15*sz, 0, 0, Math.PI*2); ctx.stroke();
      ctx.fillStyle = isN ? 'rgb(128,128,45)' : '#1d5ba8';
      ctx.beginPath(); ctx.ellipse(wx(0), wz(0), 1.5*sx, 1.5*sz, 0, 0, Math.PI*2); ctx.fill();
      ctx.strokeStyle = isN ? 'rgb(128,128,45)' : '#c81e2c'; ctx.lineWidth = 4;
      for (const cx of [-69, 69]) for (const cz of [-22, 22]) {
        ctx.beginPath(); ctx.ellipse(wx(cx), wz(cz), 15*sx, 15*sz, 0, 0, Math.PI*2); ctx.stroke();
        ctx.fillStyle = isN ? 'rgb(128,128,45)' : '#c81e2c';
        ctx.beginPath(); ctx.ellipse(wx(cx), wz(cz), 1.2*sx, 1.2*sz, 0, 0, Math.PI*2); ctx.fill();
      }
      // Creases (±89 ft, radius 6 ft)
      for (const s of [-1, 1]) {
        ctx.fillStyle = isN ? 'rgb(128,128,28)' : 'rgba(56,162,235,0.62)';
        ctx.strokeStyle = isN ? 'rgb(128,128,28)' : '#c81e2c'; ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(wx(s*89), wz(0), 6*sx, 6*sz, 0, s<0?-Math.PI/2:Math.PI/2, s<0?Math.PI/2:Math.PI*1.5);
        ctx.fill(); ctx.stroke();
      }
      // Outer boards border
      ctx.strokeStyle = isN ? 'rgb(128,128,45)' : '#0f172a'; ctx.lineWidth = 6;
      ctx.strokeRect(wx(-100), wz(-42.5), 200*sx, 85*sz);
    };
    drawLines(g, false);
    const iN = gn.createImageData(W,H), dN = iN.data;
    for (let y=0;y<H;y++) for (let x=0;x<W;x++) {
      const k = (y*W+x)*4;
      const scuff = Math.sin(x*0.09 + y*0.04)*10 + (rand()-0.5)*14;
      dN[k]   = Math.max(0, Math.min(255, 128 + scuff));
      dN[k+1] = Math.max(0, Math.min(255, 128 + Math.cos(y*0.08 - x*0.03)*10 + (rand()-0.5)*14));
      dN[k+2] = 0;
      dN[k+3] = Math.floor(24 + rand()*26); // glassy glossy ice!
    }
    gn.putImageData(iN, 0, 0);
    return { a: makeTextureFromCanvas(cA), n: makeTextureFromCanvas(cN) };
  }

  function buildLedTex(text) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = '#090d16'; g.fillRect(0,0,1024,96);
    g.fillStyle = '#f5b814'; g.fillRect(0,0,1024,7); g.fillRect(0,89,1024,7);
    g.fillStyle = '#f8fafc'; g.font = 'bold 34px system-ui, sans-serif'; g.textAlign='center'; g.textBaseline='middle';
    g.fillText(text, 512, 48);
    return makeTextureFromCanvas(c, true);
  }

  const iceTex = buildIceTex();
  let ledTex = buildLedTex('TD GARDEN  ·  PHI 4–1 BOS  ·  RELAY /nhl/* LIVE');
  const rinkMesh = makePlane(216*S, 100*S);
  const boxMesh = makeBox(1,1,1);
  const ledBox = makeBox(1,1,1, 3, 1);
  const postMesh = makeCylinder(0.045, 0.045, 1, 10);
  const discMesh = makeCylinder(0.8, 0.8, 0.03, 20);
  const puckMesh = makeCylinder(0.10, 0.10, 0.045, 16);
  const stickShaft = makeCylinder(0.018, 0.018, 1.38, 8);
  const stickBlade = makeBox(0.03, 0.08, 0.28);

  const TOWERS = [[-22, 22, -16], [22, 22, -16], [-22, 22, 16], [22, 22, 16]];
  const staticList = [
    { mesh: rinkMesh, texA: iceTex.a, texN: iceTex.n, rough: 0.18, matType: 1 },
  ];
  const ledObj = { mesh: ledBox, m: M4.trs(M4.create(), 0, 1.15, -43.2*S, 0,0,0, 198*S, 0.9, 0.25), texA: ledTex, albedo:[1,1,1], emissive:[0.05,0.08,0.16], rough:0.25, matType:2 };
  for (const s of [-1, 1]) {
    // Dasher boards + LED ribbon + Arena Crowd Bowl (far side + both ends unobstructed!)
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 0.54, s*42.6*S, 0,0,0, 200*S, 1.08, 0.24), albedo: [0.94,0.96,0.98], rough: 0.30 });
    if (s < 0) {
      staticList.push(ledObj);
      staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 6.2, s*56*S, s*0.44, 0, 0, 206*S, 11.5, 2.0), albedo:[0.09,0.12,0.18], rough:0.85, matType:4, crowdColA:[0.96,0.74,0.12], crowdColB:[0.10,0.11,0.14], crowdGrid:[140, 22] });
      staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 13.8, s*66*S, s*0.48, 0, 0, 206*S, 9.5, 2.0), albedo:[0.07,0.10,0.16], rough:0.85, matType:4, crowdColA:[0.96,0.74,0.12], crowdColB:[0.92,0.94,0.98], crowdGrid:[140, 18] });
    }
    const ry = s * Math.PI * 0.5;
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), s*100.2*S, 0.54, 0, 0, ry, 0, 85*S, 1.08, 0.24), albedo: [0.94,0.96,0.98], rough: 0.30 });
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), s*114*S, 6.5, 0, 0.44, ry, 0, 96*S, 12.5, 2.0), albedo:[0.09,0.12,0.18], rough:0.85, matType:4, crowdColA: s>0?[0.96,0.74,0.12]:[0.94,0.36,0.10], crowdColB:[0.10,0.11,0.14], crowdGrid:[96, 22] });

    // Regulation NHL Red Goal Frame (6ft wide x 4ft high) + Net
    const gx = s * 89 * S;
    staticList.push({ mesh: postMesh, m: M4.trs(M4.create(), gx, 0.61, -0.914, 0,0,0, 1, 1.22, 1), albedo:[0.88,0.10,0.14], rough:0.25, metal:0.45, castShadow:true });
    staticList.push({ mesh: postMesh, m: M4.trs(M4.create(), gx, 0.61,  0.914, 0,0,0, 1, 1.22, 1), albedo:[0.88,0.10,0.14], rough:0.25, metal:0.45, castShadow:true });
    staticList.push({ mesh: postMesh, m: M4.trs(M4.create(), gx, 1.22,  0.000, Math.PI/2,0,0, 1, 1.88, 1), albedo:[0.88,0.10,0.14], rough:0.25, metal:0.45, castShadow:true });
    staticList.push({ mesh: boxMesh,  m: M4.trs(M4.create(), gx + s*0.52, 0.61, 0, 0,0,0, 1.04, 1.22, 1.83), albedo:[0.90,0.94,0.98], rough:0.7, matType:3, doubleSided:true });
  }
  const glassPanels = [
    { mesh: boxMesh, m: M4.trs(M4.create(), 0, 1.75, -42.6*S, 0,0,0, 200*S, 1.38, 0.06), albedo:[0.72,0.88,1.0], rough:0.08, alpha:0.16 },
  ];
  for (const [tx, ty, tz] of TOWERS) {
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), tx, ty, tz, 0.45, Math.atan2(-tx,-tz), 0, 3.8, 1.4, 0.5), albedo:[1,1,1], emissive:[6.2,6.6,7.4], rough:0.2 });
  }

  const BOS_KIT = { jersey:[0.96,0.74,0.10], accent:[0.08,0.09,0.12], pants:[0.08,0.09,0.12], socks:[0.96,0.74,0.10], shoe:[0.10,0.12,0.16], helmetCol:[0.09,0.10,0.12], longPants:true };
  const PHI_KIT = { jersey:[0.94,0.36,0.10], accent:[0.08,0.09,0.12], pants:[0.08,0.09,0.12], socks:[0.94,0.36,0.10], shoe:[0.10,0.12,0.16], helmetCol:[0.96,0.96,0.98], longPants:true };
  const BOS_GK  = { jersey:[0.95,0.96,0.98], accent:[0.96,0.74,0.10], pants:[0.10,0.11,0.14], socks:[0.95,0.96,0.98], shoe:[0.95,0.96,0.98], helmetCol:[0.96,0.74,0.10], longPants:true, chestPad:true };
  const PHI_GK  = { jersey:[0.14,0.16,0.20], accent:[0.94,0.36,0.10], pants:[0.95,0.96,0.98], socks:[0.95,0.96,0.98], shoe:[0.95,0.96,0.98], helmetCol:[0.94,0.36,0.10], longPants:true, chestPad:true };

  function evalArc(ev, u) {
    const sx = ev.x * S, sz = ev.y * S;
    const gx = (ev.x >= 0 ? 89 : -89) * S;
    const gz = ev.o === 'miss' ? (ev.y >= 0 ? 1.55 : -1.55) : Math.max(-0.75, Math.min(0.75, ev.y * 0.04));
    const endY = ev.o === 'goal' ? 0.58 : (ev.o === 'miss' ? 1.48 : 0.65);
    const x = sx + (gx - sx) * u;
    const z = sz + (gz - sz) * u;
    const y = (1-u)*(1-u)*0.05 + 2*(1-u)*u*(ev.st==='slap'?0.95:0.75) + u*u*endY;
    return [x, y, z];
  }
  const COL = { goal:[1.0,0.84,0.16], saved:[0.20,0.82,1.0], miss:[0.96,0.34,0.48] };

  function compileShot(ev) {
    const pts = []; for (let i=0;i<=26;i++) pts.push(evalArc(ev, i/26));
    const col = COL[ev.o] || COL.saved;
    const sx = ev.x * S, sz = ev.y * S;
    const flip = ev.x < 0 ? -1 : 1;
    const ptsNorm = pts.map(p => [p[0]*flip, p[1], p[2]*flip]);
    return { ev, from:[sx,sz], fromNorm:[sx*flip, sz*flip], to:[ (ev.x>=0?89:-89)*S, ev.y*0.04 ], tube: makeTube(pts, ev.o==='goal'?0.14:0.075, 7), tubeNorm: makeTube(ptsNorm, ev.o==='goal'?0.14:0.075, 7), col };
  }

  let currentMeta = DATA.meta;
  let shotObjs = DATA.shots.map(compileShot);
  const st = { mode:'story', idx:0, t:0, phase:0, prevShot:null, switchAge:10, lastFlip:false, source:'relay', status:'SNAPSHOT · PHI 4–1 BOS', pollCount:0, shiftCount:null, wsState:'off', ws:null, live:true, timer:null, sprites:new Map(), spriteRev:0, rosterById:{}, homeId:null };
  ui.camMode = 'zone';
  const NHL_COL = { BOS:'#f5b814', PHI:'#f05a1e', TBL:'#002868', FLA:'#c8102e', NYR:'#0038a8', NYI:'#f47d30', TOR:'#00205b', MTL:'#af1e2d', CAR:'#cc0000', NJD:'#ce1126', PIT:'#fcb514', WSH:'#c8102e', DET:'#ce1126', BUF:'#003087', LAK:'#a2aaad', VGK:'#b4975a', SJS:'#006d75', CGY:'#d2001c', VAN:'#00205b', WPG:'#041e42', MIN:'#154734', NSH:'#ffb81c', CBJ:'#002654', UTA:'#69b3e7', EDM:'#ff4c00', COL:'#6f263d', DAL:'#006847', CHI:'#cf0a2c', STL:'#002f87', OTT:'#c52032', ANA:'#f47a38', SEA:'#99d9d9' };
  const teamCss = (abbr, fb) => NHL_COL[abbr] || fb || '#94a3b8';
  const hexRgb = (hex, fb) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return fb || [0.6, 0.65, 0.72];
    const n = parseInt(m[1], 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  };
  const makeKit = (abbr, fb, isGk, lightHelmet) => {
    const c = hexRgb(teamCss(abbr, fb), fb ? hexRgb(fb) : [0.22, 0.52, 0.88]);
    if (isGk) return { jersey: lightHelmet ? [0.95,0.96,0.98] : [0.14,0.16,0.20], accent: c, pants:[0.10,0.11,0.14], socks:[0.95,0.96,0.98], shoe:[0.95,0.96,0.98], helmetCol:c, longPants:true, chestPad:true };
    return { jersey: c, accent:[0.08,0.09,0.12], pants:[0.08,0.09,0.12], socks:c, shoe:[0.10,0.12,0.16], helmetCol: lightHelmet ? [0.95,0.96,0.98] : [0.09,0.10,0.12], longPants:true };
  };
  function spriteProxyUrl(raw) {
    if (!raw) return null;
    try {
      const p = raw.startsWith('http') ? new URL(raw).pathname : (raw.startsWith('/') ? raw : '/' + raw);
      if (!/^\\/sprites\\/\\d{8}\\/\\d{10}\\/ev\\d+\\.json$/.test(p)) return null;
      return RELAY_BASE + '/nhl-sprites' + p;
    } catch (_) { return null; }
  }
  function countReadySprites(pool) {
    let n = 0;
    for (const s of (pool || [])) {
      const u = s.ev && s.ev.spriteUrl;
      if (u && st.sprites.get(u)?.state === 'ready') n++;
    }
    return n;
  }

  function getPool() {
    if (st.mode === 'goals') { const g = shotObjs.filter(s=>s.ev.o==='goal'); return g.length ? g : shotObjs; }
    return shotObjs;
  }

  function updateBadges() {
    const sb = document.querySelector('.score-bug');
    const aCol = teamCss(currentMeta.away.abbr, currentMeta.away.color);
    const hCol = teamCss(currentMeta.home.abbr, currentMeta.home.color);
    if (sb) sb.innerHTML = '<span class="swatch" style="background:'+aCol+'"></span><strong>' + currentMeta.away.abbr + ' ' + currentMeta.away.score + '–' + currentMeta.home.score + ' ' + currentMeta.home.abbr + '</strong><span class="swatch" style="background:'+hCol+'"></span><span class="muted">' + currentMeta.clock + '</span>';
    const prov = document.querySelector('.prov-strip');
    if (prov) {
      const wsTag = st.source==='ws' ? (' · WS ' + st.wsState.toUpperCase()) : '';
      const shTag = st.shiftCount !== null ? (' · SHIFTS ' + st.shiftCount) : '';
      const b1 = st.source === 'direct'
        ? '<span class="p-badge p-proc">DIRECT api-web.nhle.com (CORS TEST)</span>'
        : '<span class="p-badge p-meas">RELAY /nhl/* ' + currentMeta.gameId + wsTag + shTag + '</span>';
      prov.innerHTML = b1 + '<span class="p-badge p-inf">16-BONE SKINNED SKATERS + GOALIE</span><span class="p-badge p-proc">' + st.status + '</span>';
    }
    const lb = document.getElementById('btnLive');
    if (lb) { lb.textContent = st.live ? 'LIVE: ON' : 'REPLAY'; lb.classList.toggle('is-active', st.live); }
    window.__FIELD_CTX?.setGameId('nhl:' + currentMeta.gameId);
  }

  function closeWs() { if (st.ws) { try { st.ws.close(); } catch (_) {} st.ws = null; } st.wsState = 'off'; }
  function syncWs() {
    closeWs();
    if (!st.live || st.source !== 'ws') return;
    try {
      const ws = new WebSocket(RELAY_BASE.replace(/^http/,'ws') + '/ws/game/nhl/' + encodeURIComponent(currentMeta.gameId));
      st.ws = ws; st.wsState = 'connecting'; updateBadges();
      ws.onopen = () => { st.wsState = 'open'; try { ws.send(JSON.stringify({ type:'hello', gameId:currentMeta.gameId, sport:'nhl' })); } catch (_) {} updateBadges(); };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === 'facts') {
            if (Number.isFinite(msg.homeScore)) currentMeta.home.score = msg.homeScore;
            if (Number.isFinite(msg.awayScore)) currentMeta.away.score = msg.awayScore;
            if (msg.clock) currentMeta.clock = msg.clock;
            st.wsState = 'live'; updateBadges(); pollRelay();
          }
        } catch (_) {}
      };
      ws.onerror = () => { st.wsState = 'err'; updateBadges(); };
      ws.onclose = () => { if (st.ws === ws) { st.ws = null; if (st.wsState !== 'err') st.wsState = 'closed'; updateBadges(); } };
    } catch (_) { st.wsState = 'err'; updateBadges(); }
  }

  function todayEt() {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York',
        year: 'numeric', month: '2-digit', day: '2-digit',
      }).formatToParts(new Date());
      const get = (t) => parts.find(p => p.type === t)?.value || '';
      return get('year') + '-' + get('month') + '-' + get('day');
    } catch (_) {
      return new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10);
    }
  }

  async function fetchScoreboard(dateOverride) {
    const selDate = document.getElementById('selDate');
    const urlDate = new URLSearchParams(location.search).get('date');
    const chosen = (dateOverride && /^\\d{4}-\\d{2}-\\d{2}$/.test(dateOverride))
      ? dateOverride
      : ((selDate && /^\\d{4}-\\d{2}-\\d{2}$/.test(selDate.value))
          ? selDate.value
          : ((urlDate && /^\\d{4}-\\d{2}-\\d{2}$/.test(urlDate)) ? urlDate : todayEt()));
    if (selDate) selDate.value = chosen;
    try {
      const r = await fetch(RELAY_BASE + '/nhl/v1/score/' + chosen, { cache:'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      const gs = (d.games || []).map(g => ({
        id: String(g.id),
        label: (g.awayTeam?.abbrev||'AWY') + ' ' + (g.awayTeam?.score??'-') + '–' + (g.homeTeam?.score??'-') + ' ' + (g.homeTeam?.abbrev||'HOM') + ' (' + (g.gameState||'') + ')',
      }));
      const sel = document.getElementById('selGame');
      if (sel) {
        const keep = '<option value="2026020576">Snapshot: PHI 4–1 BOS (2026020576)</option>';
        if (gs.length) {
          sel.innerHTML = keep + gs.map(x => '<option value="'+x.id+'">'+x.label+'</option>').join('');
          if (gs.some(x => x.id === currentMeta.gameId)) sel.value = currentMeta.gameId;
        } else {
          sel.innerHTML = keep + '<option value="" disabled>No games on ' + chosen + ' (ET)</option>';
        }
      }
    } catch (_) {
      const sel = document.getElementById('selGame');
      if (sel && sel.options.length <= 1) sel.innerHTML = '<option value="2026020576">Offline: PHI 4–1 BOS (2026020576)</option>';
    }
  }

  async function fetchShiftCharts(gameId) {
    try {
      const r = await fetch(RELAY_BASE + '/nhl-stats/shiftcharts?cayenneExp=gameId=' + encodeURIComponent(gameId), { cache:'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      st.shiftCount = Array.isArray(d.data) ? d.data.length : 0;
    } catch (_) { st.shiftCount = null; }
  }

  async function fetchOneSprite(url) {
    const prev = st.sprites.get(url);
    if (prev && (prev.state === 'ready' || prev.state === 'loading')) return;
    if (prev && prev.state === 'pending' && Date.now() < (prev.nextTryAt || 0)) return;
    st.sprites.set(url, { state: 'loading', tries: (prev?.tries || 0) + 1 });
    try {
      const r = await fetch(url, { cache: 'default' });
      if (r.status === 404) {
        st.sprites.set(url, { state: 'pending', tries: (prev?.tries || 0) + 1, nextTryAt: Date.now() + 15000 });
        return;
      }
      if (!r.ok) {
        st.sprites.set(url, { state: 'err', status: r.status, nextTryAt: Date.now() + 30000 });
        return;
      }
      const raw = await r.json();
      if (!Array.isArray(raw) || raw.length < 2) {
        st.sprites.set(url, { state: 'err', status: 'empty' });
        return;
      }
      const frames = [];
      const trailPts = [];
      for (let i = 0; i < raw.length; i++) {
        const fr = raw[i];
        const oi = fr && fr.onIce;
        if (!oi) continue;
        const pk = oi['1'] || oi[1];
        const puckFt = pk && Number.isFinite(+pk.x) && Number.isFinite(+pk.y)
          ? [(+pk.x - 1200) / 12, (510 - +pk.y) / 12]
          : null;
        if (puckFt && (i === 0 || i === raw.length - 1 || i % 2 === 0)) {
          trailPts.push([puckFt[0] * S, 0.10, puckFt[1] * S]);
        }
        const actors = {};
        for (const k of Object.keys(oi)) {
          if (k === '1') continue;
          const a = oi[k];
          if (!a || !Number.isFinite(+a.x) || !Number.isFinite(+a.y)) continue;
          const info = st.rosterById[a.playerId] || null;
          actors[k] = {
            x: (+a.x - 1200) / 12,
            y: (510 - +a.y) / 12,
            h: (a.teamId != null && st.homeId != null) ? (a.teamId === st.homeId) : Boolean(info?.isHome),
            g: info?.pos === 'G',
            num: a.sweaterNumber || info?.num || '',
            last: info?.last || '',
          };
        }
        frames.push({ t: (+fr.timeStamp || i) / 10, puck: puckFt, actors });
      }
      const trailTube = trailPts.length >= 2 ? makeTube(trailPts, 0.085, 6) : null;
      st.sprites.set(url, { state: 'ready', frames, trailTube, frameCount: frames.length });
      st.spriteRev++;
      st.ggSig = '';
    } catch (_) {
      st.sprites.set(url, { state: 'pending', tries: (prev?.tries || 0) + 1, nextTryAt: Date.now() + 20000 });
    }
  }

  function fetchSpritesForGoals(shots) {
    const urls = [...new Set(shots.map(s => s.spriteUrl).filter(Boolean))];
    let i = 0;
    const worker = async () => {
      while (i < urls.length) {
        const u = urls[i++];
        await fetchOneSprite(u);
      }
    };
    const n = Math.min(4, urls.length);
    for (let k = 0; k < n; k++) worker();
  }

  async function pollRelay() {
    if (st.source === 'direct') {
      try {
        const r = await fetch('https://api-web.nhle.com/v1/gamecenter/' + encodeURIComponent(currentMeta.gameId) + '/play-by-play', { cache:'no-store' });
        st.status = r.ok ? 'DIRECT 200 OK' : 'DIRECT HTTP ' + r.status;
      } catch (e) {
        st.status = 'DIRECT CORS BLOCKED (' + (e?.message||'ERR') + ') → SNAPSHOT';
      }
      updateBadges();
      return;
    }
    try {
      const url = RELAY_BASE + '/nhl/v1/gamecenter/' + encodeURIComponent(currentMeta.gameId) + '/play-by-play';
      const [r] = await Promise.all([fetch(url, { cache:'no-store' }), fetchShiftCharts(currentMeta.gameId)]);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      const rm = {};
      const rInfo = {};
      const hid = d.homeTeam?.id;
      st.homeId = hid ?? null;
      for (const p of (d.rosterSpots||[])) {
        const last = p.lastName?.default || '';
        const num = p.sweaterNumber ?? '';
        rm[p.playerId] = (p.firstName?.default?.[0]||'') + '. ' + last + (num ? ' #'+num : '');
        rInfo[p.playerId] = { last, num, pos: p.positionCode || '', isHome: p.teamId === hid };
      }
      st.rosterById = rInfo;
      const mapped = (d.plays||[]).filter(p=>['goal','shot-on-goal','missed-shot'].includes(p.typeDescKey) && Number.isFinite(p.details?.xCoord) && Number.isFinite(p.details?.yCoord)).map((p,i)=>{
        const dt = p.details;
        const as = [dt.assist1PlayerId, dt.assist2PlayerId].filter(Boolean).map(id=>rm[id]).filter(Boolean);
        return {
          id: 'live'+(p.eventId ?? i), l:'P'+p.periodDescriptor.number+' '+p.timeInPeriod,
          o: p.typeDescKey==='goal'?'goal':p.typeDescKey==='shot-on-goal'?'saved':'miss',
          h: dt.eventOwnerTeamId===hid, x:+dt.xCoord, y:+dt.yCoord,
          st: dt.shotType||'wrist',
          a: rm[dt.scoringPlayerId||dt.shootingPlayerId]||'Skater',
          g: dt.goalieInNetId ? (rm[dt.goalieInNetId]||'GK') : (p.typeDescKey==='goal'?'Empty Net':'GK'),
          ast: as.join(', '),
          gt: dt.scoringPlayerTotal || 0,
          r: Boolean(p.pptReplayUrl),
          spriteUrl: spriteProxyUrl(p.pptReplayUrl),
        };
      });
      if (mapped.length) {
        currentMeta = {
          ...currentMeta,
          venue: d.venue?.default || currentMeta.venue,
          home:{ abbr:d.homeTeam?.abbrev||currentMeta.home.abbr, name:d.homeTeam?.abbrev||'', score:d.homeTeam?.score??currentMeta.home.score },
          away:{ abbr:d.awayTeam?.abbrev||currentMeta.away.abbr, name:d.awayTeam?.abbrev||'', score:d.awayTeam?.score??currentMeta.away.score },
          clock: d.gameState || 'LIVE',
        };
        const oldLed = ledObj.texA;
        ledTex = buildLedTex((currentMeta.venue||'ARENA').toUpperCase() + '  ·  ' + currentMeta.away.abbr + ' ' + currentMeta.away.score + '–' + currentMeta.home.score + ' ' + currentMeta.home.abbr + '  ·  ' + currentMeta.clock);
        ledObj.texA = ledTex;
        if (oldLed) gl.deleteTexture(oldLed);
        shotObjs = mapped.map(compileShot);
        fetchSpritesForGoals(mapped);
        st.pollCount++;
        st.status = 'LIVE RELAY 200 · POLL #' + st.pollCount;
      }
    } catch (_) {
      st.status = 'SNAPSHOT (RELAY UNREACHABLE)';
    }
    updateBadges();
  }

  function schedulePoll() {
    if (st.timer) { clearTimeout(st.timer); st.timer = null; }
    if (!st.live) return;
    st.timer = setTimeout(async () => { await pollRelay(); schedulePoll(); }, 12000);
  }

  document.getElementById('selSource').addEventListener('change', e => {
    st.source = e.target.value;
    syncWs();
    pollRelay();
  });
  document.getElementById('selDate')?.addEventListener('change', e => {
    fetchScoreboard(e.target.value);
  });
  document.getElementById('selGame').addEventListener('change', e => {
    if (!e.target.value) return;
    currentMeta.gameId = e.target.value;
    st.shiftCount = null;
    syncWs();
    pollRelay();
  });
  document.getElementById('btnLive').addEventListener('click', () => {
    st.live = !st.live;
    if (st.live) { syncWs(); pollRelay(); schedulePoll(); }
    else { closeWs(); if (st.timer) { clearTimeout(st.timer); st.timer = null; } }
    updateBadges();
  });
  document.getElementById('btnPoll').addEventListener('click', pollRelay);
  document.querySelectorAll('.mode-btn').forEach(b => b.addEventListener('click', () => {
    st.mode = b.dataset.mode; st.idx = 0; st.t = 0; ui.camSnap = true;
    document.querySelectorAll('.mode-btn').forEach(x => x.classList.toggle('is-active', x === b));
  }));
  scrubber.addEventListener('input', () => {
    const pool = getPool();
    st.idx = Math.min(pool.length-1, Math.floor((parseFloat(scrubber.value)/1000)*pool.length));
    st.t = 0;
  });

  function updateCam(ev, dt) {
    const damp = 1 - Math.exp(-3.8 * Math.max(dt, 0.016));
    const s = (st.mode === 'all') ? 1 : (ev.x >= 0 ? 1 : -1);
    let eye, ctr, fov;
    if (ui.camMode === 'zone') {
      eye = [s * 8.5, 4.2, 16.5];
      ctr = [s * 22.5, 1.0, st.mode==='all'?0:ev.y*S*0.4];
      fov = 34;
    } else if (ui.camMode === 'goalie') {
      eye = [s * 29.8, 1.85, 3.2 * s];
      ctr = [s * 16.0, 1.0, 0.0];
      fov = 40;
    } else if (ui.camMode === 'broadcast') {
      eye = [0, 17.5, 34.0];
      ctr = [s * 6.0, 0.6, 0];
      fov = 38;
    } else if (ui.camMode === 'top') {
      eye = [0, 48.0, 6.0];
      ctr = [0, 0, 0];
      fov = 42;
    } else {
      const cy = Math.cos(ui.orbitPitch);
      eye = [ui.orbitTarget[0]+Math.sin(ui.orbitYaw)*cy*ui.orbitDist, Math.max(1, ui.orbitTarget[1]+Math.sin(ui.orbitPitch)*ui.orbitDist), ui.orbitTarget[2]+Math.cos(ui.orbitYaw)*cy*ui.orbitDist];
      ctr = ui.orbitTarget; fov = 36;
    }
    const k = (ui.camMode === 'orbit' || ui.camSnap) ? 1 : damp;
    ui.camSnap = false;
    for (let i=0;i<3;i++) { ui.camEye[i]+=(eye[i]-ui.camEye[i])*k; ui.camCtr[i]+=(ctr[i]-ui.camCtr[i])*k; }
    ui.camFov += (fov - ui.camFov) * k;
  }

  let lastNow = performance.now(), fpsA = 0, fpsC = 0;
  window.__FIELD_PBR = {
    getState: () => ({ sport:'nhl_live_relay', source:st.source, mode:st.mode, idx:st.idx, shots:shotObjs.length, camMode:ui.camMode }),
    getSpriteStats: () => ({ ready: countReadySprites(shotObjs), cached: st.sprites.size, rev: st.spriteRev }),
    setRenderMode, setCam: setCamBtn,
    setSource: (src) => { st.source = src; document.getElementById('selSource').value = src; updateBadges(); },
    setMode: (m) => { st.mode = m; st.idx = 0; ui.camSnap = true; document.querySelectorAll('.mode-btn').forEach(x=>x.classList.toggle('is-active', x.dataset.mode===m)); },
    selectShot: (i) => { st.idx = i; st.t = 0.55; },
  };

  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now-lastNow)/1000)); lastNow = now;
    fpsA += dt; fpsC++;
    if (fpsA >= 0.5) { fpsBadge.textContent = Math.round(fpsC/fpsA) + ' fps · GL2'; fpsA=0; fpsC=0; }

    const pool = getPool();
    if (st.idx >= pool.length) st.idx = 0;
    const cur = pool[st.idx];
    const activeSpr = (st.mode !== 'all' && cur?.ev?.spriteUrl) ? st.sprites.get(cur.ev.spriteUrl) : null;
    const is10hz = Boolean(activeSpr && activeSpr.state === 'ready' && activeSpr.frames.length >= 2);
    const dur = is10hz ? 6.2 : 3.2;
    if (ui.playing) {
      st.t += dt; st.phase += dt; st.switchAge += dt;
      if (st.t >= dur) {
        const prev = pool[st.idx] || null;
        st.prevShot = prev;
        st.idx = (st.idx + 1) % pool.length;
        st.t = 0; st.switchAge = 0;
        st.lastFlip = Boolean(prev && (prev.ev.x >= 0) !== (pool[st.idx].ev.x >= 0));
      }
      scrubber.value = Math.round(((st.idx + st.t/dur)/Math.max(1, pool.length))*1000);
    }

    const opaque = [...staticList];
    const trans = [...glassPanels];
    const labels = [];
    const enterT = easeOutCubic(st.t / 0.42);
    const exitT = st.t > dur - 0.50 ? 1 - easeInOutCubic((st.t - (dur - 0.50)) / 0.50) : 1;
    const vis = Math.min(enterT, Math.max(0.24, exitT));
    const u = clamp01((st.t - 0.18) / (is10hz ? (dur - 0.6) : 1.45));
    let puck = evalArc(cur.ev, u);

    if (st.mode === 'all') {
      pushPbrPlayer(opaque, { ...BOS_GK, x: 26.2, y:0, z:0, yaw:-Math.PI*0.5, crouch:0.26, leanX:0.24, armLX:0.65, armLZ:0.42, armRX:0.65, armRZ:-0.42, skin:[0.80,0.62,0.48] });
      for (const sh of shotObjs) {
        trans.push({ mesh:sh.tubeNorm, albedo:sh.col, emissive:sh.col.map(v=>v*1.4), rough:0.2, alpha:0.68, additive:true });
        opaque.push({ mesh:discMesh, m:M4.trs(M4.create(), sh.fromNorm[0], 0.03, sh.fromNorm[1], 0,0,0, sh.ev.o==='goal'?0.8:0.45, 1, sh.ev.o==='goal'?0.8:0.45), albedo:sh.col, emissive:sh.col.map(v=>v*0.9), rough:0.2 });
        if (sh.ev.o === 'goal') labels.push({ x:sh.fromNorm[0], y:2.0, z:sh.fromNorm[1], text:sh.ev.l+' '+sh.ev.a+' · GOAL'+(sh.ev.r?' (PPT)':''), cls:'gold' });
      }
      calloutPill.innerHTML = '<strong>All ' + shotObjs.length + ' NHL Shots (Normalized)</strong><span class="muted"> · ' + currentMeta.away.abbr + ' ' + currentMeta.away.score + '–' + currentMeta.home.score + ' ' + currentMeta.home.abbr + '</span>';
      hudPrimary.textContent = currentMeta.away.abbr + ' ' + currentMeta.away.score + '–' + currentMeta.home.score + ' ' + currentMeta.home.abbr + ' · ALL ' + shotObjs.length + ' OFFICIAL api-web.nhle.com SHOTS (VIA RELAY /nhl/*)';
      hudSecondary.textContent = 'Gold: Goal (pptReplayUrl flagged) · Cyan: Saved · Rose: Missed · Exact 200×85ft rink coords';
      bannerTop.style.opacity = '0';
      setPlayTransition(0, 0, '', '', '', 0);
    } else if (is10hz) {
      const frs = activeSpr.frames;
      const fPos = u * (frs.length - 1);
      const i0 = Math.floor(fPos);
      const i1 = Math.min(frs.length - 1, i0 + 1);
      const ft = fPos - i0;
      const f0 = frs[i0], f1 = frs[i1];
      if (f0.puck) {
        const p1 = f1.puck || f0.puck;
        puck = [(f0.puck[0] + (p1[0] - f0.puck[0]) * ft) * S, 0.08, (f0.puck[1] + (p1[1] - f0.puck[1]) * ft) * S];
      }
      const homeKit = currentMeta.home.abbr === 'BOS' ? BOS_KIT : (currentMeta.home.abbr === 'PHI' ? PHI_KIT : makeKit(currentMeta.home.abbr, currentMeta.home.color, false, false));
      const awayKit = currentMeta.away.abbr === 'PHI' ? PHI_KIT : (currentMeta.away.abbr === 'BOS' ? BOS_KIT : makeKit(currentMeta.away.abbr, currentMeta.away.color, false, true));
      const homeGk  = currentMeta.home.abbr === 'BOS' ? BOS_GK  : (currentMeta.home.abbr === 'PHI' ? PHI_GK  : makeKit(currentMeta.home.abbr, currentMeta.home.color, true, true));
      const awayGk  = currentMeta.away.abbr === 'PHI' ? PHI_GK  : (currentMeta.away.abbr === 'BOS' ? BOS_GK  : makeKit(currentMeta.away.abbr, currentMeta.away.color, true, false));
      let idxA = 0;
      for (const k of Object.keys(f0.actors)) {
        const a0 = f0.actors[k];
        const a1 = f1.actors[k] || a0;
        const x = (a0.x + (a1.x - a0.x) * ft) * S;
        const z = (a0.y + (a1.y - a0.y) * ft) * S;
        const dx = (a1.x - a0.x) * S;
        const dz = (a1.y - a0.y) * S;
        const spd = Math.hypot(dx, dz) / 0.1;
        const yaw = spd > 0.35 ? Math.atan2(dx, dz) : Math.atan2(puck[0] - x, puck[2] - z);
        const kit = a0.g ? (a0.h ? homeGk : awayGk) : (a0.h ? homeKit : awayKit);
        const strideAmp = a0.g ? 0.08 : Math.min(0.48, spd * 0.06);
        const sp = Math.sin(st.phase * (4.5 + Math.min(5, spd * 0.6)) + idxA * 1.3) * strideAmp;
        pushPbrPlayer(opaque, {
          ...kit, x, y: 0, z, yaw,
          crouch: a0.g ? 0.38 : 0.22, leanX: a0.g ? 0.26 : Math.min(0.32, 0.14 + spd * 0.02),
          legL: sp, legR: -sp, kneeL: a0.g ? 0.55 : 0.38, kneeR: a0.g ? 0.55 : 0.38,
          armLX: a0.g ? 0.78 : (0.45 - sp), armLZ: a0.g ? 0.48 : 0.26,
          armRX: a0.g ? 0.78 : (0.45 + sp), armRZ: a0.g ? -0.48 : -0.26,
          skin: [0.80, 0.61, 0.48],
        });
        if (!a0.g && a0.last && cur.ev.a && cur.ev.a.includes(a0.last)) {
          labels.push({ x, y: 2.28, z, text: cur.ev.l + ' ' + cur.ev.a + ' · 10 Hz', cls: 'gold' });
        } else if (a0.g && a0.h !== cur.ev.h) {
          labels.push({ x, y: 2.2, z, text: cur.ev.g || (a0.last ? a0.last + ' #' + a0.num : 'GK'), cls: 'cyan' });
        }
        idxA++;
      }
      const ggP = window.__FIELD_GG ? window.__FIELD_GG.getPrefs() : { trail: true, pressure: false };
      if (ggP.pressure) {
        const upTo = Math.min(pool.length - 1, st.idx);
        for (let pi = 0; pi <= upTo; pi++) {
          const ps = pool[pi];
          const isSlot = Math.abs(ps.ev.x) >= 60 && Math.abs(ps.ev.y) <= 18;
          const pCol = ps.ev.h ? [0.90, 0.58, 0.04] : [0.90, 0.25, 0.06];
          const pRad = isSlot ? 3.0 : 1.9;
          trans.push({ mesh:discMesh, m:M4.trs(M4.create(), ps.from[0], 0.025, ps.from[1], 0,0,0, pRad, 1, pRad), albedo:pCol, emissive:pCol.map(v=>v*0.18), rough:0.6, alpha:isSlot?0.30:0.16, additive:false });
        }
      }
      if (ggP.trail && activeSpr.trailTube) {
        trans.push({ mesh: activeSpr.trailTube, albedo: [0.20, 0.92, 0.65], emissive: [0.24, 1.35, 0.90], rough: 0.2, alpha: 0.78 * vis, additive: true });
      }
      opaque.push({ mesh:discMesh, m:M4.trs(M4.create(), puck[0], 0.03, puck[2], 0,0,0, 0.55,1,0.55), albedo:[0.20,0.92,0.65], emissive:[0.18,0.85,0.58], rough:0.2 });
      opaque.push({ mesh:puckMesh, m:M4.trs(M4.create(), puck[0], puck[1], puck[2], 0,0,0, 1.35,1.35,1.35), albedo:[0.06,0.06,0.08], emissive:[0.20,0.92,0.65], rough:0.2, castShadow:true });
      const astTxt = cur.ev.ast ? (' · Ast: ' + cur.ev.ast) : '';
      const gtTxt = cur.ev.gt ? (' (' + cur.ev.gt + 'G)') : '';
      calloutPill.innerHTML = '<strong>' + cur.ev.l + ' · ' + cur.ev.a + gtTxt + '</strong><span class="muted"> · 10 Hz MEASURED (' + activeSpr.frameCount + 'fr)' + astTxt + '</span>';
      hudPrimary.textContent = cur.ev.l + ' · ' + currentMeta.away.abbr + ' ' + currentMeta.away.score + '–' + currentMeta.home.score + ' ' + currentMeta.home.abbr + ' · ' + currentMeta.venue + ' · Shot ' + (st.idx+1) + '/' + pool.length;
      hudSecondary.textContent = '10 Hz MEASURED (' + activeSpr.frameCount + ' frames via /nhl-sprites/*) · GOAL vs ' + (cur.ev.g||'GK') + astTxt;
      if (u > 0.65 && exitT > 0.5) {
        bannerPill.textContent = 'GOAL 10Hz ' + cur.ev.l + ' · ' + cur.ev.a.toUpperCase() + gtTxt + astTxt;
        bannerTop.style.opacity = '1';
      } else bannerTop.style.opacity = '0';
      const flipWin = st.lastFlip ? 0.72 : 0.36;
      const transEnv = st.switchAge < flipWin ? Math.sin(clamp01(st.switchAge / flipWin) * Math.PI) : 0;
      setPlayTransition(
        st.lastFlip ? 0.48 * transEnv : 0,
        st.lastFlip ? transEnv : 0,
        '10 HZ REPLAY · ' + cur.ev.l,
        cur.ev.a + gtTxt,
        activeSpr.frameCount + ' tracked frames vs ' + (cur.ev.g||'GK'),
        st.t / dur
      );
    } else {
      const attKit = cur.ev.h ? (currentMeta.home.abbr === 'BOS' ? BOS_KIT : makeKit(currentMeta.home.abbr, currentMeta.home.color, false, false)) : (currentMeta.away.abbr === 'PHI' ? PHI_KIT : makeKit(currentMeta.away.abbr, currentMeta.away.color, false, true));
      const defKit = cur.ev.h ? (currentMeta.away.abbr === 'PHI' ? PHI_KIT : makeKit(currentMeta.away.abbr, currentMeta.away.color, false, true)) : (currentMeta.home.abbr === 'BOS' ? BOS_KIT : makeKit(currentMeta.home.abbr, currentMeta.home.color, false, false));
      const gkKit  = cur.ev.h ? (currentMeta.away.abbr === 'PHI' ? PHI_GK  : makeKit(currentMeta.away.abbr, currentMeta.away.color, true, false)) : (currentMeta.home.abbr === 'BOS' ? BOS_GK  : makeKit(currentMeta.home.abbr, currentMeta.home.color, true, true));
      const gs = cur.ev.x >= 0 ? 1 : -1;
      const sx = cur.from[0], sz = cur.from[1];
      const shotYaw = Math.atan2(gs*89*S - sx, -sz);
      const follow = Math.min(1, u * 2.1);

      // 1. 16-Bone GPU-Skinned Shooter with stride crouch & stick follow-through!
      pushPbrPlayer(opaque, {
        ...attKit, x: sx, y: 0, z: sz, yaw: shotYaw,
        crouch: 0.22, leanX: 0.28, twistY: -0.45 + follow * 1.05,
        legL: -0.35 + follow*0.25, kneeL: 0.45, legR: 0.30 - follow*0.25, kneeR: 0.38,
        armLX: 0.72 + follow*0.45, armLZ: 0.30, elbowL: 0.55,
        armRX: 0.52 + follow*0.65, armRZ: -0.22, elbowR: 0.65,
        skin: [0.80,0.60,0.47],
      });
      // Hockey stick aligned along shooter front side
      const stickX = sx + Math.sin(shotYaw + 0.5)*0.65, stickZ = sz + Math.cos(shotYaw + 0.5)*0.65;
      opaque.push({ mesh:stickShaft, m:M4.trs(M4.create(), stickX, 0.55, stickZ, 0.62, shotYaw + follow*0.35, -0.35, 1,1,1), albedo:[0.14,0.16,0.20], rough:0.32, metal:0.55 });
      opaque.push({ mesh:stickBlade, m:M4.trs(M4.create(), stickX + Math.sin(shotYaw)*0.32, 0.08, stickZ + Math.cos(shotYaw)*0.32, 0, shotYaw + 0.15, 0, 1,1,1), albedo:[0.10,0.12,0.16], rough:0.5 });

      // 2. 16-Bone GPU-Skinned Goalkeeper in butterfly/pad save pose!
      const gkReact = Math.max(0, Math.min(1, (u - 0.12)/0.45));
      const gkZ = Math.max(-0.78, Math.min(0.78, cur.to[1] * gkReact));
      pushPbrPlayer(opaque, {
        ...gkKit, x: gs * 26.25, y: 0, z: gkZ, yaw: gs > 0 ? -Math.PI*0.5 : Math.PI*0.5,
        crouch: 0.34 + gkReact*0.18, leanX: 0.28, stanceSpread: 0.36,
        armLX: 0.72 + gkReact*0.65, armLZ: 0.52, elbowL: 0.45,
        armRX: 0.72 + gkReact*0.65, armRZ: -0.52, elbowR: 0.45,
        skin: [0.80,0.62,0.48],
      });

      // 3. 3 Skinned Defenders + 1 Slot Teammate (skating context around play)
      const defs = [
        [gs*23.5, sz*0.45 + 1.4, [0.76,0.58,0.44]],
        [gs*24.2, -sz*0.35 - 1.8, [0.68,0.49,0.36]],
        [sx + gs*2.4, sz - 1.5, [0.82,0.63,0.50]],
      ];
      defs.forEach(([dx,dz,sk], i) => {
        if (Math.hypot(dx-sx, dz-sz) < 1.3) return;
        const skYaw = Math.atan2(puck[0]-dx, puck[2]-dz);
        const sp = Math.sin(st.phase*7 + i*1.8)*0.36;
        pushPbrPlayer(opaque, { ...defKit, x:dx, y:0, z:dz, yaw:skYaw, crouch:0.22, leanX:0.26, legL:sp, legR:-sp, armLX:0.45-sp, armLZ:0.28, armRX:0.45+sp, armRZ:-0.28, skin:sk });
      });

      const ggP = window.__FIELD_GG ? window.__FIELD_GG.getPrefs() : { trail: true, pressure: false };
      if (ggP.pressure) {
        const upTo = Math.min(pool.length - 1, st.idx);
        for (let pi = 0; pi <= upTo; pi++) {
          const ps = pool[pi];
          const isSlot = Math.abs(ps.ev.x) >= 60 && Math.abs(ps.ev.y) <= 18;
          const pCol = ps.ev.h ? [0.90, 0.58, 0.04] : [0.90, 0.25, 0.06];
          const pRad = isSlot ? 3.0 : 1.9;
          trans.push({ mesh:discMesh, m:M4.trs(M4.create(), ps.from[0], 0.025, ps.from[1], 0,0,0, pRad, 1, pRad), albedo:pCol, emissive:pCol.map(v=>v*0.18), rough:0.6, alpha:isSlot?0.30:0.16, additive:false });
        }
      }
      if (ggP.trail) {
        if (st.prevShot && st.switchAge < 0.75) {
          const gf = 1 - easeInOutCubic(st.switchAge / 0.75);
          trans.push({ mesh:st.prevShot.tube, albedo:st.prevShot.col, emissive:st.prevShot.col.map(v=>v*0.9), rough:0.2, alpha:0.40*gf, additive:true });
        }
        trans.push({ mesh:cur.tube, albedo:cur.col, emissive:cur.col.map(v=>v*1.7*vis), rough:0.2, alpha:0.86*vis, additive:true });
      }
      opaque.push({ mesh:discMesh, m:M4.trs(M4.create(), sx, 0.03, sz, 0,0,0, 0.35+0.35*enterT,1,0.35+0.35*enterT), albedo:cur.col, emissive:cur.col.map(v=>v*1.0*vis), rough:0.2 });
      opaque.push({ mesh:puckMesh, m:M4.trs(M4.create(), puck[0], puck[1], puck[2], 0,0,0, 1.3,1.3,1.3), albedo:[0.06,0.06,0.08], emissive:cur.col.map(v=>v*0.55), rough:0.2, castShadow:true });

      const astTxt = cur.ev.ast ? (' · Ast: ' + cur.ev.ast) : '';
      const gtTxt = cur.ev.gt ? (' (' + cur.ev.gt + 'G)') : '';
      labels.push({ x:sx, y:2.25, z:sz, text:cur.ev.l+' '+cur.ev.a+gtTxt+' · '+cur.ev.o.toUpperCase()+(cur.ev.r?' (PPT)':''), cls:cur.ev.o==='goal'?'gold':'cyan' });
      labels.push({ x:gs*26.25, y:2.2, z:gkZ, text:(cur.ev.g||'GK')+(cur.ev.o==='saved'?' · SAVE':''), cls:'cyan' });
      calloutPill.innerHTML = '<strong>' + cur.ev.l + ' · ' + cur.ev.a + gtTxt + ' (' + cur.ev.st + ')</strong><span class="muted"> · ' + cur.ev.o.toUpperCase() + astTxt + '</span>';
      hudPrimary.textContent = cur.ev.l + ' · ' + currentMeta.away.abbr + ' ' + currentMeta.away.score + '–' + currentMeta.home.score + ' ' + currentMeta.home.abbr + ' · ' + currentMeta.venue + ' · Shot ' + (st.idx+1) + '/' + pool.length;
      hudSecondary.textContent = (cur.ev.o==='goal' ? 'GOAL vs ' + (cur.ev.g||'GK') + astTxt : 'vs ' + (cur.ev.g||'GK') + ' · coord [' + cur.ev.x + ', ' + cur.ev.y + '] ft') + (st.shiftCount!==null ? (' · ' + st.shiftCount + ' shifts') : '');
      if (cur.ev.o === 'goal' && u > 0.62 && exitT > 0.5) {
        bannerPill.textContent = 'GOAL ' + cur.ev.l + ' · ' + cur.ev.a.toUpperCase() + gtTxt + astTxt + ' vs ' + (cur.ev.g||'GK').toUpperCase();
        bannerTop.style.opacity = '1';
      } else bannerTop.style.opacity = '0';

      const flipWin = st.lastFlip ? 0.72 : 0.36;
      const transEnv = st.switchAge < flipWin ? Math.sin(clamp01(st.switchAge / flipWin) * Math.PI) : 0;
      setPlayTransition(
        st.lastFlip ? 0.48 * transEnv : 0,
        st.lastFlip ? transEnv : 0,
        'ZONE CHANGE · ' + cur.ev.l,
        cur.ev.a + gtTxt,
        cur.ev.o.toUpperCase() + ' vs ' + (cur.ev.g||'GK'),
        st.t / dur
      );
    }

    updateCam(cur.ev, dt);
    const focus = Math.hypot(ui.camEye[0]-cur.from[0], ui.camEye[1]-1.0, ui.camEye[2]-cur.from[1]);
    renderPbrFrame({
      opaqueList: opaque, transList: trans, towers: TOWERS,
      shadowBounds: [-36, 36, -22, 22, 4, 110], shadowCtr: [0, 0, 0],
      ballPos: puck, ballShadowOn: st.mode !== 'all',
      excitement: (cur.ev.o==='goal' && u > 0.55) ? 1.0 : 0.25,
      focusDist: st.mode === 'all' ? null : focus,
    });
    projectLabels(labels);
    if (window.__FIELD_GG) {
      const isSnap = String(st.status || '').includes('SNAPSHOT');
      const sig = pool.length + ':' + (pool[0]?.ev?.id || '') + ':' + currentMeta.home.abbr + ':' + currentMeta.away.abbr + ':' + String(st.shiftCount ?? '') + ':' + (isSnap ? 'snap' : 'live') + ':' + st.spriteRev;
      if (sig !== st.ggSig) { st.ggSig = sig; syncNhlGameGraph(pool); }
      window.__FIELD_GG.updatePlayhead(st.idx, st.t / dur);
    }
    requestAnimationFrame(tick);
  }

  function syncNhlGameGraph(pool) {
    if (!window.__FIELD_GG || !pool || !pool.length) return;
    let hCum = 0, aCum = 0, goalCnt = 0, readyCnt = 0;
    const pts = pool.map((s) => {
      const ev = s.ev;
      const isSlot = Math.abs(ev.x) >= 60 && Math.abs(ev.y) <= 18;
      const w = ev.o === 'goal' ? 2.2 : (isSlot ? 1.4 : (ev.o === 'saved' ? 0.9 : 0.55));
      if (ev.h) hCum += w; else aCum += w;
      const kind = ev.o === 'goal' ? 'goal' : (isSlot ? 'slot' : (ev.o === 'saved' ? 'save' : 'shot'));
      const has10hz = Boolean(ev.spriteUrl && st.sprites.get(ev.spriteUrl)?.state === 'ready');
      if (ev.o === 'goal') goalCnt++;
      if (has10hz) readyCnt++;
      return {
        homeCum: hCum, awayCum: aCum, kind, isHome: ev.h, has10hz,
        label: ev.l,
        tip: ev.l + ' · ' + ev.a + (ev.gt ? ' (' + ev.gt + 'G)' : '') + ' · ' + ev.o.toUpperCase() + (isSlot ? ' [SLOT]' : '') + (has10hz ? ' · 10 Hz READY' : '') + ' vs ' + (ev.g || 'GK'),
      };
    });
    const isSnap = String(st.status || '').includes('SNAPSHOT');
    const shiftChip = st.shiftCount !== null ? (' · SHIFTS ' + st.shiftCount) : '';
    const sprChip = readyCnt > 0 ? (' · 10Hz ' + readyCnt + '/' + Math.max(1, goalCnt)) : '';
    window.__FIELD_GG.setSeries({
      points: pts,
      homeStroke: '#f5b814', homeFill: 'rgba(245,184,20,0.24)',
      awayStroke: '#f97316', awayFill: 'rgba(249,115,22,0.24)',
      provHtml: '<span class="gg-chip">' + (isSnap ? 'SPATIAL: SNAPSHOT (/nhl/*)' : 'SPATIAL: RELAY /nhl/*') + shiftChip + sprChip + ' · ODDS: BSD SPK (schema)</span>',
      onJump: (i) => {
        const p = getPool();
        const prev = p[st.idx] || null;
        st.prevShot = prev;
        st.idx = Math.max(0, Math.min(p.length - 1, i));
        st.t = 0; st.switchAge = 0;
        st.lastFlip = Boolean(prev && (prev.ev.x >= 0) !== (p[st.idx].ev.x >= 0));
      },
      statsAt: (idx) => {
        const up = Math.min(pool.length - 1, Math.max(0, idx));
        let hSh = 0, aSh = 0, hSlot = 0, aSlot = 0, hG = 0, aG = 0;
        for (let i = 0; i <= up; i++) {
          const ev = pool[i].ev;
          const isSlot = Math.abs(ev.x) >= 60 && Math.abs(ev.y) <= 18;
          if (ev.h) { hSh++; if (isSlot) hSlot++; if (ev.o === 'goal') hG++; }
          else { aSh++; if (isSlot) aSlot++; if (ev.o === 'goal') aG++; }
        }
        const tot = hSh + aSh;
        const aShare = tot ? Math.round((aSh / tot) * 100) : 50;
        return {
          leftHtml: '<span class="gg-chip"><strong style="color:#f97316;">' + currentMeta.away.abbr + '</strong> ' + aG + 'G · ' + aSh + ' sh (' + aSlot + ' slot)</span>'
            + '<span class="gg-chip"><strong style="color:#f5b814;">' + currentMeta.home.abbr + '</strong> ' + hG + 'G · ' + hSh + ' sh (' + hSlot + ' slot)</span>'
            + '<span class="gg-chip">SHARE ' + aShare + '/' + (100 - aShare) + '%</span>',
          rightHtml: '',
        };
      },
    });
  }

  updateBadges();
  setCamBtn('zone');
  window.__FIELD_GG?.onViewChange((v) => setCamBtn(v === '2d' ? 'top' : 'zone'));
  requestAnimationFrame(tick);
  (async () => { await fetchScoreboard(); await pollRelay(); schedulePoll(); })();
  `;

  const html = buildBroadcastPbrHtml({
    title: 'FIELD · NHL Live Relay (PHI 4–1 BOS) — Broadcast PBR',
    brandSub: 'NHL RELAY · /nhl/* PBR',
    matchBadgeHtml: `<div class="score-bug mono"><span class="swatch" style="background:#f05a1e"></span><strong>PHI 4–1 BOS</strong><span class="swatch" style="background:#f5b814"></span><span class="muted">FINAL</span></div>`,
    provenanceHtml: `<span class="p-badge p-meas">RELAY /nhl/v1/gamecenter/2026020576/play-by-play</span><span class="p-badge p-inf">16-BONE SKINNED SKATERS + GOALIE</span><span class="p-badge p-proc">CROWD · DoF</span>`,
    camButtonsHtml: `
      <button data-cam="zone" class="cam-btn is-active">Attacking Zone</button>
      <button data-cam="goalie" class="cam-btn">Goalie Cam</button>
      <button data-cam="broadcast" class="cam-btn">Center Ice</button>
      <button data-cam="top" class="cam-btn">Tactical Top</button>
      <button data-cam="orbit" class="cam-btn">Free Orbit</button>`,
    extraFooterHtml: `
      <select id="selSource" style="max-width:175px;">
        <option value="relay" selected>Relay /nhl/* + ShiftCharts</option>
        <option value="ws">Relay WS + /nhl/*</option>
        <option value="direct">Direct api-web.nhle.com (CORS Test)</option>
      </select>
      <input id="selDate" type="date" title="Slate date (ET)" aria-label="Slate date (ET)" style="background:var(--bg);color:var(--fg);border:1px solid var(--border);border-radius:5px;padding:2px 4px;font:inherit;font-size:11px;width:108px;color-scheme:dark;" />
      <select id="selGame" style="max-width:200px;"><option value="2026020576">Snapshot: PHI 4–1 BOS (2026020576)</option></select>
      <button id="btnLive" class="mode-btn is-active">LIVE: ON</button>
      <button id="btnPoll" class="mode-btn">↻</button>
      <div class="seg">
        <button data-mode="story" class="mode-btn is-active">Story (19)</button>
        <button data-mode="goals" class="mode-btn">Goals (3)</button>
        <button data-mode="all" class="mode-btn">All Shots</button>
      </div>`,
    wetnessLabel: 'Ice Gloss / Sheen',
    defaultWetness: 78,
    defaultBloom: 58,
    defaultDof: 48,
    enableRelayContext: true,
    enableGameGraph: true,
    dataJson: JSON.stringify(data),
    sceneScript,
  });

  const out = path.join(OUT_DIR, 'nhl_live_relay_pbr.html');
  fs.writeFileSync(out, html, 'utf8');
  console.log('Built:', path.basename(out), (html.length/1024).toFixed(1), 'KB');
}

buildNhlLivePbr();

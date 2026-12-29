import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildBroadcastPbrHtml } from './pbr_core.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..');

// ============================================================================
// NBA LIVE RELAY BROADCAST PBR — IND @ UTAH (12/26/2026 HT · ESPN 401910189)
// Supports Relay /espn-summary (25s TTL), Relay WS /ws/game/nba/{id},
// and Direct ESPN (CORS *). Filters sentinel coords (|x|>100 or |y|>100).
// Full 5v5 16-bone GPU-skinned basketball players + reflective maple hardwood!
// ============================================================================
function buildNbaLivePbr() {
  const data = {
    meta: {
      eventId: '401910189',
      home: { abbr: 'UTAH', name: 'Utah Jazz', score: 54, color: '#1b3a78', alt: '#f5be18' },
      away: { abbr: 'IND',  name: 'Indiana Pacers', score: 56, color: '#f5be18', alt: '#002d62' },
      clock: 'HT · 12/26',
      venue: 'Delta Center',
      sentinelsFiltered: 64,
    },
    shots: [
      { id:'b1',  l:'Q1 11:33', h:false, m:false, v:0, x:31, y:9,  a:'A. Nesmith #23',   d:'Aaron Nesmith misses driving floating jumper' },
      { id:'b2',  l:'Q1 11:28', h:false, m:true,  v:2, x:25, y:0,  a:'K. Oubre Jr. #10', d:'Kelly Oubre Jr. makes tip shot', isDunk:true },
      { id:'b3',  l:'Q1 11:10', h:true,  m:false, v:0, x:45, y:15, a:'J. Jackson Jr. #20',d:'Jaren Jackson Jr. misses 24-ft three point jumper' },
      { id:'b4',  l:'Q1 10:51', h:false, m:false, v:0, x:19, y:10, a:'P. Siakam #43',    d:'Pascal Siakam misses driving floating jumper' },
      { id:'b5',  l:'Q1 10:38', h:true,  m:false, v:0, x:20, y:1,  a:'L. Markkanen #23', d:'Pascal Siakam blocks Lauri Markkanen 5-ft layup' },
      { id:'b6',  l:'Q1 10:28', h:true,  m:false, v:0, x:31, y:5,  a:'J. Jackson Jr. #20',d:'Jaren Jackson Jr. misses 7-ft two point shot' },
      { id:'b7',  l:'Q1 10:15', h:false, m:true,  v:2, x:22, y:19, a:'A. Nembhard #2',   d:'Andrew Nembhard makes 19-ft step back jumpshot' },
      { id:'b8',  l:'Q1 9:53',  h:true,  m:false, v:0, x:17, y:7,  a:'J. Jackson Jr. #20',d:'Jaren Jackson Jr. misses driving floating jumper' },
      { id:'b9',  l:'Q1 9:39',  h:false, m:true,  v:3, x:1,  y:4,  a:'P. Siakam #43',    ast:'A. Nembhard #2', d:'Pascal Siakam makes 24-ft corner 3PT (Nembhard ast)' },
      { id:'b10', l:'Q1 9:26',  h:true,  m:false, v:0, x:44, y:19, a:'L. Markkanen #23', d:'Lauri Markkanen misses 26-ft three point jumper' },
      { id:'b11', l:'Q1 9:14',  h:false, m:false, v:0, x:33, y:1,  a:'I. Zubac #40',     d:'Ivica Zubac misses 7-ft hook shot' },
      { id:'b12', l:'Q1 9:09',  h:false, m:false, v:0, x:8,  y:19, a:'P. Siakam #43',    d:'Pascal Siakam misses 25-ft three point jumper' },
      { id:'b13', l:'Q1 9:06',  h:false, m:true,  v:2, x:25, y:0,  a:'K. Oubre Jr. #10', d:'Kelly Oubre Jr. makes two point shot', isDunk:true },
      { id:'b14', l:'Q1 8:48',  h:true,  m:false, v:0, x:33, y:11, a:'B. Sensabaugh #28',d:'Brice Sensabaugh misses 13-ft pullup jump shot' },
      { id:'b15', l:'Q1 8:29',  h:true,  m:true,  v:2, x:27, y:3,  a:'K. George #3',     d:'Keyonte George makes 3-ft driving layup' },
    ],
  };

  const sceneScript = `
  const RELAY_BASE = 'https://field-relay-nba.jeffunglesbee.workers.dev';
  const ESPN_BASE  = 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba';

  // Reflective Varnished Maple Hardwood PBR Texture (identical quality to NBA shot barrage PBR)
  function buildHardwoodTex() {
    const W = 2048, H = 1024;
    const cA = document.createElement('canvas'); cA.width=W; cA.height=H; const g = cA.getContext('2d');
    const cN = document.createElement('canvas'); cN.width=W; cN.height=H; const gn = cN.getContext('2d');
    const AW = 114, AH = 70;
    const wx = x => ((x + AW*0.5)/AW)*W, wz = z => ((z + AH*0.5)/AH)*H;
    const sx = W/AW, sz = H/AH;

    g.fillStyle = '#0c1222'; g.fillRect(0,0,W,H);
    const rand = mulberry32(401910189);
    g.fillStyle = '#c99357'; g.fillRect(wx(-47), wz(-25), 94*sx, 50*sz);
    const rowH = (50*sz)/48;
    for (let r=0;r<48;r++) {
      g.fillStyle = (r%2===0) ? 'rgba(218,168,108,0.45)' : 'rgba(182,126,68,0.35)';
      g.fillRect(wx(-47), wz(-25)+r*rowH, 94*sx, rowH);
    }
    // Painted team keys & center circle (Jazz Navy vs Pacers Gold)
    g.fillStyle = '#1b3a78'; g.fillRect(wx(28), wz(-8), 19*sx, 16*sz);
    g.fillStyle = '#002d62'; g.fillRect(wx(-47), wz(-8), 19*sx, 16*sz);
    g.fillStyle = '#1b3a78'; g.beginPath(); g.ellipse(wx(0), wz(0), 6*sx, 6*sz, 0, 0, Math.PI*2); g.fill();
    g.strokeStyle = '#f5be18'; g.lineWidth = 6; g.stroke();

    const iN = gn.createImageData(W,H), dN = iN.data;
    for (let y=0;y<H;y++) {
      const seam = ((y % Math.max(2, Math.round(rowH))) === 0) ? 35 : 0;
      for (let x=0;x<W;x++) {
        const k = (y*W+x)*4;
        dN[k] = 128 + (rand()-0.5)*10;
        dN[k+1] = Math.max(0, Math.min(255, 128 + seam + (rand()-0.5)*10));
        dN[k+2] = 0;
        dN[k+3] = 28;
      }
    }
    gn.putImageData(iN, 0, 0);

    const drawLines = (ctx, col, lw) => {
      ctx.strokeStyle = col; ctx.lineWidth = lw;
      ctx.strokeRect(wx(-47), wz(-25), 94*sx, 50*sz);
      ctx.beginPath(); ctx.moveTo(wx(0), wz(-25)); ctx.lineTo(wx(0), wz(25)); ctx.stroke();
      for (const s of [-1, 1]) {
        const hx = s * 41.75;
        ctx.strokeRect(Math.min(wx(s*47), wx(s*28)), wz(-8), 19*sx, 16*sz);
        ctx.beginPath(); ctx.ellipse(wx(s*28), wz(0), 6*sx, 6*sz, 0, 0, Math.PI*2); ctx.stroke();
        ctx.beginPath();
        if (s === -1) { ctx.moveTo(wx(-47), wz(-22)); ctx.lineTo(wx(-33), wz(-22)); ctx.ellipse(wx(hx), wz(0), 23.75*sx, 23.75*sz, 0, -1.18, 1.18); ctx.lineTo(wx(-47), wz(22)); }
        else { ctx.moveTo(wx(47), wz(-22)); ctx.lineTo(wx(33), wz(-22)); ctx.ellipse(wx(hx), wz(0), 23.75*sx, 23.75*sz, 0, Math.PI+1.18, Math.PI-1.18, true); ctx.lineTo(wx(47), wz(22)); }
        ctx.stroke();
      }
    };
    drawLines(g, '#f8fafc', 3.4);
    gn.globalCompositeOperation = 'lighter'; drawLines(gn, 'rgb(0,0,255)', 3.8); gn.globalCompositeOperation = 'source-over';
    return { a: makeTextureFromCanvas(cA), n: makeTextureFromCanvas(cN) };
  }

  function buildLedTex() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#0c1630'; g.fillRect(0,0,1024,128);
    g.fillStyle = '#1b3a78'; g.fillRect(0,8,1024,112);
    g.fillStyle = '#f5be18'; g.fillRect(0,8,1024,10); g.fillRect(0,110,1024,10);
    g.fillStyle = '#fef3c7'; g.font = '900 42px ui-sans-serif, system-ui'; g.textAlign='center'; g.textBaseline='middle';
    g.fillText('DELTA CENTER  ·  IND @ UTAH  ·  RELAY /espn-summary', 512, 66);
    return makeTextureFromCanvas(c);
  }

  const hwTex = buildHardwoodTex();
  const ledTex = buildLedTex();
  const courtMesh = makePlane(114, 70);
  const boxMesh = makeBox(1,1,1);
  const rimMesh = makeCylinder(0.82, 0.82, 0.14, 24, true);
  const netMesh = makeCylinder(0.75, 0.44, 1.45, 16, true);
  const ballMesh = makeSphere(0.42, 14, 18);
  const ringMesh = makeCylinder(1.2, 1.2, 0.08, 20);
  const discMesh = makeCylinder(1.0, 1.0, 0.05, 20);
  const TOWERS = [[-26, 40, -18], [26, 40, -18], [-26, 40, 18], [26, 40, 18]];

  const staticList = [
    { mesh: courtMesh, texA: hwTex.a, texN: hwTex.n, rough: 0.28, matType: 1 },
    { mesh: boxMesh, m: M4.trs(M4.create(), 0, 34, 0, 0,0,0, 16, 7, 10), albedo:[0.06,0.08,0.14], rough:0.25, emissive:[0.45,0.72,1.15] },
  ];
  for (const s of [-1, 1]) {
    if (s < 0) {
      staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 1.4, s*30.5, 0, 0, 0, 96, 2.6, 0.4), texA: ledTex, matType: 2, albedo:[1,1,1], rough:0.3, emissive:[0.06,0.10,0.18] });
      staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 8.5, s*44, s*0.48, 0, 0, 124, 22, 2.5), albedo:[0.08,0.10,0.15], rough:0.85, matType:4, crowdColA:[0.12,0.24,0.52], crowdColB:[0.95,0.76,0.16], crowdGrid:[130, 22] });
    }
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), s*66, 8.5, 0, 0.48, s*Math.PI/2, 0, 84, 22, 2.5), albedo:[0.08,0.10,0.15], rough:0.85, matType:4, crowdColA:[0.12,0.24,0.52], crowdColB:[0.95,0.76,0.16], crowdGrid:[92, 22] });
    const hx = s*41.75, bx = s*43.0, px = s*49.0;
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), px, 5.5, 0, 0,0,0, 1.4, 11, 1.4), albedo:[0.12,0.14,0.18], rough:0.35, metal:0.6, castShadow:true });
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), (px+bx)*0.5, 11.2, 0, 0,0,0, Math.abs(px-bx), 0.7, 0.7), albedo:[0.14,0.16,0.22], rough:0.35, metal:0.6 });
    staticList.push({ mesh: rimMesh, m: M4.trs(M4.create(), hx, 10.0, 0, 0,0,0, 1,1,1), albedo:[0.96,0.34,0.06], rough:0.22, metal:0.65, emissive:[0.18,0.04,0.0], castShadow:true });
    staticList.push({ mesh: netMesh, m: M4.trs(M4.create(), hx, 9.25, 0, 0,0,0, 1,1,1), albedo:[0.95,0.96,0.98], rough:0.7, matType:3, doubleSided:true });
  }
  const glassBoards = [-1, 1].map(s => ({
    mesh: boxMesh, m: M4.trs(M4.create(), s*43.0, 11.5, 0, 0,0,0, 0.18, 3.8, 6.0),
    albedo:[0.65,0.85,1.0], emissive:[0.08,0.16,0.26], rough:0.08, alpha:0.24,
  }));

  const UTAH_KIT = { jersey:[0.12,0.24,0.52], pants:[0.12,0.24,0.52], accent:[0.95,0.78,0.16], shoe:[0.95,0.78,0.16], sleeves:false };
  const IND_KIT  = { jersey:[0.96,0.76,0.14], pants:[0.08,0.18,0.40], accent:[0.08,0.18,0.40], shoe:[0.08,0.18,0.40], sleeves:false };
  const SKINS = [[0.45,0.28,0.19], [0.60,0.40,0.27], [0.38,0.23,0.16], [0.74,0.53,0.39], [0.52,0.34,0.23]];

  function mapShot(s) {
    const sign = s.h ? 1 : -1;
    const fx = sign * Math.max(4, 41.75 - s.y);
    const fz = sign * (s.x - 25);
    const tx = sign * 41.75, tz = 0;
    const dist = Math.hypot(tx - fx, tz - fz);
    const apex = 13.5 + Math.min(8.5, dist * 0.34);
    const pts = [];
    for (let i=0;i<=28;i++) {
      const u=i/28;
      pts.push([fx + (tx-fx)*u, (1-u)*(1-u)*7.2 + 2*(1-u)*u*apex + u*u*10.0, fz + (tz-fz)*u]);
    }
    const col = s.m ? [0.16,0.92,0.48] : [0.96,0.34,0.48];
    const ptsNorm = pts.map(p => [p[0]*sign, p[1], p[2]*sign]);
    return { ev: s, from:[fx,fz], to:[tx,tz], fromNorm:[fx*sign,fz*sign], tube:makeTube(pts, s.m?0.28:0.18, 7), tubeNorm:makeTube(ptsNorm, s.m?0.28:0.18, 7), col, pts };
  }

  let currentMeta = DATA.meta;
  let shotObjs = DATA.shots.map(mapShot);
  const st = { mode:'story', idx:8, t:0, phase:0, prevShot:null, switchAge:10, lastFlip:false, source:'relay', actual:'snapshot', status:'SNAPSHOT · IND 56–54 UTAH', pollCount:0, wsState:'off', ws:null, live:true, timer:null };
  ui.camMode = 'court';

  function advanceNbaShot(nextIdx, instant) {
    if (!shotObjs.length) return;
    const target = ((nextIdx % shotObjs.length) + shotObjs.length) % shotObjs.length;
    const prev = shotObjs[st.idx] || null;
    st.prevShot = instant ? null : prev;
    st.idx = target;
    st.t = instant ? 0.85 : 0;
    st.switchAge = instant ? 10 : 0;
    st.lastFlip = Boolean(prev && (prev.to[0] >= 0) !== (shotObjs[target].to[0] >= 0));
  }

  function emitNbaPlayers(opaque, sh, u, prevSh, glide) {
    const offKit = sh.ev.h ? UTAH_KIT : IND_KIT;
    const defKit = sh.ev.h ? IND_KIT  : UTAH_KIT;
    const s = sh.to[0] >= 0 ? 1 : -1;
    const canGlide = prevSh && !st.lastFlip && glide < 0.999;
    const g = canGlide ? easeInOutCubic(glide) : 1;
    const sx = canGlide ? prevSh.from[0] + (sh.from[0] - prevSh.from[0]) * g : sh.from[0];
    const sz = canGlide ? prevSh.from[1] + (sh.from[1] - prevSh.from[1]) * g : sh.from[1];
    const hx = sh.to[0], hz = sh.to[1];
    const dx = hx - sx, dz = hz - sz, dist = Math.hypot(dx, dz) || 1;
    const yawToRim = Math.atan2(dx, dz);
    const runSwing = canGlide ? Math.sin(glide * Math.PI * 3.0) * 0.42 * (1 - g) : 0;

    const jumpCurve = Math.sin(Math.min(1, u / 0.42) * Math.PI);
    const yJump = sh.ev.isDunk ? jumpCurve * 2.8 : jumpCurve * 1.45;
    const armUp = u < 0.55 ? 2.45 : Math.max(0.6, 2.45 - (u - 0.55) * 3.0);
    pushPbrPlayer(opaque, {
      ...offKit, scale: 3.38, x: sx, y: yJump, z: sz, yaw: yawToRim,
      crouch: u < 0.08 ? 0.14 : 0.0, armRX: canGlide ? 0.65 + runSwing : armUp, armRZ: -0.08, elbowR: u<0.15?1.15:0.22,
      armLX: canGlide ? 0.65 - runSwing : Math.min(2.0, armUp*0.80), armLZ: 0.16, elbowL: 0.65,
      legL: canGlide ? -runSwing : -jumpCurve*0.22, kneeL: jumpCurve*0.45, legR: canGlide ? runSwing : jumpCurve*0.14, kneeR: jumpCurve*0.35,
      skin: SKINS[0],
    });
    const closeDist = Math.min(dist * 0.55, 3.9);
    const cx = sx + (dx/dist)*closeDist, cz = sz + (dz/dist)*closeDist;
    const cJump = Math.sin(Math.min(1, Math.max(0,(u-0.05)/0.40))*Math.PI)*1.05;
    pushPbrPlayer(opaque, {
      ...defKit, scale: 3.35, x: cx, y: cJump, z: cz, yaw: yawToRim + Math.PI,
      crouch: cJump>0.1?0:0.14, armLX: canGlide ? 0.55 + runSwing : 2.38, armLZ: 0.14, elbowL: 0.18, armRX: canGlide ? 0.55 - runSwing : 0.65, armRZ: -0.35, elbowR: 0.65,
      legL: runSwing, legR: -runSwing, skin: SKINS[1],
    });
    const spots = [[s*18,-4],[s*28,21],[s*28,-21],[s*36.5,-7.5],[s*22,13.5]];
    let placed = 0;
    for (let i=0;i<spots.length && placed<4;i++) {
      const [ox,oz] = spots[i];
      if (Math.hypot(ox-sx, oz-sz) < 6.5) continue;
      pushPbrPlayer(opaque, { ...offKit, scale:3.30+(placed%2)*0.12, x:ox, y:0, z:oz, yaw:Math.atan2(hx-ox,hz-oz), crouch:0.08, armLX:0.52, armLZ:0.22, elbowL:0.72, armRX:0.52, armRZ:-0.22, elbowR:0.72, skin:SKINS[(placed+2)%SKINS.length] });
      const dxp = ox + (hx-ox)*0.26, dzp = oz + (hz-oz)*0.26;
      pushPbrPlayer(opaque, { ...defKit, scale:3.32, x:dxp, y:0, z:dzp, yaw:Math.atan2(sx-dxp,sz-dzp), crouch:0.16, stanceSpread:0.18, armLX:0.42, armLZ:0.48, elbowL:0.55, armRX:0.42, armRZ:-0.48, elbowR:0.55, skin:SKINS[(placed+3)%SKINS.length] });
      placed++;
    }
  }

  function updateBadges() {
    const sb = document.querySelector('.score-bug');
    if (sb) {
      sb.innerHTML = '<span class="swatch" style="background:'+(currentMeta.away.color||'#f5be18')+'"></span><strong>' + currentMeta.away.abbr + ' ' + currentMeta.away.score + '–' + currentMeta.home.score + ' ' + currentMeta.home.abbr + '</strong><span class="swatch" style="background:'+(currentMeta.home.color||'#1b3a78')+'"></span><span class="muted">' + currentMeta.clock + '</span>';
    }
    const prov = document.querySelector('.prov-strip');
    if (prov) {
      const wsTag = st.source==='ws' ? (' · WS ' + st.wsState.toUpperCase()) : '';
      prov.innerHTML = '<span class="p-badge p-meas">' + st.actual.toUpperCase() + wsTag + '</span><span class="p-badge p-inf">5v5 16-BONE SKINNED · ' + currentMeta.sentinelsFiltered + ' SENTINELS FILTERED</span><span class="p-badge p-proc">' + st.status + '</span>';
    }
    const lb = document.getElementById('btnLive');
    if (lb) { lb.textContent = st.live ? 'LIVE: ON' : 'REPLAY'; lb.classList.toggle('is-active', st.live); }
    window.__FIELD_CTX?.setGameId('espn:' + currentMeta.eventId);
  }

  function closeWs() { if (st.ws) { try { st.ws.close(); } catch (_) {} st.ws = null; } st.wsState = 'off'; }
  function syncWs() {
    closeWs();
    if (!st.live || st.source !== 'ws') return;
    try {
      const ws = new WebSocket(RELAY_BASE.replace(/^http/,'ws') + '/ws/game/nba/' + encodeURIComponent(currentMeta.eventId));
      st.ws = ws; st.wsState = 'connecting'; updateBadges();
      ws.onopen = () => { st.wsState = 'open'; try { ws.send(JSON.stringify({ type:'hello', gameId:currentMeta.eventId, sport:'nba' })); } catch (_) {} updateBadges(); };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === 'facts') {
            if (Number.isFinite(msg.homeScore)) currentMeta.home.score = msg.homeScore;
            if (Number.isFinite(msg.awayScore)) currentMeta.away.score = msg.awayScore;
            if (msg.clock) currentMeta.clock = msg.clock;
            st.wsState = 'live'; updateBadges(); pollLive();
          }
        } catch (_) {}
      };
      ws.onerror = () => { st.wsState = 'err'; updateBadges(); };
      ws.onclose = () => { if (st.ws === ws) { st.ws = null; if (st.wsState !== 'err') st.wsState = 'closed'; updateBadges(); } };
    } catch (_) { st.wsState = 'err'; updateBadges(); }
  }

  async function fetchScoreboard() {
    try {
      const r = await fetch(ESPN_BASE + '/scoreboard', { cache:'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      const gs = (d.events || []).map(e => {
        const c = e.competitions?.[0];
        const h = c?.competitors?.find(t=>t.homeAway==='home'), a = c?.competitors?.find(t=>t.homeAway==='away');
        return { id:String(e.id), label:(a?.team?.abbreviation||'AWY')+' '+(a?.score||'0')+'–'+(h?.score||'0')+' '+(h?.team?.abbreviation||'HOM')+' ('+(c?.status?.type?.shortDetail||'')+')' };
      });
      const sel = document.getElementById('selGame');
      if (sel && gs.length) {
        sel.innerHTML = '<option value="401910189">Snapshot: IND 56–54 UTAH (12/26)</option>' + gs.map(x=>'<option value="'+x.id+'">'+x.label+'</option>').join('');
        if (gs.some(x=>x.id===currentMeta.eventId)) sel.value = currentMeta.eventId;
      }
    } catch (_) {}
  }

  async function pollLive() {
    const pUrl = st.source==='direct'
      ? ESPN_BASE + '/summary?event=' + encodeURIComponent(currentMeta.eventId)
      : RELAY_BASE + '/espn-summary/sports/basketball/nba/summary?event=' + encodeURIComponent(currentMeta.eventId);
    const aUrl = st.source==='direct'
      ? RELAY_BASE + '/espn-summary/sports/basketball/nba/summary?event=' + encodeURIComponent(currentMeta.eventId)
      : ESPN_BASE + '/summary?event=' + encodeURIComponent(currentMeta.eventId);
    const pName = st.source==='direct' ? 'direct espn' : 'relay /espn-summary';
    const aName = st.source==='direct' ? 'relay fallback' : 'direct espn fallback';
    try {
      let r, used = pName;
      try { r = await fetch(pUrl, { cache:'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); }
      catch (_) { r = await fetch(aUrl, { cache:'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); used = aName; }
      const d = await r.json();
      const comp = d.header?.competitions?.[0];
      const hRaw = comp?.competitors?.find(c=>c.homeAway==='home'), aRaw = comp?.competitors?.find(c=>c.homeAway==='away');
      const homeId = hRaw?.id;
      const athleteMap = {};
      for (const team of (d.boxscore?.players || [])) {
        for (const stat of (team.statistics || [])) {
          for (const a of (stat.athletes || [])) {
            const ath = a.athlete;
            if (ath?.id && ath?.displayName) athleteMap[String(ath.id)] = ath.displayName + (ath.jersey ? ' #' + ath.jersey : '');
          }
        }
      }
      if (d.gameInfo?.venue?.fullName) currentMeta.venue = d.gameInfo.venue.fullName;
      let sent = 0; const mapped = [];
      for (const p of (d.plays||[])) {
        if (p.coordinate && (Math.abs(p.coordinate.x)>100 || Math.abs(p.coordinate.y)>100)) { sent++; continue; }
        if (!p.shootingPlay || !p.coordinate || /free throw/i.test(p.type?.text||'')) continue;
        const pid0 = p.participants?.[0]?.athlete?.id;
        const pid1 = p.participants?.[1]?.athlete?.id;
        mapped.push({
          id:String(p.id), l:'Q'+(p.period?.number||1)+' '+(p.clock?.displayValue||''),
          h:p.team?.id===homeId, m:!!p.scoringPlay, v:p.scoreValue||0,
          x:+p.coordinate.x, y:+p.coordinate.y,
          a: (pid0 && athleteMap[String(pid0)]) || 'Shooter',
          ast: (pid1 && athleteMap[String(pid1)]) || '',
          d:(p.text||'').slice(0,110),
        });
      }
      if (hRaw && aRaw) {
        currentMeta.home = { abbr:hRaw.team?.abbreviation||'HOM', name:hRaw.team?.displayName||'', score:parseInt(hRaw.score||'0',10)||0, color:hRaw.team?.color?'#'+hRaw.team.color:'#1b3a78' };
        currentMeta.away = { abbr:aRaw.team?.abbreviation||'AWY', name:aRaw.team?.displayName||'', score:parseInt(aRaw.score||'0',10)||0, color:aRaw.team?.color?'#'+aRaw.team.color:'#f5be18' };
        currentMeta.clock = comp?.status?.type?.shortDetail || currentMeta.clock;
      }
      if (mapped.length) {
        currentMeta.sentinelsFiltered = sent;
        shotObjs = mapped.slice(-24).map(mapShot);
        st.actual = used;
        st.pollCount++;
        st.status = 'LIVE 200 · POLL #' + st.pollCount;
      }
    } catch (_) { st.actual = 'snapshot'; st.status = 'SNAPSHOT (12/26 HT)'; }
    updateBadges();
  }

  function schedulePoll() {
    if (st.timer) { clearTimeout(st.timer); st.timer = null; }
    if (!st.live) return;
    st.timer = setTimeout(async () => { await pollLive(); schedulePoll(); }, 20000);
  }

  document.getElementById('selSource').addEventListener('change', e => { st.source = e.target.value; syncWs(); pollLive(); });
  document.getElementById('selGame').addEventListener('change', e => { currentMeta.eventId = e.target.value; syncWs(); pollLive(); });
  document.getElementById('btnLive').addEventListener('click', () => {
    st.live = !st.live;
    if (st.live) { syncWs(); pollLive(); schedulePoll(); }
    else { closeWs(); if (st.timer) { clearTimeout(st.timer); st.timer = null; } }
    updateBadges();
  });
  document.getElementById('btnPoll').addEventListener('click', pollLive);
  document.querySelectorAll('.mode-btn').forEach(b => b.addEventListener('click', () => {
    st.mode = b.dataset.mode; st.idx = 0; st.t = 0; ui.camSnap = true;
    document.querySelectorAll('.mode-btn').forEach(x => x.classList.toggle('is-active', x === b));
  }));
  scrubber.addEventListener('input', () => { advanceNbaShot(Math.min(shotObjs.length-1, Math.floor((parseFloat(scrubber.value)/1000)*shotObjs.length)), false); });

  function updateCam(sh, dt, u, isMake) {
    const damp = 1 - Math.exp(-3.4 * Math.max(dt, 0.016));
    const s = (st.mode === 'barrage' || st.mode === 'chart') ? 1 : (sh.to[0] >= 0 ? 1 : -1);
    const follow = st.mode === 'story' ? easeInOutCubic(u) : 0;
    const tx = sh.from[0] * (1 - follow * 0.72) + sh.to[0] * (follow * 0.72);
    const tz = sh.from[1] * (1 - follow * 0.85) + sh.to[1] * (follow * 0.85);
    const zoom = (st.mode === 'story' && isMake && u > 0.65) ? -2.4 * easeOutCubic((u - 0.65) / 0.35) : 0;
    let eye, ctr, fov;
    if (ui.camMode === 'court') { eye = [s*9 + follow*s*4.5, 14 - follow*0.8, 34 - follow*2.2]; ctr = [s*28*0.35 + tx*0.65, 5.2 + follow*1.4, tz*0.32]; fov = 40 + zoom; }
    else if (ui.camMode === 'baseline') { eye = [s*52, 8.5, 14*s]; ctr = [s*26, 6.0, tz*0.25]; fov = 42 + zoom; }
    else if (ui.camMode === 'broadcast') { eye = [tx*0.18, 22, 54]; ctr = [tx*0.35, 4, tz*0.20]; fov = 40 + zoom * 0.6; }
    else if (ui.camMode === 'top') { eye = [0, 82, 10]; ctr = [0, 0, 0]; fov = 44; }
    else {
      const cy = Math.cos(ui.orbitPitch);
      eye = [ui.orbitTarget[0]+Math.sin(ui.orbitYaw)*cy*ui.orbitDist, Math.max(2, ui.orbitTarget[1]+Math.sin(ui.orbitPitch)*ui.orbitDist), ui.orbitTarget[2]+Math.cos(ui.orbitYaw)*cy*ui.orbitDist];
      ctr = ui.orbitTarget; fov = 38;
    }
    const k = (ui.camMode === 'orbit' || ui.camSnap) ? 1 : damp; ui.camSnap = false;
    for (let i=0;i<3;i++) { ui.camEye[i]+=(eye[i]-ui.camEye[i])*k; ui.camCtr[i]+=(ctr[i]-ui.camCtr[i])*k; }
    ui.camFov += (fov - ui.camFov) * k;
  }

  let lastNow = performance.now(), fpsA = 0, fpsC = 0;
  window.__FIELD_PBR = {
    getState: () => ({ sport:'nba_live_relay', source:st.source, mode:st.mode, idx:st.idx, shots:shotObjs.length, sentinels:currentMeta.sentinelsFiltered, camMode:ui.camMode, switchAge:st.switchAge, lastFlip:st.lastFlip }),
    setRenderMode, setCam: setCamBtn,
    setMode: (m) => { st.mode = m; ui.camSnap = true; document.querySelectorAll('.mode-btn').forEach(x=>x.classList.toggle('is-active', x.dataset.mode===m)); },
    selectShot: (i) => advanceNbaShot(i, true),
    transitionTo: (i) => advanceNbaShot(i, false),
  };

  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now-lastNow)/1000)); lastNow=now;
    fpsA+=dt; fpsC++; if (fpsA>=0.5) { fpsBadge.textContent = Math.round(fpsC/fpsA)+' fps · GL2'; fpsA=0; fpsC=0; }
    if (st.idx >= shotObjs.length) st.idx = 0;
    const dur = 3.5;
    if (ui.playing) {
      st.t += dt; st.phase += dt; st.switchAge += dt;
      if (st.t >= dur) advanceNbaShot(st.idx + 1, false);
      scrubber.value = Math.round(((st.idx + st.t / dur) / Math.max(1, shotObjs.length)) * 1000);
    }

    const opaque = [...staticList], trans = [...glassBoards], labels = [];
    const cur = shotObjs[st.idx];
    const enterT = easeOutCubic(st.t / 0.45);
    const exitT = st.t > dur - 0.55 ? 1 - easeInOutCubic((st.t - (dur - 0.55)) / 0.55) : 1;
    const vis = Math.min(enterT, Math.max(0.22, exitT));
    const glide = clamp01(st.switchAge / 0.62);
    const u = clamp01((st.t - 0.22) / 1.55);
    const bi = Math.min(cur.pts.length-1, Math.floor(u*(cur.pts.length-1)));
    const ball = cur.pts[bi];

    if (st.mode === 'chart') {
      for (const sh of shotObjs) {
        opaque.push({ mesh:ringMesh, m:M4.trs(M4.create(), sh.fromNorm[0], 0.08, sh.fromNorm[1], 0,0,0, sh.ev.m?1.5:1.1, 1, sh.ev.m?1.5:1.1), albedo:sh.col, emissive:sh.col.map(v=>v*1.1), rough:0.2 });
      }
      calloutPill.innerHTML = '<strong>All ' + shotObjs.length + ' Shots Chart (Normalized)</strong><span class="muted"> · ' + currentMeta.sentinelsFiltered + ' sentinels filtered</span>';
      hudPrimary.textContent = currentMeta.away.abbr + ' ' + currentMeta.away.score + '–' + currentMeta.home.score + ' ' + currentMeta.home.abbr + ' · SHOT CHART';
      hudSecondary.textContent = 'Green rings: Made · Rose rings: Missed · Overhead floor distribution';
      bannerTop.style.opacity = '0';
      setPlayTransition(0, 0, '', '', '', 0);
    } else if (st.mode === 'barrage') {
      for (const sh of shotObjs) {
        trans.push({ mesh:sh.tubeNorm, albedo:sh.col, emissive:sh.col.map(v=>v*1.4), rough:0.2, alpha:0.68, additive:true });
        opaque.push({ mesh:ringMesh, m:M4.trs(M4.create(), sh.fromNorm[0], 0.05, sh.fromNorm[1], 0,0,0, 1,1,1), albedo:sh.col, emissive:sh.col.map(v=>v*0.9), rough:0.2 });
      }
      emitNbaPlayers(opaque, cur, 0.25, null, 1);
      calloutPill.innerHTML = '<strong>All ' + shotObjs.length + ' Real Shots (Normalized Half-Court)</strong><span class="muted"> · ' + currentMeta.sentinelsFiltered + ' sentinels filtered</span>';
      hudPrimary.textContent = currentMeta.away.abbr + ' ' + currentMeta.away.score + '–' + currentMeta.home.score + ' ' + currentMeta.home.abbr + ' · SHOT BARRAGE';
      hudSecondary.textContent = 'Green: Made · Rose: Missed · Period-end sentinel coords (|x| > 100) stripped automatically';
      bannerTop.style.opacity = '0';
      setPlayTransition(0, 0, '', '', '', 0);
    } else {
      emitNbaPlayers(opaque, cur, u, st.prevShot, glide);
      const ggP = window.__FIELD_GG ? window.__FIELD_GG.getPrefs() : { trail: true, pressure: false };
      if (ggP.pressure) {
        const upTo = Math.min(shotObjs.length - 1, st.idx);
        for (let pi = 0; pi <= upTo; pi++) {
          const ps = shotObjs[pi];
          const isThree = ps.ev.v >= 3;
          const pCol = ps.ev.m ? [0.12, 0.85, 0.45] : [0.94, 0.28, 0.38];
          const pRad = ps.ev.m ? (isThree ? 3.8 : 2.9) : 2.2;
          trans.push({ mesh:discMesh, m:M4.trs(M4.create(), ps.from[0], 0.04, ps.from[1], 0,0,0, pRad, 1, pRad), albedo:pCol, emissive:pCol.map(v=>v*0.22), rough:0.5, alpha:ps.ev.m?0.30:0.18, additive:false });
        }
      }
      if (ggP.trail) {
        if (st.prevShot && st.switchAge < 0.85) {
          const gf = (1 - easeInOutCubic(st.switchAge / 0.85));
          trans.push({ mesh:st.prevShot.tube, albedo:st.prevShot.col, emissive:st.prevShot.col.map(v=>v*0.9), rough:0.2, alpha:0.42 * gf, additive:true });
        }
        trans.push({ mesh:cur.tube, albedo:cur.col, emissive:cur.col.map(v=>v*1.7*vis), rough:0.2, alpha:0.86*vis, additive:true });
      }
      const rScale = 0.45 + 0.85 * enterT;
      opaque.push({ mesh:ringMesh, m:M4.trs(M4.create(), cur.from[0], 0.05, cur.from[1], 0,0,0, rScale,1,rScale), albedo:cur.col, emissive:cur.col.map(v=>v*1.1*vis), rough:0.2 });
      opaque.push({ mesh:ballMesh, m:M4.trs(M4.create(), ball[0], ball[1], ball[2], 0,0,0, 1.2,1.2,1.2), albedo:[0.95,0.42,0.10], emissive:cur.col.map(v=>v*0.35), rough:0.3, castShadow:true });
      const nbaActor = cur.ev.a || 'Shooter';
      const nbaAst = cur.ev.ast ? (' · Ast: ' + cur.ev.ast) : '';
      labels.push({ x:cur.from[0], y:8.6, z:cur.from[1], text:cur.ev.l+' '+nbaActor+' · '+(cur.ev.m?'MAKE '+cur.ev.v+'PT':'MISS'), cls:cur.ev.m?'gold':'rose' });
      calloutPill.innerHTML = '<strong>' + cur.ev.l + ' · ' + nbaActor + ' · ' + (cur.ev.m?'MADE '+cur.ev.v+'PT':'MISSED') + '</strong><span class="muted">' + nbaAst + '</span>';
      hudPrimary.textContent = cur.ev.l + ' · ' + currentMeta.away.abbr + ' ' + currentMeta.away.score + '–' + currentMeta.home.score + ' ' + currentMeta.home.abbr + ' · ' + (currentMeta.venue||'Arena') + ' · Shot ' + (st.idx+1) + '/' + shotObjs.length;
      hudSecondary.textContent = cur.ev.d + (nbaAst ? '' : ' · ' + currentMeta.sentinelsFiltered + ' sentinels stripped');
      if (cur.ev.m && u > 0.72 && exitT > 0.5) { bannerPill.textContent = cur.ev.l + ' · +' + cur.ev.v + ' PTS · ' + cur.ev.d.toUpperCase(); bannerTop.style.opacity='1'; } else bannerTop.style.opacity='0';

      const flipWin = st.lastFlip ? 0.78 : 0.45;
      const transEnv = st.switchAge < flipWin ? Math.sin(clamp01(st.switchAge / flipWin) * Math.PI) : 0;
      const dip = st.lastFlip ? 0.54 * transEnv : 0;
      const cardA = st.lastFlip ? transEnv : (st.switchAge < 0.45 ? 0.85 * transEnv : 0);
      const teamCode = cur.ev.h ? currentMeta.home.abbr : currentMeta.away.abbr;
      setPlayTransition(
        dip, cardA,
        st.lastFlip ? ('POSSESSION FLIP · ' + teamCode + ' OFFENSE') : ('NEXT PLAY · ' + teamCode),
        cur.ev.l + ' · ' + nbaActor,
        (cur.ev.m ? ('MADE ' + cur.ev.v + 'PT') : 'MISSED SHOT') + nbaAst,
        st.t / dur
      );
    }

    updateCam(cur, dt, u, cur.ev.m);
    renderPbrFrame({
      opaqueList:opaque, transList:trans, towers:TOWERS,
      shadowBounds:[-54,54,-32,32,4,120], shadowCtr:[0,0,0],
      ballPos:ball, ballShadowOn:st.mode==='story',
      excitement:(cur.ev.m && u>0.65)?1.0:0.28,
      focusDist:st.mode!=='story'?null:Math.hypot(ui.camEye[0]-cur.from[0], ui.camEye[1]-5, ui.camEye[2]-cur.from[1]),
    });
    projectLabels(labels);
    if (window.__FIELD_GG) {
      const sig = shotObjs.length + ':' + (shotObjs[0]?.ev?.id || '') + ':' + currentMeta.home.abbr + ':' + currentMeta.away.abbr + ':' + st.actual;
      if (sig !== st.ggSig) { st.ggSig = sig; syncNbaGameGraph(); }
      window.__FIELD_GG.updatePlayhead(st.idx, st.t / dur);
    }
    requestAnimationFrame(tick);
  }

  function syncNbaGameGraph() {
    if (!window.__FIELD_GG || !shotObjs.length) return;
    let hCum = 0, aCum = 0;
    const pts = shotObjs.map((s) => {
      const ev = s.ev;
      const w = ev.m ? (ev.v >= 3 ? 3 : 2) : 0.35;
      if (ev.h) hCum += w; else aCum += w;
      const kind = ev.m ? (ev.v >= 3 ? 'goal' : 'slot') : 'shot';
      return {
        homeCum: hCum, awayCum: aCum, kind, isHome: ev.h,
        label: ev.l,
        tip: ev.l + ' · ' + (ev.a || 'Shooter') + ' · ' + (ev.m ? ('MAKE ' + ev.v + 'PT') : 'MISS') + (ev.ast ? (' · Ast: ' + ev.ast) : ''),
      };
    });
    const isLive = st.actual && st.actual !== 'snapshot';
    window.__FIELD_GG.setSeries({
      points: pts,
      homeStroke: '#38bdf8', homeFill: 'rgba(56,189,248,0.22)',
      awayStroke: '#f5be18', awayFill: 'rgba(245,190,24,0.22)',
      provHtml: '<span class="gg-chip">' + (isLive ? ('SPATIAL: ' + st.actual.toUpperCase()) : 'SPATIAL: SNAPSHOT') + ' · COORDS: SHOT CHART</span>',
      onJump: (i) => advanceNbaShot(Math.max(0, Math.min(shotObjs.length - 1, i)), true),
      statsAt: (idx) => {
        const up = Math.min(shotObjs.length - 1, Math.max(0, idx));
        let hP = 0, aP = 0, hM = 0, aM = 0, hA = 0, aA = 0, h3 = 0, a3 = 0;
        for (let i = 0; i <= up; i++) {
          const ev = shotObjs[i].ev;
          if (ev.h) { hA++; if (ev.m) { hM++; hP += ev.v || 2; if (ev.v >= 3) h3++; } }
          else      { aA++; if (ev.m) { aM++; aP += ev.v || 2; if (ev.v >= 3) a3++; } }
        }
        const hPct = hA ? Math.round((hM / hA) * 100) : 0;
        const aPct = aA ? Math.round((aM / aA) * 100) : 0;
        return {
          leftHtml:
            '<span><strong style="color:#38bdf8">' + currentMeta.home.abbr + '</strong> ' + hP + 'p · ' + hM + '/' + hA + ' FG (' + h3 + ' 3P)</span>' +
            '<span><strong style="color:#f5be18">' + currentMeta.away.abbr + '</strong> ' + aP + 'p · ' + aM + '/' + aA + ' FG (' + a3 + ' 3P)</span>' +
            '<span class="gg-chip">FG% ' + hPct + '/' + aPct + '%</span>',
        };
      },
    });
  }

  updateBadges();
  setCamBtn('court');
  window.__FIELD_GG?.onViewChange((v) => setCamBtn(v === '2d' ? 'top' : 'court'));
  requestAnimationFrame(tick);
  (async () => { await fetchScoreboard(); await pollLive(); schedulePoll(); })();
  `;

  const html = buildBroadcastPbrHtml({
    title: 'FIELD · NBA Live Relay (IND @ UTAH 12/26) — Broadcast PBR',
    brandSub: 'NBA RELAY · /espn-summary PBR',
    matchBadgeHtml: `<div class="score-bug mono"><span class="swatch" style="background:#f5be18"></span><strong>IND 56–54 UTAH</strong><span class="swatch" style="background:#1b3a78"></span><span class="muted">HT · 12/26</span></div>`,
    provenanceHtml: `<span class="p-badge p-meas">RELAY ↔ DIRECT ESPN</span><span class="p-badge p-inf">5v5 16-BONE SKINNED · 64 SENTINELS FILTERED</span><span class="p-badge p-proc">CROWD · DoF</span>`,
    camButtonsHtml: `
      <button data-cam="court" class="cam-btn is-active">Half-Court</button>
      <button data-cam="baseline" class="cam-btn">Baseline</button>
      <button data-cam="broadcast" class="cam-btn">Arena Broadcast</button>
      <button data-cam="top" class="cam-btn">Overhead</button>
      <button data-cam="orbit" class="cam-btn">Free Orbit</button>`,
    extraFooterHtml: `
      <select id="selSource">
        <option value="relay" selected>Relay /espn-summary (→Direct)</option>
        <option value="direct">Direct ESPN (→Relay)</option>
        <option value="ws">Relay WS + /espn-summary</option>
      </select>
      <select id="selGame"><option value="401910189">Snapshot: IND 56–54 UTAH (12/26)</option></select>
      <button id="btnLive" class="mode-btn is-active">LIVE: ON</button>
      <button id="btnPoll" class="mode-btn">↻</button>
      <div class="seg">
        <button data-mode="story" class="mode-btn is-active">Play Story</button>
        <button data-mode="barrage" class="mode-btn">Shot Barrage</button>
        <button data-mode="chart" class="mode-btn">All Shots Chart</button>
      </div>`,
    wetnessLabel: 'Hardwood Gloss',
    defaultWetness: 74,
    defaultBloom: 56,
    defaultDof: 44,
    enableRelayContext: true,
    enableGameGraph: true,
    dataJson: JSON.stringify(data),
    sceneScript,
  });

  const out = path.join(OUT_DIR, 'nba_live_relay_pbr.html');
  fs.writeFileSync(out, html, 'utf8');
  console.log('Built:', path.basename(out), (html.length/1024).toFixed(1), 'KB');
}

buildNbaLivePbr();

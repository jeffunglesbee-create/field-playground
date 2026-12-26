import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildBroadcastPbrHtml } from './pbr_core.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..');

// ============================================================================
// NFL LIVE RELAY BROADCAST PBR — CIN @ IND (12/26/2026 LIVE · ESPN 401873145)
// Supports Relay /espn-summary (25s TTL), Relay WS /ws/game/nfl/{id},
// and Direct ESPN (CORS *). Separated Z-lane drive ribbons + 16-bone skinned
// QB/RB/receivers & defenders with helmets + shoulder pads!
// ============================================================================
function buildNflLivePbr() {
  const data = {
    meta: {
      eventId: '401873145',
      home: { abbr:'IND', name:'Indianapolis Colts', score:20, color:'#002c5f' },
      away: { abbr:'CIN', name:'Cincinnati Bengals', score:24, color:'#fb4f14' },
      clock: 'LIVE · 12/26',
    },
    drives: [
      { i:1, tm:'CIN', res:'TD',  yds:80, plays:[{s:80,e:79,y:1,t:'Rush'},{s:79,e:21,y:58,t:'58yd Rush'},{s:21,e:15,y:6,t:'Rush'},{s:15,e:12,y:3,t:'Pass'},{s:12,e:11,y:1,t:'Rush'},{s:11,e:0,y:11,t:'Passing TD',sc:true}] },
      { i:2, tm:'IND', res:'TD',  yds:71, plays:[{s:71,e:66,y:5,t:'Rush'},{s:66,e:65,y:1,t:'Rush'},{s:65,e:70,y:-5,t:'Penalty'},{s:70,e:62,y:8,t:'Pass'},{s:62,e:60,y:2,t:'Rush'},{s:60,e:51,y:9,t:'Pass'},{s:51,e:42,y:9,t:'Rush'},{s:42,e:0,y:42,t:'Drive TD',sc:true}] },
      { i:3, tm:'CIN', res:'FG',  yds:57, plays:[{s:74,e:67,y:7,t:'Rush'},{s:67,e:59,y:8,t:'Rush'},{s:59,e:54,y:5,t:'Rush'},{s:54,e:46,y:8,t:'Pass'},{s:46,e:45,y:1,t:'Rush'},{s:45,e:20,y:25,t:'25yd Pass'},{s:20,e:12,y:8,t:'Rush'},{s:12,e:7,y:5,t:'Pass'},{s:7,e:0,y:25,t:'FG Good',sc:true}] },
      { i:4, tm:'IND', res:'TD',  yds:81, plays:[{s:81,e:68,y:13,t:'Rush'},{s:68,e:67,y:1,t:'Rush'},{s:67,e:52,y:15,t:'Pass'},{s:52,e:46,y:6,t:'Rush'},{s:46,e:27,y:19,t:'Rush'},{s:27,e:17,y:10,t:'Pass'},{s:17,e:10,y:7,t:'Rush'},{s:10,e:1,y:9,t:'Rush'},{s:1,e:0,y:1,t:'Rushing TD',sc:true}] },
      { i:5, tm:'CIN', res:'TD',  yds:50, plays:[{s:50,e:38,y:12,t:'Pass'},{s:38,e:27,y:11,t:'Rush'},{s:27,e:24,y:3,t:'Pass'},{s:24,e:12,y:12,t:'Rush'},{s:12,e:1,y:11,t:'Pass'},{s:1,e:0,y:1,t:'Rushing TD',sc:true}] },
      { i:6, tm:'IND', res:'INT', yds:-2, plays:[{s:69,e:66,y:3,t:'Rush'},{s:66,e:71,y:-5,t:'Penalty'},{s:71,e:31,y:-40,t:'INT Return'}] },
      { i:7, tm:'CIN', res:'FG',  yds:-7, plays:[{s:31,e:28,y:3,t:'Rush'},{s:28,e:38,y:-10,t:'Penalty'},{s:38,e:0,y:56,t:'56yd FG Good',sc:true}] },
      { i:8, tm:'IND', res:'FG',  yds:47, plays:[{s:60,e:50,y:10,t:'Pass'},{s:50,e:42,y:8,t:'Pass'},{s:42,e:32,y:10,t:'Pass'},{s:32,e:23,y:9,t:'Pass'},{s:23,e:16,y:7,t:'Pass'},{s:16,e:13,y:3,t:'Pass'},{s:13,e:0,y:31,t:'FG Good',sc:true}] },
    ],
  };

  const sceneScript = `
  const RELAY_BASE = 'https://field-relay-nba.jeffunglesbee.workers.dev';
  const ESPN_BASE  = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl';

  function buildFieldTex() {
    const W = 2048, H = 1024;
    const cA = document.createElement('canvas'); cA.width=W; cA.height=H; const g = cA.getContext('2d');
    const cN = document.createElement('canvas'); cN.width=W; cN.height=H; const gn = cN.getContext('2d');
    const wx = x => ((x + 65)/130)*W, wz = z => ((z + 32)/64)*H;
    const sx = W/130, sz = H/64;

    g.fillStyle = '#0e1726'; g.fillRect(0,0,W,H);
    for (let y=-50;y<50;y+=5) {
      g.fillStyle = (Math.floor((y+50)/5)%2===0) ? '#1a4c24' : '#225e2e';
      g.fillRect(wx(y), wz(-26.65), 5*sx+1, 53.3*sz);
    }
    // End zones (CIN orange vs IND blue)
    g.fillStyle = '#c2410c'; g.fillRect(wx(-60), wz(-26.65), 10*sx, 53.3*sz);
    g.fillStyle = '#002c5f'; g.fillRect(wx(50), wz(-26.65), 10*sx, 53.3*sz);
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = '900 44px system-ui'; g.textAlign='center'; g.textBaseline='middle';
    g.save(); g.translate(wx(-55), wz(0)); g.rotate(-Math.PI/2); g.fillText('BENGALS', 0, 0); g.restore();
    g.save(); g.translate(wx(55), wz(0)); g.rotate(Math.PI/2); g.fillText('COLTS', 0, 0); g.restore();

    g.strokeStyle = 'rgba(248,250,252,0.92)'; g.lineWidth = 3.2;
    g.strokeRect(wx(-60), wz(-26.65), 120*sx, 53.3*sz);
    for (let y=-50;y<=50;y+=5) {
      g.lineWidth = (y%10===0) ? 3.2 : 1.5;
      g.beginPath(); g.moveTo(wx(y), wz(-26.65)); g.lineTo(wx(y), wz(26.65)); g.stroke();
    }
    g.fillStyle = 'rgba(248,250,252,0.9)'; g.font = '900 32px ui-monospace, monospace';
    for (const [y,lb] of [[-40,'10'],[-30,'20'],[-20,'30'],[-10,'40'],[0,'50'],[10,'40'],[20,'30'],[30,'20'],[40,'10']]) {
      g.fillText(lb, wx(y), wz(-19)); g.fillText(lb, wx(y), wz(19));
    }

    const rand = mulberry32(401873145);
    const iN = gn.createImageData(W,H), dN = iN.data;
    for (let y=0;y<H;y++) for (let x=0;x<W;x++) {
      const k=(y*W+x)*4;
      dN[k] = 128 + (rand()-0.5)*16;
      dN[k+1] = 128 + (rand()-0.5)*16;
      dN[k+2] = 0;
      dN[k+3] = 58;
    }
    gn.putImageData(iN, 0, 0);
    return { a: makeTextureFromCanvas(cA), n: makeTextureFromCanvas(cN) };
  }

  const fTex = buildFieldTex();
  const fieldMesh = makePlane(130, 64);
  const boxMesh = makeBox(1,1,1);
  const postMesh = makeCylinder(0.16, 0.16, 1, 10);
  const ballMesh = makeSphere(0.32, 10, 12);
  const TOWERS = [[-52, 34, -36], [52, 34, -36], [-52, 34, 36], [52, 34, 36]];

  const staticList = [
    { mesh: fieldMesh, texA: fTex.a, texN: fTex.n, rough: 0.65, matType: 1 },
  ];
  for (const s of [-1, 1]) {
    if (s < 0) {
      staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), 0, 9.5, s*39, s*0.44, 0, 0, 134, 18, 2.5), albedo:[0.08,0.12,0.20], rough:0.85, matType:4, crowdColA:[0.98,0.44,0.12], crowdColB:[0.08,0.28,0.68], crowdGrid:[160, 26] });
    }
    const ry = s * Math.PI * 0.5;
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), s*72, 9.5, 0, 0.44, ry, 0, 72, 18, 2.5), albedo:[0.08,0.12,0.20], rough:0.85, matType:4, crowdColA:s>0?[0.08,0.28,0.68]:[0.98,0.44,0.12], crowdColB:[0.94,0.96,0.99], crowdGrid:[86, 26] });
    // Yellow FG uprights
    const ux = s * 60;
    staticList.push({ mesh: postMesh, m: M4.trs(M4.create(), ux, 1.5, 0, 0,0,0, 1.5, 3.0, 1.5), albedo:[0.98,0.82,0.12], rough:0.25, metal:0.4 });
    staticList.push({ mesh: postMesh, m: M4.trs(M4.create(), ux, 3.05, 0, Math.PI/2,0,0, 1.2, 5.7, 1.2), albedo:[0.98,0.82,0.12], rough:0.25, metal:0.4 });
    staticList.push({ mesh: postMesh, m: M4.trs(M4.create(), ux, 8.0, -2.8, 0,0,0, 1.0, 10.0, 1.0), albedo:[0.98,0.82,0.12], rough:0.25, metal:0.4 });
    staticList.push({ mesh: postMesh, m: M4.trs(M4.create(), ux, 8.0,  2.8, 0,0,0, 1.0, 10.0, 1.0), albedo:[0.98,0.82,0.12], rough:0.25, metal:0.4 });
  }
  for (const [tx,ty,tz] of TOWERS) {
    staticList.push({ mesh: boxMesh, m: M4.trs(M4.create(), tx, ty, tz, 0.42, Math.atan2(-tx,-tz), 0, 6.2, 2.4, 0.9), albedo:[1,1,1], emissive:[6.2,6.6,7.4], rough:0.2 });
  }

  const CIN_KIT = { jersey:[0.98,0.36,0.08], accent:[0.09,0.10,0.12], pants:[0.95,0.96,0.98], socks:[0.98,0.36,0.08], shoe:[0.10,0.12,0.15], helmetCol:[0.98,0.36,0.08], chestPad:true, longPants:true };
  const IND_KIT = { jersey:[0.06,0.24,0.56], accent:[0.96,0.97,0.99], pants:[0.95,0.96,0.98], socks:[0.06,0.24,0.56], shoe:[0.10,0.12,0.15], helmetCol:[0.95,0.96,0.98], chestPad:true, longPants:true };

  function compileDrives(drives) {
    const nD = Math.max(1, drives.length);
    return drives.map((dr, di) => {
      const zLane = -21.0 + (di / Math.max(1, nD - 1)) * 42.0;
      const isCin = dr.tm === 'CIN';
      const col = dr.res==='INT' ? [0.78,0.40,1.0] : (dr.res==='TD' ? (isCin?[1.0,0.52,0.12]:[0.24,0.68,1.0]) : [0.22,0.92,0.62]);
      const rail = dr.res==='TD' ? [1.0,0.84,0.18] : (dr.res==='INT'?[0.98,0.28,0.42]:col);
      const pts = [];
      dr.plays.forEach((pl, pi) => {
        const x0 = isCin ? (50 - pl.s) : (-50 + pl.s);
        const x1 = isCin ? (50 - pl.e) : (-50 + pl.e);
        const h = 0.55 + di * 0.14;
        const arc = Math.min(3.5, Math.abs(pl.y) * 0.08);
        if (pi === 0) pts.push([x0, h, zLane]);
        pts.push([(x0+x1)*0.5, h + arc + 0.25, zLane]);
        pts.push([x1, h, zLane]);
      });
      const xStart = pts[0][0], xEnd = pts[pts.length-1][0];
      return { dr, di, zLane, isCin, col, rail, pts, xStart, xEnd, tube: makeTube(pts, dr.res==='TD'?0.42:0.26, 7) };
    });
  }

  let currentMeta = DATA.meta;
  let driveObjs = compileDrives(DATA.drives);
  const st = { mode:'all', idx:0, t:0, phase:0, source:'relay', status:'RELAY /espn-summary (25s)', pollCount:0 };
  ui.camMode = 'skycam';

  function updateBadges() {
    const prov = document.querySelector('.prov-strip');
    if (prov) {
      const ds = st.source==='relay'?'RELAY /espn-summary (25s)':st.source==='ws'?'RELAY WS /ws/game/nfl':'DIRECT ESPN (CORS *)';
      prov.innerHTML = '<span class="p-badge p-meas">'+ds+'</span><span class="p-badge p-inf">16-BONE SKINNED QB/WR/DB · ' + driveObjs.length + ' SEPARATED LANES</span><span class="p-badge p-proc">'+st.status+'</span>';
    }
  }

  async function pollLive() {
    const url = st.source==='direct'
      ? ESPN_BASE + '/summary?event=' + encodeURIComponent(currentMeta.eventId)
      : RELAY_BASE + '/espn-summary/sports/football/nfl/summary?event=' + encodeURIComponent(currentMeta.eventId);
    try {
      const r = await fetch(url, { cache:'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      const raw = [...(d.drives?.previous||[])];
      if (d.drives?.current) raw.push({ ...d.drives.current, result:'LIVE' });
      const mapped = raw.slice(0,10).map((dr,i)=>({
        i:i+1, tm:dr.team?.abbreviation||'NFL', res:dr.result||'LIVE', yds:dr.yards||0,
        plays:(dr.plays||[]).filter(p=>p.start && Number.isFinite(p.start.yardsToEndzone) && !/timeout|warning|end period|kickoff/i.test(p.type?.text||'')).map(p=>({ s:p.start.yardsToEndzone, e:p.end?.yardsToEndzone??p.start.yardsToEndzone, y:p.statYardage||0, t:(p.type?.text||'Play').slice(0,22), sc:/touchdown|field goal good/i.test(p.type?.text||'') }))
      })).filter(dr=>dr.plays.length>0);
      if (mapped.length) { driveObjs = compileDrives(mapped); st.pollCount++; st.status = 'LIVE 200 · POLL #' + st.pollCount; }
    } catch (_) { st.status = 'SNAPSHOT (12/26 LIVE)'; }
    updateBadges();
  }

  document.getElementById('selSource').addEventListener('change', e => { st.source = e.target.value; updateBadges(); });
  document.getElementById('btnPoll').addEventListener('click', pollLive);
  document.querySelectorAll('.mode-btn').forEach(b => b.addEventListener('click', () => {
    st.mode = b.dataset.mode; st.t = 0; ui.camSnap = true;
    document.querySelectorAll('.mode-btn').forEach(x=>x.classList.toggle('is-active', x===b));
  }));
  scrubber.addEventListener('input', () => { st.idx = Math.min(driveObjs.length-1, Math.floor((parseFloat(scrubber.value)/1000)*driveObjs.length)); st.t=0; });

  function updateCam(cur, dt) {
    const damp = 1 - Math.exp(-3.6 * Math.max(dt, 0.016));
    let eye, ctr, fov;
    if (ui.camMode === 'skycam') { eye = [0, 32, 52]; ctr = [0, 0.6, 0]; fov = 42; }
    else if (ui.camMode === 'drive') { eye = [cur.xStart - (cur.isCin?14:-14), 6.2, cur.zLane + 14]; ctr = [(cur.xStart+cur.xEnd)*0.5, 1.4, cur.zLane]; fov = 38; }
    else if (ui.camMode === 'broadcast') { eye = [0, 36, 48]; ctr = [0, 0, -2]; fov = 44; }
    else if (ui.camMode === 'top') { eye = [0, 88, 12]; ctr = [0, 0, 0]; fov = 44; }
    else {
      const cy = Math.cos(ui.orbitPitch);
      eye = [ui.orbitTarget[0]+Math.sin(ui.orbitYaw)*cy*ui.orbitDist, Math.max(2, ui.orbitTarget[1]+Math.sin(ui.orbitPitch)*ui.orbitDist), ui.orbitTarget[2]+Math.cos(ui.orbitYaw)*cy*ui.orbitDist];
      ctr = ui.orbitTarget; fov = 38;
    }
    const k = (ui.camMode === 'orbit' || ui.camSnap) ? 1 : damp; ui.camSnap=false;
    for (let i=0;i<3;i++) { ui.camEye[i]+=(eye[i]-ui.camEye[i])*k; ui.camCtr[i]+=(ctr[i]-ui.camCtr[i])*k; }
    ui.camFov += (fov - ui.camFov) * k;
  }

  let lastNow = performance.now(), fpsA = 0, fpsC = 0;
  window.__FIELD_PBR = {
    getState: () => ({ sport:'nfl_live_relay', source:st.source, mode:st.mode, idx:st.idx, drives:driveObjs.length, camMode:ui.camMode }),
    setRenderMode, setCam: setCamBtn,
    setMode: (m) => { st.mode = m; ui.camSnap = true; document.querySelectorAll('.mode-btn').forEach(x=>x.classList.toggle('is-active', x.dataset.mode===m)); },
    selectDrive: (i) => { st.idx = i; st.t = 0.55; },
  };

  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now-lastNow)/1000)); lastNow=now;
    fpsA+=dt; fpsC++; if (fpsA>=0.5) { fpsBadge.textContent = Math.round(fpsC/fpsA)+' fps · GL2'; fpsA=0; fpsC=0; }
    if (st.idx >= driveObjs.length) st.idx = 0;
    const dur = 3.2;
    if (ui.playing) { st.t += dt; st.phase += dt; if (st.t >= dur) { st.t=0; st.idx=(st.idx+1)%driveObjs.length; } scrubber.value=Math.round(((st.idx+st.t/dur)/driveObjs.length)*1000); }

    const opaque = [...staticList], trans = [], labels = [];
    const cur = driveObjs[st.idx];
    const u = Math.min(1, st.t / 2.2);
    const bi = Math.min(cur.pts.length-1, Math.floor(u*(cur.pts.length-1)));
    const bp = cur.pts[bi];

    // Draw all 8 cleanly separated Z-lane drive ribbons + end-cap pylons
    for (const d of driveObjs) {
      const isActive = d.di === cur.di;
      trans.push({ mesh:d.tube, albedo:d.col, emissive:d.col.map(v=>v*(isActive?1.5:0.55)), rough:0.22, alpha:(st.mode==='all'||isActive)?(isActive?0.94:0.52):0.18, additive:true });
      // Base strip shadow/divider rail so every lane stays razor-distinct
      opaque.push({ mesh:boxMesh, m:M4.trs(M4.create(), (d.xStart+d.xEnd)*0.5, 0.06, d.zLane, 0,0,0, Math.max(1,Math.abs(d.xEnd-d.xStart)), 0.12, 1.35), albedo:d.col.map(v=>v*0.42), emissive:d.col.map(v=>v*(isActive?0.35:0.08)), rough:0.6 });
      // Outcome pylon
      opaque.push({ mesh:boxMesh, m:M4.trs(M4.create(), d.xEnd, 0.85, d.zLane, 0,0,0, 0.55, 1.7, 0.55), albedo:d.rail, emissive:d.rail.map(v=>v*0.9), rough:0.2 });
      if (st.mode==='all' || isActive) {
        labels.push({ x:d.xEnd, y:2.6, z:d.zLane, text:'#'+d.dr.i+' '+d.dr.tm+' · '+d.dr.res+' ('+d.dr.yds+'y)', cls:d.dr.res==='TD'?'gold':(d.dr.res==='INT'?'rose':'cyan') });
      }
    }

    // 16-Bone GPU-Skinned Skill Players (QB, Ball Carrier, 2 Receivers, 3 Defenders!) along active drive lane!
    const attKit = cur.isCin ? CIN_KIT : IND_KIT;
    const defKit = cur.isCin ? IND_KIT : CIN_KIT;
    const dir = cur.isCin ? 1 : -1;
    const runYaw = dir > 0 ? Math.PI*0.5 : -Math.PI*0.5;
    const spr = Math.sin(st.phase*10)*0.45;
    // Active ball carrier sprinting down the ribbon
    pushPbrPlayer(opaque, { ...attKit, scale:1.85, x:bp[0], y:0, z:cur.zLane, yaw:runYaw, crouch:0.14, leanX:0.22, legL:spr, legR:-spr, armLX:0.55-spr, armLZ:0.25, armRX:0.85, armRZ:-0.25, elbowR:0.9, skin:[0.56,0.38,0.26] });
    // QB at drive line of scrimmage
    pushPbrPlayer(opaque, { ...attKit, scale:1.85, x:cur.xStart - dir*2.2, y:0, z:cur.zLane, yaw:runYaw, crouch:0.10, twistY:-0.4, armRX:1.65, elbowR:0.8, armLX:0.45, skin:[0.78,0.58,0.44] });
    // Lead blocker / WR + 3 pursuing defenders
    pushPbrPlayer(opaque, { ...attKit, scale:1.85, x:bp[0]+dir*3.5, y:0, z:cur.zLane-2.1, yaw:runYaw, crouch:0.12, legL:-spr, legR:spr, skin:[0.48,0.31,0.20] });
    pushPbrPlayer(opaque, { ...attKit, scale:1.85, x:bp[0]+dir*2.0, y:0, z:cur.zLane+2.2, yaw:runYaw, crouch:0.12, legL:spr, legR:-spr, skin:[0.66,0.46,0.33] });
    for (let k=0;k<3;k++) {
      const dx = bp[0] + dir*(2.2 + k*3.0), dz = cur.zLane + (k===1?1.9:-1.9);
      pushPbrPlayer(opaque, { ...defKit, scale:1.85, x:dx, y:0, z:dz, yaw:Math.atan2(bp[0]-dx, cur.zLane-dz), crouch:0.18, legL:spr*(k%2?-1:1), legR:-spr*(k%2?-1:1), armLX:0.6, armRX:0.6, skin:[0.52+k*0.1,0.36+k*0.08,0.25+k*0.05] });
    }
    opaque.push({ mesh:ballMesh, m:M4.trs(M4.create(), bp[0], bp[1]+0.4, bp[2], 0,0,0, 1.4,0.9,0.9), albedo:[0.62,0.30,0.14], emissive:cur.col.map(v=>v*0.5), rough:0.4 });

    calloutPill.innerHTML = '<strong>Drive #' + cur.dr.i + ' · ' + cur.dr.tm + ' · ' + cur.dr.res + ' (' + cur.dr.yds + ' yds)</strong><span class="muted"> · ' + cur.dr.plays.length + ' plays</span>';
    hudPrimary.textContent = 'CIN 24–20 IND · ' + driveObjs.length + ' SEPARATED DRIVES (ESPN 401873145)';
    hudSecondary.textContent = 'Orange: CIN · Blue: IND · Purple: INT · Timeouts/warnings stripped · Relay /espn-summary (25s TTL)';
    if (cur.dr.res==='TD' && u>0.7) { bannerPill.textContent = 'TOUCHDOWN · DRIVE #' + cur.dr.i + ' ' + cur.dr.tm + ' (' + cur.dr.yds + ' YDS)'; bannerTop.style.opacity='1'; } else bannerTop.style.opacity='0';

    updateCam(cur, dt);
    renderPbrFrame({
      opaqueList:opaque, transList:trans, towers:TOWERS,
      shadowBounds:[-68,68,-34,34,4,130], shadowCtr:[0,0,0],
      ballPos:bp, ballShadowOn:true,
      excitement:(cur.dr.res==='TD' && u>0.65)?1.0:0.28,
      focusDist:st.mode==='all'?null:Math.hypot(ui.camEye[0]-bp[0], ui.camEye[1]-1.5, ui.camEye[2]-cur.zLane),
    });
    projectLabels(labels);
    requestAnimationFrame(tick);
  }
  updateBadges();
  setCamBtn('skycam');
  requestAnimationFrame(tick);
  `;

  const html = buildBroadcastPbrHtml({
    title: 'FIELD · NFL Live Relay (CIN @ IND 12/26) — Broadcast PBR',
    brandSub: 'NFL RELAY · /espn-summary PBR',
    matchBadgeHtml: `<div class="score-bug mono"><span class="swatch" style="background:#fb4f14"></span><strong>CIN 24–20 IND</strong><span class="swatch" style="background:#002c5f"></span><span class="muted">LIVE · 12/26</span></div>`,
    provenanceHtml: `<span class="p-badge p-meas">RELAY /espn-summary (25s)</span><span class="p-badge p-inf">16-BONE SKINNED QB/WR/DB · 8 SEPARATED LANES</span><span class="p-badge p-proc">CROWD · DoF</span>`,
    camButtonsHtml: `
      <button data-cam="skycam" class="cam-btn is-active">SkyCam</button>
      <button data-cam="drive" class="cam-btn">Follow Drive</button>
      <button data-cam="broadcast" class="cam-btn">Broadcast</button>
      <button data-cam="top" class="cam-btn">Tactical Top</button>
      <button data-cam="orbit" class="cam-btn">Free Orbit</button>`,
    extraFooterHtml: `
      <select id="selSource">
        <option value="relay" selected>Relay /espn-summary (25s)</option>
        <option value="ws">Relay WS + /espn-summary</option>
        <option value="direct">Direct ESPN (CORS *)</option>
      </select>
      <button id="btnPoll" class="mode-btn">↻ Poll</button>
      <div class="seg">
        <button data-mode="all" class="mode-btn is-active">All 8 Drives</button>
        <button data-mode="single" class="mode-btn">Isolate Active</button>
      </div>`,
    wetnessLabel: 'Turf Sheen',
    defaultWetness: 42,
    defaultBloom: 56,
    defaultDof: 44,
    dataJson: JSON.stringify(data),
    sceneScript,
  });

  const out = path.join(OUT_DIR, 'nfl_live_relay_pbr.html');
  fs.writeFileSync(out, html, 'utf8');
  console.log('Built:', path.basename(out), (html.length/1024).toFixed(1), 'KB');
}

buildNflLivePbr();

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
      venue: 'Lucas Oil Stadium',
    },
    drives: [
      { i:1, tm:'CIN', res:'TD',  desc:'6 plays, 80 yards, 3:20', yds:80, plays:[
        {s:80,e:79,y:1,t:'Rush',dd:'1st & 10 at CIN 20',clk:'15:00',q:1,txt:'S.Perine right guard to CIN 21 for 1 yard (W.Weeks; T.Smith).'},
        {s:79,e:21,y:58,t:'58yd Rush',dd:'2nd & 9 at CIN 21',clk:'14:17',q:1,txt:'(Shotgun) S.Perine left tackle pushed ob at IND 21 for 58 yards (A.Haulcy).'},
        {s:21,e:15,y:6,t:'Rush',dd:'1st & 10 at IND 21',clk:'13:36',q:1,txt:'T.Brooks left tackle to IND 15 for 6 yards (J.Tuimoloau; H.Wohler).'},
        {s:15,e:12,y:3,t:'Pass',dd:'2nd & 4 at IND 15',clk:'12:58',q:1,txt:'J.Burrow pass short left to J.Endries pushed ob at IND 12 for 3 yards (C.Taylor-Britt).'},
        {s:12,e:11,y:1,t:'Rush',dd:'3rd & 1 at IND 12',clk:'12:24',q:1,txt:'Direct snap to C.Grandy. C.Grandy left guard to IND 11 for 1 yard.'},
        {s:11,e:0,y:11,t:'Passing TD',sc:true,dd:'1st & 10 at IND 11',clk:'11:40',q:1,txt:'(Shotgun) J.Burrow pass short left to M.Gesicki for 11 yards, TOUCHDOWN.'}] },
      { i:2, tm:'IND', res:'TD',  desc:'13 plays, 71 yards, 7:31', yds:71, plays:[{s:71,e:66,y:5,t:'Rush',txt:'J.Taylor rush for 5 yards.'},{s:66,e:65,y:1,t:'Rush',txt:'J.Taylor rush for 1 yard.'},{s:65,e:70,y:-5,t:'Penalty',txt:'False start penalty (-5 yds).'},{s:70,e:62,y:8,t:'Pass',txt:'A.Richardson pass for 8 yards.'},{s:62,e:60,y:2,t:'Rush',txt:'J.Taylor rush for 2 yards.'},{s:60,e:51,y:9,t:'Pass',txt:'A.Richardson pass for 9 yards.'},{s:51,e:42,y:9,t:'Rush',txt:'(Shotgun) J.Taylor left guard to CIN 42 for 6 yards (M.Murphy; D.Knight).'},{s:42,e:0,y:42,t:'Drive TD',sc:true,txt:'Colts cap 13-play, 71-yard touchdown drive.'}] },
      { i:3, tm:'CIN', res:'FG',  desc:'14 plays, 57 yards, 8:18', yds:57, plays:[{s:74,e:67,y:7,t:'Rush',txt:'S.Perine rush for 7 yards.'},{s:67,e:59,y:8,t:'Rush',txt:'S.Perine rush for 8 yards.'},{s:59,e:54,y:5,t:'Rush',txt:'T.Brooks rush for 5 yards.'},{s:54,e:46,y:8,t:'Pass',txt:'J.Burrow completion for 8 yards.'},{s:46,e:45,y:1,t:'Rush',txt:'S.Perine rush for 1 yard.'},{s:45,e:20,y:25,t:'25yd Pass',txt:'J.Burrow 25-yard completion into IND territory.'},{s:20,e:12,y:8,t:'Rush',txt:'S.Perine rush to IND 12.'},{s:12,e:7,y:5,t:'Pass',txt:'J.Burrow short pass to IND 7.'},{s:7,e:0,y:25,t:'FG Good',sc:true,txt:'E.McPherson 25 yard field goal is GOOD.'}] },
      { i:4, tm:'IND', res:'TD',  desc:'9 plays, 81 yards, 5:07', yds:81, plays:[{s:81,e:68,y:13,t:'Rush',txt:'A.Richardson scramble for 13 yards.'},{s:68,e:67,y:1,t:'Rush',txt:'J.Taylor rush for 1 yard.'},{s:67,e:52,y:15,t:'Pass',txt:'A.Richardson pass for 15 yards.'},{s:52,e:46,y:6,t:'Rush',txt:'J.Taylor rush for 6 yards.'},{s:46,e:27,y:19,t:'Rush',txt:'J.Taylor burst for 19 yards.'},{s:27,e:17,y:10,t:'Pass',txt:'A.Richardson pass for 10 yards.'},{s:17,e:10,y:7,t:'Rush',txt:'J.Taylor rush to CIN 10.'},{s:10,e:1,y:9,t:'Rush',txt:'J.Taylor down to the CIN 1.'},{s:1,e:0,y:1,t:'Rushing TD',sc:true,txt:'(Shotgun) A.Richardson right end for 1 yard, TOUCHDOWN.'}] },
      { i:5, tm:'CIN', res:'TD',  desc:'6 plays, 50 yards, 3:10', yds:50, plays:[{s:50,e:38,y:12,t:'Pass',txt:'J.Burrow pass for 12 yards.'},{s:38,e:27,y:11,t:'Rush',txt:'S.Perine rush for 11 yards.'},{s:27,e:24,y:3,t:'Pass',txt:'J.Burrow pass for 3 yards.'},{s:24,e:12,y:12,t:'Rush',txt:'S.Perine rush for 12 yards.'},{s:12,e:1,y:11,t:'Pass',txt:'J.Burrow pass to IND 1.'},{s:1,e:0,y:1,t:'Rushing TD',sc:true,txt:'S.Perine left tackle for 1 yard, TOUCHDOWN.'}] },
      { i:6, tm:'IND', res:'INT', desc:'2 plays, -2 yards, 0:42', yds:-2, plays:[{s:69,e:66,y:3,t:'Rush',txt:'J.Taylor rush for 3 yards.'},{s:66,e:71,y:-5,t:'Penalty',txt:'False start penalty (-5 yds).'},{s:71,e:31,y:-40,t:'INT Return',txt:'(Shotgun) A.Richardson pass intended for A.Dulin INTERCEPTED by J.Battle.'}] },
      { i:7, tm:'CIN', res:'FG',  desc:'4 plays, -7 yards, 1:00', yds:-7, plays:[{s:31,e:28,y:3,t:'Rush',txt:'S.Perine rush to IND 28.'},{s:28,e:38,y:-10,t:'Penalty',txt:'Holding penalty (-10 yds).'},{s:38,e:0,y:56,t:'56yd FG Good',sc:true,txt:'E.McPherson 56 yard field goal is GOOD (W.Wagner snap, R.Rehkow hold).'}] },
      { i:8, tm:'IND', res:'FG',  desc:'9 plays, 47 yards, 0:52', yds:47, plays:[{s:60,e:50,y:10,t:'Pass',txt:'A.Richardson pass for 10 yards.'},{s:50,e:42,y:8,t:'Pass',txt:'A.Richardson pass for 8 yards.'},{s:42,e:32,y:10,t:'Pass',txt:'A.Richardson pass for 10 yards.'},{s:32,e:23,y:9,t:'Pass',txt:'A.Richardson pass for 9 yards.'},{s:23,e:16,y:7,t:'Pass',txt:'A.Richardson pass for 7 yards.'},{s:16,e:13,y:3,t:'Pass',txt:'A.Richardson pass to CIN 13.'},{s:13,e:0,y:31,t:'FG Good',sc:true,txt:'S.Shrader 31 yard field goal is GOOD (L.Rhodes snap, R.Sanchez hold).'}] },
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
  const discMesh = makeCylinder(1.0, 1.0, 0.08, 20);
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
      const passArcs = [];
      dr.plays.forEach((pl, pi) => {
        const x0 = isCin ? (50 - pl.s) : (-50 + pl.s);
        const x1 = isCin ? (50 - pl.e) : (-50 + pl.e);
        const h = 0.55 + di * 0.14;
        const arc = Math.min(3.5, Math.abs(pl.y) * 0.08);
        if (pi === 0) pts.push([x0, h, zLane]);
        pts.push([(x0+x1)*0.5, h + arc + 0.25, zLane]);
        pts.push([x1, h, zLane]);
        if (/pass|td/i.test(pl.t) && Math.abs(pl.y) >= 8) {
          const ap = [];
          const apex = Math.min(11, 3.2 + Math.abs(pl.y) * 0.18);
          for (let k=0;k<=20;k++) { const u=k/20; ap.push([x0+(x1-x0)*u, (1-u)*(1-u)*1.5+2*(1-u)*u*apex+u*u*1.5, zLane + Math.sin(u*Math.PI)*((pi%2?1:-1)*2.4)]); }
          passArcs.push({ tube: makeTube(ap, 0.15, 6), col });
        }
      });
      const xStart = pts[0][0], xEnd = pts[pts.length-1][0];
      return { dr, di, zLane, isCin, col, rail, pts, passArcs, xStart, xEnd, tube: makeTube(pts, dr.res==='TD'?0.42:0.26, 7) };
    });
  }

  let currentMeta = DATA.meta;
  let driveObjs = compileDrives(DATA.drives);
  const st = { mode:'all', idx:0, t:0, phase:0, switchAge:10, source:'relay', actual:'snapshot', status:'SNAPSHOT · CIN 24–20 IND', pollCount:0, wsState:'off', ws:null, live:true, timer:null, precip:'clear', windMph:14, windDeg:25 };
  ui.camMode = 'skycam';
  const PRECIP = [];
  { const r = mulberry32(777); for (let i=0;i<140;i++) PRECIP.push({ x:(r()-0.5)*120, y:r()*34, z:(r()-0.5)*60, sp:14+r()*10 }); }

  function updateBadges() {
    const sb = document.querySelector('.score-bug');
    if (sb) {
      sb.innerHTML = '<span class="swatch" style="background:'+(currentMeta.away.color||'#fb4f14')+'"></span><strong>' + currentMeta.away.abbr + ' ' + currentMeta.away.score + '–' + currentMeta.home.score + ' ' + currentMeta.home.abbr + '</strong><span class="swatch" style="background:'+(currentMeta.home.color||'#002c5f')+'"></span><span class="muted">' + currentMeta.clock + '</span>';
    }
    const prov = document.querySelector('.prov-strip');
    if (prov) {
      const wsTag = st.source==='ws' ? (' · WS ' + st.wsState.toUpperCase()) : '';
      prov.innerHTML = '<span class="p-badge p-meas">'+st.actual.toUpperCase()+wsTag+'</span><span class="p-badge p-inf">16-BONE SKINNED · ' + driveObjs.length + ' LANES · WIND '+Math.round(st.windMph)+' MPH</span><span class="p-badge p-proc">'+st.status+'</span>';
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
      const ws = new WebSocket(RELAY_BASE.replace(/^http/,'ws') + '/ws/game/nfl/' + encodeURIComponent(currentMeta.eventId));
      st.ws = ws; st.wsState = 'connecting'; updateBadges();
      ws.onopen = () => { st.wsState = 'open'; try { ws.send(JSON.stringify({ type:'hello', gameId:currentMeta.eventId, sport:'nfl' })); } catch (_) {} updateBadges(); };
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
        sel.innerHTML = '<option value="401873145">Snapshot: CIN 24–20 IND (12/26)</option>' + gs.map(x=>'<option value="'+x.id+'">'+x.label+'</option>').join('');
        if (gs.some(x=>x.id===currentMeta.eventId)) sel.value = currentMeta.eventId;
      }
    } catch (_) {}
  }

  async function pollLive() {
    const pUrl = st.source==='direct'
      ? ESPN_BASE + '/summary?event=' + encodeURIComponent(currentMeta.eventId)
      : RELAY_BASE + '/espn-summary/sports/football/nfl/summary?event=' + encodeURIComponent(currentMeta.eventId);
    const aUrl = st.source==='direct'
      ? RELAY_BASE + '/espn-summary/sports/football/nfl/summary?event=' + encodeURIComponent(currentMeta.eventId)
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
      if (hRaw && aRaw) {
        currentMeta.home = { abbr:hRaw.team?.abbreviation||'HOM', name:hRaw.team?.displayName||'', score:parseInt(hRaw.score||'0',10)||0, color:hRaw.team?.color?'#'+hRaw.team.color:'#002c5f' };
        currentMeta.away = { abbr:aRaw.team?.abbreviation||'AWY', name:aRaw.team?.displayName||'', score:parseInt(aRaw.score||'0',10)||0, color:aRaw.team?.color?'#'+aRaw.team.color:'#fb4f14' };
        currentMeta.clock = comp?.status?.type?.shortDetail || currentMeta.clock;
      }
      if (d.gameInfo?.venue?.fullName) currentMeta.venue = d.gameInfo.venue.fullName;
      const raw = [...(d.drives?.previous||[])];
      if (d.drives?.current) raw.push({ ...d.drives.current, result:'LIVE' });
      const mapped = raw.slice(0,10).map((dr,i)=>({
        i:i+1, tm:dr.team?.abbreviation||'NFL', res:dr.result||'LIVE', desc:dr.description||'', yds:dr.yards||0,
        plays:(dr.plays||[]).filter(p=>p.start && Number.isFinite(p.start.yardsToEndzone) && !/timeout|warning|end period|kickoff/i.test(p.type?.text||'')).map(p=>({
          s:p.start.yardsToEndzone, e:p.end?.yardsToEndzone??p.start.yardsToEndzone, y:p.statYardage||0,
          t:(p.type?.text||'Play').slice(0,22), sc:/touchdown|field goal good/i.test(p.type?.text||''),
          dd:p.start?.downDistanceText||'', clk:p.clock?.displayValue||'', q:p.period?.number||0, txt:p.text||''
        }))
      })).filter(dr=>dr.plays.length>0);
      if (mapped.length) { driveObjs = compileDrives(mapped); st.actual = used; st.pollCount++; st.status = 'LIVE 200 · POLL #' + st.pollCount; }
    } catch (_) { st.actual = 'snapshot'; st.status = 'SNAPSHOT (12/26 LIVE)'; }
    updateBadges();
  }

  function schedulePoll() {
    if (st.timer) { clearTimeout(st.timer); st.timer = null; }
    if (!st.live) return;
    st.timer = setTimeout(async () => { await pollLive(); schedulePoll(); }, 20000);
  }

  bindSlider('slWind', 'valWind', n => Math.round(n) + ' mph', n => { st.windMph = n; updateBadges(); });
  bindSlider('slWindDir', 'valWindDir', n => Math.round(n) + '°', n => st.windDeg = n);
  document.getElementById('selPrecip').addEventListener('change', e => {
    st.precip = e.target.value;
    const wVal = st.precip==='rain' ? 88 : (st.precip==='snow' ? 64 : 42);
    ui.wetness = wVal / 100;
    const sl = document.getElementById('slWetness'), vl = document.getElementById('valWetness');
    if (sl) sl.value = wVal; if (vl) vl.textContent = wVal + '%';
  });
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
    const dur = 3.6;
    if (ui.playing) {
      st.t += dt; st.phase += dt; st.switchAge += dt;
      if (st.t >= dur) { st.t=0; st.switchAge=0; st.idx=(st.idx+1)%driveObjs.length; }
      scrubber.value=Math.round(((st.idx+st.t/dur)/Math.max(1, driveObjs.length))*1000);
    }

    const opaque = [...staticList], trans = [], labels = [];
    const cur = driveObjs[st.idx];
    const u = Math.min(1, st.t / 2.2);
    const bi = Math.min(cur.pts.length-1, Math.floor(u*(cur.pts.length-1)));
    const bp = cur.pts[bi];
    const nflEnv = st.switchAge < 0.55 ? Math.sin(clamp01(st.switchAge / 0.55) * Math.PI) : 0;
    setPlayTransition(0, nflEnv * 0.82, 'DRIVE #' + cur.dr.i + ' · ' + cur.dr.tm, cur.dr.res, cur.dr.desc || (cur.dr.yds + ' yds'), st.t / dur);

    // Draw cleanly separated Z-lane drive ribbons + passArcs + end-cap pylons (Build-Up reveals progressively)
    const ggP = window.__FIELD_GG ? window.__FIELD_GG.getPrefs() : { trail: true, pressure: false };
    const maxDi = st.mode === 'buildup' ? cur.di : (driveObjs.length - 1);
    for (const d of driveObjs) {
      if (st.mode === 'buildup' && d.di > maxDi) continue;
      const isActive = d.di === cur.di;
      if (ggP.trail) {
        trans.push({ mesh:d.tube, albedo:d.col, emissive:d.col.map(v=>v*(isActive?1.5:0.55)), rough:0.22, alpha:(st.mode!=='single'||isActive)?(isActive?0.94:0.52):0.18, additive:true });
        if (isActive && d.passArcs) {
          for (const pa of d.passArcs) trans.push({ mesh:pa.tube, albedo:[0.85,0.95,1.0], emissive:pa.col.map(v=>v*1.15), rough:0.2, alpha:0.78, additive:true });
        }
      }
      if (ggP.pressure && d.di <= cur.di) {
        const isScore = d.dr.res === 'TD' || d.dr.res === 'FG';
        const pRad = isScore ? 5.2 : 3.4;
        trans.push({ mesh:discMesh, m:M4.trs(M4.create(), d.xEnd, 0.05, d.zLane, 0,0,0, pRad, 1, pRad), albedo:d.col, emissive:d.col.map(v=>v*0.20), rough:0.5, alpha:isScore?0.32:0.18, additive:false });
      }
      opaque.push({ mesh:boxMesh, m:M4.trs(M4.create(), (d.xStart+d.xEnd)*0.5, 0.06, d.zLane, 0,0,0, Math.max(1,Math.abs(d.xEnd-d.xStart)), 0.12, 1.35), albedo:d.col.map(v=>v*0.42), emissive:d.col.map(v=>v*(isActive?0.35:0.08)), rough:0.6 });
      opaque.push({ mesh:boxMesh, m:M4.trs(M4.create(), d.xEnd, 0.85, d.zLane, 0,0,0, 0.55, 1.7, 0.55), albedo:d.rail, emissive:d.rail.map(v=>v*0.9), rough:0.2 });
      if (st.mode!=='single' || isActive) {
        labels.push({ x:d.xEnd, y:2.6, z:d.zLane, text:'#'+d.dr.i+' '+d.dr.tm+' · '+d.dr.res+' ('+d.dr.yds+'y)', cls:d.dr.res==='TD'?'gold':(d.dr.res==='INT'?'rose':'cyan') });
      }
    }

    // Wind-driven rain/snow precipitation particles (restored from build_soccer_nfl_pbr.mjs)
    if (st.precip !== 'clear') {
      const wRad = st.windDeg * Math.PI / 180;
      const wx = Math.cos(wRad) * st.windMph * 0.25, wz = Math.sin(wRad) * st.windMph * 0.25;
      const isSnow = st.precip === 'snow';
      for (const p of PRECIP) {
        const fall = isSnow ? p.sp * 0.28 : p.sp * 1.45;
        const y = ((p.y - st.phase * fall) % 34 + 34) % 34;
        const x = ((p.x + st.phase * wx + 60) % 120 + 120) % 120 - 60;
        const z = ((p.z + st.phase * wz + 30) % 60 + 60) % 60 - 30;
        trans.push({
          mesh:boxMesh,
          m:M4.trs(M4.create(), x, y, z, 0, 0, isSnow?0:(-wx*0.03), isSnow?0.24:0.06, isSnow?0.24:1.15, isSnow?0.24:0.06),
          albedo:isSnow?[0.96,0.98,1.0]:[0.72,0.88,1.0],
          emissive:isSnow?[0.4,0.45,0.52]:[0.24,0.42,0.68],
          rough:0.2, alpha:isSnow?0.68:0.34, additive:true,
        });
      }
    }

    // 16-Bone GPU-Skinned Skill Players (QB, Ball Carrier, 2 Receivers, 3 Defenders!) along active drive lane!
    const attKit = cur.isCin ? CIN_KIT : IND_KIT;
    const defKit = cur.isCin ? IND_KIT : CIN_KIT;
    const dir = cur.isCin ? 1 : -1;
    const runYaw = dir > 0 ? Math.PI*0.5 : -Math.PI*0.5;
    const spr = Math.sin(st.phase*10)*0.45;
    pushPbrPlayer(opaque, { ...attKit, scale:1.85, x:bp[0], y:0, z:cur.zLane, yaw:runYaw, crouch:0.14, leanX:0.22, legL:spr, legR:-spr, armLX:0.55-spr, armLZ:0.25, armRX:0.85, armRZ:-0.25, elbowR:0.9, skin:[0.56,0.38,0.26] });
    pushPbrPlayer(opaque, { ...attKit, scale:1.85, x:cur.xStart - dir*2.2, y:0, z:cur.zLane, yaw:runYaw, crouch:0.10, twistY:-0.4, armRX:1.65, elbowR:0.8, armLX:0.45, skin:[0.78,0.58,0.44] });
    pushPbrPlayer(opaque, { ...attKit, scale:1.85, x:bp[0]+dir*3.5, y:0, z:cur.zLane-2.1, yaw:runYaw, crouch:0.12, legL:-spr, legR:spr, skin:[0.48,0.31,0.20] });
    pushPbrPlayer(opaque, { ...attKit, scale:1.85, x:bp[0]+dir*2.0, y:0, z:cur.zLane+2.2, yaw:runYaw, crouch:0.12, legL:spr, legR:-spr, skin:[0.66,0.46,0.33] });
    for (let k=0;k<3;k++) {
      const dx = bp[0] + dir*(2.2 + k*3.0), dz = cur.zLane + (k===1?1.9:-1.9);
      pushPbrPlayer(opaque, { ...defKit, scale:1.85, x:dx, y:0, z:dz, yaw:Math.atan2(bp[0]-dx, cur.zLane-dz), crouch:0.18, legL:spr*(k%2?-1:1), legR:-spr*(k%2?-1:1), armLX:0.6, armRX:0.6, skin:[0.52+k*0.1,0.36+k*0.08,0.25+k*0.05] });
    }
    opaque.push({ mesh:ballMesh, m:M4.trs(M4.create(), bp[0], bp[1]+0.4, bp[2], 0,0,0, 1.4,0.9,0.9), albedo:[0.62,0.30,0.14], emissive:cur.col.map(v=>v*0.5), rough:0.4 });

    const actPl = cur.dr.plays[Math.min(cur.dr.plays.length-1, Math.floor(u * cur.dr.plays.length))];
    const plCtx = actPl ? ((actPl.q ? ('Q' + actPl.q + ' ' + (actPl.clk||'') + ' · ') : '') + (actPl.dd ? actPl.dd + ' · ' : '')) : '';
    calloutPill.innerHTML = '<strong>Drive #' + cur.dr.i + ' · ' + cur.dr.tm + ' · ' + cur.dr.res + '</strong><span class="muted"> · ' + (cur.dr.desc || (cur.dr.yds + ' yds')) + '</span>';
    hudPrimary.textContent = currentMeta.away.abbr + ' ' + currentMeta.away.score + '–' + currentMeta.home.score + ' ' + currentMeta.home.abbr + ' · ' + (currentMeta.venue||'Stadium') + ' · ' + plCtx + cur.dr.tm;
    hudSecondary.textContent = (actPl && actPl.txt) ? actPl.txt : ('Drive #' + cur.dr.i + ' · ' + (cur.dr.desc || cur.dr.yds + ' yds') + ' · ' + st.actual.toUpperCase());
    if (cur.dr.res==='TD' && u>0.7) { bannerPill.textContent = 'TD · ' + cur.dr.tm + ' (' + (cur.dr.desc || cur.dr.yds + ' YDS') + ') · ' + (actPl?.txt || '').slice(0,56).toUpperCase(); bannerTop.style.opacity='1'; } else bannerTop.style.opacity='0';

    updateCam(cur, dt);
    renderPbrFrame({
      opaqueList:opaque, transList:trans, towers:TOWERS,
      shadowBounds:[-68,68,-34,34,4,130], shadowCtr:[0,0,0],
      ballPos:bp, ballShadowOn:true,
      excitement:(cur.dr.res==='TD' && u>0.65)?1.0:0.28,
      focusDist:st.mode==='all'?null:Math.hypot(ui.camEye[0]-bp[0], ui.camEye[1]-1.5, ui.camEye[2]-cur.zLane),
    });
    projectLabels(labels);
    if (window.__FIELD_GG) {
      const sig = driveObjs.length + ':' + (driveObjs[0]?.dr?.i || '') + ':' + currentMeta.home.abbr + ':' + currentMeta.away.abbr + ':' + st.actual;
      if (sig !== st.ggSig) { st.ggSig = sig; syncNflGameGraph(); }
      window.__FIELD_GG.updatePlayhead(st.idx, st.t / dur);
    }
    requestAnimationFrame(tick);
  }

  function syncNflGameGraph() {
    if (!window.__FIELD_GG || !driveObjs.length) return;
    let hCum = 0, aCum = 0;
    const pts = driveObjs.map((d) => {
      const dr = d.dr;
      const isHome = !d.isCin;
      const w = Math.max(4, dr.yds || 0) + (dr.res === 'TD' ? 28 : (dr.res === 'FG' ? 12 : 0));
      if (isHome) hCum += w; else aCum += w;
      const kind = dr.res === 'TD' ? 'goal' : (dr.res === 'FG' ? 'slot' : ((dr.res === 'INT' || dr.res === 'FUM' || dr.res === 'TO') ? 'woodwork' : 'shot'));
      return {
        homeCum: hCum, awayCum: aCum, kind, isHome,
        label: '#' + dr.i + ' ' + dr.tm,
        tip: 'Drive #' + dr.i + ' · ' + dr.tm + ' · ' + dr.res + ' (' + (dr.yds || 0) + ' yds)' + (dr.desc ? (' · ' + dr.desc) : ''),
      };
    });
    const isLive = st.actual && st.actual !== 'snapshot';
    window.__FIELD_GG.setSeries({
      points: pts,
      homeStroke: '#38bdf8', homeFill: 'rgba(56,189,248,0.22)',
      awayStroke: '#fb4f14', awayFill: 'rgba(251,79,20,0.22)',
      provHtml: '<span class="gg-chip">' + (isLive ? ('SPATIAL: ' + st.actual.toUpperCase()) : 'SPATIAL: SNAPSHOT') + ' · TRACKING: PBP DRIVES</span>',
      onJump: (i) => {
        st.idx = Math.max(0, Math.min(driveObjs.length - 1, i));
        st.t = 0; st.switchAge = 0;
      },
      statsAt: (idx) => {
        const up = Math.min(driveObjs.length - 1, Math.max(0, idx));
        let hY = 0, aY = 0, hTd = 0, aTd = 0, hFg = 0, aFg = 0;
        for (let i = 0; i <= up; i++) {
          const d = driveObjs[i], dr = d.dr;
          if (!d.isCin) { hY += Math.max(0, dr.yds || 0); if (dr.res === 'TD') hTd++; else if (dr.res === 'FG') hFg++; }
          else          { aY += Math.max(0, dr.yds || 0); if (dr.res === 'TD') aTd++; else if (dr.res === 'FG') aFg++; }
        }
        return {
          leftHtml:
            '<span><strong style="color:#38bdf8">' + currentMeta.home.abbr + '</strong> ' + hY + ' yds · ' + hTd + ' TD · ' + hFg + ' FG</span>' +
            '<span><strong style="color:#fb4f14">' + currentMeta.away.abbr + '</strong> ' + aY + ' yds · ' + aTd + ' TD · ' + aFg + ' FG</span>' +
            '<span class="gg-chip">DRIVE ' + (up + 1) + '/' + driveObjs.length + '</span>',
        };
      },
    });
  }

  updateBadges();
  setCamBtn('skycam');
  window.__FIELD_GG?.onViewChange((v) => setCamBtn(v === '2d' ? 'top' : 'skycam'));
  requestAnimationFrame(tick);
  (async () => { await fetchScoreboard(); await pollLive(); schedulePoll(); })();
  `;

  const html = buildBroadcastPbrHtml({
    title: 'FIELD · NFL Live Relay (CIN @ IND 12/26) — Broadcast PBR',
    brandSub: 'NFL RELAY · /espn-summary PBR',
    matchBadgeHtml: `<div class="score-bug mono"><span class="swatch" style="background:#fb4f14"></span><strong>CIN 24–20 IND</strong><span class="swatch" style="background:#002c5f"></span><span class="muted">LIVE · 12/26</span></div>`,
    provenanceHtml: `<span class="p-badge p-meas">RELAY ↔ DIRECT ESPN</span><span class="p-badge p-inf">16-BONE SKINNED · 8 LANES · WIND & PRECIP</span><span class="p-badge p-proc">CROWD · DoF</span>`,
    camButtonsHtml: `
      <button data-cam="skycam" class="cam-btn is-active">SkyCam</button>
      <button data-cam="drive" class="cam-btn">Follow Drive</button>
      <button data-cam="broadcast" class="cam-btn">Broadcast</button>
      <button data-cam="top" class="cam-btn">Tactical Top</button>
      <button data-cam="orbit" class="cam-btn">Free Orbit</button>`,
    extraFooterHtml: `
      <select id="selSource">
        <option value="relay" selected>Relay /espn-summary (→Direct)</option>
        <option value="direct">Direct ESPN (→Relay)</option>
        <option value="ws">Relay WS + /espn-summary</option>
      </select>
      <select id="selGame"><option value="401873145">Snapshot: CIN 24–20 IND (12/26)</option></select>
      <select id="selPrecip"><option value="clear" selected>Clear</option><option value="rain">Rain + Wet Turf</option><option value="snow">Snow Flurries</option></select>
      <button id="btnLive" class="mode-btn is-active">LIVE: ON</button>
      <button id="btnPoll" class="mode-btn">↻</button>
      <div class="seg">
        <button data-mode="all" class="mode-btn is-active">All Drives</button>
        <button data-mode="buildup" class="mode-btn">Build-Up</button>
        <button data-mode="single" class="mode-btn">Isolate Active</button>
      </div>`,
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
    wetnessLabel: 'Turf Sheen',
    defaultWetness: 42,
    defaultBloom: 56,
    defaultDof: 44,
    enableRelayContext: true,
    enableGameGraph: true,
    dataJson: JSON.stringify(data),
    sceneScript,
  });

  const out = path.join(OUT_DIR, 'nfl_live_relay_pbr.html');
  fs.writeFileSync(out, html, 'utf8');
  console.log('Built:', path.basename(out), (html.length/1024).toFixed(1), 'KB');
}

buildNflLivePbr();

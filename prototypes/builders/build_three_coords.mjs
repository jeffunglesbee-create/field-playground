import fs from 'node:fs';
import path from 'node:path';

const ART = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/b7526f82-17e1-4609-b828-aa3637c4c6fb';
const DATA_PATH = '/home/antigravity/jeffunglesbee-create/field-relay-nba/outbox/nhl-2026020582-coords.json';

const raw = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
const three = fs.readFileSync(path.join(ART, 'scratch/three_pkg/node_modules/three/build/three.min.js'), 'utf8');
let html = fs.readFileSync(path.join(ART, 'scratch/nyr_nyi_three_template.html'), 'utf8');

// Helper: real rink-absolute NHL coords -> Three.js coords (1 unit = 2 ft)
const toX = x => +(x / 2).toFixed(2);
const toZ = y => +(-y / 2).toFixed(2);
const netOf = (side, defSide) => defSide === 'left' ? (side === 'nyi' ? 89 : -89) : (side === 'nyi' ? -89 : 89);

// Build exact SCENES directly from raw.goals + Sorokin->Varlamov goalie change
const durMap = [[0,3.6],[3.6,7.3],[7.3,11.0],[11.0,14.6],[14.6,18.2],[21.2,25.2],[25.2,30.0]];
const scenes = [];
raw.goals.forEach((g, idx) => {
  const [t0, t1] = durMap[idx];
  const nx = netOf(g.side, g.defendingSide);
  const dist = Math.round(Math.hypot(nx - g.x, g.y) * 10) / 10;
  const from = [toX(g.x), toZ(g.y)];
  const to = [toX(nx), g.y >= 0 ? -1.4 : 1.4];
  const chain = g.leadIn.map(ev => [toX(ev.x), toZ(ev.y)]);
  if (chain.length === 0 || Math.hypot(chain[chain.length-1][0] - from[0], chain[chain.length-1][1] - from[1]) > 0.5) {
    chain.push(from);
  }
  const assists = [g.assist1?.last, g.assist2?.last].filter(Boolean);
  const scorerLbl = `${g.scorer?.last || '?'} #${g.scorer?.sweater ?? ''}`.trim();
  const a1Lbl = g.assist1 ? `${g.assist1.last} #${g.assist1.sweater ?? ''}`.trim() : null;
  const isEN = g.situation === '0651';
  const isPP = g.situation === '1541' && g.side === 'nyr';
  const isSH = g.situation === '1541' && g.side === 'nyi';
  const isOT = g.periodType === 'OT';
  const strength = isOT ? '3v3 OT' : isEN ? '6v5 EA' : isPP ? '5v4 PP' : isSH ? '4v5 SH' : '5v5';
  const pTag = isOT ? `OT ${g.time}` : `P${g.period} ${g.time}`;
  const scoreAfter = `${g.awayScore}–${g.homeScore}`;
  const prevG = idx > 0 ? raw.goals[idx-1] : null;
  const scoreBefore = prevG ? `${prevG.awayScore}–${prevG.homeScore}` : '0–0';

  const nyrCount = isOT ? 3 : isEN ? 6 : 5;
  const nyiCount = isOT ? 3 : (isPP || isSH) ? 4 : 5;
  const padNames = (base, target) => base.slice(0, target);

  const nyrPool = [
    ...(g.side === 'nyr' ? [scorerLbl, a1Lbl, g.assist2 ? `${g.assist2.last} #${g.assist2.sweater}` : null].filter(Boolean) : []),
    'Fox #23', 'Gavrikov #44', 'Cuylle #50', 'Miller #8', 'Perreault #94', 'Lafrenière #13', 'McLeod #95'
  ];
  const nyiPool = [
    ...(g.side === 'nyi' ? [scorerLbl, a1Lbl, g.assist2 ? `${g.assist2.last} #${g.assist2.sweater}` : null].filter(Boolean) : []),
    'Schaefer #48', 'Barzal #13', 'Finley #12', 'Pageau #44', 'Cizikas #53', 'Holmstrom #10', 'Stanley #64'
  ];
  const uniq = arr => [...new Set(arr)];
  const nyrNames = padNames(uniq(nyrPool), nyrCount);
  const nyiNames = padNames(uniq(nyiPool), nyiCount);

  scenes.push({
    id: `g${idx+1}`, t0, t1, clock: pTag, scoreBefore, scoreAfter,
    side: g.side, strength, kind: isOT ? 'ot' : 'goal',
    defendingSide: g.defendingSide,
    rawX: g.x, rawY: g.y, distFt: dist, shotType: g.shotType, situation: g.situation,
    title: `${g.scorer?.last} #${g.scorer?.sweater} (${dist}ft ${g.shotType})`,
    banner: `${isOT ? 'OT WINNER' : isSH ? 'SHG' : isPP ? 'PPG' : isEN ? '6v5 EA' : 'GOAL'} ${g.side.toUpperCase()} · ${scorerLbl} · ${dist}ft ${g.shotType?.toUpperCase() || ''}`,
    note: `${pTag} [${strength}, sit ${g.situation}, defSide=${g.defendingSide}] — REAL COORD (${g.x}, ${g.y}) → net ${nx} (${dist} ft ${g.shotType}). ${g.scorer?.name} #${g.scorer?.sweater}${assists.length ? ` (${assists.join(', ')})` : ''} on ${g.goalie?.last}.`,
    from, to, h: dist > 25 ? 2.1 : 1.35, chain,
    nyr: nyrNames, nyi: nyiNames,
    actor: scorerLbl, partner: a1Lbl,
    goalieNyi: idx >= 5 ? 'Varlamov #40' : 'Sorokin #30',
    goalieNyr: isEN ? null : 'Garand #70',
    nyrNoGoalie: isEN
  });

  if (idx === 4) {
    scenes.push({
      id: 'chg', t0: 18.2, t1: 21.2, clock: 'P3 ~', scoreBefore: '2–3', scoreAfter: '2–3',
      side: 'nyi', strength: '5v5', kind: 'note', defendingSide: 'left',
      rawX: -89, rawY: 0, distFt: 0, shotType: null, situation: '1551',
      title: 'Sorokin exits → Varlamov #40',
      banner: 'GOALIE CHANGE · VARLAMOV #40 IN',
      note: 'P3 (NYI ahead 3–2) — Ilya Sorokin #30 exits injured (20/22 saves). Semyon Varlamov #40 enters in the left crease (defSide=left).',
      from: [-42.5, 0], to: [-42.5, 0], h: 0, chain: [],
      nyr: ['McLeod #95', 'Lafrenière #13', 'Cuylle #50', 'Gavrikov #44', 'Fox #23'],
      nyi: ['Pageau #44', 'Cizikas #53', 'Schaefer #48', 'Stanley #64', 'Barzal #13'],
      actor: 'Varlamov #40', goalieNyi: 'Varlamov #40', goalieNyr: 'Garand #70', nyrNoGoalie: false
    });
  }
});

// Compact shot-attempt array: [x, y, side, isGoal, isSog]
const shotsData = raw.shots.map(s => [toX(s.x), toZ(s.y), s.side === 'nyi' ? 1 : 0, s.type === 'goal' ? 1 : 0, s.type === 'shot-on-goal' ? 1 : 0]);

// Patch title, subtitle, Shot Map button, honest-absence text
html = html
  .replace('Three.js 30s Recap)</title>', 'Three.js 30s Recap — REAL xCoord/yCoord)</title>')
  .replace('Three.js WebGL 3D · 30s Recap', 'Three.js WebGL 3D · REAL NHL xCoord/yCoord · 122 Shot Attempts')
  .replace(
    '<button id="labels-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition ml-0.5">Names: On</button>',
    '<button id="shots-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition ml-0.5">Shot Map: On</button>\n            <button id="labels-btn" class="px-2 py-1 rounded border border-[var(--border)] font-mono transition">Names: On</button>'
  )
  .replace('Verified goals & names · Schematic XY', 'REAL api-web.nhle.com (xCoord, yCoord) · 122 shots')
  .replace('30s Recap Scenes (All 7 Goals)', 'Real Coords: All 7 Goals + Goalie Swap')
  .replace(
    'On-ice XY coordinates and supporting skaters\' shifts are schematic reconstructions.',
    'All 7 goal origins, 122 shot attempt dots, per-period homeTeamDefendingSide, shot types, distances, jersey #s, and exact sit=0651 (6v5 extra attacker) come straight from api-web.nhle.com game 2026020582. Only non-shooting skaters\' positions remain schematic (NHL PBP has event coords, not 10Hz tracking).'
  );

// Inject real SCENES + SHOT_DATA
html = html.replace(/const SCENES = \[[\s\S]*?\n  \];/, `const SHOTS_DATA = ${JSON.stringify(shotsData)};\n  const SCENES = ${JSON.stringify(scenes, null, 2)};`);

// Add showShots to state
html = html.replace('showNames: true,', 'showNames: true,\n    showShots: true,');

// Add Shot Map group right after playersGroup
html = html.replace(
  'scene.add(playersGroup);',
  `scene.add(playersGroup);\n  const shotsGroup = new THREE.Group();\n  scene.add(shotsGroup);\n  function buildShotMap() {\n    clearGroup(shotsGroup);\n    if (!state.showShots) return;\n    const th = THEMES[state.theme];\n    SHOTS_DATA.forEach(([sx, sz, isNyi, isGoal, isSog]) => {\n      const r = isGoal ? 0.85 : isSog ? 0.45 : 0.30;\n      const col = isGoal ? th.gold : (isNyi ? th.nyiRim : th.nyrRim);\n      const op = isGoal ? 0.95 : isSog ? 0.55 : 0.25;\n      const dot = new THREE.Mesh(\n        new THREE.CircleGeometry(r, 14),\n        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide })\n      );\n      dot.rotation.x = -Math.PI / 2;\n      dot.position.set(sx, isGoal ? 0.14 : 0.06, sz);\n      shotsGroup.add(dot);\n    });\n  }`
);

// Update rebuildForScene to honor REAL defendingSide per period & empty net (6v5)!
html = html.replace(
  /\/\/ Goalies[\s\S]*?placeTeam\('nyr', sc\.nyr\);/,
  `// Goalies positioned at their REAL period end using homeTeamDefendingSide!
    const nyiNetX = sc.defendingSide === 'right' ? 42.5 : -42.5;
    const nyrNetX = -nyiNetX;
    const gNyi = buildSkaterMesh('nyi', sc.goalieNyi, true, sc.id === 'chg', false, th);
    playersGroup.add(gNyi);
    activeEntities.push({ mesh: gNyi, sx: nyiNetX, sz: 0, ex: nyiNetX, ez: sc.side === 'nyr' ? Math.max(-1.6, Math.min(1.6, sc.from[1]*0.25)) : 0 });

    if (!sc.nyrNoGoalie && sc.goalieNyr) {
      const gNyr = buildSkaterMesh('nyr', sc.goalieNyr, true, false, false, th);
      playersGroup.add(gNyr);
      activeEntities.push({ mesh: gNyr, sx: nyrNetX, sz: 0, ex: nyrNetX, ez: sc.side === 'nyi' ? Math.max(-1.6, Math.min(1.6, sc.from[1]*0.25)) : 0 });
    }

    const attNetX = sc.side === 'nyi' ? nyrNetX : nyiNetX;
    const placeTeam = (team, names) => {
      const isAtt = team === sc.side;
      const zoneSign = attNetX > 0 ? 1 : -1;
      names.forEach((name, i) => {
        const isActor = isAtt && name === sc.actor;
        const isPartner = isAtt && sc.partner && name === sc.partner;
        const m = buildSkaterMesh(team, name, false, isActor, isPartner, th);
        playersGroup.add(m);
        const spreadZ = names.length === 1 ? 0 : -14 + i * (28 / (names.length - 1));
        const sx = isActor ? (sc.chain[0]?.[0] ?? sc.from[0] - zoneSign * 8)
          : isPartner ? (sc.chain[Math.max(0, sc.chain.length - 2)]?.[0] ?? sc.from[0] - zoneSign * 12)
          : (attNetX - zoneSign * (isAtt ? 18 + (i % 3) * 8 : 6 + (i % 3) * 7));
        const sz = isActor ? (sc.chain[0]?.[1] ?? sc.from[1])
          : isPartner ? (sc.chain[Math.max(0, sc.chain.length - 2)]?.[1] ?? (sc.from[1] > 0 ? sc.from[1] - 6 : sc.from[1] + 6))
          : spreadZ;
        const ex = isActor ? sc.from[0] : isPartner ? sc.from[0] - zoneSign * 6 : sx + zoneSign * (isAtt ? 5 : 2);
        const ez = isActor ? sc.from[1] : isPartner ? sc.from[1] + (sc.from[1] > 0 ? -4 : 4) : sz * 0.88;
        activeEntities.push({ mesh: m, sx: Math.max(-43, Math.min(43, sx)), sz: Math.max(-19.5, Math.min(19.5, sz)), ex: Math.max(-43, Math.min(43, ex)), ez: Math.max(-19.5, Math.min(19.5, ez)) });
      });
    };
    placeTeam('nyi', sc.nyi);
    placeTeam('nyr', sc.nyr);`
);

// Fix goalLight flash side to match REAL defendingSide
html = html.replace(
  /goalLightNyi\.intensity =[\s\S]*?goalLightNyr\.intensity =[^;]+;/,
  `const targetSideX = sc.defendingSide === 'right' ? (sc.side === 'nyi' ? -44.5 : 44.5) : (sc.side === 'nyi' ? 44.5 : -44.5);
    goalLightNyi.intensity = (isScored && targetSideX < 0) ? 8 * Math.abs(Math.sin(state.time * 18)) : 0;
    goalLightNyr.intensity = (isScored && targetSideX > 0) ? 8 * Math.abs(Math.sin(state.time * 18)) : 0;`
);

// Rebuild shot map inside applyTheme + wire #shots-btn
html = html.replace('builtSceneId = null;\n  }', 'builtSceneId = null;\n    buildShotMap();\n  }');
html = html.replace(
  "document.getElementById('labels-btn').addEventListener('click', () => { state.showNames = !state.showNames; builtSceneId = null; syncUI(); draw(); });",
  "document.getElementById('shots-btn').addEventListener('click', () => { state.showShots = !state.showShots; document.getElementById('shots-btn').textContent = state.showShots ? 'Shot Map: On' : 'Shot Map: Off'; buildShotMap(); draw(); });\n  document.getElementById('labels-btn').addEventListener('click', () => { state.showNames = !state.showNames; builtSceneId = null; syncUI(); draw(); });"
);

// Inline three.min.js
html = html.replace('/*__THREE_INLINE__*/', () => three);

const outPath = path.join(ART, 'rangers_islanders_threejs_30s_coords.html');
fs.writeFileSync(outPath, html, 'utf8');

const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if (scripts.length !== 2) throw new Error('Expected 2 scripts, got ' + scripts.length);
new Function(scripts[1][1]);
console.log('Built:', outPath, 'bytes:', fs.statSync(outPath).size, 'goals:', scenes.length, 'shots:', shotsData.length, 'SYNTAX OK');

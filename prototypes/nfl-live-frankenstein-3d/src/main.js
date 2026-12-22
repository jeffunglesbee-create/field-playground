// NFL live plays in 3D. The relay's play-by-play (ESPN) is the MEASURED part: score, clock, down and distance, the ball's line of
// scrimmage and end spot, the play's type and text, the players ESPN names on the newest play. Where the other players are at each
// tenth of a second is NOT in any live feed available to this page, so it is drawn from a TEMPLATE: a real tracked play from the Big
// Data Bowl capture, stretched along the field so its ball lands on the live spots (src/graft.js), with every badge saying so.
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { paintGround, buildStadium, buildSkyDome, buildGoalpost, buildPylons } from '../../nfl-drive-chart-3d/src/field.js'
import { sampleAt, headingAt } from '../../nfl-drive-chart-3d/src/frames.js'
import { fitView, needDistance, unit } from '../../nfl-drive-chart-3d/src/camfit.js'
import { poseAt, makeKit } from '../../nfl-drive-chart-3d/src/players.js'
import { makePlayerHi, makeBallHi } from '../../nfl-mnf-5s-hipoly/src/players-hi.js'
import { classify, anchorOf, sidesOf, mergePlays, playAgeSeconds } from './feed.js'
import { fitPlay, bindNames, ballHeight, MAX_PLAYER_SPEED } from './graft.js'
import { startLive, startReplay, routeFor } from './live.js'

const $ = id => document.getElementById(id)
const DONORS = JSON.parse($('donors').textContent), REPLAY = $('replay') ? JSON.parse($('replay').textContent) : null
const D = DONORS.donors
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t) }
const yawFromDeg = deg => Math.PI / 2 - (deg * Math.PI) / 180
const tn = x => Math.tan((x * Math.PI) / 360)
const BASE_FOV = 38, REF_ASPECT = 1.5, FIT_MARGIN = 0.94, PLAYER_TOP = 2.6, FIELD_W = 53.3, HALF_W = FIELD_W / 2
const fovFor = (aspect, base) => (aspect >= REF_ASPECT ? base : Math.min(100, (2 * Math.atan((tn(base) * REF_ASPECT) / aspect) * 180) / Math.PI))
const toW = (x, y) => ({ x: x - 60, z: HALF_W - y })
const ord = ['', '1st', '2nd', '3rd', '4th']
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// ---------------------------------------------------------------- renderer and scene
const canvas = $('gl')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(BASE_FOV, 1.6, 0.5, 900)
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = Math.PI * 0.495; controls.minDistance = 3; controls.maxDistance = 220
scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x3b5a3a, 0.55))
const sun = new THREE.DirectionalLight(0xfff0d8, 1.6); sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.025
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 5, far: 170 })
scene.add(sun, sun.target)
scene.fog = new THREE.Fog(0x0a1020, 130, 400)
scene.add(buildStadium({ dome: false, night: true }), buildSkyDome({ night: true, dome: false }))
const groundMat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, color: 0x2f6b3a })
const ground = new THREE.Mesh(new THREE.PlaneGeometry(132, FIELD_W + 12, 132, 65), groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground)
for (const s of [-1, 1]) { const gp = buildGoalpost(s); gp.position.set(s * 60, 0, 0); scene.add(gp) }
scene.add(buildPylons())

// the measured spots, drawn as lines across the field: ESPN gives yards, not the side of the field
const lineMat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false })
const mkLine = c => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.28, FIELD_W).rotateX(-Math.PI / 2), lineMat(c)); m.position.y = 0.04; m.visible = false; scene.add(m); return m }
const lineLos = mkLine(0x5aa9ff), lineCatch = mkLine(0xffffff), lineEnd = mkLine(0xffcf5a)

// ---------------------------------------------------------------- bodies: two pools of 11, dressed per possession
const rigG = new THREE.Group(); scene.add(rigG)
const S = { u: 0, playing: true, speed: 1, auto: true, cam: 'action', names: true, size: 1.0, follow: true, source: null, seen: new Map(), order: [], curId: null, feed: null, meta: null, state: null, hold: 0 }
let poolKey = '', poolO = [], poolD = []
const teamObj = t => ({ nick: t.abbr, abbr: t.abbr, color: '#' + (t.color || '444444'), color2: '#' + (t.altColor || 'cccccc') })
const BODY = { OL: [77, 312], DL: [76, 292], LB: [75, 242], DB: [72, 197], WR: [73, 200], TE: [77, 252], RB: [70, 214], QB: [75, 222] }
const bodyOf = pos => (/^(C|G|T|OT|OG|OL)$/.test(pos) ? BODY.OL : /^(DE|DT|NT|DL)$/.test(pos) ? BODY.DL : /^(OLB|ILB|MLB|LB)$/.test(pos) ? BODY.LB : /^(CB|S|FS|SS|DB)$/.test(pos) ? BODY.DB : BODY[pos] ?? [74, 210])
function dress(off, def, offIsHome) {
  const key = `${off.abbr}:${off.color}>${def.abbr}:${def.color}:${offIsHome}`
  if (key === poolKey) return
  for (const r of [...poolO, ...poolD]) rigG.remove(r.root)
  const kO = makeKit(teamObj(off), offIsHome), kD = makeKit(teamObj(def), !offIsHome)
  const mk = kit => Array.from({ length: 11 }, (_, i) => { const r = makePlayerHi({ kit, number: '', nflId: i + 1 }); r.root.visible = false; rigG.add(r.root); return r })
  poolO = mk(kO); poolD = mk(kD); poolKey = key
}
const ballMesh = makeBallHi(); ballMesh.userData.yaw = 0; rigG.add(ballMesh)
const ballRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.74, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.9, depthWrite: false })); ballRing.position.y = 0.035; rigG.add(ballRing)

const groundCache = new Map()
function paintFor(off, def, home) {
  const key = `${off.abbr}>${def.abbr}`
  if (!groundCache.has(key)) groundCache.set(key, paintGround({ left: teamObj(off), right: teamObj(def), home: teamObj(home), surface: 'grass' }))
  groundMat.map = groundCache.get(key); groundMat.color.set(0xffffff); groundMat.needsUpdate = true
}

// ---------------------------------------------------------------- the current play
// cur: { play, cls, anchor, sides, fit|null, reason|null, names, track|null, assign: [entity index -> rig] }
let cur = null
const labelEls = []
const clearLabels = () => { for (const e of labelEls.splice(0)) e.remove() }
const ballLabel = (() => { const d = document.createElement('div'); d.className = 'lbl b'; d.textContent = 'ball'; $('labels').appendChild(d); return d })()

function showPlay(id) {
  const entry = S.seen.get(id); if (!entry || !S.feed) return
  S.curId = id; clearLabels()
  const play = entry, cls = classify(play), anchor = anchorOf(play), sides = sidesOf(S.feed, play)
  cur = { play, cls, anchor, sides, fit: null, reason: null, names: { bound: [], unbound: [] }, track: null, assign: [] }
  if (!sides.off || !sides.def) { cur.reason = 'the feed does not say which team has the ball'; cls.kind = null }
  else {
    dress(sides.off, sides.def, sides.offIsHome); paintFor(sides.off, sides.def, S.feed.home)
  }
  for (const r of [...poolO, ...poolD]) r.root.visible = false
  if (cls.kind && sides.off) {
    const fit = fitPlay(D, cls, anchor)
    if (fit.ok) {
      cur.fit = fit; cur.track = fit.track
      let io = 0, id2 = 0
      cur.assign = fit.track.ent.map((e, i) => (i === fit.track.E - 1 ? null : e.side === 'O' ? poolO[io++] : poolD[id2++]))
      cur.assign.forEach((r, i) => { if (!r) return; r.root.visible = true; const [h, w] = bodyOf(fit.track.ent[i].pos); r.setBody(h, w, S.size) })
      cur.names = bindNames(fit.track, play.who)
    } else cur.reason = fit.reason
  } else if (!cur.reason) cur.reason = cls.reason
  // lines
  const los = anchor.losX, end = anchor.endX
  lineLos.visible = los != null; if (los != null) lineLos.position.x = los - 60
  lineEnd.visible = end != null && cls.kind !== 'pass_incomplete'; if (end != null) lineEnd.position.x = end - 60
  const caught = cls.kind === 'pass_complete' && anchor.catchX != null
  lineCatch.visible = caught; if (caught) lineCatch.position.x = anchor.catchX - 60
  // labels: only what ESPN names, only on the body that plays the role
  if (cur.track) for (const b of cur.names.bound) {
    const d = document.createElement('div'), r = cur.assign[b.k]; d.className = 'lbl ' + (cur.track.ent[b.k].side === 'O' ? 'o' : 'd')
    const parts = String(b.name ?? '').split(' '), short = parts.length > 1 ? `${parts[0][0]}. ${parts.slice(1).join(' ')}` : parts[0]
    d.textContent = `${short}${b.jersey ? ' #' + b.jersey : ''} · ${b.role}`; $('labels').appendChild(d); labelEls.push(d); d._rig = r
  }
  S.u = 0; S.hold = 0; paths = {}; camSet()
  sun.position.set(mid()[0] - 18, 48, mid()[2] + 22); sun.target.position.set(mid()[0] + 4, 0, mid()[2])
  renderHud(); renderStrip(); renderBadges(); updateScene(); if (S.auto) applyAuto(); timeLbl()
}

const frameOf = u => (cur?.track ? (cur.track.n - 1) * u : 0)
const phaseAt = f => (f < cur.track.snap ? 'set' : 'play')
function updateScene() {
  if (!cur) return
  const T = cur.track
  if (!T) { // no template for this play: only the ball spot, which is measured
    const x = (cur.anchor.endX ?? cur.anchor.losX ?? 60) - 60
    ballMesh.position.set(x, 0.17, 0); ballRing.position.set(x, 0.035, 0); ballMesh.rotation.y = 0; return
  }
  const f = frameOf(S.u), phase = phaseAt(f), b = sampleAt(T, T.E - 1, f), bw = toW(b.x, b.y)
  for (let i = 0; i < T.E - 1; i++) {
    const r = cur.assign[i], sm = sampleAt(T, i, f), w = toW(sm.x, sm.y)
    r.dBall = Math.hypot(w.x - bw.x, w.z - bw.z)
    r.root.position.set(w.x, 0, w.z); r.root.rotation.y = yawFromDeg(sm.o ?? 90)
    r.setPose(poseAt({ pos: T.ent[i].pos, side: T.ent[i].side, phase, speed: sm.s, ph: sm.ph, throwK: 0, gun: false }))
  }
  ballMesh.position.set(bw.x, ballHeight(T, f), bw.z); ballRing.position.set(bw.x, 0.035, bw.z)
  const hd = headingAt(T, T.E - 1, f, 3); if (hd != null) ballMesh.userData.yaw = yawFromDeg(hd)
  ballMesh.rotation.y = ballMesh.userData.yaw
}

// ---------------------------------------------------------------- camera: the nearest camera that holds what a mode names (camfit.js)
const STEPS = 100
const MODES = {
  action: { minN: 6, maxN: 12, R: 13, half: 6, minT: 12, smooth: 4, margin: 0.9, fov: 28, az: [-46, 12], el: [28, 38] },
  ball: { minN: 3, maxN: 3, R: 0, half: 3, minT: 7, smooth: 3, margin: 0.9, fov: 30, az: [-40, 18], el: [24, 33] },
  wide: { all: true, margin: FIT_MARGIN, fov: BASE_FOV, az: [-52, 14], el: [22, 34] },
}
const PER = 46
let fitBuf = null, paths = {}, midPt = [0, 0, 0]
const mid = () => midPt
const fovFor2 = base => fovFor(camera.aspect, base)
const camSet = () => { // the middle of the ball's path, for the sun and the free camera
  if (!cur?.track) { midPt = [(cur?.anchor.endX ?? cur?.anchor.losX ?? 60) - 60, 0, 0]; return }
  const T = cur.track; let mx = 0, mz = 0
  for (let f = 0; f < T.n; f++) { const w = toW(T.x[T.E - 1][f], T.y[T.E - 1][f]); mx += w.x; mz += w.z }
  midPt = [mx / T.n, 0, mz / T.n]
}
function buildFit() {
  const T = cur.track, buf = new Float32Array(T.n * PER * 3)
  for (let j = 0; j < T.n; j++) {
    for (let k = 0; k < 22; k++) { const w = toW(T.x[k][j], T.y[k][j]); buf.set([w.x, 0, w.z, w.x, PLAYER_TOP * S.size, w.z], (j * PER + k * 2) * 3) }
    const bw = toW(T.x[22][j], T.y[22][j]); buf.set([bw.x, 0, bw.z, bw.x, ballHeight(T, j), bw.z], (j * PER + 44) * 3)
  }
  fitBuf = buf
}
const dirOf = (u, mode) => {
  const M = MODES[mode], e = smooth(u), az = (lerp(M.az[0], M.az[1], e) * Math.PI) / 180, el = (lerp(M.el[0], M.el[1], e) * Math.PI) / 180
  return unit([Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)])
}
function pivotOf(T, d, t) { const s = Math.abs(d[1]) < 1e-6 ? 0 : clamp(T[1] / d[1], -0.8 * t, 0.8 * t); return [T[0] - d[0] * s, T[1] - d[1] * s, T[2] - d[2] * s] }
function holdPoints(mode, u) {
  const M = MODES[mode], T = cur.track, f = Math.round((T.n - 1) * u), bw = toW(T.x[22][f], T.y[22][f])
  const byDist = []; for (let k = 0; k < 22; k++) { const w = toW(T.x[k][f], T.y[k][f]); byDist.push({ i: k, d: Math.hypot(w.x - bw.x, w.z - bw.z) }) }
  byDist.sort((a, b) => a.d - b.d)
  const near = byDist.slice(0, clamp(byDist.filter(q => q.d <= M.R).length, M.minN, M.maxN)), out = []
  for (let g = Math.max(0, f - M.half); g <= Math.min(T.n - 1, f + M.half); g++) {
    for (const p of near) { const w = toW(T.x[p.i][g], T.y[p.i][g]); out.push(w.x, 0, w.z, w.x, PLAYER_TOP * S.size, w.z) }
    const b = toW(T.x[22][g], T.y[22][g]); out.push(b.x, 0, b.z, b.x, ballHeight(T, g), b.z)
  }
  return Float32Array.from(out)
}
// The look-at point is smoothed, the distance is the nearest that holds every promised point when looking at THAT point (needDistance),
// made steady by a running maximum and an average over the same window, so every promised point stays inside the frame by construction.
function buildPath(mode) {
  const M = MODES[mode], N = STEPS, ty = tn(fovFor2(M.fov)), sm = M.smooth ?? 0, raw = []
  if (mode === 'wide') buildFit()
  for (let k = 0; k <= N; k++) {
    const u = k / N, d = dirOf(u, mode), pts = mode === 'wide' ? fitBuf : holdPoints(mode, u), n = pts.length / 3, o = mode === 'wide' ? midPt : [pts[0], 0, pts[2]]
    raw.push({ d, pts, n, o, T: fitView(pts, n, d, ty, camera.aspect, M.margin, o).T })
  }
  const win = (k, f) => { const lo = Math.max(0, k - sm), hi = Math.min(N, k + sm); let acc = 0; for (let j = lo; j <= hi; j++) acc += f(j); return acc / (hi - lo + 1) }
  const Ts = raw.map((_, k) => [0, 1, 2].map(c => win(k, j => raw[j].T[c])))
  const need = raw.map((q, k) => Math.max(needDistance(q.pts, q.n, q.d, ty, camera.aspect, M.margin, q.o, Ts[k]), M.minT ?? 0))
  const run = need.map((_, k) => Math.max(...need.slice(Math.max(0, k - sm), Math.min(N, k + sm) + 1)))
  const tS = run.map((_, k) => win(k, j => run[j]))
  const path = raw.map((q, k) => {
    const d = q.d, T = Ts[k], dd = (T[0] - q.o[0]) * d[0] + (T[1] - q.o[1]) * d[1] + (T[2] - q.o[2]) * d[2]
    const Tp = [T[0] - d[0] * dd, T[1] - d[1] * dd, T[2] - d[2] * dd]
    return { pos: [Tp[0] + d[0] * tS[k], Tp[1] + d[1] * tS[k], Tp[2] + d[2] * tS[k]], piv: pivotOf(Tp, d, tS[k]), t: tS[k] }
  })
  paths[mode] = path; return path
}
const pathFor = mode => paths[mode] ?? buildPath(mode)
function poseAtU(u, mode = S.cam) {
  const path = pathFor(mode), x = clamp(u, 0, 1) * STEPS, i = Math.min(STEPS - 1, Math.floor(x)), a = path[i], b = path[i + 1], w = x - i
  const mix = (p, q) => [lerp(p[0], q[0], w), lerp(p[1], q[1], w), lerp(p[2], q[2], w)]
  return { pos: mix(a.pos, b.pos), target: mix(a.piv, b.piv) }
}
function applyAuto() {
  if (!cur) return
  if (!cur.track) { // nothing to fit: look at the measured spot from the side and above
    setLens(34); const x = midPt[0]; camera.position.set(x - 16, 15, 24); controls.target.set(x, 0, 0); camera.lookAt(controls.target); return
  }
  setLens(MODES[S.cam].fov); const p = poseAtU(S.u); camera.position.set(...p.pos); controls.target.set(...p.target); camera.lookAt(controls.target)
}
function setLens(v) { const fov = fovFor2(v); if (Math.abs(camera.fov - fov) > 1e-6) { camera.fov = fov; camera.updateProjectionMatrix() } }
function setCam(mode) {
  S.auto = mode != null; if (mode) S.cam = mode
  document.querySelectorAll('#cams button').forEach(b => b.classList.toggle('on', S.auto && b.dataset.c === S.cam))
  $('free').classList.toggle('on', !S.auto)
  if (S.auto) applyAuto()
}
controls.addEventListener('start', () => setCam(null))

// ---------------------------------------------------------------- hud
const chip = (cls, text, title) => `<span class="chip ${cls}"${title ? ` title="${esc(title)}"` : ''}>${esc(text)}</span>`
function spotText(s) { // ESPN's own style: the team whose side of the field it is, and the yard line
  if (!s || typeof s.yardsToEndzone !== 'number' || !S.feed) return null
  const other = S.feed.away.abbr === s.team ? S.feed.home.abbr : S.feed.away.abbr
  return s.yardsToEndzone <= 50 ? `${other} ${s.yardsToEndzone}` : `${s.team} ${100 - s.yardsToEndzone}`
}
function renderHud() {
  const f = S.feed; if (!f) return
  const last = S.order.length ? S.seen.get(S.order.at(-1)) : null
  $('score').textContent = `${f.away.abbr} ${f.away.score ?? '-'}  ${f.home.abbr} ${f.home.score ?? '-'}`
  $('clock').textContent = f.state === 'replay' ? `Q${f.period} ${f.clock} · RECORDING` : `${f.detail ?? ''}${f.state === 'post' ? ' · FINAL' : ''}`
  const nx = last?.end
  $('down').textContent = nx && nx.down ? `next: ${ord[nx.down] ?? nx.down} & ${nx.distance} · ${nx.team} ball at ${spotText(nx)}` : ''
  const shown = cur ? cur.play : null
  $('ptext').textContent = shown ? `${shown.type}${shown.clock ? ` · Q${shown.period} ${shown.clock}` : ''} · ${shown.text}` : ''
}
function renderStrip() {
  const el = $('strip'); el.innerHTML = ''
  for (const id of S.order.slice(-24)) {
    const p = S.seen.get(id), c = classify(p), b = document.createElement('button')
    b.className = (c.kind ? 'has ' : 'none ') + (id === S.curId ? 'on' : ''); b.dataset.id = id
    b.textContent = `${p.clock ?? ''} ${p.type.replace('Pass Reception', 'pass').replace('Pass Incompletion', 'inc').replace('Passing Touchdown', 'pass TD').replace('Rushing Touchdown', 'run TD').replace('Field Goal Good', 'FG')}`
    b.title = c.kind ? `template: ${c.kind}` : `no template: ${c.reason}`
    b.onclick = () => { S.follow = false; $('follow').checked = false; showPlay(id) }
    el.appendChild(b)
  }
  el.scrollLeft = el.scrollWidth
}
function renderBadges() {
  const b = []
  const live = S.source === 'live', rep = S.source === 'replay'
  b.push(live ? (S.state?.kind === 'live' ? chip('l', 'FEED: LIVE · FIELD Handoff → relay → ESPN') : chip('n', 'FEED: LIVE · NOT READING')) : rep ? chip('t', `FEED: RECORDING · ${REPLAY?.recordedAt ?? ''}`) : chip('n', 'FEED: NONE'))
  if (cur) {
    const a = cur.anchor, c = cur.cls, T = cur.track
    b.push(chip('m', 'PLAY-BY-PLAY: MEASURED (ESPN)'))
    b.push(a.losX != null && (a.endX != null || c.kind === 'pass_incomplete') ? chip('m', 'BALL SPOTS: MEASURED') : chip('t', 'BALL SPOTS: PARTLY IN THE FEED'))
    if (T) {
      b.push(chip('t', `ALL 22: TEMPLATE · real play ${cur.fit.donor.id.replace('-', '/')} · stretched ${T.warpMax.toFixed(1)} yd`, `${cur.fit.basis}. Positions, speed and facing of the 22 players are that other play's, 10 samples a second.`))
      b.push(chip('t', 'LATERAL POSITION: TEMPLATE', 'ESPN gives yards along the field, not the side of the field.'))
      b.push(cur.names.bound.length ? chip('m', `NAMES: ESPN (${cur.names.bound.length} on a body)`, 'ESPN names players on the newest play only; each name is put on the template body that plays the role.') : chip('t', 'NAMES: NONE FOR THIS PLAY', 'ESPN names players on the newest play of a game in progress only (measured 2026-12-22: 0 of 198 plays of the finished game carry names).'))
    } else b.push(chip('n', 'ALL 22: NOT DRAWN', cur.reason || ''))
  }
  $('badges').innerHTML = b.join('')
  const info = []
  if (cur) {
    info.push(`<p><b>This play:</b> ${esc(cur.play.type)}. ${cur.track ? `Template ${esc(cur.fit.donor.id)} (${esc(cur.fit.donor.kind)}), chosen because ${esc(cur.fit.basis)}; stretched by up to ${cur.track.warpMax.toFixed(1)} yards; the fastest player in the drawn play is ${cur.fit.peak.toFixed(1)} yd/s (a template is refused above ${MAX_PLAYER_SPEED}${cur.fit.rejected.length ? `; refused first: ${esc(cur.fit.rejected.map(r => `${r.id} at ${r.peak}`).join(', '))}` : ''}).` : `No body is drawn: ${esc(cur.reason)}.`}</p>`)
    if (cur.names.unbound.length) info.push(`<p><b>Also named by ESPN, not on a body:</b> ${cur.names.unbound.map(p => esc(`${p.name} #${p.jersey ?? '?'} (${p.role})`)).join(', ')}.</p>`)
  }
  info.push('<p><b>Measured (ESPN, through the relay):</b> score, clock, status, the down and distance, the type and text of every play, the ball\'s line of scrimmage and end spot in yards, the catch spot of a completed pass (line plus yards minus yards after the catch), and the players ESPN names on the newest play. <b>Template (Big Data Bowl 2022 season, week 2):</b> where the 22 players and the ball are at each tenth of a second, their speed and facing. No live feed this page can read has player positions. <b>Drawn:</b> stance and stride, the ball\'s height (inferred from the throw and the arrival), body size (typical for the position, not the player\'s), jerseys carry no number.</p>')
  info.push(`<p><b>Why a template:</b> a play is drawn on the nearest of ${D.length} real plays (${Object.entries(D.reduce((a, d) => ((a[d.kind] = (a[d.kind] || 0) + 1), a), {})).map(([k, n]) => `${n} ${k.replace('_', ' ')}`).join(', ')}), stretched so its ball lands on the live spots. A play with no template of its kind (kickoff, punt, field goal, penalty, timeout, turnover, kneel) is not drawn as bodies.</p>`)
  $('info').innerHTML = info.join('')
}
function banner(kind, text, button) {
  const el = $('banner'); el.className = text ? `show ${kind === 'ok' ? 'ok' : 'bad'}` : ''; el.textContent = text || ''
  $('allow').hidden = !button
}
function updateStatus() {
  const m = S.meta, now = Date.now(); const bits = []
  if (m) {
    bits.push(`read ${Math.round((now - m.polledAt) / 1000)} s ago${m.storedAt ? ` (cached ${Math.round((now - m.storedAt) / 1000)} s)` : ''}`)
    const last = S.order.length ? S.seen.get(S.order.at(-1)) : null, age = last ? playAgeSeconds(last, now) : null
    if (age != null && S.source === 'live') bits.push(`newest play stamped ${age} s ago`)
    if (S.feed?.servedAt && S.source === 'live') bits.push(`relay shaped it ${Math.max(0, Math.round((now - Date.parse(S.feed.servedAt)) / 1000))} s ago`)
  }
  $('status').textContent = bits.join(' · ')
}

// ---------------------------------------------------------------- feed in
function ingest(feed, meta) {
  S.feed = feed; S.meta = meta; S.state = { kind: S.source === 'replay' ? 'replay' : 'live' }
  const fresh = mergePlays(S.seen, feed.plays)
  for (const p of fresh) S.order.push(p.id)
  banner('ok', '', false)
  if (fresh.length && (S.follow || S.curId == null)) showPlay(S.order.at(-1))
  else { renderHud(); renderStrip(); renderBadges() }
  updateStatus()
}
function onState(st) {
  S.state = st
  if (st.kind === 'denied' || st.kind === 'error' || st.kind === 'bad-reply' || st.kind === 'unavailable') banner('bad', st.text, !!st.needsButton)
  else banner('ok', st.kind === 'connecting' || st.kind === 'replay' || st.kind === 'replay-end' ? st.text : '', false)
  renderBadges()
}
let handle = null
async function setSource(kind) {
  handle?.stop?.(); handle = null
  S.source = kind; S.seen = new Map(); S.order = []; S.curId = null; S.feed = null; S.meta = null; cur = null; clearLabels()
  for (const r of [...poolO, ...poolD]) r.root.visible = false
  lineLos.visible = lineCatch.visible = lineEnd.visible = false
  document.querySelectorAll('#src button').forEach(b => b.classList.toggle('on', b.dataset.k === kind))
  $('score').textContent = 'no feed yet'; $('clock').textContent = ''; $('down').textContent = ''; $('ptext').textContent = ''; renderStrip(); renderBadges(); banner('ok', '', false)
  if (kind === 'live') handle = await startLive({ claudeObj: typeof claude !== 'undefined' ? claude : (window.claude ?? null), event: $('event').value.trim(), onFeed: ingest, onState })
  else if (REPLAY) handle = startReplay({ recording: REPLAY, onFeed: ingest, onState, everyMs: Number(new URLSearchParams(location.search).get('replayms')) || 4000 })
  else onState({ kind: 'unavailable', text: 'This build has no recording.' })
}

// ---------------------------------------------------------------- size, labels, ui
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); paths = {}; if (S.auto) applyAuto()
}
new ResizeObserver(resize).observe(canvas)
const v3 = new THREE.Vector3()
function updateLabels() {
  const w = canvas.clientWidth, h = canvas.clientHeight
  for (const el of labelEls) {
    el.style.display = 'none'; if (!S.names || !cur?.track) continue
    el._rig.head.getWorldPosition(v3); v3.y += 0.3 * S.size; v3.project(camera)
    if (v3.z > 1 || Math.abs(v3.x) > 1.05 || Math.abs(v3.y) > 1.05) continue
    el.style.display = ''; el.style.left = ((v3.x + 1) / 2) * w + 'px'; el.style.top = ((1 - v3.y) / 2) * h + 'px'
  }
  ballLabel.style.display = 'none'
  if (S.names && cur) { v3.copy(ballMesh.position); v3.y += 0.62; v3.project(camera); if (v3.z <= 1 && Math.abs(v3.x) <= 1.05 && Math.abs(v3.y) <= 1.05) { ballLabel.style.display = ''; ballLabel.style.left = ((v3.x + 1) / 2) * w + 'px'; ballLabel.style.top = ((1 - v3.y) / 2) * h + 'px'; ballLabel.textContent = cur.track ? 'ball' : 'ball (side of field not in the feed)' } }
}
const dur = () => (cur?.track ? ((cur.track.n - 1) * 100) / 1000 : 0)
const timeLbl = () => { $('time').textContent = cur?.track ? `${(S.u * dur()).toFixed(1)} / ${dur().toFixed(1)} s` : '' }
function setU(u) { S.u = clamp(u, 0, 1); $('scrub').value = Math.round(S.u * 1000); updateScene(); if (S.auto) applyAuto(); timeLbl() }
$('play').onclick = () => { S.playing = !S.playing; $('play').textContent = S.playing ? 'Pause' : 'Play' }
document.querySelectorAll('#spd button').forEach(b => { b.onclick = () => { S.speed = Number(b.dataset.s); document.querySelectorAll('#spd button').forEach(x => x.classList.toggle('on', x === b)) } })
$('scrub').oninput = e => { S.playing = false; $('play').textContent = 'Play'; setU(Number(e.target.value) / 1000) }
document.querySelectorAll('#cams button').forEach(b => { b.onclick = () => setCam(b.dataset.c) })
$('free').onclick = () => setCam(null)
$('names').onchange = e => { S.names = e.target.checked }
$('follow').onchange = e => { S.follow = e.target.checked; if (S.follow && S.order.length) showPlay(S.order.at(-1)) }
document.querySelectorAll('#src button').forEach(b => { b.onclick = () => setSource(b.dataset.k) })
$('go').onclick = () => setSource('live')
$('allow').onclick = () => handle?.once?.()
$('event').addEventListener('keydown', e => { if (e.key === 'Enter') setSource('live') })

let last = performance.now(), nDrawn = 0
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  if (S.playing && cur?.track) {
    if (S.hold > 0) { S.hold -= dt; if (S.hold <= 0) setU(0) } else { const u = S.u + (dt * S.speed) / dur(); if (u >= 1) { setU(1); S.hold = 1.4 } else setU(u) }
  }
  controls.update(); updateLabels(); renderer.render(scene, camera); nDrawn++
  requestAnimationFrame(frame)
}
setInterval(updateStatus, 1000)
resize(); camSet(); controls.target.set(0, 0, 0); camera.position.set(-30, 26, 38); camera.lookAt(0, 0, 0)
requestAnimationFrame(frame)
setSource('live')

// the page's own state, for the verifier
window.__live = {
  THREE, S, DONORS, camera, controls, renderer, scene, ballMesh, ingest, showPlay, setSource, setCam, setU, buildPath, holdPoints, poseAtU, MODES, STEPS, fovFor2, setLens,
  get cur() { return cur }, get pools() { return { poolO, poolD } }, get fitBuf() { return fitBuf }, resize, updateScene, applyAuto, ballHeight, lines: { lineLos, lineCatch, lineEnd }, labelEls, PLAYER_TOP,
  advance(dt) { if (!cur?.track) return S.u; let u = S.u + (dt * S.speed) / dur(); if (u > 1) u = 1; setU(u); return S.u },
}

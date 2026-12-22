// One play of Monday night, 5 seconds, high poly. Positions, speed and body orientation of all 22 players and the football
// are the archive's samples (10 Hz, 51 frames); between two samples the page interpolates. Stance and stride are drawn from
// the measured speed (same poseAt as the drive-chart prototype). The ball's height is inferred: carried, falling at the fumble,
// on the grass until the recovery, carried again.
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { paintGround, buildStadium, buildSkyDome, buildGoalpost, buildPylons, toWorld } from '../../nfl-drive-chart-3d/src/field.js'
import { decodePlay, sampleAt, headingAt, FRAME_MS, BALL_GROUND, BALL_CARRY } from '../../nfl-drive-chart-3d/src/frames.js'
import { fitView, needDistance, unit } from '../../nfl-drive-chart-3d/src/camfit.js'
import { poseAt, makeKit } from '../../nfl-drive-chart-3d/src/players.js'
import { makePlayerHi, makeBallHi, QUALITY } from './players-hi.js'

const $ = id => document.getElementById(id)
const DATA = JSON.parse($('data').textContent)
const W = DATA.window, PF = decodePlay(DATA.raw), CLIP_S = W.ms / 1000
const fromF = W.from, nF = W.frames
const ev = name => { const e = DATA.raw.ev.find(e => e[1] === name); return e ? e[0] : null }
const SN = DATA.raw.ft.find(f => f[1] === 'SNAP')[0], LINE_SET = ev('line_set')
const FUMBLE = ev('fumble'), RECOVER = ev('fumble_defense_recovered') ?? ev('fumble_offense_recovered')
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t) }
const yawFromDeg = deg => Math.PI / 2 - (deg * Math.PI) / 180
const tn = x => Math.tan((x * Math.PI) / 360)
const BASE_FOV = 38, REF_ASPECT = 1.5, FIT_MARGIN = 0.94, PLAYER_TOP = 2.6
const fovFor = (aspect, base = BASE_FOV) => (aspect >= REF_ASPECT ? base : Math.min(100, (2 * Math.atan((tn(base) * REF_ASPECT) / aspect) * 180) / Math.PI))
const fovFor2 = base => fovFor(camera.aspect, base)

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

const G = DATA.game, night = parseInt(G.kick, 10) >= 19, dome = G.roof === 'dome' || G.roof === 'closed'
const hemi = new THREE.HemisphereLight(0xdfe9ff, 0x3b5a3a, night ? 0.55 : 0.95); scene.add(hemi)
const sun = new THREE.DirectionalLight(night ? 0xfff0d8 : 0xffffff, night ? 1.6 : 2.2); sun.castShadow = true
sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.025
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 5, far: 170 })
scene.add(sun, sun.target)
scene.fog = new THREE.Fog(night ? 0x0a1020 : 0xc6d4df, 130, 400)
scene.add(buildStadium({ dome, night }), buildSkyDome({ night, dome }))
const FIELD_W = 53.3
const offT = DATA.teams[DATA.play.off], defT = DATA.teams[DATA.play.def]
const groundMat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, map: paintGround({ left: offT, right: defT, home: DATA.teams[G.home], surface: G.surface }) })
const ground = new THREE.Mesh(new THREE.PlaneGeometry(132, FIELD_W + 12, 132, 65), groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground)
for (const s of [-1, 1]) { const gp = buildGoalpost(s); gp.position.set(s * 60, 0, 0); scene.add(gp) }
scene.add(buildPylons())

// ---------------------------------------------------------------- players and ball
const kitO = makeKit(offT, DATA.play.off === G.home), kitD = makeKit(defT, DATA.play.def === G.home)
const rigG = new THREE.Group(); scene.add(rigG)
const S = { u: 0, playing: true, speed: 1, auto: true, cam: 'action', names: true, size: 1.0 }
const rigs = []
for (let i = 0; i < 22; i++) {
  const id = DATA.raw.ids[i], info = DATA.players[id], side = DATA.raw.clubs[i] === DATA.play.off ? 'O' : 'D'
  const rig = makePlayerHi({ kit: side === 'O' ? kitO : kitD, number: info.j, nflId: id })
  rigG.add(rig.root); rigs.push({ i, id, info, side, pos: info.p, rig })
}
const ballMesh = makeBallHi(); ballMesh.userData.yaw = 0; rigG.add(ballMesh)
const ballRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.74, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.9, depthWrite: false })); ballRing.position.y = 0.035; rigG.add(ballRing)
const labelEls = rigs.map(o => { const d = document.createElement('div'); d.className = 'lbl ' + (o.side === 'O' ? 'o' : 'd'); const last = o.info.n.split(' ').slice(1).join(' ') || o.info.n; d.textContent = `${o.info.j} ${last}`; $('labels').appendChild(d); return d })
const ballLabel = (() => { const d = document.createElement('div'); d.className = 'lbl b'; d.textContent = 'ball'; $('labels').appendChild(d); return d })()
function applyBodies() { for (const o of rigs) o.rig.setBody(o.info.h, o.info.w, S.size) }

const phaseAt = f => (LINE_SET != null && f < LINE_SET ? 'huddle' : f < SN ? 'set' : 'play')
// the ball's height is not tracked: carried from the snap; at the fumble it falls to the grass (5 frames) and lies there until the recovery, then is carried again (4 frames)
function ballHeight(f) {
  if (f <= SN) return BALL_GROUND
  let h = lerp(BALL_GROUND, BALL_CARRY, smooth((f - SN) / 8))
  if (FUMBLE != null && f >= FUMBLE) {
    h = lerp(BALL_CARRY, BALL_GROUND, smooth((f - FUMBLE) / 5))
    if (RECOVER != null && f >= RECOVER) h = lerp(BALL_GROUND, BALL_CARRY, smooth((f - RECOVER) / 4))
  }
  return h
}
const frameOf = u => fromF + (nF - 1) * u

function updateScene() {
  const f = frameOf(S.u), phase = phaseAt(f), b = sampleAt(PF, 22, f), bw = toWorld(b.x, b.y)
  for (const o of rigs) {
    const sm = sampleAt(PF, o.i, f), w = toWorld(sm.x, sm.y)
    o.dBall = Math.hypot(w.x - bw.x, w.z - bw.z)
    o.rig.root.position.set(w.x, 0, w.z)
    o.rig.root.rotation.y = yawFromDeg(sm.o)
    o.rig.setPose(poseAt({ pos: o.pos, side: o.side, phase, speed: sm.s, ph: sm.ph, throwK: 0, gun: false }))
  }
  ballMesh.position.set(bw.x, ballHeight(f), bw.z); ballRing.position.set(bw.x, 0.035, bw.z)
  const hd = headingAt(PF, 22, f, 3); if (hd != null) ballMesh.userData.yaw = yawFromDeg(hd)
  ballMesh.rotation.y = ballMesh.userData.yaw
}

// ---------------------------------------------------------------- camera
// Three framings, each the nearest camera that holds what it names, in closed form (camfit.js), turning slowly through the 5 s:
//   Action  the ball and every player within 13 yards of it (at least 6, at most 12), feet and helmets, 0.6 s either side of each moment; a 28 degree lens
//   Ball    the ball and the 3 nearest players, 0.3 s either side, never closer than 7 yards; a 30 degree lens
//   All 22  every player and the ball on all 51 frames at once (the whole play, never cropped)
// Dragging the view hands the camera over; a mode button takes it back.
const STEPS = 100
const MODES = {
  action: { minN: 6, maxN: 12, R: 13, half: 6, minT: 12, smooth: 4, margin: 0.9, fov: 28, az: [-46, 12], el: [28, 38] },
  ball: { minN: 3, maxN: 3, R: 0, half: 3, minT: 7, smooth: 3, margin: 0.9, fov: 30, az: [-40, 18], el: [24, 33] },
  wide: { all: true, margin: FIT_MARGIN, fov: BASE_FOV, az: [-52, 14], el: [22, 34] },
}
const PER = 46
let fitBuf = null, paths = {}, mid = [60, 0, 0]
function buildFit() {
  const buf = new Float32Array(nF * PER * 3); let m = 0, mx = 0, mz = 0
  for (let j = 0; j < nF; j++) {
    const f = fromF + j
    for (let k = 0; k < 22; k++) { const w = toWorld(PF.x[k][f], PF.y[k][f]); buf.set([w.x, 0, w.z, w.x, PLAYER_TOP * S.size, w.z], (j * PER + k * 2) * 3) }
    const bw = toWorld(PF.x[22][f], PF.y[22][f])
    buf.set([bw.x, 0, bw.z, bw.x, ballHeight(f), bw.z], (j * PER + 44) * 3)
    mx += bw.x; mz += bw.z; m++
  }
  mid = [mx / m, 0, mz / m]; fitBuf = buf
}
const dirOf = (u, mode) => {
  const M = MODES[mode], e = smooth(u), az = (lerp(M.az[0], M.az[1], e) * Math.PI) / 180, el = (lerp(M.el[0], M.el[1], e) * Math.PI) / 180
  return unit([Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)])
}
function pivotOf(T, d, t) { // the point the camera orbits about: slid along the view axis to the grass
  const s = Math.abs(d[1]) < 1e-6 ? 0 : clamp(T[1] / d[1], -0.8 * t, 0.8 * t)
  return [T[0] - d[0] * s, T[1] - d[1] * s, T[2] - d[2] * s]
}
// the points a mode must hold at sample u: [x, y, z, ...], and how many
function holdPoints(mode, u) {
  const M = MODES[mode], f = Math.round(frameOf(u)), bw = toWorld(PF.x[22][f], PF.y[22][f])
  const byDist = rigs.map(o => { const w = toWorld(PF.x[o.i][f], PF.y[o.i][f]); return { i: o.i, d: Math.hypot(w.x - bw.x, w.z - bw.z) } }).sort((a, b) => a.d - b.d)
  const near = byDist.slice(0, clamp(byDist.filter(q => q.d <= M.R).length, M.minN, M.maxN))
  const out = []
  for (let g = Math.max(fromF, f - M.half); g <= Math.min(fromF + nF - 1, f + M.half); g++) {
    for (const p of near) { const w = toWorld(PF.x[p.i][g], PF.y[p.i][g]); out.push(w.x, 0, w.z, w.x, PLAYER_TOP * S.size, w.z) }
    const b = toWorld(PF.x[22][g], PF.y[22][g]); out.push(b.x, 0, b.z, b.x, ballHeight(g), b.z)
  }
  return Float32Array.from(out)
}
// The look-at point is smoothed (a moving average of the exact fits), and the distance is then the nearest that holds every point
// when looking at THAT point (needDistance, the same closed-form inequalities as the fit), made steady by a running maximum and
// a moving average over the same window. The maximum is never below the need at any sample inside the window, and an average of
// values that are each at least the need at k is at least the need at k: so every promised point stays inside the frame by construction.
function buildPath(mode) {
  const M = MODES[mode], N = STEPS, ty = tn(fovFor2(M.fov)), sm = M.smooth ?? 0, raw = []
  if (mode === 'wide') buildFit()
  for (let k = 0; k <= N; k++) {
    const u = k / N, d = dirOf(u, mode), pts = mode === 'wide' ? fitBuf : holdPoints(mode, u), n = pts.length / 3, o = mode === 'wide' ? mid : [pts[0], 0, pts[2]]
    raw.push({ d, pts, n, o, T: fitView(pts, n, d, ty, camera.aspect, M.margin, o).T })
  }
  const win = (k, f) => { const lo = Math.max(0, k - sm), hi = Math.min(N, k + sm); let acc = 0; for (let j = lo; j <= hi; j++) acc += f(j); return acc / (hi - lo + 1) }
  const Ts = raw.map((_, k) => [0, 1, 2].map(c => win(k, j => raw[j].T[c])))
  const need = raw.map((q, k) => Math.max(needDistance(q.pts, q.n, q.d, ty, camera.aspect, M.margin, q.o, Ts[k]), M.minT ?? 0))
  const run = need.map((_, k) => Math.max(...need.slice(Math.max(0, k - sm), Math.min(N, k + sm) + 1)))
  const tS = run.map((_, k) => win(k, j => run[j]))
  const path = raw.map((q, k) => {
    const d = q.d, T = Ts[k], dd = (T[0] - q.o[0]) * d[0] + (T[1] - q.o[1]) * d[1] + (T[2] - q.o[2]) * d[2]
    const Tp = [T[0] - d[0] * dd, T[1] - d[1] * dd, T[2] - d[2] * dd] // the look-at point in the plane the distance is measured from
    return { pos: [Tp[0] + d[0] * tS[k], Tp[1] + d[1] * tS[k], Tp[2] + d[2] * tS[k]], piv: pivotOf(Tp, d, tS[k]), t: tS[k] }
  })
  paths[mode] = path
  return path
}
const pathFor = mode => paths[mode] ?? buildPath(mode)
function poseAtU(u, mode = S.cam) {
  const path = pathFor(mode), x = clamp(u, 0, 1) * STEPS, i = Math.min(STEPS - 1, Math.floor(x)), a = path[i], b = path[i + 1], w = x - i
  const mix = (p, q) => [lerp(p[0], q[0], w), lerp(p[1], q[1], w), lerp(p[2], q[2], w)]
  return { pos: mix(a.pos, b.pos), target: mix(a.piv, b.piv) }
}
function applyAuto() { setLens(MODES[S.cam].fov); const p = poseAtU(S.u); camera.position.set(...p.pos); controls.target.set(...p.target); camera.lookAt(controls.target) }
function setLens(v) { const fov = fovFor2(v); if (Math.abs(camera.fov - fov) > 1e-6) { camera.fov = fov; camera.updateProjectionMatrix() } }
function setCam(mode) { // mode: 'action' | 'ball' | 'wide' | null (free)
  S.auto = mode != null; if (mode) S.cam = mode
  document.querySelectorAll('#cams button').forEach(b => b.classList.toggle('on', S.auto && b.dataset.c === S.cam))
  $('free').classList.toggle('on', !S.auto)
  if (S.auto) applyAuto()
}
controls.addEventListener('start', () => setCam(null))

// ---------------------------------------------------------------- size, labels, ui
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix()
  paths = {}; if (S.auto) applyAuto()
}
new ResizeObserver(resize).observe(canvas)
const v3 = new THREE.Vector3()
function updateLabels() {
  const w = canvas.clientWidth, h = canvas.clientHeight, items = []
  rigs.forEach((o, k) => {
    const el = labelEls[k]; el.style.display = 'none'; if (!S.names) return
    o.rig.head.getWorldPosition(v3); v3.y += 0.3 * S.size; v3.project(camera)
    if (v3.z > 1 || Math.abs(v3.x) > 1.05 || Math.abs(v3.y) > 1.05) return
    items.push({ k, x: ((v3.x + 1) / 2) * w, y: ((1 - v3.y) / 2) * h, tw: el.textContent.length * 6.7 + 6, pr: o.dBall ?? 0 })
  })
  ballLabel.style.display = 'none'
  if (S.names) { v3.copy(ballMesh.position); v3.y += 0.62; v3.project(camera); if (v3.z <= 1 && Math.abs(v3.x) <= 1.05 && Math.abs(v3.y) <= 1.05) items.push({ k: -1, x: ((v3.x + 1) / 2) * w, y: ((1 - v3.y) / 2) * h, tw: 30, pr: -1 }) }
  items.sort((p, q) => p.pr - q.pr)
  const placed = []
  for (const it of items) {
    const r = { x0: it.x - it.tw / 2, x1: it.x + it.tw / 2, y0: it.y - 14, y1: it.y }
    if (placed.some(q => r.x0 < q.x1 && r.x1 > q.x0 && r.y0 < q.y1 && r.y1 > q.y0)) continue
    placed.push(r); const el = it.k < 0 ? ballLabel : labelEls[it.k]; el.style.display = ''; el.style.left = it.x + 'px'; el.style.top = it.y + 'px'
  }
}
const P = DATA.play, ordinal = ['', '1st', '2nd', '3rd', '4th']
$('cMatch').textContent = `${G.away} at ${G.home}`
$('cWhen').textContent = `${G.weekday} night, ${G.date} · kickoff ${G.kick} · ${G.stadium}`
$('cDown').textContent = `Q${P.q} ${P.clk} · ${ordinal[P.dn] ?? ''} & ${P.ytg} · ${P.off} ball at ${P.spot} · ${P.off} ${P.offScore}, ${P.def} ${P.defScore} at the snap`
$('cDesc').textContent = P.desc.replace(/\s+/g, ' ').trim()
let totalTri = 0
function setInfo() {
  const per = rigs.map(o => o.rig.triangles()), ballTri = ballMesh.userData.triangles()
  totalTri = per.reduce((a, b) => a + b, 0) + ballTri
  const drawn = renderer.info.render.triangles
  $('info').innerHTML = `<b>High poly:</b> ${Math.round(Math.min(...per)).toLocaleString()} to ${Math.round(Math.max(...per)).toLocaleString()} triangles per player, ${totalTri.toLocaleString()} for 22 players and the ball${drawn ? `; ${drawn.toLocaleString()} drawn per frame with the stadium and the shadow pass` : ''}. ` +
    `<b>Measured:</b> position, speed and body orientation of all 22 players and the ball, 10 samples a second (NFL Big Data Bowl 2022 season, week 2). <b>Drawn, not measured:</b> stance and stride, the ball's height (inferred: falls at the fumble, lies until the recovery). ` +
    `<b>The play:</b> ${DATA.source.chosen}.`
}
const timeLbl = () => { const f = frameOf(S.u); $('time').textContent = `${(S.u * CLIP_S).toFixed(1)} / ${CLIP_S.toFixed(1)} s · frame ${f.toFixed(1)}` }
function setU(u) { S.u = clamp(u, 0, 1); $('scrub').value = Math.round(S.u * 1000); updateScene(); if (S.auto) applyAuto(); timeLbl() }
$('play').onclick = () => { S.playing = !S.playing; $('play').textContent = S.playing ? 'Pause' : 'Play' }
document.querySelectorAll('#spd button').forEach(b => { b.onclick = () => { S.speed = Number(b.dataset.s); document.querySelectorAll('#spd button').forEach(x => x.classList.toggle('on', x === b)) } })
$('scrub').oninput = e => { S.playing = false; $('play').textContent = 'Play'; setU(Number(e.target.value) / 1000) }
document.querySelectorAll('#cams button').forEach(b => { b.onclick = () => setCam(b.dataset.c) })
$('free').onclick = () => setCam(null)
$('names').onchange = e => { S.names = e.target.checked }
$('size').oninput = e => { S.size = Number(e.target.value) / 10; applyBodies(); paths = {}; updateScene(); if (S.auto) applyAuto() }

let last = performance.now(), nDrawn = 0
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  if (S.playing) { let u = S.u + (dt * S.speed) / CLIP_S; if (u >= 1) u -= 1; setU(u) }
  controls.update(); updateLabels()
  renderer.render(scene, camera); nDrawn++
  if (nDrawn === 2) setInfo()
  requestAnimationFrame(frame)
}

$('about').open = window.innerWidth >= 900
applyBodies(); resize(); setU(0)
sun.position.set(mid[0] - 18, 48, mid[2] + 22); sun.target.position.set(mid[0] + 4, 0, mid[2])
requestAnimationFrame(frame)

// the page's own state, for the verifier
window.__clip = {
  THREE, DATA, S, PF, rigs, ballMesh, camera, controls, renderer, scene, QUALITY,
  setU, setCam, setLens, fovFor2, frameOf, poseAtU, ballHeight, fitBuf: () => fitBuf, buildPath, holdPoints, MODES, STEPS, resize, FRAME_MS, nF, fromF, updateScene, PLAYER_TOP, FIT_MARGIN, mid: () => mid,
  advance(dt) { let u = S.u + (dt * S.speed) / CLIP_S; if (u >= 1 - 1e-9) u -= 1; setU(u); return S.u },
  triangles: () => totalTri,
}

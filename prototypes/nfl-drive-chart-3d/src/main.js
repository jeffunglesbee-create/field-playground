import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { FIELD_W, HALF_W, toWorld, paintGround, buildStadium, buildGoalpost, buildPylons, buildBoards, buildSkyDome } from './field.js'
import { makePlayer, makeKit, makeBall, poseFor, lerpPose } from './players.js'

const DATA = JSON.parse(document.getElementById('data').textContent)
const $ = id => document.getElementById(id)
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e }
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const ORD = ['', '1st', '2nd', '3rd', '4th']
const YPS_TO_MPH = 2.0455

// result categories: colour AND a text label are always shown together
const RESULT = {
  Touchdown: { c: '#f2c230', s: 'TD' }, 'Field goal': { c: '#54c7a2', s: 'FG' }, Punt: { c: '#9aa5b4', s: 'Punt' },
  Turnover: { c: '#ef5b5b', s: 'Turnover' }, 'Turnover on downs': { c: '#f08a3c', s: 'Downs' }, 'End of half': { c: '#66707f', s: 'Half' },
  Safety: { c: '#b57be0', s: 'Safety' }, 'Opp touchdown': { c: '#ef5b5b', s: 'Opp TD' }, 'PAT only': { c: '#66707f', s: 'PAT only' },
}
const SUFFIX = /^(jr\.?|sr\.?|ii|iii|iv|v)$/i
const lastName = n => { const t = String(n ?? '').trim().split(/\s+/).filter(w => !SUFFIX.test(w)); return t.length ? t[t.length - 1] : '' }
const labelText = info => (S.names ? `${info.j ?? ''} ${lastName(info.n)}` : `${info.j ?? ''}`).trim()
const resOf = d => RESULT[d.kind === 'patOnly' ? 'PAT only' : d.result] ?? { c: '#66707f', s: d.result ?? '?' }

// ------------------------------------------------------------------ state
const S = {
  gi: 0, mode: 'board', di: null, pi: 0, t: 0, cam: 'all22', sel: null, hov: null,
  labels: true, names: true, vec: true, body: true, size: 1.4, playing: false, speed: 0.5,
}
const game = () => DATA.games[S.gi]
const drive = () => (S.di == null ? null : game().drives[S.di])
const play = () => drive()?.plays[S.pi]
const team = abbr => ({ abbr, ...DATA.teams[abbr] })
const losOff = p => 110 - p.yl // offense-frame x of the line of scrimmage

// ------------------------------------------------------------------ renderer / scene
const canvas = $('gl')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(38, 1.6, 0.5, 900)
camera.position.set(0, 90, 80)
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = Math.PI * 0.495; controls.minDistance = 4; controls.maxDistance = 220

const hemi = new THREE.HemisphereLight(0xdfe9ff, 0x3b5a3a, 0.9); scene.add(hemi)
const sun = new THREE.DirectionalLight(0xffffff, 2.1); sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03
Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 5, far: 160 })
scene.add(sun, sun.target)

const groundMat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 })
const ground = new THREE.Mesh(new THREE.PlaneGeometry(132, FIELD_W + 12, 132, 65), groundMat)
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground)
const fixed = new THREE.Group(); scene.add(fixed) // goalposts, pylons, boards
for (const s of [-1, 1]) { const gp = buildGoalpost(s); gp.position.set(s * 60, 0, 0); fixed.add(gp) }
fixed.add(buildPylons())
const boards = buildBoards(); fixed.add(boards.group)
let stadium = null, sky = null
const groundCache = new Map()

const playG = new THREE.Group(); scene.add(playG) // per-play overlays
const rigG = new THREE.Group(); scene.add(rigG) // players
const driveG = new THREE.Group(); scene.add(driveG) // sideline drive strip (drive mode)
const boardG = new THREE.Group(); scene.add(boardG) // lane chart (board mode)

function disposeGroup(g) {
  for (const c of [...g.children]) {
    g.remove(c)
    c.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); if (o.material && o.userData.ownMat) o.material.dispose() })
  }
}

// ------------------------------------------------------------------ game / drive setup
let kitO = null, kitD = null, ballMesh = null
function lighting() {
  const g = game(); const night = parseInt(g.kick, 10) >= 19; const dome = g.roof === 'dome' || g.roof === 'closed'
  hemi.intensity = night ? 0.55 : dome ? 0.7 : 0.95; sun.intensity = night ? 1.5 : dome ? 1.3 : 2.2
  sun.color.set(night ? 0xfff0d8 : 0xffffff)
  return { night, dome }
}
function loadGame(i) {
  S.gi = i
  const g = game(); const L = lighting()
  if (stadium) { scene.remove(stadium); disposeGroup(stadium) }
  stadium = buildStadium(L); scene.add(stadium)
  if (sky) scene.remove(sky)
  sky = buildSkyDome(L); scene.add(sky)
  scene.fog = new THREE.Fog(L.night ? 0x0a1020 : L.dome ? 0x12151b : 0xc6d4df, 120, 380)
  S.di = null; S.pi = 0; S.sel = null
  renderDriveList(); setMode('board', true)
  const home = team(g.home), away = team(g.away)
  $('scoreline').innerHTML = `<span>${esc(g.away)} <b class="num">${g.awayScore}</b></span><span>${esc(g.home)} <b class="num">${g.homeScore}</b></span><span>${esc(g.date)} · ${esc(g.stadium ?? '')}</span><span>${esc(g.roof ?? '')} · ${esc(g.surface ?? '')}${g.temp != null ? ` · ${g.temp}°F` : ''}${g.wind != null ? ` · wind ${g.wind}` : ''}</span>`
}
function setGround(left, right, home, surface) {
  const key = [left.abbr, right.abbr, home.abbr, surface].join('|')
  if (!groundCache.has(key)) groundCache.set(key, paintGround({ left, right, home, surface }))
  groundMat.map = groundCache.get(key); groundMat.needsUpdate = true
}

function setMode(mode, force) {
  if (S.mode === mode && !force) return
  S.mode = mode
  $('modeBoard').classList.toggle('on', mode === 'board'); $('modeDrive').classList.toggle('on', mode === 'drive')
  $('modeDrive').disabled = S.di == null && mode !== 'drive'
  rigG.visible = playG.visible = driveG.visible = mode === 'drive'
  boardG.visible = mode === 'board'
  $('bottom').style.display = mode === 'drive' ? '' : 'none'
  if (mode === 'board') { buildBoard(); S.playing = false; setNote(); renderPlayPanel(); camTo(camPreset('board')) }
  else if (S.di != null) { selectPlay(S.pi, true) }
  renderDriveListSel()
}

function selectDrive(i) {
  S.di = i; const d = drive(); S.mode = 'drive'
  setMode('drive', true)
  $('modeDrive').disabled = false
  const g = game(); const off = team(d.team), def = team(d.def)
  setGround(off, def, team(g.home), g.surface)
  buildDriveStrip(); renderStrip()
  const first = d.plays.findIndex(p => p.trk)
  selectPlay(first >= 0 ? first : 0, true)
  renderDriveListSel()
}

// ------------------------------------------------------------------ the 22 players for the current play
let rigs = []
function clearRigs() { disposeGroup(rigG); rigs = [] }
function lerpAngle(a, b, t) { let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * t }
const faceOf = (dx, dy) => Math.atan2(dy, dx) // dy in world Z; rotation.y = atan2(-dz, dx) handled by caller

function buildRigs() {
  clearRigs()
  const p = play(), d = drive(), g = game()
  if (!p?.trk) return
  const T = p.trk, n = T.ids.length
  const offTeam = team(d.team), defTeam = team(d.def)
  kitO = makeKit(offTeam, d.team === g.home); kitD = makeKit(defTeam, d.def === g.home)
  const hasRel = !!T.r
  const idxOf = id => T.ids.indexOf(id)
  const target = p.recvId != null ? idxOf(p.recvId) : -1
  const passer = p.passerId != null ? idxOf(p.passerId) : -1
  for (let i = 0; i < n; i++) {
    const id = T.ids[i], side = T.side[i], pos = T.pos[i]
    const info = DATA.players[id] ?? {}
    const sx = T.s[i * 2], sy = T.s[i * 2 + 1]
    const rx = hasRel ? T.r[i * 2] : sx, ry = hasRel ? T.r[i * 2 + 1] : sy
    const moved = Math.hypot(rx - sx, ry - sy)
    const rig = makePlayer({ kit: side === 'O' ? kitO : kitD, number: info.j, nflId: id })
    const faceSnap = side === 'O' ? 0 : Math.PI
    // facing at release is inferred: the way the player travelled, QB toward the target, otherwise unchanged
    let faceRel = faceSnap
    if (moved > 1.5) faceRel = Math.atan2(ry - sy, rx - sx) * -1 // y(football) up = -Z, so negate for rotation.y
    if (i === passer && target >= 0 && hasRel) faceRel = Math.atan2(T.r[target * 2 + 1] - ry, T.r[target * 2] - rx) * -1
    const o = { i, id, side, pos, info, rig, sx, sy, rx, ry, moved, faceSnap, faceRel, isPasser: i === passer, isTarget: i === target,
      poseA: poseFor(pos, side, 'snap', 0, i === passer), poseB: hasRel ? poseFor(pos, side, 'release', moved, i === passer) : poseFor(pos, side, 'snap', 0, i === passer) }
    rig.root.userData.rigIndex = i
    rigG.add(rig.root); rigs.push(o)
  }
  applyBodies()
  // the ball: at the centre's hands at the snap, with the passer at release (inferred, the extract has no ball)
  ballMesh = makeBall(); rigG.add(ballMesh)
}
function applyBodies() {
  for (const o of rigs) {
    const h = S.body ? parseHeightIn(o.info.h) : 73, w = S.body ? o.info.w : 215
    o.rig.setBody(h, w, S.size)
  }
  updateRigs()
}
function parseHeightIn(h) { const m = /^(\d+)'(\d+)"$/.exec(h ?? ''); return m ? Number(m[1]) * 12 + Number(m[2]) : 73 }

const ease = t => t * t * (3 - 2 * t)
function updateRigs() {
  const t = S.t, te = ease(t)
  for (const o of rigs) {
    const x = o.sx + (o.rx - o.sx) * t, y = o.sy + (o.ry - o.sy) * t
    const w = toWorld(x, y)
    o.rig.root.position.set(w.x, 0, w.z)
    o.rig.root.rotation.y = lerpAngle(o.faceSnap, o.faceRel, te)
    o.rig.setPose(lerpPose(o.poseA, o.poseB, te))
    o.rig.ring.visible = S.sel === o.id
    o.rig.ring.material.color.set(S.sel === o.id ? 0xffffff : 0xffd24a)
    o.rig.marker.material.opacity = S.hov === o.id ? 0.75 : 0.3
  }
  if (ballMesh) {
    const c = rigs.find(o => o.pos === 'C' && o.side === 'O'), q = rigs.find(o => o.isPasser)
    if (!c) { ballMesh.visible = false } else {
      ballMesh.visible = true
      const cw = toWorld(c.sx, c.sy), qw = q ? toWorld(q.sx + (q.rx - q.sx) * t, q.sy + (q.ry - q.sy) * t) : cw
      const k = q ? Math.min(1, t / 0.12) : 0
      ballMesh.position.set(cw.x + (qw.x - cw.x) * ease(k), 0.32 + (q ? (t > 0.12 ? 1.5 * Math.min(1, (t - 0.12) * 6) : 0.5 * k) : 0), cw.z + (qw.z - cw.z) * ease(k))
      ballMesh.rotation.y = 0
    }
  }
}

// ------------------------------------------------------------------ per-play overlays
const mat = (color, o = {}) => { const m = new THREE.MeshBasicMaterial({ color, transparent: o.op != null, opacity: o.op ?? 1, depthWrite: o.dw ?? true, side: THREE.DoubleSide }); return m }
function flatLine(x, color, w = 0.2, op = 1) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, FIELD_W), mat(color, { op })); m.userData.ownMat = true; m.position.set(x - 60, 0.05, 0); return m
}
function curtain(x, color, h = 1.1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(FIELD_W, h), mat(color, { op: 0.13, dw: false })); m.userData.ownMat = true
  m.rotation.y = Math.PI / 2; m.position.set(x - 60, h / 2, 0); return m
}
function buildOverlay() {
  disposeGroup(playG)
  const p = play(); if (!p) return
  const x = losOff(p)
  playG.add(flatLine(x, 0x3b82f6, 0.24), curtain(x, 0x3b82f6))
  if (p.ytg != null && p.dn != null) {
    const fd = Math.min(110, x + p.ytg)
    playG.add(flatLine(fd, 0xffd400, 0.24), curtain(fd, 0xffd400))
  }
  if (!p.trk) return
  const T = p.trk
  // movement vectors: straight line snap -> release (net displacement, not the path)
  if (T.r) {
    for (let i = 0; i < T.ids.length; i++) {
      const a = toWorld(T.s[i * 2], T.s[i * 2 + 1]), b = toWorld(T.r[i * 2], T.r[i * 2 + 1])
      const len = a.distanceTo(b); if (len < 0.35) continue
      const col = T.side[i] === 'O' ? 0xffb347 : 0x7fb7ff
      const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.025, 0.09), mat(col, { op: 0.9 })); bar.userData.ownMat = true
      bar.position.copy(a).lerp(b, 0.5); bar.position.y = 0.07; bar.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x)
      bar.userData.vec = true
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 10), mat(col)); tip.userData.ownMat = true
      tip.position.copy(b); tip.position.y = 0.08; tip.rotation.z = -Math.PI / 2; tip.rotation.order = 'YXZ'; tip.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x); tip.userData.vec = true
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.2, 14), mat(col, { op: 0.7 })); dot.userData.ownMat = true; dot.rotation.x = -Math.PI / 2; dot.position.set(a.x, 0.06, a.z); dot.userData.vec = true
      playG.add(bar, tip, dot)
    }
    // pass arc: passer at release -> landing spot (x from air yards, z from the target's release position: approximate)
    const q = T.ids.indexOf(p.passerId), r = T.ids.indexOf(p.recvId)
    if (q >= 0 && r >= 0 && p.ay != null) {
      const a = toWorld(T.r[q * 2], T.r[q * 2 + 1], 2.1), b = toWorld(x + p.ay, T.r[r * 2 + 1], 1.2)
      const dist = a.distanceTo(b)
      const c = a.clone().lerp(b, 0.5); c.y = 2.1 + Math.min(14, 1.5 + dist * 0.22)
      const curve = new THREE.QuadraticBezierCurve3(a, c, b)
      const arc = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.055, 6, false), mat(0xfff2a8, { op: 0.9 })); arc.userData.ownMat = true; arc.userData.arc = true
      const land = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 24), mat(0xfff2a8, { op: 0.9 })); land.userData.ownMat = true; land.rotation.x = -Math.PI / 2; land.position.set(b.x, 0.07, b.z); land.userData.arc = true
      playG.add(arc, land)
    }
  }
  applyOverlayVisibility()
}
function applyOverlayVisibility() {
  playG.traverse(o => { if (o.userData.vec) o.visible = S.vec; if (o.userData.arc) o.visible = S.t > 0.55 })
}

// ------------------------------------------------------------------ drive strip along the near apron (drive mode)
const STRIP_Z = HALF_W + 3.3
function ribbonGeo(x0, x1, z, w, head = 1.6) {
  const dir = Math.sign(x1 - x0) || 1, len = Math.abs(x1 - x0)
  const h = Math.min(head, len * 0.5)
  const s = new THREE.Shape()
  const xs = x0, xe = x1
  s.moveTo(xs, -(z - w / 2)); s.lineTo(xe - dir * h, -(z - w / 2)); s.lineTo(xe - dir * h, -(z - w)); s.lineTo(xe, -z); s.lineTo(xe - dir * h, -(z + w)); s.lineTo(xe - dir * h, -(z + w / 2)); s.lineTo(xs, -(z + w / 2)); s.closePath()
  const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g
}
function buildDriveStrip() {
  disposeGroup(driveG); clearLabels('lane')
  const d = drive(); const col = resOf(d).c
  const track = new THREE.Mesh(new THREE.PlaneGeometry(100, 1.3), mat(0x0b0f14, { op: 0.75 })); track.userData.ownMat = true
  track.rotation.x = -Math.PI / 2; track.position.set(0, 0.04, STRIP_Z); driveG.add(track)
  const sp = d.plays.filter(p => p.yl != null)
  const xs = [losOff(sp[0])]
  for (const p of sp.slice(1)) xs.push(losOff(p))
  const end = d.end100 != null ? 110 - d.end100 : xs[xs.length - 1]
  xs.push(end)
  const a = xs[0], b = xs[xs.length - 1]
  if (Math.abs(b - a) > 0.4) { const r = new THREE.Mesh(ribbonGeo(a - 60, b - 60, STRIP_Z, 0.4), mat(col)); r.userData.ownMat = true; r.position.y = 0.06; driveG.add(r) }
  d.plays.forEach((p, i) => {
    if (p.yl == null) return
    const m = new THREE.Mesh(new THREE.CircleGeometry(p.trk ? 0.42 : 0.28, 20), mat(p.trk ? 0xffffff : 0x8b95a3)); m.userData.ownMat = true
    m.rotation.x = -Math.PI / 2; m.position.set(losOff(p) - 60, 0.08, STRIP_Z); m.userData.playIdx = i; driveG.add(m)
    addLabel('lane', `${i + 1}`, () => new THREE.Vector3(losOff(p) - 60, 0.1, STRIP_Z + 1.15), 'lane-n')
  })
}

// ------------------------------------------------------------------ game board: every drive as a lane
let laneMeshes = []
function buildBoard() {
  disposeGroup(boardG); clearLabels('lane'); laneMeshes = []
  const g = game(); const away = team(g.away), home = team(g.home)
  setGround(away, home, home, g.surface)
  const n = g.drives.length, span = FIELD_W - 7, step = span / (n - 1), w = Math.min(0.9, step * 0.45)
  g.drives.forEach((d, i) => {
    if (d.kind === 'patOnly' || d.start100 == null || d.end100 == null) return
    const flip = d.team !== g.away
    const X = v => (flip ? 120 - v : v) - 60
    const z = -span / 2 + i * step
    const a = 110 - d.start100, b = 110 - d.end100
    const R = resOf(d)
    const base = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(X(a) - X(b)) + 3.4, w * 2.7), mat(0x0b0f14, { op: 0.4 })); base.userData.ownMat = true
    base.rotation.x = -Math.PI / 2; base.position.set((X(a) + X(b)) / 2, 0.045, z); boardG.add(base)
    const geo = Math.abs(b - a) > 0.3 ? ribbonGeo(X(a), X(b), z, w, 1.4) : new THREE.CircleGeometry(w, 12).rotateX(-Math.PI / 2).translate(X(a), 0, z)
    const m = new THREE.Mesh(geo, mat(R.c)); m.userData.ownMat = true; m.position.y = 0.07; m.userData.drive = i; boardG.add(m); laneMeshes.push(m)
    d.plays.forEach(p => {
      if (p.yl == null) return
      const dot = new THREE.Mesh(new THREE.CircleGeometry(p.trk ? 0.3 : 0.18, 14), mat(p.trk ? 0xffffff : 0x1c222b)); dot.userData.ownMat = true
      dot.rotation.x = -Math.PI / 2; dot.position.set(X(110 - p.yl), 0.09, z); boardG.add(dot)
    })
    addLabel('lane', `${d.n} ${d.team}`, () => new THREE.Vector3(X(a) + (flip ? 1.2 : -1.2), 0.1, z), 'lane')
  })
}

// ------------------------------------------------------------------ html labels
const labelPool = { player: [], lane: [] }
const labelLayer = $('labels')
const labelDefs = []
function addLabel(kind, text, posFn, cls) { labelDefs.push({ kind, text, posFn, cls, node: null }) }
function clearLabels(kind) { for (let i = labelDefs.length - 1; i >= 0; i--) if (labelDefs[i].kind === kind) { labelDefs[i].node?.remove(); labelDefs.splice(i, 1) } }
const _v = new THREE.Vector3()
function updateLabels() {
  const W = canvas.clientWidth, H = canvas.clientHeight
  const showPlayers = S.labels && S.mode === 'drive'
  const items = []
  if (S.mode === 'drive') for (const o of rigs) items.push({ node: o.labelNode ??= (() => { const n = el('div', `lbl ${o.side === 'O' ? 'off' : 'def'}`); labelLayer.appendChild(n); return n })(), o, vis: showPlayers })
  for (const d of labelDefs) {
    d.node ??= (() => { const n = el('div', `lbl ${d.cls ?? ''}`, esc(d.text)); labelLayer.appendChild(n); return n })()
    items.push({ node: d.node, d, vis: d.kind === 'lane' })
  }
  for (const it of items) {
    if (it.o) { it.node.textContent = labelText(it.o.info); it.node.classList.toggle('sel', S.sel === it.o.id) }
    if (!it.vis) { it.node.style.display = 'none'; continue }
    if (it.o) { it.o.rig.head.getWorldPosition(_v); _v.y += 0.35 * S.size } else it.d.posFn(_v)
    _v.project(camera)
    if (_v.z > 1 || _v.z < -1) { it.node.style.display = 'none'; continue }
    it.node.style.display = ''; it.node.style.left = `${(_v.x * 0.5 + 0.5) * W}px`; it.node.style.top = `${(-_v.y * 0.5 + 0.5) * H}px`
  }
}
function dropPlayerLabels() { labelLayer.querySelectorAll('.lbl.off,.lbl.def').forEach(n => n.remove()) }

// ------------------------------------------------------------------ camera
let tween = null
function camPreset(name) {
  const p = play()
  const X0 = (p ? losOff(p) : 60) - 60
  const q = rigs.find(o => o.isPasser) ?? rigs.find(o => o.pos === 'QB' && o.side === 'O')
  const qx = q ? toWorld(q.sx, q.sy) : new THREE.Vector3(X0 - 6, 0, 0)
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  switch (name) {
    case 'board': return { pos: V(0, 112, 66), target: V(0, 0, 2), fov: 50 }
    case 'drive': { const d = drive(); const xs = d.plays.filter(p => p.yl != null).map(p => losOff(p) - 60); const c = (Math.min(...xs) + Math.max(...xs)) / 2; return { pos: V(c, 58, 88), target: V(c, 0, 17) } }
    case 'sideline': return { pos: V(X0 + 3, 15, 39), target: V(X0 + 3, 0.5, -1) }
    case 'qb': return { pos: V(qx.x - 8.5, 4.4, qx.z), target: V(X0 + 14, 1.1, qx.z * 0.55) }
    case 'top': return { pos: V(X0 + 2, 64, 0.01), target: V(X0 + 2, 0, 0) }
    case 'defense': return { pos: V(X0 + 31, 21, 3), target: V(X0 - 1, 0.8, 0) }
    default: return { pos: V(X0 - 31, 28, 2), target: V(X0 + 6, 0, 0) } // all22: high, behind the offense
  }
}
function camTo(c, dur = 0.9) {
  tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: c.pos, t1: c.target, f0: camera.fov, f1: c.fov ?? 38, s: performance.now(), dur: dur * 1000 }
}
function stepTween(now) {
  if (!tween) return
  const k = Math.min(1, (now - tween.s) / tween.dur), e = ease(k)
  camera.position.lerpVectors(tween.p0, tween.p1, e); controls.target.lerpVectors(tween.t0, tween.t1, e)
  camera.fov = tween.f0 + (tween.f1 - tween.f0) * e; camera.updateProjectionMatrix()
  if (k >= 1) tween = null
}
function setCam(name) {
  S.cam = name
  document.querySelectorAll('#camSeg button').forEach(b => b.classList.toggle('on', b.dataset.cam === name))
  camTo(camPreset(name))
}

// ------------------------------------------------------------------ selection / UI
function selectPlay(i, keepCam) {
  const d = drive(); if (!d) return
  S.pi = Math.max(0, Math.min(d.plays.length - 1, i)); S.t = 0; S.playing = false
  const p = play()
  S.sel = null
  dropPlayerLabels()
  buildRigs(); buildOverlay()
  $('morph').disabled = !(p.trk?.r); $('morph').value = 0
  $('play').disabled = !(p.trk?.r); $('play').textContent = 'Play'
  updateRigs(); applyOverlayVisibility()
  const sunX = losOff(p) - 60
  sun.position.set(sunX - 18, 48, 22); sun.target.position.set(sunX + 4, 0, 0)
  drawBoard(); setNote(); renderPlayPanel(); renderRoster(); renderCard(); renderStripSel(); renderMorph()
  if (S.cam === 'drive') S.cam = 'all22'
  camTo(camPreset(S.cam), keepCam ? 1.1 : 0.8)
  if (!keepCam) document.querySelectorAll('#camSeg button').forEach(b => b.classList.toggle('on', b.dataset.cam === S.cam))
  else document.querySelectorAll('#camSeg button').forEach(b => b.classList.toggle('on', b.dataset.cam === S.cam))
}
function drawBoard() {
  const p = play(), g = game(), d = drive(); if (!p) return
  const off = d.team === g.away ? [p.sc[0], p.sc[1]] : [p.sc[0], p.sc[1]]
  const scoreAway = d.team === g.away ? p.sc[0] : p.sc[1], scoreHome = d.team === g.away ? p.sc[1] : p.sc[0]
  boards.draw([
    { text: `${g.away} ${scoreAway}`, color: '#ffffff' }, { text: `${g.home} ${scoreHome}`, color: '#ffffff', gap: 90 },
    { text: `Q${p.q} ${p.clk ?? ''}`, color: '#ffd24a' },
    { text: p.dn ? `${ORD[p.dn]} & ${p.ytg}` : (p.type === 'extra_point' ? 'PAT' : p.type.replace('_', ' ').toUpperCase()), color: '#7fe3b3' },
    { text: `${d.team} ball on ${p.spot ?? ''}`, color: '#cfd6df', size: 56 },
  ])
}
function setNote() {
  const n = $('note'); const p = play()
  if (S.mode === 'board') {
    n.innerHTML = `<b>Game board.</b> Every drive of ${esc(game().away)} at ${esc(game().home)} as a lane on the field. ${esc(game().away)} drives left to right, ${esc(game().home)} right to left. White dots are plays with 22-player tracking; dark dots have none. Click a lane.`
  } else if (p?.trk) {
    const rel = p.trk.r
    n.innerHTML = rel ? `<b>Tracked play.</b> Real x/y for all 22 players at the snap and at the pass release. Motion between them is <b>interpolated</b>; body pose and facing are <b>inferred</b>; the ball is placed, not tracked.`
      : `<b>Tracked at the snap only.</b> This play has no pass_forward frame in the extract (sack, scramble or no throw recorded).`
  } else {
    n.innerHTML = `<b>No tracking for this play.</b> The extract holds dropbacks only: runs, kicks and penalties have the situation and model context below but no player positions. Use the chips to move to a tracked play.`
  }
  n.style.display = ''
}
function renderMorph() {
  const p = play(); if (!p) { $('morphLbl').textContent = ''; return }
  if (!p.trk) { $('morphLbl').textContent = 'no tracking'; return }
  if (!p.trk.r) { $('morphLbl').textContent = 'snap frame only'; return }
  const ttt = p.ttt
  $('morphLbl').textContent = S.t <= 0.001 ? 'snap (real)' : S.t >= 0.999 ? 'release (real)' : `interpolated${ttt ? ` · ${(S.t * ttt).toFixed(2)}s of ${ttt.toFixed(2)}s` : ''}`
}

function renderDriveList() {
  const box = $('drives'); box.innerHTML = ''
  const g = game()
  g.drives.forEach((d, i) => {
    const R = resOf(d); const b = el('button', 'drv'); b.dataset.i = i
    const yds = d.start100 != null && d.end100 != null ? d.start100 - d.end100 : null
    const tr = d.plays.filter(p => p.trk).length
    const flip = d.team !== g.away
    b.innerHTML = `<div class="r1"><span class="n num">${d.n}</span><span class="t">${esc(d.team)}</span><span style="color:var(--dim)">Q${d.q} ${esc(d.clk ?? '')}</span><span class="res"><span class="dot" style="background:${R.c}"></span>${esc(R.s)}</span></div>
      <div class="r2"><span class="num">${d.plays.length} plays</span>${yds != null ? `<span class="num">${yds >= 0 ? '+' : ''}${yds} yds</span>` : ''}<span class="num">${esc(d.top ?? '')}</span><span class="num" title="plays with 22-player tracking">${tr} tracked</span></div>
      ${d.start100 != null && d.end100 != null ? `<div class="mini"><u style="left:10%"></u><u style="left:50%"></u><u style="left:90%"></u>${(() => { const a = (110 - d.start100) / 1.2, e = (110 - d.end100) / 1.2; const l = Math.min(a, e), w = Math.max(0.8, Math.abs(e - a)); return `<i style="left:${l}%;width:${w}%;background:${R.c}"></i>` })()}</div>` : ''}`
    b.addEventListener('click', () => selectDrive(i))
    box.appendChild(b)
  })
}
function renderDriveListSel() { document.querySelectorAll('#drives .drv').forEach(b => b.classList.toggle('sel', S.di != null && Number(b.dataset.i) === S.di)) }

const TAG = p => p.res === 'sack' ? 'SACK' : p.type === 'pass' ? 'PASS' : p.type === 'run' ? 'RUN' : p.type === 'punt' ? 'PUNT' : p.type === 'field_goal' ? 'FG' : p.type === 'extra_point' ? 'PAT' : p.type === 'qb_kneel' ? 'KNEEL' : p.type === 'no_play' ? 'PENALTY' : p.type.toUpperCase()
function renderStrip() {
  const box = $('strip'); box.innerHTML = ''
  drive().plays.forEach((p, i) => {
    const c = el('button', 'chip'); c.dataset.i = i; c.setAttribute('role', 'option')
    const gain = p.yg == null ? '' : `${p.yg > 0 ? '+' : ''}${p.yg}`
    c.innerHTML = `<div class="a"><span class="num">${i + 1} ${p.dn ? `${ORD[p.dn]}&amp;${p.ytg}` : ''}</span><span class="trk ${p.trk ? 'y' : ''}" title="${p.trk ? '22 players tracked' : 'no tracking'}"></span></div><div class="b"><span>${TAG(p)}</span><span class="num">${gain}${p.res === 'td' ? ' TD' : p.res === 'int' ? ' INT' : p.fum ? ' FUM' : ''}</span></div>`
    c.addEventListener('click', () => selectPlay(i, true))
    box.appendChild(c)
  })
}
function renderStripSel() {
  document.querySelectorAll('#strip .chip').forEach(c => { const on = Number(c.dataset.i) === S.pi; c.classList.toggle('sel', on); c.setAttribute('aria-selected', on); if (on) c.scrollIntoView({ block: 'nearest', inline: 'center' }) })
}

const sign = v => (v == null ? '–' : (v > 0 ? '+' : '') + v)
function renderPlayPanel() {
  const p = play(), d = drive(), g = game()
  if (S.mode === 'board' || !p) {
    $('desc').innerHTML = `<span style="color:var(--dim)">Select a drive to open it. Each drive shows its plays, and the 22 players where tracking exists.</span>`
    $('playMeta').innerHTML = ''
    const c = g.drives.flatMap(x => x.plays)
    $('sit').innerHTML = `<dt>Game</dt><dd>${esc(g.away)} ${g.awayScore} · ${esc(g.home)} ${g.homeScore}</dd><dt>Stadium</dt><dd>${esc(g.stadium ?? '–')}</dd><dt>Kick</dt><dd>${esc(g.date)} ${esc(g.kick ?? '')} ET</dd><dt>Roof / surface</dt><dd>${esc(g.roof ?? '–')} / ${esc(g.surface ?? '–')}</dd><dt>Weather</dt><dd>${g.temp != null ? `${g.temp}°F` : 'not recorded in source'}${g.wind != null ? `, wind ${g.wind}` : ''}</dd><dt>Spread / total</dt><dd>${g.spread ?? '–'} / ${g.total ?? '–'} (home line)</dd><dt>Coaches</dt><dd>${esc(g.coachAway ?? '')} / ${esc(g.coachHome ?? '')}</dd><dt>Starting QBs</dt><dd>${esc(g.qbAway ?? '')} / ${esc(g.qbHome ?? '')}</dd><dt>Referee</dt><dd>${esc(g.referee ?? '–')}</dd><dt>Plays tracked</dt><dd class="num">${c.filter(x => x.trk).length} of ${c.length}</dd>`
    return
  }
  const R = resOf(d)
  $('desc').textContent = p.desc
  $('playMeta').innerHTML = `<div class="sub" style="padding:6px 0 0"><span class="dot" style="background:${R.c}"></span><b>Drive ${d.n}</b> ${esc(d.team)} · ${esc(R.s)} · play ${S.pi + 1} of ${d.plays.length}</div>`
  const pct = v => v == null ? '–' : `${(v * 100).toFixed(1)}%`
  const wpBar = p.wp != null ? `<div class="bar"><i style="left:0;width:${p.wp * 100}%;background:var(--accent)"></i></div>` : ''
  const epaBar = p.epa != null ? `<div class="bar"><u style="position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:#4a5667"></u><i style="left:${p.epa >= 0 ? 50 : 50 + Math.max(-50, p.epa * 10)}%;width:${Math.min(50, Math.abs(p.epa) * 10)}%;background:${p.epa >= 0 ? 'var(--good)' : 'var(--bad)'}"></i></div>` : ''
  const rows = [
    ['Down and distance', p.dn ? `${ORD[p.dn]} & ${p.ytg}` : '–'], ['Spot', `${esc(p.spot ?? '–')} (${p.yl != null ? p.yl + ' to goal' : '–'})`],
    ['Clock', `Q${p.q} ${esc(p.clk ?? '')}`], ['Score before', `${esc(d.team)} ${p.sc[0]} · ${esc(d.def)} ${p.sc[1]}`],
    ['Result', `${TAG(p)} ${sign(p.yg)} yds${p.fd ? ' · first down' : ''}${p.pen ? ' · penalty' : ''}${p.fum ? ' · fumble lost' : ''}`],
    ['Win prob. (offense)', `${pct(p.wp)}${wpBar}`], ['EPA', `${p.epa == null ? '–' : (p.epa > 0 ? '+' : '') + p.epa.toFixed(2)}${epaBar}`],
    ['Pass prob. (pre-snap)', pct(p.xp)],
    ['Formation', `${esc(p.form ?? '–')}${p.sg ? '' : ''}${p.nh ? ' · no huddle' : ''}`], ['Offense personnel', esc(p.offP ?? '–')], ['Defense personnel', esc(p.defP ?? '–')],
  ]
  if (p.type === 'pass' || p.trk) {
    rows.push(['Defenders in box', p.box ?? '–'], ['Pass rushers', p.rushers ?? '–'], ['Coverage', `${esc((p.cov ?? '–').replace(/_/g, ' '))}${p.mz ? ' · ' + esc(p.mz.replace(/_/g, ' ').toLowerCase()) : ''}`],
      ['Time to throw', p.ttt != null ? `${p.ttt.toFixed(2)} s` : '–'], ['Pressure', p.press == null ? '–' : p.press ? 'yes' : 'no'], ['Target route', esc(p.route ?? '–')],
      ['Air yards', p.ay == null ? '–' : `${p.ay} (${esc(p.len ?? '')} ${esc(p.loc ?? '')})`], ['Completion prob.', pct(p.cp)], ['Yards after catch', p.yac ?? '–'],
      ['Passer / target', `${esc(p.passer ?? '–')} → ${esc(p.recv ?? '–')}`])
  }
  $('sit').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd class="num">${v}</dd>`).join('')
}

function renderRoster() {
  const box = $('rosterBox'); box.innerHTML = ''
  const p = play(); if (!p?.trk) { box.innerHTML = `<div class="sub">${S.mode === 'drive' ? 'No 22-player tracking on this play.' : ''}</div>`; return }
  for (const [label, side] of [['Offense', 'O'], ['Defense', 'D']]) {
    const list = rigs.filter(o => o.side === side)
    const h = el('div', 'sub'); h.innerHTML = `<b>${label}</b> ${esc(side === 'O' ? drive().team : drive().def)} · ${list.length} players`; box.appendChild(h)
    for (const o of list.sort((a, b) => (a.sx - b.sx))) {
      const r = el('button', 'pl'); r.dataset.id = o.id
      if (o.isTarget) r.classList.add('tgt'); if (o.isPasser) r.classList.add('psr')
      r.innerHTML = `<span class="j">${o.info.j ?? ''}</span><span class="nm">${esc(o.info.n ?? 'unknown')}</span><span class="p">${esc(o.pos)}</span>`
      r.addEventListener('click', () => { S.sel = S.sel === o.id ? null : o.id; afterSel() })
      r.addEventListener('mouseenter', () => { S.hov = o.id; updateRigs() }); r.addEventListener('mouseleave', () => { S.hov = null; updateRigs() })
      box.appendChild(r)
    }
  }
}
function afterSel() {
  document.querySelectorAll('#rosterBox .pl').forEach(r => r.classList.toggle('sel', Number(r.dataset.id) === S.sel))
  updateRigs(); renderCard()
}

function renderCard() {
  const b = $('cardBody'); const p = play(); const o = rigs.find(r => r.id === S.sel)
  if (!o || !p?.trk) { b.innerHTML = `<div class="empty">${p?.trk ? 'Click a player in the scene or the list.' : 'No tracked players on this play.'}</div>`; return }
  const T = p.trk, los = losOff(p), i = o.i
  const opp = rigs.filter(r => r.side !== o.side), mates = rigs.filter(r => r.side === o.side && r.id !== o.id)
  const nearest = (list, fx, fy) => list.map(r => ({ r, d: Math.hypot(r[fx[0]] - o[fx[0]], r[fy[0]] - o[fy[0]]) })).sort((a, b) => a.d - b.d)[0]
  const nOppS = nearest(opp, ['sx'], ['sy']), nMateS = nearest(mates, ['sx'], ['sy'])
  const c = rigs.find(r => r.pos === 'C' && r.side === 'O')
  const ballY = c ? c.sy : null
  const depth = o.sx - los
  const lat = ballY != null ? o.sy - ballY : null // + is the offense's left
  const info = o.info
  let moveHtml = ''
  if (T.r) {
    const nOppR = opp.map(r => ({ r, d: Math.hypot(r.rx - o.rx, r.ry - o.ry) })).sort((a, b) => a.d - b.d)[0]
    const mph = p.ttt ? (o.moved / p.ttt) * YPS_TO_MPH : null
    moveHtml = `<dt>Net move to release</dt><dd class="num">${o.moved.toFixed(1)} yd (${(o.rx - o.sx >= 0 ? '+' : '') + (o.rx - o.sx).toFixed(1)} downfield, ${(o.ry - o.sy >= 0 ? '+' : '') + (o.ry - o.sy).toFixed(1)} toward offense's left)</dd>
      <dt>Avg net speed</dt><dd class="num">${mph != null ? `≥ ${mph.toFixed(1)} mph (net move ÷ time to throw; the path is not tracked)` : 'needs time to throw'}</dd>
      <dt>Nearest opponent at release</dt><dd class="num">${nOppR.d.toFixed(1)} yd · ${esc(nOppR.r.info.n ?? '')} ${esc(nOppR.r.pos)}</dd>`
  }
  b.innerHTML = `<div class="nm"><span class="num" style="color:var(--dim)">#${info.j ?? ''}</span> ${esc(info.n ?? 'unknown')}</div>
    <div class="meta">${esc(o.pos)} · ${esc(o.side === 'O' ? drive().team : drive().def)}${o.isPasser ? ' · passer' : ''}${o.isTarget ? ' · target' : ''}</div>
    <dl class="kv"><dt>Height / weight</dt><dd class="num">${esc(info.h ?? '–')} · ${info.w ?? '–'} lb</dd><dt>College</dt><dd>${esc(info.c ?? '–')}</dd><dt>NFL experience</dt><dd class="num">${info.e == null ? '–' : info.e + ' yr'}</dd>
    <dt>Alignment at snap</dt><dd class="num">${Math.abs(depth).toFixed(1)} yd ${depth >= 0 ? 'beyond' : 'behind'} the line${lat != null ? `, ${Math.abs(lat).toFixed(1)} yd ${lat >= 0 ? 'left' : 'right'} of the ball` : ''}</dd>
    <dt>Nearest teammate</dt><dd class="num">${nMateS.d.toFixed(1)} yd · ${esc(nMateS.r.info.n ?? '')} ${esc(nMateS.r.pos)}</dd>
    <dt>Nearest opponent</dt><dd class="num">${nOppS.d.toFixed(1)} yd · ${esc(nOppS.r.info.n ?? '')} ${esc(nOppS.r.pos)}</dd>${moveHtml}</dl>`
}

// ------------------------------------------------------------------ picking
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2()
function pick(ev, objs) {
  const r = canvas.getBoundingClientRect(); mouse.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1)
  ray.setFromCamera(mouse, camera); return ray.intersectObjects(objs, true)
}
let downAt = null
canvas.addEventListener('pointerdown', e => { downAt = { x: e.clientX, y: e.clientY } })
canvas.addEventListener('pointerup', e => {
  if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 4) return
  if (S.mode === 'drive') {
    const hit = pick(e, rigs.map(o => o.rig.root))[0]
    if (hit) { let n = hit.object; while (n && n.userData.rigIndex == null) n = n.parent; const o = rigs[n.userData.rigIndex]; S.sel = S.sel === o.id ? null : o.id; afterSel() }
    else { S.sel = null; afterSel() }
  } else {
    const hit = pick(e, laneMeshes)[0]
    if (hit) selectDrive(hit.object.userData.drive)
  }
})
const tip = $('tip')
canvas.addEventListener('pointermove', e => {
  if (e.buttons) { tip.style.display = 'none'; return }
  let html = ''
  if (S.mode === 'drive') {
    const hit = pick(e, rigs.map(o => o.rig.root))[0]; let id = null
    if (hit) { let n = hit.object; while (n && n.userData.rigIndex == null) n = n.parent; const o = rigs[n.userData.rigIndex]; id = o.id; html = `<b>#${o.info.j ?? ''} ${esc(o.info.n ?? '')}</b><br>${esc(o.pos)} · ${esc(o.info.h ?? '')} ${o.info.w ?? ''} lb` }
    if (id !== S.hov) { S.hov = id; updateRigs() }
  } else {
    const hit = pick(e, laneMeshes)[0]
    laneMeshes.forEach(m => m.scale.z = 1)
    if (hit) { const d = game().drives[hit.object.userData.drive], R = resOf(d); const y = d.start100 - d.end100; html = `<b>Drive ${d.n} · ${esc(d.team)}</b><br>${esc(R.s)} · ${d.plays.length} plays · ${y >= 0 ? '+' : ''}${y} yds<br>Q${d.q} ${esc(d.clk ?? '')} · ${d.plays.filter(p => p.trk).length} tracked` }
  }
  canvas.style.cursor = html ? 'pointer' : ''
  if (html) { tip.innerHTML = html; tip.style.display = 'block'; tip.style.left = `${e.clientX + 14}px`; tip.style.top = `${e.clientY + 14}px` } else tip.style.display = 'none'
})
canvas.addEventListener('pointerleave', () => { tip.style.display = 'none' })

// ------------------------------------------------------------------ controls wiring
function boot() {
  const sel = $('gameSel')
  DATA.games.forEach((g, i) => { const o = el('option', '', `${esc(g.away)} @ ${esc(g.home)} · ${esc(g.date)}`); o.value = i; sel.appendChild(o) })
  sel.addEventListener('change', () => loadGame(Number(sel.value)))
  $('modeBoard').addEventListener('click', () => setMode('board'))
  $('modeDrive').addEventListener('click', () => { if (S.di != null) setMode('drive') })
  const seg = $('camSeg')
  for (const [k, label] of [['all22', 'All-22'], ['sideline', 'Sideline'], ['qb', 'QB view'], ['top', 'Top'], ['defense', 'Defense end'], ['drive', 'Whole drive']]) {
    const b = el('button', '', label); b.dataset.cam = k
    b.addEventListener('click', () => { if (k === 'drive') { S.cam = 'drive'; document.querySelectorAll('#camSeg button').forEach(x => x.classList.toggle('on', x === b)); camTo(camPreset('drive')) } else setCam(k) })
    seg.appendChild(b)
  }
  $('morph').addEventListener('input', e => { S.t = Number(e.target.value) / 1000; S.playing = false; $('play').textContent = 'Play'; afterT() })
  $('play').addEventListener('click', () => {
    if (S.playing) { S.playing = false; $('play').textContent = 'Play'; return }
    if (S.t >= 0.999) S.t = 0
    S.playing = true; $('play').textContent = 'Pause'
  })
  $('optLabels').addEventListener('change', e => { S.labels = e.target.checked })
  $('optNames').addEventListener('change', e => { S.names = e.target.checked })
  $('optVec').addEventListener('change', e => { S.vec = e.target.checked; applyOverlayVisibility() })
  $('optBody').addEventListener('change', e => { S.body = e.target.checked; applyBodies() })
  $('size').addEventListener('input', e => { S.size = Number(e.target.value) / 10; applyBodies() })
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return
    if (S.mode === 'drive' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { const d = drive(); selectPlay(S.pi + (e.key === 'ArrowRight' ? 1 : -1), true); e.preventDefault() }
    else if (S.mode === 'drive' && e.key === ' ') { $('play').click(); e.preventDefault() }
    else if (e.key === 'Escape' && S.mode === 'drive') setMode('board')
    else if (S.mode === 'drive' && /^[1-6]$/.test(e.key)) document.querySelectorAll('#camSeg button')[Number(e.key) - 1]?.click()
  })
  new ResizeObserver(resize).observe(canvas)
  loadGame(0)
  $('loading').remove()
  requestAnimationFrame(frame)
}
function afterT() { $('morph').value = Math.round(S.t * 1000); updateRigs(); applyOverlayVisibility(); renderMorph() }

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return
  renderer.setSize(w, h, false); camera.aspect = w / h
  camera.setViewOffset(w, h, 0, 70, w, h) // lift the scene clear of the bottom controls
  camera.updateProjectionMatrix()
}

let last = performance.now(), frames = 0
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  stepTween(now)
  if (S.playing && play()?.trk?.r) {
    const dur = play().ttt ?? 2.5
    S.t = Math.min(1, S.t + (dt * S.speed) / dur)
    if (S.t >= 1) { S.playing = false; $('play').textContent = 'Play' }
    afterT()
  }
  controls.update()
  updateLabels()
  renderer.render(scene, camera)
  frames++
  requestAnimationFrame(frame)
}

// test/verification hook (read-only snapshot, no behaviour)
window.__drive = {
  S, DATA, THREE,
  info: () => ({ mode: S.mode, game: game().id, drive: S.di, play: S.pi, rigs: rigs.length, tracked: !!play()?.trk, frames, tris: renderer.info.render.triangles, calls: renderer.info.render.calls, players: rigs.map(o => ({ id: o.id, side: o.side, pos: o.pos, n: o.info.n, j: o.info.j, pose: [o.poseA, o.poseB] })) }),
  api: { selectDrive, selectPlay, setMode, setCam, setT: v => { S.t = v; afterT() }, loadGame, camera, controls, rigs: () => rigs, scene, renderer, rigGroup: rigG, laneCount: () => laneMeshes.length, overlay: playG, ball: () => ballMesh },
}
boot()

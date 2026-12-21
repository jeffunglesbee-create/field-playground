import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { FIELD_W, HALF_W, toWorld, paintGround, buildStadium, buildGoalpost, buildPylons, buildBoards, buildSkyDome } from './field.js'
import { makePlayer, makeKit, makeBall, poseAt } from './players.js'
import { loadGameFrames, framesFor, timeline, sampleAt, headingAt, ballHeight, frameName, lastEvent, FRAME_MS } from './frames.js'
import { fitView, needDistance, unit } from './camfit.js'

const DATA = JSON.parse(document.getElementById('data').textContent)
const $ = id => document.getElementById(id)
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e }
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const ORD = ['', '1st', '2nd', '3rd', '4th']
const YPS_TO_MPH = 2.0455
const SPEEDS = [0.25, 0.5, 1, 2]
const yawFromDeg = deg => Math.PI / 2 - (deg * Math.PI) / 180 // body angle (0 = +y, clockwise) -> rotation.y, forward = +X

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
  gi: 0, mode: 'board', di: null, pi: 0, f: 0, PF: null, tl: null, token: 0, cam: 'all22', sel: null, hov: null,
  labels: true, names: true, vec: true, trails: true, body: true, size: 1.4, playing: false, speed: 1,
  fit: null, fol: null, moved: false, // the play's points for framing, the Follow ball state, whether the user has moved the camera since a preset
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
controls.addEventListener('start', () => { S.moved = true })
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = Math.PI * 0.495; controls.minDistance = 4; controls.maxDistance = 220
// In the stacked layout the page scrolls, and the canvas is most of its width: a wheel turn over it scrolls the page, and zooms only
// with ctrl or cmd held (a trackpad pinch arrives as a wheel event with ctrl set). Registered after OrbitControls and in the capture
// phase, which runs first on the target itself.
const STACK_MQ = '(max-width: 999px), (max-aspect-ratio: 5/4)' // the same query as the stacked layout in template.html
canvas.addEventListener('wheel', ev => { if (matchMedia(STACK_MQ).matches && !ev.ctrlKey && !ev.metaKey) ev.stopImmediatePropagation() }, { capture: true })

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
  S.di = null; S.pi = 0; S.sel = null; S.PF = null; S.tl = null; S.token++
  loadGameFrames(g.id).then(() => { if (S.gi === i && S.mode === 'board') setNote() }, e => showError(`Tracking for this game could not be read: ${e.message}`))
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
  const done = selectPlay(first >= 0 ? first : 0, true)
  renderDriveListSel()
  return done
}

// ------------------------------------------------------------------ the 22 players and the ball for the current play
let rigs = []
function clearRigs() { disposeGroup(rigG); rigs = []; ballMesh = null }
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const throwWindow = (f, pf) => (pf == null ? 0 : Math.max(0, 1 - Math.abs(f - pf) / 4)) // frames around pass_forward

function buildRigs() {
  clearRigs()
  const p = play(), d = drive(), g = game()
  if (!p?.trk || !S.PF) return
  const T = p.trk, PF = S.PF, tl = S.tl
  const offTeam = team(d.team), defTeam = team(d.def)
  kitO = makeKit(offTeam, d.team === g.home); kitD = makeKit(defTeam, d.def === g.home)
  const idxOf = id => T.ids.indexOf(id)
  const target = p.recvId != null ? idxOf(p.recvId) : -1
  const passer = p.passerId != null ? idxOf(p.passerId) : -1
  const gunAt = tl.lineSet ?? tl.sn
  for (let i = 0; i < T.ids.length; i++) {
    const id = T.ids[i], side = T.side[i]
    const info = DATA.players[id]
    const pos = info.p
    const rig = makePlayer({ kit: side === 'O' ? kitO : kitD, number: info.j, nflId: id })
    const o = { i, id, side, pos, info, rig, sx: PF.x[i][tl.sn], sy: PF.y[i][tl.sn], isPasser: i === passer, isTarget: i === target, gun: false, live: null }
    rig.root.userData.rigIndex = i
    rigG.add(rig.root); rigs.push(o)
  }
  // shotgun is read from the tracking: the quarterback stands more than 2.5 yd from the ball when the line is set
  for (const o of rigs) if (o.side === 'O' && o.pos === 'QB') o.gun = Math.hypot(PF.x[o.i][gunAt] - PF.x[22][gunAt], PF.y[o.i][gunAt] - PF.y[22][gunAt]) > 2.5
  applyBodies()
  ballMesh = makeBall(); ballMesh.userData.yaw = 0; rigG.add(ballMesh)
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
const phaseAt = (tl, f) => (tl.lineSet != null && f < tl.lineSet ? 'huddle' : f < tl.sn ? 'set' : 'play')
function updateRigs() {
  const PF = S.PF, tl = S.tl
  if (!PF || !rigs.length) return
  const f = S.f, phase = phaseAt(tl, f)
  for (const o of rigs) {
    const sm = sampleAt(PF, o.i, f)
    o.live = sm
    const w = toWorld(sm.x, sm.y)
    o.rig.root.position.set(w.x, 0, w.z)
    o.rig.root.rotation.y = yawFromDeg(sm.o) // the measured body orientation
    o.rig.setPose(poseAt({ pos: o.pos, side: o.side, phase, speed: sm.s, ph: sm.ph, throwK: o.isPasser ? throwWindow(f, tl.pf) : 0, gun: o.gun }))
    o.rig.ring.visible = S.sel === o.id
    o.rig.ring.material.color.set(S.sel === o.id ? 0xffffff : 0xffd24a)
    o.rig.marker.material.opacity = S.hov === o.id ? 0.75 : 0.3
  }
  if (ballMesh) {
    const b = sampleAt(PF, 22, f), w = toWorld(b.x, b.y)
    ballMesh.position.set(w.x, ballHeight(PF, tl, f), w.z) // x, y tracked; height inferred
    const hd = headingAt(PF, 22, f, 3)
    if (hd != null) ballMesh.userData.yaw = yawFromDeg(hd)
    ballMesh.rotation.y = ballMesh.userData.yaw
  }
  updateOverlayLive()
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
let trailObjs = [], arrowObjs = []
const SHAFT = new THREE.BoxGeometry(1, 0.03, 0.09).translate(0.5, 0, 0); SHAFT.userData.shared = true
const HEAD = new THREE.ConeGeometry(0.2, 0.5, 10).rotateZ(-Math.PI / 2).translate(0.25, 0, 0); HEAD.userData.shared = true
function buildOverlay() {
  disposeGroup(playG); trailObjs = []; arrowObjs = []
  const p = play(); if (!p) return
  const x = losOff(p)
  playG.add(flatLine(x, 0x3b82f6, 0.24), curtain(x, 0x3b82f6))
  if (p.ytg != null && p.dn != null) {
    const fd = Math.min(110, x + p.ytg)
    playG.add(flatLine(fd, 0xffd400, 0.24), curtain(fd, 0xffd400))
  }
  if (!p.trk || !S.PF) return
  const PF = S.PF, tl = S.tl, n = PF.n, T = p.trk
  for (let k = 0; k < 23; k++) {
    const col = k === 22 ? 0xfff2a8 : T.side[k] === 'O' ? 0xffb347 : 0x7fb7ff
    // the path travelled so far: a vertex per real sample, plus one moving vertex for the current instant
    const arr = new Float32Array((n + 1) * 3)
    for (let i = 0; i < n; i++) { const w = toWorld(PF.x[k][i], PF.y[k][i]); arr[i * 3] = w.x; arr[i * 3 + 1] = k === 22 ? ballHeight(PF, tl, i) : 0.07; arr[i * 3 + 2] = w.z }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3)); g.setDrawRange(0, 1)
    const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: k === 22 ? 0.95 : 0.5 }))
    line.userData.ownMat = true; line.userData.trail = true; line.frustumCulled = false
    playG.add(line); trailObjs.push({ k, arr, g, line })
    if (k < 22) {
      // velocity arrow: along the measured direction of travel, 0.4 yd per yd/s
      const grp = new THREE.Group()
      const shaft = new THREE.Mesh(SHAFT, mat(col, { op: 0.95 })); shaft.userData.ownMat = true
      const head = new THREE.Mesh(HEAD, mat(col)); head.userData.ownMat = true
      grp.add(shaft, head); grp.visible = false; playG.add(grp); arrowObjs.push({ k, grp, shaft, head })
    }
  }
  applyOverlayVisibility()
}
function updateOverlayLive() {
  const PF = S.PF; if (!PF || !trailObjs.length) return
  const f = S.f, i0 = Math.min(PF.n - 1, Math.floor(f + 1e-9))
  for (const t of trailObjs) {
    const sm = sampleAt(PF, t.k, f), w = toWorld(sm.x, sm.y)
    const j = (i0 + 1) * 3
    t.arr[j] = w.x; t.arr[j + 1] = t.k === 22 ? ballHeight(PF, S.tl, f) : 0.07; t.arr[j + 2] = w.z
    t.g.setDrawRange(0, i0 + 2); t.g.attributes.position.needsUpdate = true
  }
  for (const a of arrowObjs) {
    const sm = sampleAt(PF, a.k, f), hd = headingAt(PF, a.k, f, 0.8)
    if (!S.vec || hd == null || sm.s < 0.8) { a.grp.visible = false; continue }
    const len = Math.max(0.2, sm.s * 0.4), w = toWorld(sm.x, sm.y)
    a.grp.visible = true; a.grp.position.set(w.x, 0.09, w.z); a.grp.rotation.y = yawFromDeg(hd)
    a.shaft.scale.x = len; a.head.position.x = len
  }
}
function applyOverlayVisibility() {
  playG.traverse(o => { if (o.userData.trail) o.visible = S.trails })
  updateOverlayLive()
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
function fixedPreset(name) {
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

// ---- framing: the whole play in view --------------------------------------------------------------------------------------
// Four presets keep their viewing direction (the one the fixed pose above looks along) and take their distance and aim from the play:
// the nearest camera along that direction that holds all 22 players (feet and the top of the body) and the ball on every frame
// of the play, 0 to the last (what the scrubber reaches; src/camfit.js solves it in closed form). Follow ball does the same continuously over a
// short window of the play around the current frame. A play with no tracking has no players to frame and keeps the fixed pose.
const FIT_PRESETS = new Set(['all22', 'sideline', 'top', 'defense'])
const FIT_MARGIN = 0.94 // the extremes stop 3% short of each edge of the picture
const PLAYER_TOP = 2.6 // yd per unit of the size slider: the top of the tallest body and the room for its name above it (measured at most 2.47)
const FOLLOW = { back: 3, ahead: 15, tauPos: 0.3, tauUp: 0.25, tauDown: 1.0, zoomMin: 0.1, zoomMax: 4 } // frames behind and ahead; easing times in seconds; user zoom limits
const CAM_FLOOR = 1 // yd: the camera does not go lower than this above the grass
const tanY = () => Math.tan((fitFov(38, camera.aspect) * Math.PI) / 360)
const V3 = (x, y, z) => new THREE.Vector3(x, y, z)
const dirOf = c => unit([c.pos.x - c.target.x, c.pos.y - c.target.y, c.pos.z - c.target.z])
function buildFit() {
  const P = S.PF, n = P.n, x = new Float32Array(n * 23), z = new Float32Array(n * 23), by = new Float32Array(n)
  for (let f = 0; f < n; f++) {
    for (let k = 0; k < 23; k++) { const w = toWorld(P.x[k][f], P.y[k][f]); x[f * 23 + k] = w.x; z[f * 23 + k] = w.z }
    by[f] = ballHeight(P, S.tl, f)
  }
  S.fit = { n, x, z, by, buf: new Float32Array(n * 46 * 3) }
}
// Points to hold in frame for frames f0..f1 (clamped to the play): per frame 22 feet, 22 body tops, the ball and its spot on the grass. Written to S.fit.buf; returns how many.
function fitPoints(f0, f1) {
  const F = S.fit, out = F.buf, top = PLAYER_TOP * S.size
  let m = 0
  for (let f = Math.max(0, f0); f <= Math.min(F.n - 1, f1); f++) {
    for (let k = 0; k < 22; k++) { const x = F.x[f * 23 + k], z = F.z[f * 23 + k]; out[m++] = x; out[m++] = 0; out[m++] = z; out[m++] = x; out[m++] = top; out[m++] = z }
    const bx = F.x[f * 23 + 22], bz = F.z[f * 23 + 22]
    out[m++] = bx; out[m++] = 0; out[m++] = bz; out[m++] = bx; out[m++] = F.by[f]; out[m++] = bz // the ball on the grass beneath it, and where it is
  }
  return m / 3
}
// The best place to look at can be well below the grass (the middle of a deep play on a tilted view). The camera stays where it is and the
// point it orbits slides along the view axis towards the grass, at most 0.8 of the distance either way; lam is how far it slid.
function pivotOf(T, d, t) {
  const lam = Math.abs(d[1]) < 1e-3 ? 0 : clamp(T[1] / d[1], -0.8 * t, 0.8 * t)
  return { P: V3(T[0] - d[0] * lam, T[1] - d[1] * lam, T[2] - d[2] * lam), lam }
}
// The 23 bodies where they are drawn now, at the fractional frame f (linear between frames, as the rigs are placed): same points as fitPoints.
function fitPointsAt(f) {
  const F = S.fit, out = F.buf, top = PLAYER_TOP * S.size, i0 = Math.max(0, Math.min(F.n - 1, Math.floor(f))), i1 = Math.min(F.n - 1, i0 + 1), u = Math.min(1, Math.max(0, f - i0))
  let m = 0
  for (let k = 0; k < 23; k++) {
    const x = F.x[i0 * 23 + k] + (F.x[i1 * 23 + k] - F.x[i0 * 23 + k]) * u, z = F.z[i0 * 23 + k] + (F.z[i1 * 23 + k] - F.z[i0 * 23 + k]) * u
    out[m++] = x; out[m++] = 0; out[m++] = z
    if (k < 22) { out[m++] = x; out[m++] = top; out[m++] = z } else { out[m++] = x; out[m++] = ballHeight(S.PF, S.tl, f); out[m++] = z }
  }
  return m / 3
}
function fitPose(c) {
  const F = S.fit, d = dirOf(c), n = fitPoints(0, F.n - 1)
  const r = fitView(F.buf, n, d, tanY(), camera.aspect, FIT_MARGIN, [c.target.x, c.target.y, c.target.z])
  return { pos: V3(r.T[0] + d[0] * r.t, r.T[1] + d[1] * r.t, r.T[2] + d[2] * r.t), target: pivotOf(r.T, d, r.t).P }
}
function camPreset(name) {
  if (name === 'follow') return followStart()
  const c = fixedPreset(name)
  return S.fit && FIT_PRESETS.has(name) ? fitPose(c) : c
}

// Follow ball: every frame, the nearest camera along the viewing direction that holds all 22 players and the ball for the frames
// from just behind the current one to 1.5 s ahead. The aim eases towards that (0.3 s), the distance grows in a quarter second and relaxes over a
// second, and it is never less than the current frame needs, so the current frame is always held. What the user does with the mouse is kept: the viewing direction, a zoom factor on
// the distance and a pan offset on the aim; each is read back from the camera before the next frame is set.
function followStart() {
  S.fol = null
  if (!S.fit) return fixedPreset('all22')
  S.fol = { d: dirOf(fixedPreset('all22')), zoom: 1, pan: V3(0, 0, 0), P: null, s: 0, set: null }
  return { ...followStep(0), live: true }
}
// State: P, the point on the grass the camera looks at (eased), s, its distance from P along d (eased), and what the user changed.
// Both are defined on the view axis itself, not on a plane through some origin, so nothing in them depends on where a fit started.
function followStep(dt) {
  const F = S.fol, fit = S.fit, ty = tanY(), asp = camera.aspect
  const n = fitPoints(Math.floor(S.f) - FOLLOW.back, Math.ceil(S.f) + FOLLOW.ahead)
  const o = F.P ?? [fit.x[Math.round(S.f) * 23 + 22], 0, fit.z[Math.round(S.f) * 23 + 22]]
  const ideal = fitView(fit.buf, n, F.d, ty, asp, FIT_MARGIN, o), Pi = pivotOf(ideal.T, F.d, ideal.t).P
  if (!F.P) F.P = [Pi.x, Pi.y, Pi.z]
  else { const k = 1 - Math.exp(-dt / FOLLOW.tauPos); F.P[0] += (Pi.x - F.P[0]) * k; F.P[1] += (Pi.y - F.P[1]) * k; F.P[2] += (Pi.z - F.P[2]) * k }
  const need = needDistance(fit.buf, n, F.d, ty, asp, FIT_MARGIN, F.P, F.P)
  F.s = F.s ? F.s + (need - F.s) * (1 - Math.exp(-dt / (need > F.s ? FOLLOW.tauUp : FOLLOW.tauDown))) : need
  // whatever the easing says, the frame on screen is held
  F.s = Math.max(F.s, needDistance(fit.buf, fitPointsAt(S.f), F.d, ty, asp, FIT_MARGIN, F.P, F.P))
  const target = V3(F.P[0] + F.pan.x, F.P[1] + F.pan.y, F.P[2] + F.pan.z), dist = clamp(F.s * F.zoom, controls.minDistance, controls.maxDistance)
  const pos = target.clone().addScaledVector(V3(F.d[0], F.d[1], F.d[2]), dist)
  if (pos.y < CAM_FLOOR) pos.y = CAM_FLOOR
  return { pos, target, dist }
}
// What the user changed since the pose last set: orbit (the direction), dolly (a factor on the distance), pan (an offset on the aim).
function followRead() {
  const F = S.fol; if (!F?.set) return
  const dx = camera.position.x - controls.target.x, dy = camera.position.y - controls.target.y, dz = camera.position.z - controls.target.z, dist = Math.hypot(dx, dy, dz)
  if (dist > 1e-6) { F.d = [dx / dist, dy / dist, dz / dist]; F.zoom = clamp(dist / F.s, FOLLOW.zoomMin, FOLLOW.zoomMax) }
  F.pan.x += controls.target.x - F.set.tgt.x; F.pan.y += controls.target.y - F.set.tgt.y; F.pan.z += controls.target.z - F.set.tgt.z
}
// The field has to stay in view when the canvas is not wide: a preset's field of view is the vertical one for a canvas at
// least REF_ASPECT wide, and below that it widens so the horizontal field of view stays what it is at REF_ASPECT.
const REF_ASPECT = 1.5, MAX_FOV = 100
let baseFov = 38
const fitFov = (base, aspect) => aspect >= REF_ASPECT ? base : Math.min(MAX_FOV, 2 * Math.atan(Math.tan(base * Math.PI / 360) * REF_ASPECT / aspect) * 180 / Math.PI)
function applyFov() { camera.fov = fitFov(baseFov, camera.aspect); camera.updateProjectionMatrix() }
function camTo(c, dur = 0.9) {
  S.moved = false // a preset is being set: until the user drags, wheels or pans, the framing may be refitted
  tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: c.pos, t1: c.target, f0: baseFov, f1: c.fov ?? 38, s: performance.now(), dur: dur * 1000 }
}
function stepTween(now) {
  if (!tween) return
  const k = Math.min(1, (now - tween.s) / tween.dur), e = ease(k)
  camera.position.lerpVectors(tween.p0, tween.p1, e); controls.target.lerpVectors(tween.t0, tween.t1, e)
  baseFov = tween.f0 + (tween.f1 - tween.f0) * e; applyFov()
  if (k >= 1) tween = null
}
function setCam(name) {
  S.cam = name
  document.querySelectorAll('#camSeg button').forEach(b => b.classList.toggle('on', b.dataset.cam === name))
  camTo(camPreset(name))
}

// ------------------------------------------------------------------ selection / UI
async function selectPlay(i, keepCam) {
  const d = drive(); if (!d) return
  S.pi = Math.max(0, Math.min(d.plays.length - 1, i)); S.playing = false
  const p = play(), token = ++S.token
  S.sel = null; S.PF = null; S.tl = null; S.fit = null; S.fol = null
  dropPlayerLabels(); clearRigs(); disposeGroup(playG); showError(null)
  if (p.trk) {
    try { S.PF = await framesFor(game().id, p.id) } catch (e) { showError(`Tracking for this play could not be unpacked: ${e.message}`); return }
    if (token !== S.token) return // another play was chosen while this one unpacked
    S.tl = timeline(S.PF)
    if (S.tl.sn !== p.trk.sn || S.PF.n !== p.trk.n) { showError(`The unpacked tracking (${S.PF.n} frames, snap at ${S.tl.sn}) disagrees with the play record (${p.trk.n}, ${p.trk.sn}).`); S.PF = S.tl = null; return }
    buildFit()
  }
  S.f = p.trk ? (S.tl.lineSet ?? Math.max(0, S.tl.sn - 20)) : 0 // start where the line is set
  buildRigs(); buildOverlay(); setTransport()
  $('play').textContent = 'Play'
  updateRigs(); applyOverlayVisibility()
  const sunX = losOff(p) - 60
  sun.position.set(sunX - 18, 48, 22); sun.target.position.set(sunX + 4, 0, 0)
  drawBoard(); setNote(); renderPlayPanel(); renderRoster(); renderCard(); renderStripSel(); renderTime()
  if (S.cam === 'drive') S.cam = 'all22'
  camTo(camPreset(S.cam), keepCam ? 1.1 : 0.8)
  document.querySelectorAll('#camSeg button').forEach(b => b.classList.toggle('on', b.dataset.cam === S.cam))
}
function drawBoard() {
  const p = play(), g = game(), d = drive(); if (!p) return
  const scoreAway = d.team === g.away ? p.sc[0] : p.sc[1], scoreHome = d.team === g.away ? p.sc[1] : p.sc[0]
  boards.draw([
    { text: `${g.away} ${scoreAway}`, color: '#ffffff' }, { text: `${g.home} ${scoreHome}`, color: '#ffffff', gap: 90 },
    { text: `Q${p.q} ${p.clk ?? ''}`, color: '#ffd24a' },
    { text: p.dn ? `${ORD[p.dn]} & ${p.ytg}` : (p.type === 'extra_point' ? 'PAT' : p.type.replace('_', ' ').toUpperCase()), color: '#7fe3b3' },
    { text: `${d.team} ball on ${p.spot ?? ''}`, color: '#cfd6df', size: 56 },
  ])
}
let errorText = null
function showError(msg) { errorText = msg; setNote() }
function setNote() {
  const n = $('note'); const p = play()
  if (errorText) { n.innerHTML = `<b style="color:var(--bad)">Not shown.</b> ${esc(errorText)}`; n.style.display = ''; return }
  if (S.mode === 'board') {
    n.innerHTML = `<b>Game board.</b> Every drive of ${esc(game().away)} at ${esc(game().home)} as a lane on the field. ${esc(game().away)} drives left to right, ${esc(game().home)} right to left. White dots are plays with full tracking; dark dots have none. Click a lane.`
  } else if (p?.trk) {
    n.innerHTML = `<b>Tracked play, every 0.1 s.</b> Position, speed and body orientation of all 22 players and the ball are the archive's samples; between two samples the page interpolates. Stance and stride are <b>drawn</b> from the measured speed; the ball's height is <b>inferred</b>.`
  } else {
    n.innerHTML = `<b>No tracking for this play.</b> The archive lists scrimmage runs and passes only, and not all of those. Punts, field goals, extra points and penalty-only plays have the situation and model context below but no player positions. Use the chips to move to a tracked play.`
  }
  n.style.display = ''
}

// ---- time: the scrubber, the buttons, the label
const KEY_EV = new Set(['ball_snap', 'snap_direct', 'pass_forward', 'pass_arrived', 'pass_outcome_caught', 'pass_outcome_incomplete', 'pass_outcome_interception', 'pass_outcome_touchdown', 'handoff', 'tackle', 'qb_sack', 'touchdown', 'out_of_bounds', 'fumble', 'qb_kneel'])
function setTransport() {
  const ok = !!(play()?.trk && S.PF)
  for (const id of ['play', 'toStart', 'toSnap', 'toRel', 'toEnd', 'scrub']) $(id).disabled = !ok
  const bar = $('evbar'); bar.innerHTML = ''
  if (!ok) { $('scrub').max = 1000; $('scrub').value = 0; return }
  $('toRel').disabled = S.tl.pf == null
  $('scrub').max = (S.PF.n - 1) * 10
  for (const [i, name] of S.PF.ev) {
    const t = el('i', KEY_EV.has(name) ? 'k' : ''); t.dataset.frame = i; t.dataset.name = name
    t.style.left = `${(i / (S.PF.n - 1)) * 100}%`
    t.title = `${name.replace(/_/g, ' ')} · ${((i - S.tl.sn) / 10).toFixed(1)} s from snap`
    bar.appendChild(t)
  }
}
function renderTime() {
  const p = play()
  if (!p) { $('timeLbl').textContent = ''; return }
  if (!p.trk) { $('timeLbl').textContent = 'no tracking'; return }
  if (!S.PF) { $('timeLbl').textContent = 'unpacking…'; return }
  const f = S.f, sec = (f - S.tl.sn) / 10, real = Math.abs(f - Math.round(f)) < 1e-6
  const ev = lastEvent(S.PF, f)
  $('timeLbl').textContent = `${sec < -0.05 ? '−' : sec > 0.05 ? '+' : ''}${Math.abs(sec).toFixed(1)} s · frame ${Math.round(f) + 1}/${S.PF.n} · ${real ? 'recorded sample' : 'interpolated'}${ev ? ` · ${ev[1].replace(/_/g, ' ')}` : ''}`
  $('timeLbl').title = `${frameName(S.PF, f).replace('_', ' ').toLowerCase()}; seconds are measured from the snap`
  $('scrub').value = Math.round(f * 10)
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
    b.addEventListener('click', () => { selectDrive(i); revealCanvas() })
    box.appendChild(b)
  })
}
// Stacked, the drives list is a screen or more below the canvas: after a drive is picked from it, the page scrolls back to the canvas
// (to its top edge, instantly under prefers-reduced-motion), unless the canvas is already wholly in view. Wide, the list sits beside the canvas.
function revealCanvas() {
  if (!matchMedia(STACK_MQ).matches) return
  const r = $('view').getBoundingClientRect()
  if (r.top >= 0 && r.bottom <= innerHeight) return
  $('view').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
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
  document.querySelectorAll('#strip .chip').forEach(c => { const on = Number(c.dataset.i) === S.pi; c.classList.toggle('sel', on); c.setAttribute('aria-selected', on); if (on) centreChip(c) })
}
// The strip scrolls itself to centre the chosen play. (scrollIntoView would also scroll the page, which cancelled the scroll back to the canvas.)
function centreChip(c) {
  const box = $('strip'), cr = c.getBoundingClientRect(), br = box.getBoundingClientRect()
  box.scrollLeft += (cr.left + cr.width / 2) - (br.left + br.width / 2)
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

const mph = v => v * YPS_TO_MPH
function renderCard() {
  const b = $('cardBody'); const p = play(); const o = rigs.find(r => r.id === S.sel)
  if (!o || !p?.trk || !S.PF) { b.innerHTML = `<div class="empty">${p?.trk ? 'Click a player in the scene or the list.' : 'No tracked players on this play.'}</div>`; return }
  const PF = S.PF, tl = S.tl, los = losOff(p), i = o.i, st = PF.stat[i], n = PF.n
  const opp = rigs.filter(r => r.side !== o.side), mates = rigs.filter(r => r.side === o.side && r.id !== o.id)
  const nearest = (list, at) => list.map(r => ({ r, d: Math.hypot(PF.x[r.i][at] - PF.x[i][at], PF.y[r.i][at] - PF.y[i][at]) })).sort((a, b) => a.d - b.d)[0]
  const nOppS = nearest(opp, tl.sn), nMateS = nearest(mates, tl.sn)
  const depth = o.sx - los
  const lat = o.sy - PF.y[22][tl.sn] // + is the offense's left; from the tracked ball at the snap
  const info = o.info
  const at = fr => `${((fr - tl.sn) / 10).toFixed(1)} s`
  const dSnap = PF.cum[i][n - 1] - PF.cum[i][tl.sn]
  let rel = ''
  if (tl.pf != null) { const nr = nearest(opp, tl.pf); rel = `<dt>Nearest opponent at release</dt><dd class="num">${nr.d.toFixed(1)} yd · ${esc(nr.r.info.n ?? '')} ${esc(nr.r.pos)}</dd>` }
  // speed over the play, the snap marked, a cursor that follows the scrubber
  const top = Math.max(8, st.top), W = 240, H = 44
  const pts = Array.from(PF.s[i], (v, k) => `${((k / (n - 1)) * W).toFixed(1)},${(H - (v / top) * (H - 4) - 1).toFixed(1)}`).join(' ')
  b.innerHTML = `<div class="nm"><span class="num" style="color:var(--dim)">#${info.j ?? ''}</span> ${esc(info.n ?? 'unknown')}</div>
    <div class="meta">${esc(o.pos)} · ${esc(o.side === 'O' ? drive().team : drive().def)}${o.isPasser ? ' · passer' : ''}${o.isTarget ? ' · target' : ''}</div>
    <dl class="kv"><dt>Now</dt><dd class="num" id="cardLive"></dd>
    <dt>Top speed</dt><dd class="num">${mph(st.top).toFixed(1)} mph (${st.top.toFixed(1)} yd/s) at ${at(st.topAt)}</dd>
    <dt>Peak accel.</dt><dd class="num">${st.peakA.toFixed(1)} yd/s² at ${at(st.peakAt)}</dd>
    <dt>Distance run</dt><dd class="num">${st.dist.toFixed(1)} yd in the play · ${dSnap.toFixed(1)} yd after the snap</dd></dl>
    <svg id="spk" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Speed over the play, snap marked"><polyline points="${pts}" fill="none" stroke="#7fb7ff" stroke-width="1.2" vector-effect="non-scaling-stroke"/><line x1="${(tl.sn / (n - 1)) * W}" x2="${(tl.sn / (n - 1)) * W}" y1="0" y2="${H}" stroke="#ffd24a" stroke-width="1" vector-effect="non-scaling-stroke"/><line id="spkCur" x1="0" x2="0" y1="0" y2="${H}" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>
    <dl class="kv"><dt>Height / weight</dt><dd class="num">${esc(info.h ?? '–')} · ${info.w ?? '–'} lb</dd><dt>College</dt><dd>${esc(info.c ?? '–')}</dd><dt>NFL experience</dt><dd class="num">${info.e == null ? '–' : info.e + ' yr'}</dd>
    <dt>Alignment at snap</dt><dd class="num">${Math.abs(depth).toFixed(1)} yd ${depth >= 0 ? 'beyond' : 'behind'} the line, ${Math.abs(lat).toFixed(1)} yd ${lat >= 0 ? 'left' : 'right'} of the ball</dd>
    <dt>Nearest teammate</dt><dd class="num">${nMateS.d.toFixed(1)} yd · ${esc(nMateS.r.info.n ?? '')} ${esc(nMateS.r.pos)}</dd>
    <dt>Nearest opponent</dt><dd class="num">${nOppS.d.toFixed(1)} yd · ${esc(nOppS.r.info.n ?? '')} ${esc(nOppS.r.pos)}</dd>${rel}</dl>`
  updateCardLive()
}
function updateCardLive() {
  const live = $('cardLive'), o = rigs.find(r => r.id === S.sel)
  if (!live || !o?.live || !S.PF) return
  const sm = o.live
  live.textContent = `${mph(sm.s).toFixed(1)} mph · ${sm.a.toFixed(1)} yd/s² · facing ${sm.o == null ? '–' : Math.round(sm.o) + '° (90 = downfield)'}`
  const cur = $('spkCur'); if (cur) { const x = (S.f / (S.PF.n - 1)) * 240; cur.setAttribute('x1', x); cur.setAttribute('x2', x) }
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
  for (const [k, label] of [['all22', 'All-22'], ['sideline', 'Sideline'], ['qb', 'QB view'], ['top', 'Top'], ['defense', 'Defense end'], ['drive', 'Whole drive'], ['follow', 'Follow ball']]) {
    const b = el('button', '', label); b.dataset.cam = k
    b.addEventListener('click', () => { if (k === 'drive') { S.cam = 'drive'; document.querySelectorAll('#camSeg button').forEach(x => x.classList.toggle('on', x === b)); camTo(camPreset('drive')) } else setCam(k) })
    seg.appendChild(b)
  }
  const spd = $('spdSeg')
  for (const v of SPEEDS) { const b = el('button', v === S.speed ? 'on' : '', `${v}×`); b.dataset.speed = v; b.addEventListener('click', () => setSpeed(v)); spd.appendChild(b) }
  $('scrub').addEventListener('input', e => { S.playing = false; $('play').textContent = 'Play'; setFrame(Number(e.target.value) / 10) })
  $('play').addEventListener('click', () => {
    if (!S.PF) return
    if (S.playing) { S.playing = false; $('play').textContent = 'Play'; return }
    if (S.f >= S.PF.n - 1 - 1e-6) setFrame(S.tl.lineSet ?? Math.max(0, S.tl.sn - 20))
    S.playing = true; $('play').textContent = 'Pause'
  })
  const jump = f => { S.playing = false; $('play').textContent = 'Play'; setFrame(f) }
  $('toStart').addEventListener('click', () => jump(0))
  $('toSnap').addEventListener('click', () => jump(S.tl.sn))
  $('toRel').addEventListener('click', () => jump(S.tl.pf))
  $('toEnd').addEventListener('click', () => jump(S.PF.n - 1))
  $('optLabels').addEventListener('change', e => { S.labels = e.target.checked })
  $('optNames').addEventListener('change', e => { S.names = e.target.checked })
  $('optVec').addEventListener('change', e => { S.vec = e.target.checked; applyOverlayVisibility() })
  $('optTrail').addEventListener('change', e => { S.trails = e.target.checked; applyOverlayVisibility() })
  $('optBody').addEventListener('change', e => { S.body = e.target.checked; applyBodies() })
  $('size').addEventListener('input', e => { S.size = Number(e.target.value) / 10; applyBodies(); refit() })
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return
    if (S.mode === 'drive' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { selectPlay(S.pi + (e.key === 'ArrowRight' ? 1 : -1), true); e.preventDefault() }
    else if (S.mode === 'drive' && e.key === ' ') { $('play').click(); e.preventDefault() }
    else if (S.mode === 'drive' && S.PF && (e.key === ',' || e.key === '.')) { S.playing = false; $('play').textContent = 'Play'; setFrame(Math.round(S.f) + (e.key === '.' ? 1 : -1)); e.preventDefault() }
    else if (S.mode === 'drive' && (e.key === '[' || e.key === ']')) { const j = SPEEDS.indexOf(S.speed) + (e.key === ']' ? 1 : -1); if (SPEEDS[j]) setSpeed(SPEEDS[j]) }
    else if (e.key === 'Escape' && S.mode === 'drive') setMode('board')
    else if (S.mode === 'drive' && /^[1-7]$/.test(e.key)) document.querySelectorAll('#camSeg button')[Number(e.key) - 1]?.click()
  })
  new ResizeObserver(resize).observe(canvas)
  loadGame(0)
  $('loading').remove()
  requestAnimationFrame(frame)
}
function setFrame(f) {
  if (!S.PF) return
  S.f = clamp(f, 0, S.PF.n - 1)
  updateRigs(); renderTime(); updateCardLive()
}
function setSpeed(v) { S.speed = v; document.querySelectorAll('#spdSeg button').forEach(b => b.classList.toggle('on', Number(b.dataset.speed) === v)) }

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return
  renderer.setSize(w, h, false); camera.aspect = w / h
  applyFov()
  refit()
}
// The shape of the picture sets how far back the whole play fits, so a fitted preset the user has not touched is fitted again.
function refit() { if (S.mode === 'drive' && S.fit && !S.moved && FIT_PRESETS.has(S.cam)) camTo(camPreset(S.cam), tween ? 0.5 : 0.25) }

let last = performance.now(), frames = 0
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  if (S.playing && S.PF) {
    const end = S.PF.n - 1
    setFrame(Math.min(end, S.f + (dt * 1000 * S.speed) / FRAME_MS)) // real time at 1x: 10 frames a second
    if (S.f >= end) { S.playing = false; $('play').textContent = 'Play' }
  }
  const following = S.cam === 'follow' && S.mode === 'drive' && S.fol && S.fit
  if (following && !tween) followRead()
  const pose = following ? followStep(dt) : null
  if (pose && tween) { tween.p1 = pose.pos; tween.t1 = pose.target } // the glide into Follow ball ends on the live pose
  stepTween(now)
  if (pose) {
    if (tween) S.fol.set = null
    else { camera.position.copy(pose.pos); controls.target.copy(pose.target); S.fol.set = { tgt: pose.target, dist: pose.dist } }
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
  info: () => ({ mode: S.mode, game: game().id, drive: S.di, play: S.pi, rigs: rigs.length, tracked: !!play()?.trk, frame: S.f, n: S.PF?.n ?? null, frames, tris: renderer.info.render.triangles, calls: renderer.info.render.calls, players: rigs.map(o => ({ id: o.id, side: o.side, pos: o.pos, n: o.info.n, j: o.info.j, gun: o.gun })) }),
  api: { STACK_MQ, fitFov, REF_ASPECT, PLAYER_TOP, baseFov: () => baseFov, camPreset, fixedPreset, followStep, followState: () => S.fol, moved: () => S.moved, ballHeight, selectDrive, selectPlay, setMode, setCam, setFrame, setSpeed, loadGame, camera, controls, rigs: () => rigs, scene, renderer, rigGroup: rigG, laneCount: () => laneMeshes.length, overlay: playG, ball: () => ballMesh, play: () => play(), timeline: () => S.tl, tracking: () => S.PF, framesFor, sampleAt, trails: () => trailObjs, arrows: () => arrowObjs },
}
boot()

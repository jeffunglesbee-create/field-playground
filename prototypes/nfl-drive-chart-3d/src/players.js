// Mid-poly football player: ~2.4k triangles, procedural, posed by forward kinematics.
// Model space: forward = +X, up = +Y, the player's right = +Z (matches the field mapping).
// Real roster height scales the body; real roster weight scales the girth.
import * as THREE from 'three'

const THIGH = 0.5, SHIN = 0.5, FOOT_H = 0.05

// ---- shared geometry (built once) --------------------------------------
const down = (g, len) => { g.translate(0, -len / 2, 0); return g }
const G = {
  thigh: down(new THREE.CapsuleGeometry(0.105, THIGH - 0.21, 3, 10), THIGH),
  shin: down(new THREE.CapsuleGeometry(0.078, SHIN - 0.156, 3, 10), SHIN),
  foot: new THREE.BoxGeometry(0.3, 0.08, 0.14, 2, 1, 1).translate(0.08, -0.02, 0),
  upper: down(new THREE.CapsuleGeometry(0.068, 0.37 - 0.136, 3, 10), 0.37),
  fore: down(new THREE.CapsuleGeometry(0.056, 0.31 - 0.112, 3, 10), 0.31),
  hand: new THREE.SphereGeometry(0.06, 10, 8),
  pelvis: new THREE.CylinderGeometry(0.15, 0.17, 0.22, 16).scale(0.82, 1, 1.4),
  pad: new THREE.SphereGeometry(0.14, 14, 10).scale(0.95, 0.8, 1.05),
  helmet: new THREE.SphereGeometry(0.135, 22, 16).scale(1.18, 1, 0.98),
  stripe: new THREE.BoxGeometry(0.34, 0.012, 0.035, 8, 1, 1),
  neck: new THREE.CylinderGeometry(0.05, 0.06, 0.1, 10),
  ring: new THREE.RingGeometry(0.62, 0.78, 40),
  disc: new THREE.CircleGeometry(0.62, 40),
}
// facemask: horizontal bars wrapping the front of the helmet (+X) and two vertical posts
const cage = pts => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))), 14, 0.011, 5)
G.maskBars = [[-0.025, 0.145, 0.1], [-0.075, 0.14, 0.095], [-0.125, 0.115, 0.07]].map(([y, x, z]) =>
  cage([[0.05, y, -z - 0.03], [x - 0.03, y, -z * 0.7], [x + 0.02, y, 0], [x - 0.03, y, z * 0.7], [0.05, y, z + 0.03]]))
G.maskPosts = [-0.04, 0.04].map(z => cage([[0.15, 0.02, z], [0.165, -0.06, z * 0.9], [0.13, -0.135, z * 0.7]]))
// torso: lathe profile (radius, y) from waist to collar, then squashed front-back
G.torso = (() => {
  const pts = [[0.15, 0], [0.18, 0.1], [0.215, 0.26], [0.235, 0.4], [0.225, 0.5], [0.15, 0.58], [0.07, 0.62]].map(([r, y]) => new THREE.Vector2(r, y))
  return new THREE.LatheGeometry(pts, 18).scale(0.78, 1, 1.38)
})()

// ---- poses --------------------------------------------------------------
// t = thigh swing (forward +), k = knee flexion, a = upper-arm swing, e = elbow flexion.
const POSE = {
  stand:    { lean: 0.06, tL: 0.05, kL: 0.12, tR: 0.05, kR: 0.12, spread: 0.12, aL: 0.08, eL: 0.25, aR: 0.08, eR: 0.25 },
  ready2:   { lean: 0.38, tL: 0.58, kL: 1.05, tR: 0.5, kR: 1.0, spread: 0.18, aL: 0.5, eL: 1.0, aR: 0.5, eR: 1.0 },
  three:    { lean: 1.0, tL: 1.1, kL: 1.95, tR: 1.0, kR: 1.85, spread: 0.23, aL: -0.55, eL: 1.2, aR: 1.0, eR: 0.2 },
  qbCenter: { lean: 0.42, tL: 0.45, kL: 0.8, tR: 0.45, kR: 0.8, spread: 0.14, aL: 1.05, eL: 0.45, aR: 1.05, eR: 0.45 },
  qbGun:    { lean: 0.3, tL: 0.5, kL: 0.9, tR: 0.45, kR: 0.85, spread: 0.22, aL: 1.25, eL: 0.35, aR: 1.25, eR: 0.35 },
  passSet:  { lean: 0.26, tL: 0.5, kL: 0.95, tR: 0.42, kR: 0.9, spread: 0.24, aL: 1.1, eL: 1.35, aR: 1.1, eR: 1.35 },
  run:      { lean: 0.32, tL: 0.78, kL: 0.85, tR: -0.42, kR: 1.25, spread: 0.1, aL: -0.75, eL: 1.5, aR: 0.8, eR: 1.5 },
  rush:     { lean: 0.4, tL: 0.8, kL: 0.9, tR: -0.4, kR: 1.25, spread: 0.14, aL: 1.0, eL: 0.6, aR: 0.3, eR: 1.3 },
  throw:    { lean: -0.06, tL: 0.72, kL: 0.5, tR: -0.12, kR: 0.5, spread: 0.2, aL: 1.25, eL: 0.3, aR: -2.5, eR: 1.45 },
}
export const POSE_NAMES = Object.keys(POSE)
const KEYS = Object.keys(POSE.stand)

const OL = ['T', 'G', 'C', 'OT', 'OG']
const DL = ['DE', 'DT', 'NT']
export const isLineman = pos => OL.includes(pos)

export function lerpPose(a, b, t) {
  const o = {}
  for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * t
  return o
}
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

// A stride from the measured speed and the stride phase (which advances with distance run, so the legs
// stop when the player stops and turn over faster as he speeds up). Illustrative: the tracking has no
// joints, only where the player was, how fast, and which way his body faced.
function cyclePose(speed, ph) {
  const sn = Math.sin(ph), cs = Math.cos(ph)
  const A = Math.min(0.95, 0.38 + 0.065 * speed), K = Math.min(1.5, 0.55 + 0.1 * speed)
  const arm = Math.min(1.1, 0.35 + 0.08 * speed), lean = Math.min(0.42, 0.06 + 0.04 * speed)
  return {
    lean, spread: 0.1,
    tL: 0.12 + A * sn, tR: 0.12 - A * sn,
    kL: 0.3 + K * Math.max(0, cs), kR: 0.3 + K * Math.max(0, -cs),
    aL: 0.1 - arm * sn, aR: 0.1 + arm * sn, eL: 1.3, eR: 1.3,
  }
}

// The pose at one instant. `phase` is 'huddle' (before line_set, when the event exists), 'set' (lined up,
// before the snap) or 'play' (from the snap). A player who is slow takes the stance for his position and
// phase; a player who is moving takes the stride for his speed; a passer inside the throwing window
// (throwK 0..1) blends toward the throwing pose.
export function poseAt({ pos, side, phase, speed, ph, throwK = 0, gun = false }) {
  let base = 'stand'
  if (phase === 'set') {
    if (side === 'O') base = OL.includes(pos) || pos === 'TE' ? 'three' : pos === 'QB' ? (gun ? 'qbGun' : 'qbCenter') : 'ready2'
    else base = DL.includes(pos) ? 'three' : 'ready2'
  } else if (phase === 'play') {
    if (side === 'O') base = OL.includes(pos) ? 'passSet' : pos === 'QB' ? 'stand' : 'ready2'
    else base = 'ready2'
  }
  let pose = lerpPose(POSE[base], cyclePose(speed, ph), smoothstep(0.8, 3.0, speed))
  if (throwK > 0) pose = lerpPose(pose, POSE.throw, throwK)
  return pose
}

// ---- materials / kits ------------------------------------------------------
const matCache = new Map()
const std = (color, extra = {}) => {
  const key = color + JSON.stringify(extra)
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.02, ...extra }))
  return matCache.get(key)
}
const numTexCache = new Map()
function numberTexture(num, fg, outline) {
  const key = `${num}|${fg}|${outline}`
  if (numTexCache.has(key)) return numTexCache.get(key)
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128
  const g = cv.getContext('2d'); g.clearRect(0, 0, 128, 128)
  g.font = '900 100px "Arial Black", Impact, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.lineWidth = 12; g.strokeStyle = outline; g.lineJoin = 'round'; g.strokeText(String(num), 64, 68)
  g.fillStyle = fg; g.fillText(String(num), 64, 68)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  numTexCache.set(key, t); return t
}

// kit: { jersey, pants, helmet, number, outline, trim }
export function makeKit(team, isHome) {
  const lum = c => { const n = new THREE.Color(c); return 0.2126 * n.r + 0.7152 * n.g + 0.0722 * n.b }
  const prim = team.color, sec = team.color2
  if (isHome) return { jersey: prim, pants: lum(sec) < 0.2 ? sec : '#d9dde2', helmet: prim, number: lum(prim) > 0.55 ? '#111111' : '#ffffff', outline: lum(prim) > 0.55 ? '#ffffff' : '#111111', trim: sec }
  // visitors in white, with the team colour on helmet, numbers and pants stripe
  return { jersey: '#eef0f3', pants: lum(prim) > 0.6 ? '#cfd3d9' : prim, helmet: prim, number: lum(prim) > 0.6 ? '#1b1b1b' : prim, outline: lum(prim) > 0.6 ? '#ffffff' : '#ffffff', trim: sec }
}

const SKIN = ['#8a5a3c', '#a56f4c', '#c68e63', '#6d4430']

// ---- the rig ------------------------------------------------------------
export function makePlayer({ kit, number, nflId }) {
  const root = new THREE.Group()
  const body = new THREE.Group(); root.add(body) // scaled by real height/weight
  const hips = new THREE.Group(); body.add(hips)

  const jersey = std(kit.jersey), pants = std(kit.pants), helmetM = std(kit.helmet, { roughness: 0.3, metalness: 0.15 })
  const skin = std(SKIN[nflId % SKIN.length], { roughness: 0.85 }), mask = std('#2b2e33', { metalness: 0.6, roughness: 0.4 }), shoe = std('#16181c')
  const glove = std(kit.trim)

  const mesh = (geo, mat, parent) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = false; parent.add(m); return m }

  mesh(G.pelvis, pants, hips)
  const torsoPivot = new THREE.Group(); torsoPivot.position.y = 0.08; hips.add(torsoPivot)
  mesh(G.torso, jersey, torsoPivot)
  for (const z of [-0.27, 0.27]) { const p = mesh(G.pad, jersey, torsoPivot); p.position.set(0, 0.5, z) }
  const yoke = mesh(new THREE.BoxGeometry(0.2, 0.06, 0.5), jersey, torsoPivot); yoke.position.set(0, 0.56, 0)
  // numbers: back, front, and shoulder tops
  const nt = numberTexture(number ?? '', kit.number, kit.outline)
  const numMat = new THREE.MeshBasicMaterial({ map: nt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), numMat); back.position.set(-0.19, 0.33, 0); back.rotation.y = -Math.PI / 2; torsoPivot.add(back)
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), numMat); front.position.set(0.19, 0.33, 0); front.rotation.y = Math.PI / 2; torsoPivot.add(front)
  const ntop = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), numMat); ntop.position.set(0, 0.612, 0.26); ntop.rotation.x = -Math.PI / 2; ntop.rotation.z = Math.PI / 2; torsoPivot.add(ntop)

  const neck = mesh(G.neck, skin, torsoPivot); neck.position.set(0.01, 0.65, 0)
  const head = new THREE.Group(); head.position.set(0.02, 0.76, 0); torsoPivot.add(head)
  mesh(G.helmet, helmetM, head)
  const stripe = mesh(G.stripe, std(kit.trim), head); stripe.position.set(0, 0.134, 0)
  for (const g of [...G.maskBars, ...G.maskPosts]) mesh(g, mask, head)

  const mkArm = z => {
    const sh = new THREE.Group(); sh.position.set(0.0, 0.5, z); torsoPivot.add(sh)
    mesh(G.upper, jersey, sh)
    const el = new THREE.Group(); el.position.y = -0.37; sh.add(el)
    mesh(G.fore, skin, el)
    const hd = mesh(G.hand, glove, el); hd.position.y = -0.34
    return { sh, el }
  }
  const armL = mkArm(-0.3), armR = mkArm(0.3)
  const mkLeg = z => {
    const th = new THREE.Group(); th.position.set(0, -0.04, z); hips.add(th)
    mesh(G.thigh, pants, th)
    const kn = new THREE.Group(); kn.position.y = -THIGH; th.add(kn)
    mesh(G.shin, std(kit.pants === kit.jersey ? '#ddd' : kit.pants), kn)
    const ft = mesh(G.foot, shoe, kn); ft.position.y = -SHIN + 0.02
    return { th, kn }
  }
  const legL = mkLeg(-0.115), legR = mkLeg(0.115)

  // ground marker + selection ring (outside the scaled body so it stays 1.24 yd wide)
  const marker = new THREE.Mesh(G.disc, new THREE.MeshBasicMaterial({ color: kit.helmet, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }))
  marker.rotation.x = -Math.PI / 2; marker.position.y = 0.025; root.add(marker)
  const ring = new THREE.Mesh(G.ring, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }))
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; ring.visible = false; root.add(ring)

  const api = {
    root, marker, ring, number, nflId, head, torsoPivot,
    setBody(heightIn, weightLb, scale = 1) {
      const h = (heightIn ?? 73) / 72
      const girth = Math.min(1.5, Math.max(0.84, Math.sqrt((weightLb ?? 215) / 215)))
      body.scale.set(h * girth * 0.7 + h * 0.3, h, h * girth * 0.7 + h * 0.3)
      root.scale.setScalar(scale)
      api.bodyScale = h
    },
    pose: null,
    setPose(p) {
      api.pose = p
      torsoPivot.rotation.z = -p.lean
      head.rotation.z = p.lean * 0.75
      legL.th.rotation.z = p.tL; legL.kn.rotation.z = -p.kL
      legR.th.rotation.z = p.tR; legR.kn.rotation.z = -p.kR
      legL.th.position.z = -p.spread * 0.65; legR.th.position.z = p.spread * 0.65
      armL.sh.rotation.z = p.aL; armL.el.rotation.z = p.eL
      armR.sh.rotation.z = p.aR; armR.el.rotation.z = p.eR
      const drop = (t, k) => THIGH * Math.cos(t) + SHIN * Math.cos(t - k) + FOOT_H
      hips.position.y = Math.max(drop(p.tL, p.kL), drop(p.tR, p.kR))
    },
    topWorld(out) { return head.getWorldPosition(out) },
  }
  api.setPose(POSE.stand)
  return api
}

// the ball, long axis along +X
export function makeBall() {
  const g = new THREE.SphereGeometry(0.17, 16, 12).scale(1.55, 0.9, 0.9)
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#7a4120', roughness: 0.6 }))
  m.castShadow = true
  const lace = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.01, 0.03), new THREE.MeshBasicMaterial({ color: 0xffffff })); lace.position.y = 0.15; m.add(lace)
  return m
}

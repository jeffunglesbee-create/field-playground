// High-poly football player and ball, same rig, same pose function and same model space as
// ../../nfl-drive-chart-3d/src/players.js (forward = +X, up = +Y, the player's right = +Z), so the stance, stride and
// body orientation come from the same poseAt(). What changes is the geometry: every limb, the helmet, the pads, the
// torso and the facemask are tessellated several times finer, and the kit gains the parts a mid-poly figure leaves out
// (cleats with studs, belt, pants stripes, sock and sleeve bands, ear holes, chin strap, neck roll, thumbs, a laced ball).
// Real roster height scales the body; real roster weight scales the girth (setBody, as before).
import * as THREE from 'three'
import { poseAt } from '../../nfl-drive-chart-3d/src/players.js'

const THIGH = 0.5, SHIN = 0.5, FOOT_H = 0.05
export const QUALITY = { limbCap: 8, limbRadial: 32, helmetW: 56, helmetH: 40, padW: 32, padH: 22, torsoSeg: 40, tube: 40, tubeRad: 8 }
const Q = QUALITY

const down = (g, len) => { g.translate(0, -len / 2, 0); return g }
const G = {
  thigh: down(new THREE.CapsuleGeometry(0.105, THIGH - 0.21, Q.limbCap, Q.limbRadial), THIGH),
  shin: down(new THREE.CapsuleGeometry(0.078, SHIN - 0.156, Q.limbCap, Q.limbRadial), SHIN),
  upper: down(new THREE.CapsuleGeometry(0.068, 0.37 - 0.136, Q.limbCap, Q.limbRadial), 0.37),
  fore: down(new THREE.CapsuleGeometry(0.056, 0.31 - 0.112, Q.limbCap, Q.limbRadial), 0.31),
  hand: new THREE.SphereGeometry(0.062, 24, 16).scale(1, 1.15, 0.8),
  thumb: new THREE.SphereGeometry(0.024, 14, 10).scale(1.4, 1, 1),
  pelvis: new THREE.CylinderGeometry(0.15, 0.17, 0.22, 48, 4).scale(0.82, 1, 1.4),
  belt: new THREE.TorusGeometry(0.164, 0.011, 10, 56).rotateX(Math.PI / 2).scale(0.86, 1, 1.45),
  pad: new THREE.SphereGeometry(0.14, Q.padW, Q.padH).scale(0.95, 0.8, 1.05),
  helmet: new THREE.SphereGeometry(0.135, Q.helmetW, Q.helmetH).scale(1.18, 1, 0.98),
  stripe: new THREE.BoxGeometry(0.34, 0.012, 0.035, 24, 1, 1),
  neck: new THREE.CylinderGeometry(0.05, 0.06, 0.1, 32, 2),
  neckRoll: new THREE.TorusGeometry(0.075, 0.02, 10, 32).rotateX(Math.PI / 2),
  earHole: new THREE.CircleGeometry(0.034, 24),
  band: r => new THREE.TorusGeometry(r, 0.0085, 8, 32).rotateX(Math.PI / 2),
  stripePant: new THREE.BoxGeometry(0.012, THIGH * 0.94, 0.028, 1, 6, 1),
  stripeShin: new THREE.BoxGeometry(0.012, SHIN * 0.94, 0.024, 1, 6, 1),
  cleat: new THREE.SphereGeometry(0.1, 28, 18).scale(1.75, 0.5, 0.9).translate(0.1, -0.005, 0),
  sole: new THREE.BoxGeometry(0.36, 0.022, 0.15, 6, 1, 2).translate(0.1, -0.04, 0),
  stud: new THREE.CylinderGeometry(0.008, 0.016, 0.026, 10),
  ring: new THREE.RingGeometry(0.62, 0.78, 64),
  disc: new THREE.CircleGeometry(0.62, 64),
}
const cage = pts => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))), Q.tube, 0.0105, Q.tubeRad)
G.maskBars = [[-0.025, 0.145, 0.1], [-0.075, 0.14, 0.095], [-0.125, 0.115, 0.07], [0.012, 0.15, 0.1]].map(([y, x, z]) =>
  cage([[0.05, y, -z - 0.03], [x - 0.03, y, -z * 0.7], [x + 0.02, y, 0], [x - 0.03, y, z * 0.7], [0.05, y, z + 0.03]]))
G.maskPosts = [-0.04, 0.04, 0].map(z => cage([[0.15, 0.02, z], [0.165, -0.06, z * 0.9], [0.13, -0.135, z * 0.7]]))
G.chinStrap = cage([[0.05, -0.1, -0.122], [0.0, -0.17, -0.09], [-0.01, -0.18, 0], [0.0, -0.17, 0.09], [0.05, -0.1, 0.122]])
G.torso = (() => {
  const base = [[0.15, 0], [0.18, 0.1], [0.215, 0.26], [0.235, 0.4], [0.225, 0.5], [0.15, 0.58], [0.07, 0.62]].map(([r, y]) => new THREE.Vector3(r, y, 0))
  const curve = new THREE.CatmullRomCurve3(base)
  const pts = curve.getPoints(30).map(p => new THREE.Vector2(Math.max(0.02, p.x), p.y))
  return new THREE.LatheGeometry(pts, Q.torsoSeg).scale(0.78, 1, 1.38)
})()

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
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512
  const g = cv.getContext('2d'); g.clearRect(0, 0, 512, 512)
  g.font = '900 400px "Arial Black", Impact, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.lineWidth = 44; g.strokeStyle = outline; g.lineJoin = 'round'; g.strokeText(String(num), 256, 272)
  g.fillStyle = fg; g.fillText(String(num), 256, 272)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  numTexCache.set(key, t); return t
}
const SKIN = ['#8a5a3c', '#a56f4c', '#c68e63', '#6d4430']

export function makePlayerHi({ kit, number, nflId }) {
  const root = new THREE.Group()
  const body = new THREE.Group(); root.add(body)
  const hips = new THREE.Group(); body.add(hips)
  const jersey = std(kit.jersey), pants = std(kit.pants), helmetM = std(kit.helmet, { roughness: 0.25, metalness: 0.2 })
  const skin = std(SKIN[nflId % SKIN.length], { roughness: 0.85 }), mask = std('#2b2e33', { metalness: 0.6, roughness: 0.4 }), shoe = std('#101216', { roughness: 0.5 })
  const glove = std(kit.trim), trim = std(kit.trim), dark = std('#0b0c0e', { roughness: 1 }), sole = std('#d9dde2', { roughness: 0.6 })
  const mesh = (geo, mat, parent) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = false; parent.add(m); return m }

  mesh(G.pelvis, pants, hips)
  const belt = mesh(G.belt, std('#1a1b1e'), hips); belt.position.y = 0.09
  const torsoPivot = new THREE.Group(); torsoPivot.position.y = 0.08; hips.add(torsoPivot)
  mesh(G.torso, jersey, torsoPivot)
  for (const z of [-0.27, 0.27]) { const p = mesh(G.pad, jersey, torsoPivot); p.position.set(0, 0.5, z) }
  const yoke = mesh(new THREE.BoxGeometry(0.2, 0.06, 0.5, 4, 1, 8), jersey, torsoPivot); yoke.position.set(0, 0.56, 0)
  const nt = numberTexture(number ?? '', kit.number, kit.outline)
  const numMat = new THREE.MeshBasicMaterial({ map: nt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), numMat); back.position.set(-0.19, 0.33, 0); back.rotation.y = -Math.PI / 2; torsoPivot.add(back)
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), numMat); front.position.set(0.19, 0.33, 0); front.rotation.y = Math.PI / 2; torsoPivot.add(front)
  const ntop = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), numMat); ntop.position.set(0, 0.612, 0.26); ntop.rotation.x = -Math.PI / 2; ntop.rotation.z = Math.PI / 2; torsoPivot.add(ntop)

  const neck = mesh(G.neck, skin, torsoPivot); neck.position.set(0.01, 0.65, 0)
  const roll = mesh(G.neckRoll, std('#15171b'), torsoPivot); roll.position.set(0.0, 0.64, 0)
  const head = new THREE.Group(); head.position.set(0.02, 0.76, 0); torsoPivot.add(head)
  mesh(G.helmet, helmetM, head)
  const stripe = mesh(G.stripe, trim, head); stripe.position.set(0, 0.134, 0)
  for (const z of [-0.1285, 0.1285]) { const e = new THREE.Mesh(G.earHole, dark); e.position.set(-0.005, -0.03, z); e.rotation.y = z < 0 ? Math.PI : 0; head.add(e) }
  for (const g of [...G.maskBars, ...G.maskPosts, G.chinStrap]) mesh(g, mask, head)

  const mkArm = z => {
    const sh = new THREE.Group(); sh.position.set(0.0, 0.5, z); torsoPivot.add(sh)
    mesh(G.upper, jersey, sh)
    const cuff = mesh(G.band(0.07), trim, sh); cuff.position.y = -0.33
    const el = new THREE.Group(); el.position.y = -0.37; sh.add(el)
    mesh(G.fore, skin, el)
    const hd = mesh(G.hand, glove, el); hd.position.y = -0.34
    const tb = mesh(G.thumb, glove, el); tb.position.set(0.045, -0.31, 0.035 * Math.sign(z))
    const wrist = mesh(G.band(0.058), std('#e9ecef'), el); wrist.position.y = -0.285
    return { sh, el }
  }
  const armL = mkArm(-0.3), armR = mkArm(0.3)
  const mkLeg = z => {
    const th = new THREE.Group(); th.position.set(0, -0.04, z); hips.add(th)
    mesh(G.thigh, pants, th)
    const sgn = Math.sign(z), st = mesh(G.stripePant, trim, th); st.position.set(0, -THIGH / 2, sgn * 0.107)
    const kn = new THREE.Group(); kn.position.y = -THIGH; th.add(kn)
    mesh(G.shin, std(kit.pants === kit.jersey ? '#ddd' : kit.pants), kn)
    for (const y of [-0.3, -0.34]) { const b = mesh(G.band(0.0795), y === -0.3 ? trim : std('#e9ecef'), kn); b.position.y = y }
    const ft = new THREE.Group(); ft.position.y = -SHIN + 0.02; kn.add(ft)
    mesh(G.cleat, shoe, ft); mesh(G.sole, sole, ft)
    for (const [x, zz] of [[0.2, -0.045], [0.2, 0.045], [0.12, -0.05], [0.12, 0.05], [-0.02, -0.04], [-0.02, 0.04]]) { const s = mesh(G.stud, dark, ft); s.position.set(x, -0.065, zz) }
    return { th, kn }
  }
  const legL = mkLeg(-0.115), legR = mkLeg(0.115)

  const marker = new THREE.Mesh(G.disc, new THREE.MeshBasicMaterial({ color: kit.helmet, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }))
  marker.rotation.x = -Math.PI / 2; marker.position.y = 0.025; root.add(marker)

  const api = {
    root, marker, number, nflId, head, torsoPivot,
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
    triangles() { let n = 0; root.traverse(o => { if (o.isMesh && o.visible) { const g = o.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3 } }); return n },
  }
  api.setPose(poseAt({ pos: 'WR', side: 'D', phase: 'huddle', speed: 0, ph: 0 })) // the standing pose
  return api
}

// the ball, long axis along +X: a prolate lathe with the lacing and the two white bands
export function makeBallHi() {
  const L = 0.265, R = 0.153, pts = []
  for (let i = 0; i <= 40; i++) { const t = -1 + (2 * i) / 40, y = t * L, r = R * Math.pow(Math.max(0, 1 - t * t), 0.62); pts.push(new THREE.Vector2(Math.max(0.002, r), y)) }
  const g = new THREE.LatheGeometry(pts, 56).rotateZ(-Math.PI / 2)
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#7a4120', roughness: 0.55 })); m.castShadow = true
  const white = new THREE.MeshStandardMaterial({ color: '#f2f2f2', roughness: 0.7 })
  for (const x of [-0.15, 0.15]) {
    const t = x / L, r = R * Math.pow(1 - t * t, 0.62) + 0.002
    const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 8, 56).rotateY(Math.PI / 2), white); band.position.x = x; m.add(band)
  }
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.007, 0.012), white); spine.position.y = R * 0.995; m.add(spine)
  for (let i = -3; i <= 3; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.007, 0.05), white); bar.position.set(i * 0.024, R * 0.99, 0); m.add(bar) }
  m.userData.triangles = () => { let n = 0; m.traverse(o => { if (o.isMesh) { const gg = o.geometry; n += (gg.index ? gg.index.count : gg.attributes.position.count) / 3 } }); return n }
  return m
}

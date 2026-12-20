// Field, stadium shell, goalposts and LED boards. 1 world unit = 1 yard.
// World mapping (offense-right frame):  X = x - 60,  Z = 26.65 - y,  Y up.
// The offense faces +X; its left is -Z. The near sideline for the default
// broadcast camera is +Z (football y = 0, the offense's right).
import * as THREE from 'three'

export const FIELD_W = 53.3
export const HALF_W = FIELD_W / 2
export const toWorld = (x, y, h = 0) => new THREE.Vector3(x - 60, h, HALF_W - y)

const S = 20 // texture pixels per yard
const BORDER = 6 // apron around the field of play, yards

function hexToRgb(h) {
  const n = parseInt(h.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const css = c => `rgb(${c[0]},${c[1]},${c[2]})`

// Paint the whole ground (field of play + apron) in one canvas.
// left/right: {nick, color, color2, abbr}; surface: 'grass' | 'fieldturf' | ...
export function paintGround({ left, right, home, surface }) {
  const W = Math.round((120 + BORDER * 2) * S), H = Math.round((FIELD_W + BORDER * 2) * S)
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d')
  const px = x => (x + BORDER) * S
  const py = y => (BORDER + (FIELD_W - y)) * S // football y -> canvas y (far side on top)

  const grass = surface === 'grass'
  const green1 = grass ? [46, 112, 52] : [40, 104, 58]
  const green2 = grass ? [52, 124, 58] : [46, 116, 64]
  // apron
  g.fillStyle = css(mix(green1, [20, 40, 24], 0.55)); g.fillRect(0, 0, W, H)
  // mowing stripes every 5 yards across the field of play (end zones included)
  for (let i = 0; i < 24; i++) {
    g.fillStyle = css(i % 2 ? green1 : green2)
    g.fillRect(px(i * 5), py(FIELD_W), 5 * S, FIELD_W * S)
  }
  // grain
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 60000; i++) {
    const x = rnd() * W, y = rnd() * H
    g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${0.018 + rnd() * 0.03})`
    g.fillRect(x, y, 2 + rnd() * 5, 1 + rnd() * 2)
  }
  // end zones
  const ez = (x0, team) => {
    const c = hexToRgb(team.color)
    g.fillStyle = css(mix(c, green1, 0.12)); g.fillRect(px(x0), py(FIELD_W), 10 * S, FIELD_W * S)
    g.save()
    g.translate(px(x0 + 5), py(FIELD_W / 2))
    g.rotate(x0 === 0 ? -Math.PI / 2 : Math.PI / 2)
    g.fillStyle = css(hexToRgb(team.color2 || '#ffffff'))
    g.font = `900 ${Math.round(5.2 * S)}px "Arial Black", Impact, Arial, sans-serif`
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText((team.nick || team.abbr).toUpperCase(), 0, 0)
    g.restore()
  }
  ez(0, left); ez(110, right)

  // lines
  g.fillStyle = 'rgba(255,255,255,0.93)'
  const lw = 0.22 * S
  for (let x = 10; x <= 110; x += 5) g.fillRect(px(x) - lw / 2, py(FIELD_W), lw, FIELD_W * S)
  g.fillRect(px(0) - lw / 2, py(FIELD_W), lw, FIELD_W * S); g.fillRect(px(120) - lw / 2, py(FIELD_W), lw, FIELD_W * S)
  g.fillRect(px(0), py(FIELD_W) - lw / 2, 120 * S, lw); g.fillRect(px(0), py(0) - lw / 2, 120 * S, lw)
  // hash marks (NFL: 70'9" apart => 11.79 yd either side of centre) and sideline ticks, every yard
  const hy = [HALF_W - 11.79, HALF_W + 11.79]
  for (let x = 10; x <= 110; x++) {
    if (x % 5 === 0) continue
    for (const y of hy) g.fillRect(px(x) - 0.06 * S, py(y + 0.33), 0.12 * S, 0.67 * S)
    g.fillRect(px(x) - 0.06 * S, py(FIELD_W), 0.12 * S, 0.67 * S)
    g.fillRect(px(x) - 0.06 * S, py(0.67), 0.12 * S, 0.67 * S)
  }
  // yard numbers: tops point at the nearest sideline
  g.fillStyle = 'rgba(255,255,255,0.9)'
  g.font = `700 ${Math.round(2.9 * S)}px "Arial Narrow", Arial, sans-serif`
  g.textAlign = 'center'; g.textBaseline = 'middle'
  for (let x = 20; x <= 100; x += 10) {
    const label = String(Math.min(x - 10, 110 - x))
    g.save(); g.translate(px(x), py(45.4)); g.fillText(label.split('').join(' '), 0, 0); g.restore() // far side, upright
    g.save(); g.translate(px(x), py(7.9)); g.rotate(Math.PI); g.fillText(label.split('').join(' '), 0, 0); g.restore() // near side
  }
  // midfield logo
  const hc = hexToRgb(home.color)
  g.beginPath(); g.arc(px(60), py(HALF_W), 5.2 * S, 0, Math.PI * 2); g.fillStyle = css(mix(hc, [0, 0, 0], 0.1)); g.fill()
  g.lineWidth = 0.35 * S; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.stroke()
  g.fillStyle = css(hexToRgb(home.color2 || '#ffffff')); g.font = `900 ${Math.round(3.6 * S)}px "Arial Black", Impact, sans-serif`
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(home.abbr, px(60), py(HALF_W))

  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
  return tex
}

function crowdTexture(seedBase, tone) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128
  const g = cv.getContext('2d'); g.fillStyle = tone; g.fillRect(0, 0, 512, 128)
  let seed = seedBase; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const pal = ['#8c3b3b', '#3b5a8c', '#c9c9c9', '#2c2f36', '#b79a3a', '#4b7a55', '#9aa3b0']
  for (let i = 0; i < 2600; i++) { g.fillStyle = pal[(rnd() * pal.length) | 0]; g.globalAlpha = 0.16 + rnd() * 0.22; g.fillRect(rnd() * 512, rnd() * 128, 5, 6) }
  for (let r = 0; r < 128; r += 16) { g.globalAlpha = 0.5; g.fillStyle = '#000'; g.fillRect(0, r, 512, 2) }
  g.globalAlpha = 1
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

export function buildStadium({ dome, night }) {
  const grp = new THREE.Group()
  const bowl = (len, depth, rise, pos, rotY, seed) => {
    // a raked stand: a sloped slab plus a back wall and a rim
    const geo = new THREE.BoxGeometry(len, 0.6, depth, 24, 1, 8)
    const tex = crowdTexture(seed, '#1a1e25'); tex.repeat.set(len / 60, depth / 24); tex.anisotropy = 8
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 1, color: 0x8a8a8a }))
    m.rotation.x = Math.atan2(rise, depth); m.position.copy(pos); m.rotation.order = 'YXZ'; m.rotation.y = rotY
    m.receiveShadow = true; grp.add(m)
    const wall = new THREE.Mesh(new THREE.BoxGeometry(len, rise + 3, 0.8), new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 1 }))
    return m
  }
  const farZ = HALF_W + BORDER + 1.5
  // sideline stands (near/far) and end-zone stands
  for (const s of [1, -1]) {
    const depth = 34, rise = 22
    const m = bowl(190, depth, rise, new THREE.Vector3(0, rise / 2 + 0.3, s * (farZ + depth / 2 - 1)), 0, 11 + s)
    m.rotation.x = s * -Math.atan2(rise, depth) * -1
    m.rotation.x = s > 0 ? -Math.atan2(rise, depth) : Math.atan2(rise, depth)
    // rotate so the slab rises away from the field
    m.position.y = rise / 2 + 0.3
    const wall = new THREE.Mesh(new THREE.BoxGeometry(190, 3, 1), new THREE.MeshStandardMaterial({ color: 0x1b1f26, roughness: 1 }))
    wall.position.set(0, rise + 1.5, s * (farZ + depth - 1)); grp.add(wall)
    const lip = new THREE.Mesh(new THREE.BoxGeometry(190, 1.6, 0.6), new THREE.MeshStandardMaterial({ color: 0x232830, roughness: 0.9 }))
    lip.position.set(0, 0.8, s * (farZ - 0.4)); grp.add(lip)
  }
  for (const s of [1, -1]) {
    const depth = 30, rise = 18
    const x0 = 60 + BORDER + 1.5
    const m = bowl(HALF_W * 2 + 24, depth, rise, new THREE.Vector3(s * (x0 + depth / 2 - 1), rise / 2 + 0.3, 0), 0, 21 + s)
    m.rotation.set(0, Math.PI / 2, 0, 'YXZ')
    m.rotation.x = 0
    // build as rotated about Z axis instead: slab rising away along X
    m.rotation.set(0, Math.PI / 2, 0)
    m.rotateX(s > 0 ? -Math.atan2(rise, depth) : Math.atan2(rise, depth))
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1, 3, HALF_W * 2 + 24), new THREE.MeshStandardMaterial({ color: 0x1b1f26, roughness: 1 }))
    wall.position.set(s * (x0 + depth - 1), rise + 1.5, 0); grp.add(wall)
  }
  // floodlight towers
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x555b66, roughness: 0.6, metalness: 0.4 })
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.1, 46, 10), towerMat)
    t.position.set(sx * 88, 23, sz * 58); t.castShadow = false; grp.add(t)
    const head = new THREE.Mesh(new THREE.BoxGeometry(9, 4.5, 1.4), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: night ? 0xfff2d2 : 0x666666, emissiveIntensity: night ? 2.2 : 0.4 }))
    head.position.set(sx * 88, 47, sz * 58); head.lookAt(0, 0, 0); grp.add(head)
  }
  if (dome) {
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(120, 120, 2, 48, 1, false), new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 1, side: THREE.BackSide }))
    roof.position.y = 70; roof.scale.set(1.25, 1, 0.9); grp.add(roof)
    for (let i = -3; i <= 3; i++) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(2, 0.6, 44), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6e0, emissiveIntensity: 2.5 }))
      l.position.set(i * 24, 66, 0); grp.add(l)
    }
  }
  return grp
}

export function buildGoalpost(sign) {
  const grp = new THREE.Group()
  const yellow = new THREE.MeshStandardMaterial({ color: 0xf6d928, roughness: 0.35, metalness: 0.5 })
  const cyl = (r, h, seg = 10) => new THREE.CylinderGeometry(r, r, h, seg)
  const post = new THREE.Mesh(cyl(0.12, 3.4), yellow); post.position.set(sign * 1.1, 1.7, 0); grp.add(post)
  const neck = new THREE.Mesh(cyl(0.1, 1.2), yellow); neck.position.set(sign * 0.55, 3.3, 0); neck.rotation.z = (Math.PI / 2) * -sign + sign * 0.2; grp.add(neck)
  const bar = new THREE.Mesh(cyl(0.1, 6.17), yellow); bar.rotation.x = Math.PI / 2; bar.position.set(0, 3.4, 0); grp.add(bar)
  for (const z of [-3.085, 3.085]) {
    const up = new THREE.Mesh(cyl(0.07, 11.7), yellow); up.position.set(0, 3.4 + 5.85, z); grp.add(up)
  }
  grp.traverse(o => { o.castShadow = true })
  return grp
}

export function buildPylons() {
  const grp = new THREE.Group()
  const m = new THREE.MeshStandardMaterial({ color: 0xff6a13, roughness: 0.6 })
  for (const x of [10, 110]) for (const z of [-HALF_W, HALF_W]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.34), m); p.position.set(x - 60, 0.25, z); p.castShadow = true; grp.add(p)
  }
  for (const x of [0, 120]) for (const z of [-HALF_W, HALF_W]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.34), m); p.position.set(x - 60, 0.25, z); grp.add(p)
  }
  return grp
}

// Sideline LED ribbon boards whose canvas is redrawn per play.
export function buildBoards() {
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 128
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
  const grp = new THREE.Group()
  for (const s of [1, -1]) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(64, 4), mat)
    b.position.set(0, 1.9, s * (HALF_W + BORDER + 1.1)); b.rotation.y = s > 0 ? Math.PI : 0
    // a plane faces +Z by default: the far board (z<0) faces the field already, the near one flips
    grp.add(b)
    const back = new THREE.Mesh(new THREE.BoxGeometry(65, 4.4, 0.4), new THREE.MeshStandardMaterial({ color: 0x0b0d10 }))
    back.position.set(0, 1.9, s * (HALF_W + BORDER + 1.4)); grp.add(back)
  }
  const draw = (lines) => {
    const g = cv.getContext('2d')
    g.fillStyle = '#05070a'; g.fillRect(0, 0, 2048, 128)
    g.textBaseline = 'middle'; g.textAlign = 'left'
    const measure = k => lines.reduce((w, seg, n) => { g.font = `700 ${Math.round((seg.size ?? 62) * k)}px "Arial Narrow", Arial, sans-serif`; return w + g.measureText(seg.text).width + (n < lines.length - 1 ? (seg.gap ?? 56) * k : 0) }, 0)
    let k = 1; const maxW = 1240
    const w0 = measure(1); if (w0 > maxW) k = maxW / w0
    let x = (2048 - measure(k)) / 2
    for (const seg of lines) {
      g.font = `700 ${Math.round((seg.size ?? 62) * k)}px "Arial Narrow", Arial, sans-serif`
      g.fillStyle = seg.color ?? '#f3f5f7'; g.fillText(seg.text, x, 66)
      x += g.measureText(seg.text).width + (seg.gap ?? 56) * k
    }
    tex.needsUpdate = true
  }
  return { group: grp, draw }
}

export function buildSkyDome({ night, dome }) {
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 256
  const g = cv.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256)
  if (dome) { gr.addColorStop(0, '#0d0f14'); gr.addColorStop(1, '#1b2029') }
  else if (night) { gr.addColorStop(0, '#04070f'); gr.addColorStop(0.7, '#0e1830'); gr.addColorStop(1, '#2a3550') }
  else { gr.addColorStop(0, '#5f8fc4'); gr.addColorStop(0.7, '#a8c4de'); gr.addColorStop(1, '#dbe4ea') }
  g.fillStyle = gr; g.fillRect(0, 0, 16, 256)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false }))
  return m
}

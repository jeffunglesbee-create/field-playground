// Zero-dependency Canvas 2D perspective-projected 3D terrain renderer.
// Used automatically if the esm.sh Three.js CDN fetch times out/fails
// or WebGL context creation is unavailable, so Terrain Flight always
// renders an interactive 3D view of the exact unsmoothed drama_arc data
// instead of getting stuck on a blank loading screen.

const HOT_THRESHOLD = 60
const HEIGHT_SCALE = 0.35
const TERRAIN_WIDTH = 20
const LANDMARK_COLOR = { peak: '#f87171', flip: '#fbbf24', fizzle: '#94a3b8' }

const STARS = Array.from({ length: 90 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898) * 43758.5453
  const s2 = Math.sin(i * 78.233) * 43758.5453
  return {
    x: s1 - Math.floor(s1),
    y: (s2 - Math.floor(s2)) * 0.42,
    r: i % 5 === 0 ? 1.5 : 0.9,
    a: 0.25 + (i % 4) * 0.12,
  }
})

function makeBasis(camPos, lookAt) {
  const fx = lookAt.x - camPos.x
  const fy = lookAt.y - camPos.y
  const fz = lookAt.z - camPos.z
  const fl = Math.hypot(fx, fy, fz) || 1
  const fwd = { x: fx / fl, y: fy / fl, z: fz / fl }

  // right = normalize(cross(fwd, worldUp))
  const rx = fwd.y * 0 - fwd.z * 1
  const ry = fwd.z * 0 - fwd.x * 0
  const rz = fwd.x * 1 - fwd.y * 0
  const rl = Math.hypot(rx, ry, rz) || 1
  const right = { x: rx / rl, y: ry / rl, z: rz / rl }

  // up = cross(right, fwd)
  const up = {
    x: right.y * fwd.z - right.z * fwd.y,
    y: right.z * fwd.x - right.x * fwd.z,
    z: right.x * fwd.y - right.y * fwd.x,
  }
  return { fwd, right, up }
}

function project(pt, camPos, basis, w, h, fovScale) {
  const dx = pt.x - camPos.x
  const dy = pt.y - camPos.y
  const dz = pt.z - camPos.z
  const cx = dx * basis.right.x + dy * basis.right.y + dz * basis.right.z
  const cy = dx * basis.up.x + dy * basis.up.y + dz * basis.up.z
  const cz = dx * basis.fwd.x + dy * basis.fwd.y + dz * basis.fwd.z
  if (cz <= 0.5) return null
  return {
    x: w * 0.5 + (cx / cz) * fovScale,
    y: h * 0.5 - (cy / cz) * fovScale,
    z: cz,
  }
}

export function renderTerrainFallbackFrame(ctx, w, h, state) {
  const { mesh, flownX, camPos, lookAt } = state
  if (!mesh || w < 2 || h < 2) return

  // 1. Atmospheric sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#050810')
  sky.addColorStop(0.5, '#0b1424')
  sky.addColorStop(0.76, '#182438')
  sky.addColorStop(1, '#070a0f')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)

  // 2. Subtle deterministic stars
  for (const s of STARS) {
    ctx.fillStyle = `rgba(203, 213, 225, ${s.a})`
    ctx.beginPath()
    ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2)
    ctx.fill()
  }

  // 3. Golden-hour horizon sun disc
  const sunX = w * 0.24
  const sunY = h * 0.44
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, Math.min(w, h) * 0.28)
  sunGlow.addColorStop(0, 'rgba(253, 230, 138, 0.72)')
  sunGlow.addColorStop(0.25, 'rgba(251, 191, 36, 0.2)')
  sunGlow.addColorStop(1, 'rgba(251, 191, 36, 0)')
  ctx.fillStyle = sunGlow
  ctx.fillRect(0, 0, w, h)

  // 4. Distant mountain ridge silhouettes (purely atmospheric backdrop)
  const layers = [
    { yBase: h * 0.63, amp: h * 0.12, freq: 0.0085, phase: 0.5, color: 'rgba(15, 23, 42, 0.85)' },
    { yBase: h * 0.69, amp: h * 0.09, freq: 0.013, phase: 2.1, color: 'rgba(10, 16, 29, 0.94)' },
  ]
  for (const layer of layers) {
    ctx.fillStyle = layer.color
    ctx.beginPath()
    ctx.moveTo(0, h)
    for (let x = 0; x <= w; x += 12) {
      const y = layer.yBase - Math.abs(Math.sin(x * layer.freq + layer.phase)) * layer.amp
      ctx.lineTo(x, y)
    }
    ctx.lineTo(w, h)
    ctx.closePath()
    ctx.fill()
  }

  const basis = makeBasis(camPos, lookAt)
  const fovScale = Math.min(w, h) * 0.88
  const half = mesh.pathLength / 2
  const halfW = TERRAIN_WIDTH / 2

  // 5. Spatial floor grid
  const gridMinX = -half - 20
  const gridMaxX = half + 20
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.28)'
  ctx.lineWidth = 1
  for (let gx = Math.floor(gridMinX / 20) * 20; gx <= gridMaxX; gx += 20) {
    const a = project({ x: gx, y: -0.2, z: -40 }, camPos, basis, w, h, fovScale)
    const b = project({ x: gx, y: -0.2, z: 40 }, camPos, basis, w, h, fovScale)
    if (a && b) {
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.stroke()
    }
  }
  for (let gz = -40; gz <= 40; gz += 20) {
    const a = project({ x: gridMinX, y: -0.2, z: gz }, camPos, basis, w, h, fovScale)
    const b = project({ x: gridMaxX, y: -0.2, z: gz }, camPos, basis, w, h, fovScale)
    if (a && b) {
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.stroke()
    }
  }

  // Downsample only visually when drawing hundreds of quads so Canvas 2D stays 60fps;
  // never modifies the underlying arc data.
  const stride = Math.max(1, Math.floor(mesh.arc.length / 180))
  const indices = []
  for (let i = 0; i < mesh.arc.length; i += stride) indices.push(i)
  if (indices[indices.length - 1] !== mesh.arc.length - 1) indices.push(mesh.arc.length - 1)

  // 6. Sculpted front skirt + textured top ribbon
  for (let k = 0; k < indices.length - 1; k++) {
    const i0 = indices[k]
    const i1 = indices[k + 1]
    const x0 = mesh.positions[i0] - half
    const x1 = mesh.positions[i1] - half
    const y0 = mesh.heights[i0] ?? 0
    const y1 = mesh.heights[i1] ?? 0
    const isHot = ((mesh.arc[i0] + mesh.arc[i1]) * 0.5) >= HOT_THRESHOLD

    const pBL = project({ x: x0, y: 0, z: halfW }, camPos, basis, w, h, fovScale)
    const pBR = project({ x: x1, y: 0, z: halfW }, camPos, basis, w, h, fovScale)
    const pFL = project({ x: x0, y: y0, z: halfW }, camPos, basis, w, h, fovScale)
    const pFR = project({ x: x1, y: y1, z: halfW }, camPos, basis, w, h, fovScale)
    const pRL = project({ x: x0, y: y0, z: -halfW }, camPos, basis, w, h, fovScale)
    const pRR = project({ x: x1, y: y1, z: -halfW }, camPos, basis, w, h, fovScale)

    // Front vertical skirt
    if (pBL && pBR && pFL && pFR) {
      ctx.fillStyle = isHot ? 'rgba(120, 53, 15, 0.55)' : 'rgba(15, 27, 42, 0.72)'
      ctx.beginPath()
      ctx.moveTo(pFL.x, pFL.y)
      ctx.lineTo(pFR.x, pFR.y)
      ctx.lineTo(pBR.x, pBR.y)
      ctx.lineTo(pBL.x, pBL.y)
      ctx.closePath()
      ctx.fill()
    }

    // Top ridge surface
    if (pFL && pFR && pRL && pRR) {
      ctx.fillStyle = isHot ? 'rgba(245, 158, 11, 0.42)' : 'rgba(30, 64, 92, 0.58)'
      ctx.beginPath()
      ctx.moveTo(pFL.x, pFL.y)
      ctx.lineTo(pFR.x, pFR.y)
      ctx.lineTo(pRR.x, pRR.y)
      ctx.lineTo(pRL.x, pRL.y)
      ctx.closePath()
      ctx.fill()
    }
  }

  // 7. HOT · 60 threshold reference line
  const hotY = HOT_THRESHOLD * HEIGHT_SCALE
  const hotA = project({ x: -half - 4, y: hotY, z: halfW + 0.5 }, camPos, basis, w, h, fovScale)
  const hotB = project({ x: half + 4, y: hotY, z: halfW + 0.5 }, camPos, basis, w, h, fovScale)
  if (hotA && hotB) {
    ctx.save()
    ctx.setLineDash([6, 5])
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(hotA.x, hotA.y)
    ctx.lineTo(hotB.x, hotB.y)
    ctx.stroke()
    ctx.restore()
    ctx.font = 'bold 10px ui-monospace, SFMono-Regular, monospace'
    ctx.fillStyle = '#fbbf24'
    ctx.fillText('HOT · 60', Math.max(8, hotA.x - 48), hotA.y - 6)
  }

  // 8. Cyan ridge crest line along exact unsmoothed arc[i]
  ctx.strokeStyle = '#38bdf8'
  ctx.lineWidth = 2.2
  ctx.beginPath()
  let started = false
  for (const i of indices) {
    const p = project({ x: mesh.positions[i] - half, y: (mesh.heights[i] ?? 0) + 0.18, z: 0 }, camPos, basis, w, h, fovScale)
    if (!p) { started = false; continue }
    if (!started) { ctx.moveTo(p.x, p.y); started = true }
    else ctx.lineTo(p.x, p.y)
  }
  ctx.stroke()

  // 9. Start / Final milestone gates
  for (const gate of [
    { x: -half, h: mesh.heights[0] ?? 0, text: 'START · 0', color: '#38bdf8' },
    { x: half, h: mesh.heights[mesh.heights.length - 1] ?? 0, text: `FINAL · ${mesh.arc.length - 1}`, color: '#34d399' },
  ]) {
    const topY = Math.max(5, gate.h + 5)
    const bot = project({ x: gate.x, y: 0, z: 0 }, camPos, basis, w, h, fovScale)
    const top = project({ x: gate.x, y: topY, z: 0 }, camPos, basis, w, h, fovScale)
    if (bot && top) {
      ctx.strokeStyle = gate.color
      ctx.globalAlpha = 0.65
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(bot.x, bot.y)
      ctx.lineTo(top.x, top.y)
      ctx.stroke()
      ctx.globalAlpha = 1
      ctx.font = 'bold 10px ui-monospace, SFMono-Regular, monospace'
      ctx.fillStyle = gate.color
      ctx.fillText(gate.text, top.x + 6, top.y + 4)
    }
  }

  // 10. Landmark beacon stems, spheres, and labels
  for (const lm of mesh.landmarks) {
    const wx = lm.x - half
    const ly = mesh.heights[lm.index] ?? 0
    const color = LANDMARK_COLOR[lm.kind] ?? '#e8e8e8'
    const base = project({ x: wx, y: ly, z: 0 }, camPos, basis, w, h, fovScale)
    const tip = project({ x: wx, y: ly + 3.2, z: 0 }, camPos, basis, w, h, fovScale)
    if (!base || !tip) continue
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(base.x, base.y)
    ctx.lineTo(tip.x, tip.y)
    ctx.stroke()

    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(tip.x, tip.y, 4.5, 0, Math.PI * 2)
    ctx.fill()

    ctx.font = 'bold 10px ui-monospace, SFMono-Regular, monospace'
    const tw = ctx.measureText(lm.label).width
    const lx = tip.x - tw / 2 - 5
    const lyBox = tip.y - 24
    ctx.fillStyle = 'rgba(8, 12, 18, 0.85)'
    ctx.fillRect(lx, lyBox, tw + 10, 16)
    ctx.strokeStyle = color
    ctx.lineWidth = 1
    ctx.strokeRect(lx, lyBox, tw + 10, 16)
    ctx.fillStyle = color
    ctx.fillText(lm.label, lx + 5, lyBox + 11.5)
  }

  // 11. Moving playhead beacon on the ridge crest
  const idx = Math.max(0, Math.min(mesh.arc.length - 1, Math.round(((flownX + half) / Math.max(1, mesh.pathLength)) * (mesh.arc.length - 1))))
  const beacon = project({ x: flownX, y: (mesh.heights[idx] ?? 0) + 0.5, z: 0 }, camPos, basis, w, h, fovScale)
  if (beacon) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)'
    ctx.beginPath()
    ctx.arc(beacon.x, beacon.y, 11, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#e0f2fe'
    ctx.beginPath()
    ctx.arc(beacon.x, beacon.y, 4.5, 0, Math.PI * 2)
    ctx.fill()
  }
}

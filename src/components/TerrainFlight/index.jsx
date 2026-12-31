import { For, Show, createEffect, createMemo, createResource, createSignal, onCleanup, onMount } from 'solid-js'
import { hallOfSurprisesCandidates, refetchHallOfSurprisesCandidates, fetchArchiveQuery } from '../../data/relay'
import { buildTerrainMesh, xToArcIndex, VERTEX_SPACING, HEIGHT_SCALE } from '../../data/terrainFlight'
import { createCartoonSynth } from '../../data/cartoonSynth'
import { renderTerrainFallbackFrame } from './fallbackRenderer'
import styles from './TerrainFlight.module.css'

// Terrain Flight -- a real, navigable 3D flythrough of an archived
// game's actual drama arc. Every terrain vertex is `arc[i]` at position
// `i`, full stop (src/data/terrainFlight.js) -- no smoothing dressed up
// as insight, no fuzzy matching anywhere in this pipeline. Archived
// game data only, reusing hallOfSurprisesCandidates. Per RUWT/ADR-002,
// same governance as DramaSoundscape/GameSymphonyArchive: this can
// never point at a live game.
const CDN_URL = 'https://esm.sh/three@0.169.0'
const SKY_CDN_URL = 'https://esm.sh/three@0.169.0/examples/jsm/objects/Sky.js'
const CDN_TIMEOUT_MS = 5000
const BASE_FLY_SPEED = 6 // world units / second
const SPEED_OPTIONS = [0.5, 1, 2]
const HOT_THRESHOLD = 60 // matches TheUnwatched / HallOfSurprises
const LANDMARK_TRIGGER_RADIUS = VERTEX_SPACING * 3
const LANDMARK_GESTURE = { peak: 'playTaDa', flip: 'playBoing', fizzle: 'playWahTrombone' }
const GRASS_TILE_SIZE = 4
const LANDMARK_COLOR = { peak: '#f87171', flip: '#fbbf24', fizzle: '#94a3b8' }
const TERRAIN_WIDTH = 20

const CAMERA_MODES = [
  { key: 'chase', label: 'Chase', desc: 'Low ridge flythrough' },
  { key: 'side', label: 'Side', desc: 'Elevation profile wall' },
  { key: 'overhead', label: 'Overhead', desc: 'Top-down tactical sweep' },
  { key: 'hero', label: 'Hero', desc: 'Low-angle 3/4 horizon shot' },
]

function withTimeout(promise, ms, label) {
  let timer
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
    }),
  ]).finally(() => clearTimeout(timer))
}

async function loadThree() {
  return withTimeout(import(/* @vite-ignore */ CDN_URL), CDN_TIMEOUT_MS, 'Three.js CDN load')
}

async function loadSky() {
  const mod = await withTimeout(import(/* @vite-ignore */ SKY_CDN_URL), CDN_TIMEOUT_MS, 'Sky CDN load')
  return mod.Sky
}

function buildTerrainGeometry(THREE, mesh) {
  const { heights, positions } = mesh
  const geometry = new THREE.PlaneGeometry(mesh.pathLength, TERRAIN_WIDTH, heights.length - 1, 1)
  geometry.rotateX(-Math.PI / 2)
  const posAttr = geometry.attributes.position
  const half = mesh.pathLength / 2
  for (let col = 0; col < heights.length; col++) {
    for (let row = 0; row < 2; row++) {
      const vertexIndex = row * heights.length + col
      posAttr.setX(vertexIndex, positions[col] - half)
      posAttr.setY(vertexIndex, heights[col])
    }
  }
  posAttr.needsUpdate = true
  geometry.computeVertexNormals()
  return { geometry, xOffset: -half }
}

function buildSkirtGeometry(THREE, mesh, xOffset, zPos, flipNormal) {
  const { heights, positions } = mesh
  const verts = []
  const indices = []
  for (let i = 0; i < heights.length; i++) {
    const x = positions[i] + xOffset
    const h = heights[i] ?? 0
    verts.push(x, h, zPos)
    verts.push(x, 0, zPos)
  }
  for (let i = 0; i < heights.length - 1; i++) {
    const a = i * 2
    const b = a + 1
    const c = a + 2
    const d = a + 3
    if (flipNormal) indices.push(a, c, b, b, c, d)
    else indices.push(a, b, c, b, d, c)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function makeLabelSprite(THREE, text, color, width = 512, height = 128, scaleW = 12, scaleH = 3) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'rgba(10, 14, 18, 0.88)'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.strokeStyle = color
  ctx.lineWidth = 4
  ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4)
  ctx.fillStyle = color
  ctx.font = 'bold 34px ui-monospace, SFMono-Regular, monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, canvas.width / 2, canvas.height / 2)
  const texture = new THREE.CanvasTexture(canvas)
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false })
  const sprite = new THREE.Sprite(material)
  sprite.scale.set(scaleW, scaleH, 1)
  return sprite
}

function buildHorizonBackdrop(THREE) {
  const group = new THREE.Group()
  const layers = [
    { z: -78, color: 0x0f172a, baseH: 8, amp: 14, freq: 0.045, phase: 0.4, opacity: 0.85 },
    { z: -108, color: 0x0a101d, baseH: 14, amp: 22, freq: 0.032, phase: 1.9, opacity: 0.92 },
  ]
  for (const layer of layers) {
    const verts = []
    const indices = []
    const steps = 64
    const span = 320
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const x = -span / 2 + t * span
      const ridge =
        layer.baseH +
        Math.abs(Math.sin(x * layer.freq + layer.phase)) * layer.amp * 0.7 +
        Math.sin(x * layer.freq * 2.3 + layer.phase * 1.4) * layer.amp * 0.3
      verts.push(x, ridge, layer.z)
      verts.push(x, -4, layer.z)
    }
    for (let i = 0; i < steps; i++) {
      const a = i * 2
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3))
    geo.setIndex(indices)
    const mat = new THREE.MeshBasicMaterial({
      color: layer.color,
      transparent: true,
      opacity: layer.opacity,
      side: THREE.DoubleSide,
      fog: true,
    })
    group.add(new THREE.Mesh(geo, mat))
  }

  const starCount = 160
  const starPos = new Float32Array(starCount * 3)
  for (let i = 0; i < starCount; i++) {
    const s1 = Math.sin(i * 12.9898) * 43758.5453
    const s2 = Math.sin(i * 78.233) * 43758.5453
    const s3 = Math.sin(i * 39.425) * 43758.5453
    starPos[i * 3] = ((s1 - Math.floor(s1)) - 0.5) * 260
    starPos[i * 3 + 1] = 28 + (s2 - Math.floor(s2)) * 65
    starPos[i * 3 + 2] = -60 - (s3 - Math.floor(s3)) * 90
  }
  const starGeo = new THREE.BufferGeometry()
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
  const starMat = new THREE.PointsMaterial({ color: 0xcbd5e1, size: 0.7, transparent: true, opacity: 0.55, fog: false })
  group.add(new THREE.Points(starGeo, starMat))

  return group
}

function disposeMaterial(mat) {
  if (!mat) return
  mat.map?.dispose?.()
  mat.normalMap?.dispose?.()
  mat.roughnessMap?.dispose?.()
  mat.dispose?.()
}

function disposeObjectTree(obj) {
  obj?.traverse?.(child => {
    child.geometry?.dispose?.()
    if (Array.isArray(child.material)) child.material.forEach(disposeMaterial)
    else disposeMaterial(child.material)
  })
}

function matchRecapForGame(archiveData, game) {
  const results = archiveData?.results
  if (!Array.isArray(results) || !game) return null
  const byId = results.find(r => r.game_id && game.id && String(game.id).includes(String(r.game_id)))
  if (byId && byId.brief_text) return byId

  const awayToken = String(game.away || '').toLowerCase().split(/\s+/).pop()
  const homeToken = String(game.home || '').toLowerCase().split(/\s+/).pop()
  if (awayToken && homeToken) {
    const byTeams = results.find(r => {
      const txt = String(r.brief_text || '').toLowerCase()
      return txt.includes(awayToken) && txt.includes(homeToken) && r.brief_type !== 'slate'
    })
    if (byTeams && byTeams.brief_text) return byTeams
  }
  return null
}

function describeMoment(mesh, index) {
  if (!mesh || !mesh.arc.length) return null
  const maxIdx = mesh.arc.length - 1
  const i = Math.max(0, Math.min(maxIdx, Math.round(index)))
  const val = mesh.arc[i]
  const pct = maxIdx > 0 ? Math.round((i / maxIdx) * 100) : 0
  const phase =
    pct < 15 ? 'Opening stretch' :
    pct < 40 ? 'Early game' :
    pct < 70 ? 'Midgame' :
    pct < 90 ? 'Late game' :
    'Final stretch'

  const lookback = Math.max(0, i - Math.max(5, Math.round(mesh.arc.length * 0.03)))
  const delta = val - mesh.arc[lookback]
  const trend =
    delta >= 8 ? `surging (+${delta} pts)` :
    delta >= 3 ? `rising (+${delta} pts)` :
    delta <= -8 ? `cooling (${delta} pts)` :
    delta <= -3 ? `dipping (${delta} pts)` :
    'holding steady'

  const zone =
    val >= HOT_THRESHOLD ? `above HOT threshold (${HOT_THRESHOLD})` :
    val >= HOT_THRESHOLD - 10 ? `approaching HOT threshold (${HOT_THRESHOLD})` :
    `below HOT threshold (${HOT_THRESHOLD})`

  const nearRadius = Math.max(4, Math.round(mesh.arc.length * 0.025))
  const nearLandmark = mesh.landmarks.find(lm => Math.abs(lm.index - i) <= nearRadius) ?? null

  return {
    phase,
    pct,
    val,
    trend,
    zone,
    nearLandmark,
    summary: nearLandmark
      ? `${phase} (${pct}%) — ${nearLandmark.label}. Drama is ${val}, ${trend}, ${zone}.`
      : `${phase} (${pct}%) — Drama is ${val}, ${trend}, ${zone}.`,
  }
}

export function TerrainFlight() {
  let canvasRef
  let canvasWrapRef

  const usableMeshes = createMemo(() => {
    const data = hallOfSurprisesCandidates.error ? undefined : hallOfSurprisesCandidates()
    const games = data?.games ?? []
    const list = []
    for (const g of games) {
      const m = buildTerrainMesh(g)
      if (m && m.arc.length >= 10) list.push(m)
    }
    return list
  })

  const [selectedGameId, setSelectedGameId] = createSignal(null)

  const mesh = createMemo(() => {
    const list = usableMeshes()
    if (!list.length) return null
    const id = selectedGameId()
    return list.find(m => m.game.id === id) ?? list[0]
  })

  // Fetch archived brief/recap data for the selected game's date (honest real relay data).
  const gameDate = createMemo(() => mesh()?.game?.date ?? null)
  const [dateArchive] = createResource(gameDate, async date => {
    if (!date) return null
    try {
      return await fetchArchiveQuery(date)
    } catch {
      return null
    }
  })

  const matchedRecap = createMemo(() => {
    if (dateArchive.loading || dateArchive.error) return null
    return matchRecapForGame(dateArchive(), mesh()?.game)
  })

  const [loadError, setLoadError] = createSignal(null)
  const [ready, setReady] = createSignal(false)
  const [renderBackend, setRenderBackend] = createSignal(null) // 'webgl' | 'canvas2d'
  const [fallbackReason, setFallbackReason] = createSignal(null)
  const [tiltEnabled, setTiltEnabled] = createSignal(false)
  const [tiltAvailable, setTiltAvailable] = createSignal(typeof window !== 'undefined' && 'DeviceOrientationEvent' in window)
  const [flightIndex, setFlightIndex] = createSignal(0)
  const [playing, setPlaying] = createSignal(true)
  const [speed, setSpeed] = createSignal(1)
  const [cameraMode, setCameraMode] = createSignal('chase')

  const arcStats = createMemo(() => {
    const m = mesh()
    if (!m) return null
    const hotCount = m.arc.filter(v => v >= HOT_THRESHOLD).length
    const hotPct = Math.round((hotCount / m.arc.length) * 100)
    const maxVal = Math.max(...m.arc)
    const minVal = Math.min(...m.arc)
    return { hotCount, hotPct, maxVal, minVal }
  })

  const currentDrama = createMemo(() => {
    const m = mesh()
    if (!m) return null
    const idx = Math.max(0, Math.min(m.arc.length - 1, Math.round(flightIndex())))
    return m.arc[idx]
  })

  const moment = createMemo(() => describeMoment(mesh(), flightIndex()))

  const progressPct = createMemo(() => {
    const m = mesh()
    if (!m || m.arc.length <= 1) return 0
    return Math.round((Math.round(flightIndex()) / (m.arc.length - 1)) * 100)
  })

  const sparkline = createMemo(() => {
    const m = mesh()
    if (!m || m.arc.length < 2) return null
    const w = 600
    const h = 56
    const maxV = 100
    const xStep = w / (m.arc.length - 1)
    const pts = m.arc.map((v, i) => `${(i * xStep).toFixed(1)},${(h - (v / maxV) * (h - 6) - 3).toFixed(1)}`)
    const linePath = `M ${pts.join(' L ')}`
    const areaPath = `${linePath} L ${w},${h} L 0,${h} Z`
    const thresholdY = h - (HOT_THRESHOLD / maxV) * (h - 6) - 3
    const landmarkDots = m.landmarks.map(lm => ({
      ...lm,
      cx: lm.index * xStep,
      cy: h - (m.arc[lm.index] / maxV) * (h - 6) - 3,
    }))
    const playheadX = Math.max(0, Math.min(w, flightIndex() * xStep))
    return { w, h, linePath, areaPath, thresholdY, landmarkDots, playheadX }
  })

  let THREE_REF = null
  let renderer, scene, camera, animationId, resizeObserver, ctx2d
  let worldGroup = null
  let beaconDot = null
  let sharedTextures = null
  let synthApi = null
  let audioCtx = null
  let panner = null
  let disposed = false
  let activeMesh = null
  let activeXOffset = 0
  let landmarkMeshes = []
  let flownX = 0
  const crossedLandmarks = new Set()

  let yaw = 0, pitch = -0.1
  let dragging = false
  let lastX = 0, lastY = 0
  const currentCamPos = { x: 0, y: 12, z: 18 }
  const currentLookAt = { x: 0, y: 8, z: 0 }

  function onPointerDown(e) {
    dragging = true
    lastX = e.clientX
    lastY = e.clientY
  }
  function onPointerUp() { dragging = false }
  function onPointerMove(e) {
    if (!dragging) return
    yaw -= (e.clientX - lastX) * 0.005
    pitch = Math.max(-1, Math.min(1, pitch - (e.clientY - lastY) * 0.005))
    lastX = e.clientX
    lastY = e.clientY
  }
  function onDeviceOrientation(e) {
    if (!tiltEnabled()) return
    if (e.gamma == null || e.beta == null) return
    yaw = (e.gamma / 90) * Math.PI
    pitch = Math.max(-1, Math.min(1, (e.beta - 45) / 90))
  }

  async function enableTilt() {
    try {
      if (typeof DeviceOrientationEvent?.requestPermission === 'function') {
        const result = await DeviceOrientationEvent.requestPermission()
        if (result !== 'granted') return
      }
      window.addEventListener('deviceorientation', onDeviceOrientation)
      setTiltEnabled(true)
    } catch {
      setTiltAvailable(false)
    }
  }

  function resetView() {
    yaw = 0
    pitch = cameraMode() === 'chase' ? -0.1 : 0
  }

  function seekToIndex(idx) {
    if (!activeMesh) return
    const clamped = Math.max(0, Math.min(activeMesh.arc.length - 1, idx))
    flownX = activeXOffset + (activeMesh.positions[Math.round(clamped)] ?? clamped * VERTEX_SPACING)
    setFlightIndex(clamped)
    crossedLandmarks.clear()
  }

  function replay() {
    seekToIndex(0)
    resetView()
    setPlaying(true)
  }

  function onSparklineClick(e) {
    const m = mesh()
    if (!m) return
    const rect = e.currentTarget.getBoundingClientRect()
    const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    setPlaying(false)
    seekToIndex(Math.round(frac * (m.arc.length - 1)))
  }

  function computeCameraTarget(mode, m, ridgeY) {
    if (mode === 'side') {
      const spanDist = Math.max(46, Math.min(92, m.pathLength * 0.72))
      return {
        tx: flownX * 0.35 + Math.sin(yaw) * 20,
        ty: 18 + pitch * -8,
        tz: spanDist,
        lx: flownX * 0.35,
        ly: 12,
        lz: 0,
      }
    }
    if (mode === 'overhead') {
      return {
        tx: flownX + Math.sin(yaw) * 16,
        ty: 58 + pitch * -14,
        tz: 18,
        lx: flownX + 4,
        ly: 6,
        lz: 0,
      }
    }
    if (mode === 'hero') {
      return {
        tx: flownX - 18 + Math.sin(yaw) * 14,
        ty: Math.max(6, ridgeY * 0.55 + 6) + pitch * -5,
        tz: 28,
        lx: flownX + 12,
        ly: Math.max(10, ridgeY + 4),
        lz: 0,
      }
    }
    return {
      tx: flownX - 10 + Math.sin(yaw) * 8,
      ty: ridgeY + 7.5 + pitch * -4,
      tz: 12 + Math.cos(yaw) * 4,
      lx: flownX + 14,
      ly: ridgeY + 1.5,
      lz: 0,
    }
  }

  function buildWorldForMesh(THREE, m) {
    activeMesh = m
    activeXOffset = -m.pathLength / 2
    flownX = activeXOffset
    setFlightIndex(0)
    crossedLandmarks.clear()

    if (!scene || !THREE) return
    if (worldGroup) {
      scene.remove(worldGroup)
      disposeObjectTree(worldGroup)
    }
    worldGroup = new THREE.Group()

    const { geometry, xOffset } = buildTerrainGeometry(THREE, m)
    activeXOffset = xOffset
    flownX = xOffset

    const gridSize = Math.max(120, Math.ceil(m.pathLength / 20) * 20 + 60)
    const grid = new THREE.GridHelper(gridSize, Math.round(gridSize / 10), 0x1e293b, 0x131c2a)
    grid.position.y = -0.2
    worldGroup.add(grid)

    const repeatX = Math.max(1, Math.round(m.pathLength / GRASS_TILE_SIZE))
    const repeatY = Math.max(1, Math.round(TERRAIN_WIDTH / GRASS_TILE_SIZE))
    if (sharedTextures) {
      for (const tex of [sharedTextures.colorMap, sharedTextures.normalMap, sharedTextures.roughnessMap]) {
        if (!tex) continue
        tex.wrapS = THREE.RepeatWrapping
        tex.wrapT = THREE.RepeatWrapping
        tex.repeat.set(repeatX, repeatY)
        tex.needsUpdate = true
      }
    }

    const material = new THREE.MeshStandardMaterial({
      map: sharedTextures?.colorMap,
      normalMap: sharedTextures?.normalMap,
      roughnessMap: sharedTextures?.roughnessMap,
      flatShading: false,
    })
    const terrain = new THREE.Mesh(geometry, material)
    terrain.receiveShadow = true
    worldGroup.add(terrain)

    const skirtMat = new THREE.MeshStandardMaterial({
      color: 0x0f1b24,
      roughness: 0.9,
      metalness: 0.05,
      transparent: true,
      opacity: 0.88,
    })
    worldGroup.add(new THREE.Mesh(buildSkirtGeometry(THREE, m, xOffset, TERRAIN_WIDTH / 2, false), skirtMat))
    worldGroup.add(new THREE.Mesh(buildSkirtGeometry(THREE, m, xOffset, -TERRAIN_WIDTH / 2, true), skirtMat))

    const wire = new THREE.Mesh(
      geometry.clone(),
      new THREE.MeshBasicMaterial({ color: 0x223038, wireframe: true, transparent: true, opacity: 0.09 }),
    )
    worldGroup.add(wire)

    const crestPoints = m.positions.map((px, i) => new THREE.Vector3(px + xOffset, (m.heights[i] ?? 0) + 0.18, 0))
    const crestGeo = new THREE.BufferGeometry().setFromPoints(crestPoints)
    const crestMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 })
    worldGroup.add(new THREE.Line(crestGeo, crestMat))

    beaconDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    )
    beaconDot.position.set(xOffset, (m.heights[0] ?? 0) + 0.45, 0)
    worldGroup.add(beaconDot)

    const hotY = HOT_THRESHOLD * HEIGHT_SCALE
    const hotPlaneGeo = new THREE.PlaneGeometry(m.pathLength + 8, TERRAIN_WIDTH + 4)
    hotPlaneGeo.rotateX(-Math.PI / 2)
    const hotPlane = new THREE.Mesh(
      hotPlaneGeo,
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false }),
    )
    hotPlane.position.set(0, hotY, 0)
    worldGroup.add(hotPlane)

    const hotLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(xOffset - 4, hotY, TERRAIN_WIDTH / 2 + 0.2),
      new THREE.Vector3(xOffset + m.pathLength + 4, hotY, TERRAIN_WIDTH / 2 + 0.2),
    ])
    worldGroup.add(new THREE.Line(hotLineGeo, new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.55 })))

    const hotLabel = makeLabelSprite(THREE, 'HOT · 60', '#fbbf24', 256, 72, 7.5, 2.1)
    hotLabel.position.set(xOffset - 4.5, hotY + 1.2, TERRAIN_WIDTH / 2 + 0.5)
    worldGroup.add(hotLabel)

    for (const gate of [
      { x: xOffset, h: m.heights[0] ?? 0, text: 'START · 0', color: '#38bdf8' },
      { x: xOffset + m.pathLength, h: m.heights[m.heights.length - 1] ?? 0, text: `FINAL · ${m.arc.length - 1}`, color: '#34d399' },
    ]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, Math.max(4, gate.h + 4), 8),
        new THREE.MeshBasicMaterial({ color: gate.color, transparent: true, opacity: 0.45 }),
      )
      pole.position.set(gate.x, Math.max(4, gate.h + 4) / 2, 0)
      worldGroup.add(pole)
      const gateLabel = makeLabelSprite(THREE, gate.text, gate.color, 300, 76, 8, 2)
      gateLabel.position.set(gate.x, Math.max(4, gate.h + 4) + 1.2, 0)
      worldGroup.add(gateLabel)
    }

    landmarkMeshes = []
    for (const lm of m.landmarks) {
      const height = m.heights[lm.index] ?? 0
      const color = LANDMARK_COLOR[lm.kind] ?? '#e8e8e8'
      const wx = lm.x + xOffset

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 2.6, 8),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 }),
      )
      stem.position.set(wx, height + 1.3, 0)
      worldGroup.add(stem)

      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(0.82, 16, 16),
        new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.2, emissive: color, emissiveIntensity: 0.5 }),
      )
      marker.castShadow = true
      marker.position.set(wx, height + 2.7, 0)
      worldGroup.add(marker)

      const label = makeLabelSprite(THREE, lm.label, color)
      label.position.set(wx, height + 5.7, 0)
      worldGroup.add(label)
      landmarkMeshes.push({ ...lm, worldX: wx })
    }

    scene.add(worldGroup)
    const startH = (m.heights[0] ?? 0) + 6
    currentCamPos.x = xOffset - 6
    currentCamPos.y = startH + 2
    currentCamPos.z = 14
    currentLookAt.x = xOffset + 10
    currentLookAt.y = startH - 1
    currentLookAt.z = 0
  }

  createEffect(() => {
    const m = mesh()
    if (!ready() || !m) return
    if (activeMesh && activeMesh.game.id === m.game.id) return
    buildWorldForMesh(THREE_REF, m)
    const startH = (m.heights[0] ?? 0) + 6
    currentCamPos.x = activeXOffset - 6
    currentCamPos.y = startH + 2
    currentCamPos.z = 14
    currentLookAt.x = activeXOffset + 10
    currentLookAt.y = startH - 1
    currentLookAt.z = 0
  })

  function initAudioNonBlocking() {
    createCartoonSynth({ volume: 0.5 })
      .then(api => {
        if (disposed) {
          api?.dispose?.()
          return
        }
        synthApi = api
        audioCtx = api.getAudioContext ? api.getAudioContext() : new (window.AudioContext || window.webkitAudioContext)()
        if (audioCtx && audioCtx.createPanner) {
          panner = audioCtx.createPanner()
          panner.panningModel = 'HRTF'
          panner.distanceModel = 'inverse'
          panner.refDistance = 4
          panner.connect(audioCtx.destination)
        }
      })
      .catch(() => {
        synthApi = null
      })
  }

  function startAnimationLoop(modeBackend) {
    let lastT = performance.now()
    function frame(t) {
      if (disposed) return
      const dt = Math.min(0.1, (t - lastT) / 1000)
      lastT = t

      if (activeMesh) {
        if (playing()) {
          const maxWorldX = activeXOffset + activeMesh.pathLength
          flownX = Math.min(flownX + BASE_FLY_SPEED * speed() * dt, maxWorldX)
          if (flownX >= maxWorldX) setPlaying(false)
        }
        const arcIndex = Math.max(0, Math.min(activeMesh.arc.length - 1, xToArcIndex(flownX - activeXOffset)))
        setFlightIndex(arcIndex)
        const ridgeY = activeMesh.heights[Math.round(arcIndex)] ?? 0

        const { tx, ty, tz, lx, ly, lz } = computeCameraTarget(cameraMode(), activeMesh, ridgeY)
        const lerp = 1 - Math.exp(-5.5 * dt)
        currentCamPos.x += (tx - currentCamPos.x) * lerp
        currentCamPos.y += (ty - currentCamPos.y) * lerp
        currentCamPos.z += (tz - currentCamPos.z) * lerp
        currentLookAt.x += (lx - currentLookAt.x) * lerp
        currentLookAt.y += (ly - currentLookAt.y) * lerp
        currentLookAt.z += (lz - currentLookAt.z) * lerp

        if (modeBackend === 'webgl' && renderer && scene && camera) {
          if (beaconDot) beaconDot.position.set(flownX, ridgeY + 0.55, 0)
          camera.position.set(currentCamPos.x, currentCamPos.y, currentCamPos.z)
          camera.lookAt(currentLookAt.x, currentLookAt.y, currentLookAt.z)
          renderer.render(scene, camera)
        } else if (ctx2d && canvasRef) {
          renderTerrainFallbackFrame(ctx2d, canvasRef.width, canvasRef.height, {
            mesh: activeMesh,
            flownX,
            camPos: currentCamPos,
            lookAt: currentLookAt,
          })
        }

        if (panner) {
          panner.positionX.value = currentCamPos.x
          panner.positionY.value = currentCamPos.y
          panner.positionZ.value = currentCamPos.z
        }

        if (playing()) {
          for (const lm of activeMesh.landmarks) {
            const worldX = lm.x + activeXOffset
            if (Math.abs(flownX - worldX) < LANDMARK_TRIGGER_RADIUS && !crossedLandmarks.has(lm.index)) {
              crossedLandmarks.add(lm.index)
              const gesture = LANDMARK_GESTURE[lm.kind]
              if (gesture && synthApi?.[gesture]) synthApi[gesture]()
            }
          }
        }
      }

      animationId = requestAnimationFrame(frame)
    }
    animationId = requestAnimationFrame(frame)
  }

  function startFallback(m, reason) {
    setFallbackReason(reason)
    setRenderBackend('canvas2d')
    ctx2d = canvasRef.getContext('2d')
    const syncSize = () => {
      if (!canvasWrapRef || !canvasRef) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvasRef.width = Math.max(1, Math.round(canvasWrapRef.clientWidth * dpr))
      canvasRef.height = Math.max(1, Math.round(canvasWrapRef.clientHeight * dpr))
    }
    syncSize()
    resizeObserver = new ResizeObserver(syncSize)
    if (canvasWrapRef) resizeObserver.observe(canvasWrapRef)

    buildWorldForMesh(null, m)
    const startH = (m.heights[0] ?? 0) + 6
    currentCamPos.x = activeXOffset - 6
    currentCamPos.y = startH + 2
    currentCamPos.z = 14
    currentLookAt.x = activeXOffset + 10
    currentLookAt.y = startH - 1
    currentLookAt.z = 0

    canvasRef.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointermove', onPointerMove)
    startAnimationLoop('canvas2d')
    setReady(true)
    initAudioNonBlocking()
  }

  onCleanup(() => {
    disposed = true
    if (animationId) cancelAnimationFrame(animationId)
    resizeObserver?.disconnect?.()
    canvasRef?.removeEventListener('pointerdown', onPointerDown)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('deviceorientation', onDeviceOrientation)
    renderer?.dispose?.()
    disposeObjectTree(scene)
    sharedTextures?.colorMap?.dispose?.()
    sharedTextures?.normalMap?.dispose?.()
    sharedTextures?.roughnessMap?.dispose?.()
    synthApi?.dispose?.()
    audioCtx?.close?.()
  })

  onMount(async () => {
    // Wait for real archived games first (bounded by the resource itself).
    while (hallOfSurprisesCandidates.loading) {
      await new Promise(r => setTimeout(r, 50))
      if (disposed) return
    }
    if (disposed) return

    if (hallOfSurprisesCandidates.error) {
      setLoadError('Real archived-game data failed to load: ' + String(hallOfSurprisesCandidates.error?.message ?? hallOfSurprisesCandidates.error))
      return
    }

    const m = mesh()
    if (!m) {
      setLoadError('No real archived game with a usable drama_arc in the current sample.')
      return
    }

    // Attempt full Three.js WebGL2 renderer with timeout; degrade gracefully to
    // the built-in Canvas 2D 3D projection renderer if CDN or WebGL fails.
    try {
      const THREE = await loadThree()
      if (disposed) return
      THREE_REF = THREE

      let Sky = null
      try {
        Sky = await loadSky()
      } catch {
        Sky = null
      }
      if (disposed) return

      scene = new THREE.Scene()
      scene.fog = new THREE.FogExp2(0x0a0e12, 0.0068)

      const texLoader = new THREE.TextureLoader()
      const colorMap = texLoader.load('/textures/terrain-grass/color.jpg')
      const normalMap = texLoader.load('/textures/terrain-grass/normal.jpg')
      const roughnessMap = texLoader.load('/textures/terrain-grass/roughness.jpg')
      if ('colorSpace' in colorMap) colorMap.colorSpace = THREE.SRGBColorSpace
      sharedTextures = { colorMap, normalMap, roughnessMap }

      scene.add(new THREE.HemisphereLight(0x94a3b8, 0x0f172a, 0.7))
      const sun = new THREE.DirectionalLight(0xfff1d6, 1.35)
      sun.position.set(20, 38, 18)
      sun.castShadow = true
      sun.shadow.mapSize.set(1024, 1024)
      sun.shadow.camera.near = 1
      sun.shadow.camera.far = 160
      scene.add(sun)

      scene.add(buildHorizonBackdrop(THREE))

      if (Sky) {
        const sky = new Sky()
        sky.scale.setScalar(450000)
        scene.add(sky)
        const sun2 = new THREE.Vector3()
        const phi = THREE.MathUtils.degToRad(87)
        const theta = THREE.MathUtils.degToRad(185)
        sun2.setFromSphericalCoords(1, phi, theta)
        sky.material.uniforms.sunPosition.value.copy(sun2)
        sky.material.uniforms.turbidity.value = 8
        sky.material.uniforms.rayleigh.value = 2.2
        sky.material.uniforms.mieCoefficient.value = 0.007
        sky.material.uniforms.mieDirectionalG.value = 0.82
      } else {
        scene.background = new THREE.Color(0x080c12)
      }

      const sunDisc = new THREE.Mesh(
        new THREE.CircleGeometry(7, 32),
        new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.75, fog: false }),
      )
      sunDisc.position.set(-18, 22, -135)
      scene.add(sunDisc)

      const w = Math.max(1, canvasRef.clientWidth)
      const h = Math.max(1, canvasRef.clientHeight)
      camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 400)
      buildWorldForMesh(THREE, m)

      renderer = new THREE.WebGLRenderer({ canvas: canvasRef, antialias: true, preserveDrawingBuffer: true })
      renderer.setSize(w, h, false)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = THREE.PCFSoftShadowMap
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.05
      if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace

      resizeObserver = new ResizeObserver(() => {
        if (!canvasWrapRef || !renderer || !camera) return
        const nw = Math.max(1, canvasWrapRef.clientWidth)
        const nh = Math.max(1, canvasWrapRef.clientHeight)
        camera.aspect = nw / nh
        camera.updateProjectionMatrix()
        renderer.setSize(nw, nh, false)
      })
      if (canvasWrapRef) resizeObserver.observe(canvasWrapRef)

      canvasRef.addEventListener('pointerdown', onPointerDown)
      window.addEventListener('pointerup', onPointerUp)
      window.addEventListener('pointermove', onPointerMove)

      setRenderBackend('webgl')
      startAnimationLoop('webgl')
      setReady(true)
      initAudioNonBlocking()
    } catch (e) {
      if (disposed) return
      renderer?.dispose?.()
      renderer = null
      scene = null
      THREE_REF = null
      startFallback(m, String(e?.message ?? e))
    }
  })

  return (
    <div class={styles.root}>
      <header class={styles.header}>
        <div class={styles.titleGroup}>
          <div class={styles.titleRow}>
            <span class={styles.label}>Terrain Flight · 3D Drama Arc</span>
            <Show when={renderBackend()}>
              <span
                class={`${styles.backendBadge} ${renderBackend() === 'webgl' ? styles.backendWebgl : styles.backendFallback}`}
                title={fallbackReason() ?? 'Three.js WebGL2 renderer'}
              >
                {renderBackend() === 'webgl' ? 'WebGL 3D' : 'Canvas 3D fallback'}
              </span>
            </Show>
          </div>
          <span class={styles.subtitle}>
            Archived only (RUWT / ADR-002) · unsmoothed vertex heights · HOT threshold = {HOT_THRESHOLD}
          </span>
        </div>
        <div class={styles.headerActions}>
          <Show when={usableMeshes().length > 1}>
            <select
              class={styles.gameSelect}
              aria-label="Select archived game"
              value={mesh()?.game.id ?? ''}
              onChange={e => setSelectedGameId(e.currentTarget.value)}
            >
              <For each={usableMeshes()}>
                {m => (
                  <option value={m.game.id}>
                    {m.game.away} @ {m.game.home} ({m.game.away_score}–{m.game.home_score})
                  </option>
                )}
              </For>
            </select>
          </Show>
          <button
            type="button"
            class={styles.refreshBtn}
            onClick={refetchHallOfSurprisesCandidates}
            aria-label="Refresh archived games"
            title="Refresh archived games"
          >
            ↻
          </button>
        </div>
      </header>

      <Show when={mesh() && arcStats()}>
        <div class={styles.contextStrip}>
          <div class={styles.ctxChip}>
            <span class={styles.ctxKey}>Matchup</span>
            <span class={styles.ctxVal}>
              {mesh().game.sport ? `${mesh().game.sport} · ` : ''}
              {mesh().game.date ?? 'archived'}
            </span>
          </div>
          <div class={styles.ctxChip}>
            <span class={styles.ctxKey}>Peak</span>
            <span class={`${styles.ctxVal} ${styles.ctxPeak}`}>{arcStats().maxVal}</span>
          </div>
          <div class={styles.ctxChip}>
            <span class={styles.ctxKey}>Early / Late Max</span>
            <span class={styles.ctxVal}>
              {mesh().earlyPeak ?? '—'} / {mesh().lateMax ?? '—'}
            </span>
          </div>
          <div class={styles.ctxChip}>
            <span class={styles.ctxKey}>Hot Zone (≥{HOT_THRESHOLD})</span>
            <span class={`${styles.ctxVal} ${styles.ctxHot}`}>
              {arcStats().hotPct}% ({arcStats().hotCount}/{mesh().arc.length})
            </span>
          </div>
          <div class={styles.ctxChip}>
            <span class={styles.ctxKey}>Progress</span>
            <span class={styles.ctxVal}>{progressPct()}%</span>
          </div>
        </div>
      </Show>

      <Show when={loadError()}>
        <p class={styles.error}>{loadError()}</p>
      </Show>

      <Show when={!loadError()}>
        <div class={styles.canvasWrap} ref={canvasWrapRef}>
          <canvas ref={canvasRef} class={styles.canvas} />
          <Show when={ready() && mesh()}>
            <div class={styles.hud}>
              <span class={styles.hudMatchup}>
                {mesh().game.away} @ {mesh().game.home} · {mesh().game.away_score}–{mesh().game.home_score}
              </span>
              <span class={styles.hudStats}>
                drama {currentDrama() ?? '—'} · idx {Math.round(flightIndex())}/{mesh().arc.length - 1} · {progressPct()}%
              </span>
              <span class={styles.hudHint}>
                Drag canvas to orbit · {CAMERA_MODES.find(c => c.key === cameraMode())?.desc}
              </span>
            </div>

            <div class={styles.camOverlay} role="group" aria-label="Camera angles">
              <For each={CAMERA_MODES}>
                {mode => (
                  <button
                    type="button"
                    class={`${styles.camBtn} ${cameraMode() === mode.key ? styles.camActive : ''}`}
                    aria-pressed={cameraMode() === mode.key}
                    onClick={() => {
                      setCameraMode(mode.key)
                      yaw = 0
                      pitch = mode.key === 'chase' ? -0.1 : 0
                    }}
                  >
                    {mode.label}
                  </button>
                )}
              </For>
              <button type="button" class={styles.camBtn} onClick={resetView} title="Reset orbit angle">
                Reset
              </button>
            </div>
          </Show>
          <Show when={!ready()}>
            <p class={styles.loading}>Loading 3D terrain renderer…</p>
          </Show>
        </div>

        <Show when={moment() && mesh()}>
          <div class={styles.storyBox}>
            <div class={styles.storyMoment}>
              <span class={styles.storyTag}>NOW IN GAME</span>
              <p class={styles.storyText}>{moment().summary}</p>
            </div>
            <div class={styles.storyRecap}>
              <div class={styles.recapHeader}>
                <span class={styles.storyTag}>ARCHIVED RECAP</span>
                <Show when={matchedRecap()}>
                  <span class={styles.recapSource}>
                    Relay archive · {matchedRecap().brief_type} · {matchedRecap().date}
                  </span>
                </Show>
              </div>
              <Show
                when={!dateArchive.loading}
                fallback={<p class={styles.recapMuted}>Checking relay archive for {mesh().game.date}…</p>}
              >
                <Show
                  when={matchedRecap()}
                  fallback={
                    <p class={styles.recapMuted}>
                      No archived game recap is stored for {mesh().game.away} @ {mesh().game.home} ({mesh().game.date}).
                      The relay leaderboard provides numeric <code>drama_arc</code> samples only — no play-by-play text is fabricated.
                    </p>
                  }
                >
                  <p class={styles.recapBody}>{matchedRecap().brief_text}</p>
                </Show>
              </Show>
            </div>
          </div>
        </Show>

        <Show when={sparkline()}>
          <div class={styles.sparkWrap}>
            <svg
              class={styles.sparkSvg}
              viewBox={`0 0 ${sparkline().w} ${sparkline().h}`}
              preserveAspectRatio="none"
              role="img"
              aria-label="Interactive drama arc mini-map — click to jump"
              onClick={onSparklineClick}
            >
              <defs>
                <linearGradient id="tfAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="rgba(56,189,248,0.35)" />
                  <stop offset="100%" stop-color="rgba(56,189,248,0.02)" />
                </linearGradient>
              </defs>
              <line
                x1="0"
                y1={sparkline().thresholdY}
                x2={sparkline().w}
                y2={sparkline().thresholdY}
                stroke="#fbbf24"
                stroke-opacity="0.5"
                stroke-dasharray="5 5"
                stroke-width="1"
              />
              <path d={sparkline().areaPath} fill="url(#tfAreaGrad)" />
              <path d={sparkline().linePath} fill="none" stroke="#38bdf8" stroke-width="1.8" />
              <For each={sparkline().landmarkDots}>
                {lm => (
                  <circle
                    cx={lm.cx}
                    cy={lm.cy}
                    r="3.2"
                    fill={LANDMARK_COLOR[lm.kind] ?? '#e8e8e8'}
                    stroke="#0a0e12"
                    stroke-width="1"
                  />
                )}
              </For>
              <line
                x1={sparkline().playheadX}
                y1="0"
                x2={sparkline().playheadX}
                y2={sparkline().h}
                stroke="#f8fafc"
                stroke-width="1.5"
              />
            </svg>
            <div class={styles.sparkMeta}>
              <span>START · 0</span>
              <span class={styles.sparkHot}>— HOT threshold ({HOT_THRESHOLD}) — click curve to jump</span>
              <span>FINAL · {mesh().arc.length - 1}</span>
            </div>
          </div>
        </Show>

        <Show when={mesh()}>
          <div class={styles.controls}>
            <button
              type="button"
              class={styles.ctrlBtn}
              onClick={() => {
                if (flightIndex() >= mesh().arc.length - 1 && !playing()) replay()
                else setPlaying(p => !p)
              }}
            >
              {playing() ? 'Pause' : 'Play'}
            </button>
            <button type="button" class={styles.ctrlBtn} onClick={replay}>
              Replay
            </button>
            <div class={styles.speedGroup} role="group" aria-label="Playback speed">
              <For each={SPEED_OPTIONS}>
                {s => (
                  <button
                    type="button"
                    class={`${styles.speedBtn} ${speed() === s ? styles.speedActive : ''}`}
                    aria-pressed={speed() === s}
                    onClick={() => setSpeed(s)}
                  >
                    {s}×
                  </button>
                )}
              </For>
            </div>
            <input
              type="range"
              class={styles.scrubber}
              aria-label="Scrub drama arc timeline"
              min={0}
              max={mesh().arc.length - 1}
              step={1}
              value={Math.round(flightIndex())}
              onInput={e => {
                setPlaying(false)
                seekToIndex(Number(e.currentTarget.value))
              }}
            />
            <Show when={tiltAvailable() && !tiltEnabled()}>
              <button type="button" class={styles.ctrlBtn} onClick={enableTilt}>
                Tilt
              </button>
            </Show>
          </div>

          <Show when={mesh().landmarks.length > 0}>
            <div class={styles.landmarks}>
              <For each={mesh().landmarks}>
                {lm => (
                  <button
                    type="button"
                    class={`${styles.landmarkBtn} ${styles[`lm_${lm.kind}`] ?? ''}`}
                    onClick={() => {
                      seekToIndex(lm.index)
                      setPlaying(false)
                    }}
                  >
                    <span class={styles.lmDot} />
                    <span>{lm.label}</span>
                    <span class={styles.lmIdx}>#{lm.index}</span>
                  </button>
                )}
              </For>
            </div>
          </Show>
        </Show>
      </Show>
    </div>
  )
}

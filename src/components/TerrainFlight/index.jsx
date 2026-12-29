import { For, Show, createEffect, createMemo, createSignal, onCleanup, onMount } from 'solid-js'
import { hallOfSurprisesCandidates, refetchHallOfSurprisesCandidates } from '../../data/relay'
import { buildTerrainMesh, xToArcIndex, VERTEX_SPACING } from '../../data/terrainFlight'
import { createCartoonSynth } from '../../data/cartoonSynth'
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
const BASE_FLY_SPEED = 6 // world units / second
const SPEED_OPTIONS = [0.5, 1, 2]
const LANDMARK_TRIGGER_RADIUS = VERTEX_SPACING * 3
const LANDMARK_GESTURE = { peak: 'playTaDa', flip: 'playBoing', fizzle: 'playWahTrombone' }
const GRASS_TILE_SIZE = 4
const LANDMARK_COLOR = { peak: '#f87171', flip: '#fbbf24', fizzle: '#94a3b8' }

async function loadThree() {
  const mod = await import(/* @vite-ignore */ CDN_URL)
  return mod
}

async function loadSky() {
  const mod = await import(/* @vite-ignore */ SKY_CDN_URL)
  return mod.Sky
}

function buildTerrainGeometry(THREE, mesh) {
  const { heights, positions } = mesh
  const width = 20
  const geometry = new THREE.PlaneGeometry(mesh.pathLength, width, heights.length - 1, 1)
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

function makeLabelSprite(THREE, text, color) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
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
  sprite.scale.set(12, 3, 1)
  return sprite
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

  const [loadError, setLoadError] = createSignal(null)
  const [ready, setReady] = createSignal(false)
  const [tiltEnabled, setTiltEnabled] = createSignal(false)
  const [tiltAvailable, setTiltAvailable] = createSignal(typeof window !== 'undefined' && 'DeviceOrientationEvent' in window)
  const [flightIndex, setFlightIndex] = createSignal(0)
  const [playing, setPlaying] = createSignal(true)
  const [speed, setSpeed] = createSignal(1)

  const currentDrama = createMemo(() => {
    const m = mesh()
    if (!m) return null
    const idx = Math.max(0, Math.min(m.arc.length - 1, Math.round(flightIndex())))
    return m.arc[idx]
  })

  let THREE_REF = null
  let renderer, scene, camera, animationId, resizeObserver
  let worldGroup = null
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

  function seekToIndex(idx) {
    if (!activeMesh) return
    const clamped = Math.max(0, Math.min(activeMesh.arc.length - 1, idx))
    flownX = activeXOffset + (activeMesh.positions[Math.round(clamped)] ?? clamped * VERTEX_SPACING)
    setFlightIndex(clamped)
    crossedLandmarks.clear()
  }

  function replay() {
    seekToIndex(0)
    yaw = 0
    pitch = -0.1
    setPlaying(true)
  }

  function buildWorldForMesh(THREE, m) {
    if (!scene) return
    if (worldGroup) {
      scene.remove(worldGroup)
      disposeObjectTree(worldGroup)
    }
    worldGroup = new THREE.Group()
    crossedLandmarks.clear()

    const { geometry, xOffset } = buildTerrainGeometry(THREE, m)
    activeMesh = m
    activeXOffset = xOffset
    flownX = xOffset
    setFlightIndex(0)

    const repeatX = Math.max(1, Math.round(m.pathLength / GRASS_TILE_SIZE))
    const repeatY = Math.max(1, Math.round(20 / GRASS_TILE_SIZE))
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

    const wire = new THREE.Mesh(
      geometry.clone(),
      new THREE.MeshBasicMaterial({ color: 0x223038, wireframe: true, transparent: true, opacity: 0.08 }),
    )
    worldGroup.add(wire)

    // Crisp ridge crest line tracing the exact unsmoothed drama_arc heights.
    const crestPoints = m.positions.map((px, i) => new THREE.Vector3(px + xOffset, (m.heights[i] ?? 0) + 0.15, 0))
    const crestGeo = new THREE.BufferGeometry().setFromPoints(crestPoints)
    const crestMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
    worldGroup.add(new THREE.Line(crestGeo, crestMat))

    landmarkMeshes = []
    for (const lm of m.landmarks) {
      const height = m.heights[lm.index] ?? 0
      const color = LANDMARK_COLOR[lm.kind] ?? '#e8e8e8'
      const wx = lm.x + xOffset

      // Vertical beacon stem anchored directly to the terrain vertex.
      const stemGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8)
      const stemMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 })
      const stem = new THREE.Mesh(stemGeo, stemMat)
      stem.position.set(wx, height + 1.1, 0)
      worldGroup.add(stem)

      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(0.78, 16, 16),
        new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.15, emissive: color, emissiveIntensity: 0.45 }),
      )
      marker.castShadow = true
      marker.position.set(wx, height + 2.3, 0)
      worldGroup.add(marker)

      const label = makeLabelSprite(THREE, lm.label, color)
      label.position.set(wx, height + 5.2, 0)
      worldGroup.add(label)
      landmarkMeshes.push({ ...lm, worldX: wx })
    }

    scene.add(worldGroup)
    if (camera) {
      const startHeight = (m.heights[0] ?? 0) + 6
      camera.position.set(xOffset - 4, startHeight, 12)
    }
  }

  // Rebuild terrain whenever the user selects a different archived game.
  createEffect(() => {
    const m = mesh()
    if (!ready() || !THREE_REF || !m) return
    if (activeMesh && activeMesh.game.id === m.game.id) return
    buildWorldForMesh(THREE_REF, m)
  })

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
    let THREE
    try {
      THREE = await loadThree()
      THREE_REF = THREE
    } catch (e) {
      setLoadError('Unable to load the real 3D renderer from esm.sh: ' + String(e?.message ?? e))
      return
    }
    if (disposed) return

    let Sky = null
    try {
      Sky = await loadSky()
    } catch {
      Sky = null
    }
    if (disposed) return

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

    try {
      synthApi = await createCartoonSynth({ volume: 0.5 })
      audioCtx = synthApi.getAudioContext ? synthApi.getAudioContext() : new (window.AudioContext || window.webkitAudioContext)()
    } catch {
      synthApi = null
    }

    if (audioCtx && audioCtx.createPanner) {
      panner = audioCtx.createPanner()
      panner.panningModel = 'HRTF'
      panner.distanceModel = 'inverse'
      panner.refDistance = 4
      panner.connect(audioCtx.destination)
    }

    scene = new THREE.Scene()
    scene.fog = new THREE.Fog(0x0a0e12, 24, 130)

    const texLoader = new THREE.TextureLoader()
    const colorMap = texLoader.load('/textures/terrain-grass/color.jpg')
    const normalMap = texLoader.load('/textures/terrain-grass/normal.jpg')
    const roughnessMap = texLoader.load('/textures/terrain-grass/roughness.jpg')
    if ('colorSpace' in colorMap) colorMap.colorSpace = THREE.SRGBColorSpace
    sharedTextures = { colorMap, normalMap, roughnessMap }

    scene.add(new THREE.AmbientLight(0x8899aa, 0.65))
    const sun = new THREE.DirectionalLight(0xffffff, 1.25)
    sun.position.set(10, 30, 10)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.camera.near = 1
    sun.shadow.camera.far = 150
    scene.add(sun)

    if (Sky) {
      const sky = new Sky()
      sky.scale.setScalar(450000)
      scene.add(sky)
      const sun2 = new THREE.Vector3()
      const phi = THREE.MathUtils.degToRad(88)
      const theta = THREE.MathUtils.degToRad(180)
      sun2.setFromSphericalCoords(1, phi, theta)
      sky.material.uniforms.sunPosition.value.copy(sun2)
      sky.material.uniforms.turbidity.value = 8
      sky.material.uniforms.rayleigh.value = 2
      sky.material.uniforms.mieCoefficient.value = 0.006
      sky.material.uniforms.mieDirectionalG.value = 0.8
    } else {
      scene.background = new THREE.Color(0x0a0e12)
    }

    camera = new THREE.PerspectiveCamera(65, Math.max(1, canvasRef.clientWidth) / Math.max(1, canvasRef.clientHeight), 0.1, 300)
    buildWorldForMesh(THREE, m)

    renderer = new THREE.WebGLRenderer({ canvas: canvasRef, antialias: true, preserveDrawingBuffer: true })
    renderer.setSize(canvasRef.clientWidth, canvasRef.clientHeight, false)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.0
    if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace

    resizeObserver = new ResizeObserver(() => {
      if (!canvasWrapRef || !renderer || !camera) return
      const w = Math.max(1, canvasWrapRef.clientWidth)
      const h = Math.max(1, canvasWrapRef.clientHeight)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
    })
    if (canvasWrapRef) resizeObserver.observe(canvasWrapRef)

    canvasRef.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointermove', onPointerMove)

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

        camera.position.x = flownX
        camera.position.y = (activeMesh.heights[Math.round(arcIndex)] ?? 0) + 6
        const dir = new THREE.Vector3(Math.sin(yaw), pitch, -Math.cos(yaw))
        camera.lookAt(camera.position.clone().add(dir))

        if (panner) {
          panner.positionX.value = camera.position.x
          panner.positionY.value = camera.position.y
          panner.positionZ.value = camera.position.z
        }

        if (playing()) {
          for (const lm of landmarkMeshes) {
            const dist = Math.abs(flownX - lm.worldX)
            if (dist < LANDMARK_TRIGGER_RADIUS && !crossedLandmarks.has(lm.index)) {
              crossedLandmarks.add(lm.index)
              const gesture = LANDMARK_GESTURE[lm.kind]
              if (gesture && synthApi?.[gesture]) synthApi[gesture]()
            }
          }
        }
      }

      renderer.render(scene, camera)
      animationId = requestAnimationFrame(frame)
    }
    animationId = requestAnimationFrame(frame)
    setReady(true)
  })

  return (
    <div class={styles.root}>
      <header class={styles.header}>
        <div class={styles.titleGroup}>
          <span class={styles.label}>Terrain Flight · 3D Drama Arc</span>
          <span class={styles.subtitle}>Archived only (RUWT / ADR-002) · unsmoothed vertex heights</span>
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
                drama {currentDrama() ?? '—'} · idx {Math.round(flightIndex())}/{mesh().arc.length - 1}
              </span>
            </div>
          </Show>
          <Show when={!ready()}>
            <p class={styles.loading}>Loading real 3D renderer…</p>
          </Show>
        </div>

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

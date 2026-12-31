// Deep read-only GH runner inspection of BSD Arena 3D:
//   - https://arena.bzzoiro.com/embed/demo/8385/ (engine, inline JS, data schema, 2D/3D, settings, goal shot)
//   - https://arena.bzzoiro.com/docs/ (full embed docs & params)
//   - https://sports.bzzoiro.com/openapi.json (arena/ball/ws/position endpoints)
//   - https://sports.bzzoiro.com/addons/ (pricing / plan bundling)

import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

mkdirSync('outbox', { recursive: true })
mkdirSync('arena-3d-shots', { recursive: true })

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

function redactText(s) {
  return String(s || '').replace(/(token|api_?key|bearer)\s*[:=]\s*["']?[A-Za-z0-9._-]{20,}["']?/gi, '$1=<REDACTED>')
}

async function safeFetch(url, maxBytes = 3_000_000) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA },
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
    })
    const buf = await res.arrayBuffer()
    const truncated = buf.byteLength > maxBytes
    const text = new TextDecoder('utf-8', { fatal: false }).decode(truncated ? buf.slice(0, maxBytes) : buf)
    const headers = {}
    for (const k of ['content-type', 'content-security-policy', 'x-frame-options', 'access-control-allow-origin', 'cache-control']) {
      const v = res.headers.get(k)
      if (v) headers[k] = v
    }
    return { ok: res.ok, status: res.status, bytes: buf.byteLength, truncated, headers, text }
  } catch (e) {
    return { ok: false, error: String(e?.message || e) }
  }
}

function uniq(arr, limit = 40) {
  return [...new Set(arr)].slice(0, limit)
}

function analyzeDemoHtml(html) {
  const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].map((m, i) => ({
    idx: i,
    attrs: m[1].trim(),
    inlineBytes: m[2].length,
    head: redactText(m[2].trim().slice(0, 500)),
  }))
  const inlineJs = scripts.map(s => s.attrs.includes('src=') ? '' : '').join('')
  const rawInline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).join('\n')
  const extScripts = [...html.matchAll(/<script[^>]*\bsrc=["']([^"']+)["']/gi)].map(m => m[1])
  const extLinks = [...html.matchAll(/<link[^>]*\bhref=["']([^"']+)["']/gi)].map(m => m[1])

  const checks = {
    threejs: /THREE\.|WebGLRenderer|three(?:\.module)?(?:\.min)?\.js|esm\.sh\/three|unpkg\.com\/three|cdn\.jsdelivr\.net\/npm\/three/i,
    babylonjs: /BABYLON\.|babylonjs/i,
    webgpu: /navigator\.gpu|GPUDevice|WebGPURenderer/i,
    webgl2: /getContext\s*\(\s*["']webgl2["']/i,
    webgl1: /getContext\s*\(\s*["']webgl["']/i,
    gltf: /GLTFLoader|\.glb\b|\.gltf\b/i,
    instanced: /InstancedMesh|drawArraysInstanced/i,
    skinned: /SkinnedMesh|Bone\b/i,
    bloom_fx: /EffectComposer|UnrealBloom|BloomPass|ACESFilmicToneMapping|toneMapping/i,
    shadows: /shadowMap|PCFSoftShadowMap|castShadow/i,
    orbit: /OrbitControls|orbit/i,
    audio: /AudioContext|webkitAudioContext|Howl/i,
    postMessage: /postMessage/i,
    localStorage: /localStorage/i,
    websocket: /new\s+WebSocket|wss?:\/\//i,
    interpolation: /lerp|slerp|bezier|spline|catmull|quadratic|cubic|smoothstep/i,
    pressure_map: /pressure|heatmap|territory/i,
    celebration: /celebrat|confetti|firework|pyro|shockwave|ripple/i,
    board_ads: /led|adboard|pitchside|board/i,
    camera_modes: /fixed.?cam|centre.?cam|center.?cam|broadcast|tactical|followBall/i,
    players_3d: /player|marker|disc|jersey|avatar|pawn|capsule|silhouette|shirt/i,
    xg: /\bxG\b|expected.?goal/i,
    replay_data: /events|incidents|sequence|ball_pos|frames|timeline/i,
  }
  const signals = {}
  for (const [k, re] of Object.entries(checks)) {
    const m = rawInline.match(re)
    if (m) signals[k] = m[0].slice(0, 80)
  }

  // Extract concrete URLs, endpoints, WS URLs, pitch dimensions, event types
  const urls = uniq(rawInline.match(/https?:\/\/[^\s"'`<>\\)]+/gi) || [], 40)
  const wsUrls = uniq(rawInline.match(/wss?:\/\/[^\s"'`<>\\)]+/gi) || [], 20)
  const apiPaths = uniq(rawInline.match(/\/(?:api|embed|ws|static)\/[A-Za-z0-9_./{}-]{2,80}/g) || [], 30)
  const pitchConsts = uniq((rawInline.match(/(?:PITCH|FIELD|GOAL|PENALTY)[A-Z0-9_]*\s*=\s*[0-9.]+/g) || []), 40)
  const eventTypes = uniq((rawInline.match(/type\s*===?\s*["'][a-zA-Z0-9_-]{2,24}["']/g) || []), 40)
  const dataSnippets = []
  for (const kw of ['ball_pos', 'PITCH_', 'WS_', 'GOAL', 'PASS', 'SHOT', 'postMessage', 'pressure', 'camera', 'celebrat', 'THREE.', 'WebGLRenderer', 'new WebSocket', 'eventData', 'replay', 'sequence', 'x:', 'pos:']) {
    const idx = rawInline.indexOf(kw)
    if (idx !== -1) {
      dataSnippets.push({ kw, snippet: redactText(rawInline.slice(Math.max(0, idx - 60), Math.min(rawInline.length, idx + 200)).replace(/\s+/g, ' ').trim()) })
    }
  }
  // Extract sample of any embedded JSON event object (if present)
  const sampleEventMatch = rawInline.match(/\{"(?:id|t|m|min|minute|type|ev|event)"\s*:\s*[^}]{20,500}\}/)
  const sampleEvents = rawInline.match(/\[\s*\{[^{}]{15,400}\}\s*,\s*\{[^{}]{15,400}\}/)?.[0]?.slice(0, 900) || null

  // Count distinct HTML/SVG/CSS clues
  const cssBytes = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].reduce((a, m) => a + m[1].length, 0)
  const jsTotalBytes = rawInline.length

  return {
    extScripts,
    extLinks,
    scriptSummary: scripts.map(s => ({ idx: s.idx, attrs: s.attrs.slice(0, 120), inlineBytes: s.inlineBytes })),
    cssBytes,
    jsTotalBytes,
    signals,
    urls,
    wsUrls,
    apiPaths,
    pitchConsts,
    eventTypes,
    dataSnippets,
    sampleEventMatch: sampleEventMatch ? redactText(sampleEventMatch[0]) : null,
    sampleEvents: sampleEvents ? redactText(sampleEvents) : null,
    scriptHeads: scripts.filter(s => s.inlineBytes > 200).slice(0, 6),
  }
}

async function main() {
  const out = {
    probed_at: new Date().toISOString(),
    demo_http: null,
    demo_analysis: null,
    docs_text: null,
    addons_text: null,
    openapi_summary: null,
    browser_demo: {
      requests: [],
      websockets: [],
      threeVersion: null,
      settingsText: null,
      mode2dState: null,
      goalShotText: null,
      consoleErrors: [],
      pageErrors: [],
    },
  }

  // 1. Fetch demo HTML directly for full static inspection
  const demoHttp = await safeFetch('https://arena.bzzoiro.com/embed/demo/8385/', 3_000_000)
  out.demo_http = { ok: demoHttp.ok, status: demoHttp.status, bytes: demoHttp.bytes, truncated: demoHttp.truncated, headers: demoHttp.headers }
  if (demoHttp.ok && demoHttp.text) {
    out.demo_analysis = analyzeDemoHtml(demoHttp.text)
  }
  console.log('Demo HTML:', demoHttp.status, demoHttp.bytes, 'bytes | jsTotal:', out.demo_analysis?.jsTotalBytes)

  // 2. Fetch Arena docs HTML
  const docsHttp = await safeFetch('https://arena.bzzoiro.com/docs/', 500_000)
  if (docsHttp.ok && docsHttp.text) {
    out.docs_text = redactText(docsHttp.text.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 12000))
  }
  console.log('Docs HTML:', docsHttp.status, docsHttp.bytes, 'bytes')

  // 3. Fetch BSD addons page to see plan pricing / WebSocket plan details
  const addonsHttp = await safeFetch('https://sports.bzzoiro.com/addons/', 500_000)
  if (addonsHttp.ok && addonsHttp.text) {
    out.addons_text = redactText(addonsHttp.text.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 6000))
  }
  console.log('Addons HTML:', addonsHttp.status, addonsHttp.bytes, 'bytes')

  // 4. Parse full openapi.json (1.35 MB)
  const oaHttp = await safeFetch('https://sports.bzzoiro.com/openapi.json', 3_000_000)
  if (oaHttp.ok && oaHttp.text && !oaHttp.truncated) {
    try {
      const spec = JSON.parse(oaHttp.text)
      const paths = Object.keys(spec.paths || {})
      const relevant = paths.filter(p => /arena|3d|ball|pos|ws|socket|embed|stream|incident|shot|average|sequence|momentum|event.*live/i.test(p))
      out.openapi_summary = {
        title: spec.info?.title,
        version: spec.info?.version,
        totalPaths: paths.length,
        relevantPaths: relevant.map(p => {
          const ops = spec.paths[p] || {}
          const first = Object.values(ops)[0] || {}
          return { path: p, methods: Object.keys(ops), summary: first.summary || '', desc: String(first.description || '').slice(0, 220) }
        }),
      }
      console.log('OpenAPI paths:', paths.length, '| relevant:', relevant.length)
    } catch (e) {
      out.openapi_summary = { parseError: String(e) }
    }
  } else {
    out.openapi_summary = { status: oaHttp.status, bytes: oaHttp.bytes, truncated: oaHttp.truncated, error: oaHttp.error }
  }

  // 5. Headless Chromium deep interaction with demo/8385
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, userAgent: UA })
  const page = await context.newPage()
  page.on('console', m => { if (m.type() === 'error') out.browser_demo.consoleErrors.push(redactText(m.text().slice(0, 250))) })
  page.on('pageerror', e => out.browser_demo.pageErrors.push(redactText(String(e).slice(0, 250))))
  page.on('response', res => {
    const req = res.request()
    out.browser_demo.requests.push({ url: res.url().slice(0, 180), type: req.resourceType(), status: res.status(), ct: (res.headers()['content-type'] || '').split(';')[0] })
  })
  page.on('websocket', ws => {
    const rec = { url: ws.url(), received: [] }
    out.browser_demo.websockets.push(rec)
    ws.on('framereceived', f => { if (rec.received.length < 15) rec.received.push(String(f.payload).slice(0, 400)) })
  })

  try {
    // Capture docs screenshot
    await page.goto('https://arena.bzzoiro.com/docs/', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {})
    await page.waitForTimeout(1200)
    await page.screenshot({ path: 'arena-3d-shots/05_docs.png', fullPage: false })

    // Open demo directly & let match engine run
    await page.goto('https://arena.bzzoiro.com/embed/demo/8385/', { waitUntil: 'networkidle', timeout: 35000 }).catch(() => {})
    await page.waitForTimeout(6000)

    // Probe window globals / THREE / canvas / timeline markers
    const info = await page.evaluate(() => {
      const globals = Object.keys(window).filter(k => /THREE|ARENA|arena|BSD|MATCH|REPLAY|engine|scene|camera|renderer/i.test(k)).slice(0, 30)
      const btns = [...document.querySelectorAll('button')].map(b => ({ text: (b.textContent || '').trim(), title: b.title || '', cls: b.className || '', id: b.id || '' }))
      const extScripts = [...document.querySelectorAll('script[src]')].map(s => s.src)
      return {
        globals,
        threeRev: window.THREE?.REVISION || null,
        extScripts,
        btns,
      }
    })
    out.browser_demo.pageGlobals = info
    out.browser_demo.threeVersion = info.threeRev

    // Click gear settings button
    const gear = page.locator('button', { hasText: '⚙' }).first()
    if (await gear.count()) {
      await gear.click().catch(() => {})
      await page.waitForTimeout(700)
      out.browser_demo.settingsText = await page.evaluate(() => (document.body?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 2500))
      await page.screenshot({ path: 'arena-3d-shots/07_demo_settings.png', fullPage: false })
      await gear.click().catch(() => {})
      await page.waitForTimeout(300)
    }

    // Try jumping forward on the timeline (4x or clicking a marker at ~30% / 55%) to see a shot/goal!
    const fastBtn = page.locator('button', { hasText: '4×' }).first()
    if (await fastBtn.count()) await fastBtn.click().catch(() => {})
    // Look for range input or clickable timeline bar
    const scrubInfo = await page.evaluate(() => {
      const ranges = [...document.querySelectorAll('input[type="range"]')].map(r => ({ min: r.min, max: r.max, val: r.value, cls: r.className, id: r.id }))
      const divs = [...document.querySelectorAll('[class*="scrub"],[class*="timeline"],[class*="track"],[class*="bar"],[class*="marker"]')].slice(0, 20).map(d => {
        const r = d.getBoundingClientRect()
        return { tag: d.tagName, cls: d.className, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
      })
      return { ranges, divs }
    })
    out.browser_demo.scrubInfo = scrubInfo
    if (scrubInfo.divs.length) {
      // Find first green goal marker or wide timeline bar
      const wide = scrubInfo.divs.find(d => d.w > 600 && d.h >= 2 && d.h <= 40)
      if (wide) {
        // Click around 42% of timeline where mid-match action usually sits
        await page.mouse.click(wide.x + Math.round(wide.w * 0.42), wide.y + Math.round(wide.h / 2))
        await page.waitForTimeout(3500)
      }
    }
    await page.screenshot({ path: 'arena-3d-shots/08_demo_midgame.png', fullPage: false })

    // Click 2D button to inspect flat 2D mode
    const btn2d = page.locator('button', { hasText: /^2D$/ }).first()
    if (await btn2d.count()) {
      await btn2d.click().catch(() => {})
      await page.waitForTimeout(2000)
      out.browser_demo.mode2dText = await page.evaluate(() => (document.body?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 1500))
      await page.screenshot({ path: 'arena-3d-shots/06_demo_2d.png', fullPage: false })
    }
  } finally {
    await browser.close()
  }

  writeFileSync('outbox/bsd-arena-3d-deep.json', JSON.stringify(out, null, 2))
  console.log('Done! Wrote outbox/bsd-arena-3d-deep.json')
}

main().catch(e => {
  console.error('DEEP PROBE FAILED:', e)
  process.exit(1)
})

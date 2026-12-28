// Read-only GH runner probe to examine Bzzoiro Sports Data (BSD) Arena 3D
// (https://arena.bzzoiro.com) and its public API/docs references.
// Runs in GitHub Actions because this sandbox cannot reach *.bzzoiro.com.
// Outputs:
//   - outbox/bsd-arena-3d-probe.json (structured telemetry)
//   - outbox/bsd-arena-3d-report.md  (human-readable summary)
//   - arena-3d-shots/*.png           (uploaded as workflow artifact, not committed)

import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

mkdirSync('outbox', { recursive: true })
mkdirSync('arena-3d-shots', { recursive: true })

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const RELAY = 'https://field-relay-nba.jeffunglesbee.workers.dev'

function redactUrl(u) {
  try {
    const parsed = new URL(u)
    for (const k of ['token', 'key', 'api_key', 'apikey', 'auth', 'sig']) {
      if (parsed.searchParams.has(k)) parsed.searchParams.set(k, '<REDACTED>')
    }
    return parsed.toString()
  } catch {
    return String(u || '').replace(/(token|key|auth)=[^&\s"']+/gi, '$1=<REDACTED>')
  }
}

function redactText(s) {
  return String(s || '').replace(/(token|api_?key|bearer)\s*[:=]\s*["']?[A-Za-z0-9._-]{16,}["']?/gi, '$1=<REDACTED>')
}

async function safeFetch(url, maxBytes = 400_000) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'text/html,application/json,text/javascript,*/*;q=0.8' },
      redirect: 'follow',
      signal: AbortSignal.timeout(15000),
    })
    const headers = {}
    for (const k of ['content-type', 'content-security-policy', 'x-frame-options', 'access-control-allow-origin', 'server', 'cache-control', 'cf-ray', 'x-powered-by']) {
      const v = res.headers.get(k)
      if (v) headers[k] = v
    }
    const buf = await res.arrayBuffer()
    const truncated = buf.byteLength > maxBytes
    const text = new TextDecoder('utf-8', { fatal: false }).decode(truncated ? buf.slice(0, maxBytes) : buf)
    return { ok: res.ok, status: res.status, finalUrl: redactUrl(res.url), bytes: buf.byteLength, truncated, headers, text }
  } catch (e) {
    return { ok: false, error: String(e?.message || e) }
  }
}

const ENGINE_PATTERNS = {
  threejs: /THREE\.|WebGLRenderer|three(?:\.module)?\.min\.js|__THREE__|from\s*["']three["']/i,
  babylonjs: /BABYLON\.|babylonjs|Engine\s*\(\s*canvas/i,
  playcanvas: /pc\.Application|playcanvas/i,
  pixi: /PIXI\.|pixi\.js/i,
  webgpu: /navigator\.gpu|GPUDevice|WebGPURenderer/i,
  webgl2: /getContext\s*\(\s*["']webgl2["']|WEBGL2/i,
  canvas2d: /getContext\s*\(\s*["']2d["']/i,
  gltf: /GLTFLoader|\.glb\b|\.gltf\b/i,
  draco: /DRACOLoader|draco/i,
  skinned: /SkinnedMesh|skeleton|Bone\b/i,
  instanced: /InstancedMesh|drawArraysInstanced|drawElementsInstanced/i,
  postfx: /EffectComposer|UnrealBloom|BloomPass|ACESFilmicToneMapping|ToneMapping/i,
  orbit: /OrbitControls/i,
  shadow: /shadowMap|PCFSoftShadowMap|castShadow/i,
  stadium_crowd: /\b(crowd|stadium|stands|spectators|bleacher)\b/i,
  celebration: /\b(celebrat|confetti|pyro|flare|goal.?banner)\b/i,
  iframe_msg: /postMessage|frameElement|ancestorOrigins/i,
  domain_lock: /allowed.?domain|domain.?lock|whitelist|referrer|origin/i,
}

const DATA_PATTERNS = {
  ws_urls: /wss?:\/\/[^\s"'`<>\\)]+/gi,
  api_paths: /\/api\/v?\d*\/[A-Za-z0-9_./{}-]{2,80}/g,
  ws_paths: /\/ws\/[A-Za-z0-9_./{}-]{2,80}/g,
  bzz_urls: /https?:\/\/[a-z0-9.-]*bzzoiro\.com[^\s"'`<>\\)]*/gi,
  coord_keys: /\b(ball_pos(?:ition)?s?|pitch_[xy]|field_?[xy]|coord[XY]|pos_?[xy]|home_pos|away_pos|shotmap|average_positions|sequence|interpolat\w*|sample_?rate|telemetry|keyframes?)\b/gi,
  camera_modes: /\b(broadcast|tactical|behind.?goal|net.?cam|tv.?cam|orbit|drone|top.?down|bird.?s.?eye|follow.?ball|auto.?cam)\b/gi,
}

function uniq(arr, limit = 30) {
  return [...new Set(arr.map(x => redactUrl(x).slice(0, 160)))].slice(0, limit)
}

function scanBundle(text, url) {
  const engines = {}
  for (const [k, re] of Object.entries(ENGINE_PATTERNS)) {
    const m = text.match(re)
    if (m) engines[k] = m[0].slice(0, 80)
  }
  const data = {}
  for (const [k, re] of Object.entries(DATA_PATTERNS)) {
    const matches = text.match(re) || []
    if (matches.length) data[k] = uniq(matches, 25)
  }
  // Grab short snippets around key terms: arena, ball, websocket, 105, pitch, iframe
  const snippets = []
  for (const term of ['ball_pos', 'ballPosition', '105', 'wss://', 'postMessage', 'celebrat', 'pitchWidth', 'pitchLength', 'socket', 'replay', 'embed', 'token']) {
    const idx = text.toLowerCase().indexOf(term.toLowerCase())
    if (idx !== -1) {
      const start = Math.max(0, idx - 80)
      const end = Math.min(text.length, idx + 160)
      snippets.push({ term, snippet: redactText(text.slice(start, end).replace(/\s+/g, ' ').trim()) })
    }
  }
  return { url: redactUrl(url), size: text.length, engines, data, snippets: snippets.slice(0, 14) }
}

function extractLinks(html, base) {
  const out = []
  const re = /(?:href|src)=["']([^"'#]+)["']/gi
  let m
  while ((m = re.exec(html)) !== null) {
    try { out.push(redactUrl(new URL(m[1], base).toString())) } catch {}
  }
  return uniq(out, 80)
}

async function main() {
  const report = {
    probed_at: new Date().toISOString(),
    http: {},
    relay_bsd_contract: null,
    openapi_arena_matches: [],
    browser: {
      landing: null,
      demo: null,
      requests: [],
      websockets: [],
      console: [],
      pageErrors: [],
      canvases: [],
      iframes: [],
      webglInfo: null,
    },
    bundles: [],
  }

  // 1. Static HTTP checks
  console.log('=== 1. HTTP checks ===')
  const arenaHttp = await safeFetch('https://arena.bzzoiro.com/', 250_000)
  report.http.arena = {
    ok: arenaHttp.ok, status: arenaHttp.status, finalUrl: arenaHttp.finalUrl,
    bytes: arenaHttp.bytes, headers: arenaHttp.headers, error: arenaHttp.error,
    title: arenaHttp.text?.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() || null,
    links: arenaHttp.text ? extractLinks(arenaHttp.text, 'https://arena.bzzoiro.com/') : [],
    htmlHead: arenaHttp.text ? redactText(arenaHttp.text.slice(0, 4000)) : null,
  }
  console.log('arena.bzzoiro.com:', arenaHttp.status, arenaHttp.bytes, 'bytes', arenaHttp.headers?.['content-type'])

  const sportsHttp = await safeFetch('https://sports.bzzoiro.com/', 350_000)
  const sportsArenaSnips = []
  if (sportsHttp.text) {
    const re = /.{0,140}arena.{0,200}/gi
    let m
    while ((m = re.exec(sportsHttp.text)) !== null && sportsArenaSnips.length < 15) {
      sportsArenaSnips.push(redactText(m[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()))
    }
  }
  report.http.sports = {
    ok: sportsHttp.ok, status: sportsHttp.status, finalUrl: sportsHttp.finalUrl,
    bytes: sportsHttp.bytes, headers: sportsHttp.headers, error: sportsHttp.error,
    arenaMentions: sportsArenaSnips,
    arenaLinks: sportsHttp.text ? extractLinks(sportsHttp.text, 'https://sports.bzzoiro.com/').filter(l => /arena|3d|doc|openapi|ws|socket|embed/i.test(l)) : [],
  }
  console.log('sports.bzzoiro.com:', sportsHttp.status, 'arena mentions:', sportsArenaSnips.length)

  // Try public OpenAPI spec & docs pages
  for (const docUrl of [
    'https://sports.bzzoiro.com/openapi.json',
    'https://sports.bzzoiro.com/api/schema/',
    'https://sports.bzzoiro.com/docs/arena/',
    'https://arena.bzzoiro.com/docs/',
    'https://arena.bzzoiro.com/demo/',
  ]) {
    const r = await safeFetch(docUrl, 600_000)
    report.http[docUrl] = { ok: r.ok, status: r.status, bytes: r.bytes, contentType: r.headers?.['content-type'] || null, error: r.error || null }
    console.log('doc check:', docUrl, '->', r.status, r.bytes || '')
    if (r.ok && r.text && /json/i.test(r.headers?.['content-type'] || '')) {
      try {
        const spec = JSON.parse(r.text)
        const paths = Object.keys(spec.paths || {})
        for (const p of paths) {
          if (/arena|3d|ball|pos|ws|socket|embed|stream|live/i.test(p)) {
            report.openapi_arena_matches.push({ path: p, methods: Object.keys(spec.paths[p] || {}), summary: Object.values(spec.paths[p] || {})[0]?.summary || '' })
          }
        }
      } catch {}
    } else if (r.ok && r.text && /arena|demo/i.test(docUrl)) {
      report.http[docUrl].title = r.text.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() || null
      report.http[docUrl].textSample = redactText(r.text.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 2500))
    }
  }

  // Relay /bsd/contract for side-by-side comparison
  const relayContract = await safeFetch(`${RELAY}/bsd/contract`, 100_000)
  if (relayContract.ok && relayContract.text) {
    try { report.relay_bsd_contract = JSON.parse(relayContract.text) } catch { report.relay_bsd_contract = relayContract.text.slice(0, 2000) }
  } else {
    report.relay_bsd_contract = { status: relayContract.status, error: relayContract.error }
  }

  // 2. Headless Chromium inspection of arena.bzzoiro.com
  console.log('=== 2. Browser inspection ===')
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, userAgent: UA })
  const page = await context.newPage()

  const jsBodies = new Map()
  const wsRecords = []
  page.on('console', m => {
    if (report.browser.console.length < 60) report.browser.console.push({ type: m.type(), text: redactText(m.text().slice(0, 300)) })
  })
  page.on('pageerror', e => {
    if (report.browser.pageErrors.length < 30) report.browser.pageErrors.push(redactText(String(e).slice(0, 300)))
  })
  page.on('response', async res => {
    const req = res.request()
    const url = redactUrl(res.url())
    const ct = res.headers()['content-type'] || ''
    const len = parseInt(res.headers()['content-length'] || '0', 10) || 0
    if (report.browser.requests.length < 180) {
      report.browser.requests.push({ url, type: req.resourceType(), status: res.status(), contentType: ct.split(';')[0], size: len })
    }
    if ((req.resourceType() === 'script' || /javascript/i.test(ct)) && /bzzoiro\.com/i.test(url) && jsBodies.size < 18) {
      try {
        const body = await res.text()
        if (body && body.length > 100 && !jsBodies.has(url)) jsBodies.set(url, body.slice(0, 1_500_000))
      } catch {}
    }
  })
  page.on('websocket', ws => {
    const rec = { url: redactUrl(ws.url()), sent: [], received: [], totalReceived: 0, closed: false }
    wsRecords.push(rec)
    ws.on('framesent', f => {
      if (rec.sent.length < 10) rec.sent.push(redactText(String(f.payload).slice(0, 400)))
    })
    ws.on('framereceived', f => {
      rec.totalReceived++
      if (rec.received.length < 20) rec.received.push({ at: new Date().toISOString(), len: String(f.payload).length, payload: redactText(String(f.payload).slice(0, 600)) })
    })
    ws.on('close', () => { rec.closed = true })
  })

  try {
    await page.goto('https://arena.bzzoiro.com/', { waitUntil: 'networkidle', timeout: 35000 }).catch(() => {})
    await page.waitForTimeout(4000)
    await page.screenshot({ path: 'arena-3d-shots/01_landing.png', fullPage: false })

    const inspectPage = async () => page.evaluate(() => {
      const canvases = [...document.querySelectorAll('canvas')].map(c => {
        const r = c.getBoundingClientRect()
        return { w: c.width, h: c.height, cssW: Math.round(r.width), cssH: Math.round(r.height), id: c.id, cls: c.className }
      })
      const iframes = [...document.querySelectorAll('iframe')].map(f => ({
        src: f.src, title: f.title, w: Math.round(f.getBoundingClientRect().width), h: Math.round(f.getBoundingClientRect().height),
      }))
      const links = [...document.querySelectorAll('a,button')].map(el => ({
        tag: el.tagName, text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80), href: el.getAttribute('href') || '',
      })).filter(x => x.text || x.href).slice(0, 60)
      let webglInfo = null
      for (const c of document.querySelectorAll('canvas')) {
        try {
          const gl = c.getContext('webgl2') || c.getContext('webgl')
          if (gl) {
            const dbg = gl.getExtension('WEBGL_debug_renderer_info')
            webglInfo = {
              version: gl.getParameter(gl.VERSION),
              vendor: dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
              renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
            }
            break
          }
        } catch {}
      }
      return {
        url: location.href,
        title: document.title,
        text: (document.body?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 7000),
        canvases,
        iframes,
        links,
        webglInfo,
      }
    })

    const landing = await inspectPage()
    report.browser.landing = { url: redactUrl(landing.url), title: landing.title, text: redactText(landing.text), links: landing.links }
    report.browser.canvases = landing.canvases
    report.browser.iframes = landing.iframes.map(f => ({ ...f, src: redactUrl(f.src) }))
    report.browser.webglInfo = landing.webglInfo
    console.log('Landing title:', landing.title, '| canvases:', landing.canvases.length, '| iframes:', landing.iframes.length, '| WS:', wsRecords.length)

    // Scroll down to capture any feature / pricing / embed / docs section
    await page.evaluate(() => window.scrollTo(0, 900))
    await page.waitForTimeout(1500)
    await page.screenshot({ path: 'arena-3d-shots/02_scrolled.png', fullPage: false })

    // Try navigating to an embedded iframe URL or clicking a public Demo / Watch / Try button
    const demoIframe = landing.iframes.find(f => f.src && /^https?:/.test(f.src))
    const demoLink = landing.links.find(l => l.href && /demo|preview|watch|live|replay|embed|match/i.test(l.href + ' ' + l.text) && !/login|sign.?in|register|checkout|stripe|billing/i.test(l.href + ' ' + l.text))
    const demoTarget = demoIframe?.src || (demoLink ? new URL(demoLink.href, 'https://arena.bzzoiro.com/').toString() : null)
    console.log('Demo target candidate:', demoTarget ? redactUrl(demoTarget) : '(none)')

    if (demoTarget && /^https?:\/\/[a-z0-9.-]*bzzoiro\.com/i.test(demoTarget)) {
      await page.goto(demoTarget, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {})
      await page.waitForTimeout(10000)
      const demoInfo = await inspectPage()
      report.browser.demo = {
        target: redactUrl(demoTarget),
        url: redactUrl(demoInfo.url),
        title: demoInfo.title,
        text: redactText(demoInfo.text.slice(0, 4000)),
        canvases: demoInfo.canvases,
        webglInfo: demoInfo.webglInfo,
      }
      await page.screenshot({ path: 'arena-3d-shots/03_demo.png', fullPage: false })
      console.log('Demo rendered:', demoInfo.title, '| canvases:', demoInfo.canvases.length, '| WS total:', wsRecords.length)
    }

    // Also inspect sports.bzzoiro.com briefly to see how Arena 3D is marketed/linked
    await page.goto('https://sports.bzzoiro.com/', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {})
    await page.waitForTimeout(3000)
    const sportsBrowser = await page.evaluate(() => ({
      title: document.title,
      arenaLinks: [...document.querySelectorAll('a')].filter(a => /arena|3d|demo/i.test((a.textContent || '') + ' ' + (a.href || ''))).map(a => ({ text: (a.textContent || '').trim().slice(0, 80), href: a.href })).slice(0, 20),
      arenaText: ((document.body?.innerText || '').match(/.{0,180}arena.{0,240}/gi) || []).slice(0, 10),
    }))
    report.browser.sportsPage = sportsBrowser
    await page.screenshot({ path: 'arena-3d-shots/04_sports_home.png', fullPage: false })
  } finally {
    await browser.close()
  }

  report.browser.websockets = wsRecords

  // 3. Scan captured public JS bundles for engine & data shape clues
  console.log('=== 3. Scanning', jsBodies.size, 'JS bundles ===')
  for (const [url, body] of jsBodies.entries()) {
    report.bundles.push(scanBundle(body, url))
  }

  // Write JSON & Markdown reports
  writeFileSync('outbox/bsd-arena-3d-probe.json', JSON.stringify(report, null, 2))

  const md = [
    '# BSD Arena 3D Probe Report',
    '',
    `- **Probed at:** ${report.probed_at}`,
    `- **arena.bzzoiro.com:** HTTP ${report.http.arena.status ?? 'ERR'} (${report.http.arena.bytes ?? 0} bytes) — title: \`${report.http.arena.title || 'n/a'}\``,
    `- **sports.bzzoiro.com:** HTTP ${report.http.sports.status ?? 'ERR'} (${report.http.sports.arenaMentions?.length ?? 0} Arena mentions)`,
    `- **Canvases on landing:** ${report.browser.canvases.length} | **Iframes:** ${report.browser.iframes.length} | **WebSockets observed:** ${report.browser.websockets.length}`,
    `- **WebGL:** ${report.browser.webglInfo ? JSON.stringify(report.browser.webglInfo) : 'none detected'}`,
    `- **JS bundles scanned:** ${report.bundles.length}`,
    `- **Console errors / page errors:** ${report.browser.console.filter(c => c.type === 'error').length} / ${report.browser.pageErrors.length}`,
    '',
    '## Response Headers (`arena.bzzoiro.com`)',
    '```json',
    JSON.stringify(report.http.arena.headers || {}, null, 2),
    '```',
    '',
    '## Landing Page Text (excerpt)',
    '> ' + (report.browser.landing?.text || '(empty)').slice(0, 2000),
    '',
    '## Engine & Data Signals in JS Bundles',
    ...report.bundles.map(b => [
      `### \`${b.url}\` (${b.size} bytes)`,
      `- **Engines:** \`${JSON.stringify(b.engines)}\``,
      `- **Data:** \`${JSON.stringify(b.data)}\``,
    ].join('\n')),
    '',
    '## WebSocket Connections',
    '```json',
    JSON.stringify(report.browser.websockets.map(w => ({ url: w.url, sent: w.sent.length, totalReceived: w.totalReceived, sample: w.received.slice(0, 3) })), null, 2),
    '```',
    '',
    '## OpenAPI Arena / Ball / WS Paths',
    '```json',
    JSON.stringify(report.openapi_arena_matches.slice(0, 40), null, 2),
    '```',
    '',
    '## Relay `/bsd/contract` Snapshot',
    '```json',
    JSON.stringify(report.relay_bsd_contract, null, 2).slice(0, 3500),
    '```',
  ]
  writeFileSync('outbox/bsd-arena-3d-report.md', md.join('\n'))
  console.log('Done. Wrote outbox/bsd-arena-3d-probe.json and outbox/bsd-arena-3d-report.md')
}

main().catch(e => {
  console.error('PROBE FAILED:', e)
  process.exit(1)
})

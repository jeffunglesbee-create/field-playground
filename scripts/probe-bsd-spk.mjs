// Read-only GH runner probe of BSD Sports Pack (SPK) tracking & coordinate
// surface across all 7 add-on sports (tennis, padel, cs2, darts, hockey,
// basketball, horse racing) — plus real tennis sample via field-relay-nba's
// existing /bsd/tennis/* proxy (zero changes to field-relay-nba, zero secrets).
//
// Outputs:
//   - outbox/bsd-spk-probe.json
//   - outbox/bsd-spk-report.md

import { mkdirSync, writeFileSync } from 'node:fs'

mkdirSync('outbox', { recursive: true })

const UA = 'field-playground-spk-probe/1.0'
const RELAY = 'https://field-relay-nba.jeffunglesbee.workers.dev'

const COORD_RE = /(coord|shot|pitch|rink|court|pos(?:ition)?|_x\b|_y\b|x_coord|y_coord|ball|puck|rally|point.?by.?point|pbp|play.?by.?play|incident|sequence|track|heatmap|zone|map|trajectory|momentum|timeline|ws|socket|stream|frame|arena|3d|telemetry|velocity|speed|distance|angle|serve|location|sector|round|kill|death|bomb|dart|leg|checkout|horse|jockey|furlong|sectional)/i

async function fetchJson(url, maxBytes = 4_000_000) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(20000) })
    const buf = await res.arrayBuffer()
    const text = new TextDecoder('utf-8').decode(buf.slice(0, maxBytes))
    if (!res.ok) return { ok: false, status: res.status, bytes: buf.byteLength, preview: text.slice(0, 300) }
    try {
      return { ok: true, status: res.status, bytes: buf.byteLength, truncated: buf.byteLength > maxBytes, data: JSON.parse(text) }
    } catch (e) {
      return { ok: false, status: res.status, bytes: buf.byteLength, error: 'JSON parse: ' + e.message }
    }
  } catch (e) {
    return { ok: false, error: String(e?.message || e) }
  }
}

async function fetchText(url, maxBytes = 400_000) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) })
    const buf = await res.arrayBuffer()
    const text = new TextDecoder('utf-8').decode(buf.slice(0, maxBytes))
    return { ok: res.ok, status: res.status, bytes: buf.byteLength, text }
  } catch (e) {
    return { ok: false, error: String(e?.message || e) }
  }
}

function sportOfPath(p) {
  const m = p.match(/^\/([a-z0-9-]+)\/api\//i)
  if (m) return m[1].toLowerCase()
  if (p.startsWith('/api/v2/')) return 'football'
  if (p.startsWith('/api/')) return 'football_v1'
  return 'other'
}

function scanSchemaProps(obj, pathPrefix = '', out = [], depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 5) return out
  if (obj.properties && typeof obj.properties === 'object') {
    for (const [k, v] of Object.entries(obj.properties)) {
      const full = pathPrefix ? `${pathPrefix}.${k}` : k
      const desc = typeof v?.description === 'string' ? v.description.slice(0, 120) : ''
      if (COORD_RE.test(k) || COORD_RE.test(desc)) {
        out.push({ prop: full, type: v?.type || v?.$ref?.split('/').pop() || 'any', desc })
      }
      scanSchemaProps(v, full, out, depth + 1)
    }
  }
  if (obj.items) scanSchemaProps(obj.items, pathPrefix + '[]', out, depth + 1)
  return out
}

function collectKeyPaths(obj, prefix = '', out = new Set(), depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 4) return out
  if (Array.isArray(obj)) {
    if (obj.length) collectKeyPaths(obj[0], prefix + '[]', out, depth + 1)
    return out
  }
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k
    out.add(full)
    if (v && typeof v === 'object') collectKeyPaths(v, full, out, depth + 1)
  }
  return out
}

async function main() {
  const report = {
    probed_at: new Date().toISOString(),
    openapi: null,
    coverage: null,
    docs_checks: {},
    relay_tennis_live: null,
    relay_tennis_sample_detail: null,
    relay_tennis_by_date: null,
  }

  // 1. Full public OpenAPI spec analysis across ALL sports
  console.log('=== 1. Fetching openapi.json ===')
  const oa = await fetchJson('https://sports.bzzoiro.com/openapi.json', 5_000_000)
  if (oa.ok && oa.data && !oa.truncated) {
    const spec = oa.data
    const paths = spec.paths || {}
    const schemas = spec.components?.schemas || {}
    const bySport = {}

    for (const [p, ops] of Object.entries(paths)) {
      const sp = sportOfPath(p)
      if (!bySport[sp]) bySport[sp] = { pathCount: 0, paths: [], trackingPaths: [] }
      bySport[sp].pathCount++
      const firstOp = Object.values(ops || {})[0] || {}
      const entry = {
        path: p,
        methods: Object.keys(ops || {}),
        summary: firstOp.summary || '',
        desc: String(firstOp.description || '').replace(/\s+/g, ' ').slice(0, 200),
      }
      bySport[sp].paths.push(entry)
      if (COORD_RE.test(p) || COORD_RE.test(entry.summary) || COORD_RE.test(entry.desc)) {
        bySport[sp].trackingPaths.push(entry)
      }
    }

    // Scan every non-football schema (and check for coordinate/tracking props)
    const schemaHits = {}
    for (const [name, s] of Object.entries(schemas)) {
      const isNonFb = /(tennis|padel|cs2|esport|dart|hockey|nhl|basket|nba|horse|racing|race|rink|court)/i.test(name)
      if (!isNonFb) continue
      const props = scanSchemaProps(s)
      if (props.length) schemaHits[name] = props.slice(0, 40)
    }

    // Also capture ALL schema names grouped loosely by sport
    const nonFbSchemaNames = Object.keys(schemas).filter(n => /(tennis|padel|cs2|esport|dart|hockey|nhl|basket|nba|horse|racing|race)/i.test(n)).sort()

    // Check top-level description / websocket notes in OpenAPI
    const infoDesc = String(spec.info?.description || '').slice(0, 4000)

    report.openapi = {
      title: spec.info?.title,
      version: spec.info?.version,
      totalPaths: Object.keys(paths).length,
      totalSchemas: Object.keys(schemas).length,
      bytes: oa.bytes,
      infoDesc,
      sports: bySport,
      nonFbSchemaNames,
      schemaTrackingHits: schemaHits,
    }
    console.log('OpenAPI:', Object.keys(paths).length, 'paths,', Object.keys(schemas).length, 'schemas')
    for (const [sp, info] of Object.entries(bySport)) {
      console.log(`  ${sp}: ${info.pathCount} paths (${info.trackingPaths.length} tracking/coord hits)`)
    }
  } else {
    report.openapi = oa
    console.log('OpenAPI failed:', oa.status || oa.error)
  }

  // 2. Public /api/v2/coverage/
  console.log('=== 2. Fetching /api/v2/coverage/ ===')
  const cov = await fetchJson('https://sports.bzzoiro.com/api/v2/coverage/', 500_000)
  report.coverage = cov.ok ? cov.data : { status: cov.status, error: cov.error, preview: cov.preview }
  console.log('Coverage:', cov.status || cov.error)

  // 3. Check public docs pages for each SPK sport for websocket / coordinate mentions
  console.log('=== 3. Checking SPK docs pages ===')
  for (const slug of ['tennis', 'padel', 'cs2', 'darts', 'hockey', 'basketball', 'horse-racing', 'racing', 'websocket', 'sports']) {
    const url = `https://sports.bzzoiro.com/docs/${slug}/`
    const r = await fetchText(url, 300_000)
    if (!r.ok) { report.docs_checks[slug] = { status: r.status || r.error }; continue }
    const plain = r.text.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    const hits = []
    for (const kw of ['websocket', 'coord', 'position', 'shot', 'play-by-play', 'point-by-point', 'arena', '3d', 'live', 'cadence', 'pitch', 'court', 'rink', 'radar', 'tracking', 'event']) {
      const m = plain.match(new RegExp(`.{0,90}\\b${kw}\\w*.{0,140}`, 'i'))
      if (m) hits.push({ kw, snippet: m[0] })
    }
    report.docs_checks[slug] = { status: r.status, bytes: r.bytes, hitCount: hits.length, hits: hits.slice(0, 12), head: plain.slice(0, 1200) }
    console.log(`  docs/${slug}: ${r.status} (${hits.length} kw hits)`)
  }

  // 4. Real live/recent Tennis SPK payload via field-relay-nba's EXISTING read-only routes
  console.log('=== 4. Probing relay /bsd/tennis/* ===')
  const today = new Date().toISOString().slice(0, 10)
  const tLive = await fetchJson(`${RELAY}/bsd/tennis/matches/live`, 500_000)
  let matchId = null
  if (tLive.ok && tLive.data) {
    const arr = Array.isArray(tLive.data) ? tLive.data : (tLive.data.results || tLive.data.matches || [])
    matchId = arr[0]?.id || null
    report.relay_tennis_live = {
      status: tLive.status, count: arr.length,
      topKeys: Object.keys(tLive.data),
      sampleKeys: arr[0] ? [...collectKeyPaths(arr[0])].sort().slice(0, 80) : [],
      sample: arr[0] || null,
    }
  } else {
    report.relay_tennis_live = { status: tLive.status, error: tLive.error, preview: tLive.preview }
  }

  const tDate = await fetchJson(`${RELAY}/bsd/tennis/matches/by-date?date=${today}`, 500_000)
  if (tDate.ok && tDate.data) {
    const arr = Array.isArray(tDate.data) ? tDate.data : (tDate.data.results || tDate.data.matches || [])
    if (!matchId && arr[0]?.id) matchId = arr[0].id
    report.relay_tennis_by_date = {
      date: today, status: tDate.status, count: arr.length,
      sampleKeys: arr[0] ? [...collectKeyPaths(arr[0])].sort().slice(0, 80) : [],
      sample: arr[0] || null,
    }
  } else {
    report.relay_tennis_by_date = { date: today, status: tDate.status, error: tDate.error, preview: tDate.preview }
  }

  if (matchId) {
    const tDet = await fetchJson(`${RELAY}/bsd/tennis/matches/${matchId}`, 500_000)
    if (tDet.ok && tDet.data) {
      report.relay_tennis_sample_detail = {
        id: matchId, status: tDet.status,
        allKeyPaths: [...collectKeyPaths(tDet.data)].sort().slice(0, 120),
        sampleJson: JSON.stringify(tDet.data).slice(0, 3500),
      }
    } else {
      report.relay_tennis_sample_detail = { id: matchId, status: tDet.status, error: tDet.error }
    }
  }

  // Write JSON & Markdown summary
  writeFileSync('outbox/bsd-spk-probe.json', JSON.stringify(report, null, 2))

  const md = [
    '# BSD Sports Pack (SPK) Tracking & Coordinate Probe',
    '',
    `- **Probed at:** ${report.probed_at}`,
    `- **OpenAPI:** ${report.openapi?.totalPaths ?? 'ERR'} total paths, ${report.openapi?.totalSchemas ?? 'ERR'} schemas`,
    '',
    '## Paths by Sport (from `sports.bzzoiro.com/openapi.json`)',
    '| Sport | Paths | Tracking/Coord/PBP Hits | Paths |',
    '|---|---:|---:|---|',
    ...Object.entries(report.openapi?.sports || {}).sort().map(([sp, info]) =>
      `| \`${sp}\` | ${info.pathCount} | ${info.trackingPaths.length} | ${info.trackingPaths.map(t => `\`${t.path}\``).slice(0, 8).join(', ') || '—'} |`
    ),
    '',
    '## Non-Football Path Inventory',
    ...Object.entries(report.openapi?.sports || {})
      .filter(([sp]) => !sp.startsWith('football'))
      .sort()
      .map(([sp, info]) => [
        `### \`${sp}\` (${info.pathCount} paths)`,
        ...info.paths.map(p => `- \`${p.methods.join(',').toUpperCase()} ${p.path}\` — ${p.summary}`),
        '',
      ].join('\n')),
    '## Non-Football Schema Tracking/Coord Property Hits',
    '```json',
    JSON.stringify(report.openapi?.schemaTrackingHits || {}, null, 2).slice(0, 8000),
    '```',
    '',
    '## Relay Tennis Live Sample (`/bsd/tennis/*`)',
    '```json',
    JSON.stringify({ live: report.relay_tennis_live, by_date_count: report.relay_tennis_by_date?.count, detail_keys: report.relay_tennis_sample_detail?.allKeyPaths }, null, 2).slice(0, 5000),
    '```',
  ]
  writeFileSync('outbox/bsd-spk-report.md', md.join('\n'))
  console.log('Done! Wrote outbox/bsd-spk-probe.json and outbox/bsd-spk-report.md')
}

main().catch(e => {
  console.error('SPK PROBE FAILED:', e)
  process.exit(1)
})

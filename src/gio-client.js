export const DEFAULT_GIO_API_BASE = import.meta.env?.VITE_GIO_API_BASE || 'https://field-relay-nba.jeffunglesbee.workers.dev'


export async function fetchGioSlate({ sport, date, baseUrl = DEFAULT_GIO_API_BASE, fetchImpl = fetch }) {
  if (!sport || !/^\\d{4}-\\d{2}-\\d{2}$/.test(date || '')) throw new Error('Enter sport and date (YYYY-MM-DD).')
  const url = new URL(String(baseUrl).replace(/\\/+$/, '') + '/v2/games')
  url.searchParams.set('sport', sport)
  url.searchParams.set('date', date)
  const response = await fetchImpl(url.toString(), { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(12000) })
  const raw = await response.text()
  let payload
  try { payload = JSON.parse(raw) } catch { throw new Error(`Slate request returned non-JSON content (HTTP ${response.status}).`) }
  if (!response.ok) throw new Error(`Slate request failed: ${payload?.error || `HTTP ${response.status}`}`)
  if (!Array.isArray(payload?.games)) throw new Error('Relay slate response has no games array.')
  return { games: payload.games, requestUrl: url.toString(), receivedAt: new Date().toISOString(), httpStatus: response.status }
}

export function validateGioV1(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('GIO response is not a JSON object')
  if (value.schema !== 'field.gio.v1') throw new Error(`Unsupported GIO schema: ${value.schema ?? 'missing'}`)
  for (const key of ['id','sport','league','state']) {
    if (typeof value[key] !== 'string' || !value[key]) throw new Error(`GIO response is missing required field: ${key}`)
  }
  for (const key of ['away','home']) {
    if (!value.competitors?.[key] || typeof value.competitors[key] !== 'object') throw new Error(`GIO response is missing competitors.${key}`)
  }
  if (!value.provenance || typeof value.provenance !== 'object') throw new Error('GIO response is missing provenance')
  return value
}

export async function fetchGioV1({ sport, date, event, baseUrl = DEFAULT_GIO_API_BASE, fetchImpl = fetch }) {
  if (!sport || !/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !event) {
    throw new Error('Enter sport, date (YYYY-MM-DD), and event ID.')
  }
  const base = String(baseUrl).replace(/\/+$/, '')
  const url = new URL(base + '/v2/gio')
  url.searchParams.set('sport', sport)
  url.searchParams.set('date', date)
  url.searchParams.set('event', event)
  const response = await fetchImpl(url.toString(), { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(12000) })
  const raw = await response.text()
  let payload
  try { payload = JSON.parse(raw) } catch { throw new Error(`GIO returned non-JSON content (HTTP ${response.status}).`) }
  if (!response.ok) {
    const detail = payload?.error || payload?.message || `HTTP ${response.status}`
    throw new Error(`GIO request failed: ${detail}`)
  }
  return { data: validateGioV1(payload), requestUrl: url.toString(), receivedAt: new Date().toISOString(), httpStatus: response.status }
}

const read = (obj, path) => path.split('.').reduce((v, k) => v == null ? null : v[k], obj)
const display = value => value == null || value === '' ? null : typeof value === 'object' ? JSON.stringify(value) : String(value)

export function buildEvidenceLedger(gio, { requestUrl = null, receivedAt = null } = {}) {
  const rows = []
  const add = (label, path, group, value) => {
    const shown = display(value)
    if (shown == null) return
    const groupRecord = gio.provenance?.groups?.[group] || null
    const sourceState = groupRecord?.state || gio.provenance?.sources?.[group] || null
    rows.push({
      id: path,
      label,
      field: path,
      value: shown,
      evidenceType: 'observed_fact',
      source: groupRecord?.source || (group === 'identity' ? 'relay_identity' : sourceState ? group : 'GIO response'),
      sourceState,
      fetchedAt: groupRecord?.fetchedAt || receivedAt || gio.provenance?.assembledAt || null,
      requestUrl,
      assembledAt: gio.provenance?.assembledAt || null,
      confidence: 'source-reported; not independently corroborated',
    })
  }
  add('GIO identity', 'id', 'identity', gio.id)
  add('Sport', 'sport', 'identity', gio.sport)
  add('League', 'league', 'identity', gio.league)
  add('Game state', 'state', 'status', gio.state)
  add('Scheduled start', 'start', 'identity', gio.start)
  add('Away team', 'competitors.away.name', 'team', read(gio,'competitors.away.name'))
  add('Away score', 'competitors.away.score', 'scoreboard', read(gio,'competitors.away.score'))
  add('Home team', 'competitors.home.name', 'team', read(gio,'competitors.home.name'))
  add('Home score', 'competitors.home.score', 'scoreboard', read(gio,'competitors.home.score'))
  add('Venue', 'venue.name', 'venue', gio.venue?.name)
  add('Venue city', 'venue.city', 'venue', gio.venue?.city)
  add('Market details', 'market.details', 'market', gio.market?.details)
  add('Total line', 'market.overUnder', 'market', gio.market?.overUnder)
  add('Season series', 'context.seasonSeriesSummary', 'series', gio.context?.seasonSeriesSummary)
  add('Round', 'context.round', 'scoreboard', gio.context?.round)
  add('Competition note', 'context.note', 'scoreboard', gio.context?.note)
  for (const [i, leader] of (Array.isArray(gio.leaders) ? gio.leaders : []).entries()) {
    add(`Leader ${i+1} · ${leader.category || 'stat'}`, `leaders[${i}]`, 'leaders', leader)
  }
  return rows
}

export function buildEvidenceBrief(gio, ledger) {
  const away = gio.competitors?.away || {}
  const home = gio.competitors?.home || {}
  const score = away.score != null && home.score != null ? `${away.score}–${home.score}` : 'score not supplied'
  const evidence = ledger.map((r, i) => `${i+1}. ${r.label}: ${r.value} [${r.source || 'source not attributed'}; ${r.sourceState || 'state not supplied'}]`).join('\\n')
  return [
    'GIO ATLAS · SOURCE-BOUND GAME NOTE',
    '',
    `${away.name || 'Away'} at ${home.name || 'Home'} · ${gio.league} · ${gio.state} · ${score}`,
    `GIO ID: ${gio.id} · Assembled: ${gio.provenance?.assembledAt || 'not supplied'}`,
    '',
    'OBSERVED FACTS (not interpretation)',
    evidence || 'No non-null evidence fields were returned.',
    '',
    'INTERPRETATION STATUS',
    'No tactical, causal or cross-sport conclusion has been generated from this single-game record. A comparison requires a second identified record and an explicit, testable relationship.',
    '',
    'LIMITATIONS',
    'GIO is a factual aggregation. Source-reported values are not independently corroborated here. Null or absent fields are not evidence that an event did not occur.',
  ].join('\\n')
}

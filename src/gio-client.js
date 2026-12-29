export const DEFAULT_GIO_API_BASE = import.meta.env?.VITE_GIO_API_BASE || 'https://field-relay-nba.jeffunglesbee.workers.dev'


export async function fetchGioSlate({ sport, date, baseUrl = DEFAULT_GIO_API_BASE, fetchImpl = fetch }) {
  if (!sport || !/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw new Error('Enter sport and date (YYYY-MM-DD).')
  const url = new URL(String(baseUrl).replace(/\/+$/, '') + '/v2/games')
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


// Fetch FIELD's archive-backed editorial intelligence. The relay owns the
// analysis, alternatives, claim receipts and editorial shaping; ATLAS only
// validates and presents the returned contract.
export async function fetchGioJournalism({ sport, date, event, baseUrl = DEFAULT_GIO_API_BASE, fetchImpl = fetch }) {
  if (!sport || !/^\\d{4}-\\d{2}-\\d{2}$/.test(date || '') || !event) {
    throw new Error('Enter sport, date (YYYY-MM-DD), and event ID.')
  }
  const url = new URL(String(baseUrl).replace(/\\/+$/, '') + '/v2/gio/journalism')
  url.searchParams.set('sport', sport)
  url.searchParams.set('date', date)
  url.searchParams.set('event', event)
  const response = await fetchImpl(url.toString(), { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(12000) })
  const raw = await response.text()
  let payload
  try { payload = JSON.parse(raw) } catch { throw new Error(`GIO journalism returned non-JSON content (HTTP ${response.status}).`) }
  if (!response.ok) throw new Error(`GIO journalism request failed: ${payload?.error || payload?.message || `HTTP ${response.status}`}`)
  if (!payload || payload.schema !== 'field.gio.journalism.v1') throw new Error(`Unsupported GIO journalism schema: ${payload?.schema ?? 'missing'}`)
  if (!payload.brief || typeof payload.brief.text !== 'string' || !Array.isArray(payload.brief.clauses)) {
    throw new Error('GIO journalism response is missing its brief or claim clauses.')
  }
  return { data: payload, requestUrl: url.toString(), receivedAt: new Date().toISOString(), httpStatus: response.status }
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
      source: groupRecord?.source || (group === 'identity' ? 'relay_identity' : 'GIO response'),
      sourceState,
      fetchedAt: groupRecord?.fetchedAt || null,
      receivedAt: receivedAt || null,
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
  const evidence = ledger.map((r, i) => `${i+1}. ${r.label}: ${r.value} [${r.source || 'source not attributed'}; ${r.sourceState || 'state not supplied'}]`).join('\n')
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
  ].join('\n')
}

const normalizeEntityName = value => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ')
const numericLeaderValue = value => {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value !== 'string') return null
  const match = value.trim().match(/^(-?\d+(?:\.\d+)?)\s*(?:[A-Za-z%]*)$/)
  return match ? Number(match[1]) : null
}
const gameLabel = data => (data.competitors?.away?.name || 'Away') + ' at ' + (data.competitors?.home?.name || 'Home')

// Compare only measures with an explicit semantic basis. Scores/margins are
// comparable within the same sport and league; leader values additionally
// require the same player and category. Unknowns are never coerced to zero.
export function buildGioComparison(records) {
  const valid = (Array.isArray(records) ? records : []).filter(r => r?.data && r.data.schema === 'field.gio.v1')
  const pairs = []
  for (let i = 0; i < valid.length; i++) {
    for (let j = i + 1; j < valid.length; j++) {
      const left = valid[i].data
      const right = valid[j].data
      const sameCompetition = normalizeEntityName(left.sport) === normalizeEntityName(right.sport)
        && normalizeEntityName(left.league) === normalizeEntityName(right.league)
      const leftTeams = [left.competitors?.away?.name, left.competitors?.home?.name].filter(Boolean)
      const rightTeams = [right.competitors?.away?.name, right.competitors?.home?.name].filter(Boolean)
      const sharedTeams = leftTeams.filter(name => rightTeams.some(other => normalizeEntityName(name) === normalizeEntityName(other)))
      const metrics = []
      if (sameCompetition) {
        const scoreOf = side => typeof side?.score === 'number' && Number.isFinite(side.score) ? side.score : null
        const leftAway = scoreOf(left.competitors?.away)
        const leftHome = scoreOf(left.competitors?.home)
        const rightAway = scoreOf(right.competitors?.away)
        const rightHome = scoreOf(right.competitors?.home)
        if ([leftAway,leftHome,rightAway,rightHome].every(v => v !== null)) {
          const leftMargin = leftHome - leftAway
          const rightMargin = rightHome - rightAway
          metrics.push({ key:'home_score_margin', label:'Home-team score margin', left:leftMargin, right:rightMargin, delta:rightMargin-leftMargin, unit:'points', basis:'Same sport and league; home perspective for each game.' })
          metrics.push({ key:'combined_score', label:'Combined score', left:leftHome+leftAway, right:rightHome+rightAway, delta:(rightHome+rightAway)-(leftHome+leftAway), unit:'points', basis:'Same sport and league.' })
        }
        const leaders = data => Array.isArray(data.leaders) ? data.leaders : []
        for (const a of leaders(left)) {
          const av = numericLeaderValue(a?.displayValue)
          if (av === null || !a?.player || !a?.category) continue
          const match = leaders(right).find(b => normalizeEntityName(b?.player) === normalizeEntityName(a.player)
            && normalizeEntityName(b?.category) === normalizeEntityName(a.category))
          const bv = numericLeaderValue(match?.displayValue)
          if (bv === null) continue
          metrics.push({ key:'leader:'+normalizeEntityName(a.player)+':'+normalizeEntityName(a.category), label:a.player+' · '+a.category, left:av, right:bv, delta:bv-av, unit:'source display units', basis:'Same named player and leader category in the same sport and league.' })
        }
      }
      pairs.push({
        leftId:left.id, rightId:right.id, leftLabel:gameLabel(left), rightLabel:gameLabel(right),
        sport:left.sport, league:left.league, sameCompetition, sharedTeams, metrics,
        limitation:sameCompetition ? (metrics.length ? null : 'No identical, numeric measures were present in both records.') : 'Different sports or leagues: numeric score and leader comparisons are withheld.',
      })
    }
  }
  return { recordCount:valid.length, pairs, comparablePairCount:pairs.filter(p=>p.metrics.length>0).length }
}

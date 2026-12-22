// Records the deployed relay route's own reply into data/replay.json, which the page carries as its labelled Replay source.
// What it asserts before writing (a recording that fails any of these is not written): HTTP 200, JSON, under the 11,000-byte budget the route promises,
// the plays are distinct, oldest first, and the header names a game. It prints its denominators and the state of the game at record time.
// Usage: node scripts/record.mjs [--event 401873139] [--last 20] [--relay https://field-relay-nba.jeffunglesbee.workers.dev]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const event = arg('event', '401873139'), last = arg('last', '20'), relay = arg('relay', 'https://field-relay-nba.jeffunglesbee.workers.dev')
const route = `/nfl/live/plays?event=${event}&last=${last}`
const res = await fetch(relay + route), text = await res.text()
const fail = m => { console.error('NOT RECORDED: ' + m); process.exit(1) }
if (res.status !== 200) fail(`HTTP ${res.status} ${text.slice(0, 120)}`)
const bytes = new TextEncoder().encode(text).length
if (bytes >= 11000) fail(`${bytes} bytes, over the route's 11,000-byte budget`)
let body; try { body = JSON.parse(text) } catch (e) { fail('not JSON: ' + e.message) }
if (!Array.isArray(body.plays) || !body.plays.length) fail('no plays')
const ids = body.plays.map(p => p.id); if (new Set(ids).size !== ids.length) fail(`plays are not distinct (${new Set(ids).size} of ${ids.length})`)
if (body.plays.some((p, i) => i && p.seq <= body.plays[i - 1].seq)) fail('plays are not oldest first')
if (!body.away?.abbr || !body.home?.abbr) fail('the header names no teams')
const recordedAt = new Date().toISOString().replace(/\.\d+Z$/, 'Z')
const rec = { recordedAt: `${recordedAt} (${body.detail}; ${body.away.abbr} ${body.away.score}, ${body.home.abbr} ${body.home.score})`, route, source: `the deployed relay route ${relay}${route}, recorded by scripts/record.mjs`, event, bodies: [body] }
fs.writeFileSync(path.join(ROOT, 'data/replay.json'), JSON.stringify(rec))
console.log(`recorded ${body.plays.length} plays of ${playsDistinct(body)} distinct (feed holds ${body.playsInFeed}), ${bytes} bytes, game state ${body.state} "${body.detail}", servedAt ${body.servedAt}, header ${body.away.abbr} ${body.away.score} ${body.home.abbr} ${body.home.score}; first ${body.plays[0].seq} ${body.plays[0].type}, last ${body.plays.at(-1).seq} ${body.plays.at(-1).type}`)
function playsDistinct(b) { return new Set(b.plays.map(p => p.id)).size }

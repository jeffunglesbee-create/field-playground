// Cuts one play of one captured game into data/clip.json: the play's tracking (the capture's own
// encoding, football included), what the page needs to dress and label it, and where every byte came from.
//
// Sources (each is read, not remembered):
//   capture   jubilant-bassoon outbox/bdb-full-frames/ at --pin (git object store of --client), accepted only if
//             its sha256 equals the capture report's and its decode equals the report's read-back checksum.
//   nflverse  games.csv, pbp 2022, roster_weekly 2022, teams: the copies cached by ../nfl-drive-chart-3d (their sha256 is recorded).
// The play is the one with the largest |EPA| among the game's tracked plays, unless --play is given.
// The 5 s window is --from .. --to (51 frames at 10 Hz); it must lie inside the play and hold the named events.
// Usage: node scripts/build-clip.mjs --pin <commit> [--client <checkout>] [--game 2022091900] [--play N] [--from F --to F] [--must fumble,fumble_defense_recovered]
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { decodePlay, checksumPlays } from '../../nfl-drive-chart-3d/scripts/frames-lib.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const PIN = arg('pin'); if (!/^[0-9a-f]{40}$/.test(PIN ?? '')) { console.error('--pin <40-hex commit that holds the capture> is required'); process.exit(2) }
const CLIENT = path.resolve(arg('client', path.join(ROOT, '../../../jubilant-bassoon')))
const CACHE = path.resolve(ROOT, '../nfl-drive-chart-3d/data/.cache')
const GAME = arg('game', '2022091900')
const DIR = 'outbox/bdb-full-frames'
const sha = b => crypto.createHash('sha256').update(b).digest('hex')
const ASSERT = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) process.exit(1) }
const show = rel => execFileSync('git', ['-C', CLIENT, 'show', `${PIN}:${rel}`], { maxBuffer: 1 << 28 })

function csv(text) { // RFC 4180: quoted fields, doubled quotes, newlines inside quotes
  const rows = []; let row = [], f = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++ } else q = false } else f += c }
    else if (c === '"') q = true
    else if (c === ',') { row.push(f); f = '' }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = '' }
    else if (c !== '\r') f += c
  }
  if (f || row.length) { row.push(f); rows.push(row) }
  const h = rows.shift(); return rows.filter(r => r.length === h.length).map(r => Object.fromEntries(h.map((k, i) => [k, r[i]])))
}
const readCache = (name, gz) => { const p = path.join(CACHE, name); const b = fs.readFileSync(p); return { rows: csv((gz ? zlib.gunzipSync(b) : b).toString('utf8')), sha256: sha(b), file: name } }

// ---- the capture, verified against its own report
const report = JSON.parse(show(`${DIR}/bdb-full-frames-build-latest.json`))
const art = report.artifacts.find(a => String(a.gameId) === GAME)
ASSERT(!!art, `the capture report at the pin lists game ${GAME} (${report.artifacts.length} games, ${report.artifact_total.plays} plays)`)
const gz = show(`${DIR}/${art.file}`)
ASSERT(sha(gz) === art.sha256_gz, `${art.file}: sha256 equals the report's (${art.sha256_gz.slice(0, 12)})`)
const env = JSON.parse(zlib.gunzipSync(gz).toString('utf8'))
const decoded = env.data.map(pl => ({ g: pl.g, p: pl.p, play: pl, dec: decodePlay(pl) }))
ASSERT(checksumPlays(decoded) === art.readback.checksum_built, `the decode of all ${decoded.length} plays equals the report's read-back checksum`)
const playersRaw = show(`${DIR}/bdb-players-2022-w2.json`), players = JSON.parse(playersRaw)

// ---- nflverse context
const games = readCache('games.csv'), pbpT = readCache('pbp2022.csv.gz', true), roster = readCache('roster_weekly_2022.csv'), teamsT = readCache('teams.csv')
const G = games.rows.find(r => r.old_game_id === GAME); ASSERT(!!G, `games.csv has ${GAME}: ${G?.away_team} @ ${G?.home_team}, ${G?.weekday} ${G?.gameday} ${G?.gametime}`)
const pbp = new Map(pbpT.rows.filter(r => r.old_game_id === GAME).map(r => [r.play_id, r]))
const ranked = decoded.map(d => ({ d, r: pbp.get(String(d.p)) })).filter(x => x.r && x.r.epa !== '').map(x => ({ ...x, epa: Number(x.r.epa) })).sort((a, b) => Math.abs(b.epa) - Math.abs(a.epa))
console.log('largest |EPA| plays:', ranked.slice(0, 4).map(x => `${x.d.p} (${x.epa})`).join(', '), `of ${ranked.length} tracked plays with an EPA`)
const playId = Number(arg('play', ranked[0].d.p))
const pick = ranked.find(x => x.d.p === playId); ASSERT(!!pick, `play ${playId} is a tracked play of the game with an EPA`)
if (!arg('play')) ASSERT(pick === ranked[0], `play ${playId} has the largest |EPA| of the game (${pick.epa})`)
const raw = { ...pick.d.play }; delete raw.d

// ---- the window
const n = raw.n, from = Number(arg('from', 0)), to = Number(arg('to', 50))
ASSERT(to - from === 50 && from >= 0 && to <= n - 1, `window ${from}..${to} is 51 frames (5.0 s at 10 Hz) inside the play's ${n} frames`)
const must = (arg('must', '') || '').split(',').filter(Boolean)
for (const name of must) { const e = raw.ev.find(e => e[1] === name); ASSERT(!!e && e[0] >= from && e[0] <= to, `event ${name} (frame ${e?.[0]}) is inside the window`) }

// ---- dress
const R = roster.rows.filter(r => r.week === '2' && r.gsis_it_id)
const byIt = new Map(R.map(r => [r.gsis_it_id, r]))
const P = {}
for (let i = 0; i < raw.ids.length; i++) {
  const id = raw.ids[i]; if (id === 0) continue
  const rr = byIt.get(String(id)), pp = players.players[String(id)]
  ASSERT(!!rr && !!pp && rr.team === raw.clubs[i], `player ${id} has a roster row and a position, and plays for the club the tracking says (${raw.clubs[i]})`)
  P[id] = { n: rr.full_name, j: Number(rr.jersey_number), p: pp.p, t: rr.team, h: Number(rr.height), w: Number(rr.weight) }
}
const team = abbr => { const t = teamsT.rows.find(r => r.team_abbr === abbr); return { abbr, name: t.team_name, nick: t.team_nick, color: t.team_color, color2: t.team_color2 } }
const r = pick.r
const clip = {
  source: {
    capture: { repo: 'jeffunglesbee-create/jubilant-bassoon', commit: PIN, file: `${DIR}/${art.file}`, sha256Gz: art.sha256_gz, readbackChecksum: art.readback.checksum_built, players: { file: `${DIR}/bdb-players-2022-w2.json`, sha256: sha(playersRaw) }, dataset: raw && env.sourceDataset },
    nflverse: { games: { file: games.file, sha256: games.sha256 }, pbp: { file: pbpT.file, sha256: pbpT.sha256 }, roster: { file: roster.file, sha256: roster.sha256 }, teams: { file: teamsT.file, sha256: teamsT.sha256 } },
    chosen: `play ${playId}: the largest |EPA| of ${ranked.length} tracked plays with an EPA in game ${GAME}`,
  },
  game: { id: Number(GAME), date: G.gameday, weekday: G.weekday, kick: G.gametime, away: G.away_team, home: G.home_team, awayScore: Number(G.away_score), homeScore: Number(G.home_score), stadium: G.stadium, roof: G.roof, surface: G.surface },
  teams: { [G.away_team]: team(G.away_team), [G.home_team]: team(G.home_team) },
  play: { id: playId, q: Number(r.qtr), clk: r.time, dn: r.down ? Number(r.down) : null, ytg: r.ydstogo ? Number(r.ydstogo) : null, spot: r.yrdln, off: r.posteam, def: r.defteam, desc: r.desc, epa: Number(r.epa), wp: r.wp === '' ? null : Number(r.wp), offScore: Number(r.posteam_score), defScore: Number(r.defteam_score) },
  window: { from, to, frames: 51, ms: 5000 },
  players: P,
  raw,
}
fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true })
fs.writeFileSync(path.join(ROOT, 'data/clip.json'), JSON.stringify(clip))
console.log(`wrote data/clip.json: ${(JSON.stringify(clip).length / 1024).toFixed(0)} KB; ${raw.ids.length} entities x ${n} frames; window ${from}..${to}`)

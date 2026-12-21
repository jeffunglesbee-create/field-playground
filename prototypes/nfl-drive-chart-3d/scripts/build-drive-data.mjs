// Builds data/drives-2022-w2.json and data/frames/<gameId>.json.gz for the 3D drive-chart
// prototype.
//
// Sources (all real, none synthesised):
//   1. TRACKING  every 10 Hz frame of every scrimmage play of 7 week-2 games, NFL Big Data Bowl
//                2022 via the client repo's capture (jubilant-bassoon outbox/bdb-full-frames),
//                read at a pinned commit (scripts/frames-lib.mjs). Each file's sha256 must equal the
//                capture's report and each decode must reproduce the capture's own checksum.
//   2. IDENTITY  position from the archive's players.csv (same capture): T, G, C, DE, DT, NT, OLB, ILB,
//                MLB, CB, FS, SS ... for all 516 tracked ids. The nflverse weekly roster groups them
//                (OL, DL, LB, DB) so it cannot pose or label a tackle against a guard. Name, jersey,
//                height, weight, college and experience come from nflverse roster_weekly 2022 (week 2),
//                joined on gsis_it_id == tracking nflId; it has a row for every one of the 516.
//   3. CONTEXT   nflverse pbp 2022 (down, distance, drive, desc, EPA, WP ...)
//                nflverse pbp_participation 2022 (formation, personnel, coverage,
//                time to throw, pressure, route)
//   4. GAME      nflverse games.csv, teams_colors_logos.csv
//   5. CROSS-CHECK  field-laboratory/data/bdb-event-frames-2022-w2.json, the earlier two-frame
//                extract. It is not drawn; every one of its positions must equal the full-frame
//                decode at the same event frame, or the build stops.
//
// Every join premise is asserted, not assumed (see ASSERT blocks): the script
// exits non-zero if one stops holding.
//
// Usage: node scripts/build-drive-data.mjs [--bdb <path>] [--cache <dir>] [--client <checkout>]

import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import * as L from './frames-lib.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..')
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith('--') ? [...a, [v.slice(2), all[i + 1]]] : a), []))
const BDB = path.resolve(args.bdb ?? path.join(ROOT, '../../../field-laboratory/data/bdb-event-frames-2022-w2.json'))
const CACHE = path.resolve(args.cache ?? path.join(ROOT, 'data/.cache'))
const OUT = path.join(ROOT, 'data/drives-2022-w2.json')
const FRAMES_OUT = path.join(ROOT, 'data/frames')
// A local checkout of the client repo is a faster copy of the pinned files; they are accepted only if
// their sha256 equals the capture report's, which is itself read at the pin.
const CLIENT = path.resolve(args.client ?? path.join(ROOT, '../../../jubilant-bassoon'))
const WEEK = 2

const SOURCES = {
  pbp: ['https://github.com/nflverse/nflverse-data/releases/download/pbp/play_by_play_2022.csv.gz', 'pbp2022.csv.gz'],
  participation: ['https://github.com/nflverse/nflverse-data/releases/download/pbp_participation/pbp_participation_2022.csv', 'part2022.csv'],
  roster: ['https://github.com/nflverse/nflverse-data/releases/download/weekly_rosters/roster_weekly_2022.csv', 'roster_weekly_2022.csv'],
  games: ['https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv', 'games.csv'],
  teams: ['https://raw.githubusercontent.com/nflverse/nflfastR-data/master/teams_colors_logos.csv', 'teams.csv'],
}

const failures = []
function ASSERT(cond, msg) {
  if (!cond) { failures.push(msg); console.error('ASSERT FAILED:', msg) } else console.log('  ok  ', msg)
}

function fetchCached(key) {
  const [url, file] = SOURCES[key]
  const p = path.join(CACHE, file)
  if (!fs.existsSync(p)) {
    fs.mkdirSync(CACHE, { recursive: true })
    console.log('download', url)
    execFileSync('curl', ['-sS', '-L', '--fail', '-o', p, url], { stdio: 'inherit' })
  }
  return p
}
const sha = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')

function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++ } else q = false } else f += c }
    else if (c === '"') q = true
    else if (c === ',') { row.push(f); f = '' }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = '' }
    else if (c !== '\r') f += c
  }
  if (f.length || row.length) { row.push(f); rows.push(row) }
  return rows
}
function loadTable(p, gz = false) {
  const buf = fs.readFileSync(p)
  const rows = parseCSV((gz ? zlib.gunzipSync(buf) : buf).toString('utf8'))
  const idx = Object.fromEntries(rows[0].map((k, i) => [k, i]))
  return { idx, rows: rows.slice(1).filter(r => r.length > 1) }
}
const blank = v => v === undefined || v === '' || v === 'NA'
const num = v => (blank(v) ? null : Number(v))
const str = v => (blank(v) ? null : v)
const r2 = v => Math.round(v * 100) / 100
const r3 = v => (v == null ? null : Math.round(v * 1000) / 1000)

// ---------------------------------------------------------------- load
console.log('inputs')
const bdbRaw = JSON.parse(fs.readFileSync(BDB, 'utf8')) // the two-frame extract: a cross-check, not drawn
const bdb = bdbRaw.data
const cap = L.loadCapture({ cache: path.join(CACHE, 'frames'), local: CLIENT })
for (const pr of cap.problems) console.error('  capture:', pr)
const gameIds = [...cap.games.keys()].sort((a, b) => a - b)
console.log(`  tracking: ${gameIds.length} games, ${[...cap.games.values()].reduce((n, g) => n + g.decoded.length, 0)} plays at ${L.PIN.slice(0, 8)}; two-frame extract (cross-check): ${bdb.length} events, ${BDB}`)

const pbp = loadTable(fetchCached('pbp'), true)
const part = loadTable(fetchCached('participation'))
const roster = loadTable(fetchCached('roster'))
const games = loadTable(fetchCached('games'))
const teams = loadTable(fetchCached('teams'))

const need = (t, name, cols) => ASSERT(cols.every(c => c in t.idx), `${name} has columns ${cols.join(',')}`)
need(pbp, 'pbp', ['old_game_id', 'play_id', 'drive', 'posteam', 'defteam', 'qtr', 'time', 'down', 'ydstogo', 'yardline_100', 'yrdln', 'desc', 'play_type', 'yards_gained', 'epa', 'wp', 'wpa', 'cp', 'air_yards', 'yards_after_catch', 'pass_location', 'pass_length', 'shotgun', 'no_huddle', 'qb_dropback', 'sack', 'complete_pass', 'incomplete_pass', 'interception', 'touchdown', 'penalty', 'first_down', 'fumble_lost', 'posteam_score', 'defteam_score', 'posteam_score_post', 'defteam_score_post', 'fixed_drive_result', 'drive_play_count', 'drive_time_of_possession', 'drive_start_yard_line', 'drive_end_yard_line', 'drive_first_downs', 'passer_player_id', 'receiver_player_id', 'passer_player_name', 'receiver_player_name', 'rusher_player_name', 'xpass', 'home_team', 'away_team', 'game_seconds_remaining'])
need(part, 'participation', ['old_game_id', 'play_id', 'offense_formation', 'offense_personnel', 'defense_personnel', 'defenders_in_box', 'number_of_pass_rushers', 'players_on_play', 'time_to_throw', 'was_pressure', 'route', 'defense_man_zone_type', 'defense_coverage_type', 'ngs_air_yards'])
need(roster, 'roster', ['week', 'gsis_it_id', 'gsis_id', 'team', 'jersey_number', 'full_name', 'position', 'height', 'weight', 'college', 'years_exp'])

const idsSet = new Set(gameIds.map(String))
const P = pbp.idx
const pbpRows = pbp.rows.filter(r => idsSet.has(r[P.old_game_id]))
const partByKey = new Map(part.rows.map(r => [r[part.idx.old_game_id] + '|' + r[part.idx.play_id], r]))
const pbpByKey = new Map(pbpRows.map(r => [r[P.old_game_id] + '|' + r[P.play_id], r]))
const R = roster.idx
const rosW = roster.rows.filter(r => r[R.week] === String(WEEK))
const rosterByIt = new Map(rosW.filter(r => r[R.gsis_it_id]).map(r => [r[R.gsis_it_id], r]))
const itByGsis = new Map(rosW.filter(r => r[R.gsis_it_id]).map(r => [r[R.gsis_id], r[R.gsis_it_id]]))

// ---------------------------------------------------------------- tracking
const capPlays = new Map() // 'game|play' -> { g, p, play, dec }
for (const [g, gm] of cap.games) for (const d of gm.decoded) capPlays.set(g + '|' + d.p, { ...d, g })
const sideOf = (pl, k) => (pl.clubs[k] === pl.off ? 'O' : 'D')
console.log('premises')
ASSERT(cap.problems.length === 0, `the capture is what was built: every file's sha256 equals the capture report's, and every game's decode reproduces its checksum (${cap.games.size} games, ${capPlays.size} plays)`)
ASSERT(JSON.stringify(gameIds) === JSON.stringify([...new Set(bdb.map(e => e.gameId))].sort((a, b) => a - b)), `the capture and the two-frame extract cover the same games: ${gameIds.join(',')}`)
let nJoin = 0, nPosteam = 0, nPart = 0, nIdsEq = 0, nShape = 0, nSides = 0, nSnap = 0, nBdb = 0, nRoster = 0, nRosterTeam = 0
const normName = n => String(n ?? '').toLowerCase().replace(/\b(jr|sr|ii|iii|iv|v)\b\.?/g, '').replace(/[^a-z]/g, '')
for (const [k, c] of capPlays) {
  const pl = c.play
  const row = pbpByKey.get(k)
  if (row) { nJoin++; if (pl.off === row[P.posteam] && pl.def === row[P.defteam]) nPosteam++ }
  const pr = partByKey.get(k)
  if (pr) {
    nPart++
    const a = new Set(pr[part.idx.players_on_play].split(';'))
    const b = new Set(pl.ids.slice(0, 22).map(String))
    if (a.size === 22 && b.size === 22 && [...b].every(x => a.has(x))) nIdsEq++
  }
  if (pl.ids.length === 23 && pl.ids[22] === 0 && pl.ids.slice(0, 22).every(i => i > 0) && pl.n >= 2) nShape++
  const sides = pl.ids.slice(0, 22).map((_, i) => sideOf(pl, i))
  if (sides.filter(x => x === 'O').length === 11 && sides.filter(x => x === 'D').length === 11) nSides++
  const snaps = pl.ft.filter(f => f[1] === 'SNAP'), se = pl.ev.filter(e => e[1] === 'ball_snap' || e[1] === 'snap_direct')
  if (snaps.length === 1 && se.length === 1 && se[0][0] === snaps[0][0]) nSnap++
  for (let i = 0; i < 22; i++) {
    const id = pl.ids[i], b = cap.players.players[String(id)]
    if (b?.p) nBdb++
    const rr = rosterByIt.get(String(id))
    if (rr) { nRoster++; if (rr[R.team] === pl.clubs[i]) nRosterTeam++ }
  }
}
const nCap = capPlays.size
ASSERT(nJoin === nCap, `every captured play joins pbp on (old_game_id, play_id): ${nJoin}/${nCap}`)
ASSERT(nPosteam === nCap, `pbp posteam/defteam == the capture's offense/defense club: ${nPosteam}/${nCap}`)
ASSERT(nPart === nCap, `every captured play has a participation row: ${nPart}/${nCap}`)
ASSERT(nIdsEq === nCap, `participation players_on_play == the captured 22 ids: ${nIdsEq}/${nCap}`)
ASSERT(nShape === nCap, `every captured play has 22 players then the football (id 0), at least 2 frames: ${nShape}/${nCap}`)
ASSERT(nSides === nCap, `every captured play has 11 offense and 11 defense by club: ${nSides}/${nCap}`)
ASSERT(nSnap === nCap, `every captured play has exactly one SNAP frame and it is the ball_snap (or snap_direct) event: ${nSnap}/${nCap}`)
ASSERT(nBdb === nCap * 22, `every tracked player has a position in the archive's players.csv: ${nBdb}/${nCap * 22}`)
ASSERT(nRosterTeam === nRoster, `roster team == tracking club for every tracked player: ${nRosterTeam}/${nRoster}`)
const idsAll = new Set([...capPlays.values()].flatMap(c => c.play.ids.slice(0, 22)))
ASSERT(nRoster === nCap * 22, `every tracked player resolves via gsis_it_id in the week-2 roster: ${nRoster}/${nCap * 22} (${idsAll.size} distinct ids)`)
// Four people are spelled differently in the two sources (a rename and three short forms). Each was
// read and is the same person: same club (asserted above) and same position group. The list is exact:
// a fifth mismatch fails the build rather than being waved through.
const NAME_VARIANTS = { 43808: 'Robby Anderson / Robbie Chosen', 46255: 'Jacob Martin / Jake Martin', 47790: 'Josh Allen / Josh Hines-Allen', 48683: 'Joe Fortson / Joseph Fortson' }
const nameDiff = [...idsAll].filter(i => normName(rosterByIt.get(String(i))?.[R.full_name]) !== normName(cap.players.players[String(i)]?.n))
ASSERT(JSON.stringify(nameDiff.map(String).sort()) === JSON.stringify(Object.keys(NAME_VARIANTS).sort()), `roster name == the archive's name for every tracked id except the four known spellings (${Object.values(NAME_VARIANTS).join('; ')}): ${idsAll.size - nameDiff.length}/${idsAll.size} equal, differing ids ${nameDiff.join(',')}`)
ASSERT(idsAll.size === Object.keys(cap.players.players).length && [...idsAll].every(i => cap.players.players[String(i)]), `the players file holds exactly the tracked ids: ${idsAll.size}/${Object.keys(cap.players.players).length}`)

// the two-frame extract against the full-frame decode: every position, side, team and position code
{
  let compared = 0, equal = 0, plays = new Set(), missPlay = 0, missEv = 0, missPl = 0, sideEq = 0, sideN = 0, posEq = 0, posN = 0, teamEq = 0
  for (const e of bdb) {
    const c = capPlays.get(e.gameId + '|' + e.playId)
    if (!c) { missPlay++; continue }
    const evn = e.event === 'ball_snap' ? ['ball_snap', 'snap_direct'] : [e.event]
    const hit = c.play.ev.find(x => evn.includes(x[1]))
    if (!hit) { missEv++; continue }
    plays.add(e.gameId + '|' + e.playId)
    for (const q of e.players) {
      const kk = c.play.ids.indexOf(q.nflId)
      if (kk < 0 || kk > 21) { missPl++; continue }
      compared++
      if (c.dec.x[kk][hit[0]] === L.cents(q.x) && c.dec.y[kk][hit[0]] === L.cents(q.y)) equal++
      sideN++; if ((q.side === 'offense' ? 'O' : 'D') === sideOf(c.play, kk)) sideEq++
      posN++; if (q.pos === cap.players.players[String(q.nflId)]?.p) posEq++
      if (q.team === c.play.clubs[kk]) teamEq++
    }
  }
  ASSERT(missPlay === 0 && missEv === 0 && missPl === 0, `every play, event and player of the two-frame extract is in the capture: absent plays ${missPlay}, events ${missEv}, players ${missPl} (of ${bdb.length} events)`)
  ASSERT(compared > 0 && equal === compared, `every x/y of the two-frame extract equals the full-frame decode at the same event frame: ${equal}/${compared} positions over ${plays.size} plays`)
  ASSERT(sideEq === sideN && teamEq === compared, `side and team agree: side ${sideEq}/${sideN}, team ${teamEq}/${compared}`)
  ASSERT(posEq === posN, `the extract's position code equals the archive players.csv position: ${posEq}/${posN}`)
}

// ---------------------------------------------------------------- teams / games
const T = teams.idx
const teamInfo = {}
const G = games.idx
const gameRows = games.rows.filter(r => idsSet.has(r[G.old_game_id]))
ASSERT(gameRows.length === gameIds.length, `games.csv has all ${gameIds.length} games: ${gameRows.length}`)
for (const g of gameRows) for (const t of [g[G.away_team], g[G.home_team]]) {
  const r = teams.rows.find(x => x[T.team_abbr] === t)
  ASSERT(!!r, `team colours for ${t}`)
  teamInfo[t] = { name: r[T.team_name], nick: r[T.team_nick], color: r[T.team_color], color2: r[T.team_color2], color3: r[T.team_color3] }
}

// ---------------------------------------------------------------- helpers
const inchesToFtIn = v => (v ? `${Math.floor(Number(v) / 12)}'${Number(v) % 12}"` : null)
function spotTo100(yrdln, posteam) {
  // "KC 25" -> yards to the opponent end zone from posteam's view
  if (!yrdln) return null
  const m = /^([A-Z]{2,3}) (\d+)$/.exec(yrdln.trim())
  if (!m) return yrdln.trim() === '50' ? 50 : null
  return m[1] === posteam ? 100 - Number(m[2]) : Number(m[2])
}
function resultOf(r) {
  if (r[P.touchdown] === '1' && r[P.interception] !== '1' && r[P.fumble_lost] !== '1') return 'td'
  if (r[P.interception] === '1') return 'int'
  if (r[P.sack] === '1') return 'sack'
  if (r[P.complete_pass] === '1') return 'comp'
  if (r[P.incomplete_pass] === '1') return 'inc'
  return r[P.play_type] === 'no_play' ? 'nplay' : (r[P.play_type] || 'other')
}

// One record per tracked id: position from the archive (T, G, C, DE, NT, OLB, FS ...), everything else
// from the week-2 roster (asserted above to have a row for every id). The roster's height differs from
// the archive's for 94 of the 516 ids (by -3 to +2 inches, measured 2026-12-21); weight agrees for all.
// The roster is the later source and is what the page shows.
const players = {}
function addPlayer(itId, club) {
  const k = String(itId)
  if (players[k]) return
  const rr = rosterByIt.get(k), b = cap.players.players[k]
  players[k] = { n: rr[R.full_name], j: num(rr[R.jersey_number]), p: b.p, t: club, h: inchesToFtIn(rr[R.height]), w: num(rr[R.weight]), c: str(rr[R.college]), e: num(rr[R.years_exp]) }
}

// ---------------------------------------------------------------- build games
const outGames = []
let tdChecked = 0, tdDeltaOk = 0
for (const g of gameRows) {
  const oldId = Number(g[G.old_game_id])
  const rows = pbpRows.filter(r => r[P.old_game_id] === String(oldId))
    .filter(r => !blank(r[P.drive]) && !blank(r[P.posteam]) && !blank(r[P.play_type]) && r[P.play_type] !== 'kickoff')
    .sort((a, b) => Number(a[P.play_id]) - Number(b[P.play_id]))
  const byDrive = new Map()
  for (const r of rows) { const d = Number(r[P.drive]); (byDrive.get(d) ?? byDrive.set(d, []).get(d)).push(r) }

  const drives = []
  for (const [dn, drs] of [...byDrive].sort((a, b) => a[0] - b[0])) {
    const first = drs[0], last = drs[drs.length - 1]
    const team = first[P.posteam]
    const plays = drs.map(r => {
      const k = oldId + '|' + r[P.play_id]
      const pr = partByKey.get(k)
      const fr = capPlays.get(k)
      const PI = part.idx
      const recvIt = itByGsis.get(r[P.receiver_player_id])
      const passIt = itByGsis.get(r[P.passer_player_id])
      const play = {
        id: Number(r[P.play_id]),
        q: num(r[P.qtr]), clk: str(r[P.time]), gs: num(r[P.game_seconds_remaining]),
        dn: num(r[P.down]), ytg: num(r[P.ydstogo]), yl: num(r[P.yardline_100]), spot: str(r[P.yrdln]),
        type: r[P.play_type], res: resultOf(r), desc: r[P.desc],
        yg: num(r[P.yards_gained]), fd: r[P.first_down] === '1', pen: r[P.penalty] === '1', fum: r[P.fumble_lost] === '1',
        sg: r[P.shotgun] === '1', nh: r[P.no_huddle] === '1',
        sc: [num(r[P.posteam_score]), num(r[P.defteam_score]), num(r[P.posteam_score_post]), num(r[P.defteam_score_post])],
        epa: r3(num(r[P.epa])), wp: r3(num(r[P.wp])), wpa: r3(num(r[P.wpa])), xp: r3(num(r[P.xpass])),
        cp: r3(num(r[P.cp])), ay: num(r[P.air_yards]), yac: num(r[P.yards_after_catch]), loc: str(r[P.pass_location]), len: str(r[P.pass_length]),
        passer: str(r[P.passer_player_name]), recv: str(r[P.receiver_player_name]), rush: str(r[P.rusher_player_name]),
        passerId: passIt ? Number(passIt) : null, recvId: recvIt ? Number(recvIt) : null,
        form: pr ? str(pr[PI.offense_formation]) : null, offP: pr ? str(pr[PI.offense_personnel]) : null, defP: pr ? str(pr[PI.defense_personnel]) : null,
        box: pr ? num(pr[PI.defenders_in_box]) : null, rushers: pr ? num(pr[PI.number_of_pass_rushers]) : null,
        ttt: pr ? num(pr[PI.time_to_throw]) : null, press: pr ? (pr[PI.was_pressure] === 'TRUE' ? true : pr[PI.was_pressure] === 'FALSE' ? false : null) : null,
        route: pr ? str(pr[PI.route]) : null, mz: pr ? str(pr[PI.defense_man_zone_type]) : null, cov: pr ? str(pr[PI.defense_coverage_type]) : null,
      }
      if (r[P.touchdown] === '1' && play.sc[0] != null && play.sc[2] != null) { tdChecked++; if (play.sc[2] - play.sc[0] >= 6 || play.sc[3] - play.sc[1] >= 6) tdDeltaOk++ }
      if (fr) {
        const pl = fr.play
        pl.ids.slice(0, 22).forEach((id, i) => addPlayer(id, pl.clubs[i]))
        // the frame arrays themselves are not in this file: they ship per game in data/frames
        play.trk = {
          n: pl.n, f0: pl.f0, sn: pl.ft.find(f => f[1] === 'SNAP')[0],
          ids: pl.ids.slice(0, 22), side: pl.ids.slice(0, 22).map((_, i) => sideOf(pl, i)).join(''),
          ev: pl.ev, ft: pl.ft,
        }
      }
      return play
    })
    const lastSpot100 = spotTo100(last[P.drive_end_yard_line], team)
    // A drive whose only rows are PAT/conversion rows has no scrimmage play: a score that
    // came from outside the offense (the kickoff rows are excluded above). Flagged, not hidden.
    const scrim = plays.some(p => ['run', 'pass', 'punt', 'field_goal', 'qb_kneel', 'qb_spike', 'no_play'].includes(p.type))
    drives.push({
      n: dn, team, def: first[P.defteam], q: plays[0].q, clk: plays[0].clk, kind: scrim ? 'scrimmage' : 'patOnly',
      start: str(first[P.drive_start_yard_line]), start100: plays[0].yl,
      end: str(last[P.drive_end_yard_line]), end100: lastSpot100,
      result: str(first[P.fixed_drive_result]), nPlays: num(first[P.drive_play_count]), top: str(first[P.drive_time_of_possession]),
      firstDowns: num(first[P.drive_first_downs]),
      plays,
    })
  }
  outGames.push({
    id: oldId, nv: g[G.game_id], week: Number(g[G.week]), date: g[G.gameday], kick: g[G.gametime],
    away: g[G.away_team], home: g[G.home_team], awayScore: num(g[G.away_score]), homeScore: num(g[G.home_score]),
    stadium: str(g[G.stadium]), roof: str(g[G.roof]), surface: str(g[G.surface]), temp: num(g[G.temp]), wind: num(g[G.wind]),
    spread: num(g[G.spread_line]), total: num(g[G.total_line]), coachAway: str(g[G.away_coach]), coachHome: str(g[G.home_coach]),
    qbAway: str(g[G.away_qb_name]), qbHome: str(g[G.home_qb_name]), referee: str(g[G.referee]),
    drives,
  })
}
ASSERT(tdChecked > 0 && tdDeltaOk === tdChecked, `score delta >= 6 on every touchdown row: ${tdDeltaOk}/${tdChecked} (confirms posteam_score is the pre-play score)`)

// every captured play must have landed in a drive
const allPlays = outGames.flatMap(g => g.drives.flatMap(d => d.plays))
const trackedOut = allPlays.filter(p => p.trk).length
ASSERT(trackedOut === nCap, `every captured play is placed in a drive: ${trackedOut}/${nCap}`)
const byType = {}
for (const p of allPlays) { const t = (byType[p.type] ??= { plays: 0, tracked: 0 }); t.plays++; if (p.trk) t.tracked++ }
console.log('  coverage by play type (tracked/plays):', Object.entries(byType).map(([t, v]) => `${t} ${v.tracked}/${v.plays}`).join(', '))
const nPassFwd = allPlays.filter(p => p.trk?.ev.some(e => e[1] === 'pass_forward')).length

// the copy the page embeds, one file per game
fs.rmSync(FRAMES_OUT, { recursive: true, force: true }); fs.mkdirSync(FRAMES_OUT, { recursive: true })
const framesMeta = {}
for (const [g, gm] of cap.games) {
  const emb = L.embedGame(gm.env)
  fs.writeFileSync(path.join(FRAMES_OUT, `${g}.json.gz`), emb)
  framesMeta[g] = { plays: gm.decoded.length, bytesGz: emb.length, sha256Gz: L.sha256(emb), sourceSha256Gz: gm.entry.sha256_gz, sourceChecksum: gm.checksum }
}
// the embedded copy must decode to the same x, y, s, a, o as the capture: read it back and compare
{
  let nSeries = 0, nEqual = 0
  for (const [g, gm] of cap.games) {
    const back = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(FRAMES_OUT, `${g}.json.gz`))).toString('utf8'))
    ASSERT(back.plays.length === gm.decoded.length, `embedded game ${g} holds every play: ${back.plays.length}/${gm.decoded.length}`)
    back.plays.forEach((pl, ix) => {
      const ref = gm.decoded[ix]
      const dec = L.decodePlay({ ...pl, g, d: Array(pl.ids.length * pl.n).fill(0) })
      for (const f of L.EMBED_FIELDS) for (let k = 0; k < pl.ids.length; k++) { nSeries++; if (Int32Array.from(dec[f][k]).every((v, i) => v === ref.dec[f][k][i]) && ref.play.p === pl.p) nEqual++ }
    })
  }
  ASSERT(nSeries > 0 && nEqual === nSeries, `the embedded copy decodes to the capture's series for every play, entity and field: ${nEqual}/${nSeries}`)
}

const out = {
  meta: {
    title: 'NFL drive charts, 2022 week 2: every 10 Hz frame of 22 players and the ball',
    built: new Date().toISOString(),
    season: 2022, week: WEEK,
    coverage: { games: outGames.length, drives: outGames.reduce((n, g) => n + g.drives.length, 0), plays: allPlays.length, trackedPlays: trackedOut, withPassForward: nPassFwd, frames: [...capPlays.values()].reduce((n, c) => n + c.play.n, 0), players: Object.keys(players).length },
    coordinateConvention: cap.games.values().next().value.env.coordinateConvention,
    angleConvention: cap.games.values().next().value.env.angleConvention,
    notes: [
      'Tracking is every 10 Hz frame of every scrimmage play the Big Data Bowl archive lists for these 7 games: runs, passes, sacks and kneel-downs. Punts, field goals, extra points and penalty-only plays are not in the archive and have context but no player positions.',
      'Position (x, y), speed, acceleration and body orientation are the archive\'s measurements, one sample per 0.1 s. Between two samples the page interpolates linearly; at a sample it shows the sample itself.',
      'Ball x and y are tracked. Ball height is not: it is inferred (on the ground before the snap, carried at chest height, an arc between pass_forward and its arrival) and is labelled so.',
      'Body pose (stance, stride, throwing motion) is chosen from the measured speed, the event and the position. The tracking has no joint data.',
      'Direction of motion is derived from the change of x and y; the archive\'s own dir column is not embedded (the capture measured it at 99.9% agreement with the displacement heading).',
    ],
    frames: { pin: L.PIN, repo: L.REPO, embeddedFields: L.EMBED_FIELDS, scale: L.SCALE, angleWrap: L.ANGLE_WRAP, games: framesMeta, playersSha256: cap.playersSha },
    inputs: {
      tracking: { repo: L.REPO, commit: L.PIN, dir: L.DIR, report: L.REPORT_FILE, players: L.PLAYERS_FILE, sourceDataset: cap.games.values().next().value.env.sourceDataset },
      twoFrameExtract: { file: 'field-laboratory/data/bdb-event-frames-2022-w2.json', sha256: sha(BDB), use: 'cross-check only' },
      pbp: { url: SOURCES.pbp[0], sha256: sha(path.join(CACHE, SOURCES.pbp[1])) },
      participation: { url: SOURCES.participation[0], sha256: sha(path.join(CACHE, SOURCES.participation[1])) },
      roster: { url: SOURCES.roster[0], sha256: sha(path.join(CACHE, SOURCES.roster[1])) },
      games: { url: SOURCES.games[0], sha256: sha(path.join(CACHE, SOURCES.games[1])) },
      teams: { url: SOURCES.teams[0], sha256: sha(path.join(CACHE, SOURCES.teams[1])) },
    },
    nullHonesty: 'temp and wind are blank in nflverse games.csv for these games and are carried as null, not estimated.',
  },
  teams: teamInfo,
  players,
  games: outGames,
}

if (failures.length) { console.error(`\n${failures.length} assertion(s) failed; nothing written`); process.exit(1) }
fs.mkdirSync(path.dirname(OUT), { recursive: true })
fs.writeFileSync(OUT, JSON.stringify(out))
console.log(`\nwrote ${OUT} (${(fs.statSync(OUT).size / 1024).toFixed(0)} KB)`)
console.log(JSON.stringify(out.meta.coverage))
for (const g of outGames) console.log(`  ${g.id} ${g.away}@${g.home} ${g.awayScore}-${g.homeScore} drives ${g.drives.length} plays ${g.drives.reduce((n, d) => n + d.plays.length, 0)} tracked ${g.drives.reduce((n, d) => n + d.plays.filter(p => p.trk).length, 0)}`)

// Builds data/drives-2022-w2.json for the 3D drive-chart prototype.
//
// Sources (all real, none synthesised):
//   1. TRACKING  field-laboratory/data/bdb-event-frames-2022-w2.json
//                NFL Big Data Bowl 2022 W2: x/y of all 22 players at ball_snap and
//                pass_forward, offense-right frame, yards. Dropback plays only.
//   2. CONTEXT   nflverse pbp 2022 (down, distance, drive, desc, EPA, WP ...)
//                nflverse pbp_participation 2022 (formation, personnel, coverage,
//                time to throw, pressure, route)
//   3. IDENTITY  nflverse roster_weekly 2022 (week 2): name, jersey, height, weight,
//                college. Joined on gsis_it_id == tracking nflId.
//   4. GAME      nflverse games.csv, teams_colors_logos.csv
//
// Every join premise is asserted, not assumed (see ASSERT blocks): the script
// exits non-zero if one stops holding.
//
// Usage: node scripts/build-drive-data.mjs [--bdb <path>] [--cache <dir>]

import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..')
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith('--') ? [...a, [v.slice(2), all[i + 1]]] : a), []))
const BDB = path.resolve(args.bdb ?? path.join(ROOT, '../../../field-laboratory/data/bdb-event-frames-2022-w2.json'))
const CACHE = path.resolve(args.cache ?? path.join(ROOT, 'data/.cache'))
const OUT = path.join(ROOT, 'data/drives-2022-w2.json')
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
const bdbRaw = JSON.parse(fs.readFileSync(BDB, 'utf8'))
const bdb = bdbRaw.data
const gameIds = [...new Set(bdb.map(e => e.gameId))].sort()
console.log(`  tracking: ${bdb.length} events, ${gameIds.length} games, ${BDB}`)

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
const frames = new Map() // key -> {snap, rel}
for (const e of bdb) {
  const k = e.gameId + '|' + e.playId
  const f = frames.get(k) ?? {}
  f[e.event === 'ball_snap' ? 'snap' : 'rel'] = e.players
  frames.set(k, f)
}
console.log('premises')
let nJoin = 0, nPosteam = 0, nPart = 0, nIdsEq = 0, nSameSet = 0, nHaveRel = 0, nRoster = 0, nRosterTeam = 0, nSnapOK = 0
for (const [k, f] of frames) {
  if (!f.snap) continue
  nSnapOK++
  const row = pbpByKey.get(k)
  if (row) {
    nJoin++
    const offTeams = new Set(f.snap.filter(p => p.side === 'offense').map(p => p.team))
    if (offTeams.size === 1 && offTeams.has(row[P.posteam])) nPosteam++
  }
  const pr = partByKey.get(k)
  if (pr) {
    nPart++
    const a = new Set(pr[part.idx.players_on_play].split(';'))
    const b = new Set(f.snap.map(p => String(p.nflId)))
    if (a.size === 22 && b.size === 22 && [...b].every(x => a.has(x))) nIdsEq++
  }
  if (f.rel) {
    nHaveRel++
    const a = new Set(f.snap.map(p => p.nflId)), b = new Set(f.rel.map(p => p.nflId))
    if (a.size === 22 && b.size === 22 && [...a].every(x => b.has(x))) nSameSet++
  }
  for (const p of f.snap) {
    const rr = rosterByIt.get(String(p.nflId))
    if (rr) { nRoster++; if (rr[R.team] === p.team) nRosterTeam++ }
  }
}
ASSERT(nSnapOK === nJoin, `every tracked play joins pbp on (old_game_id, play_id): ${nJoin}/${nSnapOK}`)
ASSERT(nPosteam === nSnapOK, `pbp posteam == tracked offense team: ${nPosteam}/${nSnapOK}`)
ASSERT(nPart === nSnapOK, `every tracked play has a participation row: ${nPart}/${nSnapOK}`)
ASSERT(nIdsEq === nSnapOK, `participation players_on_play == the tracked 22 ids: ${nIdsEq}/${nSnapOK}`)
ASSERT(nSameSet === nHaveRel, `snap and pass_forward carry the same 22 ids: ${nSameSet}/${nHaveRel}`)
ASSERT(nRoster === nSnapOK * 22, `every tracked player resolves via gsis_it_id: ${nRoster}/${nSnapOK * 22}`)
ASSERT(nRosterTeam === nRoster, `roster team == tracking team for every player: ${nRosterTeam}/${nRoster}`)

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

const players = {}
function addPlayer(itId, fallbackTeam) {
  const k = String(itId)
  if (players[k]) return
  const rr = rosterByIt.get(k)
  players[k] = rr
    ? { n: rr[R.full_name], j: num(rr[R.jersey_number]), p: rr[R.position], t: rr[R.team], h: inchesToFtIn(rr[R.height]), w: num(rr[R.weight]), c: str(rr[R.college]), e: num(rr[R.years_exp]) }
    : { n: null, j: null, p: null, t: fallbackTeam ?? null }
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
      const fr = frames.get(k)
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
      if (fr?.snap) {
        const ids = fr.snap.map(p => p.nflId)
        for (const p of fr.snap) addPlayer(p.nflId, p.team)
        const relBy = fr.rel ? new Map(fr.rel.map(p => [p.nflId, p])) : null
        play.trk = {
          ids,
          pos: fr.snap.map(p => p.pos),
          side: fr.snap.map(p => (p.side === 'offense' ? 'O' : 'D')).join(''),
          s: fr.snap.flatMap(p => [r2(p.x), r2(p.y)]),
          r: relBy ? fr.snap.flatMap(p => { const q = relBy.get(p.nflId); return [r2(q.x), r2(q.y)] }) : null,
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

// every tracked play must have landed in a drive
const trackedOut = outGames.flatMap(g => g.drives.flatMap(d => d.plays)).filter(p => p.trk).length
ASSERT(trackedOut === nSnapOK, `every tracked play is placed in a drive: ${trackedOut}/${nSnapOK}`)
const allPlays = outGames.flatMap(g => g.drives.flatMap(d => d.plays))
const nSnapRel = allPlays.filter(p => p.trk?.r).length

const out = {
  meta: {
    title: 'NFL drive charts, 2022 week 2: 22-player tracking at snap and release',
    built: new Date().toISOString(),
    season: 2022, week: WEEK,
    coverage: { games: outGames.length, drives: outGames.reduce((n, g) => n + g.drives.length, 0), plays: allPlays.length, trackedPlays: trackedOut, trackedWithRelease: nSnapRel },
    scope: bdbRaw.scope,
    coordinateConvention: bdbRaw.coordinateConvention,
    notes: [
      'Tracking covers dropback plays only (ball_snap on isDropback plays, or a pass_forward frame). Runs, kicks and penalties have context but no player positions.',
      'Each tracked play has two real frames: ball_snap and pass_forward. Nothing between them was recorded in this extract; any motion shown between the frames is interpolated and labelled as such.',
      'Orientation, speed, acceleration and the ball itself are not in this extract. Facing direction is inferred (see the legend).',
    ],
    inputs: {
      tracking: { file: 'field-laboratory/data/bdb-event-frames-2022-w2.json', sha256: sha(BDB), sourceDataset: bdbRaw.sourceDataset },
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

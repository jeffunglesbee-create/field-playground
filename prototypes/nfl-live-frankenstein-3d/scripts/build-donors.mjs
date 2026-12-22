// Cuts the donor library of the live page into data/donors.json: a few real plays of the Big Data Bowl capture (10 Hz, all 22
// players and the ball), chosen by what happened on them (run, completed pass, incomplete pass, sack) and by how far the ball
// travelled, so a live play of ESPN's can be drawn on a template that is close to it. A donor carries positions, speed and facing
// of each entity and the entity's position and side (offense or defense). It carries NO name, no jersey number, no nflId and no
// play description: the page must have nothing to put a real player's name on a body that is not that player's.
//
// Sources (each read, not remembered): the capture at --pin in the client's git object store, accepted only if each game file's
// sha256 equals the capture report's and the decode of the game equals the report's read-back checksum; nflverse pbp 2022
// (cached by ../nfl-drive-chart-3d) to say what a tracked play was; the capture's player file for each entity's position.
// Usage: node scripts/build-donors.mjs --pin <commit> [--client <checkout>]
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
const DIR = 'outbox/bdb-full-frames'
const sha = b => crypto.createHash('sha256').update(b).digest('hex')
const ASSERT = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) process.exit(1) }
const show = rel => execFileSync('git', ['-C', CLIENT, 'show', `${PIN}:${rel}`], { maxBuffer: 1 << 28 })

function csv(text) {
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

const report = JSON.parse(show(`${DIR}/bdb-full-frames-build-latest.json`))
const players = JSON.parse(show(`${DIR}/bdb-players-2022-w2.json`)).players
const pbpBuf = fs.readFileSync(path.join(CACHE, 'pbp2022.csv.gz'))
const gameIds = report.artifacts.map(a => String(a.gameId))
const pbp = new Map(csv(zlib.gunzipSync(pbpBuf).toString('utf8')).filter(r => gameIds.includes(r.old_game_id)).map(r => [`${r.old_game_id}/${r.play_id}`, r]))

const all = []
let tracked = 0
for (const art of report.artifacts) {
  const gz = show(`${DIR}/${art.file}`)
  ASSERT(sha(gz) === art.sha256_gz, `${art.file}: sha256 equals the report's`)
  const env = JSON.parse(zlib.gunzipSync(gz).toString('utf8'))
  const dec = env.data.map(pl => ({ g: pl.g, p: pl.p, play: pl, dec: decodePlay(pl) }))
  ASSERT(checksumPlays(dec) === art.readback.checksum_built, `game ${art.gameId}: the decode of all ${dec.length} plays equals the report's read-back checksum`)
  for (const d of dec) { tracked++; all.push({ ...d, art }) }
}
console.log(`${tracked} tracked plays over ${report.artifacts.length} games; ${all.filter(d => pbp.has(`${d.g}/${d.p}`)).length} have an nflverse row`)

// ---- what a tracked play was, and what the ball did
const evFrame = (pl, names, after = -1) => { const e = pl.ev.find(e => e[0] > after && names.includes(e[1])); return e ? e[0] : null }
function describe(d) {
  const r = pbp.get(`${d.g}/${d.p}`), pl = d.play; if (!r) return null
  const E = pl.ids.length, ball = 22, sn = pl.ft.find(f => f[1] === 'SNAP')?.[0]
  if (E !== 23 || pl.ids[ball] !== 0 || sn == null || pl.n < 30) return null
  if (pl.nul?.o && pl.nul.o.some(k => k !== ball)) return null // a player without an orientation series
  // a tracked player who jumps more than 1.1 yards between two tenths of a second (11 yards a second) is a tracking glitch in this
  // play's own data (measured: 2022091900/2260 has a 19.6 yd/s step while its speed field peaks at 7.5); such a play is no template
  for (let k = 0; k < ball; k++) for (let f = 1; f < pl.n; f++) if (Math.hypot(d.dec.x[k][f] - d.dec.x[k][f - 1], d.dec.y[k][f] - d.dec.y[k][f - 1]) > 110) return null
  const one = c => r[c] === '1', bx = d.dec.x[ball]
  if (one('penalty') || one('two_point_attempt') || one('qb_kneel') || one('qb_spike') || one('fumble_lost') || one('interception')) return null
  const pf = evFrame(pl, ['pass_forward']), end = pl.n - 1
  const base = { d, sn, end, net: (bx[end] - bx[sn]) / 100 }
  if (r.play_type === 'run') return { ...base, kind: 'run' }
  if (r.play_type !== 'pass') return null
  if (one('sack')) return { ...base, kind: 'sack' }
  if (one('complete_pass') && pf != null) {
    const arr = evFrame(pl, ['pass_outcome_caught', 'pass_outcome_touchdown'], pf)
    return arr == null ? null : { ...base, kind: 'pass_complete', pf, arrive: arr, catchNet: (bx[arr] - bx[sn]) / 100 }
  }
  if (one('incomplete_pass') && pf != null) { const arr = evFrame(pl, ['pass_outcome_incomplete', 'pass_arrived', 'pass_tipped'], pf); return arr == null ? null : { ...base, kind: 'pass_incomplete', pf, arrive: arr, air: Number(r.air_yards) } }
  return null
}
const cand = all.map(describe).filter(Boolean)
const by = k => cand.filter(c => c.kind === k)
console.log('candidates:', ['run', 'pass_complete', 'pass_incomplete', 'sack'].map(k => `${k} ${by(k).length}`).join(', '))

// ---- choose: per kind, bands of net ball travel (yards); the play nearest each band's centre, ties to the shorter play
const BANDS = {
  run: [[-99, 0, -1], [1, 3, 2], [4, 7, 5.5], [8, 14, 11], [15, 99, 20]],
  pass_complete: [[-99, 6, 3], [7, 13, 10], [14, 22, 18], [23, 36, 29], [37, 99, 45]],
  pass_incomplete: [[-99, 8, 4], [9, 99, 15]], // by air yards, not net
  sack: [[-99, 99, 0]],
}
const chosen = [], gaps = []
for (const [kind, bands] of Object.entries(BANDS)) {
  for (const [lo, hi, mid] of bands) {
    const key = kind === 'pass_incomplete' ? c => c.air : c => c.net
    const pool = by(kind).filter(c => Number.isFinite(key(c)) && key(c) >= lo && key(c) <= hi && c.d.play.n <= 140)
    if (!pool.length) { gaps.push(`${kind} ${lo}..${hi}`); continue }
    pool.sort((a, b) => Math.abs(key(a) - mid) - Math.abs(key(b) - mid) || a.d.play.n - b.d.play.n)
    chosen.push({ ...pool[0], band: [lo, hi] })
  }
}
// a completed pass can gain most of its yards after the catch (measured 2026-12-22: ESPN 361000, caught 3 yards out, 11 after, no template of
// the first five can be stretched to it without a player passing 11 yd/s); two more templates are chosen by how much is run after the catch
for (const [clo, chi, ymid] of [[-99, 8, 12], [9, 20, 10]]) {
  const pool = by('pass_complete').filter(c => c.catchNet >= clo && c.catchNet <= chi && c.net - c.catchNet >= 7 && c.d.play.n <= 140 && !chosen.some(x => x.d === c.d))
  if (!pool.length) { gaps.push(`pass_complete catch ${clo}..${chi} with 7+ yards after`); continue }
  pool.sort((p, q) => Math.abs(p.net - p.catchNet - ymid) - Math.abs(q.net - q.catchNet - ymid) || p.d.play.n - q.d.play.n)
  chosen.push({ ...pool[0], band: [clo, chi], yacBand: true })
}
console.log(`chosen ${chosen.length} donors; bands with no play: ${gaps.length ? gaps.join('; ') : 'none'}`)

// ---- cut: from 12 frames before the snap to the last frame; entities by position and side only
const R = { x: 100, y: 100, s: 100, o: 10 }
const donors = chosen.map(c => {
  const pl = c.d.play, from = Math.max(0, c.sn - 12), n = pl.n - from, E = pl.ids.length
  const ent = pl.ids.map((id, k) => (k === 22 ? { pos: 'BALL', side: 'B' } : { pos: players[String(id)]?.p ?? null, side: pl.clubs[k] === pl.off ? 'O' : 'D' }))
  ASSERT(ent.every((e, k) => e.pos), `donor ${c.d.g}/${c.d.p}: every entity has a position`)
  const cutF = f => Array.from({ length: E }, (_, k) => Array.from(c.d.dec[f][k].subarray(from, from + n)))
  const o = cutF('o'); o[22] = null
  return {
    id: `${c.d.g}-${c.d.p}`, kind: c.kind, band: c.band, yacBand: !!c.yacBand, net: Math.round(c.net * 100) / 100, catchNet: c.catchNet != null ? Math.round(c.catchNet * 100) / 100 : null,
    n, snap: c.sn - from, pf: c.pf != null ? c.pf - from : null, arrive: c.arrive != null ? c.arrive - from : null, ent, x: cutF('x'), y: cutF('y'), s: cutF('s'), o,
  }
})
// the page must have nothing to name a body with
const blob = JSON.stringify(donors)
ASSERT(!/nflId|displayName|"name"|jersey|"desc"/.test(blob), 'the donor library carries no name, jersey or description key')
const out = {
  _source: {
    what: 'Real plays of the NFL Big Data Bowl 2022-season capture (10 Hz, all 22 players and the ball), used as motion templates for ESPN plays.',
    pin: PIN, client: 'jeffunglesbee-create/jubilant-bassoon', dir: DIR, report: 'bdb-full-frames-build-latest.json',
    games: report.artifacts.map(a => ({ gameId: a.gameId, file: a.file, sha256_gz: a.sha256_gz })), trackedPlays: tracked, candidates: Object.fromEntries(['run', 'pass_complete', 'pass_incomplete', 'sack'].map(k => [k, by(k).length])),
    gaps, pbp: { file: 'pbp2022.csv.gz', sha256: sha(pbpBuf) },
    frame: 'tracking frame: x 0..120 toward the offense\'s goal, y 0..53.3 growing to the offense\'s left; offense-right in every play',
  },
  scale: R, donors,
}
fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true })
const file = path.join(ROOT, 'data/donors.json'), text = JSON.stringify(out)
fs.writeFileSync(file, text)
console.log(`wrote data/donors.json: ${donors.length} donors, ${(text.length / 1024).toFixed(0)} KB; by kind ${JSON.stringify(donors.reduce((a, d) => ((a[d.kind] = (a[d.kind] || 0) + 1), a), {}))}`)
for (const d of donors) console.log(`  ${d.id}  ${d.kind.padEnd(15)} band ${String(d.band).padEnd(8)} net ${String(d.net).padStart(6)}  catch ${String(d.catchNet ?? '-').padStart(6)}  n ${d.n}  snap@${d.snap} arrive@${d.arrive ?? '-'}`)

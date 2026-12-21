// The full-frame capture, read: fetch it at a pinned commit, prove it is the bytes that were
// built, decode it the way the capture's own reference decoder does, and cut the copy the page
// embeds.
//
// Source (client repo jubilant-bassoon, written by scripts/capture-bdb-full-frames.py and
// scripts/capture-bdb-players.py, both run by the dispatch-only workflow bdb-full-frames-capture.yml):
//   outbox/bdb-full-frames/bdb-full-frames-2022-w2-<gameId>.json.gz   every 10 Hz frame, 7 games
//   outbox/bdb-full-frames/bdb-full-frames-build-latest.json           sha256 of each file, and the
//                                                                      checksum of what was built
//   outbox/bdb-full-frames/bdb-players-2022-w2.json                    position, name, height, weight
//
// The decoder here is written against decode_play and checksum in the capture script, and it is
// not trusted until it reproduces that script's own checksum (`readback.checksum_built`) for every
// game: a decoder that disagrees on one value changes the hash.

import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'

export const REPO = 'jeffunglesbee-create/jubilant-bassoon'
// The commit that holds the seven capture files and the players file. The files are read at this
// commit, not at a branch head, so a re-run of the capture cannot change a build.
export const PIN = '5a1157afe68972d2a104161016e1260a711cc7ba'
export const DIR = 'outbox/bdb-full-frames'
export const REPORT_FILE = 'bdb-full-frames-build-latest.json'
export const PLAYERS_FILE = 'bdb-players-2022-w2.json'
export const gameFile = g => `bdb-full-frames-2022-w2-${g}.json.gz`

// field -> per-field facts from the capture's ENCODING block
export const FIELDS = ['x', 'y', 's', 'a', 'o', 'd']
export const SCALE = { x: 100, y: 100, s: 100, a: 100, o: 10, d: 10 }
export const ANGLE_FIELDS = new Set(['o', 'd'])
export const ANGLE_WRAP = 3600
// What the page embeds: the six fields the capture holds, minus d (direction of motion). d is the
// displacement's own heading to within the archive's rounding on every moving sample (the capture
// measured it at 99.9% agreement, 2026-12-21 run 50703826935), so the page derives it from x and y
// and does not carry 5 MB of it. The capture keeps d for any consumer that wants it.
export const EMBED_FIELDS = ['x', 'y', 's', 'a', 'o']

export const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex')

export function fetchPinned(rel, { cache, local }) {
  const dest = path.join(cache, PIN.slice(0, 12), path.basename(rel))
  if (fs.existsSync(dest)) return fs.readFileSync(dest)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  // Two transports for the same pinned bytes: the object store of a local checkout when it holds the
  // pin (`git show <pin>:<path>`, never the working tree, which may be at another commit), else the
  // contents API at the pin. Callers compare sha256 against the report, which is read the same way.
  const have = local && fs.existsSync(path.join(local, '.git')) && (() => { try { execFileSync('git', ['-C', local, 'cat-file', '-e', `${PIN}^{commit}`], { stdio: 'ignore' }); return true } catch { return false } })()
  const buf = have
    ? execFileSync('git', ['-C', local, 'show', `${PIN}:${rel}`], { maxBuffer: 256 * 1024 * 1024 })
    : execFileSync('gh', ['api', '-H', 'Accept: application/vnd.github.raw', `repos/${REPO}/contents/${rel}?ref=${PIN}`], { maxBuffer: 256 * 1024 * 1024 })
  fs.writeFileSync(dest, buf)
  return buf
}

// The reference decode: a play -> { field: [Int32Array per entity] } of quantised ints.
export function decodePlay(play) {
  const E = play.ids.length, n = play.n, out = {}
  for (const f of FIELDS) {
    const wrap = ANGLE_FIELDS.has(f) ? ANGLE_WRAP : 0
    const arr = play[f]
    if (arr.length !== E * n) throw new Error(`play ${play.g}/${play.p} field ${f}: ${arr.length} values, expected ${E}x${n}`)
    out[f] = []
    for (let k = 0; k < E; k++) {
      const s = new Int32Array(n)
      s[0] = wrap ? ((arr[k * n] % wrap) + wrap) % wrap : arr[k * n]
      for (let i = 1; i < n; i++) {
        let v = s[i - 1] + arr[k * n + i]
        if (wrap) v = ((v % wrap) + wrap) % wrap
        s[i] = v
      }
      out[f].push(s)
    }
  }
  return out
}

// The capture's checksum over decoded plays: sorted (game, play) keys, repr of the key tuple,
// then every entity series of every field, comma-joined and semicolon-terminated.
export function checksumPlays(items) {
  const h = crypto.createHash('sha256')
  const sorted = [...items].sort((a, b) => a.g - b.g || a.p - b.p)
  for (const it of sorted) {
    h.update(`(${it.g}, ${it.p})`)
    for (const f of FIELDS) for (const series of it.dec[f]) h.update(`${Array.prototype.join.call(series, ',')};`)
  }
  return h.digest('hex')
}

export function loadCapture({ cache, local }) {
  const report = JSON.parse(fetchPinned(`${DIR}/${REPORT_FILE}`, { cache, local }).toString('utf8'))
  const games = new Map(), problems = []
  for (const a of report.artifacts) {
    const gz = fetchPinned(`${DIR}/${a.file}`, { cache, local })
    if (sha256(gz) !== a.sha256_gz) { problems.push(`${a.file}: sha256 ${sha256(gz).slice(0, 12)} is not the report's ${a.sha256_gz.slice(0, 12)}`); continue }
    const env = JSON.parse(zlib.gunzipSync(gz).toString('utf8'))
    const decoded = env.data.map(pl => ({ g: pl.g, p: pl.p, play: pl, dec: decodePlay(pl) }))
    const sum = checksumPlays(decoded)
    if (sum !== a.readback.checksum_built) problems.push(`${a.file}: decoded checksum ${sum.slice(0, 12)} is not the capture's ${a.readback.checksum_built.slice(0, 12)}`)
    games.set(a.gameId, { gz, env, decoded, entry: a, checksum: sum })
  }
  const playersRaw = fetchPinned(`${DIR}/${PLAYERS_FILE}`, { cache, local })
  const players = JSON.parse(playersRaw.toString('utf8'))
  return { report, games, players, playersSha: sha256(playersRaw), problems }
}

// The copy the page embeds: the capture's own JSON layout, `d` removed, one file per game.
export function embedGame(env) {
  const keep = pl => {
    const o = { p: pl.p, off: pl.off, def: pl.def, n: pl.n, f0: pl.f0, ids: pl.ids, clubs: pl.clubs, ev: pl.ev, ft: pl.ft, nul: {} }
    for (const f of EMBED_FIELDS) { o[f] = pl[f]; if (pl.nul[f]) o.nul[f] = pl.nul[f] }
    return o
  }
  const body = { g: env.scope.gameIds[0], fields: EMBED_FIELDS, scale: SCALE, angleWrap: ANGLE_WRAP, intervalMs: env.frameIntervalMs, plays: env.data.map(keep) }
  return zlib.gzipSync(Buffer.from(JSON.stringify(body)), { level: 9 })
}

export const cents = v => Math.round(v * 100)

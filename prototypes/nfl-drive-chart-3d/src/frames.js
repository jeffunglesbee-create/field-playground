// Runtime side of the full-frame capture: read one game's embedded frames, decode a play the way the
// capture's reference decoder does (scripts/frames-lib.mjs decodePlay, which reproduces the capture's
// own checksum), and answer "where, how fast, facing which way, at frame f".
//
// Layout of a raw play (the capture's own): entity-major arrays, entity e at frame i is index e*n+i;
// entities are the 22 players by nflId, then the football (id 0); each entity's series is its first
// value then the difference to the previous one; x, y, s, a are hundredths, o is tenths of a degree
// and wraps at 3600. `nul` lists the entity indexes whose series is absent for the whole play and
// stored as zeros (the football's orientation).
//
// Units after decoding: x, y yards in the offense-right frame (x 0..120 toward the offense's goal,
// y 0..53.3 growing to the offense's left); s yards/second; a yards/second^2; o degrees, 0 = +y,
// clockwise, so a body facing downfield is 90.

export const FRAME_MS = 100
const SCALE = { x: 100, y: 100, s: 100, a: 100, o: 10 }
const WRAP = 3600

async function gunzipText(b64) {
  if (typeof DecompressionStream === 'undefined') throw new Error('this browser has no DecompressionStream: the tracking cannot be unpacked')
  const bin = atob(b64)
  const u8 = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i)
  return new Response(new Response(u8).body.pipeThrough(new DecompressionStream('gzip'))).text()
}

const games = new Map() // gameId -> Promise of { raw: Map(playId -> raw play), dec: Map(playId -> PlayFrames), meta }

// Where a game's frames come from is declared by the page itself, one source per build and never both:
//   no <meta name="field-frames">      each game is embedded as <script id="frames-GAME"> (base64 of the gzipped file)
//   <meta name="field-frames" content="files:DIR/">   the hosted build: DIR/GAME.json beside the page (the same
//                                       JSON, not gzipped), because a hosted page may be at most 16 MiB.
// Read once per game; concurrent callers share it.
export function loadGameFrames(gameId, doc = document) {
  if (!games.has(gameId)) {
    games.set(gameId, (async () => {
      const source = doc.querySelector('meta[name="field-frames"]')?.getAttribute('content') ?? 'embedded'
      let text
      if (source === 'embedded') {
        const node = doc.getElementById(`frames-${gameId}`)
        if (!node) throw new Error(`no embedded tracking for game ${gameId}`)
        text = await gunzipText(node.textContent.trim())
      } else if (source.startsWith('files:')) {
        const url = `${source.slice('files:'.length)}${gameId}.json`
        const res = await fetch(url)
        if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
        text = await res.text()
      } else throw new Error(`unknown frames source "${source}"`)
      const body = JSON.parse(text)
      if (body.g !== gameId) throw new Error(`embedded file for ${gameId} says game ${body.g}`)
      if (body.intervalMs !== FRAME_MS) throw new Error(`frame interval ${body.intervalMs} ms, expected ${FRAME_MS}`)
      return { raw: new Map(body.plays.map(p => [p.p, p])), dec: new Map(), meta: { fields: body.fields, scale: body.scale, plays: body.plays.length } }
    })())
  }
  return games.get(gameId)
}

function series(arr, k, n, wrap) {
  const s = new Int32Array(n)
  let v = arr[k * n]
  if (wrap) v = ((v % wrap) + wrap) % wrap
  s[0] = v
  for (let i = 1; i < n; i++) {
    v = s[i - 1] + arr[k * n + i]
    if (wrap) v = ((v % wrap) + wrap) % wrap
    s[i] = v
  }
  return s
}

// Quantised ints, exactly the reference decode (used by the verifier to compare against the capture).
export function decodeInts(raw) {
  const E = raw.ids.length, n = raw.n, out = {}
  for (const f of ['x', 'y', 's', 'a', 'o']) {
    if (raw[f].length !== E * n) throw new Error(`play ${raw.p} field ${f}: ${raw[f].length} values, expected ${E}x${n}`)
    out[f] = Array.from({ length: E }, (_, k) => series(raw[f], k, n, f === 'o' ? WRAP : 0))
  }
  return out
}

// A play in physical units, with what the page needs per player: the stride phase (from distance
// travelled and speed), the cumulative distance, and the play's own top speed, distance and peak
// acceleration. The football (index 22) has x, y, s, a and no orientation.
export function decodePlay(raw) {
  const q = decodeInts(raw), E = raw.ids.length, n = raw.n
  const P = { p: raw.p, n, f0: raw.f0, ids: raw.ids, clubs: raw.clubs, off: raw.off, def: raw.def, ev: raw.ev, ft: raw.ft, x: [], y: [], s: [], a: [], o: [], cum: [], ph: [], stat: [] }
  for (let k = 0; k < E; k++) {
    const x = Float64Array.from(q.x[k], v => v / SCALE.x), y = Float64Array.from(q.y[k], v => v / SCALE.y)
    const s = Float64Array.from(q.s[k], v => v / SCALE.s), a = Float64Array.from(q.a[k], v => v / SCALE.a)
    const o = (raw.nul.o ?? []).includes(k) ? null : Float64Array.from(q.o[k], v => v / SCALE.o)
    const cum = new Float64Array(n), ph = new Float64Array(n)
    let top = 0, topAt = 0, peakA = 0, peakAt = 0
    for (let i = 0; i < n; i++) {
      if (i > 0) {
        const seg = Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1])
        cum[i] = cum[i - 1] + seg
        ph[i] = ph[i - 1] + (2 * Math.PI * seg) / (0.9 + 0.35 * Math.max(s[i], 0))
      }
      if (s[i] > top) { top = s[i]; topAt = i }
      if (a[i] > peakA) { peakA = a[i]; peakAt = i }
    }
    P.x.push(x); P.y.push(y); P.s.push(s); P.a.push(a); P.o.push(o); P.cum.push(cum); P.ph.push(ph)
    P.stat.push({ top, topAt, peakA, peakAt, dist: cum[n - 1] })
  }
  return P
}

export async function framesFor(gameId, playId) {
  const g = await loadGameFrames(gameId)
  if (!g.dec.has(playId)) {
    const raw = g.raw.get(playId)
    if (!raw) throw new Error(`game ${gameId} has no frames for play ${playId}`)
    g.dec.set(playId, decodePlay(raw))
  }
  return g.dec.get(playId)
}

// ---- time ---------------------------------------------------------------------------------------

const ARRIVE = ['pass_arrived', 'pass_outcome_caught', 'pass_outcome_incomplete', 'pass_outcome_interception', 'pass_outcome_touchdown', 'pass_tipped']
// Named frames of a play, from the capture's own events and frame types.
export function timeline(P) {
  const sn = P.ft.find(f => f[1] === 'SNAP')[0]
  const first = (names, after = -1) => { const e = P.ev.find(e => e[0] > after && names.includes(e[1])); return e ? e[0] : null }
  const pf = first(['pass_forward'])
  const arrive = pf == null ? null : first(ARRIVE, pf)
  return {
    n: P.n, sn, pf, arrive: pf == null ? null : (arrive ?? P.n - 1), arriveSeen: arrive != null,
    lineSet: first(['line_set']), incomplete: first(['pass_outcome_incomplete']),
    end: P.n - 1,
  }
}

const lerp = (a, b, u) => a + (b - a) * u
export function lerpDeg(a, b, u) { let d = ((b - a + 540) % 360) - 180; return (a + d * u + 360) % 360 }

// Sample entity k at fractional frame f (0..n-1): linear between the two real samples, and the
// sample itself at an integer frame.
export function sampleAt(P, k, f) {
  const i0 = Math.max(0, Math.min(P.n - 1, Math.floor(f))), i1 = Math.min(P.n - 1, i0 + 1), u = Math.min(1, Math.max(0, f - i0))
  const o = P.o[k]
  return {
    x: lerp(P.x[k][i0], P.x[k][i1], u), y: lerp(P.y[k][i0], P.y[k][i1], u),
    s: lerp(P.s[k][i0], P.s[k][i1], u), a: lerp(P.a[k][i0], P.a[k][i1], u),
    o: o ? lerpDeg(o[i0], o[i1], u) : null, ph: lerp(P.ph[k][i0], P.ph[k][i1], u), cum: lerp(P.cum[k][i0], P.cum[k][i1], u),
  }
}

// Direction of motion in degrees (0 = +y, clockwise), from the change of x and y around frame f.
// Null while the entity is effectively still (the heading of a standing player is noise).
export function headingAt(P, k, f, minSpeed = 0.8) {
  const i = Math.round(f), a = Math.max(0, i - 1), b = Math.min(P.n - 1, i + 1)
  const dx = P.x[k][b] - P.x[k][a], dy = P.y[k][b] - P.y[k][a]
  if (Math.hypot(dx, dy) / (((b - a) * FRAME_MS) / 1000) < minSpeed) return null
  return (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360
}

// ---- the ball's height: not tracked, inferred, and labelled so in the page ------------------------
export const BALL_GROUND = 0.17, BALL_CARRY = 1.25
const smooth = t => t * t * (3 - 2 * t)
export function ballHeight(P, tl, f) {
  if (f <= tl.sn) return BALL_GROUND
  const rise = BALL_GROUND + (BALL_CARRY - BALL_GROUND) * smooth(Math.min(1, (f - tl.sn) / 8))
  if (tl.pf == null || f < tl.pf) return rise
  const a = tl.arrive
  if (f <= a) {
    const u = a > tl.pf ? (f - tl.pf) / (a - tl.pf) : 1
    const dist = Math.hypot(P.x[22][a] - P.x[22][tl.pf], P.y[22][a] - P.y[22][tl.pf])
    const peak = Math.min(9, Math.max(1, 0.9 + 0.17 * dist))
    return BALL_CARRY + peak * 4 * u * (1 - u)
  }
  if (tl.incomplete != null && f >= tl.incomplete) return lerp(BALL_CARRY, BALL_GROUND, smooth(Math.min(1, (f - a) / 5)))
  return BALL_CARRY
}

export const frameName = (P, f) => {
  const i = Math.round(f)
  let ft = P.ft[0][1]
  for (const e of P.ft) if (e[0] <= i) ft = e[1]
  return ft
}
export const lastEvent = (P, f) => {
  const i = Math.floor(f + 1e-6)
  let e = null
  for (const x of P.ev) if (x[0] <= i) e = x
  return e
}

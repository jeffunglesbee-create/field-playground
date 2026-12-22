// The graft: a real tracked play (the donor) drawn on a live ESPN play. Pure functions, no DOM, no three.js.
//
// What is measured and what is drawn:
//   MEASURED (ESPN)   the line of scrimmage, the spot where a pass was caught (line + yards - yards after catch), the spot where the
//                     play ended, who has the ball, the play's type and text, the named players of the newest play.
//   TEMPLATE (donor)  everywhere else: where the 22 players and the ball are at every tenth of a second, how fast they move and
//                     which way they face. Those come from a different, real play of the Big Data Bowl 2022-season capture.
// The donor is moved so its ball starts on the live line of scrimmage, then stretched along the field so its ball is on the live
// catch spot and the live end spot at the moments the donor's ball was there. Everyone moves by the same amount at the same time,
// so the picture inside the formation is the donor's and the ball stays with whoever carries it.
import { FRAME_MS } from '../../nfl-drive-chart-3d/src/frames.js'

const S = 100, SO = 10
const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }
const lerp = (a, b, t) => a + (b - a) * t
export const X_MIN = 0.5, X_MAX = 119.5

// The donors of the kind, the one that needs the least stretching first. For a run, by the yards the ball goes; for a pass, by where it
// is caught and where it ends; for an incomplete pass, by the depth the text names; the only sack is the only sack.
export function rankDonors(donors, cls, anchor) {
  const ofKind = donors.filter(d => d.kind === cls.kind)
  if (cls.kind === 'pass_incomplete') {
    const want = cls.depth === 'deep' ? 1 : 0 // the library holds a short one (air yards up to 8) and a deep one
    const sorted = [...ofKind].sort((a, b) => a.band[0] - b.band[0]), basis = cls.depth ? `text says "${cls.depth}"` : 'text names no depth: the short template'
    return sorted.map((d, i) => ({ donor: d, gap: Math.abs(i - Math.min(want, sorted.length - 1)), basis })).sort((a, b) => a.gap - b.gap)
  }
  if (cls.kind === 'sack') return ofKind.map(d => ({ donor: d, gap: 0, basis: 'the sack template' }))
  const net = anchor.endX - anchor.losX, catchNet = cls.kind === 'pass_complete' && anchor.catchX != null ? anchor.catchX - anchor.losX : null
  const gap = d => Math.abs(d.net - net) + (catchNet != null && d.catchNet != null ? Math.abs(d.catchNet - catchNet) : 0)
  return ofKind.map(d => ({ donor: d, gap: gap(d), basis: catchNet != null ? `caught ${catchNet.toFixed(1)} yd out, ends ${net.toFixed(1)}; template ${d.catchNet.toFixed(1)} and ${d.net.toFixed(1)}` : `goes ${net.toFixed(1)} yd; template ${d.net.toFixed(1)}` })).sort((x, y) => x.gap - y.gap)
}

// No player runs faster than this in the drawn play, or the template is not used for it. The fastest tracked player of the capture's
// 943 plays is below it (the library's own peaks are 5 to 10 yards a second).
export const MAX_PLAYER_SPEED = 11
export function playerPeak(track) { let m = 0; for (let k = 0; k < track.E - 1; k++) for (let f = 1; f < track.n; f++) m = Math.max(m, Math.hypot(track.x[k][f] - track.x[k][f - 1], track.y[k][f] - track.y[k][f - 1]) / (FRAME_MS / 1000)); return m }

// The first donor, nearest first, whose stretched play keeps every player under MAX_PLAYER_SPEED; none, and the page says so.
export function fitPlay(donors, cls, anchor) {
  const ranked = rankDonors(donors, cls, anchor), rejected = []
  for (const r of ranked) {
    const track = buildTrack(r.donor, anchor), peak = playerPeak(track)
    if (peak <= MAX_PLAYER_SPEED) return { ok: true, donor: r.donor, track, basis: r.basis, peak, rejected }
    rejected.push({ id: r.donor.id, peak: Math.round(peak * 10) / 10 })
  }
  return { ok: false, reason: ranked.length ? `every ${ranked.length} template of this kind would need a player to pass ${MAX_PLAYER_SPEED} yards a second` : 'the library has no template of this kind', rejected }
}

// A donor placed on a live play -> a track in the shape frames.js sampleAt() reads (x, y yards; s yards per second; o degrees;
// ph stride phase; cum distance), entity-major, 23 entities (22 players then the ball), n frames at 10 Hz.
export function buildTrack(donor, anchor) {
  const n = donor.n, E = donor.ent.length
  const rawX = donor.x.map(a => Float64Array.from(a, v => v / S)), rawY = donor.y.map(a => Float64Array.from(a, v => v / S))
  const ball = E - 1, bx = rawX[ball]
  const shift = anchor.losX - bx[donor.snap]
  // the moments the donor's ball is on a live spot, and how far off the shifted ball is there
  const pts = [{ f: donor.snap, dx: 0 }]
  if (donor.kind === 'pass_complete' && donor.arrive != null && anchor.catchX != null) pts.push({ f: donor.arrive, dx: anchor.catchX - (bx[donor.arrive] + shift) })
  if (donor.kind !== 'pass_incomplete' && anchor.endX != null) pts.push({ f: n - 1, dx: anchor.endX - (bx[n - 1] + shift) })
  const dxAt = f => {
    if (f <= pts[0].f) return 0
    for (let i = 0; i + 1 < pts.length; i++) if (f <= pts[i + 1].f) return lerp(pts[i].dx, pts[i + 1].dx, smooth((f - pts[i].f) / (pts[i + 1].f - pts[i].f)))
    return pts[pts.length - 1].dx
  }
  const x = [], y = [], s = [], a = [], o = [], cum = [], ph = [], clamped = { n: 0, of: E * n }
  for (let k = 0; k < E; k++) {
    const xs = new Float64Array(n)
    for (let f = 0; f < n; f++) {
      let v = rawX[k][f] + shift + dxAt(f)
      if (v < X_MIN) { v = X_MIN; clamped.n++ } else if (v > X_MAX) { v = X_MAX; clamped.n++ }
      xs[f] = v
    }
    x.push(xs); y.push(rawY[k])
    // speed from the drawn path itself (the donor's own speed is for the donor's path, not this one)
    const sp = new Float64Array(n), c = new Float64Array(n), p = new Float64Array(n)
    for (let f = 0; f < n; f++) {
      const i0 = Math.max(0, f - 1), i1 = Math.min(n - 1, f + 1)
      sp[f] = Math.hypot(xs[i1] - xs[i0], rawY[k][i1] - rawY[k][i0]) / (((i1 - i0) * FRAME_MS) / 1000)
      if (f > 0) { const seg = Math.hypot(xs[f] - xs[f - 1], rawY[k][f] - rawY[k][f - 1]); c[f] = c[f - 1] + seg; p[f] = p[f - 1] + (2 * Math.PI * seg) / (0.9 + 0.35 * Math.max(sp[f], 0)) }
    }
    s.push(sp); a.push(new Float64Array(n)); cum.push(c); ph.push(p)
    o.push(donor.o[k] ? Float64Array.from(donor.o[k], v => v / SO) : null)
  }
  const maxDx = Math.max(...Array.from({ length: n }, (_, f) => Math.abs(dxAt(f))))
  return { n, E, x, y, s, a, o, cum, ph, snap: donor.snap, pf: donor.pf, arrive: donor.arrive, ent: donor.ent, kind: donor.kind, donorId: donor.id, shift, warpMax: maxDx, clamped, anchors: pts }
}

// the ball's height is not tracked: carried from the snap, in the air between the throw and the arrival, carried again after a catch
export const BALL_GROUND = 0.17, BALL_CARRY = 1.25
export function ballHeight(track, f) {
  if (f <= track.snap) return BALL_GROUND
  let h = lerp(BALL_GROUND, BALL_CARRY, smooth((f - track.snap) / 8))
  if (track.pf != null && track.arrive != null && f >= track.pf && f <= track.arrive) {
    const t = (f - track.pf) / Math.max(1, track.arrive - track.pf), dist = Math.hypot(track.x[track.E - 1][track.arrive] - track.x[track.E - 1][track.pf], track.y[track.E - 1][track.arrive] - track.y[track.E - 1][track.pf])
    h = BALL_CARRY + 4 * Math.min(6, Math.max(1.2, dist * 0.1)) * t * (1 - t)
  } else if (track.kind === 'pass_incomplete' && track.arrive != null && f > track.arrive) h = lerp(BALL_CARRY, BALL_GROUND, smooth((f - track.arrive) / 5))
  return h
}

// ---- names: only what ESPN names, only on the body that plays that role in the template --------------------------------------
// Roles ESPN gave on the newest play (passer, receiver, rusher, sacker, tackler ...) are bound to the template's entity that plays
// the role: the passer to the template's quarterback, the receiver to the offensive player nearest the ball when it arrives, the
// rusher to the offensive player nearest the ball at the end, the sacker and the tacklers to the defenders nearest the ball at the
// end. Anyone ESPN names who cannot be bound is returned in `unbound`: named in the text of the page, not on a body.
export function bindNames(track, who) {
  const end = track.n - 1, E = track.E, ball = E - 1, used = new Set(), bound = [], unbound = []
  const near = (side, f, skip = []) => {
    let best = null
    for (let k = 0; k < ball; k++) {
      if (track.ent[k].side !== side || used.has(k) || skip.includes(k)) continue
      const d = Math.hypot(track.x[k][f] - track.x[ball][f], track.y[k][f] - track.y[ball][f])
      if (!best || d < best.d) best = { k, d }
    }
    return best?.k ?? null
  }
  const qb = [...Array(ball).keys()].find(k => track.ent[k].side === 'O' && track.ent[k].pos === 'QB') ?? null
  const bind = (k, p) => { if (k == null) { unbound.push(p); return } used.add(k); bound.push({ k, role: p.role, name: p.name, jersey: p.jersey, pos: p.pos, team: p.team }) }
  const order = ['passer', 'receiver', 'rusher', 'sacker', 'tackler']
  for (const p of [...(who || [])].sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role))) {
    if (p.role === 'passer') bind(qb != null && !used.has(qb) ? qb : null, p)
    else if (p.role === 'receiver') bind(near('O', track.arrive ?? end, qb != null ? [qb] : []), p)
    else if (p.role === 'rusher') bind(near('O', end), p)
    else if (p.role === 'sacker' || p.role === 'tackler') bind(near('D', end), p)
    else unbound.push(p)
  }
  return { bound, unbound }
}

// Camera framing in closed form. No three.js here: plain numbers, so the same functions run in the page and in a test.
//
// A camera looks along -d (d is the unit vector from the target to the camera) with the up vector +y, as three.js's lookAt does:
//   r = normalise(up x d)  (screen right),  u = d x r  (screen up).
// For a point p and a reference origin o, q = p - o has components qx = q.r, qy = q.u and qd = q.d (towards the camera).
// A camera that looks at o + cx r + cy u from t units further along d sees the point at depth t - qd, offset (qx - cx, qy - cy).
// The point is inside a frustum with half-angle tangents Tx (across) and Ty (up), shrunk by a margin m, when
//     t - qd >= a |qx - cx|   and   t - qd >= b |qy - cy|,      a = 1 / (Tx m),  b = 1 / (Ty m).
// Over all points that is  t >= max(qd + a qx) - a cx,  t >= max(qd - a qx) + a cx  (and the same for y), so the nearest camera that
// holds every point is at the cx where the two meet: cx = (A+ - A-) / 2a, t = (A+ + A-) / 2. Nothing is searched or iterated.

export const NEAR = 1 // every point is at least this far in front of the camera

export function basisOf(d) {
  let rx = d[2], rz = -d[0]
  const l = Math.hypot(rx, rz)
  if (l < 1e-9) { rx = 1; rz = 0 } else { rx /= l; rz /= l }
  const r = [rx, 0, rz]
  return { r, u: [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]] }
}

const tans = (tanY, aspect, margin) => ({ a: 1 / (tanY * aspect * margin), b: 1 / (tanY * margin) })

// pts: flat [x, y, z, ...] of n points. Returns where to look (cx, cy, in the plane through o) and the distance t from that plane.
export function fitView(pts, n, d, tanY, aspect, margin, o) {
  const { r, u } = basisOf(d), { a, b } = tans(tanY, aspect, margin)
  let Ap = -Infinity, Am = -Infinity, Bp = -Infinity, Bm = -Infinity, D = -Infinity
  for (let i = 0; i < n; i++) {
    const x = pts[i * 3] - o[0], y = pts[i * 3 + 1] - o[1], z = pts[i * 3 + 2] - o[2]
    const qx = x * r[0] + y * r[1] + z * r[2], qy = x * u[0] + y * u[1] + z * u[2], qd = x * d[0] + y * d[1] + z * d[2]
    const p1 = qd + a * qx, p2 = qd - a * qx, p3 = qd + b * qy, p4 = qd - b * qy
    if (p1 > Ap) Ap = p1; if (p2 > Am) Am = p2; if (p3 > Bp) Bp = p3; if (p4 > Bm) Bm = p4; if (qd > D) D = qd
  }
  const cx = (Ap - Am) / (2 * a), cy = (Bp - Bm) / (2 * b)
  const t = Math.max((Ap + Am) / 2, (Bp + Bm) / 2, D + NEAR)
  const T = [o[0] + cx * r[0] + cy * u[0], o[1] + cx * r[1] + cy * u[1], o[2] + cx * r[2] + cy * u[2]]
  return { cx, cy, t, T, r, u }
}

// The distance that holds every point when the camera must look at T (not at the best place): the same inequalities with cx, cy given.
export function needDistance(pts, n, d, tanY, aspect, margin, o, T) {
  const { r, u } = basisOf(d), { a, b } = tans(tanY, aspect, margin)
  const cx = (T[0] - o[0]) * r[0] + (T[1] - o[1]) * r[1] + (T[2] - o[2]) * r[2], cy = (T[0] - o[0]) * u[0] + (T[1] - o[1]) * u[1] + (T[2] - o[2]) * u[2]
  let t = -Infinity
  for (let i = 0; i < n; i++) {
    const x = pts[i * 3] - o[0], y = pts[i * 3 + 1] - o[1], z = pts[i * 3 + 2] - o[2]
    const qx = x * r[0] + y * r[1] + z * r[2], qy = x * u[0] + y * u[1] + z * u[2], qd = x * d[0] + y * d[1] + z * d[2]
    const v = Math.max(qd + a * Math.abs(qx - cx), qd + b * Math.abs(qy - cy), qd + NEAR)
    if (v > t) t = v
  }
  return t
}

export const unit = v => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l] }

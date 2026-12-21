// Probe (a measurement, not a gate): is the capture's body orientation `o` the direction the player FACES,
// in the offense-right frame, with 0 = +y and clockwise positive (so downfield for the offense is 90)?
// The verifier proves the page equals the capture; this proves the capture's convention is what the page
// assumes it is. Two one-command refutations of the premise:
//   1. at the snap, the offense's mean facing is near 90 and the defense's near 270;
//   2. a player who is running fast faces roughly the way he runs.
// Usage: node scripts/probe-orientation.mjs [--client <checkout of the client repo>]
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as L from './frames-lib.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const i = process.argv.indexOf('--client')
const CLIENT = path.resolve(i > 0 ? process.argv[i + 1] : path.join(ROOT, '../../../jubilant-bassoon'))
const cap = L.loadCapture({ cache: path.join(ROOT, 'data/.cache'), local: CLIENT })
if (cap.problems.length) { console.error(cap.problems.join('\n')); process.exit(1) }

const rad = d => (d * Math.PI) / 180
const gap = (a, b) => Math.abs(((a - b + 540) % 360) - 180)
const at = { O: [0, 0, 0], D: [0, 0, 0] }
const run = { frames: 0, within45: 0, within90: 0 }
let plays = 0
for (const G of cap.games.values()) for (const it of G.decoded) {
  const pl = it.play, dec = it.dec, n = pl.n, sn = pl.ft.find(f => f[1] === 'SNAP')[0]
  plays++
  for (let k = 0; k < pl.ids.length; k++) {
    if ((pl.nul.o ?? []).includes(k)) continue // the football has no orientation
    const side = pl.clubs[k] === pl.off ? 'O' : 'D', o = dec.o[k][sn] / 10
    at[side][0] += Math.sin(rad(o)); at[side][1] += Math.cos(rad(o)); at[side][2]++
    for (let f = 1; f < n - 1; f++) {
      const dx = dec.x[k][f + 1] - dec.x[k][f - 1], dy = dec.y[k][f + 1] - dec.y[k][f - 1]
      if (Math.hypot(dx, dy) / 100 / 0.2 <= 5) continue // yd/s over two frames
      const heading = ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360, e = gap(dec.o[k][f] / 10, heading)
      run.frames++; if (e < 45) run.within45++; if (e < 90) run.within90++
    }
  }
}
const mean = a => ((Math.atan2(a[0], a[1]) * 180) / Math.PI + 360) % 360, R = a => Math.hypot(a[0], a[1]) / a[2]
console.log(`${plays} plays, ${cap.games.size} games`)
console.log(`at the snap: offense faces ${mean(at.O).toFixed(1)} deg (downfield = 90; n=${at.O[2]}, concentration R=${R(at.O).toFixed(2)}), defense ${mean(at.D).toFixed(1)} deg (downfield for them = 270; n=${at.D[2]}, R=${R(at.D).toFixed(2)})`)
console.log(`player-frames faster than 5 yd/s: ${run.frames}; body within 45 deg of the direction of motion on ${((100 * run.within45) / run.frames).toFixed(1)}%, within 90 deg on ${((100 * run.within90) / run.frames).toFixed(1)}%`)
const ok = Math.abs(mean(at.O) - 90) < 15 && Math.abs(mean(at.D) - 270) < 15 && run.within90 / run.frames > 0.9
console.log(ok ? 'PASS  orientation convention: offense 90, defense 270 at the snap, runners face their motion' : 'FAIL  orientation convention')
process.exit(ok ? 0 : 1)

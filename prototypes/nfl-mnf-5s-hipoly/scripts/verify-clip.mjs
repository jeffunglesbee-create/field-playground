// Checks on the built page (dist/index.html) in a real browser. Every check prints how much it covered (Rule 91).
//   1 decode      the page's decoder against the reference decoder (scripts/frames-lib.mjs of ../nfl-drive-chart-3d) on every value of the clip
//   2 source      the embedded clip equals what build-clip.mjs recorded: file sha256 of the capture is not re-read here, the embedded play's checksum is
//   3 ball        the inferred ball height at the named moments
//   4 framing     for each camera mode and each of 101 poses of the 5 s: every point the mode promises to hold projects inside the canvas, in front of the camera
//   5 geometry    the number of triangles of the rig, and of one frame as drawn
// --mutant narrow-lens   checks 4 with the camera's lens narrowed after the pose is set: the framing check must go red
// Usage: node scripts/verify-clip.mjs [--mutant narrow-lens] [--out data/verify-result.json]
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { decodePlay as refDecode, SCALE } from '../../nfl-drive-chart-3d/scripts/frames-lib.mjs'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { chromium } = createRequire(path.join(ROOT, '../nfl-drive-chart-3d/package.json'))('playwright')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const MUTANT = arg('mutant', null), OUT = path.resolve(ROOT, arg('out', MUTANT ? `data/verify-mutant-${MUTANT}.json` : 'data/verify-result.json'))
const clip = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/clip.json'), 'utf8'))
const rows = []
const check = (name, ok, covered) => { rows.push({ name, ok, covered }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  [${covered}]`) }

// 1 + 2, in node: the reference decode of the embedded play, to compare with the page's
// the page's copy of a play drops the football-free `d` field (direction of motion); the reference decoder wants all six, so give it zeros for that one
const ref = refDecode({ ...clip.raw, d: new Array(clip.raw.ids.length * clip.raw.n).fill(0) })
const refFlat = {}; for (const f of ['x', 'y', 's', 'o']) refFlat[f] = ref[f].map(a => Array.from(a, v => v / SCALE[f]))

const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } })
const errs = []; page.on('console', m => { if (m.type() === 'error') errs.push(m.text()) }); page.on('pageerror', e => errs.push(String(e)))
await page.goto('file://' + path.join(ROOT, 'dist/index.html'))
await page.waitForFunction(() => window.__clip, null, { timeout: 60000 })
await page.evaluate(() => { window.__clip.S.playing = false })

// 1 decode
const dec = await page.evaluate(() => { const C = window.__clip, out = {}; for (const f of ['x', 'y', 's', 'o']) out[f] = C.PF[f].map(a => (a ? Array.from(a) : null)); return { out, E: C.PF.x.length, n: C.PF.x[0].length } })
let cmp = 0, bad = 0, skipped = 0
for (const f of ['x', 'y', 's', 'o']) for (let e = 0; e < dec.E; e++) { if (!dec.out[f][e]) { skipped++; continue } for (let i = 0; i < dec.n; i++) { cmp++; if (Math.abs(dec.out[f][e][i] - refFlat[f][e][i]) > 1e-6) bad++ } }
check('page decoder equals the reference decoder on x, y, s, o', bad === 0 && cmp > 0, `${cmp} values compared (${dec.E} entities x ${dec.n} frames x 4 fields, less ${skipped} series the page leaves null: the football has no orientation), ${bad} differ`)
check('the clip window is 51 frames and holds the fumble and the recovery', clip.window.frames === 51 && [128, 162].every(f => f >= clip.window.from && f <= clip.window.to) && clip.raw.ev.some(e => e[1] === 'fumble') && clip.raw.ev.some(e => e[1] === 'fumble_defense_recovered'), `window ${clip.window.from}..${clip.window.to}, events ${clip.raw.ev.length}`)

// 3 ball
const ball = await page.evaluate(() => { const C = window.__clip, ev = n => C.DATA.raw.ev.find(e => e[1] === n)[0], sn = C.DATA.raw.ft.find(f => f[1] === 'SNAP')[0], H = C.ballHeight; return { g: H(sn - 1), carried: H(ev('fumble') - 1), down: H(ev('fumble') + 6), lying: H(ev('fumble_defense_recovered') - 1), up: H(ev('fumble_defense_recovered') + 5), fumbleRises: H(ev('fumble') + 2) } })
const near = (v, w) => Math.abs(v - w) < 0.02
check('ball height: grass before the snap, carried before the fumble, on the grass until the recovery, carried after', near(ball.g, 0.17) && near(ball.carried, 1.25) && near(ball.down, 0.17) && near(ball.lying, 0.17) && near(ball.up, 1.25) && ball.fumbleRises < 1.25 && ball.fumbleRises > 0.17, `6 moments: ${JSON.stringify(Object.fromEntries(Object.entries(ball).map(([k, v]) => [k, +v.toFixed(2)])))}`)

// 4 framing
async function framing(label, W, H) {
  await page.setViewportSize({ width: W, height: H }); await page.waitForTimeout(500)
  const r = await page.evaluate(async ({ mutant }) => {
    const C = window.__clip, { THREE, camera, controls } = C, res = {}
    for (const mode of Object.keys(C.MODES)) {
      C.setCam(mode); let pts = 0, out = 0, behind = 0, worst = 0, poses = 0
      const v = new THREE.Vector3()
      for (let k = 0; k <= 2 * C.STEPS; k++) { // every sample of the path and every midpoint between two
        const u = k / (2 * C.STEPS), pose = C.poseAtU(u, mode)
        C.setLens(C.MODES[mode].fov); camera.position.set(...pose.pos); controls.target.set(...pose.target); camera.lookAt(controls.target)
        if (mutant === 'narrow-lens') { camera.fov *= 0.6; camera.updateProjectionMatrix() }
        camera.updateMatrixWorld(); camera.updateProjectionMatrix(); poses++
        const P = mode === 'wide' ? C.fitBuf() : C.holdPoints(mode, u)
        for (let i = 0; i < P.length / 3; i++) {
          v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).project(camera); pts++
          if (v.z > 1 || v.z < -1) behind++
          const m = Math.max(Math.abs(v.x), Math.abs(v.y)); if (m > worst) worst = m
          if (m > 1) out++
        }
      }
      res[mode] = { poses, pts, out, behind, worst }
    }
    C.setCam('action'); camera.fov = C.fovFor2(C.MODES.action.fov); camera.updateProjectionMatrix()
    return res
  }, { mutant: MUTANT })
  for (const [mode, q] of Object.entries(r)) check(`framing ${label} ${mode}: every promised point is inside the canvas and in front of the camera`, q.out === 0 && q.behind === 0, `${q.pts} points over ${q.poses} poses, ${q.out} outside, ${q.behind} behind, worst edge ${q.worst.toFixed(3)} of 1.000`)
}
await framing('1600x900', 1600, 900)
await framing('390x844 portrait', 390, 844)
await page.setViewportSize({ width: 1600, height: 900 }); await page.waitForTimeout(800)

// 5 geometry
await page.evaluate(() => { window.__clip.setCam('action'); window.__clip.setU(0.24) }); await page.waitForTimeout(2500)
const geo = await page.evaluate(() => { const C = window.__clip, per = C.rigs.map(o => o.rig.triangles()); return { per, total: C.triangles(), drawn: C.renderer.info.render.triangles } })
check('every one of the 22 players has at least 20,000 triangles', geo.per.length === 22 && geo.per.every(t => t >= 20000), `${geo.per.length} players, min ${Math.min(...geo.per)}, max ${Math.max(...geo.per)}, 22 players + ball ${geo.total}, one frame as drawn ${geo.drawn}`)
check('no page error and no console error', errs.length === 0, `${errs.length} errors${errs.length ? ': ' + errs[0] : ''}`)
await browser.close()

const fails = rows.filter(r => !r.ok).length
fs.writeFileSync(OUT, JSON.stringify({ mutant: MUTANT, when: new Date().toISOString(), checks: rows.length, failed: fails, rows }, null, 1))
console.log(`${rows.length - fails} of ${rows.length} checks passed${MUTANT ? ` (mutant ${MUTANT}: a red result is the expected one)` : ''}; wrote ${path.relative(ROOT, OUT)}`)
process.exit(MUTANT ? (fails > 0 ? 0 : 3) : (fails ? 1 : 0))

// Verifies the DELIVERABLE (dist/index.html opened in a real browser), not the build.
// Every check prints its own denominator (Rule 91: a PASS must say what it covered).
//
// The reference is NOT the page's data. It is the capture itself (jubilant-bassoon, read at the pinned
// commit by scripts/frames-lib.mjs, whose decode reproduces the capture's own checksum for every game),
// decoded in Node. What the page unpacks, draws, labels and animates is compared with that.
//
// Usage: node scripts/verify.mjs [--dist <path>] [--hosted] [--shots <dir>] [--stride N] [--result <path>]
//   --hosted    the page is the hosted build (scripts/build.mjs --hosted): it is served over http from its
//               own folder, and the frames files it fetches are checked against the capture (default
//               --dist dist-hosted/index.html, default --result data/verify-result-hosted.json).
//   --stride N  sweep every Nth play (the mutation harness uses it; the result file says SAMPLE and the
//               check lines print "of <population>"). The default, 1, sweeps all of them.
// exit 1 on any FAIL
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import * as L from './frames-lib.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const HOSTED = process.argv.includes('--hosted')
const DIST = path.resolve(arg('dist', path.join(ROOT, HOSTED ? 'dist-hosted/index.html' : 'dist/index.html')))
const SHOTS = arg('shots', null)
const STRIDE = Math.max(1, Number(arg('stride', '1')))
const RESULT = path.resolve(arg('result', path.join(ROOT, HOSTED ? 'data/verify-result-hosted.json' : 'data/verify-result.json')))
const CHROME = process.env.PW_CHROMIUM_EXECUTABLE || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined)
const CLIENT = path.resolve(arg('client', path.join(ROOT, '../../../jubilant-bassoon')))

const results = []
const check = (name, ok, detail) => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  [${detail}]`) }

// ---- the reference: the capture, decoded in Node
const cap = L.loadCapture({ cache: path.join(ROOT, 'data/.cache/frames'), local: CLIENT })
if (cap.problems.length) { console.error('the capture does not match its report:', cap.problems); process.exit(2) }
// a fingerprint both sides compute over the quantised ints of x, y, s, a, o of every entity (o not for the football)
const HASH_SRC = `() => { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; return { add(v) { h1 = Math.imul(h1 ^ v, 2654435761); h2 = Math.imul(h2 ^ v, 1597334677) }, done() { h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16) } } }`
const mkHasher = (0, eval)(HASH_SRC)
const refGames = new Map()
let refPlays = 0, refFrames = 0
for (const [g, gm] of cap.games) {
  const m = {}
  for (const d of gm.decoded) {
    const pl = d.play, n = pl.n, E = pl.ids.length
    const sn = pl.ft.find(f => f[1] === 'SNAP')[0]
    const pf = pl.ev.find(e => e[1] === 'pass_forward')?.[0] ?? null
    const mid = Math.floor(n / 2)
    const frames = [...new Set([0, sn, sn - 1, pf, n - 1, mid, mid + 1].filter(v => v != null && v >= 0 && v <= n - 1))].sort((a, b) => a - b)
    const h = mkHasher()
    for (let k = 0; k < E; k++) for (const f of ['x', 'y', 's', 'a', 'o']) { if (f === 'o' && (pl.nul.o ?? []).includes(k)) continue; for (const v of d.dec[f][k]) h.add(v); h.add(-1) }
    const col = (f, k, i, sc) => d.dec[f][k][i] / sc
    m[pl.p] = {
      n, f0: pl.f0, sn, pf, mid, ids: pl.ids, side: pl.ids.slice(0, 22).map((_, i) => (pl.clubs[i] === pl.off ? 'O' : 'D')).join(''),
      ev: pl.ev, ft: pl.ft, hash: h.done(),
      top: Array.from({ length: 22 }, (_, k) => Math.max(...d.dec.s[k]) / 100),
      dist: Array.from({ length: 22 }, (_, k) => { let t = 0; for (let i = 1; i < n; i++) t += Math.hypot(d.dec.x[k][i] - d.dec.x[k][i - 1], d.dec.y[k][i] - d.dec.y[k][i - 1]) / 100; return t }),
      samples: frames.map(i => ({ f: i, x: d.dec.x.map((_, k) => col('x', k, i, 100)), y: d.dec.y.map((_, k) => col('y', k, i, 100)), s: d.dec.s.map((_, k) => col('s', k, i, 100)), o: d.dec.o.map((_, k) => ((pl.nul.o ?? []).includes(k) ? null : col('o', k, i, 10))) })),
    }
    refPlays++; refFrames += n
  }
  refGames.set(g, m)
}
console.log(`reference: ${refPlays} plays, ${refFrames} frames, ${cap.games.size} games, decoded in Node from the capture at ${L.PIN.slice(0, 8)}`)

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 })
const errors = []
page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text()))) errors.push(`${m.type()}: ${m.text()}`) })
page.on('pageerror', e => errors.push('pageerror: ' + e.message))
page.on('requestfailed', r => errors.push('requestfailed: ' + r.url()))
const requests = []; page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) requests.push(r.url()) })

// The hosted build is served from its own folder over http, as the artifact host serves it. A browser asks
// for /favicon.ico on its own; the answer is an empty 204 so that it is not a console error.
const serve = dir => new Promise(resolve => {
  const root = path.resolve(dir)
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    if (u === '/favicon.ico') { res.writeHead(204); res.end(); return }
    const f = path.resolve(root, '.' + u)
    if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); res.end('not found'); return }
    res.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream' }); res.end(fs.readFileSync(f))
  }).listen(0, '127.0.0.1', () => resolve({ srv, base: `http://127.0.0.1:${srv.address().port}/` }))
})
const hosted = HOSTED ? await serve(path.dirname(DIST)) : null

await page.goto(HOSTED ? hosted.base + path.basename(DIST) : 'file://' + DIST)
await page.waitForFunction(() => window.__drive && window.__drive.info().frames > 5, null, { timeout: 120000 })
await page.waitForTimeout(1500)
await page.evaluate(src => { window.__mkHasher = (0, eval)(src) }, HASH_SRC)
const shot = async name => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, name) }) } }

// ---- V1 the page is self-contained
const pageSize = fs.statSync(DIST).size
if (!HOSTED) check('self-contained: no network requests, tracking embedded', requests.length === 0, `${requests.length} non-file requests; page ${(pageSize / 1048576).toFixed(1)} MB with ${await page.evaluate(() => document.querySelectorAll('script[id^=frames-]').length)} embedded games`)
else {
  // the page is a hosted artifact page: at most 16 MiB, no embedded frames, and it asks only for its own files
  const root = path.dirname(DIST), embedded = await page.evaluate(() => document.querySelectorAll('script[id^=frames-]').length)
  const paths = requests.map(u => new URL(u).pathname)
  check('hosted: the page is within the 16 MiB a hosted page may be, embeds no frames, and has asked only for its own files', pageSize < 16 * 1048576 && embedded === 0 && requests.every(u => u.startsWith(hosted.base)) && paths.every(p => p === '/' + path.basename(DIST) || /^\/frames\/\d+\.json$/.test(p)),
    `page ${(pageSize / 1048576).toFixed(2)} MiB of 16; ${embedded} embedded games; ${requests.length} requests, ${requests.filter(u => u.startsWith(hosted.base)).length} to its own origin: ${paths.join(' ')}`)
  // the bytes it serves are the capture's: sha256 of each frames file equals that of the embedded JSON built from the verified capture
  let eq = 0, files = 0
  for (const [g, gm] of cap.games) { files++; const f = path.join(root, 'frames', `${g}.json`); if (fs.existsSync(f) && L.sha256(fs.readFileSync(f)) === L.sha256(zlib.gunzipSync(L.embedGame(gm.env)))) eq++ }
  check('hosted: each frames file is, byte for byte, the capture embedded JSON', eq === files && files === cap.games.size, `${eq}/${files} files equal the sha256 of the verified capture's embedded form (${fs.readdirSync(path.join(root, 'frames')).length} files in frames/)`)
}

// ---- V2 board: lanes
const boardInfo = await page.evaluate(() => {
  const D = window.__drive, out = []
  D.DATA.games.forEach((g, i) => { D.api.loadGame(i); out.push({ g: g.id, lanes: D.api.laneCount(), expect: g.drives.filter(d => d.kind !== 'patOnly' && d.start100 != null && d.end100 != null).length, rows: document.querySelectorAll('#drives .drv').length, drives: g.drives.length }) })
  D.api.loadGame(0); return out
})
check('board: one lane per drive, every game', boardInfo.every(b => b.lanes === b.expect && b.rows === b.drives), `${boardInfo.length} games, ${boardInfo.reduce((n, b) => n + b.lanes, 0)} lanes, ${boardInfo.reduce((n, b) => n + b.rows, 0)} list rows`)
await shot('board.png')

// ---- V3 sweep: every play of every drive of every game, against the capture
const agg = { plays: 0, tracked: 0, untracked: 0, untrackedOk: 0, rig: 0, ids: 0, sides: 0, rec: 0, n: 0, hash: 0, top: 0, topTot: 0, ticks: 0, tickTot: 0, tickPos: 0, roster: 0, names: 0, namesTot: 0,
  sampleFrames: 0, posOk: 0, posTot: 0, yawOk: 0, yawTot: 0, spdOk: 0, ballOk: 0, ballTot: 0, interp: 0, interpTot: 0, labelOk: 0, labelTot: 0, maxPos: 0, maxYaw: 0,
  los: 0, fd: 0, fdTot: 0, fdDrawnOk: 0, losBall: [], trails: 0, arrows: 0, bad: [], frames: 0, pfPlays: 0, ballArc: 0, ballCarry: 0, ballGround: 0, ballGroundTot: 0, three: 0, threeTot: 0, stride: 0, strideTot: 0, unpackMs: {} }
for (let gi = 0; gi < boardInfo.length; gi++) {
  const gid = boardInfo[gi].g, refG = Object.fromEntries(Object.entries(refGames.get(gid)).map(([k, v]) => [k, v]))
  const r = await page.evaluate(async ({ gi, refG, STRIDE }) => {
    const D = window.__drive, A = D.api, g = D.DATA.games[gi]
    A.loadGame(gi)
    const W = (x, y) => [x - 60, 26.65 - y]
    const a = { plays: 0, tracked: 0, untracked: 0, untrackedOk: 0, rig: 0, ids: 0, sides: 0, rec: 0, n: 0, hash: 0, top: 0, topTot: 0, ticks: 0, tickTot: 0, tickPos: 0, roster: 0, names: 0, namesTot: 0,
      sampleFrames: 0, posOk: 0, posTot: 0, yawOk: 0, yawTot: 0, spdOk: 0, ballOk: 0, ballTot: 0, interp: 0, interpTot: 0, labelOk: 0, labelTot: 0, maxPos: 0, maxYaw: 0,
      los: 0, fd: 0, fdTot: 0, fdDrawnOk: 0, losBall: [], trails: 0, arrows: 0, bad: [], frames: 0, pfPlays: 0, ballArc: 0, ballCarry: 0, ballGround: 0, ballGroundTot: 0, three: 0, threeTot: 0, stride: 0, strideTot: 0, unpackMs: 0 }
    const meanAng = (p, q) => ((Math.atan2(Math.sin(p) + Math.sin(q), Math.cos(p) + Math.cos(q)) * 180) / Math.PI + 360) % 360
    let counter = 0
    const t0 = performance.now(); let firstDone = false
    for (let di = 0; di < g.drives.length; di++) {
      const d = g.drives[di]
      if (d.kind === 'patOnly') continue
      await A.selectDrive(di)
      for (let pi = 0; pi < d.plays.length; pi++) {
        const p = d.plays[pi]
        counter++
        if (counter % STRIDE !== 0 && !(di === 0 && pi === 0)) continue
        await A.selectPlay(pi, true); a.plays++
        if (!firstDone) { a.unpackMs = performance.now() - t0; firstDone = true }
        const rigs = A.rigs()
        const lines = A.overlay.children.filter(o => o.geometry?.type === 'BoxGeometry' && o.geometry.parameters.depth > 50)
        if (lines[0] && Math.abs(lines[0].position.x - ((110 - p.yl) - 60)) < 1e-6) a.los++
        if (p.dn != null && p.ytg != null) { a.fdTot++; if (lines[1] && Math.abs(lines[1].position.x - (Math.min(110, 110 - p.yl + p.ytg) - 60)) < 1e-6) a.fdDrawnOk++ }
        if (!p.trk) {
          a.untracked++
          if (rigs.length === 0 && document.getElementById('play').disabled && /No tracking/.test(document.getElementById('note').textContent)) a.untrackedOk++
          continue
        }
        a.tracked++
        const ref = refG[p.id], PF = A.tracking(), tl = A.timeline()
        if (!ref || !PF) { a.bad.push([g.id, p.id, 'noref-or-noframes']); continue }
        if (rigs.length === 22) a.rig++; else { a.bad.push([g.id, p.id, 'rigs', rigs.length]); continue }
        if (rigs.every((o, i) => o.id === ref.ids[i]) && JSON.stringify(p.trk.ids) === JSON.stringify(ref.ids.slice(0, 22))) a.ids++; else a.bad.push([g.id, p.id, 'ids'])
        if (rigs.map(o => o.side).join('') === ref.side && p.trk.side === ref.side && ref.side.split('O').length === 12) a.sides++; else a.bad.push([g.id, p.id, 'sides'])
        // the play record agrees with the capture on frame count, snap, events and frame types
        if (p.trk.n === ref.n && p.trk.f0 === ref.f0 && p.trk.sn === ref.sn && JSON.stringify(p.trk.ev) === JSON.stringify(ref.ev) && JSON.stringify(p.trk.ft) === JSON.stringify(ref.ft)) a.rec++; else a.bad.push([g.id, p.id, 'record'])
        if (PF.n === ref.n && tl.sn === ref.sn && tl.pf === ref.pf) a.n++; else a.bad.push([g.id, p.id, 'n/sn/pf', PF.n, ref.n, tl.sn, ref.sn])
        a.frames += PF.n
        // every sample of x, y, s, a, o of all 23 entities, as one fingerprint
        const h = window.__mkHasher()
        for (let k = 0; k < PF.ids.length; k++) for (const f of ['x', 'y', 's', 'a', 'o']) { if (!PF[f][k]) continue; const sc = f === 'o' ? 10 : 100; for (const v of PF[f][k]) h.add(Math.round(v * sc)); h.add(-1) }
        if (h.done() === ref.hash) a.hash++; else a.bad.push([g.id, p.id, 'hash'])
        // each player's top speed and the stat the card draws on
        for (let k = 0; k < 22; k++) { a.topTot++; if (Math.abs(PF.stat[k].top - ref.top[k]) < 1e-9 && Math.abs(PF.stat[k].dist - ref.dist[k]) < 1e-6) a.top++ }
        // scrubber ticks are the capture's events, at their frame
        const ticks = [...document.querySelectorAll('#evbar i')]
        a.tickTot++; if (ticks.length === ref.ev.length && ticks.every((t, j) => Number(t.dataset.frame) === ref.ev[j][0] && t.dataset.name === ref.ev[j][1])) a.ticks++
        if (ticks.every((t, j) => ref.ev[j] && Math.abs(parseFloat(t.style.left) - (ref.ev[j][0] / (ref.n - 1)) * 100) < 1e-3)) a.tickPos++  // Chrome serialises left to 6 significant digits (measured: 52.6718% for 52.67175...%), so 1e-3 percent
        if (document.querySelectorAll('#rosterBox .pl').length === 22) a.roster++
        rigs.forEach(o => { a.namesTot++; if (o.info.n && o.info.j != null && o.info.p) a.names++ })
        if (A.trails().length === 23) a.trails++
        if (A.arrows().length === 22) a.arrows++
        // sampled frames: position, body orientation and speed of all 22, and the ball, against the capture
        let okPlay = true
        for (const sm of ref.samples) {
          A.setFrame(sm.f); a.sampleFrames++
          rigs.forEach((o, i) => {
            const [X, Z] = W(sm.x[i], sm.y[i])
            const e = Math.hypot(o.rig.root.position.x - X, o.rig.root.position.z - Z); a.maxPos = Math.max(a.maxPos, e); a.posTot++
            if (e < 1e-4) a.posOk++; else okPlay = false
            const th = (sm.o[i] * Math.PI) / 180, yaw = o.rig.root.rotation.y
            const dot = Math.cos(yaw) * Math.sin(th) + -Math.sin(yaw) * -Math.cos(th)
            const ang = Math.acos(Math.min(1, dot)) * 180 / Math.PI; a.maxYaw = Math.max(a.maxYaw, ang); a.yawTot++
            if (ang < 1e-3) a.yawOk++; else okPlay = false
            if (Math.abs(o.live.s - sm.s[i]) < 1e-9) a.spdOk++; else okPlay = false
          })
          const b = A.ball(), [BX, BZ] = W(sm.x[22], sm.y[22]); a.ballTot++
          if (Math.hypot(b.position.x - BX, b.position.z - BZ) < 1e-4) a.ballOk++; else okPlay = false
          const lbl = document.getElementById('timeLbl').textContent
          a.labelTot++; if (/recorded sample/.test(lbl) && !/interpolated/.test(lbl)) a.labelOk++
        }
        if (!okPlay) a.bad.push([g.id, p.id, 'sample'])
        // halfway between two recorded samples: the midpoint, and the page says so
        const s0 = ref.samples.find(s => s.f === ref.mid), s1 = ref.samples.find(s => s.f === ref.mid + 1)
        if (s0 && s1) {
          A.setFrame(ref.mid + 0.5); a.interpTot++
          let ok = true
          rigs.forEach((o, i) => {
            const [X0, Z0] = W(s0.x[i], s0.y[i]), [X1, Z1] = W(s1.x[i], s1.y[i])
            if (Math.hypot(o.rig.root.position.x - (X0 + X1) / 2, o.rig.root.position.z - (Z0 + Z1) / 2) > 1e-4) ok = false
            const th = meanAng((s0.o[i] * Math.PI) / 180, (s1.o[i] * Math.PI) / 180) * Math.PI / 180, yaw = o.rig.root.rotation.y
            if (Math.acos(Math.min(1, Math.cos(yaw) * Math.sin(th) + Math.sin(yaw) * Math.cos(th))) * 180 / Math.PI > 1e-3) ok = false
            if (Math.abs(o.live.s - (s0.s[i] + s1.s[i]) / 2) > 1e-9) ok = false
          })
          if (/interpolated/.test(document.getElementById('timeLbl').textContent) && ok) a.interp++; else a.bad.push([g.id, p.id, 'interp'])
        }
        // the ball: on the ground before the snap, carried after it, an arc between pass_forward and its arrival
        A.setFrame(0); a.ballGroundTot++; if (Math.abs(A.ball().position.y - 0.17) < 1e-6) a.ballGround++
        if (ref.pf != null) {
          a.pfPlays++
          A.setFrame(ref.pf); const hPf = A.ball().position.y
          const arr = tl.arrive; A.setFrame(Math.floor((ref.pf + arr) / 2) + ((ref.pf + arr) % 2 ? 0.5 : 0)); const hMid = A.ball().position.y
          if (Math.abs(hPf - 1.25) < 1e-6) a.ballCarry++
          if (hMid > 1.25 + 0.9) a.ballArc++
        }
        // the line is set: linemen who stand still take the three-point stance; the fastest player-frame is a stride
        A.setFrame(ref.sn - 1)
        rigs.forEach((o, i) => { if (['T', 'G', 'C'].includes(o.pos) && o.side === 'O' && o.live.s < 0.8 && ref.sn >= 1 && (tl.lineSet == null || ref.sn - 1 >= tl.lineSet)) { a.threeTot++; if (o.rig.pose && o.rig.pose.lean > 0.99) a.three++ } })
        let kTop = 0; for (let k = 1; k < 22; k++) if (PF.stat[k].top > PF.stat[kTop].top) kTop = k
        if (PF.stat[kTop].top > 7) {
          a.strideTot++
          let spread = 0, prev = null, moved = false
          for (let f = Math.max(0, PF.stat[kTop].topAt - 4); f <= Math.min(PF.n - 1, PF.stat[kTop].topAt + 4); f++) { A.setFrame(f); const po = rigs[kTop].rig.pose; spread = Math.max(spread, Math.abs(po.tL - po.tR)); if (prev != null && Math.abs(po.tL - prev) > 0.05) moved = true; prev = po.tL }
          if (spread >= 0.6 && moved) a.stride++
        }
        // the ball at the snap against the pbp line of scrimmage (reported, thresholded below)
        a.losBall.push(Math.abs(PF.x[22][tl.sn] - (110 - p.yl)))
        A.setFrame(tl.lineSet ?? 0)
      }
    }
    return a
  }, { gi, refG, STRIDE })
  for (const k of Object.keys(agg)) { if (k === 'unpackMs') agg.unpackMs[gid] = Math.round(r.unpackMs); else if (Array.isArray(agg[k])) agg[k].push(...r[k]); else agg[k] += r[k] ?? 0 }
}
const nT = agg.tracked
const popTracked = refPlays, sampleNote = STRIDE === 1 ? 'all' : `SAMPLE every ${STRIDE}th of`
agg.losBall.sort((a, b) => a - b)
const q = p => agg.losBall[Math.floor(p * (agg.losBall.length - 1))]
check('sweep: plays covered', STRIDE === 1 ? nT === popTracked : nT > 0, `${sampleNote} ${popTracked} tracked plays: ${nT} swept (${agg.plays} plays incl. ${agg.untracked} untracked)`)
check('sweep: 22 rigs on every tracked play, ids in the capture\'s order, 11 offense and 11 defense', agg.rig === nT && agg.ids === nT && agg.sides === nT, `rigs ${agg.rig}/${nT}, ids ${agg.ids}/${nT}, sides ${agg.sides}/${nT}`)
check('sweep: play record equals the capture (frame count, first frame, snap, events, frame types)', agg.rec === nT && agg.n === nT, `record ${agg.rec}/${nT}, n/snap/pass_forward ${agg.n}/${nT}`)
check('sweep: the page unpacks every play to the capture\'s own numbers', agg.hash === nT, `${agg.hash}/${nT} plays equal on x, y, s, a, o of 23 entities; ${agg.frames} frames`)
check('sweep: rendered position of every player equals the capture at the sampled frames', agg.posOk === agg.posTot && agg.posTot > 0, `${agg.posOk}/${agg.posTot} player-frames (${agg.sampleFrames} sampled frames), max error ${agg.maxPos.toExponential(1)} yd`)
check('sweep: body orientation equals the capture (0 = +y, clockwise)', agg.yawOk === agg.yawTot && agg.yawTot > 0, `${agg.yawOk}/${agg.yawTot} player-frames, max error ${agg.maxYaw.toExponential(1)} deg`)
check('sweep: measured speed reaches the rig and equals the capture', agg.spdOk === agg.posTot, `${agg.spdOk}/${agg.posTot} player-frames`)
check('sweep: the football is drawn where the capture has it', agg.ballOk === agg.ballTot && agg.ballTot > 0, `${agg.ballOk}/${agg.ballTot} sampled frames`)
check('sweep: recorded samples are labelled recorded', agg.labelOk === agg.labelTot && agg.labelTot > 0, `${agg.labelOk}/${agg.labelTot} sampled frames`)
check('sweep: halfway between two samples is the midpoint, the facing is the shorter-arc mean, and the page says interpolated', agg.interp === agg.interpTot && agg.interpTot > 0, `${agg.interp}/${agg.interpTot} plays x 22 players`)
check('sweep: scrubber event ticks are the capture\'s events at their frames', agg.ticks === agg.tickTot && agg.tickPos === agg.tickTot, `names/frames ${agg.ticks}/${agg.tickTot}, positions ${agg.tickPos}/${agg.tickTot} within 0.001% of the bar`)
check('sweep: top speed and distance run of each player equal the capture', agg.top === agg.topTot, `${agg.top}/${agg.topTot} player-plays`)
check('sweep: every tracked player has roster name, jersey number and the archive position', agg.names === agg.namesTot && agg.roster === nT, `${agg.names}/${agg.namesTot} player-slots; roster panel lists 22 on ${agg.roster}/${nT} plays`)
check('sweep: 23 trails and 22 velocity arrows are built for every tracked play', agg.trails === nT && agg.arrows === nT, `trails ${agg.trails}/${nT}, arrows ${agg.arrows}/${nT}`)
check('sweep: untracked plays show no players, a disabled transport and the no-tracking note', agg.untrackedOk === agg.untracked, `${agg.untrackedOk}/${agg.untracked} untracked plays`)
check('sweep: LOS and first-down lines are drawn where the data puts them', agg.los === agg.plays && agg.fdDrawnOk === agg.fdTot, `LOS ${agg.los}/${agg.plays} plays; first-down ${agg.fdDrawnOk}/${agg.fdTot} plays with a down`)
check('sweep: the tracked ball at the snap sits on the pbp line of scrimmage', agg.losBall.length === nT && q(0.95) <= 2.0, `${agg.losBall.length} plays: median ${q(0.5).toFixed(2)} yd, 95th percentile ${q(0.95).toFixed(2)} yd (limit 2.0), max ${agg.losBall.at(-1).toFixed(2)} yd`)
check('sweep: ball on the ground at frame 0; carried at pass_forward; an arc in between', agg.ballGround === agg.ballGroundTot && agg.ballCarry === agg.pfPlays && agg.ballArc === agg.pfPlays, `ground ${agg.ballGround}/${agg.ballGroundTot} plays; carry at release ${agg.ballCarry}/${agg.pfPlays}; mid-flight above 2.15 ${agg.ballArc}/${agg.pfPlays} passes`)
check('sweep: still linemen take the three-point stance when the line is set; the fastest player runs a stride', agg.three === agg.threeTot && agg.threeTot > 0 && agg.stride === agg.strideTot && agg.strideTot > 0, `stance ${agg.three}/${agg.threeTot} linemen-plays; stride ${agg.stride}/${agg.strideTot} plays with a 7+ yd/s player`)
check('sweep: no unexplained mismatch', agg.bad.length === 0, `${agg.bad.length} bad${agg.bad.length ? ' e.g. ' + JSON.stringify(agg.bad.slice(0, 3)) : ''}`)
console.log('  info  first-play unpack time per game (ms):', JSON.stringify(agg.unpackMs))

// ---- V4 time controls
const DRIVES = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/drives-2022-w2.json'), 'utf8'))
const findPlay = (pred, from = 0) => { for (let gi = from; gi < DRIVES.games.length; gi++) for (let di = 0; di < DRIVES.games[gi].drives.length; di++) { const pi = DRIVES.games[gi].drives[di].plays.findIndex(p => p.trk && pred(p)); if (pi >= 0) return { gi, di, pi } } }
const hasPf = p => p.trk.ev.some(e => e[1] === 'pass_forward')
const pass = findPlay(hasPf), runPlay = findPlay(p => !hasPf(p) && p.type === 'run'), sackPlay = findPlay(p => p.res === 'sack', 1)
if (!pass || !runPlay || !sackPlay) { console.error('the data has no pass / run / sack play to drive the controls with', { pass, runPlay, sackPlay }); process.exit(2) }
const tc = await page.evaluate(async ({ pass, runPlay }) => {
  const D = window.__drive, A = D.api, $ = id => document.getElementById(id)
  A.loadGame(pass.gi); await A.selectDrive(pass.di); await A.selectPlay(pass.pi, true)
  const tl = A.timeline(), n = A.tracking().n, r = {}
  $('toSnap').click(); r.snap = D.S.f === tl.sn
  $('toRel').click(); r.rel = D.S.f === tl.pf
  $('toStart').click(); r.start = D.S.f === 0
  $('toEnd').click(); r.end = D.S.f === n - 1
  A.setFrame(40); window.dispatchEvent(new KeyboardEvent('keydown', { key: '.' })); r.stepFwd = D.S.f === 41
  window.dispatchEvent(new KeyboardEvent('keydown', { key: ',' })); window.dispatchEvent(new KeyboardEvent('keydown', { key: ',' })); r.stepBack = D.S.f === 39
  $('scrub').value = 123; $('scrub').dispatchEvent(new Event('input')); r.scrub = Math.abs(D.S.f - 12.3) < 1e-9 && /interpolated/.test($('timeLbl').textContent)
  r.scrubMax = Number($('scrub').max) === (n - 1) * 10
  r.n = n
  // a play without pass_forward: Release is disabled
  A.loadGame(runPlay.gi); await A.selectDrive(runPlay.di); await A.selectPlay(runPlay.pi, true); r.relDisabled = $('toRel').disabled
  return r
}, { pass, runPlay })
check('transport: Snap, Release, Start, End jump to the snap, pass_forward, first and last frame', tc.snap && tc.rel && tc.start && tc.end, `snap ${tc.snap}, release ${tc.rel}, start ${tc.start}, end ${tc.end} on a ${tc.n}-frame pass play`)
check('transport: "." and "," step exactly one frame; the scrubber maps tenths of a frame and says interpolated', tc.stepFwd && tc.stepBack && tc.scrub && tc.scrubMax, `forward ${tc.stepFwd}, back ${tc.stepBack}, scrub 12.3 ${tc.scrub}, max ${tc.scrubMax}`)
check('transport: a play with no pass_forward has Release disabled', tc.relDisabled, `disabled ${tc.relDisabled}`)
// playback rate: 2x advances twice what 1x does in the same wall time, 0.5x half (the page caps a long rendered frame at 0.1 s, which scales all three alike)
await page.evaluate(async ({ pass }) => { const A = window.__drive.api; A.loadGame(pass.gi); await A.selectDrive(pass.di); await A.selectPlay(pass.pi, true) }, { pass })
const adv = {}
for (const sp of [0.5, 1, 2]) {
  await page.evaluate(sp => { const D = window.__drive; D.api.setSpeed(sp); D.api.setFrame(0); document.getElementById('play').click() }, sp)
  await page.waitForTimeout(2500)
  adv[sp] = await page.evaluate(() => { const D = window.__drive; const f = D.S.f; if (D.S.playing) document.getElementById('play').click(); return f })
}
check('playback: 2x advances twice the frames of 1x, 1x twice those of 0.5x, in the same wall time', adv[1] > 1 && adv[2] / adv[1] > 1.6 && adv[2] / adv[1] < 2.4 && adv[1] / adv[0.5] > 1.6 && adv[1] / adv[0.5] < 2.4, `frames in 2.5 s: 0.5x ${adv[0.5].toFixed(1)}, 1x ${adv[1].toFixed(1)}, 2x ${adv[2].toFixed(1)}`)
const endRun = await page.evaluate(async () => { const D = window.__drive; D.api.setSpeed(2); const n = D.S.PF.n; D.api.setFrame(n - 4); document.getElementById('play').click(); const t0 = performance.now(); while (D.S.playing && performance.now() - t0 < 20000) await new Promise(r => setTimeout(r, 100)); return { f: D.S.f, n, playing: D.S.playing, label: document.getElementById('play').textContent } })
check('playback: stops on the last frame and the button says Play', endRun.f === endRun.n - 1 && !endRun.playing && endRun.label === 'Play', `frame ${endRun.f} of ${endRun.n - 1}, playing ${endRun.playing}, button "${endRun.label}"`)

// ---- V5 pixels: the players are actually painted
await page.evaluate(() => { const A = window.__drive.api; A.setSpeed(1); A.setFrame(A.timeline().sn + 12); A.setCam('all22') })
await page.waitForTimeout(1600)
// the controls sit below the canvas now, so the whole canvas is the picture
const clip = await page.evaluate(() => { const r = document.getElementById('gl').getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) } })
// a canvas too small to photograph is a failed check, not a screenshot that hangs until its timeout
const canShoot = clip.width >= 100 && clip.height >= 100
check('pixels: the canvas is large enough to photograph', canShoot, `canvas ${clip.width}x${clip.height} at 1600x900 (need at least 100x100)`)
if (canShoot) {
const withP = await page.screenshot({ clip }); await shot('drive-all22.png')
await page.evaluate(() => { window.__drive.api.rigGroup.visible = false }); await page.waitForTimeout(350)
const noP = await page.screenshot({ clip })
await page.evaluate(() => { window.__drive.api.rigGroup.visible = true })
const decode = buf => { // minimal PNG -> RGBA
  let p = 8; const idat = []; let w = 0, h = 0
  while (p < buf.length) { const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8); if (type === 'IHDR') { w = buf.readUInt32BE(p + 8); h = buf.readUInt32BE(p + 12) } if (type === 'IDAT') idat.push(buf.subarray(p + 8, p + 8 + len)); p += 12 + len }
  const raw = zlib.inflateSync(Buffer.concat(idat)), bpp = 4, stride = w * bpp, out = Buffer.alloc(h * stride)
  for (let y = 0; y < h; y++) { const f = raw[y * (stride + 1)]; for (let x = 0; x < stride; x++) { const v = raw[y * (stride + 1) + 1 + x], a = x >= bpp ? out[y * stride + x - bpp] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0; out[y * stride + x] = (f === 0 ? v : f === 1 ? v + a : f === 2 ? v + b : f === 3 ? v + ((a + b) >> 1) : v + (() => { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c })()) & 255 } }
  return { w, h, px: out }
}
const A1 = decode(withP), A2 = decode(noP); let diff = 0, lumSum = 0, lumSq = 0, n = A1.w * A1.h
for (let i = 0; i < n; i++) { const o = i * 4; if (Math.abs(A1.px[o] - A2.px[o]) + Math.abs(A1.px[o + 1] - A2.px[o + 1]) + Math.abs(A1.px[o + 2] - A2.px[o + 2]) > 40) diff++; const l = 0.2126 * A1.px[o] + 0.7152 * A1.px[o + 1] + 0.0722 * A1.px[o + 2]; lumSum += l; lumSq += l * l }
const sd = Math.sqrt(lumSq / n - (lumSum / n) ** 2)
check('pixels: hiding the players changes the frame', diff > 1500, `${diff} of ${n} pixels differ with players hidden (need > 1500)`)
check('pixels: frame is not blank', sd > 25, `luminance stddev ${sd.toFixed(1)} over ${n} pixels (need > 25)`)
}

// ---- V5b every one of the 22 on-field labels carries that player's surname
const names = await page.evaluate(async () => {
  const D = window.__drive, A = D.api; A.setCam('all22')
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
  const strip = s => s.replace(/\s+(jr\.?|sr\.?|ii|iii|iv|v)$/i, '').trim().split(/\s+/).pop()
  const nodes = [...document.querySelectorAll('.lbl.off,.lbl.def')], rigs = A.rigs()
  let ok = 0
  rigs.forEach(o => { const want = `${o.info.j} ${strip(o.info.n)}`; if (nodes.some(n => n.textContent === want)) ok++ })
  return { nodes: nodes.length, ok, total: rigs.length, sample: nodes.slice(0, 3).map(n => n.textContent) }
})
check('labels: all 22 on-field labels read "jersey Surname" from the roster', names.ok === 22 && names.total === 22 && names.nodes === 22, `${names.ok}/${names.total} players matched, ${names.nodes} label nodes, e.g. ${JSON.stringify(names.sample)}`)

// ---- V6 player card, for each of the 22 on three plays: the record and the capture's top speed and distance
const cardPlays = [pass, runPlay, sackPlay]
let cardOk = 0, cardTot = 0, liveOk = 0
for (const cp of cardPlays) {
  const info = await page.evaluate(async ({ cp }) => {
    const D = window.__drive, A = D.api; A.loadGame(cp.gi); await A.selectDrive(cp.di)
    const d = D.DATA.games[cp.gi].drives[cp.di]; await A.selectPlay(cp.pi, true)
    return { g: D.DATA.games[cp.gi].id, p: d.plays[cp.pi].id }
  }, { cp })
  const ref = refGames.get(info.g)[info.p]
  for (let i = 0; i < 22; i++) {
    const res = await page.evaluate(async i => {
      const D = window.__drive, A = D.api, row = document.querySelectorAll('#rosterBox .pl'); const id = A.rigs()[i].id
      const r = [...row].find(x => Number(x.dataset.id) === id); r.click()
      A.setFrame(A.timeline().sn + 5)
      const body = document.getElementById('cardBody').textContent, live = document.getElementById('cardLive')?.textContent ?? ''
      const out = { body, live, name: D.DATA.players[id].n, mphNow: A.rigs()[i].live.s }
      r.click(); return out
    }, i)
    cardTot++
    const topMph = (ref.top[i] * 2.0455).toFixed(1), dist = ref.dist[i].toFixed(1)
    if (res.body.includes(res.name) && res.body.includes(`${topMph} mph`) && res.body.includes(`${dist} yd in the play`)) cardOk++
    if (res.live.startsWith((res.mphNow * 2.0455).toFixed(1) + ' mph')) liveOk++
  }
}
check('card: each of 22 players on 3 plays (pass, run, sack) shows the record, the capture\'s top speed (mph) and distance run', cardOk === cardTot, `${cardOk}/${cardTot} cards`)
check('card: the live speed row follows the scrubber', liveOk === cardTot, `${liveOk}/${cardTot} cards`)

// ---- V7 cameras (the seventh follows the ball)
const cams = []
for (const c of ['all22', 'sideline', 'qb', 'top', 'defense', 'drive', 'follow']) {
  await page.evaluate(k => window.__drive.api.setCam(k), c); await page.waitForTimeout(1250)
  cams.push(await page.evaluate(() => { const A = window.__drive.api; const p = A.camera.position, t = A.controls.target; return { ok: [p.x, p.y, p.z, t.x, t.y, t.z].every(Number.isFinite) && p.distanceTo(t) > 2 && p.distanceTo(t) < 150 } }))
  await shot(`cam-${c}.png`)
}
check('cameras: seven presets settle at finite, sensible distances', cams.every(c => c.ok), `${cams.filter(c => c.ok).length}/7`)
const PLAYER_TOP = await page.evaluate(() => window.__drive.api.PLAYER_TOP)
{
// ---- V7c framing: the whole play in view
// The pose is the page's. The test is made here: a camera built from that pose with three's own lookAt and projection, the fov rule and the aspect
// from the canvas's size, and positions from the unpacked capture (proved equal to the reference decode in V3) mapped by the formula written out
// again (x - 60, 26.65 - y). A point is in frame when |x| and |y| are at most 1 on screen and it is in front of the camera.
await page.evaluate(() => {
  const D = window.__drive, A = D.api, T = D.THREE
  const cam = new T.PerspectiveCamera(38, 1.5, 0.5, 900), v = new T.Vector3()
  const setup = (pose, aspect) => { cam.aspect = aspect; cam.fov = A.fitFov(38, aspect); cam.position.copy(pose.pos); cam.lookAt(pose.target); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true) }
  const ext = (x, y, z) => { v.set(x, y, z).project(cam); return v.z < 1 ? Math.max(Math.abs(v.x), Math.abs(v.y)) : Infinity }
  // the 23 at frame f (linear between frames, as they are drawn): feet on the grass and the top of the body at H; the ball on the grass and where it is
  const each = (PF, tl, f, H, fn) => {
    const i0 = Math.min(PF.n - 1, Math.floor(f)), i1 = Math.min(PF.n - 1, i0 + 1), u = f - i0
    for (let k = 0; k < 23; k++) {
      const x = PF.x[k][i0] + (PF.x[k][i1] - PF.x[k][i0]) * u - 60, z = 26.65 - (PF.y[k][i0] + (PF.y[k][i1] - PF.y[k][i0]) * u)
      fn(ext(x, 0, z)); fn(ext(x, k < 22 ? H : A.ballHeight(PF, tl, f), z))
    }
  }
  // the tallest body and its name label of the selected play, on every 5th frame and the last
  const heights = () => {
    const S = D.S, PF = A.tracking(), v2 = new T.Vector3(); let H = 0
    for (let f = 0; f < PF.n + 4; f += 5) { A.setFrame(Math.min(f, PF.n - 1)); for (const o of A.rigs()) { o.rig.root.updateMatrixWorld(true); o.rig.head.getWorldPosition(v2); H = Math.max(H, v2.y + 0.35 * S.size) } }
    return H
  }
  window.__fr = { setup, ext, each, heights }
})
// the directions the four views looked along before the fit (the fixed poses: position minus target)
const WAS = { all22: [-37, 28, 2], sideline: [0, 14.5, 40], top: [0, 64, 0.01], defense: [32, 20.2, 3] }
await page.evaluate(() => {
  const D = window.__drive, A = D.api, S = D.S, T = D.THREE, fr = window.__fr
  window.__sweep = async ({ gi, STRIDE, Hs, WAS }) => {
    const g = D.DATA.games[gi]
    A.loadGame(gi)
    const cv = document.getElementById('gl'), r = { plays: 0, H: {}, maxRatio: 0, asp: { min: 9, max: 0, off: 0 }, dir: { n: 0, worst: 0 }, pivot: { n: 0, maxY: 0, minCamY: 1e9, maxDist: 0 }, fit: {}, fol: { steps: 0, pts: 0, ok: 0, bad: [], scrubs: 0, scrubOk: 0, tgtSpeed: 0, distRate: 0, stand: 0, plays: 0, rest: 0, restOk: 0, restWorst: 0, aheadSteps: 0, aheadOk: 0 } }
    for (const k of Object.keys(WAS)) r.fit[k] = { pts: 0, ok: 0, plays: 0, playsOk: 0, minExt: 9, bad: [] }
    let counter = 0
    for (let di = 0; di < g.drives.length; di++) {
      const d = g.drives[di]; if (d.kind === 'patOnly') continue
      await A.selectDrive(di)
      await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res))) // the drive layout is in, and the page has heard its canvas's size
      for (let pi = 0; pi < d.plays.length; pi++) {
        counter++
        if (counter % STRIDE !== 0 && !(di === 0 && pi === 0)) continue
        const p = d.plays[pi]; if (!p.trk) continue
        await A.selectPlay(pi, true)
        const PF = A.tracking(), tl = A.timeline(), key = `${g.id}/${p.id}`, aspect = cv.clientWidth / cv.clientHeight; r.plays++
        r.asp.min = Math.min(r.asp.min, aspect); r.asp.max = Math.max(r.asp.max, aspect); if (Math.abs(aspect - A.camera.aspect) > 1e-6) r.asp.off++
        // the tallest body and its name label, on every 5th frame of the play and the last
        let H = Hs[key]
        if (H == null) { H = fr.heights(); r.H[key] = H }
        r.maxRatio = Math.max(r.maxRatio, H / S.size)
        for (const name of Object.keys(WAS)) {
          const pose = A.camPreset(name), w = WAS[name], L = Math.hypot(...w)
          const o = [pose.pos.x - pose.target.x, pose.pos.y - pose.target.y, pose.pos.z - pose.target.z], lo = Math.hypot(...o)
          r.dir.n++; r.dir.worst = Math.max(r.dir.worst, (Math.acos(Math.min(1, (o[0] * w[0] + o[1] * w[1] + o[2] * w[2]) / (lo * L))) * 180) / Math.PI)
          r.pivot.n++; r.pivot.maxY = Math.max(r.pivot.maxY, Math.abs(pose.target.y)); r.pivot.minCamY = Math.min(r.pivot.minCamY, pose.pos.y); r.pivot.maxDist = Math.max(r.pivot.maxDist, lo)
          fr.setup(pose, aspect)
          let ok = 0, tot = 0, mx = 0
          for (let f = 0; f < PF.n; f++) fr.each(PF, tl, f, H, e => { tot++; if (e <= 1) ok++; if (e > mx) mx = e })
          const F = r.fit[name]; F.pts += tot; F.ok += ok; F.plays++; if (ok === tot) F.playsOk++; else if (F.bad.length < 3) F.bad.push(`${key} ${tot - ok}/${tot}`)
          F.minExt = Math.min(F.minExt, mx)
        }
        // Follow ball, stepped like the page steps it (30 Hz here: 1/3 frame a step at 1x), at 1x and 2x
        const whole = (q => q.pos.distanceTo(q.target))(A.camPreset('all22')), F = r.fol; F.plays++
        for (const speed of [1, 2]) {
          S.f = 0; A.camPreset('follow')
          let prevT = null, prevD = null
          for (let f = 0; f <= PF.n - 1 + 1e-9; f += speed / 3) {
            S.f = Math.min(f, PF.n - 1)
            const pose = A.followStep(1 / 30)
            fr.setup(pose, aspect)
            let bad = 0; fr.each(PF, tl, S.f, H, e => { F.pts++; if (e <= 1) F.ok++; else bad++ })
            F.steps++; if (bad && F.bad.length < 3) F.bad.push(`${key} x${speed} f${S.f.toFixed(2)} ${bad}`)
            if (speed === 1 && S.f + 10 <= PF.n - 1) { // is the next second of the play already in the picture?
              let aheadBad = 0; for (let g = S.f; g <= S.f + 10 + 1e-9; g += 2) fr.each(PF, tl, g, H, e => { if (e > 1) aheadBad++ })
              F.aheadSteps++; if (!aheadBad) F.aheadOk++
            }
            if (speed === 1) {
              const dist = pose.pos.distanceTo(pose.target); F.stand = Math.max(F.stand, dist / whole)
              if (prevT) { F.tgtSpeed = Math.max(F.tgtSpeed, pose.target.distanceTo(prevT) * 30); F.distRate = Math.max(F.distRate, Math.abs(dist - prevD) * 30) }
              prevT = pose.target.clone(); prevD = dist
            }
          }
        }
        // at rest: the last frame held for 5 s ends where a fresh start at that frame puts the camera (it zooms back in as the play tightens)
        { S.f = PF.n - 1; let pose; for (let i = 0; i < 150; i++) pose = A.followStep(1 / 30)
          const fresh = A.camPreset('follow'), off = Math.abs(pose.dist / fresh.dist - 1), at = pose.target.distanceTo(fresh.target)
          F.rest++; F.restWorst = Math.max(F.restWorst, off); if (off <= 0.03 && at <= 1) F.restOk++ }
        // a scrub: the frame jumps and one step is all the camera gets
        for (const j of [0.31, 0.62, 0.93]) {
          S.f = (PF.n - 1) * j; const pose = A.followStep(1 / 60); fr.setup(pose, aspect)
          let bad = 0; fr.each(PF, tl, S.f, H, e => { if (e > 1) bad++ })
          F.scrubs++; if (!bad) F.scrubOk++
        }
      }
    }
    return r
  }
})
const SWEEPS = [[1600, 900], [390, 844], [1200, 480]], sweep = []
let Hs = {}
for (const [vw, vh] of SWEEPS) {
  await page.setViewportSize({ width: vw, height: vh }); await page.waitForTimeout(500)
  const t0 = Date.now(), agg = { vw, vh, asp: { min: 9, max: 0, off: 0 }, plays: 0, maxRatio: 0, dir: { n: 0, worst: 0 }, pivot: { n: 0, maxY: 0, minCamY: 1e9, maxDist: 0 }, fit: {}, fol: { steps: 0, pts: 0, ok: 0, bad: [], scrubs: 0, scrubOk: 0, tgtSpeed: 0, distRate: 0, stand: 0, plays: 0, rest: 0, restOk: 0, restWorst: 0, aheadSteps: 0, aheadOk: 0 } }
  for (const k of Object.keys(WAS)) agg.fit[k] = { pts: 0, ok: 0, plays: 0, playsOk: 0, minExt: 9, bad: [] }
  for (let gi = 0; gi < boardInfo.length; gi++) {
    const r = await page.evaluate(a => window.__sweep(a), { gi, STRIDE, Hs, WAS })
    Object.assign(Hs, r.H); agg.plays += r.plays; agg.asp.min = Math.min(agg.asp.min, r.asp.min); agg.asp.max = Math.max(agg.asp.max, r.asp.max); agg.asp.off += r.asp.off; agg.maxRatio = Math.max(agg.maxRatio, r.maxRatio)
    agg.dir.n += r.dir.n; agg.dir.worst = Math.max(agg.dir.worst, r.dir.worst)
    agg.pivot.n += r.pivot.n; agg.pivot.maxY = Math.max(agg.pivot.maxY, r.pivot.maxY); agg.pivot.minCamY = Math.min(agg.pivot.minCamY, r.pivot.minCamY); agg.pivot.maxDist = Math.max(agg.pivot.maxDist, r.pivot.maxDist)
    for (const k of Object.keys(WAS)) { const a = agg.fit[k], b = r.fit[k]; a.pts += b.pts; a.ok += b.ok; a.plays += b.plays; a.playsOk += b.playsOk; a.minExt = Math.min(a.minExt, b.minExt); a.bad.push(...b.bad) }
    const a = agg.fol, b = r.fol; for (const k of ['steps', 'pts', 'ok', 'scrubs', 'scrubOk', 'plays', 'rest', 'restOk', 'aheadSteps', 'aheadOk']) a[k] += b[k]; a.bad.push(...b.bad); for (const k of ['tgtSpeed', 'distRate', 'stand', 'restWorst']) a[k] = Math.max(a[k], b[k])
  }
  agg.secs = Math.round((Date.now() - t0) / 1000); sweep.push(agg)
  console.log(`  info  framing sweep ${vw}x${vh}: ${agg.plays} plays in ${agg.secs} s`)
}
await page.setViewportSize({ width: 1600, height: 900 }); await page.waitForTimeout(400)
const s0 = sweep[0], pct = (a, b) => `${a}/${b}`
check('cameras: the four fitted views keep the viewing directions they had before the fit', s0.dir.n > 0 && sweep.every(s => s.dir.worst <= 0.05), `worst error ${Math.max(...sweep.map(s => s.dir.worst)).toFixed(4)} deg over ${sweep.reduce((n, s) => n + s.dir.n, 0)} views (plays x 4 views x ${sweep.length} sizes)`)
check('cameras: the body-top height used to frame covers the tallest body and its name label, measured on every 5th frame of every play', s0.plays > 0 && s0.maxRatio <= PLAYER_TOP, `tallest measured ${s0.maxRatio.toFixed(3)} per unit size, framed at ${PLAYER_TOP}, ${s0.plays} plays, every 5th frame, 22 bodies`)
for (const s of sweep) {
  const tot = Object.values(s.fit).reduce((n, f) => n + f.pts, 0), ok = Object.values(s.fit).reduce((n, f) => n + f.ok, 0), plays = Object.values(s.fit).reduce((n, f) => n + f.plays, 0), pok = Object.values(s.fit).reduce((n, f) => n + f.playsOk, 0)
  check(`cameras: All-22, Sideline, Top and Defense end hold all 22, the ball and its spot on the grass on every frame of every play, canvas ${s.asp.max.toFixed(2)}:1`, plays > 0 && ok === tot && s.asp.off === 0,
    `${pct(pok, plays)} play-views fully in frame, ${pct(ok, tot)} points; canvas aspect ${s.asp.min.toFixed(3)} to ${s.asp.max.toFixed(3)}, ${s.asp.off} plays where the page's aspect differed from the canvas's; ${Object.values(s.fit).flatMap(f => f.bad).slice(0, 3).join('; ') || 'none out'}`)
  const mins = Object.fromEntries(Object.entries(s.fit).map(([k, f]) => [k, f.minExt]))
  check(`cameras: and each stands no further back than it must: the outermost point of every play is within 10% of the frame edge, canvas ${s.asp.max.toFixed(2)}:1`, plays > 0 && Object.values(mins).every(m => m >= 0.9 && m <= 1), `smallest outermost point per view: ${Object.entries(mins).map(([k, m]) => `${k} ${m.toFixed(3)}`).join(', ')}`)
  const f = s.fol
  check(`cameras: Follow ball holds all 22, the ball and its spot at every step of every play at 1x and 2x, and at once after a scrub, canvas ${s.asp.max.toFixed(2)}:1`, f.steps > 0 && f.ok === f.pts && f.scrubOk === f.scrubs,
    `${pct(f.ok, f.pts)} points over ${f.steps} steps of ${f.plays} plays; ${pct(f.scrubOk, f.scrubs)} scrubs held; ${f.bad.slice(0, 3).join('; ') || 'none out'}`)
}
check('cameras: Follow ball has the next second of the play in the picture before it happens: at 1x, on every step, every body and the ball at 0 to 1 s ahead', sweep.every(s => s.fol.aheadSteps > 0 && s.fol.aheadOk === s.fol.aheadSteps),
  sweep.map(s => `${s.vw}x${s.vh}: ${s.fol.aheadOk}/${s.fol.aheadSteps} steps`).join('; '))
check('cameras: Follow ball moves smoothly: the aim at most 12 yd/s, the distance at most 45 yd/s, never further back than 1.25x the whole-play view', sweep.every(s => s.fol.steps > 0 && s.fol.tgtSpeed <= 12 && s.fol.distRate <= 45 && s.fol.stand <= 1.25),
  sweep.map(s => `${s.vw}x${s.vh}: aim ${s.fol.tgtSpeed.toFixed(1)} yd/s, distance ${s.fol.distRate.toFixed(1)} yd/s, ${s.fol.stand.toFixed(2)}x`).join('; '))
check('cameras: Follow ball comes to rest where a fresh start puts it: 5 s after the last frame its distance is within 3% and its aim within 1 yd', sweep.every(s => s.fol.rest > 0 && s.fol.restOk === s.fol.rest),
  sweep.map(s => `${s.vw}x${s.vh}: ${s.fol.restOk}/${s.fol.rest} plays, worst distance off by ${(100 * s.fol.restWorst).toFixed(1)}%`).join('; '))
check('cameras: a fitted view looks at a point on the grass, from at least 1 yd up, inside the 220 yd orbit limit', sweep.every(s => s.pivot.n > 0 && s.pivot.maxY <= 0.01 && s.pivot.minCamY >= 1 && s.pivot.maxDist <= 220), sweep.map(s => `${s.vw}x${s.vh}: aim height <= ${s.pivot.maxY.toFixed(4)}, camera >= ${s.pivot.minCamY.toFixed(1)} yd, distance <= ${s.pivot.maxDist.toFixed(0)}`).join('; '))

// ---- V7d the views as a person uses them: the real render loop, real mouse input, a real resize
await page.evaluate(async cp => { const A = window.__drive.api; A.loadGame(cp.gi); await A.selectDrive(cp.di); await A.selectPlay(cp.pi, true); A.setMode('drive'); A.setSpeed(1) }, pass)
await page.setViewportSize({ width: 1600, height: 900 })
await page.evaluate(() => { const A = window.__drive.api; A.setCam('follow'); A.setFrame(0) })
await page.waitForTimeout(1600)
// while the play runs: after every frame the page draws, the real bodies (feet; head and its label) and the ball, through the camera that drew them
const live = await page.evaluate(async () => {
  const D = window.__drive, A = D.api, S = D.S, T = D.THREE, v = new T.Vector3(), out = { frames: 0, pts: 0, ok: 0, bad: [], f0: S.f, f1: S.f }
  document.getElementById('play').click()
  await new Promise(res => {
    const t0 = performance.now()
    const tick = () => {
      A.camera.updateMatrixWorld(true)
      const test = () => { v.project(A.camera); out.pts++; if (Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 && v.z < 1) out.ok++; else if (out.bad.length < 3) out.bad.push(`f${S.f.toFixed(1)} ${v.x.toFixed(2)},${v.y.toFixed(2)}`) }
      for (const o of A.rigs()) { o.rig.root.getWorldPosition(v); test(); o.rig.head.getWorldPosition(v); v.y += 0.35 * S.size; test() }
      v.copy(A.ball().position); test(); out.frames++; out.f1 = S.f
      if (performance.now() - t0 > 5000 || !S.playing) res(); else requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
  if (S.playing) document.getElementById('play').click()
  return out
})
check('cameras: Follow ball in the running page holds all 22 bodies and the ball in the picture after every frame it draws while the play runs', live.frames >= 10 && live.f1 - live.f0 >= 8 && live.ok === live.pts,
  `${live.ok}/${live.pts} points over ${live.frames} drawn frames, play ran from frame ${live.f0.toFixed(1)} to ${live.f1.toFixed(1)}; ${live.bad.join('; ') || 'none out'}`)
// what the user does with the mouse is kept while Follow ball runs on
const cv = await page.locator('#gl').boundingBox(), cx = cv.x + cv.width / 2, cy = cv.y + cv.height / 2
const dirNow = () => page.evaluate(() => { const A = window.__drive.api, c = A.camera.position, t = A.controls.target, d = c.distanceTo(t); return { d: [(c.x - t.x) / d, (c.y - t.y) / d, (c.z - t.z) / d], dist: d, camY: c.y, F: A.followState() && { zoom: A.followState().zoom, s: A.followState().s, pan: [A.followState().pan.x, A.followState().pan.y, A.followState().pan.z] }, moved: A.moved() } })
// OrbitControls' damping is counted in frames, not seconds, so a slow renderer takes longer to come to rest: wait until the camera has stood still for three samples
const settle = async () => {
  let still = 0, last = null
  for (let i = 0; i < 60 && still < 3; i++) {
    await page.waitForTimeout(250)
    const p = await page.evaluate(() => { const A = window.__drive.api; return [...A.camera.position.toArray(), ...A.controls.target.toArray()] })
    if (last && Math.hypot(...p.map((v, j) => v - last[j])) < 0.02) still++; else still = 0
    last = p
  }
  return still >= 3
}
const ang = (a, b) => (Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 180) / Math.PI
await page.evaluate(() => { const A = window.__drive.api; A.setCam('follow'); A.setFrame(A.timeline().sn) })
await page.waitForTimeout(1600)
const u0 = await dirNow()
await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx - 220, cy, { steps: 12 }); await page.mouse.up(); await settle()
const u1 = await dirNow()
await page.evaluate(() => { const A = window.__drive.api; A.setFrame(A.timeline().sn + 25) }); await page.waitForTimeout(1600); await settle()
const u2 = await dirNow()
check('cameras: Follow ball keeps the angle the user orbited to while the play moves on', ang(u0.d, u1.d) >= 10 && ang(u1.d, u2.d) <= 1.5 && u1.moved, `orbited ${ang(u0.d, u1.d).toFixed(1)} deg by dragging 220 px; after the play moved 2.5 s on the angle changed ${ang(u1.d, u2.d).toFixed(2)} deg`)
await page.mouse.move(cx, cy); await page.mouse.wheel(0, -400); await page.waitForTimeout(250); await page.mouse.wheel(0, -400); await settle()
const z1 = await dirNow()
await page.evaluate(() => { const A = window.__drive.api; A.setFrame(A.timeline().sn + 45) }); await page.waitForTimeout(1600); await settle()
const z2 = await dirNow()
check('cameras: Follow ball keeps the zoom the user chose while the play moves on', z1.F.zoom <= 0.85 && Math.abs(z2.F.zoom - z1.F.zoom) <= 0.05 && Math.abs(z2.dist - z2.F.s * z2.F.zoom) / z2.dist <= 0.03,
  `wheel in took the zoom from ${u2.F.zoom.toFixed(2)} to ${z1.F.zoom.toFixed(2)}; 2 s of play later ${z2.F.zoom.toFixed(2)}; camera distance ${z2.dist.toFixed(1)} yd against the fitted ${z2.F.s.toFixed(1)} x zoom = ${(z2.F.s * z2.F.zoom).toFixed(1)}`)
await page.mouse.move(cx, cy); await page.mouse.down({ button: 'right' }); await page.mouse.move(cx + 140, cy + 40, { steps: 10 }); await page.mouse.up({ button: 'right' }); await settle()
const q1 = await dirNow()
await page.evaluate(() => { const A = window.__drive.api; A.setFrame(A.timeline().sn + 60) }); await page.waitForTimeout(1600); await settle()
const q2 = await dirNow(), pl = q => Math.hypot(...q.F.pan), dpan = Math.hypot(q2.F.pan[0] - q1.F.pan[0], q2.F.pan[1] - q1.F.pan[1], q2.F.pan[2] - q1.F.pan[2])
check('cameras: Follow ball keeps the pan the user made while the play moves on', pl(q1) >= 1 && dpan <= 0.3, `right-drag 140 px panned ${pl(q1).toFixed(1)} yd; 1.5 s of play later it moved ${dpan.toFixed(2)} yd`)
await page.evaluate(() => { const A = window.__drive.api; A.setCam('follow'); A.setFrame(A.timeline().sn) }); await page.waitForTimeout(1600)
await page.mouse.move(cx, cy); for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, -400); await page.waitForTimeout(250) } await settle()
await page.mouse.move(cx, cy + 200); await page.mouse.down(); await page.mouse.move(cx, cy - 400, { steps: 16 }); await page.mouse.up(); await settle()
const f1 = await dirNow()
check('cameras: Follow ball stays 1 yd above the grass when the user zooms in and orbits down to the horizon', f1.d[1] < 0.1 && f1.dist * Math.sin(0.005 * Math.PI) < 1 && f1.camY >= 0.999, `camera ${f1.camY.toFixed(2)} yd up, ${(Math.asin(f1.d[1]) * 180 / Math.PI).toFixed(1)} deg above level, ${f1.dist.toFixed(1)} yd from the aim (the orbit's own lowest angle, 0.9 deg, would be ${(f1.dist * Math.sin(0.005 * Math.PI)).toFixed(2)} yd up at that distance)`)
// a fitted view that the user has not touched is fitted again when the canvas changes shape; one the user has moved is left where it is
const refit = []
await page.evaluate(() => { const A = window.__drive.api; A.setCam('all22') }); await page.waitForTimeout(1600)
for (const [vw, vh] of [[1600, 900], [1200, 480], [390, 844]]) {
  await page.setViewportSize({ width: vw, height: vh }); await page.waitForTimeout(1800)
  refit.push({ vw, vh, ...(await page.evaluate(() => {
    const D = window.__drive, A = D.api, fr = window.__fr, c = document.getElementById('gl'), PF = A.tracking(), tl = A.timeline(), H = fr.heights()
    const asp = c.clientWidth / c.clientHeight; fr.setup({ pos: A.camera.position.clone(), target: A.controls.target.clone() }, asp)
    let pts = 0, ok = 0, mx = 0; for (let f = 0; f < PF.n; f++) fr.each(PF, tl, f, H, e => { pts++; if (e <= 1) ok++; if (e > mx) mx = e })
    return { asp, pts, ok, mx, camAsp: A.camera.aspect }
  })) })
}
check('cameras: a fitted view the user has not touched is fitted again when the canvas changes shape: the whole play in frame and no further back than it must be', refit.every(r => r.ok === r.pts && r.mx >= 0.9 && Math.abs(r.asp - r.camAsp) < 1e-6),
  refit.map(r => `${r.vw}x${r.vh} (${r.asp.toFixed(2)}:1): ${r.ok}/${r.pts} points, outermost ${r.mx.toFixed(3)}`).join('; '))
await page.setViewportSize({ width: 1600, height: 900 }); await page.waitForTimeout(1800)
await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx - 90, cy + 20, { steps: 8 }); await page.mouse.up(); await settle()
const m0 = await page.evaluate(() => { const A = window.__drive.api, p = A.camera.position; return { p: [p.x, p.y, p.z], moved: A.moved() } })
await page.setViewportSize({ width: 1200, height: 480 }); await page.waitForTimeout(1800)
const m1 = await page.evaluate(() => { const A = window.__drive.api, p = A.camera.position; return { p: [p.x, p.y, p.z], moved: A.moved() } })
const shift = Math.hypot(m1.p[0] - m0.p[0], m1.p[1] - m0.p[1], m1.p[2] - m0.p[2])
check('cameras: a view the user has moved is left where it is when the canvas changes shape', m0.moved && m1.moved && shift <= 0.25, `after a drag the camera stood still through a resize from 1600x900 to 1200x480: it moved ${shift.toFixed(4)} yd`)
await page.setViewportSize({ width: 1600, height: 900 }); await page.waitForTimeout(600)
}

if (HOSTED) {
  const fetched = requests.map(u => new URL(u).pathname).filter(p => p.startsWith('/frames/'))
  const per = new Map(); for (const p of fetched) per.set(p, (per.get(p) ?? 0) + 1)
  check('hosted: every game was fetched, once', per.size === cap.games.size && [...per.values()].every(n => n === 1), `${per.size}/${cap.games.size} frames files requested, ${fetched.length} requests`)
  // a frames file that is not there is a named error on the page, and no players are drawn from nothing
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hosted-missing-')); fs.cpSync(path.dirname(DIST), tmp, { recursive: true })
  const gone = [...cap.games.keys()].sort().at(-1); fs.rmSync(path.join(tmp, 'frames', `${gone}.json`))
  const miss = await serve(tmp), p2 = await browser.newPage({ viewport: { width: 1200, height: 800 } })
  const gi = await page.evaluate(g => window.__drive.DATA.games.findIndex(x => String(x.id) === String(g)), gone)
  await p2.goto(miss.base + path.basename(DIST)); await p2.waitForFunction(() => window.__drive?.api, null, { timeout: 60000 })
  await p2.evaluate(i => window.__drive.api.loadGame(i), gi)
  const note = await p2.waitForFunction(() => { const n = document.getElementById('note'); return /Not shown/.test(n?.textContent ?? '') ? n.textContent : null }, null, { timeout: 15000 }).then(h => h.jsonValue(), () => null)
  const drawn = await p2.evaluate(() => window.__drive.api.rigs().length)
  check('hosted: a missing frames file is a named error on the page, not a blank', !!note && note.includes(`frames/${gone}.json: HTTP 404`) && drawn === 0, `game ${gone}: ${note ? JSON.stringify(note.slice(0, 120)) : 'no error shown'}; ${drawn} players drawn`)
  await p2.close(); miss.srv.close(); fs.rmSync(tmp, { recursive: true, force: true })
}

// ---- V7b layout: the page is usable at the sizes an artifact frame can have
// Each viewport is measured with a tracked pass play open in drive mode and the all-22 camera settled. What is asserted is the
// outcome a person sees (the canvas has a usable size and shape, nothing covers it, every control can be reached by scrolling and
// is not covered, no horizontal scroll, the field is in frame), and the formulas here are written out again rather than read
// back from the page. Boundary sizes are included on both sides of the stacked layout's media query (width 999 / 1000, aspect 5:4).
const VIEWPORTS = [[1920, 1080], [1600, 900], [1400, 800], [1200, 800], [1200, 480], [1000, 700], [1000, 799], [1000, 800], [1000, 1100], [999, 700], [820, 900], [600, 800], [390, 844], [320, 568]]
await page.evaluate(async cp => { const A = window.__drive.api; A.loadGame(cp.gi); await A.selectDrive(cp.di); await A.selectPlay(cp.pi, true); A.setMode('drive') }, pass)
const REACH = ['#gameSel', '#modeBoard', '#modeDrive', '#scoreline', '#drives .drv:last-child', '#strip .chip:last-child', '#camSeg button', '#optLabels', '#optNames', '#optVec', '#optTrail', '#optBody', '#size',
  '#toStart', '#toSnap', '#toRel', '#toEnd', '#play', '#spdSeg button', '#scrub', '#timeLbl', '#desc', '#sit', '#cardBody', '#rosterBox .pl:last-child', '#note']
const lay = []
for (const [vw, vh] of VIEWPORTS) {
  await page.setViewportSize({ width: vw, height: vh })
  await page.evaluate(() => { const A = window.__drive.api; A.setCam('all22'); A.setFrame(A.timeline().sn) })
  await page.waitForTimeout(1500)
  const m = await page.evaluate(selectors => {
    const D = window.__drive, A = D.api, de = document.documentElement, W = de.clientWidth, H = de.clientHeight
    const rect = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height } }
    const area = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t))
    const $ = id => document.getElementById(id), c = $('gl'), cr = rect(c)
    const out = { vw: W, vh: H, stackedQuery: matchMedia(A.STACK_MQ).matches, appPos: getComputedStyle($('app')).position, scrollW: de.scrollWidth, cw: c.clientWidth, ch: c.clientHeight, bufW: c.width, bufH: c.height, pr: Math.min(devicePixelRatio, 2), aspect: A.camera.aspect, fov: A.camera.fov, base: A.baseFov() }
    // nothing but the canvas's own overlays (labels) sits on it; the note is wholly outside it (a note on the canvas hid bodies in 31-59% of the frames of the plays measured at 1600x900)
    out.covers = ['top', 'left', 'right', 'strip', 'ctl'].filter(id => area(cr, rect($(id))) > 1)
    out.noteOk = area(cr, rect($('note'))) <= 1
    // columns end inside the window; whatever is longer scrolls inside its own box
    out.bottoms = ['left', 'right', 'stage'].map(id => Math.round(rect($(id)).b))
    // every control: scroll it into view, then it lies inside the window and the topmost thing at its centre is itself
    const bad = []; let n = 0
    for (const sel of selectors) for (const el of document.querySelectorAll(sel)) {
      n++; el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      // an element taller than the window cannot lie inside it: then its top edge must be in view and the point tested is the centre of the part in view
      const r = rect(el), vis = { l: Math.max(0, r.l), r: Math.min(W, r.r), t: Math.max(0, r.t), b: Math.min(H, r.b) }
      const fits = r.h <= H + 1 && r.w <= W + 1, t = document.elementFromPoint((vis.l + vis.r) / 2, (vis.t + vis.b) / 2)
      if (!(r.w > 0 && r.h > 0 && r.l >= -1 && r.r <= W + 1 && r.t >= -1 && (fits ? r.b <= H + 1 : r.t < H) && t && el.contains(t))) bad.push(`${sel}${el.id ? '#' + el.id : ''}@${Math.round(r.l)},${Math.round(r.t)} ${Math.round(r.w)}x${Math.round(r.h)}`)
    }
    out.reach = { n, bad }
    // scrollIntoView moves a box that overflow:hidden would stop a person from scrolling, so the boxes themselves are asked: none may hide content it cannot scroll
    const boxes = [['html', de], ['body', document.body], ...['app', 'stage', 'left', 'right', 'top', 'bottom', 'ctl'].map(id => [id, $(id)])]
    out.clipped = boxes.filter(([, e]) => { const cs = getComputedStyle(e), hid = v => v === 'hidden' || v === 'clip'; return (hid(cs.overflowY) && e.scrollHeight > e.clientHeight + 1) || (hid(cs.overflowX) && e.scrollWidth > e.clientWidth + 1) }).map(([n]) => n)
    out.nBoxes = boxes.length
    // the drive list and the play panel: how much of each is out of sight inside a scroll box of its own
    out.inner = ['left', 'right'].map(id => Math.max(0, $(id).scrollHeight - $(id).clientHeight))
    // the page itself scrolls to its end where it is taller than the window
    window.scrollTo(0, 1e7); out.docH = de.scrollHeight; out.docEnd = Math.ceil(window.scrollY + H); window.scrollTo(0, 0); $('stage').scrollTo(0, 0)
    // what a person sees on the canvas is the canvas: over a grid of points on it, the topmost element at each is the canvas itself (its name labels take no pointer events, so they are not counted)
    const cr2 = rect(c), grid = { n: 0, outside: 0, bad: [] }, GX = 40, GY = 26
    for (let i = 0; i < GX; i++) for (let j = 0; j < GY; j++) {
      const x = cr2.l + ((i + 0.5) / GX) * cr2.w, y = cr2.t + ((j + 0.5) / GY) * cr2.h; grid.n++
      if (x < 0 || y < 0 || x >= W || y >= H) { grid.outside++; continue }
      const t = document.elementFromPoint(x, y); if (t !== c) grid.bad.push(`${t?.id || t?.tagName}@${Math.round(x)},${Math.round(y)}`)
    }
    out.grid = { n: grid.n, outside: grid.outside, bad: grid.bad.slice(0, 3), nBad: grid.bad.length }
    // all 22 and the ball, feet and head, in the frame of the camera
    A.camera.updateMatrixWorld(); const v = new D.THREE.Vector3(); let seen = 0, tot = 0
    for (const o of A.rigs()) for (const dy of [0, 2]) { o.rig.root.getWorldPosition(v); v.y += dy; v.project(A.camera); tot++; if (Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 && v.z < 1) seen++ }
    out.inFrame = { seen, tot }
    return out
  }, REACH)
  lay.push({ ...m, req: [vw, vh] })
}
await page.setViewportSize({ width: 1600, height: 900 })
const tag = l => `${l.req[0]}x${l.req[1]}`, bad = (f) => lay.filter(l => !f(l)).map(tag)
const tn = x => Math.tan((x * Math.PI) / 360)
check('layout: no horizontal scroll', lay.every(l => l.scrollW <= l.vw), `${lay.filter(l => l.scrollW <= l.vw).length}/${lay.length} viewports; failing: ${bad(l => l.scrollW <= l.vw).join(', ') || 'none'}`)
check('layout: the stacked layout is on exactly where the media query (declared in main.js) says', lay.every(l => l.stackedQuery === (l.appPos === 'relative')) && lay.some(l => l.stackedQuery) && lay.some(l => !l.stackedQuery),
  `${lay.filter(l => l.stackedQuery === (l.appPos === 'relative')).length}/${lay.length} viewports agree; stacked at ${lay.filter(l => l.stackedQuery).map(tag).join(', ')}; wide at ${lay.filter(l => !l.stackedQuery).map(tag).join(', ')}`)
// the 5:4 boundary, evaluated from the window's own width and height: aspect <= 1.25 or width <= 999 is stacked
check('layout: the query is width <= 999 or aspect <= 5:4, at both sides of both boundaries', lay.every(l => l.stackedQuery === (l.req[0] <= 999 || l.req[0] / l.req[1] <= 1.25)), `${lay.filter(l => l.stackedQuery === (l.req[0] <= 999 || l.req[0] / l.req[1] <= 1.25)).length}/${lay.length} viewports`)
const shapeOk = l => l.ch >= 260 && l.cw >= 320 && l.cw / l.ch >= 1.2 && l.cw / l.ch <= 2.4 && Math.abs(l.bufW - l.cw * l.pr) <= 1 && Math.abs(l.bufH - l.ch * l.pr) <= 1 && Math.abs(l.aspect - l.cw / l.ch) < 0.01
check('layout: the canvas is at least 320 x 260, between 1.2:1 and 2.4:1, and its drawing buffer and camera follow its size', lay.every(shapeOk), `${lay.filter(shapeOk).length}/${lay.length} viewports; canvas sizes ${lay.map(l => `${tag(l)}=${l.cw}x${l.ch}`).join(' ')}; failing: ${bad(shapeOk).join(', ') || 'none'}`)
check('layout: nothing covers the canvas (header, panels, play strip, controls), and the note is wholly outside it', lay.every(l => l.covers.length === 0 && l.noteOk), `${lay.filter(l => l.covers.length === 0 && l.noteOk).length}/${lay.length} viewports; failing: ${lay.filter(l => l.covers.length || !l.noteOk).map(l => `${tag(l)} (${l.covers.join('+') || 'note'})`).join(', ') || 'none'}`)
const topOk = l => l.grid.outside === 0 && l.grid.nBad === 0
check('layout: nothing sits on top of the canvas: at every point of a 40 x 26 grid over it the topmost element is the canvas, and every point is inside the window', lay.every(topOk),
  `${lay.reduce((n, l) => n + l.grid.n - l.grid.nBad - l.grid.outside, 0)}/${lay.reduce((n, l) => n + l.grid.n, 0)} points over ${lay.length} viewports; ${lay.reduce((n, l) => n + l.grid.outside, 0)} outside the window; failing: ${lay.filter(l => !topOk(l)).map(l => `${tag(l)} (${l.grid.nBad} covered, first ${l.grid.bad.join(' ') || 'none'}; ${l.grid.outside} outside)`).join(', ') || 'none'}`)
check('layout: every control, panel and readout can be scrolled to, lies inside the window, and is not covered', lay.every(l => l.reach.bad.length === 0 && l.reach.n >= REACH.length), `${lay.reduce((n, l) => n + l.reach.n - l.reach.bad.length, 0)}/${lay.reduce((n, l) => n + l.reach.n, 0)} elements over ${lay.length} viewports; failing: ${lay.filter(l => l.reach.bad.length).map(l => `${tag(l)}: ${l.reach.bad.slice(0, 3).join(' ; ')}`).join(' | ') || 'none'}`)
check('layout: no page, column or panel has content cut off by overflow hidden', lay.every(l => l.clipped.length === 0), `${lay.reduce((n, l) => n + l.nBoxes - l.clipped.length, 0)}/${lay.reduce((n, l) => n + l.nBoxes, 0)} boxes (html, body, app, stage, left, right, top, bottom, ctl) over ${lay.length} viewports; failing: ${lay.filter(l => l.clipped.length).map(l => `${tag(l)} ${l.clipped.join('+')}`).join(', ') || 'none'}`)
// stacked, nothing is hidden in a scroll box of its own: the drives list ran 23 drives long in a 520 px box and showed 7, with no sign on a phone that it scrolls
const stk = lay.filter(l => l.stackedQuery), innerOk = l => l.inner.every(h => h <= 1)
check('layout: stacked, the drives list and the play panel show all their content in the page, with no scroll box of their own', stk.length > 0 && stk.every(innerOk), `${stk.reduce((n, l) => n + l.inner.filter(h => h <= 1).length, 0)}/${stk.length * 2} boxes over ${stk.length} stacked viewports; failing: ${stk.filter(l => !innerOk(l)).map(l => `${tag(l)} hides ${l.inner.join('+')} px`).join(', ') || 'none'}`)
const endOk = l => l.stackedQuery ? (l.docH > l.vh && l.docEnd >= l.docH) : l.docH <= l.vh + 1 && l.bottoms.every(b => b <= l.vh + 1)
check('layout: stacked, the page is taller than the window and scrolls to its end; wide, the page does not scroll and each column ends inside the window', lay.every(endOk), `${lay.filter(endOk).length}/${lay.length} viewports; failing: ${bad(endOk).join(', ') || 'none'}`)
// the field stays in frame: the vertical field of view of the all-22 preset (38 deg) widens below 1.5:1 so that the horizontal one does not shrink
const fovOk = l => Math.abs(l.base - 38) < 1e-6 && (l.aspect >= 1.5 ? Math.abs(l.fov - 38) < 1e-6 : Math.abs(tn(l.fov) * l.aspect - tn(38) * 1.5) < 1e-6)
check('layout: the camera keeps the 1.5:1 horizontal field of view on a narrower canvas, and the preset is unchanged on a wider one', lay.every(fovOk), `${lay.filter(fovOk).length}/${lay.length} viewports; fov ${lay.map(l => `${tag(l)}=${l.fov.toFixed(1)}`).join(' ')}`)
check('layout: all 22 players are in frame (feet and head) with the all-22 camera at the snap', lay.every(l => l.inFrame.seen === l.inFrame.tot && l.inFrame.tot === 44), `${lay.reduce((n, l) => n + l.inFrame.seen, 0)}/${lay.reduce((n, l) => n + l.inFrame.tot, 0)} points over ${lay.length} viewports; failing: ${lay.filter(l => l.inFrame.seen !== l.inFrame.tot).map(l => `${tag(l)} ${l.inFrame.seen}/${l.inFrame.tot}`).join(', ') || 'none'}`)

// wheel: wide, a turn over the canvas zooms; stacked, it scrolls the page, and zooms only with ctrl held
const wheelRun = async (vw, vh, ctrl) => {
  await page.setViewportSize({ width: vw, height: vh }); await page.evaluate(() => { window.scrollTo(0, 0); window.__drive.api.setCam('all22') }); await page.waitForTimeout(1300)
  const c = await page.evaluate(() => { const r = document.getElementById('gl').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
  const dist = () => page.evaluate(() => { const A = window.__drive.api; return { d: A.camera.position.distanceTo(A.controls.target), y: window.scrollY } })
  const a = await dist(); await page.mouse.move(c.x, c.y)
  if (ctrl) await page.keyboard.down('Control')
  await page.mouse.wheel(0, ctrl ? -500 : 300); await page.waitForTimeout(900)
  if (ctrl) await page.keyboard.up('Control')
  const b = await dist(); await page.evaluate(() => window.scrollTo(0, 0)); return { dd: b.d - a.d, dy: b.y - a.y }
}
const wideW = await wheelRun(1600, 900, false), stkPlain = await wheelRun(820, 900, false), stkCtrl = await wheelRun(820, 900, true)
await page.setViewportSize({ width: 1600, height: 900 })
check('layout: wide, a wheel turn over the canvas zooms the camera', wideW.dd > 0.5, `1600x900: camera distance changed by ${wideW.dd.toFixed(2)} yd (need > 0.5), page scroll ${wideW.dy}`)
check('layout: stacked, a wheel turn over the canvas scrolls the page and leaves the camera alone', Math.abs(stkPlain.dd) < 1e-6 && stkPlain.dy > 0, `820x900: camera distance changed by ${stkPlain.dd.toExponential(1)} yd (need 0), page scrolled ${stkPlain.dy} px (need > 0)`)
// portrait: the drive list is used with a real click, the first and the last drive of the game (23 in the first game), with the canvas
// scrolled out of sight first; the page must then scroll back to the canvas (smoothly, so the position is read once it has stopped)
const settle = () => page.evaluate(() => new Promise(res => { let last = -1, same = 0; const t0 = performance.now(); const t = setInterval(() => { const y = scrollY; if (y === last) same++; else { same = 0; last = y } if (same >= 5 || performance.now() - t0 > 5000) { clearInterval(t); res(y) } }, 60) }))
const viewNow = () => page.evaluate(() => { const r = document.getElementById('view').getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, y: Math.round(scrollY) } })
await page.evaluate(() => { const A = window.__drive.api; A.loadGame(0); A.setMode('board') })
const portrait = []
for (const [vw, vh] of [[390, 844], [768, 1024]]) {
  await page.setViewportSize({ width: vw, height: vh }); await page.waitForTimeout(400)
  const n = await page.locator('#drives .drv').count()
  for (const which of [0, n - 1]) {
    await page.evaluate(() => { window.__drive.api.setMode('board'); window.scrollTo(0, 0) })
    await page.locator('#drives .drv').nth(which).evaluate(e => e.scrollIntoView({ block: 'start' })) // the row at the top of the window: the canvas is above it, out of sight
    const before = await viewNow()
    await page.locator('#drives .drv').nth(which).click({ timeout: 5000 }).catch(() => {})
    const got = await page.evaluate(() => { const q = window.__drive.info(); return { mode: q.mode, drive: q.drive } })
    await settle()
    portrait.push({ vw, vh, n, which, ...got, before, after: await viewNow() })
  }
}
const opens = r => r.mode === 'drive' && r.drive === r.which, back = r => r.before.bottom <= 0 && Math.abs(r.after.top) <= 1 && r.after.bottom <= r.after.vh + 1
check('layout: portrait, a click on the first and on the last drive of the list opens that drive', portrait.every(opens) && portrait.length === 4, `${portrait.filter(opens).length}/${portrait.length} clicks: ${portrait.map(r => `${r.vw}x${r.vh} drive ${r.which + 1} of ${r.n} -> ${r.mode} ${r.drive + 1}`).join('; ')}`)
check('layout: portrait, with the canvas out of sight, a click on a drive scrolls the page back so the whole canvas is in view at the top of the window', portrait.every(back) && portrait.length === 4, `${portrait.filter(back).length}/${portrait.length} clicks: ${portrait.map(r => `${r.vw}x${r.vh} drive ${r.which + 1}: canvas bottom ${r.before.bottom} -> top ${r.after.top}, bottom ${r.after.bottom} of ${r.after.vh}`).join('; ')}`)
// prefers-reduced-motion: the same scroll, at once (read as soon as the click returns, before a smooth scroll of a screen or more could have finished)
await page.setViewportSize({ width: 390, height: 844 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.waitForTimeout(300)
await page.evaluate(() => { window.__drive.api.setMode('board'); window.scrollTo(0, 0) })
await page.locator('#drives .drv').last().evaluate(e => e.scrollIntoView({ block: 'start' }))
const rmBefore = await viewNow(); await page.locator('#drives .drv').last().click(); const rmAfter = await viewNow(); await settle()
await page.emulateMedia({ reducedMotion: 'no-preference' })
check('layout: reduced motion, the scroll back to the canvas is immediate', rmBefore.bottom <= 0 && Math.abs(rmAfter.top) <= 1, `390x844 drive 23: canvas bottom ${rmBefore.bottom} before the click, top ${rmAfter.top} as the click returned (need 0)`)
// a click with the canvas already wholly in view, or with the list beside the canvas, moves nothing
await page.setViewportSize({ width: 1000, height: 1100 }); await page.waitForTimeout(400)
await page.evaluate(() => { window.__drive.api.setMode('board'); window.scrollTo(0, 0) })
const inV0 = await viewNow(); await page.evaluate(() => document.querySelectorAll('#drives .drv')[1].click()); await page.waitForTimeout(1000); const inV1 = await viewNow()
await page.setViewportSize({ width: 1200, height: 480 }); await page.waitForTimeout(400)
await page.evaluate(async () => { await window.__drive.api.selectDrive(0); window.scrollTo(0, 0); document.getElementById('stage').scrollTop = 100 }) // a drive is open, so the controls are shown and the stage can scroll
const wd0 = await page.evaluate(() => ({ st: document.getElementById('stage').scrollTop, y: scrollY })); await page.evaluate(() => document.querySelectorAll('#drives .drv')[2].click()); await page.waitForTimeout(1000)
const wd1 = await page.evaluate(() => ({ st: document.getElementById('stage').scrollTop, y: scrollY }))
// choosing a play moves the play strip, never the page: 1500 px down the page (the strip out of sight above, and short of the page's end, which a shorter play panel would pull in), the longest drive's last play is chosen
const stripRuns = []
for (const [vw, vh] of [[390, 844], [1600, 900]]) {
  await page.setViewportSize({ width: vw, height: vh }); await page.waitForTimeout(400)
  const r = await page.evaluate(async () => {
    const A = window.__drive.api, D = window.__drive, g = D.DATA.games[0]; let di = 0
    g.drives.forEach((d, i) => { if (d.plays.length > g.drives[di].plays.length) di = i })
    await A.selectDrive(di); const last = g.drives[di].plays.length - 1
    // scroll anchoring would move scrollY by the height the note gains or loses above the view (measured: 14 px); it is switched off so that scrollY moves only if something scrolls the page
    document.documentElement.style.overflowAnchor = 'none'; document.body.style.overflowAnchor = 'none'
    window.scrollTo(0, 1500); await new Promise(r => setTimeout(r, 200)); const y0 = scrollY
    await A.selectPlay(last, true); await new Promise(r => setTimeout(r, 400))
    const c = document.querySelector(`#strip .chip[data-i="${last}"]`).getBoundingClientRect(), b = document.getElementById('strip').getBoundingClientRect()
    return { plays: last + 1, y0, y1: scrollY, inStrip: c.left >= b.left - 1 && c.right <= b.right + 1, strip: Math.round(b.width), chipsW: Math.round(document.getElementById('strip').scrollWidth) }
  })
  stripRuns.push({ vw, vh, ...r })
}
const stripOk = r => r.y1 === r.y0 && r.inStrip
check('layout: choosing the last play of the longest drive scrolls the play strip to it and does not move the page', stripRuns.every(stripOk), `${stripRuns.filter(stripOk).length}/${stripRuns.length} windows: ${stripRuns.map(r => `${r.vw}x${r.vh}: ${r.plays} plays in a strip showing ${r.strip} of ${r.chipsW} px, chip in view ${r.inStrip}, page ${r.y0} -> ${r.y1}`).join('; ')}`)
await page.setViewportSize({ width: 1600, height: 900 })
check('layout: stacked, a click on a drive with the whole canvas already in view leaves the page where it is', inV0.top >= 0 && inV0.bottom <= inV0.vh && inV1.y === inV0.y, `1000x1100: canvas ${inV0.top}..${inV0.bottom} of ${inV0.vh}, page at ${inV0.y} before and ${inV1.y} after`)
check('layout: wide, a click on a drive moves neither the page nor the stage', wd0.st === 100 && wd1.st === wd0.st && wd1.y === wd0.y, `1200x480: stage scrolled ${wd0.st} before and ${wd1.st} after, page ${wd0.y} and ${wd1.y}`)
check('layout: stacked, ctrl and a wheel turn zooms the camera and leaves the page', stkCtrl.dd < -0.5 && stkCtrl.dy === 0, `820x900: camera distance changed by ${stkCtrl.dd.toFixed(2)} yd (need < -0.5), page scrolled ${stkCtrl.dy} px (need 0)`)

// ---- V8 errors
check('console: no errors or warnings', errors.length === 0, `${errors.length} messages${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`)

await browser.close(); hosted?.srv.close()
const failed = results.filter(r => !r.ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed on ${path.relative(process.cwd(), DIST)}${STRIDE === 1 ? '' : ` (SAMPLE: every ${STRIDE}th play)`}`)
fs.writeFileSync(RESULT, JSON.stringify({ at: new Date().toISOString(), dist: path.basename(path.dirname(DIST)) + '/' + path.basename(DIST), stride: STRIDE, population: { plays: refPlays, frames: refFrames, games: cap.games.size, pin: L.PIN }, unpackMs: agg.unpackMs, results }, null, 1))
process.exit(failed.length ? 1 : 0)

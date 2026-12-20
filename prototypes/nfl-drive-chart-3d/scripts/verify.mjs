// Verifies the DELIVERABLE (dist/index.html opened in a real browser), not the build.
// Every check prints its own denominator (Rule 91: a PASS must say what it covered).
// Usage: node scripts/verify.mjs [--dist <path>] [--shots <dir>]   exit 1 on any FAIL
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const DIST = path.resolve(arg('dist', path.join(ROOT, 'dist/index.html')))
const SHOTS = arg('shots', null)
const RESULT = path.resolve(arg('result', path.join(ROOT, 'data/verify-result.json')))
const CHROME = process.env.PW_CHROMIUM_EXECUTABLE || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined)

const results = []
const check = (name, ok, detail) => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  [${detail}]`) }

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 })
const errors = []
page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text()))) errors.push(`${m.type()}: ${m.text()}`) })
page.on('pageerror', e => errors.push('pageerror: ' + e.message))
page.on('requestfailed', r => errors.push('requestfailed: ' + r.url()))
const requests = []; page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) requests.push(r.url()) })

await page.goto('file://' + DIST)
await page.waitForFunction(() => window.__drive && window.__drive.info().frames > 5, null, { timeout: 90000 })
await page.waitForTimeout(1500)
const shot = async name => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, name) }) } }

// ---- V1 the page is self-contained
check('self-contained: no network requests', requests.length === 0, `${requests.length} non-file requests`)

// ---- V2 board: lanes
const boardInfo = await page.evaluate(() => {
  const D = window.__drive, out = []
  D.DATA.games.forEach((g, i) => { D.api.loadGame(i); out.push({ g: g.id, lanes: D.api.laneCount(), expect: g.drives.filter(d => d.kind !== 'patOnly' && d.start100 != null && d.end100 != null).length, rows: document.querySelectorAll('#drives .drv').length, drives: g.drives.length }) })
  D.api.loadGame(0); return out
})
check('board: one lane per drive, every game', boardInfo.every(b => b.lanes === b.expect && b.rows === b.drives), `${boardInfo.length} games, ${boardInfo.reduce((n, b) => n + b.lanes, 0)} lanes, ${boardInfo.reduce((n, b) => n + b.rows, 0)} list rows`)
await shot('board.png')

// ---- V3 sweep every play of every drive of every game: 22 players, positions equal the data
const sweep = await page.evaluate(() => {
  const D = window.__drive, A = D.api
  // independent re-implementation of the documented mapping: X = x - 60, Z = 26.65 - y
  const W = (x, y) => [x - 60, 26.65 - y]
  const r = { losDrawnOk: 0, fdDrawnOk: 0, fdTot: 0, plays: 0, tracked: 0, untracked: 0, rigOk: 0, sideOk: 0, posSnapOk: 0, posRelOk: 0, relPlays: 0, labelOk: 0, rosterOk: 0, chipOk: 0, namesOk: 0, namesTot: 0, losOk: 0, losTot: 0, maxErr: 0, bad: [] }
  D.DATA.games.forEach((g, gi) => {
    A.loadGame(gi)
    g.drives.forEach((d, di) => {
      if (d.kind === 'patOnly') return
      A.selectDrive(di)
      if (document.querySelectorAll('#strip .chip').length === d.plays.length) r.chipOk++
      d.plays.forEach((p, pi) => {
        A.selectPlay(pi, true); r.plays++
        const rigs = A.rigs()
        // the blue LOS line and the yellow first-down line that were actually added to the scene
        const lines = A.overlay.children.filter(o => o.geometry?.type === 'BoxGeometry' && o.geometry.parameters.depth > 50)
        if (lines[0] && Math.abs(lines[0].position.x - ((110 - p.yl) - 60)) < 1e-6) r.losDrawnOk++
        if (p.dn != null && p.ytg != null) { r.fdTot++; if (lines[1] && Math.abs(lines[1].position.x - (Math.min(110, 110 - p.yl + p.ytg) - 60)) < 1e-6) r.fdDrawnOk++ }
        if (!p.trk) { r.untracked++; if (rigs.length === 0) r.rigOk++; return }
        r.tracked++
        if (rigs.length === 22) r.rigOk++; else r.bad.push([g.id, p.id, 'rigs', rigs.length])
        if (rigs.filter(o => o.side === 'O').length === 11 && rigs.filter(o => o.side === 'D').length === 11) r.sideOk++
        if (document.querySelectorAll('#rosterBox .pl').length === 22) r.rosterOk++
        let ok = true; A.setT(0)
        rigs.forEach((o, i) => { const [X, Z] = W(p.trk.s[i * 2], p.trk.s[i * 2 + 1]); const e = Math.hypot(o.rig.root.position.x - X, o.rig.root.position.z - Z); r.maxErr = Math.max(r.maxErr, e); if (e > 1e-4 || o.id !== p.trk.ids[i]) ok = false })
        if (ok) r.posSnapOk++; else r.bad.push([g.id, p.id, 'snap'])
        if (p.trk.r) {
          r.relPlays++; let ok2 = true; A.setT(1)
          rigs.forEach((o, i) => { const [X, Z] = W(p.trk.r[i * 2], p.trk.r[i * 2 + 1]); const e = Math.hypot(o.rig.root.position.x - X, o.rig.root.position.z - Z); r.maxErr = Math.max(r.maxErr, e); if (e > 1e-4) ok2 = false })
          if (ok2) r.posRelOk++; else r.bad.push([g.id, p.id, 'release'])
          A.setT(0)
        }
        // every tracked player has a real name and number from the roster join
        rigs.forEach(o => { r.namesTot++; if (o.info.n && o.info.j != null) r.namesOk++ })
        // the line of scrimmage drawn equals 110 - yardline_100 (offense-right frame); the centre stands within 2 yd of it
        const c = rigs.find(o => o.pos === 'C' && o.side === 'O')
        if (c) { r.losTot++; if (Math.abs(c.sx - (110 - p.yl)) <= 2.0) r.losOk++ }
      })
    })
  })
  return r
})
check('sweep: 22 players on every tracked play (11 offense + 11 defense)', sweep.rigOk === sweep.plays && sweep.sideOk === sweep.tracked, `${sweep.tracked} tracked + ${sweep.untracked} untracked = ${sweep.plays} plays; rigs ok ${sweep.rigOk}/${sweep.plays}; 11v11 ${sweep.sideOk}/${sweep.tracked}`)
check('sweep: rendered positions equal the data at the snap', sweep.posSnapOk === sweep.tracked, `${sweep.posSnapOk}/${sweep.tracked} plays x 22 players, max error ${sweep.maxErr.toExponential(1)} yd`)
check('sweep: rendered positions equal the data at the release', sweep.posRelOk === sweep.relPlays, `${sweep.posRelOk}/${sweep.relPlays} plays with a pass_forward frame`)
check('sweep: every tracked player has roster name and jersey number', sweep.namesOk === sweep.namesTot, `${sweep.namesOk}/${sweep.namesTot} player-slots`)
check('sweep: roster panel lists 22, strip lists every play', sweep.rosterOk === sweep.tracked, `roster ${sweep.rosterOk}/${sweep.tracked}; strips ${sweep.chipOk} drives`)
check('sweep: centre within 2 yd of the LOS from yardline_100', sweep.losOk === sweep.losTot, `${sweep.losOk}/${sweep.losTot} plays with an offensive C (1 tracked play has none)`)
check('sweep: LOS and first-down lines are drawn where the data puts them', sweep.losDrawnOk === sweep.plays && sweep.fdDrawnOk === sweep.fdTot, `LOS ${sweep.losDrawnOk}/${sweep.plays} plays; first-down line ${sweep.fdDrawnOk}/${sweep.fdTot} plays with a down`)
check('sweep: no position drift or id order mismatch', sweep.bad.length === 0, `${sweep.bad.length} bad${sweep.bad.length ? ' e.g. ' + JSON.stringify(sweep.bad.slice(0, 3)) : ''}`)

// ---- V4 morph midpoint = average of the two real frames
const mid = await page.evaluate(() => {
  const D = window.__drive, A = D.api
  A.loadGame(0); A.selectDrive(3); const di = D.DATA.games[0].drives[3].plays.findIndex(p => p.trk?.r); A.selectPlay(di, true); A.setT(0.5)
  const p = D.DATA.games[0].drives[3].plays[di], rigs = A.rigs(); let m = 0
  rigs.forEach((o, i) => { const x = (p.trk.s[i * 2] + p.trk.r[i * 2]) / 2 - 60, z = 26.65 - (p.trk.s[i * 2 + 1] + p.trk.r[i * 2 + 1]) / 2; m = Math.max(m, Math.hypot(o.rig.root.position.x - x, o.rig.root.position.z - z)) })
  return { m, label: document.getElementById('morphLbl').textContent }
})
check('morph: t=0.5 is the midpoint and is labelled interpolated', mid.m < 1e-4 && /interpolated/.test(mid.label), `max error ${mid.m.toExponential(1)} yd; label "${mid.label}"`)

// ---- V5 pixels: the players are actually painted
await page.evaluate(() => { const A = window.__drive.api; A.setT(0); A.setCam('all22') })
await page.waitForTimeout(1600)
const clip = await page.evaluate(() => { const r = document.getElementById('gl').getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height - 130) } })
const withP = await page.screenshot({ clip }); await shot('drive-all22.png')
await page.evaluate(() => { window.__drive.api.rigGroup.visible = false }); await page.waitForTimeout(350)
const noP = await page.screenshot({ clip })
await page.evaluate(() => { window.__drive.api.rigGroup.visible = true })
const { default: zlib } = await import('node:zlib')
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

// ---- V6 player card for each of the 22 shows the data's name
const card = await page.evaluate(() => {
  const D = window.__drive, rows = [...document.querySelectorAll('#rosterBox .pl')]; let ok = 0
  rows.forEach(r => { r.click(); const name = D.DATA.players[r.dataset.id].n; if (document.getElementById('cardBody').textContent.includes(name)) ok++; r.click() })
  return { ok, total: rows.length }
})
check('card: selecting each of the 22 shows that player\'s record', card.ok === card.total && card.total === 22, `${card.ok}/${card.total}`)

// ---- V7 cameras
const cams = []
for (const c of ['all22', 'sideline', 'qb', 'top', 'defense', 'drive']) {
  await page.evaluate(k => window.__drive.api.setCam(k), c); await page.waitForTimeout(1250)
  cams.push(await page.evaluate(() => { const A = window.__drive.api; const p = A.camera.position, t = A.controls.target; return { ok: [p.x, p.y, p.z, t.x, t.y, t.z].every(Number.isFinite) && p.distanceTo(t) > 2 && p.distanceTo(t) < 150 } }))
  await shot(`cam-${c}.png`)
}
check('cameras: six presets settle at finite, sensible distances', cams.every(c => c.ok), `${cams.filter(c => c.ok).length}/6`)

// ---- V8 errors
check('console: no errors or warnings', errors.length === 0, `${errors.length} messages${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`)

await browser.close()
const failed = results.filter(r => !r.ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed on ${path.relative(process.cwd(), DIST)}`)
fs.writeFileSync(RESULT, JSON.stringify({ at: new Date().toISOString(), dist: path.basename(path.dirname(DIST)) + '/' + path.basename(DIST), results }, null, 1))
process.exit(failed.length ? 1 : 0)

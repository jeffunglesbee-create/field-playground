// Checks on the built page (dist/index.html) in a real browser, with a stand-in for the claude.ai connector runtime (window.claude).
// Every check prints how much it covered (Rule 91). What this CANNOT show: that the real FIELD Handoff connector, in a viewer's
// claude.ai, answers the way the stand-in does. The stand-in's envelope is the probe tool's documented shape; the real answer was read
// once from the deployed tool (outbox note), and the viewer's consent prompt is theirs to give.
//   1 states      no connector / cut reply / HTTP 403 / approval needed (and the Allow button) are named states, nothing is drawn as live
//   2 ingest      a read becomes score, clock, down and distance, the strip of plays, the newest play drawn, ESPN's names on the template bodies
//   3 anchors     the drawn ball is on the live line of scrimmage and end spot (the lines on the field too) on every drawn play, at the snap and at the end
//   4 live        a later read with new plays moves the page to the newest play; "show newest play" off keeps the viewer's play
//   5 replay      the recording steps play by play and says it is a recording
//   6 honesty     a play with no template shows no bodies and says why; badges name what is measured and what is template
//   7 framing     for each camera mode and 101 poses of three plays, at two viewport sizes: every promised point projects inside the canvas
//   8 geometry    22 bodies of at least 20,000 triangles each, no console error
// --mutant NAME   builds the page from a broken copy of src/ and requires a check to go red: ball-shift, los-line, no-labels, ignore-follow, narrow-lens
// Usage: node scripts/verify.mjs [--mutant NAME] [--plays N]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { chromium } = createRequire(path.join(ROOT, '../nfl-drive-chart-3d/package.json'))('playwright')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const MUTANT = arg('mutant', null), OUT = path.resolve(ROOT, MUTANT ? `data/verify-mutant-${MUTANT}.json` : 'data/verify-result.json')
const FEED = JSON.parse(fs.readFileSync(path.join(ROOT, 'test/fixtures/live-plays-0412Z-last20.json'), 'utf8'))
const REC = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/replay.json'), 'utf8')), RECSEQ = [...new Map(REC.bodies.flatMap(b => b.plays).map(p => [p.id, p.seq])).values()]
const rows = []
const check = (name, ok, covered) => { rows.push({ name, ok: !!ok, covered }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  [${covered}]`) }

// ---- the page under test: the real build, or one built from a broken copy of src/
const MUTS = {
  'ball-shift': ['src/main.js', 'ballMesh.position.set(bw.x, ballHeight(T, f), bw.z)', 'ballMesh.position.set(bw.x + 1, ballHeight(T, f), bw.z)'],
  'los-line': ['src/main.js', 'lineLos.position.x = los - 60', 'lineLos.position.x = los - 61'],
  'no-labels': ['src/main.js', 'if (cur.track) for (const b of cur.names.bound) {', 'if (false) for (const b of cur.names.bound) {'],
  'ignore-follow': ['src/main.js', 'if (fresh.length && (S.follow || S.curId == null)) showPlay(S.order.at(-1))', 'if (fresh.length && S.curId == null) showPlay(S.order.at(-1))'],
  'narrow-lens': null,
}
let html = path.join(ROOT, 'dist/index.html'), mutSrc = null
if (MUTANT && !(MUTANT in MUTS)) { console.error('unknown mutant ' + MUTANT); process.exit(2) }
if (MUTANT && MUTS[MUTANT]) {
  const [file, from, to] = MUTS[MUTANT]; mutSrc = path.join(ROOT, `.mut-src-${process.pid}`)
  fs.cpSync(path.join(ROOT, 'src'), mutSrc, { recursive: true })
  const f = path.join(mutSrc, path.basename(file)), text = fs.readFileSync(f, 'utf8'), n = text.split(from).length - 1
  if (n !== 1) { console.error(`ERROR mutant ${MUTANT}: anchor found ${n} times, not once. Nothing was mutated.`); fs.rmSync(mutSrc, { recursive: true }); process.exit(2) }
  fs.writeFileSync(f, text.replace(from, () => to))
  html = path.join(ROOT, `dist/mutant-${MUTANT}.html`)
  execFileSync('node', [path.join(ROOT, 'scripts/build.mjs'), '--src', mutSrc, '--out', html], { stdio: 'inherit' })
} else if (!fs.existsSync(html)) { console.error('dist/index.html is missing: run `npm run build`'); process.exit(2) }

// ---- the stand-in for window.claude: the probe tool's envelope as an object payload, in the modes a connector can answer
const envOf = body => { const t = JSON.stringify(body); return { target: 'https://field-relay-nba.example/nfl/live/plays?event=401873139&last=12', status: 200, contentType: 'application/json', bodyBytes: new TextEncoder().encode(t).length, body: t } }
const upto = k => ({ ...FEED, playsInFeed: k, plays: FEED.plays.slice(0, k) })
const MOCK = `(${function (envs) {
  const mode = new URLSearchParams(location.search).get('mock')
  if (!mode || mode === 'absent') return
  const state = { calls: [], handler: null, opts: null }; window.__mock = state
  const answer = (m, which) => {
    if (m === 'cut') { const e = envs.full; return { payload: { ...e, body: e.body.slice(0, 11500) + '…[truncated]', bodyBytes: e.bodyBytes + 5000 } } }
    if (m === 'status403') return { payload: { target: 'x', status: 403, contentType: 'application/json', bodyBytes: 30, body: '{"error":"path-not-whitelisted"}' } }
    return { payload: envs[which ?? 'full'], cache: { storedAt: Date.now() - 12000, revalidating: false } }
  }
  const mcp = {
    watchTool(server, tool, input, handler, opts) {
      state.calls.push({ server, tool, input, opts }); state.handler = handler; state.opts = opts
      queueMicrotask(() => { if (mode === 'approval') handler({ type: 'error', error: { code: 'approval_required', message: 'needs approval' } }); else handler({ type: 'data', result: answer(mode, mode === 'poll' ? 'early' : 'full') }) })
      return () => { state.stopped = true }
    },
    async callTool(server, tool, input) { state.calls.push({ server, tool, input, once: true }); return answer('ok', 'full') },
  }
  window.claude = { use: async name => (name === 'mcp' && mode !== 'null' ? mcp : null) }
}})(${JSON.stringify({ full: envOf(FEED), early: envOf(upto(14)) })})`

const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const errs = []
async function open(query, w = 1600, h = 900) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } }), page = await ctx.newPage()
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()) }); page.on('pageerror', e => errs.push(String(e)))
  await page.addInitScript(MOCK)
  await page.goto('file://' + html + (query ? '?' + query : ''))
  await page.waitForFunction(() => window.__live, null, { timeout: 60000 })
  return page
}
const text = (page, sel) => page.evaluate(s => document.querySelector(s)?.textContent ?? '', sel)

// ---- 1 states
{
  const none = await open('mock=absent'); await none.waitForTimeout(400)
  const b1 = await text(none, '#banner'), badge1 = await text(none, '#badges'), plays1 = await none.evaluate(() => window.__live.S.order.length)
  check('no connector: the page says it reads nothing, shows no live badge, holds no play, and does not fall back to the recording', /cannot reach your connectors/.test(b1) && /NOT READING/.test(badge1) && plays1 === 0 && !/RECORDING/.test(badge1), `banner "${b1.slice(0, 60)}", ${plays1} plays`)
  const cut = await open('mock=cut'); await cut.waitForTimeout(500)
  const b2 = await text(cut, '#banner'), p2 = await cut.evaluate(() => window.__live.S.order.length)
  check('a reply the connector cut is named (cut-by-connector) and nothing is drawn from it', /cut the reply/.test(b2) && p2 === 0, `banner "${b2.slice(0, 70)}", ${p2} plays`)
  const s403 = await open('mock=status403'); await s403.waitForTimeout(500)
  const b3 = await text(s403, '#banner'), p3 = await s403.evaluate(() => window.__live.S.order.length)
  check('an HTTP 403 from the relay is named and nothing is drawn', /HTTP 403/.test(b3) && p3 === 0, `banner "${b3.slice(0, 60)}"`)
  const ap = await open('mock=approval'); await ap.waitForTimeout(500)
  const b4 = await text(ap, '#banner'), vis = await ap.evaluate(() => !document.getElementById('allow').hidden), p4a = await ap.evaluate(() => window.__live.S.order.length)
  await ap.click('#allow'); await ap.waitForTimeout(800)
  const b5 = await text(ap, '#banner'), p4b = await ap.evaluate(() => window.__live.S.order.length), calls = await ap.evaluate(() => window.__mock.calls)
  check('approval needed: the Allow button shows, one click makes one callTool (not a watch), the read is drawn and the banner clears', /approval/.test(b4) && vis && p4a === 0 && calls.filter(c => c.once).length === 1 && p4b === 20 && b5 === '', `before ${p4a} plays, after ${p4b}; ${calls.length} calls, ${calls.filter(c => c.once).length} one-shot`)
  for (const pg of [none, cut, s403, ap]) await pg.context().close()
}

// ---- 2 ingest, 3 anchors, 6 honesty, 8 geometry (one live page, a full read)
const page = await open('mock=ok', 1600, 900)
await page.waitForFunction(() => window.__live.S.order.length > 0, null, { timeout: 30000 }); await page.waitForTimeout(600)
await page.evaluate(() => { window.__live.S.playing = false })
const w1 = await page.evaluate(() => window.__mock.calls[0])
check('the page watches FIELD Handoff probe_relay_route on /nfl/live/plays for the event, polled every 30 s', w1.server === 'FIELD Handoff' && w1.tool === 'probe_relay_route' && w1.input.route === '/nfl/live/plays?event=401873139&last=12' && w1.opts.refetchInterval === 30000, JSON.stringify(w1.input) + ' ' + JSON.stringify(w1.opts))
const hud = await page.evaluate(() => ({ score: document.getElementById('score').textContent, clock: document.getElementById('clock').textContent, down: document.getElementById('down').textContent, ptext: document.getElementById('ptext').textContent, strip: document.querySelectorAll('#strip button').length, badges: document.getElementById('badges').textContent, status: document.getElementById('status').textContent, labels: [...document.querySelectorAll('#labels .lbl')].map(e => e.textContent).filter(Boolean) }))
const last = FEED.plays.at(-1)
check('the head shows ESPN\'s score, the clock, the next down and distance with the spot, and the text of the newest play', hud.score.includes(`NE ${FEED.away.score}`) && hud.score.includes(`KC ${FEED.home.score}`) && /3rd & 1/.test(hud.down) && /KC ball at NE 41/.test(hud.down) && hud.ptext.includes('P.Mahomes scrambles right end') && hud.clock.includes(FEED.detail), `"${hud.score}" | "${hud.clock}" | "${hud.down}"`)
check('the strip lists the recent plays (20), the status line says when it was read and how old the newest play is', hud.strip === 20 && /read \d+ s ago/.test(hud.status) && /newest play stamped \d+ s ago/.test(hud.status), `${hud.strip} chips; "${hud.status}"`)
check('ESPN\'s two named players of the newest play are on bodies, and the badges say what is measured and what is template', hud.labels.some(t => /P\. Mahomes #15 · rusher/.test(t)) && hud.labels.some(t => /C\. Woodson #4 · tackler/.test(t)) && /PLAY-BY-PLAY: MEASURED/.test(hud.badges) && /ALL 22: TEMPLATE/.test(hud.badges) && /BALL SPOTS: MEASURED/.test(hud.badges) && /NAMES: ESPN \(2 on a body\)/.test(hud.badges), `labels ${JSON.stringify(hud.labels)}`)

// every drawn play: the ball at the snap and at the end, the lines on the field, the bodies
const N = Number(arg('plays', 20))
const res = await page.evaluate(async n => {
  const L = window.__live, out = []
  L.S.follow = false
  const ids = L.S.order.slice(-n)
  for (const id of ids) {
    L.showPlay(id); const cur = L.cur, T = cur.track
    const row = { id, seq: cur.play.seq, type: cur.play.type, kind: cur.cls.kind, drawn: !!T, reason: cur.reason, visible: [...L.pools.poolO, ...L.pools.poolD].filter(r => r.root.visible).length, los: L.lines.lineLos.visible ? L.lines.lineLos.position.x : null, end: L.lines.lineEnd.visible ? L.lines.lineEnd.position.x : null, catch: L.lines.lineCatch.visible ? L.lines.lineCatch.position.x : null, anchor: cur.anchor, badges: document.getElementById('badges').textContent }
    if (T) { L.setU(T.snap / (T.n - 1)); row.ballSnap = L.ballMesh.position.x; L.setU(1); row.ballEnd = L.ballMesh.position.x; row.tri = [...L.pools.poolO, ...L.pools.poolD].filter(r => r.root.visible).map(r => r.triangles()) }
    else { L.setU(0); row.ballEnd = L.ballMesh.position.x }
    out.push(row)
  }
  return out
}, N)
const drawn = res.filter(r => r.drawn)
let spots = 0, spotBad = 0
for (const r of drawn) {
  const a = r.anchor; spots++; if (Math.abs(r.ballSnap - (a.losX - 60)) > 1e-6) spotBad++
  if (r.kind !== 'pass_incomplete') { spots++; if (Math.abs(r.ballEnd - (a.endX - 60)) > 1e-6) spotBad++ }
  spots++; if (r.los == null || Math.abs(r.los - (a.losX - 60)) > 1e-6) spotBad++
  if (r.kind !== 'pass_incomplete') { spots++; if (r.end == null || Math.abs(r.end - (a.endX - 60)) > 1e-6) spotBad++ }
  if (r.kind === 'pass_complete') { spots++; if (r.catch == null || Math.abs(r.catch - (a.catchX - 60)) > 1e-6) spotBad++ }
}
check('on every drawn play the ball is on the live line of scrimmage at the snap and on the live end spot at the end, and the three lines on the field are on the measured spots', drawn.length > 0 && spots > 0 && spotBad === 0, `${drawn.length} drawn plays of ${res.length}, ${spots} positions compared (ball at snap, ball at end, line, end line, catch line), ${spotBad} off by more than a millionth of a yard`)
check('every drawn play shows exactly 22 bodies of at least 20,000 triangles each', drawn.every(r => r.visible === 22 && r.tri.length === 22 && r.tri.every(t => t >= 20000)), `${drawn.length} plays, min triangles ${Math.min(...drawn.flatMap(r => r.tri))}`)
const undrawn = res.filter(r => !r.drawn)
check('a play with no template shows no bodies, says why in a badge, and still puts the ball on its spot; the strip marks it', undrawn.length > 0 && undrawn.every(r => r.visible === 0 && /ALL 22: NOT DRAWN/.test(r.badges) && r.reason) && drawn.every(r => r.visible === 22), `${undrawn.length} plays without a template: ${[...new Set(undrawn.map(r => r.type))].join(', ')}`)

// ---- 4 live: a later read moves the page to the newest play
const early = await open('mock=poll', 1600, 900)
await early.waitForFunction(() => window.__live.S.order.length > 0, null, { timeout: 30000 })
const e1 = await early.evaluate(() => ({ n: window.__live.S.order.length, cur: window.__live.cur.play.seq }))
await early.evaluate(env => window.__mock.handler({ type: 'data', result: { payload: env } }), (() => { const t = JSON.stringify(FEED); return { target: 'x', status: 200, contentType: 'application/json', bodyBytes: new TextEncoder().encode(t).length, body: t } })())
await early.waitForTimeout(300)
const e2 = await early.evaluate(() => ({ n: window.__live.S.order.length, cur: window.__live.cur.play.seq }))
await early.evaluate(() => { document.getElementById('follow').click() }) // off
await early.evaluate(() => window.__live.showPlay(window.__live.S.order[3]))
const keep = await early.evaluate(() => window.__live.cur.play.seq)
check('a later read with 6 new plays moves the page to the newest play; with "show newest play" off, the viewer\'s chosen play stays', e1.n === 14 && e1.cur === FEED.plays[13].seq && e2.n === 20 && e2.cur === FEED.plays[19].seq && keep === FEED.plays[3].seq, `read 1: ${e1.n} plays, showing ${e1.cur}; read 2: ${e2.n}, showing ${e2.cur}; chosen ${keep}`)
await early.context().close()

// ---- 5 replay
const rep = await open('mock=absent&replayms=60', 1600, 900)
await rep.click('#src button[data-k=replay]'); await rep.waitForFunction(() => /End of the recording/.test(document.getElementById('banner').textContent), null, { timeout: 120000 }); await rep.waitForTimeout(300)
const rp = await rep.evaluate(() => ({ n: window.__live.S.order.length, badge: document.getElementById('badges').textContent, clock: document.getElementById('clock').textContent, banner: document.getElementById('banner').textContent, cur: window.__live.cur?.play.seq, src: window.__live.S.source }))
check(`replay: the recording steps through its ${RECSEQ.length} plays, every badge and the clock say it is a recording, and the end is announced`, rp.src === 'replay' && rp.n === RECSEQ.length && /FEED: RECORDING/.test(rp.badge) && /RECORDING/.test(rp.clock) && /End of the recording/.test(rp.banner) && rp.cur === RECSEQ.at(-1), `${rp.n} of ${RECSEQ.length} plays, newest ${rp.cur}; "${rp.clock}"; "${rp.banner.slice(0, 40)}"`)
await rep.context().close()

// ---- 7 framing
async function framing(label, W, H, seqs) {
  await page.setViewportSize({ width: W, height: H }); await page.waitForTimeout(700)
  const box = await page.evaluate(() => { const c = document.getElementById('gl'), r = c.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom), docW: document.documentElement.scrollWidth, docH: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight } })
  check(`layout ${label}: the canvas lies inside the viewport, the page does not scroll sideways, and the canvas is at least 240 px tall`, box.right <= box.iw && box.bottom <= box.ih && box.docW <= box.iw && box.h >= 240, `canvas ${box.w}x${box.h}, right edge ${box.right} of ${box.iw}, page ${box.docW}x${box.docH} in ${box.iw}x${box.ih}`)
  const r = await page.evaluate(async ({ mutant, seqs }) => {
    const C = window.__live, { THREE, camera, controls } = C, res = {}; C.S.playing = false; C.S.follow = false
    for (const seq of seqs) {
      const id = C.S.order.find(i => C.S.seen.get(i).seq === seq); C.showPlay(id)
      for (const mode of Object.keys(C.MODES)) {
        C.setCam(mode); let pts = 0, out = 0, behind = 0, worst = 0, poses = 0; const v = new THREE.Vector3()
        for (let k = 0; k <= 2 * C.STEPS; k++) {
          const u = k / (2 * C.STEPS), pose = C.poseAtU(u, mode)
          C.setLens(C.MODES[mode].fov); camera.position.set(...pose.pos); controls.target.set(...pose.target); camera.lookAt(controls.target)
          if (mutant === 'narrow-lens') { camera.fov *= 0.6; camera.updateProjectionMatrix() }
          camera.updateMatrixWorld(); camera.updateProjectionMatrix(); poses++
          const P = mode === 'wide' ? C.fitBuf : C.holdPoints(mode, u)
          for (let i = 0; i < P.length / 3; i++) { v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).project(camera); pts++; if (v.z > 1 || v.z < -1) behind++; const m = Math.max(Math.abs(v.x), Math.abs(v.y)); if (m > worst) worst = m; if (m > 1) out++ }
        }
        const key = `${seq} ${mode}`; res[key] = { poses, pts, out, behind, worst }
      }
    }
    return res
  }, { mutant: MUTANT, seqs })
  for (const mode of ['action', 'ball', 'wide']) {
    const q = Object.entries(r).filter(([k]) => k.endsWith(' ' + mode)).map(([, v]) => v)
    check(`framing ${label} ${mode}: every promised point is inside the canvas and in front of the camera`, q.every(x => x.out === 0 && x.behind === 0), `${q.reduce((a, x) => a + x.pts, 0)} points over ${q.reduce((a, x) => a + x.poses, 0)} poses of ${q.length} plays, ${q.reduce((a, x) => a + x.out, 0)} outside, ${q.reduce((a, x) => a + x.behind, 0)} behind, worst edge ${Math.max(...q.map(x => x.worst)).toFixed(3)} of 1.000`)
  }
}
const seqs = [396100, 369700, 379200] // a run, a completion, a sack
await framing('1600x900', 1600, 900, seqs)
await framing('390x844 portrait', 390, 844, seqs)
await page.setViewportSize({ width: 1600, height: 900 }); await page.waitForTimeout(800)

// ---- screenshots (not checks): the run with names, a completion, a play with no template; wide and portrait
if (!MUTANT) {
  fs.mkdirSync(path.join(ROOT, 'data/shots'), { recursive: true })
  const shot = async (name, seq, u, cam, W, H, who) => {
    await page.setViewportSize({ width: W, height: H }); await page.waitForTimeout(500)
    await page.evaluate(({ seq, u, cam, who }) => { const L = window.__live; L.S.follow = false; const id = L.S.order.find(i => L.S.seen.get(i).seq === seq); if (who) L.S.seen.set(id, { ...L.S.seen.get(id), who }); L.showPlay(id); L.setCam(cam); L.setU(u) }, { seq, u, cam, who })
    await page.waitForTimeout(1500); await page.screenshot({ path: path.join(ROOT, 'data/shots', name + '.png') })
  }
  await shot('run-mahomes-action', 396100, 0.7, 'action', 1600, 900)
  await shot('run-mahomes-portrait', 396100, 0.7, 'action', 390, 844)
  await shot('pass-synthetic-names-ball', 369700, 0.55, 'ball', 1600, 900, [{ role: 'passer', name: 'Test Passer', jersey: '1' }, { role: 'receiver', name: 'Test Receiver', jersey: '2' }, { role: 'tackler', name: 'Test Tackler', jersey: '3' }])
  await shot('kickoff-no-template', 385500, 0, 'action', 1600, 900)
  await shot('sack-wide', 379200, 0.8, 'wide', 1600, 900)
  await page.setViewportSize({ width: 1600, height: 900 })
}
check('no page error and no console error across the run', errs.length === 0, `${errs.length} errors${errs.length ? ': ' + errs[0] : ''}`)
await browser.close()
if (mutSrc) { fs.rmSync(mutSrc, { recursive: true }); fs.rmSync(html) }

const fails = rows.filter(r => !r.ok).length
fs.writeFileSync(OUT, JSON.stringify({ mutant: MUTANT, when: new Date().toISOString(), checks: rows.length, failed: fails, rows }, null, 1))
console.log(`${rows.length - fails} of ${rows.length} checks passed${MUTANT ? ` (mutant ${MUTANT}: a red result is the expected one)` : ''}; wrote ${path.relative(ROOT, OUT)}`)
process.exit(MUTANT ? (fails > 0 ? 0 : 3) : (fails ? 1 : 0))

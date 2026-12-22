// Checks on the page's pure modules (src/feed.js, src/graft.js, src/live.js) against REAL data: 20 plays of Monday night's game
// (NE at KC, ESPN event 401873139) as the relay's /nfl/live/plays shaped them, and the donor library cut from the Big Data Bowl capture.
// Every check prints how much it covered (Rule 91). `--mutate` breaks the modules 16 ways and requires each break to turn a check red
// (Rule 90); a mutation whose anchor is not unique, or that changed nothing, is an ERROR and not a result.
// Usage: node test/units.mjs [--mutate]
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url)), SRC = path.join(HERE, '../src')
const FEED = JSON.parse(fs.readFileSync(path.join(HERE, 'fixtures/live-plays-0412Z-last20.json'), 'utf8'))
const REC = JSON.parse(fs.readFileSync(path.join(HERE, '../data/replay.json'), 'utf8'))
const DON = JSON.parse(fs.readFileSync(path.join(HERE, '../data/donors.json'), 'utf8'))
const clone = o => JSON.parse(JSON.stringify(o))
const imp = async f => import(pathToFileURL(f).href + '?t=' + Math.random().toString(36).slice(2))

// the probe tool's envelope as it answers: {target, status, contentType, bodyBytes, body}
const envelope = (bodyText, over = {}) => ({ target: 'https://relay/nfl/live/plays?event=1&last=12', status: 200, contentType: 'application/json', bodyBytes: new TextEncoder().encode(bodyText).length, body: bodyText, ...over })

async function checks(paths) {
  const F = await imp(paths.feed), G = await imp(paths.graft), L = await imp(paths.live)
  const rows = [], check = (name, ok, covered) => rows.push({ name, ok: !!ok, covered })
  const body = JSON.stringify(FEED), plays = FEED.plays, D = DON.donors

  // ---- the connector's answer
  const cases = [
    ['full envelope as an object', { payload: envelope(body) }, r => r.ok && r.feed.plays.length === 20],
    ['full envelope as JSON text', { payload: JSON.stringify(envelope(body)) }, r => r.ok],
    ['envelope in the first text block when there is no payload', { content: [{ type: 'text', text: JSON.stringify(envelope(body)) }] }, r => r.ok],
    ['the route\'s own JSON as the payload', { payload: FEED }, r => r.ok],
    ['body cut by the connector', { payload: envelope(body.slice(0, 12000) + '…[truncated 600 bytes]', { bodyBytes: body.length + 600 }) }, r => !r.ok && r.code === 'cut-by-connector'],
    ['HTTP 403 from the relay', { payload: envelope('{"error":"path-not-whitelisted"}', { status: 403 }) }, r => !r.ok && r.code === 'probe-status-403'],
    ['body that is not JSON', { payload: envelope('<html>') }, r => !r.ok && r.code === 'body-not-json'],
    ['JSON that is not the live-plays shape', { payload: envelope('{"hello":1}') }, r => !r.ok && r.code === 'bad-shape'],
    ['the relay\'s own error JSON', { payload: envelope('{"error":"event must be a numeric ESPN game id"}') }, r => !r.ok && r.code === 'relay-error'],
    ['no payload at all', {}, r => !r.ok && r.code === 'no-payload'],
  ]
  const bad = cases.filter(([, input, ok]) => !ok(F.unwrapProbe(input))).map(c => c[0])
  check('the connector\'s answer is read, or a named failure is given, for each shape it can take', bad.length === 0, `${cases.length} cases, failing: ${bad.join('; ') || 'none'}`)

  // ---- spots, from ESPN's numbers
  let spotN = 0, spotBad = 0
  for (const p of plays) { const a = F.anchorOf(p); if (p.start) { spotN++; if (a.losX !== 110 - p.start.yardsToEndzone) spotBad++ } if (p.end) { spotN++; if (a.endX !== 110 - p.end.yardsToEndzone) spotBad++ } }
  const mah = plays.find(p => p.seq === 396100), am = F.anchorOf(mah)
  check('a spot is 110 minus ESPN\'s yardsToEndzone, for every start and end of the 20 plays; the Mahomes run goes 55 to 69', spotBad === 0 && spotN > 0 && am.losX === 55 && am.endX === 69, `${spotN} spots, ${spotBad} differ`)
  const rec = plays.find(p => p.seq === 369700), ar = F.anchorOf(rec)
  check('a completed pass is caught at the line plus the yards minus the yards after the catch (55 + 14 - 4 = 65 for the 14-yard reception, 4 after the catch)', ar.catchX === ar.losX + rec.yards - (rec.yac ?? 0) && ar.catchX === 65 && rec.yards === 14 && rec.yac === 4, `1 reception, los ${ar.losX}, yards ${rec.yards}, yac ${rec.yac}, catch ${ar.catchX}`)

  // ---- a premise tested, not assumed: ESPN's statYardage is the ball's travel from start to end spot
  const mv = plays.filter(p => ['Rush', 'Pass Reception', 'Sack', 'Passing Touchdown', 'Rushing Touchdown'].includes(p.type) && p.start && p.end && p.start.team === p.end.team && !p.penalty)
  const off = mv.filter(p => F.anchorOf(p).endX - F.anchorOf(p).losX !== p.yards)
  check('ESPN\'s yards equal end spot minus line of scrimmage on every moving play with no penalty (the premise the catch spot rests on)', off.length === 0 && mv.length > 0, `${mv.length} plays, ${off.length} differ${off.length ? ': ' + off.map(p => `${p.seq} ${p.type} yards ${p.yards} spots ${F.anchorOf(p).endX - F.anchorOf(p).losX}`).join(', ') : ''}`)

  // ---- which plays have a template
  const want = { 'Rush': 'run', 'Pass Reception': 'pass_complete', 'Pass Incompletion': 'pass_incomplete', 'Sack': 'sack' }
  const wrong = plays.filter(p => { const c = F.classify(p); const w = (p.penalty || p.turnover) ? null : want[p.type] ?? null; return (c.kind ?? null) !== w }).map(p => `${p.seq} ${p.type}`)
  check('a play\'s template kind follows its type; kickoff, field goal, timeout, warning and penalty have none, each with a reason', plays.length === 20 && new Set(plays.map(p => p.id)).size === 20 && wrong.length === 0 && plays.filter(p => !F.classify(p).kind).every(p => F.classify(p).reason), `${plays.length} plays, ${plays.filter(p => F.classify(p).kind).length} with a template, wrong: ${wrong.join('; ') || 'none'}`)
  const k1 = F.classify({ ...clone(mah), text: 'P.Mahomes kneels to KC 44 for -1 yards.' }), k2 = F.classify({ ...clone(mah), end: { ...mah.end, team: 'NE' } }), k3 = F.classify({ ...clone(mah), turnover: true }), k4 = F.classify({ ...clone(mah), start: null }), k5 = F.classify({ ...clone(mah), penalty: true })
  check('a kneel, a change of sides, a turnover, a penalty and a missing start each have no template', [k1, k2, k3, k4, k5].every(c => !c.kind && c.reason) && !!F.classify(mah).kind, '5 synthetic variants of a real play, and the real play itself still has one')
  check('an incomplete pass reads its depth from the text', F.classify({ type: 'Pass Incompletion', text: 'X pass incomplete deep left to Y.', start: { team: 'KC', yardsToEndzone: 50 } }).depth === 'deep' && F.classify(plays.find(p => p.type === 'Pass Incompletion')).depth !== undefined, '2 plays')

  // ---- the feed's new plays
  const seen = new Map(), p1 = { id: 'a', who: [{ role: 'passer' }] }, p1b = { id: 'a', who: [] }, p2 = { id: 'b', who: [] }, p2b = { id: 'b', who: [{ role: 'tackler' }] }
  const f1 = F.mergePlays(seen, [p1]), f2 = F.mergePlays(seen, [p1b, p2]), f3 = F.mergePlays(seen, [p2b])
  check('a play is new once; its named players are kept from the first sighting and a later empty sighting does not erase them; a later sighting fills an empty one', f1.length === 1 && f2.length === 1 && f3.length === 0 && seen.get('a').who.length === 1 && seen.get('b').who[0].role === 'tackler', '3 reads, 2 plays')
  const sd = F.sidesOf(FEED, mah)
  check('the team with the ball is found from the play\'s own start team, and the other is the defense', sd.off.abbr === 'KC' && sd.def.abbr === 'NE' && sd.offIsHome === true, '1 play')

  // ---- the graft
  // two sets of real plays: the 20 of 04:12Z (a game in progress, with a named player) and the 20 of the finished game as the DEPLOYED route served them
  const recPlays = [...new Map(REC.bodies.flatMap(b => b.plays).map(q => [q.id, q])).values()], allPlays = [...new Map([...plays, ...recPlays].map(q => [q.id, q])).values()]
  let nFit = 0, anchorsChecked = 0, anchorBad = 0, inField = 0, outField = 0, pairs = 0, pairBad = 0, peakBad = 0, noTemplate = [], unexplained = 0, withKind = 0
  for (const p of allPlays) {
    const c = F.classify(p); if (!c.kind) continue
    withKind++
    const a = F.anchorOf(p), fit = G.fitPlay(D, c, a)
    if (!fit.ok) { noTemplate.push(p.seq); if (!fit.reason || !Array.isArray(fit.rejected)) unexplained++; continue }
    nFit++
    const T = fit.track, E = T.E, ball = T.x[E - 1]
    const eq = (x, y) => { anchorsChecked++; if (Math.abs(x - y) > 1e-9) anchorBad++ }
    eq(ball[T.snap], a.losX)
    if (c.kind !== 'pass_incomplete') eq(ball[T.n - 1], a.endX)
    if (c.kind === 'pass_complete' && a.catchX != null) eq(ball[T.arrive], a.catchX)
    for (let k = 0; k < E; k++) for (let f = 0; f < T.n; f++) (T.x[k][f] >= G.X_MIN && T.x[k][f] <= G.X_MAX ? inField++ : outField++)
    if (G.playerPeak(T) > G.MAX_PLAYER_SPEED + 1e-9) peakBad++
    // the formation is the donor's: every player's offset from the ball at a frame equals the donor's own offset
    const don = D.find(d => d.id === fit.donor.id)
    for (let f = 0; f < T.n; f += 7) for (let k = 0; k < E - 1; k++) { pairs++; const mine = T.x[k][f] - ball[f], theirs = don.x[k][f] / 100 - don.x[E - 1][f] / 100; if (Math.abs(mine - theirs) > 1e-9) pairBad++ }
  }
  check('the drawn ball is exactly on the live line of scrimmage, the live catch spot and the live end spot', nFit > 0 && anchorBad === 0, `${nFit} plays drawn of ${allPlays.length} (${plays.length} of 04:12Z + ${recPlays.length} recorded from the deployed route, ${plays.length + recPlays.length - allPlays.length} shared), ${anchorsChecked} spots compared, ${anchorBad} off by more than a billionth of a yard`)
  check('every player stays on the field of play, and no player passes the speed limit', outField === 0 && peakBad === 0, `${inField + outField} positions, ${outField} outside; ${nFit} plays, ${peakBad} over ${G.MAX_PLAYER_SPEED} yd/s`)
  check('the formation is the template\'s: every player\'s offset from the ball equals the template\'s own offset', pairs > 0 && pairBad === 0, `${pairs} player-frames, ${pairBad} differ`)
  check('every play with a kind has a template, and a play without one is not drawn as bodies', noTemplate.filter(q => plays.some(x => x.seq === q)).length === 0 && nFit + noTemplate.length === withKind, `04:12Z set: ${plays.filter(q => F.classify(q).kind).length} with a kind, 0 refused; all ${allPlays.length} plays: ${nFit} drawn, ${noTemplate.length} refused`)
  check('a template refused for speed carries its reason and every rejected donor with its peak, never a silent blank', unexplained === 0, `${noTemplate.length} refusals over ${withKind} plays with a kind, ${unexplained} without a reason`)
  const scr = plays.find(p => p.seq === 388900), sfit = G.fitPlay(D, F.classify(scr), F.anchorOf(scr))
  check('a screen pass caught behind the line rejects the template that would make a player run 19.6 yd/s and takes the next', sfit.ok && sfit.rejected.length >= 1 && sfit.rejected.every(r => r.peak > G.MAX_PLAYER_SPEED) && sfit.peak <= G.MAX_PLAYER_SPEED, `rejected ${JSON.stringify(sfit.rejected)}, used ${sfit.donor?.id} at ${sfit.peak?.toFixed(1)}`)
  // a deep template placed 2 yards from the goal line would carry players out the back of the end zone: they stop at the field's edge
  const deep = D.find(d => d.kind === 'pass_complete' && d.net > 35), edge = G.buildTrack(deep, { losX: 108, endX: 112, catchX: 111 })
  let outside = 0, total = 0; for (let k = 0; k < edge.E; k++) for (let f = 0; f < edge.n; f++) { total++; if (edge.x[k][f] < G.X_MIN || edge.x[k][f] > G.X_MAX) outside++ }
  check('a template placed so close to the goal line that it would run off the field is held at the field\'s edge, and the page counts how many positions were held', outside === 0 && edge.clamped.n > 0, `${total} positions, ${outside} outside, ${edge.clamped.n} held at the edge`)
  const none = G.fitPlay(D.filter(d => d.kind === 'pass_complete').slice(0, 1), { kind: 'pass_complete' }, { losX: 20, endX: 99, catchX: 80 })
  check('when no template can be stretched that far, the answer is no template with a reason', !none.ok && /pass/.test(none.reason) && none.rejected.length === 1, '1 impossible play (79 yards from a 4-yard template)')

  // ---- the donor library
  const sides = D.map(d => d.ent.filter(e => e.side === 'O').length + '/' + d.ent.filter(e => e.side === 'D').length + '/' + d.ent.filter(e => e.side === 'B').length)
  check('every template has 11 offense, 11 defense and the ball, a position for each, and no name, number or id anywhere', D.length === 15 && sides.every(s => s === '11/11/1') && !/nflId|displayName|"name"|jersey|"desc"|gsis/.test(JSON.stringify(D)) && D.every(d => d.ent.every(e => e.pos)), `${D.length} templates, sides ${[...new Set(sides)].join(',')}`)
  const kinds = D.reduce((a, d) => ((a[d.kind] = (a[d.kind] || 0) + 1), a), {})
  check('the library holds 5 runs, 7 completions (5 by distance, 2 by yards after the catch), 2 incompletions and 1 sack', kinds.run === 5 && kinds.pass_complete === 7 && kinds.pass_incomplete === 2 && kinds.sack === 1, JSON.stringify(kinds))

  // ---- names: only what ESPN named, only on the role's body
  const runFit = G.fitPlay(D, F.classify(mah), F.anchorOf(mah)), nm = G.bindNames(runFit.track, mah.who), T = runFit.track
  const rush = nm.bound.find(b => b.role === 'rusher'), tack = nm.bound.find(b => b.role === 'tackler')
  const nearest = (side, skip) => { let best = null; for (let k = 0; k < 22; k++) { if (T.ent[k].side !== side || skip.includes(k)) continue; const d = Math.hypot(T.x[k][T.n - 1] - T.x[22][T.n - 1], T.y[k][T.n - 1] - T.y[22][T.n - 1]); if (!best || d < best.d) best = { k, d } } return best.k }
  check('Mahomes\'s run: the rusher is the offensive body nearest the ball at the end, the tackler the nearest defender, the two on different bodies', nm.bound.length === 2 && rush.k === nearest('O', []) && tack.k === nearest('D', []) && rush.k !== tack.k && T.ent[rush.k].side === 'O' && T.ent[tack.k].side === 'D' && rush.name === 'Patrick Mahomes', `${nm.bound.length} of ${mah.who.length} named players bound, ${nm.unbound.length} unbound`)
  const rec2 = plays.find(p => p.seq === 366500), pf = G.fitPlay(D, F.classify(rec2), F.anchorOf(rec2)), who3 = [{ role: 'passer', name: 'A', jersey: '1' }, { role: 'receiver', name: 'B', jersey: '2' }, { role: 'tackler', name: 'C', jersey: '3' }, { role: 'coach', name: 'Z' }]
  const nb = G.bindNames(pf.track, who3), qb = pf.track.ent.findIndex((e, k) => k < 22 && e.side === 'O' && e.pos === 'QB')
  check('a completed pass: the passer is on the template\'s quarterback, the receiver on another offensive body, the tackler on a defender, a role it does not know is left unbound', nb.bound.length === 3 && nb.bound.find(b => b.role === 'passer').k === qb && nb.bound.find(b => b.role === 'receiver').k !== qb && pf.track.ent[nb.bound.find(b => b.role === 'receiver').k].side === 'O' && pf.track.ent[nb.bound.find(b => b.role === 'tackler').k].side === 'D' && new Set(nb.bound.map(b => b.k)).size === 3 && nb.unbound.length === 1, `${who3.length} named, ${nb.bound.length} bound, ${nb.unbound.length} unbound`)

  // ---- the ball's height
  const hp = G.fitPlay(D, F.classify(rec2), F.anchorOf(rec2)).track
  let peakH = 0; for (let f = 0; f < hp.n; f++) peakH = Math.max(peakH, G.ballHeight(hp, f))
  check('the ball is on the ground before the snap, carried after it, and rises well above carry height between the throw and the arrival', G.ballHeight(hp, 0) === G.BALL_GROUND && Math.abs(G.ballHeight(hp, hp.snap + 8) - G.BALL_CARRY) < 0.4 && peakH > G.BALL_CARRY + 1, `peak ${peakH.toFixed(2)} m over ${hp.n} frames`)

  // ---- replay
  const recording = { recordedAt: 'test', route: 'x', bodies: [FEED] }, steps = L.replaySteps(recording)
  check('a recording steps through its plays in order: step i holds i+1 plays, the score and clock are the newest play\'s, only the last step\'s newest play has names', steps.length === 20 && steps.every((s, i) => s.plays.length === i + 1 && s.clock === plays[i].clock && s.away.score === plays[i].score[0] && s.home.score === plays[i].score[1]) && steps[19].plays[19].who.length === 2 && steps.slice(0, 19).every(s => !s.plays.at(-1).who.length), `${steps.length} steps`)

  // ---- connector failures
  const codes = ['approval_required', 'consent_required', 'needs_reauth', 'server_unavailable', 'tool_error', 'response_too_large', 'something_new']
  const de = codes.map(c => L.describeError({ code: c, message: 'm' }))
  check('each connector failure code gets its own sentence; approval and consent offer a button; a transient failure does not retract the feed', de[0].needsButton && de[1].needsButton && de[0].authz && !de[3].authz && !de[4].authz && new Set(de.map(d => d.text.split(' (')[0])).size >= 6 && de[6].code === 'something_new', `${codes.length} codes`)

  const log = []
  const feedback = []; const mkClaude = ({ mcp }) => ({ use: async () => mcp })
  const u1 = await L.startLive({ claudeObj: { use: async () => null }, event: '1', onFeed: f => feedback.push(['feed', f]), onState: s => log.push(s) })
  check('with no connector the page says so by name and reads nothing', log.length === 1 && log[0].kind === 'unavailable' && !feedback.length && typeof u1.stop === 'function', '1 attempt')
  let watchArgs = null, handler = null
  const mcp = { watchTool: (srv, tool, input, h, opts) => { watchArgs = { srv, tool, input, opts }; handler = h; return () => { watchArgs.stopped = true } }, callTool: async () => ({ payload: envelope(body) }) }
  const log2 = [], feeds = []
  const h2 = await L.startLive({ claudeObj: mkClaude({ mcp }), event: '401873139', onFeed: (f, m) => feeds.push([f, m]), onState: s => log2.push(s) })
  handler({ type: 'data', result: { payload: envelope(body), cache: { storedAt: 123, revalidating: false } } })
  handler({ type: 'data', result: { payload: envelope(body.slice(0, 500), { bodyBytes: 9000 }) } })
  handler({ type: 'error', error: { code: 'approval_required', message: 'needs approval' } })
  await h2.once()
  h2.stop()
  check('live: one watch of FIELD Handoff probe_relay_route with the event\'s route, polled every 30 s; a read reaches the page with its cache time; a cut reply and a denial are named; the Allow button reads once and delivers', watchArgs.srv === 'FIELD Handoff' && watchArgs.tool === 'probe_relay_route' && watchArgs.input.route === '/nfl/live/plays?event=401873139&last=12' && watchArgs.opts.refetchInterval === 30000 && feeds.length === 2 && feeds[0][1].storedAt === 123 && feeds[1][1].via === 'call' && log2.some(s => s.code === 'cut-by-connector') && log2.some(s => s.kind === 'denied' && s.needsButton) && watchArgs.stopped === true, `${feeds.length} reads, ${log2.length} states`)
  return rows
}

const real = { feed: path.join(SRC, 'feed.js'), graft: path.join(SRC, 'graft.js'), live: path.join(SRC, 'live.js') }
const report = rows => { for (const r of rows) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}  [${r.covered}]`); const f = rows.filter(r => !r.ok).length; console.log(`${rows.length - f} of ${rows.length} checks passed`); return f }

if (!process.argv.includes('--mutate')) process.exit(report(await checks(real)) ? 1 : 0)

// ---- Rule 90: break the modules, each break must turn a check red
const MUT = [
  ['feed', 'a spot measured from 100 not 110', 'export const spotX = yardsToEndzone => 110 - yardsToEndzone', 'export const spotX = yardsToEndzone => 100 - yardsToEndzone'],
  ['feed', 'the catch spot adds the yards after the catch', 'los + yards - yac', 'los + yards + yac'],
  ['feed', 'a cut reply is not noticed', 'env.bodyBytes > new TextEncoder()', 'env.bodyBytes < new TextEncoder()'],
  ['feed', 'an HTTP error is read as a reply', 'if (env.status !== 200)', 'if (false)'],
  ['feed', 'a later sighting erases the named players', 'if (!had.who?.length && p.who?.length) seen.set(p.id, { ...had, who: p.who })', 'seen.set(p.id, { ...had, who: p.who ?? [] })'],
  ['feed', 'a penalty play gets a template', "if (play.penalty) return none('a penalty is on the play')", ''],
  ['feed', 'the defense is read as the offense', 'const off = play?.start?.team ?? null', 'const off = play?.end?.team === play?.start?.team ? (feed.away?.abbr === play?.start?.team ? feed.home.abbr : feed.away.abbr) : null'],
  ['graft', 'the donor is moved the wrong way', 'const shift = anchor.losX - bx[donor.snap]', 'const shift = bx[donor.snap] - anchor.losX'],
  ['graft', 'the end spot is not stretched to', "if (donor.kind !== 'pass_incomplete' && anchor.endX != null) pts.push(", "if (false && anchor.endX != null) pts.push("],
  ['graft', 'the catch spot is not stretched to', "if (donor.kind === 'pass_complete' && donor.arrive != null && anchor.catchX != null) pts.push(", "if (false) pts.push("],
  ['graft', 'players may leave the field', 'if (v < X_MIN) { v = X_MIN; clamped.n++ } else if (v > X_MAX) { v = X_MAX; clamped.n++ }', ''],
  ['graft', 'the speed limit lets everything through', 'if (peak <= MAX_PLAYER_SPEED) return', 'if (peak >= 0) return'],
  ['graft', 'the passer is put on a defender', "track.ent[k].side === 'O' && track.ent[k].pos === 'QB'", "track.ent[k].side === 'D' && track.ent[k].pos === 'QB'"],
  ['graft', 'a tackler is put on the offense', "else if (p.role === 'sacker' || p.role === 'tackler') bind(near('D', end), p)", "else if (p.role === 'sacker' || p.role === 'tackler') bind(near('O', end), p)"],
  ['live', 'the Allow button never shows', "needsButton: code === 'approval_required' || code === 'consent_required'", 'needsButton: false'],
  ['live', 'the page never polls', '{ refetchInterval: POLL_MS }', '{}'],
]
const clean = await checks(real)
if (clean.some(r => !r.ok)) { report(clean); console.error('the unmutated modules must pass first'); process.exit(2) }
const tmp = []; let notCaught = 0
for (const [mod, name, from, to] of MUT) {
  const file = real[mod], text = fs.readFileSync(file, 'utf8'), n = text.split(from).length - 1
  if (n !== 1) { console.error(`ERROR mutant "${name}": anchor found ${n} times, not once. Nothing was mutated.`); process.exit(2) }
  const mutated = text.replace(from, () => to)
  if (mutated === text) { console.error(`ERROR mutant "${name}" changed nothing`); process.exit(2) }
  const mf = path.join(SRC, `.mut-${process.pid}-${mod}.js`); tmp.push(mf); fs.writeFileSync(mf, mutated)
  const rows = await checks({ ...real, [mod]: mf }), red = rows.filter(r => !r.ok)
  fs.unlinkSync(mf)
  console.log(`${red.length ? 'CAUGHT    ' : 'NOT CAUGHT'}  ${name}  (${red.length} of ${rows.length} checks red)`)
  if (!red.length) notCaught++
}
console.log(`${MUT.length - notCaught} of ${MUT.length} mutants caught; every anchor unique and applied`)
process.exit(notCaught ? 1 : 0)

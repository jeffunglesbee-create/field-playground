// What the page reads from the relay: GET /nfl/live/plays (field-relay-nba CONTRACTS.md "GET /nfl/live/plays"), reached through the
// FIELD Handoff connector's probe_relay_route tool. Pure functions only: nothing here touches the DOM, the clock or the network.
//
// Coordinates. ESPN's yardsToEndzone is the distance to the goal line the team with the ball is attacking. The page draws every
// play with the offense attacking +x of the capture's frame (x 0..120, goal lines at 10 and 110), so a spot is x = 110 - yardsToEndzone.

// ---- the connector's answer -> the feed, or a named failure ------------------------------------------------------------
// The probe tool answers {target, status, contentType, bodyBytes, body}; `body` is the route's text, cut at 12 KB by the tool.
// A failure is a CODE and a sentence, never a silent empty feed and never a stand-in.
export function unwrapProbe(result) {
  let env = result?.payload
  if (env === undefined) { const t = result?.content?.find?.(c => c?.type === 'text')?.text; env = t }
  if (typeof env === 'string') { try { env = JSON.parse(env) } catch { return fail('probe-not-json', 'The connector answered text that is not the probe envelope.') } }
  if (!env || typeof env !== 'object') return fail('no-payload', 'The connector answered nothing.')
  if (Array.isArray(env.plays) && env.away && env.home) return check(env) // a connector that returns the route's own JSON
  if (env.status !== 200) return fail(`probe-status-${env.status ?? 'none'}`, `The relay answered HTTP ${env.status ?? '(none)'} for ${env.target ?? 'the route'}.`)
  if (typeof env.body !== 'string') return fail('no-body', 'The probe envelope has no body.')
  if (typeof env.bodyBytes === 'number' && env.bodyBytes > new TextEncoder().encode(env.body).length + 2) {
    return fail('cut-by-connector', `The connector cut the reply (${env.bodyBytes} bytes at the relay, ${env.body.length} characters received). The relay route is meant to stay under the cut.`)
  }
  let feed; try { feed = JSON.parse(env.body) } catch { return fail('body-not-json', 'The reply body is not JSON.') }
  return check(feed)
}
const fail = (code, message) => ({ ok: false, code, message })
function check(feed) {
  if (feed?.error) return fail('relay-error', String(feed.error))
  if (!Array.isArray(feed?.plays) || !feed.away || !feed.home) return fail('bad-shape', 'The reply is JSON but not the live-plays shape (plays, away, home).')
  return { ok: true, feed }
}

// ---- spots -------------------------------------------------------------------------------------------------------------
export const spotX = yardsToEndzone => 110 - yardsToEndzone

// A play's ball spots in the capture's frame, from ESPN's own numbers. catchX is where a completed pass was caught: the line of
// scrimmage plus the yards gained minus the yards after the catch. No spot is invented: a missing number is a null.
export function anchorOf(play) {
  const s = play?.start, e = play?.end
  const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : null)
  const los = num(s?.yardsToEndzone) == null ? null : spotX(s.yardsToEndzone)
  const end = num(e?.yardsToEndzone) == null ? null : spotX(e.yardsToEndzone)
  const yards = num(play?.yards), yac = num(play?.yac) ?? 0
  return { losX: los, endX: end, catchX: los != null && yards != null ? los + yards - yac : null, yards: yards, yac: num(play?.yac) }
}

// ---- which template a play can wear --------------------------------------------------------------------------------------
const KIND = { 'Rush': 'run', 'Rushing Touchdown': 'run', 'Pass Reception': 'pass_complete', 'Passing Touchdown': 'pass_complete', 'Pass Incompletion': 'pass_incomplete', 'Sack': 'sack' }
// Returns {kind, depth?} or {kind: null, reason}. The reason is shown, not hidden: a play with no template says so.
const none = reason => ({ kind: null, reason })
export function classify(play) {
  const type = play?.type
  const kind = KIND[type]
  if (!kind) return none(`"${type ?? 'unknown'}" has no motion template`)
  if (play.penalty) return none('a penalty is on the play')
  if (play.turnover) return none('the ball changed hands')
  if (/\bkneel/i.test(play.text || '') || /\bspike/i.test(play.text || '')) return none('a kneel or a spike has no motion template')
  const s = play.start, e = play.end
  if (typeof s?.yardsToEndzone !== 'number') return none('the feed gives no starting spot for the play')
  if (kind !== 'pass_incomplete') {
    if (typeof e?.yardsToEndzone !== 'number') return none('the feed gives no ending spot for the play')
    if (s.team && e.team && s.team !== e.team) return none('the ball changed sides during the play')
  }
  if (kind === 'pass_incomplete') {
    const m = /incomplete\s+(short|deep)\b/i.exec(play.text || '')
    return { kind, depth: m ? m[1].toLowerCase() : null }
  }
  return { kind }
}

// ---- who has the ball, and which team is which ----------------------------------------------------------------------------
export function sidesOf(feed, play) {
  const off = play?.start?.team ?? null
  const offTeam = feed.away?.abbr === off ? feed.away : feed.home?.abbr === off ? feed.home : null
  const defTeam = offTeam === feed.away ? feed.home : offTeam === feed.home ? feed.away : null
  return { off: offTeam, def: defTeam, offIsHome: offTeam != null && offTeam === feed.home }
}

// ---- what is new -----------------------------------------------------------------------------------------------------------
// `seen` maps play id -> the play as first seen. ESPN attaches the named players ("who") to the NEWEST play only, so the first
// sighting is the only one that carries them: it is kept, and a later sighting of the same play never replaces a non-empty "who".
export function mergePlays(seen, plays) {
  const fresh = []
  for (const p of plays) {
    const had = seen.get(p.id)
    if (!had) { seen.set(p.id, p); fresh.push(p) } else if (!had.who?.length && p.who?.length) seen.set(p.id, { ...had, who: p.who })
  }
  return fresh
}

// ---- ages, for the badge ---------------------------------------------------------------------------------------------------
// The age of a play is measured from ESPN's own wallclock stamp on it to the viewer's clock at the moment of the read.
export function playAgeSeconds(play, nowMs) {
  const t = Date.parse(play?.wallclock ?? '')
  return Number.isFinite(t) ? Math.max(0, Math.round((nowMs - t) / 1000)) : null
}

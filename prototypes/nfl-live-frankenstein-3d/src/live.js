// The two sources of the page, one `ingest(feed, meta)` each. Neither is a stand-in for the other: the page says which one it is
// reading, and a failure is a named state, never an empty or substituted feed.
//
//   live    the viewer's FIELD Handoff connector, tool probe_relay_route, route /nfl/live/plays?event=<id>&last=12, polled with
//           watchTool (the runtime clamps refetchInterval to 30 s and pauses it while the tab is hidden). The relay caches that
//           route 25 s. A watch never asks the viewer for approval, so `approval_required` gets a button that makes the same call
//           once with callTool, which does ask.
//   replay  a recording of the route's own bodies (data in the page), stepped one play at a time. Labelled as a recording.
import { unwrapProbe } from './feed.js'

export const SERVER = 'FIELD Handoff', TOOL = 'probe_relay_route', POLL_MS = 30000
export const routeFor = (event, last = 12) => `/nfl/live/plays?event=${encodeURIComponent(event)}&last=${last}`

// what each connector failure means to the viewer, and whether the page is still reading (authz codes retract what is shown as live)
const AUTHZ = new Set(['approval_required', 'consent_required', 'not_granted', 'needs_reauth', 'server_not_connected', 'selection_required', 'server_not_found', 'not_in_manifest', 'blocked_by_policy', 'capability_disabled', 'capability_removed', 'user_changed'])
export function describeError(err) {
  const code = err?.code ?? 'upstream_error'
  const text = {
    approval_required: 'The page needs your approval to read the relay through FIELD Handoff.',
    consent_required: 'You have not allowed FIELD Handoff for this page.',
    not_granted: 'FIELD Handoff is not granted to this page.',
    needs_reauth: 'FIELD Handoff needs you to reconnect it.',
    server_not_connected: 'FIELD Handoff is not connected for you.',
    selection_required: 'More than one connector matches FIELD Handoff; choose one in Claude.',
    server_not_found: 'FIELD Handoff is not among your connectors.',
    not_in_manifest: 'This page is not declared to use FIELD Handoff.',
    blocked_by_policy: 'Your organization blocks FIELD Handoff for pages.',
    capability_disabled: 'This view has no connector access.',
    capability_removed: 'This view has no connector access.',
    user_changed: 'The signed-in account changed; reload the page.',
    server_unavailable: 'FIELD Handoff did not answer in time.',
    tool_error: 'The relay probe tool reported a failure.',
    response_too_large: 'The connector reply was larger than the platform passes to a page.',
    rate_limited: 'The page used up its connector budget for now.',
  }[code] ?? 'The connector failed in a way this page does not know.'
  return { code, text: `${text}${err?.message ? ` (${String(err.message).slice(0, 160)})` : ''}`, authz: AUTHZ.has(code), retryable: !!err?.retryable, needsButton: code === 'approval_required' || code === 'consent_required' }
}

// `claudeObj` is window.claude (null outside a claude.ai artifact). Returns {stop, once}; once() makes one callTool (asks the viewer).
export async function startLive({ claudeObj, event, onFeed, onState, now = () => Date.now() }) {
  let mcp = null
  try { mcp = await claudeObj?.use?.('mcp') } catch (e) { mcp = null }
  if (!mcp) { onState({ kind: 'unavailable', code: 'no-mcp', text: 'This view cannot reach your connectors (the page is not open inside claude.ai, or the viewer has none). Nothing is being read.' }); return { stop() {}, once: async () => {} } }
  const route = routeFor(event)
  onState({ kind: 'connecting', text: `Reading ${route} through ${SERVER}.` })
  const take = (result, via) => {
    const un = unwrapProbe(result)
    if (!un.ok) { onState({ kind: 'bad-reply', code: un.code, text: un.message }); return }
    onFeed(un.feed, { via, polledAt: now(), storedAt: result?.cache?.storedAt ?? null, revalidating: !!result?.cache?.revalidating })
  }
  const fromError = err => { const d = describeError(err); onState({ kind: d.authz ? 'denied' : 'error', code: d.code, text: d.text, needsButton: d.needsButton, retryable: d.retryable }) }
  const stop = mcp.watchTool(SERVER, TOOL, { route }, ev => { if (ev.type === 'data') take(ev.result, 'watch'); else fromError(ev.error) }, { refetchInterval: POLL_MS })
  const once = async () => { try { take(await mcp.callTool(SERVER, TOOL, { route }), 'call') } catch (e) { fromError(e) } }
  return { stop, once }
}

// A recording is {recordedAt, route, bodies: [route body, ...]}: the route's own replies in the order they were read. The player walks
// each body's plays one at a time, in order, and gives the page the body as it would have read it at that point: the plays so far, and
// the score and clock of the newest of them (a play carries both). The first body's older plays are shown first, then each later
// body's new plays. `who` is only present on a body's newest play (ESPN's own behaviour), so only that play steps with names.
export function replaySteps(recording) {
  const steps = [], seen = new Set()
  for (const body of recording.bodies) {
    body.plays.forEach((p, i) => {
      if (seen.has(p.id)) return
      seen.add(p.id)
      const plays = body.plays.slice(0, i + 1)
      steps.push({ ...body, state: 'replay', status: 'STATUS_REPLAY', detail: `recording of ${recording.recordedAt}`, period: p.period, clock: p.clock, away: { ...body.away, score: p.score[0] }, home: { ...body.home, score: p.score[1] }, plays })
    })
  }
  return steps
}
export function startReplay({ recording, onFeed, onState, everyMs = 4000, now = () => Date.now() }) {
  const steps = replaySteps(recording); let i = 0, timer = null
  const tick = () => { if (i >= steps.length) { onState({ kind: 'replay-end', text: `End of the recording (${steps.length} plays).` }); return } onFeed(steps[i++], { via: 'replay', polledAt: now(), storedAt: null, revalidating: false }); timer = setTimeout(tick, everyMs) }
  onState({ kind: 'replay', text: `Replaying a recording of ${recording.recordedAt}: ${steps.length} plays, one every ${everyMs / 1000} s.` })
  tick()
  return { stop() { clearTimeout(timer) }, steps: steps.length }
}

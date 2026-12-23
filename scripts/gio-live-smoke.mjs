import { fetchGioSlate, fetchGioV1, buildEvidenceLedger } from '../src/gio-client.js'

const sport = process.env.GIO_SMOKE_SPORT || 'nba'
const date = process.env.GIO_SMOKE_DATE || new Date().toISOString().slice(0,10)
const slate = await fetchGioSlate({ sport, date })
console.log(`GIO slate: HTTP ${slate.httpStatus}, ${slate.games.length} games for ${sport} on ${date}`)
if (!slate.games.length) {
  console.log('LIVE GAME READ SKIPPED: relay returned an empty slate; route connectivity and response shape passed.')
  process.exit(0)
}
const game = slate.games[0]
const event = String(game.espnEventId || game.nhleGameId || game.id || '')
if (!event) throw new Error('First relay game has no supported event identity.')
const result = await fetchGioV1({ sport, date, event })
const ledger = buildEvidenceLedger(result.data, { requestUrl: result.requestUrl, receivedAt: result.receivedAt })
console.log(`GIO record: HTTP ${result.httpStatus}, schema ${result.data.schema}, id ${result.data.id}, ${ledger.length} non-null evidence rows`)
console.log(`GIO sources: ${JSON.stringify(result.data.provenance.sources || {})}`)

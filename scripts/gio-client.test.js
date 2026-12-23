import test from 'node:test'
import assert from 'node:assert/strict'
import { validateGioV1, fetchGioV1, fetchGioSlate, buildEvidenceLedger, buildEvidenceBrief } from '../src/gio-client.js'

const sample = {
  schema:'field.gio.v1', id:'espn:123', sport:'nba', league:'NBA', state:'final',
  start:'2026-12-22T19:00Z',
  competitors:{away:{name:'Boston Celtics',score:104},home:{name:'Brooklyn Nets',score:99}},
  venue:{name:'Barclays Center',city:'Brooklyn'},
  market:{details:'BOS -4.5',overUnder:210.5},
  leaders:[{category:'points',player:'Player A',displayValue:'25'}],
  context:{seasonSeriesSummary:'Boston leads 2-1'},
  provenance:{assembledAt:'2026-12-22T23:00:00Z',sources:{slate:'ok'},groups:{scoreboard:{state:'ok',source:'espn_scoreboard'},leaders:{state:'ok',source:'espn_summary'}}}
}

test('accepts field.gio.v1 and rejects other schemas',()=>{
  assert.equal(validateGioV1(sample),sample)
  assert.throws(()=>validateGioV1({...sample,schema:'field.gio.v2'}),/Unsupported GIO schema/)
})
test('rejects incomplete identity and competitors',()=>{
  assert.throws(()=>validateGioV1({...sample,id:null}),/id/)
  assert.throws(()=>validateGioV1({...sample,competitors:{}}),/competitors.away/)
})
test('builds ledger with provenance and does not invent null facts',()=>{
  const rows=buildEvidenceLedger(sample,{requestUrl:'https://relay.test/v2/gio',receivedAt:'2026-12-22T23:01:00Z'})
  assert.equal(rows.find(x=>x.field==='competitors.away.score').source,'espn_scoreboard')
  assert.equal(rows.find(x=>x.field==='competitors.away.score').sourceState,'ok')
  assert.equal(rows.find(x=>x.field==='competitors.away.score').fetchedAt,null)
  assert.equal(rows.find(x=>x.field==='competitors.away.score').receivedAt,'2026-12-22T23:01:00Z')
  assert.equal(rows.some(x=>x.field==='venue.indoor'),false)
  assert.equal(rows.find(x=>x.field==='leaders[0]').value,JSON.stringify(sample.leaders[0]))
})
test('evidence brief separates facts from interpretation',()=>{
  const brief=buildEvidenceBrief(sample,buildEvidenceLedger(sample))
  assert.match(brief,/OBSERVED FACTS/)
  assert.match(brief,/No tactical, causal or cross-sport conclusion/)
})
test('fetches exact GIO route and validates its response',async()=>{
  let called=''
  const result=await fetchGioV1({sport:'nba',date:'2026-12-22',event:'123',baseUrl:'https://relay.test/',fetchImpl:async url=>{called=url;return new Response(JSON.stringify(sample),{status:200})}})
  assert.match(called,/\/v2\/gio\?/)
  assert.equal(result.data.id,'espn:123')
  assert.equal(result.httpStatus,200)
})
test('reports relay errors and rejects malformed query',async()=>{
  await assert.rejects(()=>fetchGioV1({sport:'nba',date:'bad',event:'123'}),/Enter sport/)
  await assert.rejects(()=>fetchGioV1({sport:'nba',date:'2026-12-22',event:'123',baseUrl:'https://relay.test',fetchImpl:async()=>new Response(JSON.stringify({error:'not on slate'}),{status:404})}),/not on slate/)
})

test('fetches a relay slate and validates the games collection',async()=>{ const result=await fetchGioSlate({sport:'nba',date:'2026-12-22',baseUrl:'https://relay.test/',fetchImpl:async url=>{assert.ok(url.includes('/v2/games?'));return new Response(JSON.stringify({games:[{id:'espn:123'}]}),{status:200})}});assert.equal(result.games.length,1);assert.equal(result.games[0].id,'espn:123') })
test('rejects an invalid relay slate shape',async()=>{await assert.rejects(()=>fetchGioSlate({sport:'nba',date:'2026-12-22',baseUrl:'https://relay.test',fetchImpl:async()=>new Response(JSON.stringify({events:[]}),{status:200})}),/no games array/)})

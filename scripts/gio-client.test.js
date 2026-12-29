import test from 'node:test'
import assert from 'node:assert/strict'
import { validateGioV1, fetchGioV1, fetchGioSlate, buildEvidenceLedger, buildEvidenceBrief, buildGioComparison, fetchGioJournalism } from '../src/gio-client.js'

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



test('fetches and validates the relay-owned archive journalism contract',async()=>{
  const payload={schema:'field.gio.journalism.v1',gameId:'archive:123',sport:'epl',league:'Premier League',date:'2026-12-28',home:'Liverpool',away:'Everton',score:{home:2,away:0},storyShape:{label:'Routine hold'},archiveWindow:{games:40,label:'40 archived Premier League games'},brief:{text:'Liverpool controlled the match.',numeralCount:0,numeralBudget:3,clauses:[{id:'c1',role:'lead',text:'Liverpool controlled the match.',receipt:{claimKind:'measured',facts:[{statement:'Final score',sources:[{provider:'field_archive',from:'D1 regular_season_games',field:'home_score,away_score'}]}],alternatives:[],limits:[]}}]},beatNotebook:[],callback:null,teamCallbacks:[],actorMemory:[],analyses:{outlier:{status:'insufficient'},rematch:{status:'not_found'},delivery:{status:'insufficient'},process:{status:'not_applicable'}},provenance:{assembledAt:'2026-12-29T00:00:00Z',sources:{archive:'ok'}}}
  let called=''
  const result=await fetchGioJournalism({sport:'epl',date:'2026-12-28',event:'123',baseUrl:'https://relay.test/',fetchImpl:async url=>{called=url;return new Response(JSON.stringify(payload),{status:200})}})
  assert.match(called,/\\/v2\\/gio\\/journalism\\?/)
  assert.equal(result.data.schema,'field.gio.journalism.v1')
  assert.equal(result.data.brief.clauses[0].receipt.facts[0].sources[0].provider,'field_archive')
})
test('rejects malformed and non-final archive journalism responses',async()=>{
  await assert.rejects(()=>fetchGioJournalism({sport:'epl',date:'bad',event:'123'}),/Enter sport/)
  await assert.rejects(()=>fetchGioJournalism({sport:'epl',date:'2026-12-28',event:'123',baseUrl:'https://relay.test',fetchImpl:async()=>new Response(JSON.stringify({error:'game not finalized in the archive'}),{status:404})}),/game not finalized/)
  await assert.rejects(()=>fetchGioJournalism({sport:'epl',date:'2026-12-28',event:'123',baseUrl:'https://relay.test',fetchImpl:async()=>new Response(JSON.stringify({schema:'wrong'}),{status:200})}),/Unsupported GIO journalism schema/)
})

test('compares only same-league records and preserves explicit metric basis',()=>{
  const second={...sample,id:'espn:456',competitors:{away:{name:'Miami Heat',score:91},home:{name:'Boston Celtics',score:108}},leaders:[{category:'points',player:'Player A',displayValue:'31'}]}
  const result=buildGioComparison([{data:sample},{data:second}])
  assert.equal(result.recordCount,2)
  assert.equal(result.comparablePairCount,1)
  assert.equal(result.pairs[0].metrics.find(x=>x.key==='home_score_margin').delta,22)
  assert.equal(result.pairs[0].metrics.find(x=>x.label==='Player A · points').delta,6)
  assert.deepEqual(result.pairs[0].sharedTeams,['Boston Celtics'])
})
test('withholds cross-sport numeric comparisons and does not turn missing scores into zero',()=>{
  const crossSport={...sample,id:'nhl:789',sport:'nhl',league:'NHL'}
  const result=buildGioComparison([{data:sample},{data:crossSport}])
  assert.equal(result.pairs[0].metrics.length,0)
  assert.match(result.pairs[0].limitation,/Different sports or leagues/)
  const missing={...sample,id:'espn:999',competitors:{away:{name:'A'},home:{name:'B'}},leaders:[]}
  const noScores=buildGioComparison([{data:sample},{data:missing}])
  assert.equal(noScores.pairs[0].metrics.length,0)
  assert.match(noScores.pairs[0].limitation,/No identical/)
})
test('returns no pair comparisons for a single record',()=>{
  const result=buildGioComparison([{data:sample}])
  assert.equal(result.recordCount,1)
  assert.equal(result.pairs.length,0)
})

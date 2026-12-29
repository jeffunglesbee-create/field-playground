import { createMemo, createSignal, onMount, onCleanup, Show, For } from 'solid-js'
import styles from './GioAtlas.module.css'
import { fetchGioV1, fetchGioSlate, fetchGioJournalism, buildEvidenceLedger, buildEvidenceBrief, buildGioComparison, DEFAULT_GIO_API_BASE } from '../gio-client.js'

const teams = [
  {name:'Liverpool FC',sport:'Football',league:'Premier League',season:'2025–26',kind:'club'},
  {name:'Manchester City',sport:'Football',league:'Premier League',season:'2025–26',kind:'club'},
  {name:'Arsenal',sport:'Football',league:'Premier League',season:'2025–26',kind:'club'},
  {name:'Golden State Warriors',sport:'Basketball',league:'NBA',season:'2025–26',kind:'club'},
  {name:'Boston Celtics',sport:'Basketball',league:'NBA',season:'2025–26',kind:'club'},
  {name:'Kansas City Chiefs',sport:'American Football',league:'NFL',season:'2025',kind:'club'},
  {name:'New York Rangers',sport:'Hockey',league:'NHL',season:'2025–26',kind:'club'},
  {name:'New York Yankees',sport:'Baseball',league:'MLB',season:'2025',kind:'club'}
]
const concepts = [
  {name:'Space occupation',type:'Tactical pattern',sports:'Football · Basketball · Hockey',detail:'How coordinated positioning controls valuable space and limits an opponent’s options.',confidence:'Analogy to investigate'},
  {name:'Pressure windows',type:'Temporal pattern',sports:'Football · Basketball · American Football',detail:'When teams coordinate pressure after possession changes, triggers or constrained exits.',confidence:'Comparative hypothesis'},
  {name:'Coaching lineage',type:'Organizational',sports:'All sports',detail:'How ideas travel through coaching relationships, staff movement and institutional memory.',confidence:'Relationship research'},
  {name:'Player development',type:'Longitudinal',sports:'All sports',detail:'How roles, opportunity, physical development and tactical demands change across seasons.',confidence:'Longitudinal research'}
]
const findings = [
  {title:'Space compression',text:'Compare how a press and a defensive shell reduce viable passing or movement options.',kind:'Tactical parallel'},
  {title:'Pressure windows',text:'Look for repeatable moments when coordinated pressure follows a transition or trigger.',kind:'Temporal pattern'},
  {title:'System continuity',text:'Separate tactical identity from personnel, coaching and competition changes.',kind:'Season archaeology'}
]
export default function GioAtlas() {
  const [tab,setTab]=createSignal('investigate')
  const [question,setQuestion]=createSignal('What can basketball teach us about Liverpool’s pressing evolution?')
  const [sport,setSport]=createSignal('Football')
  const [compareSport,setCompareSport]=createSignal('Basketball')
  const [team,setTeam]=createSignal('Liverpool FC')
  const [compareTeam,setCompareTeam]=createSignal('Golden State Warriors')
  const [season,setSeason]=createSignal('2025–26')
  const [compareSeason,setCompareSeason]=createSignal('2024–25')
  const [selected,setSelected]=createSignal('Space occupation')
  const [scene,setScene]=createSignal('Pressing structure')
  const [playing,setPlaying]=createSignal(true)
  const [log,setLog]=createSignal(['Workspace initialized · illustrative research environment'])
  const [story,setStory]=createSignal(false)
  const [copied,setCopied]=createSignal(false)
  const [gpu,setGpu]=createSignal(false)
  const [gioSport,setGioSport]=createSignal('nba')
  const [gioDate,setGioDate]=createSignal('2026-12-22')
  const [gioEvent,setGioEvent]=createSignal('')
  const [gioBusy,setGioBusy]=createSignal(false)
  const [gioSlateBusy,setGioSlateBusy]=createSignal(false)
  const [gioGames,setGioGames]=createSignal([])
  const [gioError,setGioError]=createSignal('')
  const [gioResult,setGioResult]=createSignal(null)
  const [gioLedger,setGioLedger]=createSignal([])
  const [gioReceived,setGioReceived]=createSignal('')
  const [gioCopied,setGioCopied]=createSignal(false)
  const [gioSaved,setGioSaved]=createSignal([])
  const [journalismBusy,setJournalismBusy]=createSignal(false)
  const [journalismError,setJournalismError]=createSignal('')
  const [journalismResult,setJournalismResult]=createSignal(null)
  const [journalismReceived,setJournalismReceived]=createSignal('')
  let canvas,raf=0,frame=0,animateFrame
  const addLog = message => setLog(old=>[message,...old].slice(0,7))
  async function loadGioSlate(){
    setGioSlateBusy(true);setGioError('')
    try {
      const result=await fetchGioSlate({sport:gioSport(),date:gioDate()})
      setGioGames(result.games)
      if(result.games.length){const first=result.games[0];setGioEvent(String(first.espnEventId||first.nhleGameId||first.id||''));addLog('Loaded '+result.games.length+' games from FIELD relay slate')}
      else addLog('Relay returned an empty slate for '+gioSport()+' · '+gioDate())
    } catch(error){setGioError(error?.message||'Slate request failed');addLog('GIO slate read failed: '+(error?.message||'unknown error'))}
    finally{setGioSlateBusy(false)}
  }
  async function loadGio(){
    setGioBusy(true);setGioError('');setGioResult(null);setGioLedger([])
    try { const result=await fetchGioV1({sport:gioSport(),date:gioDate(),event:gioEvent()});const ledger=buildEvidenceLedger(result.data,{requestUrl:result.requestUrl,receivedAt:result.receivedAt});setGioResult(result.data);setGioLedger(ledger);setGioReceived(result.receivedAt);addLog('Loaded live GIO record '+result.data.id+' · '+ledger.length+' evidence rows') }
    catch(error){setGioError(error?.message||'GIO request failed');addLog('GIO read failed: '+(error?.message||'unknown error'))}
    finally{setGioBusy(false)}
  }
  async function loadGioJournalism(){
    setJournalismBusy(true);setJournalismError('');setJournalismResult(null)
    try {
      const result=await fetchGioJournalism({sport:gioSport(),date:gioDate(),event:gioEvent()})
      setJournalismResult(result.data);setJournalismReceived(result.receivedAt)
      addLog('Loaded relay-owned archive intelligence · '+result.data.brief.clauses.length+' claim receipts')
    } catch(error) {
      setJournalismError(error?.message||'Archive journalism request failed')
      addLog('Archive intelligence unavailable: '+(error?.message||'unknown error'))
    } finally { setJournalismBusy(false) }
  }
  function saveGioRecord(){
    if(!gioResult())return
    setGioSaved(old=>[...old.filter(item=>item.data.id!==gioResult().id),{data:gioResult(),ledger:gioLedger()}].slice(-4))
    addLog('Saved GIO record '+gioResult().id+' to the investigation set')
  }
  async function copyGioBrief(){if(!gioResult())return;try{await navigator.clipboard.writeText(buildEvidenceBrief(gioResult(),gioLedger()));setGioCopied(true);addLog('Copied source-bound GIO note')}catch{setGioError('Clipboard access was blocked by this browser. The evidence remains visible below.')}}
  const primaryOptions=()=>teams.filter(t=>t.sport===sport()||t.name===team()).map(t=>t.name)
  const compareOptions=()=>teams.filter(t=>t.sport===compareSport()||t.name===compareTeam()).map(t=>t.name)
  const selectedConcept=createMemo(()=>concepts.find(c=>c.name===selected())||concepts[0])
  const gioComparison=createMemo(()=>buildGioComparison(gioSaved()))
  const brief=()=>`GIO ATLAS · EDITORIAL INVESTIGATION BRIEF\n\nQuestion: ${question()}\nPrimary: ${team()} · ${sport()} · ${season()}\nComparison: ${compareTeam()} · ${compareSport()} · ${compareSeason()}\n\nInvestigative leads\n1. Compare tactical structures and spatial behavior, not raw cross-sport statistics.\n2. Trace changes across seasons and coaching/personnel transitions.\n3. Test alternative explanations and identify missing evidence.\n4. Visualize only measured or explicitly modeled movement.\n\nEvidence standard\nEvery published claim requires source provenance, event/season context and confidence. Label observations, associations, analogies and causal claims separately. This prototype uses illustrative fixtures; no finding here is a verified live-data claim.\n\nVisual production\nWebGPU interactive spatial exploration; Blender scene authoring and editorial render pipeline.`
  function exportScene(){
    const data={schema:'gio-atlas-scene-brief/v1',scene:scene(),primary:{team:team(),sport:sport(),season:season()},comparison:{team:compareTeam(),sport:compareSport(),season:compareSeason()},renderer:{interactive:'WebGPU with WebGL/2D fallback',authoring:'Blender',camera:'Tactical elevated camera'},layers:['playing surface','players','ball or puck','trajectories','pressure vectors','space-control regions'],provenance:{status:'illustrative fixture',mustReplaceWith:'validated GIO event and tracking records'},journalism:{required:true,claimsNeedEvidence:true}}
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='gio-atlas-scene-brief.json';a.click();URL.revokeObjectURL(url);addLog('Exported Blender scene brief')
  }
  async function copyBrief(){try{await navigator.clipboard.writeText(gioResult()?buildEvidenceBrief(gioResult(),gioLedger()):brief());setCopied(true);addLog('Editorial brief copied')}catch{setStory(true)}}
  onMount(()=>{
    setGpu(!!navigator.gpu)
    const ctx=canvas?.getContext('2d')
    if(!ctx)return
    const render=()=>{
      const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.fillStyle='#e8f1e8';ctx.fillRect(0,0,w,h)
      ctx.strokeStyle='#9db8a4';ctx.lineWidth=3;ctx.strokeRect(28,24,w-56,h-48);ctx.beginPath();ctx.moveTo(w/2,24);ctx.lineTo(w/2,h-24);ctx.stroke();ctx.beginPath();ctx.arc(w/2,h/2,55,0,Math.PI*2);ctx.stroke()
      ctx.strokeRect(28,h*.3,105,h*.4);ctx.strokeRect(w-133,h*.3,105,h*.4)
      const blue=[[.18,.24],[.31,.18],[.39,.48],[.27,.76],[.49,.72],[.55,.27],[.63,.55],[.77,.24],[.82,.72],[.7,.4]]
      const amber=[[.13,.49],[.25,.45],[.37,.2],[.45,.65],[.55,.16],[.61,.81],[.75,.5],[.84,.31],[.84,.7],[.58,.48]]
      const moving=scene()==='Transition'||scene()==='Player movement'
      amber.forEach((p,i)=>{const x=p[0]*w,y=p[1]*h;ctx.fillStyle='#d68a53';ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke()})
      blue.forEach((p,i)=>{const x=p[0]*w+(moving?Math.sin(frame*.035+i)*12:0),y=p[1]*h+(moving?Math.cos(frame*.03+i)*8:0);ctx.fillStyle='#397b9a';ctx.beginPath();ctx.arc(x,y,11,0,Math.PI*2);ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke()})
      if(scene()==='Pressing structure'||scene()==='Player movement'){ctx.strokeStyle='#c67b48';ctx.setLineDash([6,7]);for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(blue[i][0]*w,blue[i][1]*h);ctx.lineTo(amber[i][0]*w,amber[i][1]*h);ctx.stroke()}ctx.setLineDash([])}
      frame++;if(playing())raf=requestAnimationFrame(render)
    }
    render()
    onCleanup(()=>cancelAnimationFrame(raf))
  })
  const setMode=name=>{setScene(name);addLog('Spatial lens changed: '+name)}
  return <main class={styles.shell}>
    <header class={styles.header}><a class={styles.brand} href="#/"><span class={styles.mark}>G</span><span><b>GIO / ATLAS</b><small>FIELD playground · cross-sport intelligence</small></span></a><div class={styles.headerRight}><span class={styles.live}><i/> RESEARCH ENVIRONMENT</span><span class={styles.version}>PROTOTYPE 01</span></div></header>
    <section class={styles.hero}><div><div class={styles.eyebrow}>THE INVESTIGATIVE WORKSPACE</div><h1>Find the story<br/><em>between the games.</em></h1><p>Connect teams, sports and seasons. Follow evidence into an explanation — then turn the explanation into journalism.</p></div><div class={styles.heroAside}><div class={styles.heroOrb}>ATLAS<span>GIO</span></div><div class={styles.heroCaption}>ONE SPORTING UNIVERSE.<br/>MANY WAYS TO SEE IT.</div></div></section>
    <section class={styles.command}><div class={styles.commandTop}><div><span class={styles.eyebrow}>START WITH A QUESTION</span><strong>What are you trying to understand?</strong></div><span class={styles.smallMuted}>Cross-sport · Cross-team · Cross-season</span></div><div class={styles.ask}><input value={question()} onInput={e=>setQuestion(e.currentTarget.value)} onKeyDown={e=>e.key==='Enter'&& (addLog('Investigation scoped: '+question()),setTab('investigate'))}/><button onClick={()=>{addLog('Investigation scoped: '+question());setTab('investigate')}}>Investigate <span>↗</span></button></div><div class={styles.suggestions}><span>TRY</span><button onClick={()=>setQuestion('How do elite teams create and exploit space across sports?')}>Space and control</button><button onClick={()=>setQuestion('Which tactical identities survive coaching and personnel changes?')}>Tactical identity</button><button onClick={()=>setQuestion('How do player roles evolve over multiple seasons?')}>Player evolution</button></div></section>
    <nav class={styles.nav}>{[['investigate','01','Investigate'],['gio','02','Live GIO'],['compare','03','Compare games'],['connections','04','Connections'],['seasons','05','Season archaeology'],['spatial','06','Spatial lab'],['journalism','07','Journalism']].map(([id,n,label])=><button class={tab()===id?styles.active:''} onClick={()=>setTab(id)}><span>{n}</span>{label}</button>)}</nav>
    <div class={styles.body}>
      <Show when={tab()==='investigate'}>
        <div class={styles.sectionHead}><div><span class={styles.eyebrow}>01 / RESEARCH DESIGN</span><h2>Set the comparison.</h2></div><span class={styles.status}>ILLUSTRATIVE DATASET</span></div>
        <div class={styles.filters}>
          <label>PRIMARY SPORT<select value={sport()} onChange={e=>{setSport(e.currentTarget.value);const t=teams.find(x=>x.sport===e.currentTarget.value);if(t)setTeam(t.name)}}>{['Football','Basketball','American Football','Baseball','Hockey'].map(x=><option>{x}</option>)}</select></label>
          <label>COMPARISON SPORT<select value={compareSport()} onChange={e=>{setCompareSport(e.currentTarget.value);const t=teams.find(x=>x.sport===e.currentTarget.value);if(t)setCompareTeam(t.name)}}>{['Basketball','Football','American Football','Baseball','Hockey'].map(x=><option>{x}</option>)}</select></label>
          <label>PRIMARY SEASON<select value={season()} onChange={e=>setSeason(e.currentTarget.value)}>{['2025–26','2024–25','2023–24','2022–23','2021–22'].map(x=><option>{x}</option>)}</select></label>
          <label>COMPARE SEASON<select value={compareSeason()} onChange={e=>setCompareSeason(e.currentTarget.value)}>{['2024–25','2025–26','2023–24','2022–23','2021–22'].map(x=><option>{x}</option>)}</select></label>
          <label>PRIMARY TEAM<select value={team()} onChange={e=>setTeam(e.currentTarget.value)}>{primaryOptions().map(x=><option>{x}</option>)}</select></label>
          <label>COMPARISON TEAM<select value={compareTeam()} onChange={e=>setCompareTeam(e.currentTarget.value)}>{compareOptions().map(x=><option>{x}</option>)}</select></label>
        </div>
        <div class={styles.stats}><div><b>06</b><span>SPORTS IN SCOPE</span></div><div><b>12</b><span>SEASON WINDOWS</span></div><div><b>04</b><span>RESEARCH LEADS</span></div><div><b>100%</b><span>JOURNALISM ROUTED</span></div></div>
        <div class={styles.sectionHead}><div><span class={styles.eyebrow}>02 / INVESTIGATIVE LEADS</span><h2>Where the story might be.</h2></div><span class={styles.smallMuted}>Hypotheses · Not verified findings</span></div>
        <div class={styles.findings}><For each={findings}>{(f,i)=><button class={styles.finding} onClick={()=>{setSelected(f.title==='Space compression'?'Space occupation':f.title==='Pressure windows'?'Pressure windows':'Coaching lineage');addLog('Selected lead: '+f.title)}}><span class={styles.findingNo}>0{i()+1}</span><span><small>{f.kind}</small><b>{f.title}</b><p>{f.text}</p></span><span class={styles.arrow}>↗</span></button>}</For></div>
        <div class={styles.note}><b>Evidence discipline</b><span>A cross-sport analogy is not proof of a shared mechanism. Every claim must be traceable to a source, season, observation and confidence level.</span></div>
      </Show>
      <Show when={tab()==='gio'}>
        <div class={styles.sectionHead}><div><span class={styles.eyebrow}>02 / LIVE DATA CONNECTION</span><h2>Read the Game Intelligence Object.</h2></div><span class={styles.status}>PULL-ONLY · FIELD.GIO.V1</span></div>
        <p class={styles.gioIntro}>Query the existing FIELD relay. ATLAS reads the canonical per-game GIO record; it does not re-ingest feeds, recompute statistics or write to production.</p>
        <div class={styles.gioForm}>
          <label>SPORT<select value={gioSport()} onChange={e=>setGioSport(e.currentTarget.value)}>{['nba','nhl','mlb','wnba','epl','mls','ucl','europa','conference','uclqual','europaqual','conferencequal','eflchamp','eflone','efltwo','eflcup','efltrophy','facup','laliga','seriea','bundesliga','ligue1','wc26','pga','afl','aflw','atp','wta','nfl','cfb','cbb'].map(x=><option value={x}>{x.toUpperCase()}</option>)}</select></label>
          <label>GAME DATE<input type="date" value={gioDate()} onInput={e=>setGioDate(e.currentTarget.value)}/></label>
          <label>EVENT ID<input value={gioEvent()} onInput={e=>setGioEvent(e.currentTarget.value)} placeholder="ESPN event / slate ID / NHL game ID"/></label>
          <label>SELECT FROM LOADED SLATE<select value={gioEvent()} onChange={e=>setGioEvent(e.currentTarget.value)}><option value="">Choose a game</option><For each={gioGames()}>{g=>{const id=String(g.espnEventId||g.nhleGameId||g.id||'');return <option value={id}>{g.away||g.awayTeam||'Away'} at {g.home||g.homeTeam||'Home'} · {g.score||g.status||id}</option>}}</For></select></label>
          <button class={styles.secondary} disabled={gioSlateBusy()} onClick={loadGioSlate}>{gioSlateBusy()?'Loading slate…':'Load relay slate'}</button>
          <button class={styles.primary} disabled={gioBusy()} onClick={loadGio}>{gioBusy()?'Reading relay…':'Fetch GIO ↗'}</button>
        </div>
        <div class={styles.gioEndpoint}><span>RELAY ENDPOINT</span><code>{DEFAULT_GIO_API_BASE}/v2/gio?sport={gioSport()}&date={gioDate()}&event={gioEvent()||'…'}</code><span>Read-only GET · 12-second timeout · schema validated</span></div>
        <Show when={gioError()}><div class={styles.gioError}><b>GIO read not completed</b><span>{gioError()}</span></div></Show>
        <Show when={gioResult()} keyed>
          <div class={styles.gioSummary}><div><span class={styles.eyebrow}>LIVE RELAY RECORD</span><h3>{gioResult().competitors?.away?.name||'Away'} <span>at</span> {gioResult().competitors?.home?.name||'Home'}</h3><p>{gioResult().league} · {gioResult().state} · {gioResult().id}</p></div><div class={styles.gioScore}>{gioResult().competitors?.away?.score??'—'} : {gioResult().competitors?.home?.score??'—'}</div></div>
          <div class={styles.gioMeta}><span>Schema <b>{gioResult().schema}</b></span><span>Assembled <b>{gioResult().provenance?.assembledAt||'not supplied'}</b></span><span>Received <b>{gioReceived()}</b></span></div>
          <div class={styles.sectionHead}><div><span class={styles.eyebrow}>SOURCE-BOUND OBSERVATIONS</span><h2>{gioLedger().length} evidence records.</h2></div><span class={styles.smallMuted}>No inferred facts · nulls omitted</span></div>
          <div class={styles.evidenceList}><For each={gioLedger()}>{item=><article class={styles.evidenceRow}><div><b>{item.label}</b><small>{item.field}</small></div><div><strong>{item.value}</strong><small>{item.source||'source not attributed'} · {item.sourceState||'state not supplied'}</small></div><span class={styles.factTag}>OBSERVED</span></article>}</For></div>
          <Show when={gioSaved().length>0}>
            <div class={styles.gioSaved}>
              <div class={styles.gioSavedHead}><b>Investigation evidence set</b><span>{gioSaved().length} of 4 records · held in this browser session</span></div>
              <div class={styles.gioSavedGrid}><For each={gioSaved()}>{record=><article><small>{record.data.sport} · {record.data.league} · {record.data.state}</small><strong>{record.data.competitors?.away?.name||'Away'} at {record.data.competitors?.home?.name||'Home'}</strong><b>{record.data.competitors?.away?.score??'—'} : {record.data.competitors?.home?.score??'—'}</b><small>{record.data.id} · {record.ledger.length} evidence rows</small></article>}</For></div>
              <p>Scores and statistical categories are not treated as equivalent across different sports. This set preserves the source records for later, semantically valid comparisons.</p>
            </div>
          </Show>
          <div class={styles.provenancePanel}><b>Provenance groups</b><div>{Object.entries(gioResult().provenance?.groups||gioResult().provenance?.sources||{}).map(([name,group])=><span><i/>{name}: {typeof group==='object'?(group.state||'recorded'):group}</span>)}</div></div>
          <div class={styles.actions}><button class={styles.primary} onClick={saveGioRecord}>Add to investigation set ({gioSaved().length}/4)</button><button class={styles.secondary} onClick={copyGioBrief}>{gioCopied()?'Copied':'Copy evidence-backed game note'}</button><button class={styles.secondary} onClick={()=>{setTab('journalism');setStory(true);addLog('Opened editorial workflow with live GIO record')}}>Open journalism workspace ↗</button></div>
          <pre class={styles.brief}>{buildEvidenceBrief(gioResult(),gioLedger())}</pre>
        </Show>
        <div class={styles.note}><b>Important</b><span>GIO v1 is factual aggregation, not a tracking feed. It can substantiate game state, score, venue, market and available leaders. It does not provide player coordinates or continuous tracking. Spatial reconstructions remain illustrative until a separate event/tracking source is joined.</span></div>
      </Show>
      <Show when={tab()==='compare'}>
        <div class={styles.sectionHead}><div><span class={styles.eyebrow}>03 / MULTI-GAME INTELLIGENCE</span><h2>Compare actual game records.</h2></div><span class={styles.status}>SOURCE-BOUND · SESSION SET</span></div>
        <p class={styles.gioIntro}>Build a comparison from records you have fetched and saved in Live GIO. The first pass deliberately compares only same-sport, same-league score measures and identical player/category leader observations. It does not infer tactical causes from scorelines.</p>
        <div class={styles.compareSummary}>
          <div><b>{gioComparison().recordCount}</b><span>SAVED GIO RECORDS</span></div>
          <div><b>{gioComparison().pairs.length}</b><span>RECORD PAIRS</span></div>
          <div><b>{gioComparison().comparablePairCount}</b><span>PAIRS WITH COMPARABLE MEASURES</span></div>
        </div>
        <Show when={gioSaved().length<2}>
          <div class={styles.compareEmpty}><b>Two records are needed to begin.</b><p>Go to Live GIO, load a game, fetch its GIO record and select “Add to investigation set”. Repeat for another game. The set holds up to four records in this browser session.</p><button class={styles.primary} onClick={()=>setTab('gio')}>Open Live GIO ↗</button></div>
        </Show>
        <Show when={gioSaved().length>=2}>
          <div class={styles.compareRecords}><For each={gioSaved()}>{record=><article><span>{record.data.sport?.toUpperCase()} · {record.data.league}</span><b>{record.data.competitors?.away?.name||'Away'} at {record.data.competitors?.home?.name||'Home'}</b><strong>{record.data.competitors?.away?.score??'—'} : {record.data.competitors?.home?.score??'—'}</strong><small>{record.data.id} · {record.ledger.length} source-bound observations</small></article>}</For></div>
          <div class={styles.comparePairs}><For each={gioComparison().pairs}>{pair=><article class={styles.comparePair}>
            <div class={styles.comparePairHead}><div><span class={styles.eyebrow}>{pair.sport?.toUpperCase()} · {pair.league}</span><h3>Record comparison</h3></div><span class={pair.metrics.length?styles.factTag:styles.compareTag}>{pair.metrics.length?pair.metrics.length+' COMPARABLE MEASURES':'NO VALID MATCH'}</span></div>
            <div class={styles.compareVersus}><div><b>{pair.leftLabel}</b><small>{pair.leftId}</small></div><span>VS</span><div><b>{pair.rightLabel}</b><small>{pair.rightId}</small></div></div>
            <Show when={pair.sharedTeams.length>0}><p class={styles.compareShared}>Shared team identity: {pair.sharedTeams.join(', ')}</p></Show>
            <Show when={pair.metrics.length>0}>
              <div class={styles.compareMetrics}><For each={pair.metrics}>{metric=><div><span>{metric.label}</span><b>{metric.left} → {metric.right}</b><strong>{metric.delta>0?'+':''}{metric.delta} {metric.unit}</strong><small>{metric.basis}</small></div>}</For></div>
            </Show>
            <Show when={pair.limitation}><p class={styles.compareLimit}>{pair.limitation}</p></Show>
          </article>}</For></div>
        </Show>
        <div class={styles.note}><b>Comparison standard</b><span>These are descriptive comparisons, not explanations. Score margin is measured from each game's home-team perspective. Leader comparisons require the same player and category. Different competitions and missing values are not silently normalized.</span></div>
      </Show>
      <Show when={tab()==='connections'}>
        <div class={styles.sectionHead}><div><span class={styles.eyebrow}>02 / KNOWLEDGE GRAPH</span><h2>Explore the relationships.</h2></div><span class={styles.status}>SELECT A NODE</span></div>
        <div class={styles.graphLayout}><div class={styles.graph}>{['Liverpool FC','Golden State Warriors','Kansas City Chiefs','Space occupation','Coaching lineage','Player development','New York Rangers','New York Yankees'].map((n,i)=><button class={selected()===n?styles.nodeActive:styles.node} style={{'--x':(i%4)*25+'%','--y':Math.floor(i/4)*48+'%'}} onClick={()=>{setSelected(n);addLog('Graph node selected: '+n)}}><i/>{n}<small>{i<3?'TEAM':i===6||i===7?'TEAM':'CONCEPT'}</small></button>)}</div><aside class={styles.detail}><span class={styles.eyebrow}>SELECTED ENTITY / CONCEPT</span><h3>{selected()}</h3><p>{concepts.find(c=>c.name===selected())?.detail||'Investigate this organization across tactical identity, personnel, competition, coaching and season history.'}</p><div class={styles.chips}><span>Temporal</span><span>Structural</span><span>Comparative</span></div><button class={styles.primary} onClick={()=>{setQuestion('Investigate '+selected()+' across sports, teams and seasons.');setTab('investigate');addLog('Opened investigation from graph: '+selected())}}>Investigate relationship ↗</button></aside></div>
        <div class={styles.note}><b>Relationship semantics</b><span>Store edges as observed, inferred, analogous or causal. Each edge carries evidence, provenance, temporal validity and confidence. Never let visual proximity imply causality.</span></div>
      </Show>
      <Show when={tab()==='seasons'}>
        <div class={styles.sectionHead}><div><span class={styles.eyebrow}>03 / SEASON ARCHAEOLOGY</span><h2>Find when the change happened.</h2></div><span class={styles.status}>LONGITUDINAL VIEW</span></div>
        <div class={styles.timeline}><For each={['2021–22','2022–23','2023–24','2024–25','2025–26']} >{(yr,i)=><button class={styles.year} onClick={()=>{setSeason(yr);addLog('Primary season set to '+yr)}}><span>{yr}</span><i style={{height:(34+i*13)+'px'}}/><small>{i===4?'CURRENT':'ARCHIVE'}</small></button>}</For></div>
        <div class={styles.seasonGrid}><article><span class={styles.eyebrow}>QUESTION A</span><h3>What changed?</h3><p>Compare style, role distribution, spatial patterns, personnel and competitive context.</p></article><article><span class={styles.eyebrow}>QUESTION B</span><h3>When did it change?</h3><p>Locate the earliest observable shift and test whether it persisted across matches and seasons.</p></article><article><span class={styles.eyebrow}>QUESTION C</span><h3>What explains it?</h3><p>Test coaching, injuries, recruitment, opponent adaptation and competition format as alternatives.</p></article></div>
        <div class={styles.note}><b>Historical caution</b><span>Season comparisons require consistent definitions and competition context. Missing tracking or changing providers must be visible, not silently interpolated.</span></div>
      </Show>
      <div style={{display:tab()==='spatial'?'block':'none'}}>
        <div class={styles.sectionHead}><div><span class={styles.eyebrow}>04 / SPATIAL INTELLIGENCE LAB</span><h2>See the shape of the game.</h2></div><span class={styles.status}>{gpu()?'WEBGPU AVAILABLE':'WEBGPU FALLBACK READY'}</span></div>
        <div class={styles.sceneWrap}><div class={styles.sceneTop}><span>TACTICAL RECONSTRUCTION / {scene().toUpperCase()}</span><span>ILLUSTRATIVE · NOT MATCH FOOTAGE</span></div><canvas ref={canvas} width="900" height="420" class={styles.pitch}/><div class={styles.sceneLegend}><span><i class={styles.blueDot}/>Team A</span><span><i class={styles.orangeDot}/>Team B</span><span>Dashed vectors · pressure relationships</span></div></div>
        <div class={styles.sceneControls}><div><span class={styles.eyebrow}>SCENE LENS</span><div class={styles.modeButtons}>{['Pressing structure','Transition','Space occupation','Player movement'].map(x=><button class={scene()===x?styles.modeActive:''} onClick={()=>setMode(x)}>{x}</button>)}</div></div><button class={styles.play} onClick={()=>{const next=!playing();setPlaying(next);if(next&&animateFrame)raf=requestAnimationFrame(animateFrame);else cancelAnimationFrame(raf)}}>{playing()?'Ⅱ Pause':'▶ Play'}</button></div>
        <div class={styles.pipeline}><article><b>WebGPU</b><span>Interactive scene exploration, transforms, spatial zones and high-throughput rendering.</span></article><article><b>Blender</b><span>Camera choreography, materials, lighting, animation and polished editorial renders.</span></article><article><b>GIO scene adapter</b><span>Normalize event/tracking data into timestamped entities, transforms and provenance.</span></article></div>
        <button class={styles.secondary} onClick={exportScene}>Export Blender scene brief (.json) ↗</button>
      </div>
      <Show when={tab()==='journalism'}>
        <div class={styles.sectionHead}><div><span class={styles.eyebrow}>05 / FIELD ARCHIVE INTELLIGENCE</span><h2>Inspect the evidence behind the story.</h2></div><span class={styles.status}>RELAY-OWNED ANALYSIS</span></div>
        <p class={styles.gioIntro}>This page reads <code>/v2/gio/journalism</code>. Relay owns archive analysis, story-shape classification, team callbacks, beat threads, alternatives and claim receipts. ATLAS does not recompute or embellish those findings.</p>
        <div class={styles.journalismControls}>
          <div><b>Selected archive target</b><span>{gioSport().toUpperCase()} · {gioDate()} · {gioEvent()||'No event selected'}</span></div>
          <button class={styles.primary} disabled={journalismBusy||!gioSport()||!gioDate()||!gioEvent()} onClick={loadGioJournalism}>{journalismBusy?'Loading archive…':'Load archive intelligence ↗'}</button>
          <button class={styles.secondary} onClick={()=>setTab('gio')}>Choose game in Live GIO</button>
        </div>
        <Show when={journalismError()}><div class={styles.journalismError}><b>Archive intelligence not available</b><span>{journalismError()}</span><small>The relay requires a matching finalized archive record. Live and pre-game records are not eligible.</small></div></Show>
        <Show when={!journalismResult()&&!journalismError()}>
          <div class={styles.journalismEmpty}><b>No archive record loaded.</b><p>Choose a sport, date and event in Live GIO, then load its archive intelligence here. The relay returns a finalized-game editorial record only.</p></div>
        </Show>
        <Show when={journalismResult()}>
          <div class={styles.journalismHero}>
            <span class={styles.eyebrow}>{journalismResult().storyShape?.label||'ARCHIVE STORY SHAPE'} · {journalismResult().league} · {journalismResult().date}</span>
            <h3>{journalismResult().away} at {journalismResult().home}</h3>
            <strong>{journalismResult().score?.away??'—'} – {journalismResult().score?.home??'—'}</strong>
            <p>{journalismResult().brief.text}</p>
            <small>{journalismResult().archiveWindow?.label||'Archive window unavailable'} · {journalismResult().brief.numeralCount}/{journalismResult().brief.numeralBudget} numerals · assembled {journalismResult().provenance?.assembledAt||'time not supplied'}</small>
          </div>
          <div class={styles.journalismSubhead}><b>Claim receipts</b><span>{journalismResult().brief.clauses.length} relay-approved clauses · click-through evidence preserved</span></div>
          <div class={styles.journalismClaims}>
            <For each={journalismResult().brief.clauses}>{clause=><article class={styles.journalismClaim}>
              <div><span class={styles.factTag}>{clause.role?.toUpperCase()||'CLAIM'} · {clause.receipt?.claimKind||'UNCLASSIFIED'}</span><p>{clause.text}</p></div>
              <div class={styles.claimReceipt}>
                <b>{clause.receipt?.standing||'Standing not supplied'}</b>
                <small>Method: {clause.receipt?.method?.name||'not supplied'} · sample {clause.receipt?.sample??'—'} · window {clause.receipt?.window||'—'} · as of {clause.receipt?.asOf||'—'}</small>
                <For each={clause.receipt?.facts||[]}>{fact=><div class={styles.receiptFact}><span>{fact.statement}</span><For each={fact.sources||[]}>{source=><small>{source.provider||'source'} · {source.from||'record'} · {source.field||'field'} · {source.fetchedAt||'fetch time not supplied'}</small>}</For></div>}</For>
                <For each={clause.receipt?.alternatives||[]}>{alt=><div class={styles.receiptAlternative}>Alternative ({alt.status||'unclassified'}): {alt.explanation||'No explanation supplied'}</div>}</For>
                <For each={clause.receipt?.limits||[]}>{limit=><small class={styles.receiptLimit}>Limit: {limit}</small>}</For>
              </div>
            </article>}</For>
          </div>
          <div class={styles.journalismSubhead}><b>Connected intelligence</b><span>Empty, unavailable and not-applicable remain distinct.</span></div>
          <div class={styles.intelligenceGrid}>
            <article><b>Team callbacks</b><strong>{journalismResult().teamCallbacks?.length??0}</strong><small>Prior FIELD briefs linked to either team.</small></article>
            <article><b>Beat notebook</b><strong>{journalismResult().beatNotebook?.length??0}</strong><small>Longer-running team patterns with sample windows.</small></article>
            <article><b>Player memory</b><strong>{journalismResult().actorMemory?.length??0}</strong><small>Archive-backed player notes. Empty does not mean no player history exists.</small></article>
            <article><b>R2 process</b><strong>{journalismResult().analyses?.process?.status||'not supplied'}</strong><small>{journalismResult().analyses?.process?.why||'No additional process explanation supplied.'}</small></article>
          </div>
          <div class={styles.journalismSubhead}><b>Analysis gates</b><span>Statuses from the relay; no client-side inference.</span></div>
          <div class={styles.analysisGrid}>
            <For each={Object.entries(journalismResult().analyses||{})}>{([key,value])=><article><b>{key}</b><strong>{value?.status||'not supplied'}</strong><small>{value?.statement||value?.why||((value?.have!=null||value?.need!=null)?'Sample '+value.have+' / '+value.need:'No further detail supplied.')}</small></article>}</For>
          </div>
          <div class={styles.note}><b>Provenance</b><span>Archive: {journalismResult().provenance?.sources?.archive||'not supplied'} · Briefs: {journalismResult().provenance?.sources?.briefs||'not supplied'} · R2: {journalismResult().provenance?.sources?.r2||'not supplied'} · response received {journalismReceived()}</span></div>
          <div class={styles.actions}><button class={styles.secondary} onClick={async()=>{try{await navigator.clipboard.writeText(journalismResult().brief.text);addLog('Copied relay-owned archive brief')}catch{setJournalismError('Clipboard access was blocked. The brief remains visible above.')}}}>Copy relay brief</button><button class={styles.secondary} onClick={loadGioJournalism} disabled={journalismBusy}>Refresh archive intelligence</button></div>
        </Show>
      </Show>
    </div>
    <footer class={styles.footer}><div><b>GIO ATLAS</b><span>Sport is the subject. Intelligence is the connective tissue. Journalism is the output.</span></div><div class={styles.log}><b>RESEARCH TRAIL</b><For each={log()}>{x=><span>· {x}</span>}</For></div></footer>
    <div class={styles.disclaimer}>FIELD PLAYGROUND EXPERIMENT · LIVE READ-ONLY GIO CONNECTION · SPATIAL SAMPLE DATA REMAINS ILLUSTRATIVE</div>
  </main>
}

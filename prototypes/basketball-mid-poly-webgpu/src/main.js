import { loadNbaGame, clockToSeconds, courtPoint } from './nba-feed.js';
import { BasketballRenderer } from './basketball-renderer.js';
import { inferEventCourtPosition } from './spatial-inference.js';

const $ = id => document.getElementById(id);
const renderer = new BasketballRenderer();
let game = null, current = 0, playing = false, lastTick = 0, raf = 0;
const eventList = $('events');
const secondsLabel = clock => clock || '—';
const periodLabel = n => n <= 4 ? `Q${n}` : `${n-4}OT`;
const isShot = a => /shot|layup|dunk|jumper|three|free throw/i.test(`${a.eventType} ${a.eventSubtype} ${a.description}`);
const isMade = a => /made|good/i.test(`${a.result} ${a.description}`);
const scoreString = a => a.score.home != null && a.score.away != null ? `${game.game.homeCode} ${a.score.home} · ${game.game.awayCode} ${a.score.away}` : `${game.game.homeCode} ${game.game.homeScore} · ${game.game.awayCode} ${game.game.awayScore}`;

function eventPosition(index) {
  const a=game.actions[index];
  if(a.measuredXY) return { ...courtPoint(a), sourceIndex:index };
  let before=null,after=null;
  for(let i=index-1;i>=0;i--)if(game.actions[i].measuredXY){before={...courtPoint(game.actions[i]),i};break;}
  for(let i=index+1;i<game.actions.length;i++)if(game.actions[i].measuredXY){after={...courtPoint(game.actions[i]),i};break;}
  if(before&&after){
    const t=(index-before.i)/(after.i-before.i);
    return {x:before.x+(after.x-before.x)*t,z:before.z+(after.z-before.z)*t,provenance:'interpolated',inferenceReason:'interpolated between measured NBA event anchors'};
  }
  if(before)return {x:before.x,z:before.z,provenance:'interpolated',inferenceReason:'carried forward from previous measured NBA event anchor'};
  if(after)return {x:after.x,z:after.z,provenance:'interpolated',inferenceReason:'carried backward from next measured NBA event anchor'};
  return inferEventCourtPosition(a,index,game.game) ?? {x:47,z:25,provenance:'unavailable',inferenceReason:'no measured coordinates or classifiable event context'};
}

function frameAt(index) {
  const a=game.actions[index],pos=eventPosition(index);
  const offense=a.team.code===game.game.homeCode?'home':a.team.code===game.game.awayCode?'away':'away';
  const shot=isShot(a)&&pos.provenance!=='unavailable';
  return {
    ball:{x:pos.x,z:pos.z,height:shot?1.15:1.05},
    possession:offense,
    phase:index,
    shot:shot?{from:{x:pos.x,z:pos.z}}:null,
    provenance:pos.provenance,
    action:a,
  };
}

function renderCurrent() {
  if(!game)return;
  const a=game.actions[current],pos=eventPosition(current);
  renderer.renderFrame(frameAt(current));
  $('scrub').value=String(current);
  $('clock').textContent=`${periodLabel(a.period)} · ${secondsLabel(a.clock)} · ${current+1} / ${game.actions.length}`;
  $('event-title').textContent=`${a.eventType.toUpperCase()} · ${a.eventSubtype || a.result || 'PLAY'}`;
  $('event-desc').textContent=a.description;
  $('coordinate-tag').textContent=pos.provenance==='measured'?'MEASURED X/Y':pos.provenance==='interpolated'?'INTERPOLATED BALL':pos.provenance==='inferred'?'INFERRED ZONE':'NO X/Y';
  $('score').textContent=scoreString(a);
  const rawXY= a.measuredXY ? ' · raw x/y '+a.coordinates.x.toFixed(2)+', '+a.coordinates.y.toFixed(2)+' → court '+pos.x.toFixed(1)+', '+pos.z.toFixed(1)+' ft' : pos.provenance==='inferred' ? ' · '+pos.inferenceReason+' · heuristic confidence '+Math.round(pos.confidence*100)+'%' : pos.inferenceReason ? ' · '+pos.inferenceReason : '';
  $('event-detail').innerHTML=`<b>${escapeHtml(a.description)}</b><div class="meta">${escapeHtml(a.team.code||'TEAM UNKNOWN')} · ${periodLabel(a.period)} · ${escapeHtml(a.clock)}<br>Source action #${escapeHtml(a.sourceEventId)} · ${pos.provenance.toUpperCase()} spatial state${escapeHtml(rawXY)}</div>`;
  eventList.querySelectorAll('.event').forEach((el,i)=>el.classList.toggle('active',i===current));
}

function escapeHtml(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

function buildEventList() {
  eventList.innerHTML='';
  const frag=document.createDocumentFragment();
  game.actions.forEach((a,i)=>{
    const b=document.createElement('button');b.className='event';b.type='button';
    b.innerHTML=`<span class="sub">${periodLabel(a.period)}<br>${escapeHtml(a.clock)}</span><span>${escapeHtml(a.eventType)}<small>${escapeHtml(a.description)}</small></span>`;
    b.addEventListener('click',()=>{pause();current=i;renderCurrent();});
    frag.appendChild(b);
  });
  eventList.appendChild(frag);
}

function pause(){playing=false;$('play').textContent='▶ Play';if(raf)cancelAnimationFrame(raf);raf=0;}
function tick(ts){
  if(!playing)return;
  if(!lastTick)lastTick=ts;
  const speed=Number($('speed').value);
  const interval=220/speed;
  if(ts-lastTick>=interval){lastTick=ts;if(current<game.actions.length-1){current++;renderCurrent();}else{pause();return;}}
  raf=requestAnimationFrame(tick);
}
function play(){if(!game)return;playing=true;lastTick=0;$('play').textContent='Ⅱ Pause';raf=requestAnimationFrame(tick);}

async function load() {
  pause();
  $('status').textContent='Requesting real NBA play-by-play…';
  $('load').disabled=true;
  try{
    const loaded=await loadNbaGame($('game-id').value);
    game=loaded;current=0;
    $('game-meta').textContent=`${loaded.identity?.canonicalId ?? 'Unregistered NBA game'} · NBA ${loaded.gameId} · ${loaded.actions.length} actions · ${loaded.measuredCount} measured x/y anchors`;
    $('status').textContent=`Loaded ${loaded.actions.length} source actions from ${loaded.sourceLabel}. ${loaded.measuredCount} contain measured x/y; all other player/ball positions are inferred or unavailable. Tried: ${loaded.sourceStatus.attempts.map(a=>a.source+(a.ok?' OK':' failed')).join(', ')}.`;
    $('scrub').max=String(Math.max(0,loaded.actions.length-1));
    renderer.setGame(loaded.game, loaded.roster);
    buildEventList();
    renderCurrent();
  }catch(error){
    $('status').textContent=error.message;
    $('score').textContent='NBA feed unavailable';
    $('event-title').textContent='No replay loaded';
    $('event-desc').textContent='Try another NBA game ID or retry when the source is reachable.';
  }finally{$('load').disabled=false;}
}

$('play').addEventListener('click',()=>playing?pause():play());
$('back').addEventListener('click',()=>{if(!game)return;pause();current=Math.max(0,current-1);renderCurrent();});
$('next').addEventListener('click',()=>{if(!game)return;pause();current=Math.min(game.actions.length-1,current+1);renderCurrent();});
$('scrub').addEventListener('input',e=>{if(!game)return;pause();current=Number(e.target.value);renderCurrent();});
$('load').addEventListener('click',load);
$('game-id').addEventListener('keydown',e=>{if(e.key==='Enter')load();});
document.querySelectorAll('[data-camera]').forEach(b=>b.addEventListener('click',()=>renderer.setCamera(b.dataset.camera)));
window.addEventListener('beforeunload',()=>renderer.dispose());

try{
  const mode=await renderer.init($('court'));
  $('engine-state').textContent=mode;
  await load();
}catch(error){
  $('engine-state').textContent='RENDERER ERROR';
  $('status').textContent=`3D renderer could not initialize: ${error.message}`;
}

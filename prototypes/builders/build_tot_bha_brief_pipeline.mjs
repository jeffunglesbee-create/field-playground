import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ART = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/b7526f82-17e1-4609-b828-aa3637c4c6fb';
const JQ_PATH = '/home/antigravity/jeffunglesbee-create/field-relay-nba/src/journalism-quality.js';
const jq = await import(pathToFileURL(JQ_PATH).href);

const espn = JSON.parse(fs.readFileSync(path.join(ART, 'scratch/espn_epl_401879186.json'), 'utf8'));
const builderSrc = fs.readFileSync(path.join(ART, 'scratch/build_tot_bha_broadcast_v2.mjs'), 'utf8');

// Extract MATCH object from the 3D render builder safely via regex
const mMatch = builderSrc.match(/const MATCH = (\{[\s\S]*?\n\});/);
if (!mMatch) throw new Error('Could not find MATCH in build_tot_bha_broadcast_v2.mjs');
const MATCH = new Function('return ' + mMatch[1])();

// Extract verified standings from ESPN summary fixture
const entries = espn.standings?.groups?.[0]?.standings?.entries || [];
const pickStanding = (needle) => {
  const e = entries.find(x => new RegExp(needle, 'i').test(typeof x.team === 'string' ? x.team : (x.team?.name || x.team?.displayName || '')));
  if (!e) return null;
  const s = Object.fromEntries((e.stats || []).map(st => [st.name, st.displayValue]));
  return {
    team: typeof e.team === 'string' ? e.team : (e.team?.displayName || e.team?.name),
    rank: Number(s.rank),
    gamesPlayed: Number(s.gamesPlayed),
    record: s.overall,
    points: Number(s.points),
    goalDiff: s.pointDifferential,
    timeWindow: { kind: 'AsOfStandings', league: 'EPL', asOf: '2026-12-29T21:30Z', matchesPlayed: Number(s.gamesPlayed) }
  };
};

// Build strict anchored_facts.json with mandatory TimeWindow envelopes & NO SkillCorner graft data
const anchoredFacts = {
  schema: 'field.anchored_facts.v1',
  briefType: 'epl_match',
  phase: 'post_match_final',
  source: {
    provider: 'ESPN',
    eventId: MATCH.eventId,
    fixtureFile: 'espn_epl_401879186.json',
    renderSource: 'tottenham_brighton_broadcast_v2.html'
  },
  honestyBoundary: {
    included: ['verified boxscore', 'verified standings snapshot', 'verified key events & assists', 'verified yellows & substitutions', 'venue & attendance'],
    stripped: [
      'sc_1886347_goal_chain.json (161 SkillCorner donor frames)',
      'off-ball player (x, z) coordinates & Catmull-Rom trajectories',
      'starter-rig proxy mapping for 75\' Solanke and 79\' Minteh'
    ],
    answeringModelNote: 'Drafted locally in prototype; NOT called through field-claude-proxy (no live X-FIELD-Model header).'
  },
  match: {
    date: '2026-12-29',
    kickoffUtc: espn.header?.competitions?.[0]?.date || '2026-12-29T19:30Z',
    venue: espn.gameInfo?.venue?.fullName || MATCH.venue,
    city: espn.gameInfo?.venue?.address?.city || 'London',
    attendance: espn.gameInfo?.attendance || null,
    status: espn.header?.competitions?.[0]?.status?.type?.description || 'Full Time',
    home: MATCH.home.name,
    away: MATCH.away.name,
    score: { home: 1, away: 1, halfTime: '1–1' },
    timeWindow: { kind: 'FullTime', matchDate: '2026-12-29', eventId: MATCH.eventId }
  },
  standings: {
    timeWindow: { kind: 'AsOfStandings', league: 'EPL', asOf: '2026-12-29T21:30Z', matchesPlayed: 18 },
    home: pickStanding('tottenham'),
    away: pickStanding('brighton')
  },
  facts: [
    { id: 'f_score', label: 'Final score', value: 'TOT 1–1 BHA (HT 1–1)', timeWindow: { kind: 'FullTime', matchDate: '2026-12-29' } },
    { id: 'f_att', label: 'Attendance', value: '61,489 at Tottenham Hotspur Stadium', timeWindow: { kind: 'MatchDay', date: '2026-12-29' } },
    { id: 'f_poss', label: 'Possession', value: 'TOT 53.5% · BHA 46.5%', timeWindow: { kind: 'FullTime', matchDate: '2026-12-29' } },
    { id: 'f_shots', label: 'Shots (Saves)', value: 'TOT 11 (4) · BHA 15 (2)', timeWindow: { kind: 'FullTime', matchDate: '2026-12-29' } },
    { id: 'f_corners', label: 'Corners', value: 'TOT 3 · BHA 4', timeWindow: { kind: 'FullTime', matchDate: '2026-12-29' } },
    { id: 'f_cards', label: 'Yellow cards', value: 'TOT 4 · BHA 4', timeWindow: { kind: 'FullTime', matchDate: '2026-12-29' } }
  ],
  keyMoments: MATCH.events.map(ev => ({
    id: ev.id,
    minute: ev.label,
    scoreAfter: ev.score,
    kind: ev.kind,
    team: MATCH[ev.side].short,
    actor: ev.actor === 'O. Marmoush' && ev.min === 75 ? 'D. Solanke (sub, 72\')' : (ev.actor === 'D. Gómez' && ev.min === 79 ? 'Y. Minteh (sub, 77\')' : ev.actor),
    partner: ev.partner,
    phase: ev.phase,
    zone: ev.zone,
    body: ev.body,
    finish: ev.finish,
    note: ev.note,
    timeWindow: { kind: 'MatchMinute', minute: ev.label, eventId: MATCH.eventId }
  })),
  discipline: {
    yellows: MATCH.cards,
    subs: MATCH.subs,
    timeWindow: { kind: 'FullTime', matchDate: '2026-12-29' }
  }
};

// Build epl_match prompt mirroring field-relay-nba's rules
const promptPayload = [
  '[ROLE & BRIEF TYPE]',
  'brief_type: epl_match | phase: post_match_final | sport: soccer',
  'Write a crisp, post-match Premier League brief for Tottenham 1–1 Brighton (29 Dec 2026).',
  '',
  '[ANTI-FABRICATION — RULE 58]',
  '- Use ONLY the anchored facts below. Do not scrape articles or invent tactics.',
  '- DO NOT describe off-ball pressing traps, spacing, or decoy runs (SkillCorner 1886347 graft was STRIPPED before prompting).',
  '- Every number must carry its time window (full time, match minute, or after 18 matches played).',
  '',
  '[FIELD_PROSE_STYLE SUMMARY]',
  '- Lead with the match weight (11th-place Spurs holding 3rd-place Brighton at home), not a bare box-score line.',
  '- Let sentences breathe: aim for ~1 stat/name anchor per sentence (avoid stacking 3+ facts in one sentence).',
  '- Vary sentence openings. Zero clichés or banned recap filler.',
  '- Name key scorers, keeper stops, the 83\' post, the 8 yellows, and the real post-match table snapshot.',
  '',
  '[ANCHORED STANDINGS (18 MATCHES PLAYED)]',
  `Brighton & Hove Albion: ${anchoredFacts.standings.away.rank}rd (${anchoredFacts.standings.away.record}, ${anchoredFacts.standings.away.points} pts, ${anchoredFacts.standings.away.goalDiff} GD)`,
  `Tottenham Hotspur: ${anchoredFacts.standings.home.rank}th (${anchoredFacts.standings.home.record}, ${anchoredFacts.standings.home.points} pts, ${anchoredFacts.standings.home.goalDiff} GD)`,
  '',
  '[ANCHORED MATCH FACTS]',
  `Final: Tottenham 1–1 Brighton (HT 1–1) | Attendance: ${anchoredFacts.match.attendance?.toLocaleString() || 'N/A'} | Tottenham Hotspur Stadium, London`,
  'Key moments:',
  ...anchoredFacts.keyMoments.map(m => `- ${m.minute} [${m.kind.toUpperCase()}] ${m.team} — ${m.note}`),
  `Stats: ${anchoredFacts.facts.slice(2).map(f => `${f.label}: ${f.value}`).join(' | ')}`,
  `Yellows: ${anchoredFacts.discipline.yellows.join(' ; ')}`,
  `Subs: ${anchoredFacts.discipline.subs.join(' ; ')}`
].join('\n');

// Previous manual brief (v1) from the earlier turn — prose body only for fair scoring
const briefV1 = `Points shared at N17 after an early Marmoush opener, a Kostoulas set-piece volley, and a late Porro strike off the post.

Tottenham struck first in the 4th minute through Omar Marmoush, who finished left-footed from the left side of the box into the bottom-right corner off a headed pass from Mathys Tel — answering a 2' warning shot from Pascal Groß that slid narrowly wide left.

Brighton owned the bulk of the first-half threat after falling behind. Antonín Kinsky kept Spurs ahead with back-to-back stops on Diego Gómez's 23' header (from Jaouen Hadjam's cross) and Jack Hinshelwood's 28' effort from outside the box (set up by Ferdi Kadıoğlu). The equalizer finally arrived on 33' from a set piece: Charalampos Kostoulas met Groß's delivery inside the 6-yard box and volleyed right-footed into the high center of the net for 1–1. Kinsky denied Kostoulas again at 36', and Brighton closed the half with Luka Vuskovic seeing a 45'+2' header blocked off another Groß corner before Gómez fired the rebound high.

The match tightened into a physical scrap — 8 yellow cards (4 apiece) and 25 fouls — before both benches tried to break the deadlock. Bart Verbruggen turned away Lucas Bergvall low left at 63' and held Dominic Solanke's 75' tight-angle effort from the right (three minutes after replacing Marmoush), while Kinsky answered with a top-center stop on Brighton substitute Yankuba Minteh at 79'. Tottenham came closest to a winner at 83', when Pedro Porro rattled the left post from outside the box, and Archie Gray flashed one last left-footed look wide left on 89'.`;

// Upgraded pipeline brief (v2): standings-anchored, TimeWindow-disciplined, breathing prose rhythm (~0.5 numbers/sent)
const briefV2 = `Tottenham held third-place Brighton to a 1–1 draw in front of 61,489 at Tottenham Hotspur Stadium. That point leaves Spurs eleventh after 18 matches, ten behind the visitors in the table.

Omar Marmoush opened the scoring in the 4th minute. He tucked a left-footed finish inside the far post from Mathys Tel's headed knockdown. Brighton answered with sustained pressure through the rest of the half. Antonín Kinsky stood up to the wave, turning away a Diego Gómez header and a long-range strike from Jack Hinshelwood.

A set piece cracked Spurs in the 33rd minute. Charalampos Kostoulas met Pascal Groß's delivery inside the six-yard box and volleyed high for 1–1. Kinsky denied Kostoulas again minutes later, and Luka Vuskovic saw a stoppage-time header blocked as halftime arrived level.

The second half turned chippy and tight. Yellow cards piled up to 8 alongside 25 fouls as both managers turned to their benches. Bart Verbruggen answered twice, denying Lucas Bergvall low and holding Dominic Solanke's tight-angle shot. At the other end, Kinsky stopped substitute Yankuba Minteh late.

Spurs nearly stole all three points in the 83rd minute. Pedro Porro hammered a strike from outside the box off the left post. Archie Gray dragged one final effort wide, leaving both clubs to split the points at full time.`;

async function analyze(label, text) {
  const score = await jq.scoreProse(text, { sport: 'soccer' });
  const words = text.split(/\s+/).filter(Boolean);
  const sentences = text.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 3);
  const nums = words.filter(w => /\d/.test(w));
  const perSent = sentences.map(s => {
    const sw = s.split(/\s+/).filter(Boolean);
    const first = sw[0];
    const nouns = sw.filter(w => /^[A-Z]/.test(w) && w !== first && w.length > 1).length;
    const n = sw.filter(w => /\d/.test(w)).length;
    return { text: s, nouns, nums: n, total: nouns + n };
  });
  const avgFacts = +(perSent.reduce((a, b) => a + b.total, 0) / Math.max(1, perSent.length)).toFixed(2);
  const numsPerSent = +(nums.length / Math.max(1, sentences.length)).toFixed(2);
  return {
    label,
    score: typeof score === 'object' ? score : Number(score),
    words: words.length,
    sentences: sentences.length,
    numbers: nums.length,
    numsPerSent,
    avgFactsPerSent: avgFacts,
    cliches: jq.hasCliche(text),
    sparingly: jq.countSparingly(text),
    sportVocab: jq.checkSportVocab(text, 'soccer'),
    genericLead: jq.hasGenericLead(text),
    crossSport: jq.hasCrossSportHallucination(text),
    finality: jq.finalityAgreement(text, true, 'soccer'),
    finish: jq.finishReading(text, 'soccer'),
    freshness: jq.computeSportsFreshness(words, text),
    perSent
  };
}

const rV1 = await analyze('Brief v1 (Manual)', briefV1);
const rV2 = await analyze('Brief v2 (Pipeline)', briefV2);
console.log('=== REAL journalism-quality.js RESULTS ===');
console.log('v1:', JSON.stringify({ ...rV1, perSent: undefined }, null, 2));
console.log('v2:', JSON.stringify({ ...rV2, perSent: undefined }, null, 2));

const dataBundle = { anchoredFacts, promptPayload, briefV1, briefV2, rV1, rV2 };
fs.writeFileSync(path.join(ART, 'scratch/tot_bha_anchored_facts.json'), JSON.stringify(anchoredFacts, null, 2));
fs.writeFileSync(path.join(ART, 'scratch/tot_bha_brief_pipeline_data.json'), JSON.stringify(dataBundle, null, 2));

// Build standalone interactive HTML prototype (zero external CDN scripts, inline CSS)
const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TOT 1–1 BHA — Brief Pipeline Prototype (v2)</title>
  <link rel="icon" href="data:," />
  <style>
    :root {
      --bg: #080c14; --card: #0f1623; --card2: #141d2e; --border: #24324a;
      --fg: #eef2f6; --muted: #94a3b8; --accent: #38bdf8; --emerald: #10b981;
      --amber: #f59e0b; --rose: #f43f5e; --mono: ui-monospace, SFMono-Regular, Menlo, monospace;
      --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
    }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--bg); color: var(--fg); font-family: var(--sans); line-height: 1.5; }
    .shell { max-width: 1120px; margin: 0 auto; padding: 20px 18px 48px; }
    .hdr { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 14px; margin-bottom: 18px; }
    .eyebrow { font-family: var(--mono); font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
    h1 { font-size: 22px; margin: 4px 0 6px; letter-spacing: -0.015em; }
    .badges { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
    .badge { font-family: var(--mono); font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 5px; border: 1px solid var(--border); background: var(--card2); color: var(--muted); }
    .b-em { color: #34d399; border-color: rgba(16,185,129,.4); background: rgba(16,185,129,.12); }
    .b-sk { color: #38bdf8; border-color: rgba(56,189,248,.4); background: rgba(56,189,248,.12); }
    .b-am { color: #fbbf24; border-color: rgba(245,158,11,.4); background: rgba(245,158,11,.12); }
    .b-rs { color: #fb7185; border-color: rgba(244,63,94,.4); background: rgba(244,63,94,.12); }
    .link-btn { display: inline-flex; align-items: center; gap: 6px; font-family: var(--mono); font-size: 11px; font-weight: 700; color: #fff; background: #0284c7; border: 1px solid #0284c7; border-radius: 7px; padding: 8px 12px; text-decoration: none; }
    .link-btn:hover { background: #0369a1; }
    .score-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-bottom: 18px; }
    .kpi { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; }
    .kpi-val { font-family: var(--mono); font-size: 24px; font-weight: 800; margin-top: 4px; }
    .kpi-sub { font-size: 11.5px; color: var(--muted); margin-top: 2px; }
    .tabs { display: flex; flex-wrap: wrap; gap: 6px; border-bottom: 1px solid var(--border); padding-bottom: 10px; margin-bottom: 16px; }
    .tab { font-family: var(--mono); font-size: 12px; font-weight: 700; padding: 7px 13px; border-radius: 7px; border: 1px solid var(--border); background: var(--card); color: var(--muted); cursor: pointer; }
    .tab.active { background: #d97706; border-color: #d97706; color: #fff; }
    .panel { display: none; }
    .panel.active { display: block; }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; margin-bottom: 14px; }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    @media (max-width: 820px) { .grid2 { grid-template-columns: 1fr; } }
    .brief-prose p { font-size: 15px; line-height: 1.68; margin: 0 0 14px; color: #e2e8f0; }
    .brief-prose p:last-child { margin-bottom: 0; }
    .standings-bar { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 14px; padding: 10px 14px; background: var(--card2); border: 1px solid var(--border); border-radius: 8px; font-family: var(--mono); font-size: 11.5px; }
    pre { margin: 0; font-family: var(--mono); font-size: 12px; line-height: 1.5; background: #070b12; border: 1px solid var(--border); border-radius: 8px; padding: 14px; overflow-x: auto; color: #cbd5e1; white-space: pre-wrap; word-break: break-word; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--border); vertical-align: top; }
    th { font-family: var(--mono); font-size: 10.5px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); }
    .pill-ok { font-family: var(--mono); font-size: 10px; font-weight: 700; color: #34d399; }
    .pill-warn { font-family: var(--mono); font-size: 10px; font-weight: 700; color: #fbbf24; }
    .pill-bad { font-family: var(--mono); font-size: 10px; font-weight: 700; color: #fb7185; }
    .sent-bar { display: inline-block; height: 8px; border-radius: 4px; vertical-align: middle; margin-right: 6px; }
    .note { font-size: 12px; color: var(--muted); line-height: 1.5; }
  </style>
</head>
<body>
  <div class="shell">
    <div class="hdr">
      <div>
        <div class="eyebrow">FIELD · Render-to-Brief Pipeline Prototype · ESPN 401879186</div>
        <h1>Tottenham 1–1 Brighton — Anchored Brief Pipeline (v2)</h1>
        <div class="badges">
          <span class="badge b-em">RULE 58 · VERIFIABLE ONLY</span>
          <span class="badge b-sk">SC GRAFT STRIPPED</span>
          <span class="badge b-em">TIMEWINDOW ENVELOPES</span>
          <span class="badge b-sk">REAL SCORER: journalism-quality.js</span>
          <span class="badge b-am">SIMULATED DRAFT · NO LIVE X-FIELD-Model</span>
        </div>
      </div>
      <a class="link-btn" href="tottenham_brighton_broadcast_v2.html">Open 3D Render ↗</a>
    </div>

    <div class="score-strip" id="kpi-strip"></div>

    <div class="tabs">
      <button class="tab active" data-tab="brief">Brief v2 (vs v1 A/B)</button>
      <button class="tab" data-tab="facts">Anchored Facts JSON</button>
      <button class="tab" data-tab="prompt">epl_match Prompt</button>
      <button class="tab" data-tab="scorer">Scorer Breakdown</button>
    </div>

    <div id="tab-brief" class="panel active">
      <div class="standings-bar" id="standings-bar"></div>
      <div class="grid2">
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <span class="eyebrow" style="color:#34d399;">v2 · Pipeline Brief (FIELD_PROSE_STYLE + Standings)</span>
            <span class="badge b-em" id="v2-badge"></span>
          </div>
          <div class="brief-prose" id="brief-v2"></div>
        </div>
        <div class="card" style="opacity:0.9;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <span class="eyebrow" style="color:#fbbf24;">v1 · Previous Manual Brief (Baseline)</span>
            <span class="badge b-am" id="v1-badge"></span>
          </div>
          <div class="brief-prose" id="brief-v1"></div>
        </div>
      </div>
      <div class="card">
        <div class="eyebrow" style="margin-bottom:8px;">Honesty Boundary — What Entered the Brief vs. What Was Stripped</div>
        <div class="note" id="boundary-note"></div>
      </div>
    </div>

    <div id="tab-facts" class="panel">
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <span class="eyebrow">anchored_facts.json — Strict TimeWindow Schema (No SkillCorner Graft)</span>
          <span class="badge b-sk">field.anchored_facts.v1</span>
        </div>
        <pre id="facts-json"></pre>
      </div>
    </div>

    <div id="tab-prompt" class="panel">
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <span class="eyebrow">Reconstructed epl_match Prompt Payload</span>
          <span class="badge b-am">NOT SENT TO LIVE PROXY</span>
        </div>
        <pre id="prompt-text"></pre>
      </div>
    </div>

    <div id="tab-scorer" class="panel">
      <div class="card">
        <div class="eyebrow" style="margin-bottom:10px;">Direct Output — field-relay-nba/src/journalism-quality.js</div>
        <table id="check-table"></table>
      </div>
      <div class="card">
        <div class="eyebrow" style="margin-bottom:10px;">Per-Sentence Fact Density (v2 · Target: 1–2 anchors / sentence)</div>
        <table id="sent-table"></table>
      </div>
    </div>
  </div>

  <script>
    const DATA = /*__BUNDLE__*/;
    const fmtScore = s => typeof s === 'object' ? (s.total ?? s.score ?? JSON.stringify(s)) : s;
    const s1 = fmtScore(DATA.rV1.score), s2 = fmtScore(DATA.rV2.score);
    const delta = (Number(s2) - Number(s1));
    const dStr = (delta >= 0 ? '+' : '') + delta.toFixed(1);

    document.getElementById('kpi-strip').innerHTML = [
      ['scoreProse (v2 vs v1)', s2 + ' / 244', 'Baseline v1: ' + s1 + ' (' + dStr + ' pts)', delta >= 0 ? '#34d399' : '#fb7185'],
      ['Numbers / Sentence', DATA.rV2.numsPerSent, 'v1 was ' + DATA.rV1.numsPerSent + ' (target ~0.5)', '#38bdf8'],
      ['Avg Anchors / Sentence', DATA.rV2.avgFactsPerSent, 'v1 was ' + DATA.rV1.avgFactsPerSent + ' (ideal 1.0–2.0)', '#34d399'],
      ['Hard Gates (v2 vs v1)', (DATA.rV2.sportVocab.length === 0 ? '0 VOCAB FLAGS' : DATA.rV2.sportVocab.join(', ')), 'v1 flagged: ' + (DATA.rV1.sportVocab.length ? DATA.rV1.sportVocab.join(', ') : 'none'), '#34d399']
    ].map(([k, v, sub, col]) =>
      '<div class="kpi"><div class="eyebrow">' + k + '</div><div class="kpi-val" style="color:' + col + ';">' + v + '</div><div class="kpi-sub">' + sub + '</div></div>'
    ).join('');

    const st = DATA.anchoredFacts.standings;
    document.getElementById('standings-bar').innerHTML =
      '<span style="color:#34d399;font-weight:700;">TABLE (AS OF ' + st.timeWindow.matchesPlayed + ' GP):</span>' +
      '<span>TOT #' + st.home.rank + ' (' + st.home.record + ', ' + st.home.points + ' pts, ' + st.home.goalDiff + ' GD)</span>' +
      '<span>·</span>' +
      '<span>BHA #' + st.away.rank + ' (' + st.away.record + ', ' + st.away.points + ' pts, ' + st.away.goalDiff + ' GD)</span>' +
      '<span>·</span>' +
      '<span>ATT ' + Number(DATA.anchoredFacts.match.attendance).toLocaleString() + '</span>';

    document.getElementById('v2-badge').textContent = 'SCORE ' + s2 + ' / 244';
    document.getElementById('v1-badge').textContent = 'SCORE ' + s1 + ' / 244';
    const renderParas = (el, txt) => { el.innerHTML = txt.split(/\\n\\n+/).map(p => '<p>' + p.replace(/</g,'&lt;') + '</p>').join(''); };
    renderParas(document.getElementById('brief-v2'), DATA.briefV2);
    renderParas(document.getElementById('brief-v1'), DATA.briefV1);

    const hb = DATA.anchoredFacts.honestyBoundary;
    document.getElementById('boundary-note').innerHTML =
      '<div><strong style="color:#34d399;">Included:</strong> ' + hb.included.join(' · ') + '</div>' +
      '<div style="margin-top:4px;"><strong style="color:#fb7185;">Stripped before prompting:</strong> ' + hb.stripped.join(' · ') + '</div>' +
      '<div style="margin-top:4px;"><strong style="color:#fbbf24;">Model provenance:</strong> ' + hb.answeringModelNote + '</div>';

    document.getElementById('facts-json').textContent = JSON.stringify(DATA.anchoredFacts, null, 2);
    document.getElementById('prompt-text').textContent = DATA.promptPayload;

    const okBool = (val, invert = false) => {
      const truthy = Array.isArray(val) ? val.length > 0 : !!val;
      const bad = invert ? !truthy : truthy;
      return bad ? '<span class="pill-bad">FLAG</span>' : '<span class="pill-ok">PASS</span>';
    };
    const showVal = v => Array.isArray(v) ? (v.length ? v.join(', ') : '[]') : (typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v));
    document.getElementById('check-table').innerHTML =
      '<tr><th>Check</th><th>v1 (Manual)</th><th>v2 (Pipeline)</th></tr>' +
      [
        ['scoreProse(soccer)', s1, s2],
        ['Words / Sentences', DATA.rV1.words + ' / ' + DATA.rV1.sentences, DATA.rV2.words + ' / ' + DATA.rV2.sentences],
        ['Numbers / Sentence', DATA.rV1.numsPerSent, DATA.rV2.numsPerSent],
        ['Avg Anchors / Sentence', DATA.rV1.avgFactsPerSent, DATA.rV2.avgFactsPerSent],
        ['hasCliche', okBool(DATA.rV1.cliches) + ' ' + showVal(DATA.rV1.cliches), okBool(DATA.rV2.cliches) + ' ' + showVal(DATA.rV2.cliches)],
        ['hasGenericLead', okBool(DATA.rV1.genericLead), okBool(DATA.rV2.genericLead)],
        ['hasCrossSportHallucination', okBool(DATA.rV1.crossSport), okBool(DATA.rV2.crossSport)],
        ['checkSportVocab(soccer)', showVal(DATA.rV1.sportVocab), showVal(DATA.rV2.sportVocab)],
        ['finalityAgreement(final)', showVal(DATA.rV1.finality), showVal(DATA.rV2.finality)],
        ['computeSportsFreshness', showVal(DATA.rV1.freshness), showVal(DATA.rV2.freshness)]
      ].map(([k, a, b]) => '<tr><td style="font-family:var(--mono);">' + k + '</td><td>' + a + '</td><td>' + b + '</td></tr>').join('');

    document.getElementById('sent-table').innerHTML =
      '<tr><th>Sentence</th><th style="width:150px;">Anchors (N + #)</th></tr>' +
      DATA.rV2.perSent.map(s => {
        const col = s.total === 1 ? '#34d399' : (s.total === 2 ? '#38bdf8' : (s.total === 0 ? '#94a3b8' : '#fbbf24'));
        const w = Math.min(100, s.total * 24);
        return '<tr><td>' + s.text.replace(/</g,'&lt;') + '</td><td style="font-family:var(--mono);white-space:nowrap;"><span class="sent-bar" style="width:' + w + 'px;background:' + col + ';"></span>' + s.total + ' (' + s.nouns + 'N + ' + s.nums + '#)</td></tr>';
      }).join('');

    document.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
      });
    });
  </script>
</body>
</html>`;

const outPath = path.join(ART, 'tottenham_brighton_brief_pipeline_proto.html');
fs.writeFileSync(outPath, html.replace('/*__BUNDLE__*/', () => JSON.stringify(dataBundle)));
console.log('Wrote', outPath, 'bytes:', fs.statSync(outPath).size);

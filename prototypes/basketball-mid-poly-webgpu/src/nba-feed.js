import { resolveGameIdentity, getGameIdentity } from './game-identity.js';

const NBA_CDN = 'https://cdn.nba.com/static/json/liveData/playbyplay/playbyplay_';
const RELAY = 'https://field-relay-nba.jeffunglesbee.workers.dev/nba/liveData/playbyplay/playbyplay_';

async function readJson(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: controller.signal, mode: 'cors' });
    if (!response.ok) throw new Error(`HTTP ${response.status} from ${new URL(url).host}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function finiteNumber(value) {
  return value !== null && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null;
}

function normalizeNbaAction(a, index) {
  const x = finiteNumber(a.x), y = finiteNumber(a.y);
  const period = finiteNumber(a.period) ?? 1;
  const clock = String(a.clock ?? '');
  return {
    // Source-neutral event contract. Keep the original source fields in raw.
    source: 'nba-cdn-pbp',
    sourceEventId: String(a.actionNumber ?? a.actionId ?? index),
    index,
    period,
    clock,
    clockSecondsRemaining: clockToSeconds(clock),
    eventType: String(a.actionType ?? a.type ?? 'event'),
    eventSubtype: String(a.subType ?? ''),
    description: String(a.description ?? a.descriptor ?? a.subType ?? a.actionType ?? 'Game event'),
    team: {
      id: String(a.teamId ?? ''),
      code: String(a.teamTricode ?? ''),
    },
    actor: {
      id: String(a.personId ?? ''),
      name: String(a.playerNameI ?? a.playerName ?? ''),
    },
    result: String(a.shotResult ?? ''),
    points: finiteNumber(a.points ?? a.shotValue) ?? 0,
    score: {
      home: finiteNumber(a.scoreHome),
      away: finiteNumber(a.scoreAway),
    },
    coordinates: x !== null && y !== null ? { x, y, provenance: 'measured' } : null,
    measuredXY: x !== null && y !== null,
    raw: a,
  };
}

export function normalizeNbaPlayByPlay(payload, gameId) {
  const game = payload?.game;
  if (!game || !Array.isArray(game.actions)) throw new Error('NBA PBP payload has no game.actions array');
  const actions = game.actions.map(normalizeNbaAction).sort((a, b) => a.period - b.period || a.index - b.index);
  const home = game.homeTeam ?? {}, away = game.awayTeam ?? {};
  const homeCode = String(home.teamTricode ?? home.teamCode ?? home.tricode ?? 'HOME');
  const awayCode = String(away.teamTricode ?? away.teamCode ?? away.tricode ?? 'AWAY');
  const roster = new Map();
  for (const a of actions) {
    if (!a.actor.id || !a.actor.name) continue;
    if (!roster.has(a.actor.id)) roster.set(a.actor.id, {
      id: a.actor.id, name: a.actor.name, team: a.team.code,
    });
  }
  return {
    source: 'nba-cdn-pbp',
    sourceLabel: 'NBA CDN liveData play-by-play',
    sourceStatus: { selected: 'nba-cdn-pbp', attempts: [] },
    gameId,
    game: {
      homeCode, awayCode,
      homeName: [home.teamCity, home.teamName].filter(Boolean).join(' ') || homeCode,
      awayName: [away.teamCity, away.teamName].filter(Boolean).join(' ') || awayCode,
      homeScore: finiteNumber(home.score ?? game.homeTeamScore) ?? 0,
      awayScore: finiteNumber(away.score ?? game.awayTeamScore) ?? 0,
      gameStatus: game.gameStatusText ?? game.gameStatus ?? '',
      gameDate: game.gameDate ?? '',
    },
    actions,
    roster: [...roster.values()],
    measuredCount: actions.filter(a => a.measuredXY).length,
  };
}

export async function loadNbaGame(gameId) {
  const input = String(gameId ?? '').trim();
  const identity = getGameIdentity(input) ?? resolveGameIdentity('nba', input);
  const id = identity?.providerIds?.nba?.gameId ?? input;
  if (!/^\d{10}$/.test(id)) throw new Error('Enter a 10-digit NBA game ID (for example 0022600355).');
  const attempts = [];
  const sources = [
    // Pages publishes a build-time, verified real-game payload. Same-origin
    // static JSON avoids browser CORS and relay egress failures.
    { id: 'field-static-pbp', url: './data/playbyplay_' + encodeURIComponent(id) + '.json' },
    { id: 'nba-cdn-direct', url: NBA_CDN + encodeURIComponent(id) + '.json' },
    { id: 'field-nba-relay', url: RELAY + encodeURIComponent(id) + '.json' },
  ];
  for (const source of sources) {
    try {
      const payload = await readJson(source.url);
      const normalized = normalizeNbaPlayByPlay(payload, id);
      normalized.sourceStatus = { selected: source.id, attempts: [...attempts, { source: source.id, ok: true }] };
      normalized.source = source.id;
      normalized.sourceLabel = source.id === 'field-static-pbp' ? 'FIELD published / last-known-good NBA payload' : source.id === 'nba-cdn-direct' ? 'NBA CDN direct' : 'FIELD NBA relay';
      normalized.identity = identity ? { canonicalId: identity.canonicalId, providerIds: structuredClone(identity.providerIds), identityEvidence: structuredClone(identity.identityEvidence) } : { canonicalId: null, providerIds: { nba: { gameId: id } }, identityEvidence: null };
      return normalized;
    } catch (error) {
      attempts.push({ source: source.id, ok: false, error: error.message });
    }
  }
  throw new Error(`No real NBA play-by-play source is currently available. ${attempts.map(a => `${a.source}: ${a.error}`).join(' | ')}. No synthetic timeline was substituted.`);
}

export function clockToSeconds(clock) {
  const s = String(clock ?? '');
  const iso = s.match(/^PT(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/i);
  if (iso) return Number(iso[1] ?? 0) * 60 + Number(iso[2] ?? 0);
  const mmss = s.match(/^(\d{1,2}):(\d{2}(?:\.\d+)?)$/);
  if (mmss) return Number(mmss[1]) * 60 + Number(mmss[2]);
  return null;
}

export function courtPoint(action) {
  const coordinates = action?.coordinates;
  if (!coordinates || !Number.isFinite(coordinates.x) || !Number.isFinite(coordinates.y)) return null;
  // Display transform only; it does not calibrate the source measurement.
  const x = Math.max(0, Math.min(100, coordinates.x)) / 100 * 94;
  const y = Math.max(0, Math.min(50, coordinates.y)) / 50 * 50;
  return { x, z: y, provenance: 'measured', rawX: coordinates.x, rawY: coordinates.y };
}

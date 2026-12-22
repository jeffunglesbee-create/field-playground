const NBA_CDN = 'https://cdn.nba.com/static/json/liveData/playbyplay/playbyplay_';
const RELAY = 'https://field-relay-nba.jeffunglesbee.workers.dev';

async function readJson(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: controller.signal, mode: 'cors' });
    if (!response.ok) throw new Error(`HTTP ${response.status} from ${new URL(url).host}`);
    const body = await response.json();
    return body;
  } finally {
    clearTimeout(timer);
  }
}

export function normalizeNbaPlayByPlay(payload, gameId) {
  const game = payload?.game;
  if (!game || !Array.isArray(game.actions)) throw new Error('NBA PBP payload has no game.actions array');
  const actions = game.actions.map((a, index) => {
    const hasXY = a.x != null && a.y != null && a.x !== '' && a.y !== '' && Number.isFinite(Number(a.x)) && Number.isFinite(Number(a.y));
    return {
      index,
      id: String(a.actionNumber ?? a.actionId ?? index),
      period: Number(a.period ?? 1),
      clock: String(a.clock ?? ''),
      actionType: String(a.actionType ?? a.type ?? 'event'),
      subType: String(a.subType ?? ''),
      description: String(a.description ?? a.descriptor ?? a.subType ?? a.actionType ?? 'Game event'),
      teamId: String(a.teamId ?? ''),
      teamTricode: String(a.teamTricode ?? ''),
      personId: String(a.personId ?? ''),
      playerName: String(a.playerNameI ?? a.playerName ?? a.playerNameI ?? ''),
      shotResult: String(a.shotResult ?? ''),
      points: Number(a.points ?? a.shotValue ?? 0),
      scoreHome: Number.isFinite(Number(a.scoreHome)) ? Number(a.scoreHome) : null,
      scoreAway: Number.isFinite(Number(a.scoreAway)) ? Number(a.scoreAway) : null,
      x: hasXY ? Number(a.x) : null,
      y: hasXY ? Number(a.y) : null,
      measuredXY: hasXY,
      raw: a,
    };
  }).sort((a, b) => a.period - b.period || a.index - b.index);

  const home = game.homeTeam ?? {};
  const away = game.awayTeam ?? {};
  const homeCode = String(home.teamTricode ?? home.teamCode ?? home.tricode ?? 'HOME');
  const awayCode = String(away.teamTricode ?? away.teamCode ?? away.tricode ?? 'AWAY');
  const roster = new Map();
  for (const a of actions) {
    if (!a.personId || !a.playerName) continue;
    if (!roster.has(a.personId)) roster.set(a.personId, { id: a.personId, name: a.playerName, team: a.teamTricode });
  }
  return {
    source: 'NBA CDN liveData play-by-play',
    gameId,
    game: {
      homeCode,
      awayCode,
      homeName: [home.teamCity, home.teamName].filter(Boolean).join(' ') || homeCode,
      awayName: [away.teamCity, away.teamName].filter(Boolean).join(' ') || awayCode,
      homeScore: Number(home.score ?? game.homeTeamScore ?? 0),
      awayScore: Number(away.score ?? game.awayTeamScore ?? 0),
      gameStatus: game.gameStatusText ?? game.gameStatus ?? '',
      gameDate: game.gameDate ?? '',
    },
    actions,
    roster: [...roster.values()],
    measuredCount: actions.filter(a => a.measuredXY).length,
  };
}

export async function loadNbaGame(gameId) {
  const id = String(gameId ?? '').trim();
  if (!/^\d{10}$/.test(id)) throw new Error('Enter a 10-digit NBA game ID (for example 0022600355).');
  const url = NBA_CDN + encodeURIComponent(id) + '.json';
  try {
    return normalizeNbaPlayByPlay(await readJson(url), id);
  } catch (directError) {
    // The relay's NBA CDN passthrough is intentionally not treated as a guaranteed fallback:
    // FIELD measured intermittent 403s on this path and retired the production client reader.
    // Try once so the page can distinguish browser CORS/upstream failure from a missing game.
    try {
      const relayUrl = `${RELAY}/nba/liveData/playbyplay/playbyplay_${encodeURIComponent(id)}.json`;
      return normalizeNbaPlayByPlay(await readJson(relayUrl), id);
    } catch (relayError) {
      throw new Error(`NBA PBP unavailable. Direct: ${directError.message}. Relay: ${relayError.message}. No synthetic game data was substituted.`);
    }
  }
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
  if (!action?.measuredXY) return null;
  // NBA liveData PBP coordinates are a court-space event anchor (sampled source range is x≈0..100,
  // y≈0..50). Normalize to a 94 × 50 ft court; this is a display transform, not new measurement.
  const x = Math.max(0, Math.min(100, action.x)) / 100 * 94;
  const y = Math.max(0, Math.min(50, action.y)) / 50 * 50;
  return { x, z: y, provenance: 'measured', rawX: action.x, rawY: action.y };
}

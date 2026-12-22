// Canonical FIELD game identity registry for this prototype.
// Provider IDs are opaque and must only be sent to their matching provider adapter.
const GAMES = [
  {
    canonicalId: 'field:nba:2026-12-21:NYK-CLE',
    sport: 'basketball',
    league: 'NBA',
    season: '2026-27',
    date: '2026-12-21',
    status: 'scheduled',
    home: { providerTeamIds: { nba: '1610612739', espn: ' Cleveland' }, code: 'CLE', name: 'Cleveland Cavaliers' },
    away: { providerTeamIds: { nba: '1610612752', espn: 'New York' }, code: 'NYK', name: 'New York Knicks' },
    providerIds: {
      nba: { gameId: '0022600411', url: 'https://www.nba.com/game/0022600411' },
      espn: { eventId: '401910160', url: 'https://www.espn.com/nba/game/_/gameId/401910160/knicks-cavaliers' }
    },
    identityEvidence: {
      nba: 'NBA game page identifies Knicks at Cavaliers on December 21, 2026.',
      espn: 'ESPN event listing identifies New York Knicks at Cleveland Cavaliers on December 21, 2026.'
    }
  }
];

const byCanonical = new Map(GAMES.map(game => [game.canonicalId, game]));
const byProviderId = new Map();
for (const game of GAMES) {
  for (const [provider, ids] of Object.entries(game.providerIds)) {
    const value = ids.gameId ?? ids.eventId;
    if (value) byProviderId.set(provider + ':' + value, game);
  }
}

export function getGameIdentity(canonicalId) {
  return byCanonical.get(String(canonicalId ?? '')) ?? null;
}

export function resolveGameIdentity(provider, providerId) {
  return byProviderId.get(String(provider) + ':' + String(providerId)) ?? null;
}

export function listGameIdentities() {
  return GAMES.map(game => structuredClone(game));
}

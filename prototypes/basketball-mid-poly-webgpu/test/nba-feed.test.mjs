import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeNbaPlayByPlay, normalizeEspnSummary, courtPoint, clockToSeconds } from '../src/nba-feed.js';
import { inferEventCourtPosition } from '../src/spatial-inference.js';

const fixture = {
  game: {
    gameStatusText: 'Final',
    gameDate: '2026-12-20',
    homeTeam: { teamTricode: 'BOS', teamCity: 'Boston', teamName: 'Celtics', score: 119 },
    awayTeam: { teamTricode: 'WAS', teamCity: 'Washington', teamName: 'Wizards', score: 114 },
    actions: [
      { actionNumber: 1, period: 1, clock: 'PT12M00.00S', actionType: 'period', description: 'Start period', teamTricode: '', x: null, y: null },
      { actionNumber: 2, period: 1, clock: 'PT11M42.00S', actionType: '2pt', subType: 'Jump Shot', shotResult: 'Made', description: 'Player A makes jump shot', teamTricode: 'BOS', personId: '10', playerNameI: 'Player A', x: 86.14, y: 49.74, scoreHome: 2, scoreAway: 0 },
      { actionNumber: 3, period: 1, clock: 'PT11M18.00S', actionType: 'rebound', description: 'Defensive rebound', teamTricode: 'WAS', personId: '20', playerNameI: 'Player B', x: null, y: null }
    ]
  }
};

test('normalizer emits source-neutral event fields and preserves NBA source payload', () => {
  const game = normalizeNbaPlayByPlay(fixture, '0022600355');
  assert.equal(game.source, 'nba-cdn-pbp');
  assert.equal(game.game.homeCode, 'BOS');
  assert.equal(game.game.awayCode, 'WAS');
  assert.equal(game.actions.length, 3);
  assert.equal(game.measuredCount, 1);
  assert.equal(game.roster.length, 2);
  const shot = game.actions[1];
  assert.equal(shot.sourceEventId, '2');
  assert.equal(shot.eventType, '2pt');
  assert.equal(shot.eventSubtype, 'Jump Shot');
  assert.equal(shot.actor.name, 'Player A');
  assert.equal(shot.team.code, 'BOS');
  assert.equal(shot.clockSecondsRemaining, 702);
  assert.deepEqual(shot.score, { home: 2, away: 0 });
  assert.equal(shot.coordinates.provenance, 'measured');
  assert.equal(shot.raw.actionNumber, 2);
  assert.equal(game.actions[0].score.home, null);
  assert.equal(game.actions[0].score.away, null);
});

test('court transform reads only measured normalized coordinates and bounds display court', () => {
  const game = normalizeNbaPlayByPlay(fixture, '0022600355');
  const p = courtPoint(game.actions[1]);
  assert.equal(p.provenance, 'measured');
  assert.ok(Math.abs(p.x - 80.9716) < 0.01);
  assert.ok(Math.abs(p.z - 49.74) < 0.01);
  assert.equal(courtPoint(game.actions[0]), null);
});

test('clock parser handles NBA ISO and MM:SS clocks', () => {
  assert.equal(clockToSeconds('PT11M42.00S'), 702);
  assert.equal(clockToSeconds('02:30'), 150);
  assert.equal(clockToSeconds(''), null);
});

const knicksCavsIdentity = {
  canonicalId: 'field:nba:2026-12-21:NYK-CLE',
  providerIds: { nba: { gameId: '0022600411' }, espn: { eventId: '401910160' } },
  home: { code: 'CLE', name: 'Cleveland Cavaliers' },
  away: { code: 'NYK', name: 'New York Knicks', providerTeamCodes: { espn: 'NY' } },
  identityEvidence: {}
};
const espnFixture = {
  header: {
    id: '401910160',
    date: '2026-12-22T00:00Z',
    competitions: [{
      date: '2026-12-22T00:00Z',
      status: { type: { detail: 'Final' } },
      competitors: [
        { homeAway: 'home', score: '107', team: { id: '5', displayName: 'Cleveland Cavaliers', abbreviation: 'CLE' } },
        { homeAway: 'away', score: '100', team: { id: '18', displayName: 'New York Knicks', abbreviation: 'NY' } }
      ]
    }]
  },
  plays: [
    { id: '4019101604', period: { number: 1 }, clock: { displayValue: '12:00' }, type: { text: 'Jump Shot', abbreviation: 'JUMP_SHOT' }, text: 'Karl-Anthony Towns misses jump shot', team: { id: '18', abbreviation: 'NY' }, participants: [{ athlete: { id: '3136776', displayName: 'Karl-Anthony Towns' } }], homeScore: 0, awayScore: 0 },
    { id: '4019101605', period: { number: 1 }, clock: { displayValue: '11:40' }, type: { text: '3pt Made', abbreviation: 'THREE_POINT_MADE' }, text: 'Donovan Mitchell makes three point jumper', team: { id: '5', abbreviation: 'CLE' }, participants: [{ athlete: { id: '3908809', displayName: 'Donovan Mitchell' } }], scoringPlay: true, scoreValue: 3, homeScore: 3, awayScore: 0 }
  ]
};

test('ESPN adapter validates provider event and maps provider team aliases to FIELD identities', () => {
  const game = normalizeEspnSummary(espnFixture, knicksCavsIdentity);
  assert.equal(game.source, 'espn-summary-pbp');
  assert.equal(game.game.homeCode, 'CLE');
  assert.equal(game.game.awayCode, 'NYK');
  assert.equal(game.game.homeScore, 107);
  assert.equal(game.actions.length, 2);
  assert.equal(game.actions[0].team.code, 'NYK');
  assert.equal(game.actions[0].actor.name, 'Karl-Anthony Towns');
  assert.equal(game.actions[1].team.code, 'CLE');
  assert.equal(game.actions[1].score.home, 3);
  assert.equal(game.measuredCount, 0);
  assert.equal(game.actions[1].coordinates, null);
});

test('ESPN adapter rejects an event ID or matchup that does not match canonical FIELD identity', () => {
  assert.throws(() => normalizeEspnSummary({ ...espnFixture, header: { ...espnFixture.header, id: '401910104' } }, knicksCavsIdentity), /event identity mismatch/);
  const wrong = structuredClone(espnFixture);
  wrong.header.competitions[0].competitors[1].team.abbreviation = 'CHA';
  assert.throws(() => normalizeEspnSummary(wrong, knicksCavsIdentity), /teams do not match FIELD identity/);
});

test('ESPN roster is a partial set of named event participants, not a full lineup claim', () => {
  const game = normalizeEspnSummary(espnFixture, knicksCavsIdentity);
  assert.equal(game.roster.length, 2);
  assert.deepEqual(game.roster.map(p => p.team).sort(), ['CLE', 'NYK']);
  assert.ok(game.roster.every(p => p.source === 'ESPN play participant'));
});

test('spatial inference assigns broad event zones and labels them inferred, never measured', () => {
  const game = normalizeEspnSummary(espnFixture, knicksCavsIdentity);
  const three = inferEventCourtPosition({
    period: 1, eventType: '3pt Made', description: 'makes three point jumper',
    team: { code: 'CLE' }
  }, 1, game.game);
  assert.equal(three.provenance, 'inferred');
  assert.match(three.inferenceReason, /three-point perimeter zone/);
  assert.ok(three.confidence < 0.6);
  assert.ok(three.x >= 1 && three.x <= 93 && three.z >= 2 && three.z <= 48);
  const freeThrow = inferEventCourtPosition({
    period: 3, eventType: 'Free Throw', description: 'makes free throw',
    team: { code: 'NYK' }
  }, 2, game.game);
  assert.equal(freeThrow.provenance, 'inferred');
  assert.match(freeThrow.inferenceReason, /free-throw line/);
  assert.equal(inferEventCourtPosition({
    period: 1, eventType: 'Timeout', description: 'Timeout',
    team: { code: 'CLE' }
  }, 3, game.game), null);
});

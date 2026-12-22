import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeNbaPlayByPlay, courtPoint, clockToSeconds } from '../src/nba-feed.js';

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

import test from 'node:test';
import assert from 'node:assert/strict';
import { getGameIdentity, resolveGameIdentity, listGameIdentities } from '../src/game-identity.js';

test('canonical FIELD game identity maps provider IDs without conflating namespaces', () => {
  const game = getGameIdentity('field:nba:2026-12-21:NYK-CLE');
  assert.ok(game);
  assert.equal(game.providerIds.nba.gameId, '0022600411');
  assert.equal(game.providerIds.espn.eventId, '401910160');
  assert.equal(resolveGameIdentity('nba', '0022600411').canonicalId, game.canonicalId);
  assert.equal(resolveGameIdentity('espn', '401910160').canonicalId, game.canonicalId);
});

test('provider IDs are not interchangeable', () => {
  assert.equal(resolveGameIdentity('nba', '401910160'), null);
  assert.equal(resolveGameIdentity('espn', '0022600411'), null);
});

test('registry returns defensive copies', () => {
  const games = listGameIdentities();
  games[0].providerIds.nba.gameId = 'wrong';
  assert.equal(getGameIdentity('field:nba:2026-12-21:NYK-CLE').providerIds.nba.gameId, '0022600411');
});

import assert from 'node:assert/strict';
import { GAME_CONFIG } from '../src/config/gameConfig.js';
import { LEVEL_NETWORKS } from '../src/config/levels.js';
import { GAME_STATES, createGameState } from '../src/engine/gameState.js';
import { createRailwayGeometry } from '../src/world/railwayGeometry.js';
import { createJunctionSystem } from '../src/world/junctions.js';
import { createRoutingSystem } from '../src/world/routing.js';
import { createTrainSystem } from '../src/world/trains.js';
import { createCollisionSystem } from '../src/world/collisions.js';
import { createSchedulingSystem } from '../src/world/scheduling.js';
import { createScoringSystem } from '../src/systems/scoring.js';

// 1. Validate Level 1 & Level 2 networks
for (const levelId of [1, 2]) {
  const geo = createRailwayGeometry();
  const net = LEVEL_NETWORKS[levelId];
  geo.loadNetwork(net);
  const check = geo.validateNetwork(net.junctions);
  assert.equal(check.valid, true, `Level ${levelId} network invalid: ${check.errors.join(', ')}`);
}

// 2. Validate GameState transitions & reset
const gs = createGameState();
assert.equal(gs.state.current, GAME_STATES.BOOT);
gs.transition(GAME_STATES.MENU);
gs.transition(GAME_STATES.HOW_TO_PLAY);
gs.transition(GAME_STATES.MENU);
gs.transition(GAME_STATES.LEVEL_SELECT);
gs.transition(GAME_STATES.PLAYING);
gs.transition(GAME_STATES.PAUSED);
gs.transition(GAME_STATES.PLAYING);
gs.resetLevel(2);
assert.equal(gs.state.remainingTimeSec, GAME_CONFIG.levels[2].timeLimitSec);
assert.equal(gs.state.collisions, 0);

// 3. Validate Junctions, Routing, Trains, and Arrivals
const geometry = createRailwayGeometry();
const junctions = createJunctionSystem();
const routing = createRoutingSystem({ geometry, junctions });
const trains = createTrainSystem({ geometry, routing });
const collisions = createCollisionSystem();
const scheduling = createSchedulingSystem();
const scoring = createScoringSystem(gs);

geometry.loadNetwork(LEVEL_NETWORKS[1]);
junctions.loadJunctions(LEVEL_NETWORKS[1].junctions);

// Toggle J1 & test occupancy lock
assert.equal(junctions.toggleJunction('J1', true).ok, true);
junctions.getJunctionById('J1').occupied = true;
assert.equal(junctions.toggleJunction('J1', true).ok, false);
junctions.getJunctionById('J1').occupied = false;

// Scheduling & overlap prevention
scheduling.reset(GAME_CONFIG.levels[1], geometry.getEntryPortals(), geometry);
assert.equal(scheduling.getUpcoming().length, 3);

// Spawn train & simulate movement to station
trains.spawnTrain({ segmentId: 'L1_S1', destinationId: 'NORTHGATE', speed: 120 });
assert.equal(trains.getTrains().length, 1);

// Collision detection
trains.spawnTrain({ segmentId: 'L1_S1', destinationId: 'CENTRAL', speed: 120 });
assert.equal(collisions.detectCollisions(trains.getTrains()).length > 0, true);

// Scoring
scoring.recordCorrectDelivery(true);
assert.equal(gs.state.deliveries, 1);
assert.equal(gs.state.score, 125);

console.log('ALL PHASE 19 VERIFICATION CHECKS PASSED.');

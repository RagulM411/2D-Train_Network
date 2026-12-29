import { GAME_CONFIG } from './config/gameConfig.js';
import { LEVEL_NETWORKS } from './config/levels.js';
import { THEME } from './config/theme.js';
import { GAME_STATES, createGameState } from './engine/gameState.js';
import { createGameLoop } from './engine/gameLoop.js';
import { createRailwayGeometry } from './world/railwayGeometry.js';
import { createJunctionSystem } from './world/junctions.js';
import { createRoutingSystem } from './world/routing.js';
import { createTrainSystem } from './world/trains.js';
import { createCollisionSystem } from './world/collisions.js';
import { createSchedulingSystem } from './world/scheduling.js';
import { createScoringSystem } from './systems/scoring.js';
import { createAudioSystem } from './systems/audio.js';
import { createInterfaceSystem } from './ui/interface.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const gameState = createGameState();
const geometry = createRailwayGeometry();
const junctions = createJunctionSystem();
const routing = createRoutingSystem({ geometry, junctions });
const trains = createTrainSystem({ geometry, routing });
const collisions = createCollisionSystem();
const scheduling = createSchedulingSystem();
const scoring = createScoringSystem(gameState);
const audio = createAudioSystem();

const ui = createInterfaceSystem({
  onStartLevel: startLevel,
  onLevelSelect: () => {
    gameState.transition(GAME_STATES.LEVEL_SELECT);
    ui.syncState(gameState.state);
  },
  onHowToPlay: () => {
    gameState.transition(GAME_STATES.HOW_TO_PLAY);
    ui.syncState(gameState.state);
  },
  onToggleSound: toggleSound,
  onResume: () => {
    gameState.transition(GAME_STATES.PLAYING);
    ui.syncState(gameState.state);
  },
  onRestart: () => {
    if (gameState.state.current === GAME_STATES.PAUSED) {
      gameState.transition(GAME_STATES.PLAYING);
    }
    startLevel(gameState.state.currentLevel);
  },
  onMenu: () => {
    trains.clear();
    scheduling.reset();
    gameState.transition(GAME_STATES.MENU);
    ui.syncState(gameState.state);
  },
});

function toggleSound() {
  const nextMuted = !audio.isMuted();
  audio.setMuted(nextMuted);
  gameState.state.muted = nextMuted;
  ui.syncState(gameState.state);
}

function startLevel(levelId) {
  gameState.resetLevel(levelId);
  const network = LEVEL_NETWORKS[levelId] || LEVEL_NETWORKS[1];
  geometry.loadNetwork(network);
  junctions.loadJunctions(network.junctions || []);

  const check = geometry.validateNetwork(junctions.getJunctions());
  if (!check.valid) {
    console.error('Invalid railway network:', check.errors);
  }

  const levelCfg = GAME_CONFIG.levels[levelId] || GAME_CONFIG.levels[1];
  trains.clear();
  scheduling.reset(levelCfg, geometry.getEntryPortals(), geometry);
  ui.updateIncoming(scheduling.getUpcoming(), THEME.station.colors);
  if (gameState.state.current !== GAME_STATES.PLAYING) {
    gameState.transition(GAME_STATES.PLAYING);
  }
  ui.syncState(gameState.state);
}

function update(dt) {
  if (gameState.state.current !== GAME_STATES.PLAYING) return;

  gameState.state.remainingTimeSec = Math.max(0, gameState.state.remainingTimeSec - dt);
  if (gameState.state.remainingTimeSec <= 0) {
    gameState.state.alertMessage = 'TIME EXPIRED!';
    audio.playAlert();
    gameState.state.lastReason = 'Time limit expired.';
    gameState.transition(GAME_STATES.GAME_OVER);
    ui.syncState(gameState.state);
    return;
  }

  const levelCfg = GAME_CONFIG.levels[gameState.state.currentLevel];

  scheduling.update(dt * gameState.state.speedMultiplier, {
    levelConfig: levelCfg,
    portals: geometry.getEntryPortals(),
    geometry,
    activeTrains: trains.getTrains(),
    onSpawn: (entry) => {
      trains.spawnTrain({
        segmentId: entry.segmentId,
        destinationId: entry.destinationId,
        speed: levelCfg.trainSpeed,
      });
    },
  });
  ui.updateIncoming(scheduling.getUpcoming(), THEME.station.colors);

  trains.update(dt, {
    speedMultiplier: gameState.state.speedMultiplier,
    emergencyStop: gameState.state.emergencyStop,
    shouldHold: (train, allTrains) => collisions.isCongestedAhead(train, allTrains),
    onArrival: (train, result) => {
      geometry.triggerArrivalEffect(train.destinationId, result.correct);
      if (result.correct) {
        scoring.recordCorrectDelivery(true);
        audio.playArrival();
        if (scoring.isLevelQuotaMet()) {
          if (gameState.state.currentLevel >= 2) {
            gameState.transition(GAME_STATES.LEVEL_COMPLETE);
            gameState.transition(GAME_STATES.VICTORY);
          } else {
            gameState.state.unlockedLevel = Math.max(gameState.state.unlockedLevel, 2);
            gameState.transition(GAME_STATES.LEVEL_COMPLETE);
          }
        }
      } else {
        scoring.recordWrongDestination();
        audio.playAlert();
        if (gameState.state.lives <= 0) {
          gameState.state.lastReason = 'Wrong destination arrival.';
          gameState.transition(GAME_STATES.GAME_OVER);
        }
      }
      ui.syncState(gameState.state);
    },
  });

  const activeTrains = trains.getTrains();
  for (const j of junctions.getJunctions()) {
    j.occupied = activeTrains.some((t) => Math.hypot(t.x - j.x, t.y - j.y) < 32);
  }

  const hits = collisions.detectCollisions(activeTrains);
  if (hits.length > 0) {
    gameState.state.collisions += hits.length;
    gameState.state.alertMessage = 'COLLISION DETECTED!';
    audio.playAlert();
    gameState.state.lastReason = 'Train collision detected.';
    gameState.transition(GAME_STATES.GAME_OVER);
    ui.syncState(gameState.state);
  } else {
    ui.updateHud(gameState.state, activeTrains.length);
  }
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  geometry.render(ctx);
  junctions.render(ctx, geometry);
  trains.render(ctx);
}

function attemptToggleJunction(junctionId) {
  const result = junctions.toggleJunction(
    junctionId,
    GAME_CONFIG.gameplay.switchLockWhileOccupied
  );
  if (result.ok) {
    audio.playSwitch();
  } else {
    audio.playAlert();
  }
}

// Unified mouse & touch interaction (handles object-fit: contain letterboxing)
canvas.addEventListener('pointerdown', (e) => {
  if (gameState.state.current !== GAME_STATES.PLAYING) return;
  const rect = canvas.getBoundingClientRect();
  const canvasRatio = canvas.width / canvas.height;
  const rectRatio = rect.width / rect.height;

  let drawWidth = rect.width;
  let drawHeight = rect.height;
  let offsetX = 0;
  let offsetY = 0;

  if (rectRatio > canvasRatio) {
    drawWidth = rect.height * canvasRatio;
    offsetX = (rect.width - drawWidth) / 2;
  } else {
    drawHeight = rect.width / canvasRatio;
    offsetY = (rect.height - drawHeight) / 2;
  }

  const x = ((e.clientX - rect.left - offsetX) / drawWidth) * canvas.width;
  const y = ((e.clientY - rect.top - offsetY) / drawHeight) * canvas.height;

  const hit = junctions.findJunctionAt(x, y);
  if (hit) {
    attemptToggleJunction(hit.id);
    return;
  }

  const hitTrain = trains.findTrainAt(x, y);
  if (hitTrain) {
    gameState.state.alertMessage = `TRAIN ${hitTrain.id} (${hitTrain.category}) → ${hitTrain.destinationId} | ${Math.round(hitTrain.speed)} u/s`;
    ui.updateHud(gameState.state, trains.getTrains().length);
    return;
  }

  const hitStation = geometry.findStationAt(x, y);
  if (hitStation) {
    const incomingCount = scheduling
      .getUpcoming()
      .filter((u) => u.destinationId === hitStation.id).length;
    gameState.state.alertMessage = `STATION ${hitStation.id} | Platform Ready | ${incomingCount} incoming`;
    ui.updateHud(gameState.state, trains.getTrains().length);
  }
});

// Keyboard routing controls (Tab to select junction, Space/Enter or 1-9 to toggle)
window.addEventListener('keydown', (e) => {
  if (gameState.state.current !== GAME_STATES.PLAYING) return;

  if (e.key === 'Tab') {
    e.preventDefault();
    junctions.cycleSelectedJunction();
  } else if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    const selected = junctions.getSelectedJunction();
    if (selected) attemptToggleJunction(selected.id);
  } else if (/^[1-9]$/.test(e.key)) {
    const idx = Number(e.key) - 1;
    const list = junctions.getJunctions();
    if (list[idx]) attemptToggleJunction(list[idx].id);
  } else if (e.key === 'e' || e.key === 'E') {
    toggleEmergencyStop();
  }
});

const SPEED_STEPS = [1, 2, 3];

function cycleSpeed() {
  const idx = SPEED_STEPS.indexOf(gameState.state.speedMultiplier);
  const next = SPEED_STEPS[(idx + 1) % SPEED_STEPS.length];
  gameState.state.speedMultiplier = next;
  document.getElementById('btn-speed').textContent = `Speed: ${next}x`;
}

function toggleEmergencyStop() {
  if (gameState.state.current !== GAME_STATES.PLAYING) return;
  gameState.state.emergencyStop = !gameState.state.emergencyStop;
  const btn = document.getElementById('btn-estop');
  if (gameState.state.emergencyStop) {
    gameState.state.alertMessage = 'EMERGENCY STOP ACTIVE — Click E-STOP to recover.';
    btn.textContent = 'RECOVER';
    audio.playEmergencyStop();
  } else {
    gameState.state.alertMessage = 'Controlled recovery — trains resuming.';
    btn.textContent = 'E-STOP';
    audio.playSwitch();
  }
  ui.updateHud(gameState.state, trains.getTrains().length);
}

document.getElementById('btn-speed').addEventListener('click', cycleSpeed);
document.getElementById('btn-estop').addEventListener('click', toggleEmergencyStop);
document.getElementById('btn-restart').addEventListener('click', () => {
  if (gameState.state.current === GAME_STATES.PAUSED) {
    gameState.transition(GAME_STATES.PLAYING);
  }
  startLevel(gameState.state.currentLevel);
});
document.getElementById('btn-menu').addEventListener('click', () => {
  trains.clear();
  scheduling.reset();
  if (gameState.state.current !== GAME_STATES.MENU) {
    gameState.transition(GAME_STATES.MENU);
  }
  ui.syncState(gameState.state);
});

document.getElementById('btn-pause').addEventListener('click', () => {
  if (gameState.state.current === GAME_STATES.PLAYING) {
    gameState.transition(GAME_STATES.PAUSED);
    ui.syncState(gameState.state);
  } else if (gameState.state.current === GAME_STATES.PAUSED) {
    gameState.transition(GAME_STATES.PLAYING);
    ui.syncState(gameState.state);
  }
});

document.getElementById('btn-mute').addEventListener('click', toggleSound);

// Boot sequence
gameState.transition(GAME_STATES.MENU);
ui.syncState(gameState.state);

const loop = createGameLoop({
  targetFps: GAME_CONFIG.viewport.targetFps,
  onUpdate: update,
  onRender: render,
});
loop.start();

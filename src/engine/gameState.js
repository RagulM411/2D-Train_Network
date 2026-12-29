import { GAME_CONFIG } from '../config/gameConfig.js';

export const GAME_STATES = Object.freeze({
  BOOT: 'BOOT',
  MENU: 'MENU',
  LEVEL_SELECT: 'LEVEL_SELECT',
  HOW_TO_PLAY: 'HOW_TO_PLAY',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
});

const ALLOWED_TRANSITIONS = {
  [GAME_STATES.BOOT]: [GAME_STATES.MENU],
  [GAME_STATES.MENU]: [GAME_STATES.LEVEL_SELECT, GAME_STATES.HOW_TO_PLAY, GAME_STATES.PLAYING],
  [GAME_STATES.LEVEL_SELECT]: [GAME_STATES.PLAYING, GAME_STATES.MENU],
  [GAME_STATES.HOW_TO_PLAY]: [GAME_STATES.MENU],
  [GAME_STATES.PLAYING]: [GAME_STATES.PAUSED, GAME_STATES.LEVEL_COMPLETE, GAME_STATES.GAME_OVER],
  [GAME_STATES.PAUSED]: [GAME_STATES.PLAYING, GAME_STATES.MENU],
  [GAME_STATES.LEVEL_COMPLETE]: [GAME_STATES.PLAYING, GAME_STATES.VICTORY, GAME_STATES.MENU],
  [GAME_STATES.GAME_OVER]: [GAME_STATES.PLAYING, GAME_STATES.MENU],
  [GAME_STATES.VICTORY]: [GAME_STATES.MENU, GAME_STATES.LEVEL_SELECT],
};

/**
 * Centralized game state container with validated transitions.
 */
export function createGameState() {
  const state = {
    current: GAME_STATES.BOOT,
    currentLevel: 1,
    unlockedLevel: 1,
    score: 0,
    lives: GAME_CONFIG.gameplay.maxLives,
    deliveries: 0,
    collisions: 0,
    remainingTimeSec: GAME_CONFIG.levels[1].timeLimitSec,
    speedMultiplier: 1,
    emergencyStop: false,
    alertMessage: 'All tracks clear.',
    targetDeliveries: GAME_CONFIG.levels[1].targetDeliveries,
    muted: false,
    lastReason: '',
  };

  function transition(nextState) {
    const allowed = ALLOWED_TRANSITIONS[state.current] || [];
    if (!allowed.includes(nextState)) {
      throw new Error(`Invalid state transition: ${state.current} -> ${nextState}`);
    }
    state.current = nextState;
  }

  function resetLevel(levelId) {
    const levelCfg = GAME_CONFIG.levels[levelId] || GAME_CONFIG.levels[1];
    state.currentLevel = levelCfg.id;
    state.lives = GAME_CONFIG.gameplay.maxLives;
    state.deliveries = 0;
    state.collisions = 0;
    state.remainingTimeSec = levelCfg.timeLimitSec;
    state.emergencyStop = false;
    state.alertMessage = 'All tracks clear.';
    state.targetDeliveries = levelCfg.targetDeliveries;
    state.lastReason = '';
  }

  return {
    state,
    transition,
    resetLevel,
  };
}

import { GAME_CONFIG } from '../config/gameConfig.js';

/**
 * Scoring system: handles delivery rewards, bonuses, and penalties.
 */
export function createScoringSystem(gameState) {
  function recordCorrectDelivery(uninterrupted = true) {
    const bonus = uninterrupted ? GAME_CONFIG.gameplay.efficiencyBonus : 0;
    gameState.state.score += GAME_CONFIG.gameplay.pointsPerDelivery + bonus;
    gameState.state.deliveries += 1;
  }

  function recordWrongDestination() {
    gameState.state.score = Math.max(
      0,
      gameState.state.score - GAME_CONFIG.gameplay.wrongDestinationPenalty
    );
    gameState.state.lives = Math.max(0, gameState.state.lives - 1);
  }

  function isLevelQuotaMet() {
    return gameState.state.deliveries >= gameState.state.targetDeliveries;
  }

  return {
    recordCorrectDelivery,
    recordWrongDestination,
    isLevelQuotaMet,
  };
}

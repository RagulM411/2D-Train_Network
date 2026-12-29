import { GAME_CONFIG } from '../config/gameConfig.js';

const BEST_SCORE_KEY = 'g0084_best_score';

/**
 * Scoring system: handles delivery rewards, bonuses, penalties, and localStorage best score.
 */
export function createScoringSystem(gameState) {
  function saveBestScore() {
    try {
      if (typeof localStorage === 'undefined') return;
      const prev = Number(localStorage.getItem(BEST_SCORE_KEY) || 0);
      if (gameState.state.score > prev) {
        localStorage.setItem(BEST_SCORE_KEY, String(gameState.state.score));
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  function recordCorrectDelivery(uninterrupted = true) {
    const bonus = uninterrupted ? GAME_CONFIG.gameplay.efficiencyBonus : 0;
    gameState.state.score += GAME_CONFIG.gameplay.pointsPerDelivery + bonus;
    gameState.state.deliveries += 1;
    saveBestScore();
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

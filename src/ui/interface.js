import { GAME_STATES } from '../engine/gameState.js';

/**
 * Interface system: synchronizes HUD elements and state-driven overlays.
 */
export function createInterfaceSystem({ onStartLevel, onResume, onRestart, onMenu }) {
  const elLevel = document.getElementById('hud-level');
  const elDeliveries = document.getElementById('hud-deliveries');
  const elScore = document.getElementById('hud-score');
  const elLives = document.getElementById('hud-lives');
  const overlay = document.getElementById('ui-overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlaySubtitle = document.getElementById('overlay-subtitle');
  const overlayActions = document.getElementById('overlay-actions');

  function updateHud(state) {
    elLevel.textContent = String(state.currentLevel);
    elDeliveries.textContent = `${state.deliveries} / ${state.targetDeliveries}`;
    elScore.textContent = String(state.score);
    elLives.textContent = String(state.lives);
  }

  function setOverlay(title, subtitle, buttons) {
    overlayTitle.textContent = title;
    overlaySubtitle.textContent = subtitle;
    overlayActions.innerHTML = '';

    for (const btnCfg of buttons) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = btnCfg.label;
      if (btnCfg.secondary) btn.classList.add('secondary');
      btn.addEventListener('click', btnCfg.onClick);
      overlayActions.appendChild(btn);
    }

    overlay.classList.remove('hidden');
  }

  function hideOverlay() {
    overlay.classList.add('hidden');
  }

  function syncState(state) {
    updateHud(state);

    switch (state.current) {
      case GAME_STATES.MENU:
        setOverlay('G0084 — 2D-Train Network', 'Manage switches and route trains safely.', [
          { label: 'Start Level 1', onClick: () => onStartLevel(1) },
          ...(state.unlockedLevel >= 2
            ? [{ label: 'Start Level 2', onClick: () => onStartLevel(2), secondary: true }]
            : []),
        ]);
        break;
      case GAME_STATES.PAUSED:
        setOverlay('Paused', 'Simulation is paused.', [
          { label: 'Resume', onClick: onResume },
          { label: 'Main Menu', onClick: onMenu, secondary: true },
        ]);
        break;
      case GAME_STATES.LEVEL_COMPLETE:
        setOverlay(
          `Level ${state.currentLevel} Complete`,
          `Score: ${state.score}`,
          [
            { label: 'Next Level', onClick: () => onStartLevel(state.currentLevel + 1) },
            { label: 'Main Menu', onClick: onMenu, secondary: true },
          ]
        );
        break;
      case GAME_STATES.GAME_OVER:
        setOverlay('Game Over', state.lastReason || 'Network incident occurred.', [
          { label: 'Retry Level', onClick: onRestart },
          { label: 'Main Menu', onClick: onMenu, secondary: true },
        ]);
        break;
      case GAME_STATES.VICTORY:
        setOverlay('Victory!', `All levels cleared. Final Score: ${state.score}`, [
          { label: 'Play Again', onClick: () => onStartLevel(1) },
          { label: 'Main Menu', onClick: onMenu, secondary: true },
        ]);
        break;
      case GAME_STATES.PLAYING:
      default:
        hideOverlay();
        break;
    }
  }

  return {
    updateHud,
    syncState,
  };
}

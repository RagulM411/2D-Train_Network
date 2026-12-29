import { GAME_CONFIG } from '../config/gameConfig.js';
import { GAME_STATES } from '../engine/gameState.js';

/**
 * Interface system: synchronizes HUD elements and state-driven navigation overlays.
 */
export function createInterfaceSystem({
  onStartLevel,
  onLevelSelect,
  onHowToPlay,
  onToggleSound,
  onResume,
  onRestart,
  onMenu,
}) {
  const elLevel = document.getElementById('hud-level');
  const elDeliveries = document.getElementById('hud-deliveries');
  const elScore = document.getElementById('hud-score');
  const elTime = document.getElementById('hud-time');
  const elDestinations = document.getElementById('hud-destinations');
  const elCollisions = document.getElementById('hud-collisions');
  const elPanelMission = document.getElementById('panel-mission');
  const elPanelNetwork = document.getElementById('panel-network');
  const elPanelAlerts = document.getElementById('panel-alerts');
  const elIncomingList = document.getElementById('incoming-list');
  const btnMute = document.getElementById('btn-mute');
  const overlay = document.getElementById('ui-overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlaySubtitle = document.getElementById('overlay-subtitle');
  const overlayActions = document.getElementById('overlay-actions');

  function formatTime(totalSec) {
    const mins = Math.floor(totalSec / 60);
    const secs = Math.floor(totalSec % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function updateHud(state, activeTrainCount = 0) {
    const levelCfg = GAME_CONFIG.levels[state.currentLevel] || GAME_CONFIG.levels[1];
    elLevel.textContent = String(state.currentLevel);
    elDeliveries.textContent = `${state.deliveries} / ${state.targetDeliveries}`;
    elScore.textContent = String(state.score);
    if (elTime) elTime.textContent = formatTime(state.remainingTimeSec ?? 0);
    if (elDestinations) elDestinations.textContent = String(levelCfg.destinations.length);
    if (elCollisions) elCollisions.textContent = String(state.collisions || 0);
    if (elPanelMission) {
      elPanelMission.textContent = `Level ${levelCfg.id} (${levelCfg.name}): Deliver ${levelCfg.targetDeliveries} trains.`;
    }
    if (elPanelNetwork) {
      const status = activeTrainCount >= levelCfg.maxConcurrentTrains ? 'HIGH TRAFFIC' : 'NOMINAL';
      elPanelNetwork.textContent = `${status} — ${activeTrainCount} active train(s)`;
    }
    if (elPanelAlerts) {
      elPanelAlerts.textContent = state.alertMessage || 'All tracks clear.';
    }
    if (btnMute) {
      btnMute.textContent = state.muted ? 'Sound: Off' : 'Sound: On';
    }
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
      if (btnCfg.disabled) btn.disabled = true;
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
        setOverlay('G0084 — 2D-Train Network', 'Railway Dispatch & Routing Simulation', [
          { label: 'PLAY', onClick: () => onStartLevel(state.currentLevel || 1) },
          { label: 'LEVEL SELECT', onClick: onLevelSelect, secondary: true },
          { label: 'HOW TO PLAY', onClick: onHowToPlay, secondary: true },
          {
            label: state.muted ? 'SOUND: OFF' : 'SOUND: ON',
            onClick: onToggleSound,
            secondary: true,
          },
        ]);
        break;

      case GAME_STATES.LEVEL_SELECT: {
        const l1 = GAME_CONFIG.levels[1];
        const l2 = GAME_CONFIG.levels[2];
        const l2Unlocked = state.unlockedLevel >= 2;
        setOverlay('Level Select', 'Choose a dispatch sector:', [
          { label: `Level 1: ${l1.name}`, onClick: () => onStartLevel(1) },
          {
            label: l2Unlocked ? `Level 2: ${l2.name}` : `Level 2: ${l2.name} (Locked)`,
            onClick: () => onStartLevel(2),
            secondary: !l2Unlocked,
            disabled: !l2Unlocked,
          },
          { label: 'Back to Menu', onClick: onMenu, secondary: true },
        ]);
        break;
      }

      case GAME_STATES.HOW_TO_PLAY:
        setOverlay(
          'How To Play',
          'Click junctions to switch tracks. Route each train to its matching station (NORTHGATE, CENTRAL, or HARBOUR) and prevent collisions.',
          [{ label: 'Back to Menu', onClick: onMenu }]
        );
        break;

      case GAME_STATES.PAUSED:
        setOverlay('Paused', 'Simulation is paused.', [
          { label: 'Resume', onClick: onResume },
          { label: 'Restart Level', onClick: onRestart, secondary: true },
          { label: 'Return to Menu', onClick: onMenu, secondary: true },
        ]);
        break;

      case GAME_STATES.LEVEL_COMPLETE:
        setOverlay(
          `YOU WIN — Level ${state.currentLevel} Complete`,
          `Score: ${state.score} | Deliveries: ${state.deliveries}/${state.targetDeliveries}`,
          [
            { label: 'Next Level', onClick: () => onStartLevel(state.currentLevel + 1) },
            { label: 'Return to Menu', onClick: onMenu, secondary: true },
          ]
        );
        break;

      case GAME_STATES.GAME_OVER:
        setOverlay(
          'YOU LOSE — Mission Failed',
          `${state.lastReason || 'Network incident occurred.'} Score: ${state.score}`,
          [
            { label: 'Retry Level', onClick: onRestart },
            { label: 'Return to Menu', onClick: onMenu, secondary: true },
          ]
        );
        break;

      case GAME_STATES.VICTORY:
        setOverlay(
          'YOU WIN — All Missions Complete!',
          `Final Score: ${state.score} | Total Collisions: ${state.collisions}`,
          [
            { label: 'Play Again', onClick: () => onStartLevel(1) },
            { label: 'Return to Menu', onClick: onMenu, secondary: true },
          ]
        );
        break;

      case GAME_STATES.PLAYING:
      default:
        hideOverlay();
        break;
    }
  }

  return {
    updateHud,
    updateIncoming(upcoming = [], colors = {}) {
      if (!elIncomingList) return;
      elIncomingList.innerHTML = '';
      if (!upcoming.length) {
        elIncomingList.textContent = '—';
        return;
      }
      for (const item of upcoming) {
        const chip = document.createElement('span');
        chip.className = 'incoming-chip';
        const dot = document.createElement('span');
        dot.className = 'incoming-dot';
        dot.style.backgroundColor = colors[item.destinationId] || '#38bdf8';
        const etaSec = (item.etaMs / 1000).toFixed(1);
        chip.appendChild(dot);
        chip.appendChild(
          document.createTextNode(`${item.id} → ${item.destinationId} (${item.portalId}) ${etaSec}s`)
        );
        elIncomingList.appendChild(chip);
      }
    },
    syncState,
  };
}

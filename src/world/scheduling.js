/**
 * Train scheduling system: controls spawn intervals and concurrent train limits.
 */
export function createSchedulingSystem() {
  let elapsedMs = 0;

  function reset() {
    elapsedMs = 0;
  }

  function update(dt, { levelConfig, activeTrainCount, onSpawn }) {
    if (activeTrainCount >= levelConfig.maxConcurrentTrains) return;

    elapsedMs += dt * 1000;
    if (elapsedMs >= levelConfig.spawnIntervalMs) {
      elapsedMs = 0;
      onSpawn?.();
    }
  }

  return {
    reset,
    update,
  };
}

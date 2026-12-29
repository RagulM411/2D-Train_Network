/**
 * Configurable train scheduling system with an upcoming queue,
 * unique train identities, and overlap-safe spawning.
 */
export function createSchedulingSystem() {
  let queue = [];
  let nextTrainNum = 1;

  function createEntry(levelConfig, portals, geometry, etaMs) {
    const portal = portals[Math.floor(Math.random() * portals.length)];
    const destinationId =
      levelConfig.destinations[
        Math.floor(Math.random() * levelConfig.destinations.length)
      ];
    const seg = geometry?.getSegmentById(portal.segmentId);

    return {
      id: `T${nextTrainNum++}`,
      portalId: portal.id,
      segmentId: portal.segmentId,
      destinationId,
      startPos: seg ? { ...seg.start } : { x: 0, y: 0 },
      etaMs,
    };
  }

  function reset(levelConfig, portals = [], geometry = null) {
    queue = [];
    nextTrainNum = 1;
    if (!levelConfig || !portals.length) return;

    for (let i = 0; i < 3; i++) {
      queue.push(
        createEntry(levelConfig, portals, geometry, levelConfig.spawnIntervalMs * (i + 1))
      );
    }
  }

  function isPortalClear(entry, activeTrains, minClearance = 64) {
    return !activeTrains.some(
      (t) => Math.hypot(t.x - entry.startPos.x, t.y - entry.startPos.y) < minClearance
    );
  }

  function update(dt, { levelConfig, portals, geometry, activeTrains, onSpawn }) {
    if (!queue.length || !portals.length) return;

    const deltaMs = dt * 1000;
    for (const item of queue) {
      item.etaMs = Math.max(0, item.etaMs - deltaMs);
    }

    const next = queue[0];
    if (
      next.etaMs <= 0 &&
      activeTrains.length < levelConfig.maxConcurrentTrains &&
      isPortalClear(next, activeTrains)
    ) {
      queue.shift();
      onSpawn?.(next);

      const lastEta = queue.length ? queue[queue.length - 1].etaMs : 0;
      queue.push(
        createEntry(
          levelConfig,
          portals,
          geometry,
          Math.max(levelConfig.spawnIntervalMs, lastEta + levelConfig.spawnIntervalMs)
        )
      );
    }
  }

  return {
    reset,
    update,
    getUpcoming: () => queue,
  };
}

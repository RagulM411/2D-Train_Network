/**
 * Collision & traffic management:
 * - Genuine collision detection using train dimensions & overlap
 * - Safe-spacing / congestion detection ahead in the train's direction
 */
export function createCollisionSystem({
  trainHalfLength = 15,
  trainHalfWidth = 9,
  safeSpacing = 54,
} = {}) {
  function isOverlapping(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    // Quick broad-phase
    if (dist > trainHalfLength * 2 + 4) return false;
    // Physical overlap threshold accounting for train dimensions
    return dist < trainHalfLength + trainHalfWidth;
  }

  function detectCollisions(trains) {
    const collisions = [];
    for (let i = 0; i < trains.length; i++) {
      for (let j = i + 1; j < trains.length; j++) {
        const a = trains[i];
        const b = trains[j];
        if (isOverlapping(a, b)) {
          collisions.push({ trainA: a, trainB: b });
        }
      }
    }
    return collisions;
  }

  function isCongestedAhead(train, allTrains) {
    const dirX = Math.cos(train.angle);
    const dirY = Math.sin(train.angle);

    return allTrains.some((other) => {
      if (other.id === train.id) return false;
      const dx = other.x - train.x;
      const dy = other.y - train.y;
      const dist = Math.hypot(dx, dy);
      if (dist > safeSpacing || dist < 1) return false;

      // Only hold if the other train is ahead in our direction of travel
      const forwardDot = (dx * dirX + dy * dirY) / dist;
      return forwardDot > 0.7 && other.segmentId === train.segmentId;
    });
  }

  return {
    detectCollisions,
    isCongestedAhead,
  };
}

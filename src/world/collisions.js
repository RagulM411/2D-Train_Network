/**
 * Collision detection between active trains.
 */
export function createCollisionSystem({ collisionRadius = 20 } = {}) {
  function detectCollisions(trains) {
    const collisions = [];
    for (let i = 0; i < trains.length; i++) {
      for (let j = i + 1; j < trains.length; j++) {
        const a = trains[i];
        const b = trains[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < collisionRadius) {
          collisions.push({ trainA: a, trainB: b, distance: dist });
        }
      }
    }
    return collisions;
  }

  return { detectCollisions };
}

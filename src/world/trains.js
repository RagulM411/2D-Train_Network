/**
 * Train entity manager: spawning, movement, and Canvas 2D rendering.
 */
export function createTrainSystem({ geometry, routing }) {
  let trains = [];
  let nextId = 1;

  function clear() {
    trains = [];
    nextId = 1;
  }

  function spawnTrain({ segmentId, destinationId, speed, color }) {
    trains.push({
      id: `T-${nextId++}`,
      segmentId,
      destinationId,
      speed,
      color: color || '#e2e8f0',
      progress: 0,
      state: 'MOVING',
      x: 0,
      y: 0,
    });
  }

  function update(dt, { onArrival }) {
    const remaining = [];

    for (const train of trains) {
      if (train.state !== 'MOVING') {
        remaining.push(train);
        continue;
      }

      const segment = geometry.getSegmentById(train.segmentId);
      if (!segment) continue;

      const dx = segment.end.x - segment.start.x;
      const dy = segment.end.y - segment.start.y;
      const length = Math.hypot(dx, dy) || 1;

      train.progress += (train.speed * dt) / length;

      if (train.progress >= 1) {
        if (segment.stationId) {
          const result = routing.evaluateArrival(train, segment.stationId);
          onArrival?.(train, result);
          continue;
        }

        const nextSegId = routing.resolveNextSegment(segment);
        if (nextSegId) {
          train.segmentId = nextSegId;
          train.progress = 0;
        } else {
          continue;
        }
      }

      const activeSeg = geometry.getSegmentById(train.segmentId);
      if (activeSeg) {
        const pos = geometry.getPointOnSegment(activeSeg, train.progress);
        train.x = pos.x;
        train.y = pos.y;
      }

      remaining.push(train);
    }

    trains = remaining;
  }

  function render(ctx) {
    ctx.save();
    for (const train of trains) {
      ctx.fillStyle = train.color;
      ctx.fillRect(train.x - 12, train.y - 8, 24, 16);
      ctx.fillStyle = '#081018';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(train.destinationId, train.x, train.y);
    }
    ctx.restore();
  }

  return {
    clear,
    spawnTrain,
    update,
    render,
    getTrains: () => trains,
  };
}

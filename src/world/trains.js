import { THEME } from '../config/theme.js';

/**
 * Train entity manager: spawning, movement, and distinctive Canvas 2D rendering.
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
      color: color || THEME.station.colors[destinationId] || THEME.train.body,
      progress: 0,
      state: 'MOVING',
      x: 0,
      y: 0,
      angle: 0,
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
        train.angle = Math.atan2(
          activeSeg.end.y - activeSeg.start.y,
          activeSeg.end.x - activeSeg.start.x
        );
      }

      remaining.push(train);
    }

    trains = remaining;
  }

  function render(ctx) {
    ctx.save();
    for (const train of trains) {
      ctx.save();
      ctx.translate(train.x, train.y);
      ctx.rotate(train.angle);

      // Headlight beam
      ctx.fillStyle = THEME.train.headlight;
      ctx.beginPath();
      ctx.moveTo(14, -4);
      ctx.lineTo(36, -11);
      ctx.lineTo(36, 11);
      ctx.lineTo(14, 4);
      ctx.closePath();
      ctx.fill();

      // Locomotive chassis
      ctx.fillStyle = train.color;
      ctx.strokeStyle = THEME.train.border;
      ctx.lineWidth = 2;
      ctx.fillRect(-15, -9, 30, 18);
      ctx.strokeRect(-15, -9, 30, 18);

      // Cab windshield
      ctx.fillStyle = THEME.train.cab;
      ctx.fillRect(5, -6, 6, 12);

      ctx.restore();

      // Upright destination badge
      ctx.fillStyle = THEME.train.border;
      ctx.font = `700 10px ${THEME.typography.mono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(train.destinationId, train.x - 3, train.y);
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

import { THEME } from '../config/theme.js';

/**
 * Train entity manager: spawning, continuous geometry-locked movement,
 * unique identities, and direction-aware Canvas 2D rendering.
 */
export function createTrainSystem({ geometry, routing }) {
  let trains = [];
  let nextId = 1;

  function clear() {
    trains = [];
    nextId = 1;
  }

  function syncTransform(train, segment) {
    const pos = geometry.getPointOnSegment(segment, train.progress);
    train.x = pos.x;
    train.y = pos.y;
    train.angle = geometry.getTangentOnSegment(segment, train.progress);
  }

  function spawnTrain({ segmentId, destinationId, speed, color }) {
    const segment = geometry.getSegmentById(segmentId);
    if (!segment) return;

    const train = {
      id: `T${nextId++}`,
      segmentId,
      destinationId,
      speed,
      color: color || THEME.station.colors[destinationId] || THEME.train.body,
      progress: 0,
      state: 'MOVING',
      x: 0,
      y: 0,
      angle: 0,
    };
    syncTransform(train, segment);
    trains.push(train);
  }

  function update(dt, { onArrival }) {
    const remaining = [];

    for (const train of trains) {
      if (train.state !== 'MOVING') {
        remaining.push(train);
        continue;
      }

      let segment = geometry.getSegmentById(train.segmentId);
      if (!segment) continue;

      let distanceToTravel = train.speed * dt;
      let arrived = false;

      while (distanceToTravel > 0) {
        const segLen = geometry.getSegmentLength(segment);
        const remainingOnSeg = (1 - train.progress) * segLen;

        if (distanceToTravel < remainingOnSeg) {
          train.progress += distanceToTravel / segLen;
          distanceToTravel = 0;
        } else {
          distanceToTravel -= remainingOnSeg;

          if (segment.stationId) {
            const result = routing.evaluateArrival(train, segment.stationId);
            onArrival?.(train, result);
            arrived = true;
            break;
          }

          const nextSegId = routing.resolveNextSegment(segment);
          const nextSeg = nextSegId ? geometry.getSegmentById(nextSegId) : null;
          if (!nextSeg) {
            arrived = true;
            break;
          }

          segment = nextSeg;
          train.segmentId = nextSeg.id;
          train.progress = 0;
        }
      }

      if (arrived) continue;

      syncTransform(train, segment);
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
      ctx.moveTo(16, -4);
      ctx.lineTo(38, -11);
      ctx.lineTo(38, 11);
      ctx.lineTo(16, 4);
      ctx.closePath();
      ctx.fill();

      // Rear car / tender
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = THEME.train.border;
      ctx.lineWidth = 1.5;
      ctx.fillRect(-28, -7, 11, 14);
      ctx.strokeRect(-28, -7, 11, 14);

      // Coupler
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-17, -2, 3, 4);

      // Locomotive chassis
      ctx.fillStyle = train.color;
      ctx.strokeStyle = THEME.train.border;
      ctx.lineWidth = 2;
      ctx.fillRect(-14, -9, 30, 18);
      ctx.strokeRect(-14, -9, 30, 18);

      // Cab windshield
      ctx.fillStyle = THEME.train.cab;
      ctx.fillRect(6, -6, 6, 12);

      ctx.restore();

      // Upright destination badge on locomotive
      ctx.fillStyle = THEME.train.border;
      ctx.font = `700 10px ${THEME.typography.mono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(train.destinationId[0], train.x - 2, train.y);

      // Unique train ID tag above locomotive
      ctx.fillStyle = '#94a3b8';
      ctx.font = `600 9px ${THEME.typography.mono}`;
      ctx.fillText(train.id, train.x, train.y - 16);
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

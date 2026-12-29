import { THEME } from '../config/theme.js';

function lerpAngle(current, target, factor) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(1, factor);
}

/**
 * Train movement engine: path-based distance calculation, acceleration/deceleration,
 * smooth directional transitions, and station arrival/stopping.
 */
export function createTrainSystem({ geometry, routing }) {
  let trains = [];
  let nextId = 1;

  function clear() {
    trains = [];
    nextId = 1;
  }

  function syncTransform(train, segment, dt = 0, immediate = false) {
    const pos = geometry.getPointOnSegment(segment, train.progress);
    const targetAngle = geometry.getTangentOnSegment(segment, train.progress);
    train.x = pos.x;
    train.y = pos.y;
    train.angle = immediate
      ? targetAngle
      : lerpAngle(train.angle, targetAngle, dt * 12);
  }

  function spawnTrain({
    segmentId,
    destinationId,
    speed,
    acceleration = 140,
    deceleration = 200,
    color,
  }) {
    const segment = geometry.getSegmentById(segmentId);
    if (!segment) return;

    const train = {
      id: `T${nextId++}`,
      segmentId,
      destinationId,
      speed: 0,
      targetSpeed: speed,
      acceleration,
      deceleration,
      color: color || THEME.station.colors[destinationId] || THEME.train.body,
      progress: 0,
      state: 'MOVING',
      dwellTimer: 0,
      x: 0,
      y: 0,
      angle: 0,
    };
    syncTransform(train, segment, 0, true);
    trains.push(train);
  }

  function update(dt, { onArrival, shouldHold, speedMultiplier = 1, emergencyStop = false } = {}) {
    const remaining = [];

    for (const train of trains) {
      let segment = geometry.getSegmentById(train.segmentId);
      if (!segment) continue;

      if (train.state === 'STOPPED') {
        train.dwellTimer -= dt;
        if (train.dwellTimer <= 0) {
          const result = routing.evaluateArrival(train, segment.stationId);
          onArrival?.(train, result);
          continue;
        }
        remaining.push(train);
        continue;
      }

      // Smooth acceleration, emergency stop, congestion braking, or station-approach deceleration
      const effectiveTarget = train.targetSpeed * speedMultiplier;
      const congested = shouldHold ? shouldHold(train, trains) : false;
      const approachingStation = Boolean(segment.stationId) && train.progress > 0.65;

      if (emergencyStop) {
        train.speed = Math.max(0, train.speed - train.deceleration * 3 * dt);
      } else if (congested) {
        train.speed = Math.max(0, train.speed - train.deceleration * 1.5 * dt);
      } else if (approachingStation) {
        train.speed = Math.max(25, train.speed - train.deceleration * dt);
      } else if (train.speed < effectiveTarget) {
        train.speed = Math.min(effectiveTarget, train.speed + train.acceleration * dt);
      } else if (train.speed > effectiveTarget) {
        train.speed = Math.max(effectiveTarget, train.speed - train.deceleration * dt);
      }

      let distanceToTravel = train.speed * dt;
      let completed = false;

      while (distanceToTravel > 0) {
        const segLen = geometry.getSegmentLength(segment);
        const remainingOnSeg = (1 - train.progress) * segLen;

        if (distanceToTravel < remainingOnSeg) {
          train.progress += distanceToTravel / segLen;
          distanceToTravel = 0;
        } else {
          distanceToTravel -= remainingOnSeg;

          if (segment.stationId) {
            train.progress = 1;
            train.speed = 0;
            train.state = 'STOPPED';
            train.dwellTimer = 0.35;
            syncTransform(train, segment, dt);
            completed = true;
            break;
          }

          const nextSegId = routing.resolveNextSegment(segment);
          const nextSeg = nextSegId ? geometry.getSegmentById(nextSegId) : null;
          if (!nextSeg) {
            completed = true;
            break;
          }

          segment = nextSeg;
          train.segmentId = nextSeg.id;
          train.progress = 0;
        }
      }

      if (train.state === 'STOPPED') {
        remaining.push(train);
        continue;
      }
      if (completed) continue;

      syncTransform(train, segment, dt);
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

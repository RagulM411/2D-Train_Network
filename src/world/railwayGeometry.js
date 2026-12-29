import { THEME } from '../config/theme.js';

/**
 * Realistic 2.5D railway environment: grass terrain, water/bridge, trees,
 * warehouses, dual-rail tracks with sleepers/ballast, and detailed stations.
 */
export function createRailwayGeometry() {
  let segments = [];
  let stations = [];
  let entryPortals = [];
  let intersections = [];
  let arrivalEffects = [];

  function loadNetwork(networkData) {
    segments = networkData.segments || [];
    stations = networkData.stations || [];
    entryPortals = networkData.entryPortals || [];
    intersections = networkData.intersections || [];
  }

  function getSegmentById(id) {
    return segments.find((seg) => seg.id === id) || null;
  }

  function getStationById(id) {
    return stations.find((st) => st.id === id) || null;
  }

  function findStationAt(x, y, hitRadius = 48) {
    return stations.find((st) => Math.hypot(st.x - x, st.y - y) <= hitRadius) || null;
  }

  function getPointOnSegment(segment, progress) {
    const t = Math.max(0, Math.min(1, progress));
    if (segment.control) {
      const inv = 1 - t;
      return {
        x: inv * inv * segment.start.x + 2 * inv * t * segment.control.x + t * t * segment.end.x,
        y: inv * inv * segment.start.y + 2 * inv * t * segment.control.y + t * t * segment.end.y,
      };
    }
    return {
      x: segment.start.x + (segment.end.x - segment.start.x) * t,
      y: segment.start.y + (segment.end.y - segment.start.y) * t,
    };
  }

  function getTangentOnSegment(segment, progress) {
    const t = Math.max(0, Math.min(1, progress));
    if (segment.control) {
      const inv = 1 - t;
      const dx =
        2 * inv * (segment.control.x - segment.start.x) +
        2 * t * (segment.end.x - segment.control.x);
      const dy =
        2 * inv * (segment.control.y - segment.start.y) +
        2 * t * (segment.end.y - segment.control.y);
      return Math.atan2(dy, dx);
    }
    return Math.atan2(segment.end.y - segment.start.y, segment.end.x - segment.start.x);
  }

  function getSegmentLength(segment) {
    if (!segment.control) {
      return Math.hypot(segment.end.x - segment.start.x, segment.end.y - segment.start.y) || 1;
    }
    let length = 0;
    let prev = segment.start;
    const steps = 16;
    for (let i = 1; i <= steps; i++) {
      const pt = getPointOnSegment(segment, i / steps);
      length += Math.hypot(pt.x - prev.x, pt.y - prev.y);
      prev = pt;
    }
    return length || 1;
  }

  function validateNetwork(junctionList = []) {
    const errors = [];
    const segIds = new Set(segments.map((s) => s.id));
    const junctionIds = new Set(junctionList.map((j) => j.id));
    const stationIds = new Set(stations.map((st) => st.id));

    for (const portal of entryPortals) {
      if (!segIds.has(portal.segmentId)) {
        errors.push(`Entry portal ${portal.id} references missing segment ${portal.segmentId}`);
      }
    }

    for (const seg of segments) {
      if (seg.nextSegmentId && !segIds.has(seg.nextSegmentId)) {
        errors.push(`Segment ${seg.id} references missing nextSegmentId ${seg.nextSegmentId}`);
      }
      if (seg.nextJunctionId && !junctionIds.has(seg.nextJunctionId)) {
        errors.push(`Segment ${seg.id} references missing nextJunctionId ${seg.nextJunctionId}`);
      }
      if (seg.stationId && !stationIds.has(seg.stationId)) {
        errors.push(`Segment ${seg.id} references missing stationId ${seg.stationId}`);
      }
    }

    for (const j of junctionList) {
      for (const branchId of j.branches || []) {
        if (!segIds.has(branchId)) {
          errors.push(`Junction ${j.id} references missing branch ${branchId}`);
        }
      }
    }

    return { valid: errors.length === 0, errors };
  }

  function traceSegment(ctx, seg) {
    ctx.beginPath();
    ctx.moveTo(seg.start.x, seg.start.y);
    if (seg.control) {
      ctx.quadraticCurveTo(seg.control.x, seg.control.y, seg.end.x, seg.end.y);
    } else {
      ctx.lineTo(seg.end.x, seg.end.y);
    }
    ctx.stroke();
  }

  function renderEnvironment(ctx, width, height) {
    // Natural grass green terrain
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#182c1f');
    bgGrad.addColorStop(1, '#112016');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle operational grid overlay
    const step = 40;
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    for (let x = 0; x <= width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // River / water body
    ctx.fillStyle = '#0f293a';
    ctx.beginPath();
    ctx.moveTo(310, 0);
    ctx.quadraticCurveTo(360, 260, 290, 480);
    ctx.quadraticCurveTo(250, 620, 320, height);
    ctx.lineTo(375, height);
    ctx.quadraticCurveTo(305, 620, 345, 480);
    ctx.quadraticCurveTo(415, 260, 365, 0);
    ctx.closePath();
    ctx.fill();

    // Roadway with dashed center line
    ctx.fillStyle = '#2b303a';
    ctx.fillRect(620, 0, 34, height);
    ctx.strokeStyle = '#94a3b8';
    ctx.setLineDash([10, 10]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(637, 0);
    ctx.lineTo(637, height);
    ctx.stroke();
    ctx.setLineDash([]);

    // Industrial warehouse & maintenance shed
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(148, 128, 110, 64);
    ctx.fillStyle = '#3b4252';
    ctx.fillRect(140, 120, 110, 64);
    ctx.fillStyle = '#4c566a';
    ctx.fillRect(146, 126, 98, 20);

    // Landscaped trees with shadows
    const trees = [
      [120, 580], [175, 610], [230, 570], [490, 110], [540, 90],
      [740, 620], [800, 640], [960, 95], [1020, 640],
    ];
    for (const [tx, ty] of trees) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.arc(tx + 4, ty + 5, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#264d33';
      ctx.beginPath();
      ctx.arc(tx, ty, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#346945';
      ctx.beginPath();
      ctx.arc(tx - 3, ty - 3, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function renderSleepers(ctx, seg) {
    const len = getSegmentLength(seg);
    const spacing = 14;
    const count = Math.floor(len / spacing);

    ctx.strokeStyle = '#3a2e25';
    ctx.lineWidth = 4;
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const pt = getPointOnSegment(seg, t);
      const angle = getTangentOnSegment(seg, t) + Math.PI / 2;
      const nx = Math.cos(angle) * 9;
      const ny = Math.sin(angle) * 9;

      ctx.beginPath();
      ctx.moveTo(pt.x - nx, pt.y - ny);
      ctx.lineTo(pt.x + nx, pt.y + ny);
      ctx.stroke();
    }
  }

  function renderParallelRails(ctx, seg, offset, color, width) {
    const steps = seg.control ? 24 : 1;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const pt = getPointOnSegment(seg, t);
      const normalAngle = getTangentOnSegment(seg, t) + Math.PI / 2;
      const px = pt.x + Math.cos(normalAngle) * offset;
      const py = pt.y + Math.sin(normalAngle) * offset;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  function render(ctx) {
    ctx.save();
    renderEnvironment(ctx, ctx.canvas.width, ctx.canvas.height);
    ctx.lineCap = 'round';

    // Gravel ballast foundation
    ctx.strokeStyle = '#262b33';
    ctx.lineWidth = 26;
    for (const seg of segments) traceSegment(ctx, seg);

    ctx.strokeStyle = '#353c47';
    ctx.lineWidth = 20;
    for (const seg of segments) traceSegment(ctx, seg);

    // Sleepers / ties
    for (const seg of segments) renderSleepers(ctx, seg);

    // Dual parallel steel rails
    for (const seg of segments) {
      renderParallelRails(ctx, seg, -5, '#64748b', 2.8);
      renderParallelRails(ctx, seg, 5, '#64748b', 2.8);
      renderParallelRails(ctx, seg, -5, '#cbd5e1', 1);
      renderParallelRails(ctx, seg, 5, '#cbd5e1', 1);
    }

    // Intersections
    for (const ix of intersections) {
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.strokeRect(ix.x - 11, ix.y - 11, 22, 22);
    }

    // Detailed static railway stations
    for (const st of stations) {
      const color = st.color || THEME.station.colors[st.id] || '#38bdf8';

      // Platform shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.fillRect(st.x - 42, st.y - 24, 92, 54);

      // Concrete platform
      ctx.fillStyle = '#475569';
      ctx.fillRect(st.x - 46, st.y - 28, 92, 54);

      // Safety yellow platform edge
      ctx.fillStyle = '#facc15';
      ctx.fillRect(st.x - 46, st.y - 28, 92, 3);

      // Platform canopy / roof
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.fillRect(st.x - 32, st.y - 18, 64, 34);
      ctx.strokeRect(st.x - 32, st.y - 18, 64, 34);

      // Station symbol (Triangle=NORTHGATE, Circle=CENTRAL, Square=HARBOUR)
      ctx.fillStyle = color;
      ctx.beginPath();
      if (st.id === 'NORTHGATE') {
        ctx.moveTo(st.x, st.y - 11);
        ctx.lineTo(st.x + 11, st.y + 8);
        ctx.lineTo(st.x - 11, st.y + 8);
        ctx.closePath();
      } else if (st.id === 'CENTRAL') {
        ctx.arc(st.x, st.y - 1, 10, 0, Math.PI * 2);
      } else {
        ctx.rect(st.x - 10, st.y - 11, 20, 20);
      }
      ctx.fill();

      // Station nameboard
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(st.x - 46, st.y + 28, 92, 16);
      ctx.fillStyle = color;
      ctx.font = `700 10px ${THEME.typography.mono}`;
      ctx.fillText(st.id, st.x, st.y + 36);
    }

    // Station arrival feedback ripples
    arrivalEffects = arrivalEffects.filter((ef) => ef.life > 0);
    for (const ef of arrivalEffects) {
      ef.life = Math.max(0, ef.life - 0.04);
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, 28 + (1 - ef.life) * 28, 0, Math.PI * 2);
      ctx.strokeStyle = ef.correct
        ? `rgba(74, 222, 128, ${ef.life})`
        : `rgba(248, 113, 113, ${ef.life})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.restore();
  }

  function triggerArrivalEffect(stationId, correct) {
    const st = getStationById(stationId);
    if (st) {
      arrivalEffects.push({ x: st.x, y: st.y, correct, life: 1 });
    }
  }

  return {
    loadNetwork,
    triggerArrivalEffect,
    getSegmentById,
    getStationById,
    findStationAt,
    getPointOnSegment,
    getTangentOnSegment,
    getSegmentLength,
    validateNetwork,
    getSegments: () => segments,
    getStations: () => stations,
    getEntryPortals: () => entryPortals,
    render,
  };
}

import { THEME } from '../config/theme.js';

/**
 * Railway geometry: straight & curved (quadratic Bezier) tracks,
 * stations, intersections, and continuous network validation.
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

  function renderGrid(ctx, width, height) {
    const step = THEME.canvas.gridSize;
    ctx.fillStyle = THEME.canvas.bg;
    ctx.fillRect(0, 0, width, height);

    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += step) {
      ctx.strokeStyle = x % (step * 4) === 0 ? THEME.canvas.gridMajor : THEME.canvas.gridMinor;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += step) {
      ctx.strokeStyle = y % (step * 4) === 0 ? THEME.canvas.gridMajor : THEME.canvas.gridMinor;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  function renderSleepers(ctx, seg) {
    const len = getSegmentLength(seg);
    const spacing = 16;
    const count = Math.floor(len / spacing);

    ctx.strokeStyle = THEME.track.sleeper;
    ctx.lineWidth = 3;
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const pt = getPointOnSegment(seg, t);
      const angle = getTangentOnSegment(seg, t) + Math.PI / 2;
      const nx = Math.cos(angle) * 8;
      const ny = Math.sin(angle) * 8;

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
    renderGrid(ctx, ctx.canvas.width, ctx.canvas.height);
    ctx.lineCap = 'round';

    // Wide gravel ballast bed
    ctx.strokeStyle = '#131b26';
    ctx.lineWidth = 24;
    for (const seg of segments) traceSegment(ctx, seg);

    ctx.strokeStyle = THEME.track.ballast;
    ctx.lineWidth = 18;
    for (const seg of segments) traceSegment(ctx, seg);

    // Sleepers / ties
    for (const seg of segments) renderSleepers(ctx, seg);

    // Dual parallel steel rails
    for (const seg of segments) {
      renderParallelRails(ctx, seg, -5, '#64748b', 2.5);
      renderParallelRails(ctx, seg, 5, '#64748b', 2.5);
      renderParallelRails(ctx, seg, -5, '#cbd5e1', 1);
      renderParallelRails(ctx, seg, 5, '#cbd5e1', 1);
    }

    // Intersections
    for (const ix of intersections) {
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.strokeRect(ix.x - 10, ix.y - 10, 20, 20);
    }

    // Stations
    for (const st of stations) {
      const color = st.color || THEME.station.colors[st.id] || '#38bdf8';
      ctx.fillStyle = THEME.station.padBg;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.fillRect(st.x - 22, st.y - 22, 44, 44);
      ctx.strokeRect(st.x - 22, st.y - 22, 44, 44);

      ctx.fillStyle = color;
      ctx.fillRect(st.x - 14, st.y - 14, 28, 28);

      ctx.fillStyle = THEME.station.text;
      ctx.font = `700 14px ${THEME.typography.mono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.id[0], st.x, st.y);

      ctx.fillStyle = color;
      ctx.font = `700 11px ${THEME.typography.mono}`;
      ctx.fillText(st.id, st.x, st.y + 34);
    }

    // Station arrival feedback ripples
    arrivalEffects = arrivalEffects.filter((ef) => ef.life > 0);
    for (const ef of arrivalEffects) {
      ef.life = Math.max(0, ef.life - 0.04);
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, 24 + (1 - ef.life) * 26, 0, Math.PI * 2);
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

import { THEME } from '../config/theme.js';

/**
 * Railway geometry: operational grid, track sleepers/rails, stations, and Canvas 2D rendering.
 */
export function createRailwayGeometry() {
  let segments = [];
  let stations = [];
  let entryPortals = [];

  function loadNetwork(networkData) {
    segments = networkData.segments || [];
    stations = networkData.stations || [];
    entryPortals = networkData.entryPortals || [];
  }

  function getSegmentById(id) {
    return segments.find((seg) => seg.id === id) || null;
  }

  function getStationById(id) {
    return stations.find((st) => st.id === id) || null;
  }

  function getPointOnSegment(segment, progress) {
    const t = Math.max(0, Math.min(1, progress));
    return {
      x: segment.start.x + (segment.end.x - segment.start.x) * t,
      y: segment.start.y + (segment.end.y - segment.start.y) * t,
    };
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
    const dx = seg.end.x - seg.start.x;
    const dy = seg.end.y - seg.start.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const spacing = 16;
    const count = Math.floor(len / spacing);

    ctx.strokeStyle = THEME.track.sleeper;
    ctx.lineWidth = 3;
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const px = seg.start.x + dx * t;
      const py = seg.start.y + dy * t;
      ctx.beginPath();
      ctx.moveTo(px - nx * 8, py - ny * 8);
      ctx.lineTo(px + nx * 8, py + ny * 8);
      ctx.stroke();
    }
  }

  function render(ctx) {
    ctx.save();
    renderGrid(ctx, ctx.canvas.width, ctx.canvas.height);
    ctx.lineCap = 'round';

    // Ballast bed
    ctx.strokeStyle = THEME.track.ballast;
    ctx.lineWidth = 18;
    for (const seg of segments) {
      ctx.beginPath();
      ctx.moveTo(seg.start.x, seg.start.y);
      ctx.lineTo(seg.end.x, seg.end.y);
      ctx.stroke();
    }

    // Sleepers / ties
    for (const seg of segments) {
      renderSleepers(ctx, seg);
    }

    // Outer rail & inner highlight
    ctx.strokeStyle = THEME.track.rail;
    ctx.lineWidth = 5;
    for (const seg of segments) {
      ctx.beginPath();
      ctx.moveTo(seg.start.x, seg.start.y);
      ctx.lineTo(seg.end.x, seg.end.y);
      ctx.stroke();
    }

    ctx.strokeStyle = THEME.track.railHighlight;
    ctx.lineWidth = 1.5;
    for (const seg of segments) {
      ctx.beginPath();
      ctx.moveTo(seg.start.x, seg.start.y);
      ctx.lineTo(seg.end.x, seg.end.y);
      ctx.stroke();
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
      ctx.fillText(st.id, st.x, st.y);
    }

    ctx.restore();
  }

  return {
    loadNetwork,
    getSegmentById,
    getStationById,
    getPointOnSegment,
    getSegments: () => segments,
    getStations: () => stations,
    getEntryPortals: () => entryPortals,
    render,
  };
}

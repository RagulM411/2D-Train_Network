/**
 * Railway geometry: track segments, stations, and Canvas 2D rendering.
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

  function render(ctx) {
    ctx.save();
    ctx.lineCap = 'round';

    // Track bed
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 12;
    for (const seg of segments) {
      ctx.beginPath();
      ctx.moveTo(seg.start.x, seg.start.y);
      ctx.lineTo(seg.end.x, seg.end.y);
      ctx.stroke();
    }

    // Rails
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    for (const seg of segments) {
      ctx.beginPath();
      ctx.moveTo(seg.start.x, seg.start.y);
      ctx.lineTo(seg.end.x, seg.end.y);
      ctx.stroke();
    }

    // Stations
    for (const st of stations) {
      ctx.fillStyle = st.color || '#38bdf8';
      ctx.fillRect(st.x - 18, st.y - 18, 36, 36);
      ctx.fillStyle = '#081018';
      ctx.font = 'bold 14px system-ui, sans-serif';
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

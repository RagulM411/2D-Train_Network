import { THEME } from '../config/theme.js';

/**
 * Centralized junction & switch management with synchronized visible rings.
 */
export function createJunctionSystem() {
  let junctions = [];

  function loadJunctions(list = []) {
    junctions = list.map((j) => ({
      ...j,
      activeIndex: j.activeIndex ?? 0,
      occupied: false,
      radius: 18,
    }));
  }

  function getJunctionById(id) {
    return junctions.find((j) => j.id === id) || null;
  }

  function findJunctionAt(x, y, hitRadius = 24) {
    return (
      junctions.find((j) => Math.hypot(j.x - x, j.y - y) <= hitRadius) || null
    );
  }

  function toggleJunction(id, lockWhileOccupied = true) {
    const junction = getJunctionById(id);
    if (!junction) return false;
    if (lockWhileOccupied && junction.occupied) return false;
    if (!junction.branches || junction.branches.length < 2) return false;

    junction.activeIndex = (junction.activeIndex + 1) % junction.branches.length;
    return true;
  }

  function getActiveBranch(id) {
    const junction = getJunctionById(id);
    if (!junction || !junction.branches?.length) return null;
    return junction.branches[junction.activeIndex];
  }

  function getAvailableDirections(id) {
    const junction = getJunctionById(id);
    return junction ? [...(junction.branches || [])] : [];
  }

  function render(ctx, geometry) {
    ctx.save();
    for (const j of junctions) {
      const color = j.occupied ? THEME.junction.occupied : THEME.junction.idle;

      // Open outer ring so tracks, connections, and trains remain unobstructed
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(j.x, j.y, j.radius, 0, Math.PI * 2);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Active branch direction indicator tick on the ring
      const activeSegId = getActiveBranch(j.id);
      const activeSeg = geometry?.getSegmentById(activeSegId);
      if (activeSeg) {
        const angle = geometry.getTangentOnSegment(activeSeg, 0.05);
        const tx = j.x + Math.cos(angle) * j.radius;
        const ty = j.y + Math.sin(angle) * j.radius;
        ctx.beginPath();
        ctx.arc(tx, ty, 4, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
    }
    ctx.restore();
  }

  return {
    loadJunctions,
    getJunctionById,
    findJunctionAt,
    toggleJunction,
    getActiveBranch,
    getAvailableDirections,
    getJunctions: () => junctions,
    render,
  };
}

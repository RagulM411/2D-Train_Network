import { THEME } from '../config/theme.js';

/**
 * Junction & switch management with occupancy locking and lit indicators.
 */
export function createJunctionSystem() {
  let junctions = [];

  function loadJunctions(list = []) {
    junctions = list.map((j) => ({
      ...j,
      activeIndex: j.activeIndex ?? 0,
      occupied: false,
    }));
  }

  function getJunctionById(id) {
    return junctions.find((j) => j.id === id) || null;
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

  function render(ctx) {
    ctx.save();
    for (const j of junctions) {
      const color = j.occupied ? THEME.junction.occupied : THEME.junction.idle;

      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(j.x, j.y, 12, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = THEME.junction.ring;
      ctx.stroke();

      ctx.fillStyle = THEME.junction.ring;
      ctx.font = `700 10px ${THEME.typography.mono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(j.activeIndex + 1), j.x, j.y);
    }
    ctx.restore();
  }

  return {
    loadJunctions,
    getJunctionById,
    toggleJunction,
    getActiveBranch,
    getJunctions: () => junctions,
    render,
  };
}

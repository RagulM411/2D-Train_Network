/**
 * Junction & switch management with occupancy locking.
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
      ctx.beginPath();
      ctx.arc(j.x, j.y, 12, 0, Math.PI * 2);
      ctx.fillStyle = j.occupied ? '#f59e0b' : '#38bdf8';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();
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

import { THEME } from '../config/theme.js';

/**
 * Centralized junction & switch management with route highlighting
 * and synchronized indicator rings.
 */
export function createJunctionSystem() {
  let junctions = [];
  let selectedIndex = 0;

  function loadJunctions(list = []) {
    junctions = list.map((j) => ({
      ...j,
      activeIndex: j.activeIndex ?? 0,
      occupied: false,
      radius: 18,
      pulse: 0,
    }));
    selectedIndex = 0;
  }

  function getJunctionById(id) {
    return junctions.find((j) => j.id === id) || null;
  }

  function getSelectedJunction() {
    return junctions[selectedIndex] || null;
  }

  function cycleSelectedJunction() {
    if (!junctions.length) return null;
    selectedIndex = (selectedIndex + 1) % junctions.length;
    return junctions[selectedIndex];
  }

  function findJunctionAt(x, y, hitRadius = 42) {
    return (
      junctions.find((j) => Math.hypot(j.x - x, j.y - y) <= hitRadius) || null
    );
  }

  function toggleJunction(id, lockWhileOccupied = true) {
    const junction = getJunctionById(id);
    if (!junction) return { ok: false, reason: 'NOT_FOUND' };
    if (lockWhileOccupied && junction.occupied) {
      return { ok: false, reason: 'OCCUPIED' };
    }
    if (!junction.branches || junction.branches.length < 2) {
      return { ok: false, reason: 'NO_ALTERNATE_ROUTE' };
    }

    junction.activeIndex = (junction.activeIndex + 1) % junction.branches.length;
    junction.pulse = 1;
    selectedIndex = junctions.indexOf(junction);
    return { ok: true };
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

  function traceBranch(ctx, seg) {
    ctx.beginPath();
    ctx.moveTo(seg.start.x, seg.start.y);
    if (seg.control) {
      ctx.quadraticCurveTo(seg.control.x, seg.control.y, seg.end.x, seg.end.y);
    } else {
      ctx.lineTo(seg.end.x, seg.end.y);
    }
    ctx.stroke();
  }

  function render(ctx, geometry) {
    ctx.save();

    // Highlight available routes from each junction
    if (geometry) {
      for (const j of junctions) {
        const activeId = getActiveBranch(j.id);
        for (const branchId of j.branches || []) {
          const seg = geometry.getSegmentById(branchId);
          if (!seg) continue;
          const isActive = branchId === activeId;
          ctx.strokeStyle = isActive
            ? 'rgba(56, 189, 248, 0.55)'
            : 'rgba(148, 163, 184, 0.18)';
          ctx.lineWidth = isActive ? 7 : 3;
          traceBranch(ctx, seg);
        }
      }
    }

    // Render synchronized indicator rings
    junctions.forEach((j, idx) => {
      const color = j.occupied ? THEME.junction.occupied : THEME.junction.idle;
      const isSelected = idx === selectedIndex;

      ctx.shadowColor = color;
      ctx.shadowBlur = isSelected ? 14 : 6;
      ctx.beginPath();
      ctx.arc(j.x, j.y, j.radius, 0, Math.PI * 2);
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.shadowBlur = 0;

      if (j.pulse > 0) {
        j.pulse = Math.max(0, j.pulse - 0.05);
        ctx.beginPath();
        ctx.arc(j.x, j.y, j.radius + (1 - j.pulse) * 16, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(56, 189, 248, ${j.pulse * 0.7})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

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
    });

    ctx.restore();
  }

  return {
    loadJunctions,
    getJunctionById,
    getSelectedJunction,
    cycleSelectedJunction,
    findJunctionAt,
    toggleJunction,
    getActiveBranch,
    getAvailableDirections,
    getJunctions: () => junctions,
    render,
  };
}

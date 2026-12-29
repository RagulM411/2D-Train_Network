/**
 * Routing system: resolves next track segment and validates destination arrivals.
 */
export function createRoutingSystem({ geometry, junctions }) {
  function resolveNextSegment(currentSegment) {
    if (!currentSegment) return null;
    if (currentSegment.nextJunctionId) {
      return junctions.getActiveBranch(currentSegment.nextJunctionId);
    }
    return currentSegment.nextSegmentId || null;
  }

  function evaluateArrival(train, stationId) {
    if (!stationId) return { arrived: false, correct: false };
    return {
      arrived: true,
      correct: train.destinationId === stationId,
    };
  }

  function getDestinationStation(destinationId) {
    return geometry.getStationById(destinationId);
  }

  return {
    resolveNextSegment,
    evaluateArrival,
    getDestinationStation,
  };
}

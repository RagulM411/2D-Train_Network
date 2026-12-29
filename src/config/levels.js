/**
 * Complete connected railway networks for Level 1 and Level 2.
 * Supports straight segments, curved (quadratic Bezier) segments,
 * stations, intersections, and turning junctions.
 */
export const LEVEL_NETWORKS = {
  1: {
    entryPortals: [{ id: 'P1', segmentId: 'L1_S1' }],
    stations: [
      { id: 'NORTHGATE', x: 1120, y: 180, color: '#38bdf8' },
      { id: 'CENTRAL', x: 1120, y: 380, color: '#facc15' },
      { id: 'HARBOUR', x: 1120, y: 560, color: '#a855f7' },
    ],
    junctions: [
      { id: 'J1', x: 460, y: 360, branches: ['L1_C1', 'L1_C2'], activeIndex: 0 },
      { id: 'J2', x: 780, y: 420, branches: ['L1_S3', 'L1_C3'], activeIndex: 0 },
    ],
    intersections: [],
    segments: [
      {
        id: 'L1_S1',
        start: { x: 80, y: 360 },
        end: { x: 460, y: 360 },
        nextJunctionId: 'J1',
      },
      {
        id: 'L1_C1',
        start: { x: 460, y: 360 },
        control: { x: 620, y: 180 },
        end: { x: 820, y: 180 },
        nextSegmentId: 'L1_S2',
      },
      {
        id: 'L1_S2',
        start: { x: 820, y: 180 },
        end: { x: 1120, y: 180 },
        stationId: 'NORTHGATE',
      },
      {
        id: 'L1_C2',
        start: { x: 460, y: 360 },
        control: { x: 600, y: 420 },
        end: { x: 780, y: 420 },
        nextJunctionId: 'J2',
      },
      {
        id: 'L1_S3',
        start: { x: 780, y: 420 },
        end: { x: 1120, y: 380 },
        stationId: 'CENTRAL',
      },
      {
        id: 'L1_C3',
        start: { x: 780, y: 420 },
        control: { x: 920, y: 560 },
        end: { x: 1120, y: 560 },
        stationId: 'HARBOUR',
      },
    ],
  },

  2: {
    entryPortals: [
      { id: 'P1', segmentId: 'L2_S1' },
      { id: 'P2', segmentId: 'L2_S4' },
    ],
    stations: [
      { id: 'NORTHGATE', x: 1140, y: 160, color: '#38bdf8' },
      { id: 'CENTRAL', x: 1140, y: 360, color: '#facc15' },
      { id: 'HARBOUR', x: 1140, y: 560, color: '#a855f7' },
    ],
    junctions: [
      { id: 'J1', x: 400, y: 260, branches: ['L2_C1', 'L2_C2'], activeIndex: 0 },
      { id: 'J2', x: 760, y: 360, branches: ['L2_S3', 'L2_C3'], activeIndex: 0 },
    ],
    intersections: [{ id: 'X1', x: 600, y: 360 }],
    segments: [
      // Upper entry
      {
        id: 'L2_S1',
        start: { x: 80, y: 260 },
        end: { x: 400, y: 260 },
        nextJunctionId: 'J1',
      },
      {
        id: 'L2_C1',
        start: { x: 400, y: 260 },
        control: { x: 560, y: 160 },
        end: { x: 760, y: 160 },
        nextSegmentId: 'L2_S2',
      },
      {
        id: 'L2_S2',
        start: { x: 760, y: 160 },
        end: { x: 1140, y: 160 },
        stationId: 'NORTHGATE',
      },
      {
        id: 'L2_C2',
        start: { x: 400, y: 260 },
        control: { x: 520, y: 360 },
        end: { x: 760, y: 360 },
        nextJunctionId: 'J2',
      },
      // Lower entry crossing through intersection X1 (600, 360)
      {
        id: 'L2_S4',
        start: { x: 80, y: 460 },
        end: { x: 440, y: 460 },
        nextSegmentId: 'L2_C4',
      },
      {
        id: 'L2_C4',
        start: { x: 440, y: 460 },
        control: { x: 540, y: 420 },
        end: { x: 760, y: 360 },
        nextJunctionId: 'J2',
      },
      // Branches from J2
      {
        id: 'L2_S3',
        start: { x: 760, y: 360 },
        end: { x: 1140, y: 360 },
        stationId: 'CENTRAL',
      },
      {
        id: 'L2_C3',
        start: { x: 760, y: 360 },
        control: { x: 900, y: 560 },
        end: { x: 1140, y: 560 },
        stationId: 'HARBOUR',
      },
    ],
  },
};

export const GAME_CONFIG = {
  gameId: 'G0084',
  title: '2D-Train Network',
  viewport: {
    width: 1280,
    height: 720,
    targetFps: 60,
  },
  gameplay: {
    maxLives: 1,
    switchLockWhileOccupied: true,
    pointsPerDelivery: 100,
    efficiencyBonus: 25,
    wrongDestinationPenalty: 50,
  },
  levels: {
    1: {
      id: 1,
      name: 'Foundational Dispatch',
      targetDeliveries: 5,
      timeLimitSec: 120,
      trainSpeed: 90,
      spawnIntervalMs: 4500,
      maxConcurrentTrains: 3,
      destinations: ['NORTHGATE', 'CENTRAL', 'HARBOUR'],
    },
    2: {
      id: 2,
      name: 'Central Hub',
      targetDeliveries: 10,
      timeLimitSec: 150,
      trainSpeed: 130,
      spawnIntervalMs: 2800,
      maxConcurrentTrains: 6,
      destinations: ['NORTHGATE', 'CENTRAL', 'HARBOUR'],
    },
  },
};

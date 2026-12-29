/**
 * Controlled fixed-timestep animation loop using requestAnimationFrame.
 */
export function createGameLoop({ targetFps = 60, onUpdate, onRender }) {
  const fixedStepMs = 1000 / targetFps;
  let rafId = null;
  let lastTime = 0;
  let accumulator = 0;
  let running = false;

  function frame(timestamp) {
    if (!running) return;

    const deltaMs = Math.min(timestamp - lastTime, 100);
    lastTime = timestamp;
    accumulator += deltaMs;

    while (accumulator >= fixedStepMs) {
      onUpdate(fixedStepMs / 1000);
      accumulator -= fixedStepMs;
    }

    onRender();
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    lastTime = performance.now();
    accumulator = 0;
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  return { start, stop };
}

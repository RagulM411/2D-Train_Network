/**
 * Web Audio API synthesizer for lightweight dispatch feedback.
 */
export function createAudioSystem() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (!ctx && typeof window !== 'undefined' && window.AudioContext) {
      ctx = new window.AudioContext();
    }
  }

  function playTone(freq, duration = 0.08, type = 'sine') {
    if (muted) return;
    ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  return {
    setMuted(value) {
      muted = Boolean(value);
    },
    isMuted: () => muted,
    playSwitch: () => playTone(520, 0.06, 'triangle'),
    playArrival: () => playTone(660, 0.12, 'sine'),
    playAlert: () => playTone(180, 0.22, 'sawtooth'),
    playEmergencyStop: () => playTone(140, 0.3, 'square'),
  };
}

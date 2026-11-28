// All sound is synthesised in the browser with WebAudio: a soft low pad, a gentle
// chime each time a light settles, and a slow swell under the breathing cue.
// No audio files, no network. The volume falls as the night dims.
export function createLullaby() {
  let ctx = null;
  let master = null;
  let breathGain = null;
  let muted = false;
  let started = false;

  // One soft pentatonic note per light, low to high as the night deepens.
  const CHIME_NOTES = [523.25, 587.33, 659.25, 698.46, 783.99];

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      // The pad: two low sines, slightly detuned, breathing almost inaudibly.
      const padGain = ctx.createGain();
      padGain.gain.value = 0.5;
      padGain.connect(master);
      for (const freq of [110, 164.81]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        osc.connect(padGain);
        osc.start();
      }
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.07;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.15;
      lfo.connect(lfoGain);
      lfoGain.connect(padGain.gain);
      lfo.start();
      // The breath swell: a faint tone that follows the breathing cue.
      breathGain = ctx.createGain();
      breathGain.gain.value = 0;
      breathGain.connect(master);
      const breathOsc = ctx.createOscillator();
      breathOsc.type = 'sine';
      breathOsc.frequency.value = 196;
      breathOsc.connect(breathGain);
      breathOsc.start();
      return true;
    } catch {
      return false;
    }
  }

  return {
    start() {
      if (!ensure() || started) return;
      started = true;
      ctx.resume();
      master.gain.setTargetAtTime(muted ? 0 : 0.055, ctx.currentTime, 1.2);
    },
    // The pad quiets as the scene dims: never a sudden drop.
    setDim(dim) {
      if (!ctx || !started) return;
      const level = muted ? 0 : 0.055 * (1 - 0.65 * dim);
      master.gain.setTargetAtTime(level, ctx.currentTime, 0.8);
    },
    chime(index) {
      if (!ctx || !started || muted) return;
      const freq = CHIME_NOTES[index % CHIME_NOTES.length];
      const t = ctx.currentTime;
      for (const [mult, vol] of [[1, 0.5], [2, 0.14]]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq * mult;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
        osc.connect(g);
        g.connect(master);
        osc.start(t);
        osc.stop(t + 3);
      }
    },
    // Follows the breathing cue: swells on the inhale, releases on the exhale.
    setBreath(phase, progress) {
      if (!ctx || !started || !breathGain) return;
      const level = phase === 'in' ? 0.05 * progress : 0.05 * (1 - progress);
      breathGain.gain.setTargetAtTime(muted ? 0 : level, ctx.currentTime, 0.4);
    },
    toggleMute() {
      muted = !muted;
      if (ctx && started) master.gain.setTargetAtTime(muted ? 0 : 0.055, ctx.currentTime, 0.3);
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}

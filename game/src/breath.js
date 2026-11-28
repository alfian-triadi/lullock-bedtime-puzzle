// The closing breathing cue: slow breaths in and out, three of them, then rest.
// Inhale 4 seconds, exhale 6 seconds — a pace a tired adult can follow.
export const INHALE_MS = 4000;
export const EXHALE_MS = 6000;
export const BREATHS = 3;

export function createBreath() {
  return { startedAt: 0, running: false };
}

export function startBreath(breath, nowMs) {
  breath.startedAt = nowMs;
  breath.running = true;
}

// Where the cue is right now: which breath, in or out, how far through it.
export function breathAt(breath, nowMs) {
  if (!breath.running) return { phase: 'rest', progress: 0, breathIndex: 0, done: false };
  const elapsed = nowMs - breath.startedAt;
  const cycle = INHALE_MS + EXHALE_MS;
  const index = Math.floor(elapsed / cycle);
  if (index >= BREATHS) return { phase: 'rest', progress: 0, breathIndex: BREATHS, done: true };
  const inCycle = elapsed % cycle;
  if (inCycle < INHALE_MS) return { phase: 'in', progress: inCycle / INHALE_MS, breathIndex: index, done: false };
  return { phase: 'out', progress: (inCycle - INHALE_MS) / EXHALE_MS, breathIndex: index, done: false };
}

// Smoothstep: the breath circle never jumps, it swells and releases.
export function breathEase(p) {
  return p * p * (3 - 2 * p);
}

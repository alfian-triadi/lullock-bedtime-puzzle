// The slow rotating puzzle: one ring of dream lights turning around a sleeping moon.
// Five lights ride the ring; five faint home stars wait on fixed points of the sky.
// A light settles when the ring turns it onto its home star. No score, no timer,
// no fail state: the only progress is the night growing darker and quieter.
export const LIGHT_COUNT = 5;

// Ring-relative angles of the lights, and the ring angles at which each one
// finds its home, spread across a full slow turn so the session unfolds gently.
const LIGHT_ANGLES = [0, 68, 150, 205, 290];
const SETTLE_ANGLES = [20, 95, 170, 245, 320];
export const SETTLE_WINDOW_DEG = 5;

export function norm360(deg) {
  return ((deg % 360) + 360) % 360;
}

export function angleDiff(a, b) {
  let d = norm360(a - b);
  if (d > 180) d -= 360;
  return d;
}

export function createPuzzle(offsetDeg = 0) {
  const lights = LIGHT_ANGLES.map((rel, i) => ({
    rel,
    home: norm360(rel + SETTLE_ANGLES[i] + offsetDeg),
    settled: false,
  }));
  return { angle: 0, targetAngle: 0, velocity: 0, lights, settledCount: 0 };
}

// Turn the ring toward its target with a heavy, dreamy ease, then let any
// leftover glide decay. Returns the lights that settled on this step.
export function stepPuzzle(puzzle, dt) {
  const ease = Math.min(1, dt * 2.4);
  puzzle.angle += (puzzle.targetAngle - puzzle.angle) * ease;
  puzzle.angle += puzzle.velocity * dt;
  puzzle.velocity *= Math.pow(0.12, dt); // the glide fades out slowly
  const newly = [];
  for (const light of puzzle.lights) {
    if (light.settled) continue;
    const at = norm360(puzzle.angle + light.rel);
    if (Math.abs(angleDiff(at, light.home)) <= SETTLE_WINDOW_DEG) {
      light.settled = true;
      puzzle.settledCount += 1;
      newly.push(light);
    }
  }
  return newly;
}

export function lightsHome(puzzle) {
  return puzzle.settledCount >= LIGHT_COUNT;
}

// Lullock — boot, input and the session loop.
// One session: a slow rotating puzzle that dims and quiets as its lights settle,
// then closes on a short breathing cue. No score, no timer, no fail state.
import { createPuzzle, stepPuzzle, lightsHome, angleDiff, LIGHT_COUNT } from './puzzle.js';
import { drawScene } from './render.js';
import { createLullaby } from './audio.js';
import { createBreath, startBreath, breathAt, INHALE_MS } from './breath.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const veil = document.getElementById('veil');
const lineEl = document.getElementById('line');
const hintEl = document.getElementById('hint');
const moonsEl = document.getElementById('moons');
const beginBtn = document.getElementById('begin');
const againBtn = document.getElementById('again');
const soundBtn = document.getElementById('sound');

const lullaby = createLullaby();
const breath = createBreath();
let puzzle = createPuzzle();
let state = 'title'; // title | playing | breathing | done
let dim = 0;
let dimTarget = 0;
let settleWait = 0;
let breathFocus = 0; // 0 while playing, eases to 1 as the breathing cue takes over

let w = 0;
let h = 0;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  w = window.innerWidth;
  h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function setMoons() {
  const dots = moonsEl.querySelectorAll('span');
  dots.forEach((dot, i) => dot.classList.toggle('lit', i < puzzle.settledCount));
}

function pointerAngle(e) {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left - w / 2;
  const y = e.clientY - rect.top - h * 0.46;
  return (Math.atan2(y, x) * 180) / Math.PI;
}

let dragging = false;
let lastPointer = 0;
canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'playing') return;
  dragging = true;
  lastPointer = pointerAngle(e);
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging || state !== 'playing') return;
  const a = pointerAngle(e);
  const delta = angleDiff(a, lastPointer);
  lastPointer = a;
  puzzle.targetAngle += delta;
  puzzle.velocity = delta * 30; // a little glide when the drag lets go
});
canvas.addEventListener('pointerup', () => {
  dragging = false;
});
canvas.addEventListener('pointercancel', () => {
  dragging = false;
});

window.addEventListener('keydown', (e) => {
  if (state !== 'playing') return;
  if (e.key === 'ArrowLeft' || e.key === 'a') puzzle.targetAngle -= 8;
  if (e.key === 'ArrowRight' || e.key === 'd') puzzle.targetAngle += 8;
});

function beginSession() {
  state = 'playing';
  lullaby.start();
  beginBtn.hidden = true;
  lineEl.textContent = 'turn the ring gently — let each light find its home';
  hintEl.textContent = 'drag the ring, or press ← → · there is nowhere to hurry to';
}
beginBtn.addEventListener('click', beginSession);

againBtn.addEventListener('click', () => {
  puzzle = createPuzzle(Math.floor(Math.random() * 360));
  dim = 0;
  dimTarget = 0;
  settleWait = 0;
  breath.running = false;
  state = 'playing';
  againBtn.hidden = true;
  setMoons();
  lineEl.textContent = 'turn the ring gently — let each light find its home';
  hintEl.textContent = 'drag the ring, or press ← → · there is nowhere to hurry to';
});

soundBtn.addEventListener('click', () => {
  const muted = lullaby.toggleMute();
  soundBtn.textContent = muted ? 'sound off' : 'sound on';
});

// Screenshot presets, the same shape the kit's starter uses (?shot=start|play|end):
// real renders of the app's own code, frozen at each part of the session.
const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'play') {
  state = 'playing';
  puzzle.angle = 120;
  puzzle.targetAngle = 120;
  for (let i = 0; i < 3; i++) {
    puzzle.lights[i].settled = true;
    puzzle.settledCount += 1;
  }
  beginBtn.hidden = true;
  lineEl.textContent = 'three lights home — the night grows darker';
  hintEl.textContent = 'two lights still wander · turn gently';
  setMoons();
} else if (shot === 'end') {
  state = 'breathing';
  puzzle.angle = 320;
  puzzle.targetAngle = 320;
  for (const light of puzzle.lights) light.settled = true;
  puzzle.settledCount = LIGHT_COUNT;
  startBreath(breath, performance.now() - INHALE_MS * 0.6);
  breathFocus = 1;
  beginBtn.hidden = true;
  lineEl.textContent = 'breathe in…';
  hintEl.textContent = 'three slow breaths, then goodnight';
  setMoons();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (state === 'title') {
    // The ring turns on its own, barely, behind the title.
    puzzle.angle += dt * 2;
    puzzle.targetAngle = puzzle.angle;
  } else {
    const newly = stepPuzzle(puzzle, dt);
    newly.forEach((light) => lullaby.chime(puzzle.lights.indexOf(light)));
    if (newly.length > 0) {
      setMoons();
      const left = LIGHT_COUNT - puzzle.settledCount;
      lineEl.textContent =
        left === 0
          ? 'all five lights home — the night is nearly dark'
          : `${puzzle.settledCount} light${puzzle.settledCount === 1 ? '' : 's'} home — the night grows darker`;
    }
    if (lightsHome(puzzle) && state === 'playing') {
      settleWait += dt;
      if (settleWait > 1.6) {
        state = 'breathing';
        startBreath(breath, now);
      }
    }
  }

  // The scene dims one step per settled light, smoothly, never in a jump.
  dimTarget = (puzzle.settledCount / LIGHT_COUNT) * 0.6;
  dim += (dimTarget - dim) * Math.min(1, dt * 1.2);
  veil.style.opacity = dim.toFixed(3);
  lullaby.setDim(dim);

  const b = breathAt(breath, now);
  if (state === 'breathing' || state === 'done') {
    breathFocus += (1 - breathFocus) * Math.min(1, dt * 0.8);
  } else {
    breathFocus = 0;
  }
  if (state === 'breathing') {
    if (b.phase === 'in') lineEl.textContent = 'breathe in…';
    else if (b.phase === 'out') lineEl.textContent = 'breathe out…';
    lullaby.setBreath(b.phase, b.progress);
    if (b.done) {
      state = 'done';
      lineEl.textContent = 'goodnight.';
      hintEl.textContent = 'the puzzle is asleep — drift again whenever you like';
      againBtn.hidden = false;
      lullaby.setBreath('rest', 0);
    }
  }

  drawScene(ctx, w, h, puzzle, b, dim, now, breathFocus);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

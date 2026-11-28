// Everything the player sees, drawn on one canvas: the night sky, the sleeping
// moon, the turning ring with its dream lights, and the closing breathing circle.
// The scene never flashes or jumps; it only ever grows softer.
import { norm360 } from './puzzle.js';
import { breathEase } from './breath.js';

// A fixed star field, so the sky is the same night every time.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261129);
const STARS = Array.from({ length: 110 }, () => ({
  x: rand(),
  y: rand() * 0.85,
  r: 0.4 + rand() * 1.3,
  phase: rand() * Math.PI * 2,
  speed: 0.2 + rand() * 0.5,
}));

function pointOn(cx, cy, radius, deg) {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
}

function drawSky(ctx, w, h, dim, nowMs, breathFocus = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#232c52');
  g.addColorStop(0.55, '#141a33');
  g.addColorStop(1, '#0a0d1d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Stars twinkle slowly and fade as the night dims.
  const starAlpha = (1 - dim * 0.55) * (1 - breathFocus * 0.7);
  for (const s of STARS) {
    const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(nowMs * 0.001 * s.speed + s.phase));
    ctx.globalAlpha = tw * starAlpha;
    ctx.fillStyle = '#dfe6ff';
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Low hills at the bottom of the night, for somewhere soft to rest the eyes.
  ctx.fillStyle = 'rgba(8, 11, 26, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.94);
  ctx.quadraticCurveTo(w * 0.3, h * 0.86, w * 0.6, h * 0.93);
  ctx.quadraticCurveTo(w * 0.85, h * 0.98, w, h * 0.92);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
}

function drawMoon(ctx, cx, cy, r, dim) {
  const glow = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 3);
  glow.addColorStop(0, `rgba(245, 233, 200, ${0.26 * (1 - dim * 0.4)})`);
  glow.addColorStop(1, 'rgba(245, 233, 200, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2e6c2';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  // Closed eyes and a small sleepy smile: the moon is already dreaming.
  ctx.strokeStyle = '#8a7a55';
  ctx.lineWidth = Math.max(1.5, r * 0.045);
  ctx.lineCap = 'round';
  for (const dx of [-r * 0.36, r * 0.36]) {
    ctx.beginPath();
    ctx.arc(cx + dx, cy - r * 0.08, r * 0.2, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.28, r * 0.22, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();
}

function drawHomeStar(ctx, x, y, alpha) {
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#ffdc9e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 6, y);
  ctx.lineTo(x + 6, y);
  ctx.moveTo(x, y - 6);
  ctx.lineTo(x, y + 6);
  ctx.stroke();
  ctx.fillStyle = '#ffdc9e';
  ctx.beginPath();
  ctx.arc(x, y, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawLight(ctx, x, y, settled) {
  const glowR = settled ? 26 : 14;
  const glowColor = settled ? '255, 214, 150' : '190, 205, 255';
  const glow = ctx.createRadialGradient(x, y, 0, x, y, glowR);
  glow.addColorStop(0, `rgba(${glowColor}, ${settled ? 0.75 : 0.5})`);
  glow.addColorStop(1, `rgba(${glowColor}, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, glowR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = settled ? '#ffe3ae' : '#dfe7ff';
  ctx.beginPath();
  ctx.arc(x, y, settled ? 6 : 4.5, 0, Math.PI * 2);
  ctx.fill();
  if (settled) {
    ctx.strokeStyle = 'rgba(255, 227, 174, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawRing(ctx, cx, cy, ringR, puzzle, dim) {
  ctx.strokeStyle = 'rgba(190, 200, 235, 0.30)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
  ctx.stroke();
  // Faint ticks around the ring, so the turning is easy to follow.
  ctx.fillStyle = 'rgba(190, 200, 235, 0.18)';
  for (let i = 0; i < 24; i++) {
    const p = pointOn(cx, cy, ringR, i * 15);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Home stars wait on fixed points of the sky; a settled light takes its place.
  for (const light of puzzle.lights) {
    if (light.settled) continue;
    const p = pointOn(cx, cy, ringR, light.home);
    drawHomeStar(ctx, p.x, p.y, 0.55 * (1 - dim * 0.4));
  }
  for (const light of puzzle.lights) {
    const deg = light.settled ? light.home : norm360(puzzle.angle + light.rel);
    const p = pointOn(cx, cy, ringR, deg);
    drawLight(ctx, p.x, p.y, light.settled);
  }
}

function drawBreathCircle(ctx, cx, cy, minR, breath, dim) {
  if (breath.phase === 'rest' && breath.breathIndex === 0) return;
  const maxR = minR * 1.8;
  let radius = minR;
  if (breath.phase === 'in') radius = minR + (maxR - minR) * breathEase(breath.progress);
  else if (breath.phase === 'out') radius = maxR - (maxR - minR) * breathEase(breath.progress);
  else radius = minR + (maxR - minR) * 0.15;
  const fill = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  fill.addColorStop(0, 'rgba(180, 200, 255, 0.10)');
  fill.addColorStop(1, 'rgba(180, 200, 255, 0)');
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(200, 215, 255, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200, 215, 255, 0.15)';
  ctx.beginPath();
  ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawScene(ctx, w, h, puzzle, breath, dim, nowMs, breathFocus = 0) {
  const cx = w / 2;
  const cy = h * 0.46;
  const ringR = Math.min(w, h) * 0.3;
  const moonR = Math.min(w, h) * 0.085;
  drawSky(ctx, w, h, dim, nowMs, breathFocus);
  // As the breathing cue takes over, the puzzle fades to a faint memory of
  // itself and only the breath circle remains, low on the screen, clear of
  // the words above it.
  ctx.save();
  ctx.globalAlpha = 1 - breathFocus * 0.85;
  drawMoon(ctx, cx, cy, moonR, dim);
  drawRing(ctx, cx, cy, ringR, puzzle, dim);
  ctx.restore();
  drawBreathCircle(ctx, cx, h * 0.55, Math.min(w, h) * 0.14, breath, dim);
  // A soft vignette, deepening with the dim, so the edges fall asleep first.
  const vig = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.3, cx, cy, Math.max(w, h) * 0.75);
  vig.addColorStop(0, 'rgba(3, 4, 10, 0)');
  vig.addColorStop(1, `rgba(3, 4, 10, ${0.35 + dim * 0.3})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

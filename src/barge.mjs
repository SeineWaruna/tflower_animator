export const FLOWER_MS = 2500;
const MORPH_MS = 1200;
const BOAT_MS = 12500;
const CAMERA_MS = 12500;
const MORPH_TARGET = "eye";

export const bargeDuration = MORPH_MS + Math.max(BOAT_MS, CAMERA_MS);

const WORLD = 1000;
const EYE = [.42, .30];
const PENDANT_BEAD = [.12, .47];
const EYE_RADIUS = 11;
const BEAD_RADIUS = 10;
const unit = (value) => Math.max(0, Math.min(1, value));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const world = (coordinate) => (coordinate - .5) * WORLD;

function drawRings(ctx, [x, y], radius, strokeProgress) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.moveTo(x + radius * .55, y);
  ctx.arc(x, y, radius * .55, 0, 2 * Math.PI);
  if (strokeProgress > 0) {
    ctx.moveTo(x + radius * .26 * strokeProgress, y);
    ctx.arc(x, y, radius * .26 * strokeProgress, 0, 2 * Math.PI);
  }
  ctx.stroke();
}

function morphFlowerToEye(ctx, drawing, elapsed, drawPath) {
  const t = smooth(unit(elapsed / MORPH_MS));
  const { center, size } = drawing.flower;
  const [targetX, targetY] = MORPH_TARGET === "pendant" ? PENDANT_BEAD : EYE;
  const radius = MORPH_TARGET === "pendant" ? BEAD_RADIUS : EYE_RADIUS;
  const x = mix(center.x, world(targetX), t);
  const y = mix(center.y, world(targetY), t);
  const scale = mix(1, radius / (size * .18), t);
  const rotation = t * Math.PI / 4;
  const { paths } = drawing;
  const ringStart = paths.length - 2;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  // Petals fold into the rings while the two rings keep their relative size.
  const petalScale = scale * mix(1, .12, t);
  ctx.save();
  ctx.globalAlpha = 1 - t;
  ctx.scale(petalScale, petalScale);
  ctx.translate(-center.x, -center.y);
  for (let i = 0; i < ringStart; i++) {
    drawPath(paths[i], 1, paths[i].thickness / petalScale);
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 1 - t;
  ctx.scale(scale, scale);
  ctx.translate(-center.x, -center.y);
  for (let i = ringStart; i < paths.length; i++) {
    drawPath(paths[i], 1, paths[i].thickness / scale);
  }
  ctx.restore();
  ctx.globalAlpha = t;
  drawRings(ctx, [0, 0], size * .18 * scale, t);
  ctx.restore();
}

export function renderBarge(ctx, drawing, elapsed, drawPath) {
  ctx.lineWidth = drawing.paths[0].thickness;
  ctx.strokeStyle = drawing.paths[0].color;
  morphFlowerToEye(ctx, drawing, elapsed, drawPath);
}

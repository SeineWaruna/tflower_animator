const VIEW_SIZE = 1000;
const WRITE_FIRST_MS = 1600;
const WRITE_CAPS_AT_MS = 1850;
const WRITE_ORNAMENTS_AT_MS = 5350;
const SPARK_LIFE_MS = 600;
const unit = (value) => Math.max(0, Math.min(1, value));

function line([start, ...points]) {
  let [x, y] = start;
  return [start, ...points.map(([endX, endY]) => {
    const segment = [(2 * x + endX) / 3, (2 * y + endY) / 3,
      (x + 2 * endX) / 3, (y + 2 * endY) / 3, endX, endY];
    x = endX;
    y = endY;
    return segment;
  })];
}

const lower = {
  a: { width: .63, paths: [
    [[.07, .27], [.13, .13, .33, .07, .45, .16], [.55, .23, .51, .48, .52, .65],
      [.53, .80, .49, 1.00, .61, .96]],
    [[.51, .47], [.35, .43, .10, .52, .07, .72], [.03, .92, .16, 1.02, .31, .95],
      [.39, .91, .47, .84, .52, .77]],
  ] },
  m: { width: .97, paths: [
    line([[.03, .17], [.14, .15], [.14, .97]]),
    [[.14, .32], [.24, .10, .48, .07, .50, .37], [.51, .60, .48, .83, .52, .97]],
    [[.50, .34], [.61, .10, .86, .07, .89, .36], [.91, .57, .87, .91, .95, .97]],
    line([[.04, .98], [.23, .98]]),
  ] },
  z: { width: .60, paths: [
    line([[.07, .25], [.09, .15], [.55, .15], [.06, .96], [.55, .96], [.58, .84]]),
  ] },
  i: { width: .29, paths: [
    line([[.025, .18], [.14, .15], [.14, .95], [.26, .98]]),
    line([[.045, .98], [.14, .96]]),
    [[.14, -.26], [.16, -.17, .22, -.13, .21, -.06],
      [.20, .01, .08, .01, .075, -.06], [.07, -.14, .12, -.17, .14, -.26]],
  ] },
  n: { width: .66, paths: [
    line([[.02, .17], [.14, .15], [.14, .97]]),
    [[.14, .34], [.26, .10, .55, .065, .56, .40],
      [.58, .59, .54, .88, .64, .97]],
    line([[.04, .98], [.24, .98]]),
  ] },
  g: { width: .66, paths: [
    [[.51, .20], [.37, .09, .14, .10, .085, .32],
      [.025, .51, .16, .70, .32, .69], [.51, .68, .59, .50, .56, .36],
      [.55, .28, .53, .23, .51, .20], [.57, .22, .61, .15, .66, .13]],
    [[.28, .69], [.13, .75, .11, .89, .26, .94],
      [.39, .98, .61, .92, .64, 1.08], [.68, 1.24, .43, 1.34, .24, 1.31],
      [.09, 1.29, .025, 1.14, .15, 1.04], [.21, .98, .32, .96, .43, .96]],
  ] },
};

const capitalA = { width: .88, paths: [
  line([[0, .98], [.12, .98], [.43, .035], [.76, .98], [.88, .98]]),
  line([[.25, .62], [.63, .62]]),
], ornament: [
  [[.225, .95], [.29, .95, .29, .75, .435, .74], [.58, .75, .58, .95, .655, .95]],
] };

const caps = {
  T: { width: .83, paths: [
    line([[0, .17], [.025, .04], [.805, .04], [.83, .17]]),
    line([[.415, .04], [.415, .98]]), line([[.26, .98], [.57, .98]]),
  ] },
  H: { width: .84, paths: [
    line([[0, .04], [.13, .04], [.13, .98], [0, .98]]),
    line([[.84, .04], [.71, .04], [.71, .98], [.84, .98]]),
    line([[.13, .49], [.71, .49]]),
  ] },
  A: capitalA,
  I: { width: .36, paths: [
    line([[0, .04], [.36, .04]]), line([[.18, .04], [.18, .98]]),
    line([[0, .98], [.36, .98]]),
  ], ornament: [
    [[.18, -.205], [.205, -.143, .258, -.102, .249, -.066],
      [.236, -.020, .121, -.020, .11, -.066], [.102, -.104, .151, -.147, .18, -.205]],
  ] },
  L: { width: .69, paths: [
    line([[0, .04], [.26, .04]]),
    [[.13, .04], [.13, .34, .13, .75, .13, .98],
      [.29, .98, .53, .98, .60, .98], [.65, .975, .672, .91, .69, .84]],
  ] },
  N: { width: .84, paths: [
    line([[0, .98], [.12, .98], [.12, .04], [.73, .98], [.73, .04], [.84, .04]]),
    line([[0, .04], [.12, .04]]), line([[.62, .04], [.73, .04]]),
    line([[.12, .98], [.245, .98]]),
  ] },
  D: { width: .89, paths: [
    [[.02, .04], [.19, .04, .34, .03, .50, .07],
      [.75, .12, .89, .31, .89, .51], [.89, .75, .74, .92, .49, .96],
      [.31, 1.00, .15, .98, 0, .98]],
    line([[.13, .04], [.13, .98]]),
  ] },
};

export function buildLogoLine(word, anchor, uppercase = false) {
  const glyphs = uppercase ? caps : lower;
  const tracking = uppercase ? .132 : .085;
  const height = uppercase ? .107 : .063;
  const total = [...word].reduce((sum, char) => sum + glyphs[char].width, 0)
    + (word.length - 1) * tracking;
  const xScale = anchor.width / total;
  let x = anchor.x - anchor.width / 2;
  return [...word].map((letter) => {
    const glyph = glyphs[letter];
    const place = (path) => path.map((points) => points.map((value, i) => i % 2 === 0
      ? x + value * xScale : anchor.y + (value - .5) * height));
    const paths = glyph.paths.map(place);
    const ornaments = (glyph.ornament ?? []).map(place);
    x += (glyph.width + tracking) * xScale;
    return { letter, paths, ornaments };
  });
}

function measure(path) {
  const points = path.map((coords) => coords.map((value) => (value - .5) * VIEW_SIZE));
  let [x, y] = points[0];
  let length = 0;
  const samples = [[x, y, length]];
  for (const [x1, y1, x2, y2, x3, y3] of points.slice(1)) {
    const [x0, y0] = [x, y];
    for (let i = 1; i <= 32; i++) {
      const t = i / 32;
      const s = 1 - t;
      const nextX = s ** 3 * x0 + 3 * s * s * t * x1 + 3 * s * t * t * x2 + t ** 3 * x3;
      const nextY = s ** 3 * y0 + 3 * s * s * t * y1 + 3 * s * t * t * y2 + t ** 3 * y3;
      length += Math.hypot(nextX - x, nextY - y);
      x = nextX;
      y = nextY;
      samples.push([x, y, length]);
    }
  }
  return { points, length, samples };
}

function trace(ctx, { points }) {
  ctx.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) ctx.bezierCurveTo(...points[i]);
}

function timePaths(paths, start, end) {
  const total = paths.reduce((sum, path) => sum + path.length, 0);
  let until = start;
  return paths.map((path) => {
    const from = until;
    until += (end - start) * path.length / total;
    return { ...path, from, until };
  });
}

function pointAt(path, fraction, target) {
  const samples = path.samples;
  const distance = path.length * unit(fraction);
  let lo = 0;
  let hi = samples.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (samples[mid][2] < distance) lo = mid;
    else hi = mid;
  }
  const [ax, ay, a] = samples[lo];
  const [bx, by, b] = samples[hi];
  const t = b > a ? (distance - a) / (b - a) : 0;
  target[0] = ax + (bx - ax) * t;
  target[1] = ay + (by - ay) * t;
}

const sparkPoint = new Float64Array(2);
const emptyDash = [];

function strokeDot(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
}

export function makeLogoWriter(line1, line2, logoMs, shimmerMs) {
  const first = timePaths(line1.flatMap(({ paths }) => paths).map(measure), 0, WRITE_FIRST_MS);
  const second = timePaths(line2.flatMap(({ paths }) => paths).map(measure),
    WRITE_CAPS_AT_MS, WRITE_ORNAMENTS_AT_MS);
  const ornamentGlyphs = [...line2.filter(({ letter }) => letter === "A"),
    ...line2.filter(({ letter }) => letter === "I")];
  const ornaments = ornamentGlyphs.flatMap(({ ornaments: paths }, index) => {
    const duration = (logoMs - WRITE_ORNAMENTS_AT_MS) / ornamentGlyphs.length;
    const start = WRITE_ORNAMENTS_AT_MS + index * duration;
    return timePaths(paths.map(measure), start, start + duration);
  });
  const strokes = [...first, ...second, ...ornaments];
  const complete = typeof Path2D === "function" ? new Path2D() : null;
  if (complete) for (const stroke of strokes) trace(complete, stroke);

  function penAt(time) {
    const path = strokes.find(({ from, until }) => time >= from && time < until);
    if (!path) return false;
    pointAt(path, (time - path.from) / (path.until - path.from), sparkPoint);
    return true;
  }

  function strokeComplete(ctx) {
    if (complete) ctx.stroke(complete);
    else {
      ctx.beginPath();
      for (const path of strokes) trace(ctx, path);
      ctx.stroke();
    }
  }

  return function drawLogo(ctx, time, still = false) {
    if (time <= 0 && !still) return;
    ctx.save();
    ctx.lineWidth = 2.35;
    ctx.globalAlpha = .88;
    ctx.setLineDash(emptyDash);
    if (time >= logoMs || still) {
      strokeComplete(ctx);
    } else {
      const active = strokes.find(({ from, until }) => time >= from && time < until);
      ctx.beginPath();
      for (const path of strokes) {
        if (path.until > time) break;
        trace(ctx, path);
      }
      ctx.stroke();
      if (active) {
        ctx.beginPath();
        ctx.setLineDash([active.length * (time - active.from) / (active.until - active.from), VIEW_SIZE * 2]);
        trace(ctx, active);
        ctx.stroke();
        ctx.setLineDash(emptyDash);
      }
    }
    if (still) {
      ctx.restore();
      return;
    }

    const shimmer = (time - logoMs) / shimmerMs;
    if (shimmer > 0 && shimmer < 1) {
      const x = -330 + 660 * shimmer;
      for (const [width, alpha] of [[64, .15], [24, .31]]) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.rect(x - width / 2, -VIEW_SIZE / 2, width, VIEW_SIZE * .4);
        ctx.clip();
        strokeComplete(ctx);
        ctx.restore();
      }
    }

    if (time < logoMs + SPARK_LIFE_MS) {
      ctx.lineWidth = .95;
      for (let i = 7; i >= 0; i--) {
        if (!penAt(time - i * 17)) continue;
        ctx.globalAlpha = i === 0 ? 1 : .42 * (1 - i / 8);
        strokeDot(ctx, sparkPoint[0], sparkPoint[1], i === 0 ? 1.65 : .5 + (8 - i) * .09);
      }
      const tick = Math.floor(time / 53);
      for (let i = tick - 11; i <= tick; i++) {
        const emission = i * 53;
        const age = (time - emission) / SPARK_LIFE_MS;
        if (age >= 1 || age < 0 || !penAt(emission)) continue;
        const vx = Math.sin(i * 129.73) * 22;
        const vy = Math.cos(i * 71.97) * 15;
        const x = sparkPoint[0] + vx * age;
        const y = sparkPoint[1] + vy * age + 25 * age * age;
        ctx.globalAlpha = .60 * (1 - age) ** 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - vx * .07, y - (vy + 50 * age) * .07);
        ctx.stroke();
      }
      for (const ornament of ornaments) {
        const flash = (time - ornament.until) / 230;
        if (flash < 0 || flash >= 1) continue;
        pointAt(ornament, 1, sparkPoint);
        ctx.globalAlpha = .63 * (1 - flash) ** 2;
        strokeDot(ctx, sparkPoint[0], sparkPoint[1], 2.4 + flash * 8);
      }
    }
    ctx.restore();
  };
}

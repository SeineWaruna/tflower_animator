import { FULL_BOAT, FULL_BOAT_STERN_X } from "./full_boat.mjs";
import { buildLogoLine, makeLogoWriter } from "./finale_logo.mjs";
import { buildFireworkLayout, makeFireworkRenderer } from "./finale_fireworks.mjs";

export const ZOOM_OUT_MS = 4500;
export const SKYLINE_MS = 3000;
export const RIVER_MS = 2700;
export const LOGO_MS = 6500;
export const LOGO_SHIMMER_MS = 1000;
export const FIREWORKS_MS = 5000;
export const HOLD_FINAL_MS = 6000;

const VIEW_SIZE = 1000;
const BOAT_LEFT_X = -409; // The pendant diamond extends left of the beak tip.
const BOAT_WATERLINE_Y = 477;
const WATERLINE_SCREEN_Y = .82;
const BOAT_WIDTH = .78;
const BANK_Y = .774;
const zoom = BOAT_WIDTH * VIEW_SIZE / (FULL_BOAT_STERN_X - BOAT_LEFT_X);
const logoAnchors = {
  amazing: { x: .5, y: .18, width: .27 },
  thailand: { x: .5, y: .30, width: .60 },
};
const fireworkLayout = buildFireworkLayout(FIREWORKS_MS, HOLD_FINAL_MS);

export const FINALE = {
  cameraOut: {
    from: { x: FULL_BOAT_STERN_X - 425, y: 0, zoom: 1 },
    to: {
      x: (BOAT_LEFT_X + FULL_BOAT_STERN_X) / 2,
      y: BOAT_WATERLINE_Y - (WATERLINE_SCREEN_Y - .5) * VIEW_SIZE / zoom,
      zoom,
    },
    boatWidth: BOAT_WIDTH,
    waterlineY: WATERLINE_SCREEN_Y,
  },
  skyline: buildSkyline(),
  river: {
    wave: [[0, 0], [.16, -1, .34, -1, .5, 0], [.66, 1, .84, 1, 1, 0]],
    rows: [
      { depth: .055, wavelength: .135, amplitude: .0010, phase: .20, speed: .010, alpha: .25 },
      { depth: .14, wavelength: .164, amplitude: .0014, phase: .67, speed: -.013, alpha: .22 },
      { depth: .265, wavelength: .204, amplitude: .0020, phase: .43, speed: .016, alpha: .21 },
      { depth: .43, wavelength: .258, amplitude: .0027, phase: .83, speed: -.017, alpha: .18 },
      { depth: .64, wavelength: .326, amplitude: .0033, phase: .35, speed: .021, alpha: .17 },
      { depth: .89, wavelength: .412, amplitude: .0040, phase: .58, speed: -.024, alpha: .15 },
    ],
    reflection: [
      [[-.001, .045], [-.002, .068, .002, .101, 0, .131]],
      [[.0022, .158], [.003, .190, -.001, .219, .002, .246]],
      [[-.0015, .285], [-.003, .302, .001, .349, 0, .366]],
    ],
    reflections: [
      ...[-102, 320, 965, 1720, 2490, 3570, 4310, 5100, 5700].map((x, i) =>
        ({ x, depth: .55 + (i % 3) * .13, phase: i * 1.42 })),
      ...FULL_BOAT.spires.map(({ anchorX }, i) =>
        ({ x: anchorX, depth: .96, phase: i * 1.79 })),
      ...[155, 402, 650].map((delta, i) =>
        ({ x: FULL_BOAT.pavilion.anchorX + delta, depth: 1.18, phase: .4 + i * 1.67 })),
    ],
  },
  sky: { clearThroughY: .45, paths: [] },
  logoLine1: buildLogoLine("amazing", logoAnchors.amazing),
  logoLine2: buildLogoLine("THAILAND", logoAnchors.thailand, true),
  logoAnchors,
  fireworksLeft: fireworkLayout.left,
  fireworksRight: fireworkLayout.right,
};

export const drawFinaleLogo = makeLogoWriter(FINALE.logoLine1, FINALE.logoLine2, LOGO_MS, LOGO_SHIMMER_MS);
export const drawFinaleFireworks = makeFireworkRenderer(fireworkLayout, FIREWORKS_MS, HOLD_FINAL_MS);

export function finaleCameraAt(progress) {
  const { from, to } = FINALE.cameraOut;
  const t = progress * progress * (3 - 2 * progress);
  const mix = (a, b) => a + (b - a) * t;
  const scale = mix(from.zoom, to.zoom);
  // Interpolate the screen positions of the stern and waterline. Interpolating
  // camera centers directly would move both landmarks off screen mid-zoom.
  const stern = mix((FULL_BOAT_STERN_X - from.x) * from.zoom,
    (FULL_BOAT_STERN_X - to.x) * to.zoom);
  const water = mix((BOAT_WATERLINE_Y - from.y) * from.zoom,
    (BOAT_WATERLINE_Y - to.y) * to.zoom);
  return { x: FULL_BOAT_STERN_X - stern / scale, y: BOAT_WATERLINE_Y - water / scale, zoom: scale };
}

const screen = (value) => (value - .5) * VIEW_SIZE;
const unit = (value) => Math.max(0, Math.min(1, value));

function polyline([start, ...points]) {
  let [x, y] = start;
  return [start, ...points.map(([endX, endY]) => {
    const segment = [(2 * x + endX) / 3, (2 * y + endY) / 3,
      (x + 2 * endX) / 3, (y + 2 * endY) / 3, endX, endY];
    x = endX;
    y = endY;
    return segment;
  })];
}

function drawPrang(x, height, width) {
  const half = [[.5, 0], [.5, .09], [.43, .09], [.43, .19], [.36, .19],
    [.36, .29], [.29, .29], [.29, .43], [.24, .43], [.24, .54], [.19, .54],
    [.16, .66], [.12, .66], [.10, .79], [.062, .79], [0, 1]];
  const place = (u, v) => [x + u * width, BANK_Y - v * height];
  return [
    polyline([...half.map(([u, v]) => place(-u, v)),
      ...half.slice(0, -1).reverse().map(([u, v]) => place(u, v))]),
    ...[[.18, .40], [.30, .34], [.44, .26], [.55, .20], [.68, .13]].map(([v, w]) =>
      polyline([place(-w, v), place(w, v)])),
    polyline([place(-.13, .10), place(-.13, .28), place(0, .39),
      place(.13, .28), place(.13, .10)]),
  ];
}

function drawRoofTier(x, y, half, height) {
  return [[x - half, y - height * .23],
    [x - half * .88, y + height * .17, x - half * .46, y - height * .42, x, y - height],
    [x + half * .46, y - height * .42, x + half * .88, y + height * .17, x + half, y - height * .23],
    [x + half * .62, y + height * .14, x - half * .62, y + height * .14, x - half, y - height * .23]];
}

function drawPalace(x, height, half) {
  const eaves = BANK_Y - height * .42;
  const top = eaves - height * .36;
  return [
    drawRoofTier(x, eaves, half, height * .29),
    drawRoofTier(x, eaves - height * .17, half * .81, height * .24),
    drawRoofTier(x, top, half * .58, height * .19),
    polyline([[x - half * .72, eaves], [x - half * .72, BANK_Y - .012],
      [x + half * .72, BANK_Y - .012], [x + half * .72, eaves]]),
    ...[-.48, -.16, .16, .48].map((offset) =>
      polyline([[x + offset * half, eaves + .015], [x + offset * half, BANK_Y - .012]])),
    polyline([[x - half * .21, BANK_Y - .014], [x - half * .21, eaves + .029],
      [x, eaves + .013], [x + half * .21, eaves + .029], [x + half * .21, BANK_Y - .014]]),
    polyline([[x, top - height * .19], [x, BANK_Y - height]]),
  ];
}

function drawChedi(x, height, width) {
  const y = BANK_Y;
  return [
    [[x - width / 2, y], [x - width / 2, y, x - width / 2, y - height * .12, x - width / 2, y - height * .12],
      [x - width * .28, y - height * .12, x - width * .35, y - height * .35, x - width * .24, y - height * .49],
      [x - width * .13, y - height * .57, x - width * .09, y - height * .77, x, y - height],
      [x + width * .09, y - height * .77, x + width * .13, y - height * .57, x + width * .24, y - height * .49],
      [x + width * .35, y - height * .35, x + width * .28, y - height * .12, x + width / 2, y - height * .12],
      [x + width / 2, y - height * .12, x + width / 2, y, x + width / 2, y]],
    ...[[.17, .37], [.49, .24], [.57, .17], [.65, .12]].map(([v, w]) =>
      polyline([[x - width * w, y - height * v], [x + width * w, y - height * v]])),
  ];
}

function drawSwing(x, height, width) {
  const top = BANK_Y - height;
  return [
    ...[-.43, .43].map((u) => polyline([[x + width * (u - .055), BANK_Y],
      [x + width * (u - .055), top + .021], [x + width * (u + .055), top + .021],
      [x + width * (u + .055), BANK_Y]])),
    [[x - width * .62, top + .025], [x - width * .52, top + .004, x - width * .22, top + .006, x, top - .011],
      [x + width * .22, top + .006, x + width * .52, top + .004, x + width * .62, top + .025]],
    polyline([[x - width * .60, top + .026], [x + width * .60, top + .026]]),
    polyline([[x - width * .49, top + .038], [x + width * .49, top + .038]]),
  ];
}

function drawTree(x, width, height) {
  return [
    [[x - width * .47, BANK_Y - .008],
      [x - width * .66, BANK_Y - height * .37, x - width * .36, BANK_Y - height * .82, x - width * .18, BANK_Y - height * .69],
      [x - width * .12, BANK_Y - height * 1.10, x + width * .23, BANK_Y - height, x + width * .25, BANK_Y - height * .65],
      [x + width * .48, BANK_Y - height * .75, x + width * .64, BANK_Y - height * .29, x + width * .45, BANK_Y - .008]],
    polyline([[x, BANK_Y], [x, BANK_Y - height * .49]]),
  ];
}

function buildSkyline() {
  let seed = 6134;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const buildings = [];
  const add = (x, paths, group = "roofs", alpha = .35) => buildings.push({ x, group, alpha, paths });
  for (const x of [.052, .109, .450, .482, .651, .837, .874, .971]) {
    const h = .09 + random() * .13;
    const w = .020 + random() * .029;
    const top = BANK_Y - h;
    const step = w * (.18 + random() * .22);
    add(x, [polyline([[x - w / 2, BANK_Y], [x - w / 2, top + .018],
      [x - step, top + .018], [x - step, top], [x + step, top],
      [x + step, top + .018], [x + w / 2, top + .018], [x + w / 2, BANK_Y]]),
    ...[.32, .53, .74].map((v) =>
      polyline([[x - w * .35, top + h * v], [x + w * .35, top + h * v]]))], "roofs", .15);
  }
  for (const x of [.028, .165, .205, .425, .570, .676, .888, .977]) {
    const w = .018 + random() * .014;
    const h = .030 + random() * .024;
    add(x, [polyline([[x - w * .74, BANK_Y], [x - w * .74, BANK_Y - h],
      [x, BANK_Y - h - .017], [x + w * .74, BANK_Y - h], [x + w * .74, BANK_Y]])], "roofs", .29);
  }
  add(.735, drawPalace(.735, .207, .087));
  add(.857, drawPalace(.857, .122, .048));
  add(.617, drawSwing(.617, .168, .064));
  for (const [x, height, width] of [[.089, .137, .054], [.168, .106, .045], [.938, .152, .056]]) {
    add(x, drawChedi(x, height + random() * .013, width));
  }
  for (const x of [.003, .055, .132, .194, .219, .408, .459, .507, .552, .581, .659, .826, .905, .990]) {
    add(x, drawTree(x, .017 + random() * .018, .023 + random() * .017), "roofs", .25);
  }
  for (const [x, height, width] of [
    [.226, .123, .039], [.263, .175, .047], [.315, .263, .074],
    [.368, .161, .047], [.410, .117, .039],
  ]) {
    add(x, drawPrang(x, height - random() * .006, width), "prangs");
  }
  return {
    bankY: BANK_Y,
    bank: [
      [[.5, BANK_Y], [.40, .776, .30, .771, .21, .774], [.135, .777, .05, .771, 0, BANK_Y]],
      [[.5, BANK_Y], [.61, .772, .71, .777, .80, .774], [.88, .772, .94, .777, 1, BANK_Y]],
    ],
    buildings,
  };
}

function measureSkyPath(path) {
  const points = path.map((coords) => coords.map(screen));
  let length = 0;
  let [x, y] = points[0];
  for (const [x1, y1, x2, y2, x3, y3] of points.slice(1)) {
    const [x0, y0] = [x, y];
    for (let step = 1; step <= 12; step++) {
      const t = step / 12;
      const s = 1 - t;
      const nextX = s ** 3 * x0 + 3 * s * s * t * x1 + 3 * s * t * t * x2 + t ** 3 * x3;
      const nextY = s ** 3 * y0 + 3 * s * s * t * y1 + 3 * s * t * t * y2 + t ** 3 * y3;
      length += Math.hypot(nextX - x, nextY - y);
      x = nextX;
      y = nextY;
    }
  }
  return { points, length };
}

const skylineBank = FINALE.skyline.bank.map(measureSkyPath);
const skylineSchedule = [
  ["roofs", .08, .37, .25], ["prangs", .59, .21, .20],
].flatMap(([group, start, spread, duration]) => {
  const items = FINALE.skyline.buildings.filter((item) => item.group === group)
    .sort((a, b) => Math.abs(a.x - .5) - Math.abs(b.x - .5));
  return items.map(({ paths, alpha }, i) => {
    const strokes = paths.map(measureSkyPath);
    const outline = typeof Path2D === "function" ? new Path2D() : null;
    if (outline) for (const stroke of strokes) traceSkyPath(outline, stroke);
    return { strokes, outline, alpha, duration, start: start + spread * i / (items.length - 1),
      length: strokes.reduce((sum, stroke) => sum + stroke.length, 0) };
  });
});

function traceSkyPath(ctx, { points }) {
  ctx.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) ctx.bezierCurveTo(...points[i]);
}

export function drawFinaleSkyline(ctx, elapsed) {
  const progress = unit(elapsed / SKYLINE_MS);
  if (progress <= 0) return;
  ctx.save();
  ctx.lineWidth = 1.18;
  ctx.globalAlpha = .24;
  for (const stroke of skylineBank) {
    ctx.setLineDash(progress >= .38 ? [] : [stroke.length * progress / .38, VIEW_SIZE * 2]);
    ctx.beginPath();
    traceSkyPath(ctx, stroke);
    ctx.stroke();
  }
  for (const item of skylineSchedule) {
    const u = unit((progress - item.start) / item.duration);
    if (u === 0) continue;
    ctx.globalAlpha = item.alpha;
    if (u === 1) {
      ctx.setLineDash([]);
      if (item.outline) {
        ctx.stroke(item.outline);
      } else {
        ctx.beginPath();
        for (const stroke of item.strokes) traceSkyPath(ctx, stroke);
        ctx.stroke();
      }
    } else {
      let remaining = item.length * u;
      for (const stroke of item.strokes) {
        if (remaining <= 0) break;
        ctx.setLineDash(remaining >= stroke.length ? [] : [remaining, VIEW_SIZE * 2]);
        ctx.beginPath();
        traceSkyPath(ctx, stroke);
        ctx.stroke();
        remaining -= stroke.length;
      }
    }
  }
  ctx.restore();
}

export function finaleRiverProgress(elapsed) {
  const t = Math.max(0, Math.min(1, elapsed / RIVER_MS));
  return t * t * (3 - 2 * t);
}

export function drawFinaleRiver(ctx, camera, elapsed, progress) {
  if (progress <= 0) return;
  const { rows, wave, reflection, reflections } = FINALE.river;
  const waterline = .5 + (BOAT_WATERLINE_Y - camera.y) * camera.zoom / VIEW_SIZE;
  const depth = 1 - waterline;
  const extent = VIEW_SIZE * progress / 2;
  const seconds = elapsed / 1000;
  ctx.save();
  ctx.lineWidth = .85;
  ctx.beginPath();
  ctx.rect(-extent, -VIEW_SIZE / 2, extent * 2, VIEW_SIZE);
  ctx.clip();
  for (const row of rows) {
    const wavelength = row.wavelength;
    const offset = row.phase * wavelength + seconds * row.speed;
    const first = offset - Math.ceil(offset / wavelength) * wavelength;
    const y = waterline + row.depth * depth;
    const amplitude = row.amplitude * depth / (1 - WATERLINE_SCREEN_Y);
    ctx.globalAlpha = row.alpha;
    ctx.beginPath();
    ctx.moveTo(screen(first + wave[0][0] * wavelength), screen(y + wave[0][1] * amplitude));
    for (let x = first; x < 1; x += wavelength) {
      for (let i = 1; i < wave.length; i++) {
        const [x1, y1, x2, y2, x3, y3] = wave[i];
        ctx.bezierCurveTo(screen(x + x1 * wavelength), screen(y + y1 * amplitude),
          screen(x + x2 * wavelength), screen(y + y2 * amplitude),
          screen(x + x3 * wavelength), screen(y + y3 * amplitude));
      }
    }
    ctx.stroke();
  }
  ctx.globalAlpha = .19 * Math.min(1, progress * 1.5);
  ctx.beginPath();
  for (const { x, depth: length, phase } of reflections) {
    const anchorX = .5 + (x - camera.x) * camera.zoom / VIEW_SIZE;
    if (Math.abs(anchorX - .5) > progress / 2 + .01) continue;
    const wobble = Math.sin(seconds * 1.5 + phase) * .002;
    for (const [[sx, sy], [x1, y1, x2, y2, x3, y3]] of reflection) {
      const placeX = (u, v) => screen(anchorX + u + wobble * (1 + v));
      const placeY = (v) => screen(waterline + v * depth * length);
      ctx.moveTo(placeX(sx, sy), placeY(sy));
      ctx.bezierCurveTo(placeX(x1, y1), placeY(y1), placeX(x2, y2), placeY(y2),
        placeX(x3, y3), placeY(y3));
    }
  }
  ctx.stroke();
  ctx.restore();
}

// Stage 0 draws planning guides only, in viewport coordinates over the stern.
export function drawFinaleDebug(ctx) {
  const { boatWidth, waterlineY } = FINALE.cameraOut;
  const guides = [
    ["sky limit", .04, FINALE.sky.clearThroughY],
    ["amazing", FINALE.logoAnchors.amazing.x, FINALE.logoAnchors.amazing.y],
    ["THAILAND", FINALE.logoAnchors.thailand.x, FINALE.logoAnchors.thailand.y],
    ["boat left", (1 - boatWidth) / 2, waterlineY],
    ["waterline", .5, waterlineY],
    ["boat right", (1 + boatWidth) / 2, waterlineY],
  ];
  ctx.save();
  ctx.lineWidth = 1;
  ctx.globalAlpha = .14;
  ctx.beginPath();
  for (let i = 1; i < 10; i++) {
    const p = screen(i / 10);
    ctx.moveTo(p, -VIEW_SIZE / 2);
    ctx.lineTo(p, VIEW_SIZE / 2);
    ctx.moveTo(-VIEW_SIZE / 2, p);
    ctx.lineTo(VIEW_SIZE / 2, p);
  }
  ctx.stroke();
  ctx.globalAlpha = .55;
  ctx.font = "14px monospace";
  for (const [label, x, y] of guides) {
    const px = screen(x);
    const py = screen(y);
    ctx.beginPath();
    ctx.moveTo(px - 4, py);
    ctx.lineTo(px + 4, py);
    ctx.moveTo(px, py - 4);
    ctx.lineTo(px, py + 4);
    ctx.stroke();
    ctx.strokeText(label, px + 6, py - 6);
  }
  ctx.restore();
}

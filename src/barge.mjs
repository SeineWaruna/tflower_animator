import { traceParallaxTiles } from "./barge_parallax.mjs";
import { FINALE, FIREWORKS_MS, HOLD_FINAL_MS, LOGO_MS, LOGO_SHIMMER_MS, RIVER_MS, SKYLINE_MS, ZOOM_OUT_MS,
  drawFinaleDebug, drawFinaleFireworks, drawFinaleLogo, drawFinaleRiver, drawFinaleSkyline, finaleCameraAt,
  finaleRiverProgress } from "./finale.mjs";
import { FULL_BOAT, FULL_BOAT_MS, FULL_BOAT_STERN_X, HOLD_END_MS, penTimeAt, penX } from "./full_boat.mjs";
import { kranok } from "./kranok.mjs";

export const FLOWER_MS = 2500;
export const MORPH_MS = 1200;
export const CAMERA_MS = 12500;
const MORPH_TARGET = "eye";
const BEAK_MS = 2000;
const CREST_MS = 1500;
const NECK_MS = 2000;
const LATTICE_MS = 1500;
const COLLAR_MS = 1500;
const HULL_MS = 3000;
const PENDANT_MS = 1500;
export const BOAT_MS = BEAK_MS + CREST_MS + NECK_MS + LATTICE_MS + COLLAR_MS + HULL_MS + PENDANT_MS;

const HEAD_END_MS = Math.max(BOAT_MS, CAMERA_MS);
export const bargeSternTime = MORPH_MS + HEAD_END_MS + FULL_BOAT_MS;
export const finaleStartTime = bargeSternTime + HOLD_END_MS;
const logoStartTime = finaleStartTime + ZOOM_OUT_MS + SKYLINE_MS;
const fireworksStartTime = logoStartTime + LOGO_MS + LOGO_SHIMMER_MS;
export const bargeMotionDuration = fireworksStartTime + FIREWORKS_MS + HOLD_FINAL_MS;
export const bargeDuration = bargeMotionDuration;

export function bargeRenderTime(elapsed) {
  return elapsed >= bargeSternTime && elapsed <= finaleStartTime ? bargeSternTime : elapsed;
}

const WORLD = 1000;
const CAMERA_TRAVEL = .075 * WORLD;
const STERN_CAMERA_TRAVEL = FULL_BOAT_STERN_X - (WORLD / 2 - CAMERA_TRAVEL);
const TEMPLE_PARALLAX = .32;
const RIVER_PARALLAX = .46;
const PENDANT_BEAD = [.12, .47];
const BEAD_RADIUS = 10;

// Each outline starts at [x, y]. Every following array is one cubic segment
// [control1X, control1Y, control2X, control2Y, endX, endY].
const line = ([x, y], [endX, endY]) => [
  [x, y],
  [(2 * x + endX) / 3, (2 * y + endY) / 3,
    (x + 2 * endX) / 3, (y + 2 * endY) / 3, endX, endY],
];

const polyline = (points) => [
  points[0], ...points.slice(1).map((point, i) => line(points[i], point)[1]),
];

function circle([x, y], radius) {
  const handle = radius * .5522847498;
  return [
    [x, y - radius],
    [x + handle, y - radius, x + radius, y - handle, x + radius, y],
    [x + radius, y + handle, x + handle, y + radius, x, y + radius],
    [x - handle, y + radius, x - radius, y + handle, x - radius, y],
    [x - radius, y - handle, x - handle, y - radius, x, y - radius],
  ];
}

// The hull uses a wider normalized artboard so the curves extend beyond the viewport.
const HULL_WIDTH = 1.30;

const bowKranok = (x, y, scale, rotation) => kranok(x, y, scale, rotation, HULL_WIDTH);

export const BOAT_PATHS = {
  eye: [],
  beak: [
    // Brow curls around the eye and meets the crown.
    [[.416, .312], [.444, .322, .465, .294, .469, .254]],
    // Crown and upper beak, running left to the drooping tip and back to the cheek.
    [[.469, .254], [.414, .252, .379, .273, .354, .304],
      [.313, .334, .223, .321, .169, .317],
      [.148, .315, .130, .321, .120, .339],
      [.149, .331, .166, .334, .190, .338],
      [.263, .345, .330, .354, .381, .357],
      [.406, .359, .421, .372, .446, .369],
      [.466, .367, .469, .350, .494, .351]],
    // The shorter lower bill leaves a narrow opening beneath the upper bill.
    [[.145, .351], [.166, .360, .192, .364, .220, .371],
      [.284, .382, .346, .388, .397, .394],
      [.429, .433, .489, .439, .526, .421],
      [.567, .401, .588, .369, .626, .361]],
    [[.145, .351], [.173, .347, .192, .351, .217, .355],
      [.285, .366, .342, .374, .394, .378],
      [.444, .389, .468, .371, .494, .351]],
    // Crown extends to the future crest root.
    [[.469, .254], [.514, .245, .555, .263, .589, .269]],
  ],
  tusks: [
    [[.248, .362], [.235, .357, .226, .348, .223, .339],
      [.232, .345, .242, .345, .249, .342],
      [.263, .339, .268, .350, .271, .364],
      [.263, .365, .254, .364, .248, .362]],
    [[.361, .355], [.355, .353, .348, .356, .350, .363],
      [.352, .371, .358, .376, .363, .380],
      [.363, .373, .370, .370, .370, .362],
      [.370, .359, .366, .356, .361, .355]],
  ],
  face: [
    [[.291, .335], [.298, .329, .310, .330, .316, .336]],
    [[.490, .302], [.525, .286, .561, .310, .565, .343],
      [.570, .380, .537, .410, .502, .407],
      [.490, .406, .481, .401, .474, .395],
      [.505, .399, .536, .378, .538, .354],
      [.541, .334, .526, .321, .505, .321]],
    [[.552, .286], [.571, .282, .577, .298, .592, .302],
      [.604, .307, .621, .300, .634, .291]],
  ],
  // Outline and inner contour alternate for each flame, crown to cheek.
  crest: [
    [[.589, .269], [.606, .273, .604, .238, .647, .236],
      [.636, .245, .635, .264, .624, .276]],
    [[.607, .265], [.617, .261, .618, .248, .630, .244]],
    [[.624, .276], [.647, .282, .649, .218, .701, .220],
      [.680, .232, .687, .270, .657, .287]],
    [[.641, .277], [.662, .265, .658, .238, .682, .229]],
    [[.657, .287], [.686, .289, .696, .205, .758, .206],
      [.725, .220, .732, .270, .690, .302]],
    [[.677, .288], [.702, .273, .702, .230, .737, .216]],
    [[.690, .302], [.729, .293, .738, .207, .809, .197],
      [.780, .217, .768, .243, .752, .273],
      [.733, .310, .686, .345, .626, .361]],
    [[.645, .345], [.693, .326, .723, .306, .737, .280],
      [.751, .251, .766, .226, .789, .212]],
  ],
  neckFront: [
    [[.526, .421], [.566, .451, .590, .507, .606, .564],
      [.626, .635, .633, .690, .661, .746],
      [.684, .792, .725, .833, .775, .857]],
  ],
  neckBack: [
    [[.626, .361], [.671, .398, .704, .455, .728, .523],
      [.754, .596, .767, .659, .809, .715],
      [.839, .755, .872, .777, .901, .790]],
  ],
  lattice: [
    // The neck clip trims each family of diagonals to the curved edges.
    line([.529, .595], [.576, .110]),
    line([.583, .685], [.630, .200]),
    line([.638, .775], [.684, .290]),
    line([.692, .865], [.739, .380]),
    line([.746, .955], [.793, .470]),
    line([.805, .990], [.847, .560]),
    line([.868, .990], [.901, .650]),
    line([.328, .259], [.778, .446]),
    line([.382, .349], [.832, .536]),
    line([.436, .439], [.886, .625]),
    line([.490, .529], [.940, .715]),
    line([.544, .619], [.990, .804]),
    line([.598, .709], [.990, .871]),
  ],
  collar: [
    [[.637, .683], [.655, .697, .697, .702, .731, .693],
      [.752, .688, .767, .678, .778, .663]],
    [[.648, .716], [.675, .735, .758, .733, .796, .696]],
  ],
  fin: [
    [[.637, .683], [.620, .659, .632, .627, .658, .608],
      [.687, .586, .709, .568, .724, .523],
      [.726, .567, .755, .586, .758, .622],
      [.761, .652, .749, .676, .731, .693]],
    [[.655, .676], [.652, .653, .668, .634, .689, .616],
      [.711, .597, .724, .574, .725, .552],
      [.742, .587, .758, .638, .720, .678]],
  ],
  tassel: [
    [[.671, .726], [.663, .745, .647, .756, .638, .771]],
    [[.638, .771], [.645, .778, .638, .790, .630, .786],
      [.621, .782, .628, .769, .638, .771]],
    [[.627, .783], [.612, .790, .608, .811, .593, .826],
      [.605, .831, .624, .824, .633, .812],
      [.640, .802, .642, .791, .635, .785]],
    [[.630, .787], [.622, .802, .617, .817, .604, .825]],
  ],
  hull: [
    // Outer bow continues the original neck tangents at each junction.
    [[.901 / HULL_WIDTH, .790], [.972 / HULL_WIDTH, .822, 1.080 / HULL_WIDTH, .838, 1.25 / HULL_WIDTH, .846]],
    [[.775 / HULL_WIDTH, .857], [.883 / HULL_WIDTH, .909, .987 / HULL_WIDTH, .957, 1.25 / HULL_WIDTH, .970]],
    // Inner rails frame the scroll panel under the collar.
    [[.789 / HULL_WIDTH, .705], [.853 / HULL_WIDTH, .797, .909 / HULL_WIDTH, .831, .975 / HULL_WIDTH, .846],
      [1.069 / HULL_WIDTH, .867, 1.149 / HULL_WIDTH, .869, 1.25 / HULL_WIDTH, .873]],
    [[.666 / HULL_WIDTH, .723], [.696 / HULL_WIDTH, .794, .754 / HULL_WIDTH, .827, .804 / HULL_WIDTH, .849],
      [.925 / HULL_WIDTH, .907, 1.034 / HULL_WIDTH, .945, 1.25 / HULL_WIDTH, .950]],
  ],
  scrolls: [
    ...bowKranok(.739, .758, .052, 1.01),
    ...bowKranok(.790, .794, .052, .73),
    ...bowKranok(.853, .834, .050, .52),
    ...bowKranok(.920, .864, .047, .38),
    ...bowKranok(.985, .885, .043, .24),
    ...bowKranok(1.046, .900, .039, .17),
    ...bowKranok(1.103, .908, .036, .11),
    ...bowKranok(1.153, .912, .034, .07),
    ...bowKranok(1.201, .915, .033, .04),
  ],
  pendantString: [
    line([.120, .339], [.120, .460]),
    line([.120, .625], [.120, .666]),
  ],
  pendantRing: [
    circle(PENDANT_BEAD, BEAD_RADIUS / WORLD),
    circle(PENDANT_BEAD, BEAD_RADIUS * .55 / WORLD),
  ],
  pendantDiamond: [
    [[.120, .480], [.113, .496, .101, .514, .091, .529],
      [.091, .545, .092, .555, .095, .571],
      [.103, .588, .111, .608, .120, .625],
      [.129, .608, .137, .588, .145, .571],
      [.148, .555, .149, .545, .149, .529],
      [.139, .514, .127, .496, .120, .480]],
    line([.120, .480], [.120, .625]),
    [[.091, .529], [.100, .535, .110, .543, .120, .550],
      [.130, .543, .140, .535, .149, .529]],
  ],
  pendantTip: [
    [[.120, .666], [.119, .676, .106, .688, .103, .701],
      [.100, .717, .113, .729, .120, .741],
      [.127, .729, .140, .717, .137, .701],
      [.134, .688, .121, .676, .120, .666]],
    [[.110, .708], [.111, .718, .116, .724, .120, .731]],
  ],
  temple: [
    polyline([[.351, .895], [.351, .875], [.361, .875], [.361, .849], [.369, .849],
      [.372, .818], [.381, .818], [.385, .789], [.392, .789], [.400, .748],
      [.408, .789], [.415, .789], [.419, .818], [.428, .818], [.431, .849],
      [.439, .849], [.439, .875], [.449, .875], [.449, .895]]),
    polyline([[.284, .895], [.284, .880], [.293, .880], [.296, .860], [.302, .860],
      [.308, .839], [.314, .860], [.320, .860], [.323, .880], [.332, .880], [.332, .895]]),
    polyline([[.470, .895], [.470, .877], [.479, .877], [.482, .854], [.489, .854],
      [.495, .828], [.501, .854], [.508, .854], [.511, .877], [.520, .877], [.520, .895]]),
    line([.266, .895], [.538, .895]),
    line([.362, .861], [.438, .861]),
    line([.374, .831], [.426, .831]),
    line([.387, .802], [.413, .802]),
  ],
  river: [
    [[.045, .912], [.133, .902, .207, .921, .285, .913],
      [.393, .900, .478, .923, .560, .911]],
    [[.179, .938], [.250, .930, .321, .944, .391, .936],
      [.480, .925, .547, .941, .626, .932]],
    [[.034, .959], [.125, .947, .170, .974, .265, .958],
      [.354, .944, .456, .973, .547, .957]],
    [[.502, .978], [.565, .966, .656, .988, .726, .976],
      [.807, .962, .916, .978, .990, .969]],
  ],
};

const params = new URLSearchParams(globalThis.location?.search);
const requestedStage = params.get("stage");
const requestedCamera = params.get("camX");
const finalePreview = params.get("finale") === "1";
export const forceMotion = params.get("motion") === "1";
const debug = params.get("debug") === "1";
const fullBoatPreviewStage = requestedStage !== null && /^\d+$/.test(requestedStage)
  ? Number(requestedStage)
  : null;
const previewCamX = requestedCamera?.trim() && Number.isFinite(Number(requestedCamera))
  ? Math.max(0, Math.min(1, Number(requestedCamera)))
  : null;
// The completed head is the starting composition for every full-boat preview.
export const startAtFinale = finalePreview && fullBoatPreviewStage === null;
export const previewStage = fullBoatPreviewStage !== null || (previewCamX !== null && !startAtFinale) ? 8 : null;

const EYE = [.42, .30];
const EYE_RADIUS = 11;
const unit = (value) => Math.max(0, Math.min(1, value));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const world = (coordinate) => (coordinate - .5) * WORLD;

// Measure each cubic once for the sequential dash reveal.
function outlineLength([start, ...segments], lengthScale = WORLD) {
  let [x0, y0] = start;
  let length = 0;
  for (const [x1, y1, x2, y2, x3, y3] of segments) {
    let x = x0;
    let y = y0;
    for (let i = 1; i <= 24; i++) {
      const t = i / 24;
      const s = 1 - t;
      const nextX = s ** 3 * x0 + 3 * s * s * t * x1 + 3 * s * t * t * x2 + t ** 3 * x3;
      const nextY = s ** 3 * y0 + 3 * s * s * t * y1 + 3 * s * t * t * y2 + t ** 3 * y3;
      length += Math.hypot(nextX - x, nextY - y);
      x = nextX;
      y = nextY;
    }
    x0 = x3;
    y0 = y3;
  }
  return length * lengthScale;
}

const measureOutline = (outline) => ({
  points: outline.map((coords) => coords.map(world)),
  length: outlineLength(outline),
});
const headOutlines = [...BOAT_PATHS.beak, ...BOAT_PATHS.tusks, ...BOAT_PATHS.face].map(measureOutline);
const headLength = headOutlines.reduce((total, { length }) => total + length, 0);
const crestOutlines = BOAT_PATHS.crest.map(measureOutline);
const neckOutlines = [...BOAT_PATHS.neckFront, ...BOAT_PATHS.neckBack].map(measureOutline);
const latticeOutlines = BOAT_PATHS.lattice.map(measureOutline);
const collarOutlines = [...BOAT_PATHS.collar, ...BOAT_PATHS.fin, ...BOAT_PATHS.tassel]
  .map(measureOutline);
const collarLength = collarOutlines.reduce((total, { length }) => total + length, 0);
const hullOutlines = [...BOAT_PATHS.hull, ...BOAT_PATHS.scrolls].map((outline) =>
  measureOutline(outline.map((coords) =>
    coords.map((value, i) => i % 2 === 0 ? value * HULL_WIDTH : value))));
const hullLength = hullOutlines.reduce((total, { length }) => total + length, 0);
const pendantOutlines = [
  BOAT_PATHS.pendantString[0],
  ...(MORPH_TARGET === "pendant" ? [] : BOAT_PATHS.pendantRing),
  ...BOAT_PATHS.pendantDiamond,
  BOAT_PATHS.pendantString[1],
  ...BOAT_PATHS.pendantTip,
].map(measureOutline);
const pendantLength = pendantOutlines.reduce((total, { length }) => total + length, 0);

const parallaxLayers = [
  { key: "temple", factor: TEMPLE_PARALLAX },
  { key: "river", factor: RIVER_PARALLAX },
];

function traceOutline(ctx, [start, ...segments]) {
  ctx.moveTo(...start.map(world));
  for (const segment of segments) ctx.bezierCurveTo(...segment.map(world));
}

function strokeOutline(ctx, { points, length }, visibleLength) {
  if (visibleLength <= 0) return;
  ctx.setLineDash(length - visibleLength < 1e-6 ? [] : [visibleLength, length + WORLD]);
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) ctx.bezierCurveTo(...points[i]);
  ctx.stroke();
}

function drawBoatHead(ctx, progress) {
  drawInOrder(ctx, headOutlines, progress * headLength);
}

function drawInOrder(ctx, outlines, remaining) {
  ctx.save();
  for (const measured of outlines) {
    if (remaining <= 0) break;
    strokeOutline(ctx, measured, remaining);
    remaining -= measured.length;
  }
  ctx.restore();
}

function drawCrest(ctx, progress) {
  const flames = crestOutlines.length / 2;
  const span = .33;
  const stagger = (1 - span) / (flames - 1);
  ctx.save();
  for (let flame = 0; flame < flames; flame++) {
    const progressInFlame = unit((progress - flame * stagger) / span);
    const outer = crestOutlines[flame * 2];
    const inner = crestOutlines[flame * 2 + 1];
    strokeOutline(ctx, outer, unit(progressInFlame / .84) * outer.length);
    strokeOutline(ctx, inner, unit((progressInFlame - .36) / .64) * inner.length);
  }
  ctx.restore();
}

function drawNeck(ctx, progress) {
  ctx.save();
  for (const edge of neckOutlines) strokeOutline(ctx, edge, progress * edge.length);
  ctx.restore();
}

function clipNeck(ctx) {
  const [frontStart, ...front] = BOAT_PATHS.neckFront[0];
  const [backStart, ...back] = BOAT_PATHS.neckBack[0];
  ctx.beginPath();
  ctx.moveTo(...backStart.map(world));
  for (const segment of back) ctx.bezierCurveTo(...segment.map(world));
  ctx.lineTo(...front.at(-1).slice(4).map(world));
  for (let i = front.length - 1; i >= 0; i--) {
    const [x1, y1, x2, y2] = front[i];
    const [endX, endY] = i === 0 ? frontStart : front[i - 1].slice(4);
    ctx.bezierCurveTo(...[x2, y2, x1, y1, endX, endY].map(world));
  }
  // The lower cheek joins the points where the two neck edges begin.
  ctx.bezierCurveTo(...BOAT_PATHS.beak[2].at(-1).map(world));
  ctx.closePath();
  ctx.clip();
}

function drawLattice(ctx, progress, stage) {
  const lines = progress * latticeOutlines.length;
  ctx.save();
  clipNeck(ctx);
  if (stage === null || stage >= 5) clipAroundCollar(ctx, stage === null || stage >= 6);
  ctx.globalAlpha = .7;
  for (const [index, edge] of latticeOutlines.entries()) {
    if (index >= lines) break;
    strokeOutline(ctx, edge, unit(lines - index) * edge.length);
  }
  ctx.restore();
}

// Keep lattice strokes clear of the line-only collar and flame fin.
function clipAroundCollar(ctx, reserveBow) {
  const [upper, lower] = BOAT_PATHS.collar;
  const [fin] = BOAT_PATHS.fin;
  ctx.beginPath();
  ctx.rect(-WORLD / 2, -WORLD / 2, WORLD, WORLD);
  traceOutline(ctx, upper);
  if (reserveBow) {
    ctx.lineTo(WORLD / 2, world(upper.at(-1)[5]));
    ctx.lineTo(WORLD / 2, WORLD / 2);
    ctx.lineTo(-WORLD / 2, WORLD / 2);
    ctx.lineTo(-WORLD / 2, world(upper[0][1]));
  } else {
    ctx.lineTo(...lower.at(-1).slice(4).map(world));
    const [lowerX1, lowerY1, lowerX2, lowerY2] = lower[1];
    ctx.bezierCurveTo(...[lowerX2, lowerY2, lowerX1, lowerY1, ...lower[0]].map(world));
  }
  ctx.closePath();
  traceOutline(ctx, fin);
  const [upperX1, upperY1, upperX2, upperY2] = upper[1];
  ctx.bezierCurveTo(...[upperX2, upperY2, upperX1, upperY1, ...upper[0]].map(world));
  ctx.closePath();
  ctx.clip("evenodd");
}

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

const boatStages = [
  { ms: BEAK_MS, draw: drawBoatHead, keys: ["beak", "tusks", "face"] },
  { ms: CREST_MS, draw: drawCrest, keys: ["crest"] },
  { ms: NECK_MS, draw: drawNeck, keys: ["neckFront", "neckBack"] },
  { ms: LATTICE_MS, draw: drawLattice, keys: ["lattice"] },
  { ms: COLLAR_MS, draw: (ctx, u) => drawInOrder(ctx, collarOutlines, u * collarLength),
    keys: ["collar", "fin", "tassel"] },
  { ms: HULL_MS, draw: (ctx, u) => drawInOrder(ctx, hullOutlines, u * hullLength),
    keys: ["hull", "scrolls"] },
  { ms: PENDANT_MS, draw: (ctx, u) => drawInOrder(ctx, pendantOutlines, u * pendantLength),
    keys: ["pendantString", "pendantRing", "pendantDiamond", "pendantTip"] },
];

function moveCamera(ctx, elapsed, override = null, tileParallax = false, halfView = WORLD / 2,
  riverProgress = 0, skylineProgress = 0) {
  if (elapsed <= 0) return 0;
  const t = unit(elapsed / CAMERA_MS);
  // The speed peaks as the neck draws, then eases down through the hull.
  const offset = override ?? -CAMERA_TRAVEL * (1 - (1 - t * t) ** 4);
  const opacity = .25 * smooth(unit(elapsed / BEAK_MS));
  for (const { key, factor } of parallaxLayers) {
    const replacement = key === "river" ? riverProgress : skylineProgress;
    if (replacement === 1) continue;
    const layerOpacity = opacity * (1 - replacement);
    ctx.save();
    ctx.translate(offset * factor, 0);
    ctx.globalAlpha = layerOpacity;
    ctx.lineWidth *= .55;
    ctx.beginPath();
    for (const outline of BOAT_PATHS[key]) traceOutline(ctx, outline);
    ctx.stroke();
    if (tileParallax && offset < -CAMERA_TRAVEL) {
      const layerOffset = offset * factor;
      ctx.globalAlpha = layerOpacity * smooth(unit((-offset - CAMERA_TRAVEL) / 210));
      ctx.beginPath();
      traceParallaxTiles(ctx, key, -halfView - layerOffset, halfView - layerOffset);
      ctx.stroke();
      if (halfView > WORLD / 2) {
        const zoom = WORLD / (2 * halfView);
        ctx.globalAlpha = layerOpacity * smooth(unit((1 - zoom) / .25));
        ctx.beginPath();
        traceParallaxTiles(ctx, key, -halfView - layerOffset, halfView - layerOffset, true);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.translate(offset, 0);
  return offset;
}

function followPen(front) {
  const handoff = smooth(unit((front - FULL_BOAT.hullTop.anchorX) / 1000));
  const target = front - .20 * WORLD;
  const releaseLength = .15 * (FULL_BOAT_STERN_X - FULL_BOAT.hullTop.anchorX);
  const releaseStart = FULL_BOAT_STERN_X - releaseLength;
  const startCamera = releaseStart - .20 * WORLD;
  const u = unit((front - releaseStart) / releaseLength);
  // Match the tracking speed at the start of this curve and reach zero at the stern.
  const tracked = front <= releaseStart ? target
    : mix(startCamera, STERN_CAMERA_TRAVEL, smooth(u)) + u * (1 - u) ** 2 * releaseLength;
  return -mix(CAMERA_TRAVEL, tracked, handoff);
}

function revealAfterPen(x) {
  // At the handoff the pen leads the original framing by more than usual.
  // Wait until the anchor is also in view so the first spires draw on screen.
  const rightEdgeNeeded = x + 70;
  let lo = penTimeAt(x);
  let hi = FULL_BOAT_MS;
  if (WORLD / 2 - followPen(penX(lo)) >= rightEdgeNeeded) return lo;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (WORLD / 2 - followPen(penX(mid)) < rightEdgeNeeded) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function measureWindowPaths(paths) {
  return paths.map((path) => {
    const xs = path.flatMap((points) => points.filter((_, i) => i % 2 === 0));
    return { path, left: Math.min(...xs), right: Math.max(...xs) };
  });
}

const hullParts = measureWindowPaths([FULL_BOAT.hullTop, FULL_BOAT.hullBottom, FULL_BOAT.hullBand,
  FULL_BOAT.sternTip].sort((a, b) => a.layer - b.layer).flatMap(({ paths }) => paths));
const scrollPaths = measureWindowPaths(FULL_BOAT.hullBand.ornamentPaths);
const waterlinePaths = measureWindowPaths(FULL_BOAT.waterline.paths);
const ripplePaths = measureWindowPaths(FULL_BOAT.ripples.paths);
const SPIRE_REVEAL_MS = 800;
const PAVILION_REVEAL_MS = 2500;
const ROWER_REVEAL_MS = 350;
const ROWER_STAGGER_MS = 50;

const spireSymbols = FULL_BOAT.spires.map((item) =>
  cacheSymbol(item, revealAfterPen(item.anchorX) + 150, SPIRE_REVEAL_MS));
const pavilionStart = revealAfterPen(FULL_BOAT.pavilion.anchorX) + 140;
const pavilionEnd = pavilionStart + PAVILION_REVEAL_MS;
const pavilionSymbols = [cacheSymbol(FULL_BOAT.pavilion, pavilionStart, 2200)];
const pavilionLattice = [cacheSymbol({ ...FULL_BOAT.pavilion, paths: FULL_BOAT.pavilion.latticePaths },
  pavilionStart + 700, PAVILION_REVEAL_MS - 700)];

const rowerSymbols = [];
for (const group of [FULL_BOAT.rowersLeft, FULL_BOAT.rowersRight]) {
  let previousStart = -ROWER_STAGGER_MS;
  for (const item of group) {
    const start = Math.max(revealAfterPen(item.anchorX + 32), previousStart + ROWER_STAGGER_MS,
      finishNearby(spireSymbols, item.anchorX, 155));
    rowerSymbols.push(cacheSymbol(item, start, ROWER_REVEAL_MS));
    previousStart = start;
  }
}

const standingSymbols = [...FULL_BOAT.standingFigures, FULL_BOAT.bowFigure, ...FULL_BOAT.sternFigures]
  .map((item) => {
    const afterPavilion = FULL_BOAT.standingFigures.includes(item) ? pavilionEnd : 0;
    const start = Math.max(revealAfterPen(item.anchorX) + 170, afterPavilion,
      finishNearby(rowerSymbols, item.anchorX, 105));
    return cacheSymbol(item, start, 550);
  });
const flagStart = Math.max(revealAfterPen(FULL_BOAT.flagPole.anchorX),
  finishNearby(standingSymbols, FULL_BOAT.flagPole.anchorX, 90));
const flagSymbols = [
  cacheSymbol(FULL_BOAT.flagPole, flagStart, 490),
  cacheSymbol(FULL_BOAT.pennant, flagStart + 410, 610),
];
const oarSymbols = FULL_BOAT.oars.symbols.map((item, i) =>
  cacheSymbol(item, Math.max(rowerSymbols[i].end + 65,
    finishNearby(standingSymbols, item.anchorX, 100)), 390));
const steeringSymbols = FULL_BOAT.steeringOars.symbols.map((item) =>
  cacheSymbol(item, finishNearby(standingSymbols, item.anchorX, 1) + 85, 660));

function finishNearby(symbols, x, distance) {
  return symbols.reduce((end, entry) =>
    Math.abs(entry.anchorX - x) <= distance ? Math.max(end, entry.end) : end, 0);
}

function traceWorldPath(target, [start, ...segments]) {
  target.moveTo(...start);
  for (const segment of segments) target.bezierCurveTo(...segment);
}

function cacheSymbol({ anchorX, paths }, start, duration) {
  const measured = measureWindowPaths(paths).map((entry) => ({
    ...entry, points: entry.path, length: outlineLength(entry.path, 1),
  }));
  const symbol = typeof Path2D === "function" ? new Path2D() : null;
  if (symbol) for (const path of paths) traceWorldPath(symbol, path);
  return {
    anchorX, symbol, measured, start, duration, end: start + duration,
    length: measured.reduce((total, entry) => total + entry.length, 0),
    left: Math.min(...measured.map((path) => path.left)),
    right: Math.max(...measured.map((path) => path.right)),
  };
}

function strokeVisibleSymbols(ctx, symbols, left, right, elapsed) {
  for (const entry of symbols) {
    if (entry.right < left || entry.left > right) continue;
    if (elapsed !== null && elapsed <= entry.start) continue;
    if (elapsed !== null && elapsed < entry.end) {
      drawInOrder(ctx, entry.measured, entry.length * (elapsed - entry.start) / entry.duration);
    } else if (entry.symbol) ctx.stroke(entry.symbol);
    else strokeWindowPaths(ctx, entry.measured, left, right);
  }
}

function strokeWindowPaths(ctx, paths, left, right) {
  ctx.beginPath();
  for (const { path, left: startX, right: endX } of paths) {
    if (endX < left || startX > right) continue;
    traceWorldPath(ctx, path);
  }
  ctx.stroke();
}

function drawFullHull(ctx, front, offset, stage, elapsed, halfView) {
  const left = -halfView - offset;
  const right = halfView - offset;
  if (elapsed === null && right <= FULL_BOAT.hullTop.anchorX) return;
  ctx.save();
  if (stage >= 4) strokeVisibleSymbols(ctx, spireSymbols, left, right, elapsed);
  if (stage >= 5) {
    strokeVisibleSymbols(ctx, pavilionSymbols, left, right, elapsed);
    ctx.save();
    ctx.globalAlpha = .7;
    strokeVisibleSymbols(ctx, pavilionLattice, left, right, elapsed);
    ctx.restore();
  }
  if (stage >= 6) {
    strokeVisibleSymbols(ctx, rowerSymbols, left, right, elapsed);
    ctx.save();
    ctx.globalAlpha = .68;
    strokeVisibleSymbols(ctx, oarSymbols, left, right, elapsed);
    ctx.restore();
  }
  if (stage >= 7) {
    strokeVisibleSymbols(ctx, flagSymbols, left, right, elapsed);
    strokeVisibleSymbols(ctx, standingSymbols, left, right, elapsed);
  }
  const hullRight = Math.min(front, right);
  if (hullRight > Math.max(left, FULL_BOAT.hullTop.anchorX)) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, -WORLD / 2, hullRight - left, WORLD);
    ctx.clip();
    strokeWindowPaths(ctx, hullParts, left, hullRight);
    if (stage >= 3) {
      strokeWindowPaths(ctx, scrollPaths, left, hullRight);
      ctx.lineWidth *= .65;
      ctx.globalAlpha = .64;
      strokeWindowPaths(ctx, waterlinePaths, left, hullRight);
      ctx.globalAlpha = .5;
      strokeWindowPaths(ctx, ripplePaths, left, hullRight);
    }
    ctx.restore();
  }
  if (stage >= 7) {
    ctx.globalAlpha = .68;
    strokeVisibleSymbols(ctx, steeringSymbols, left, right, elapsed);
  }
  ctx.restore();
}

export function renderBarge(ctx, drawing, elapsed, drawPath, stage = previewStage, viewScale = 1,
  reduced = false) {
  ctx.save();
  ctx.lineWidth = drawing.paths[0].thickness;
  ctx.strokeStyle = drawing.paths[0].color;
  const boatTime = elapsed - MORPH_MS;
  const cameraTime = stage === null ? boatTime : stage >= 8 ? CAMERA_MS : 0;
  const inspectingFinale = stage !== null && finalePreview;
  const finaleProgress = inspectingFinale ? (fullBoatPreviewStage >= 1 ? 1 : 0)
    : stage === null ? unit((elapsed - finaleStartTime) / ZOOM_OUT_MS) : 0;
  const camera = finaleProgress > 0 ? finaleCameraAt(finaleProgress) : null;
  const halfView = camera ? WORLD / (2 * camera.zoom) : WORLD / 2;
  const skylineElapsed = inspectingFinale ? (fullBoatPreviewStage >= 3 ? SKYLINE_MS : 0)
    : stage === null ? elapsed - finaleStartTime - ZOOM_OUT_MS : 0;
  const skylineProgress = smooth(unit(skylineElapsed / SKYLINE_MS));
  const logoStill = reduced || (inspectingFinale && fullBoatPreviewStage >= 4);
  const logoElapsed = logoStill ? LOGO_MS + LOGO_SHIMMER_MS : stage === null ? elapsed - logoStartTime : 0;
  const fireworksStill = reduced || (inspectingFinale && fullBoatPreviewStage >= 5);
  const fireworksElapsed = stage === null ? elapsed - fireworksStartTime : 0;
  const riverElapsed = inspectingFinale
    ? (fullBoatPreviewStage >= 2 ? RIVER_MS + skylineElapsed + logoElapsed : 0)
    : stage === null ? elapsed - finaleStartTime - (ZOOM_OUT_MS - RIVER_MS) : 0;
  const riverProgress = finaleRiverProgress(riverElapsed);
  if (camera) {
    drawFinaleSkyline(ctx, skylineElapsed);
    drawFinaleRiver(ctx, camera, riverElapsed, riverProgress);
    const width = ctx.lineWidth;
    const floor = Math.min(width, 1 / viewScale);
    ctx.lineWidth = Math.max(width * camera.zoom, floor) / camera.zoom;
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(0, -camera.y);
  }
  const selectedStage = inspectingFinale ? 8 : fullBoatPreviewStage ?? 8;
  const extensionPreview = stage !== null && selectedStage >= 1;
  const hullPreview = stage !== null && selectedStage >= 2;
  const extensionTime = Math.min(boatTime - HEAD_END_MS, FULL_BOAT_MS);
  const front = extensionPreview ? FULL_BOAT_STERN_X : penX(extensionTime);
  const previewOffset = inspectingFinale ? -FINALE.cameraOut.from.x
    : stage !== null && previewCamX !== null
      ? -mix(CAMERA_TRAVEL, STERN_CAMERA_TRAVEL, previewCamX) : null;
  const travelling = stage === null && extensionTime > 0;
  const offset = moveCamera(ctx, cameraTime, camera ? -camera.x : travelling ? followPen(front) : previewOffset,
    travelling || extensionPreview, halfView, riverProgress, skylineProgress);
  let visibleStage = 0;
  const headVisible = offset >= -halfView - FULL_BOAT.hullTop.anchorX - ctx.lineWidth;
  if (headVisible || !(travelling || extensionPreview)) {
    morphFlowerToEye(ctx, drawing, stage === null ? elapsed : MORPH_MS, drawPath);
    if (MORPH_TARGET === "pendant" && (stage !== null || boatTime >= 0)) {
      drawRings(ctx, EYE.map(world), EYE_RADIUS, 1);
    }
    let remaining = boatTime;
    for (const [index, { ms, draw }] of boatStages.entries()) {
      const progress = stage === null ? unit(remaining / ms) : stage > index ? 1 : 0;
      if (progress === 0) break;
      draw(ctx, progress, stage);
      visibleStage = index + 1;
      remaining -= ms;
    }
  }
  if (travelling || hullPreview) drawFullHull(ctx, front, offset, travelling ? 8 : selectedStage,
    travelling ? extensionTime : null, halfView);
  const finaleGuides = inspectingFinale || camera !== null;
  if (debug && !finaleGuides) drawPathDebug(ctx, visibleStage, offset);
  ctx.restore();
  if (logoElapsed > 0) {
    ctx.save();
    ctx.strokeStyle = drawing.paths[0].color;
    drawFinaleLogo(ctx, logoElapsed, logoStill);
    ctx.restore();
  }
  if (fireworksStill || fireworksElapsed > 0) {
    drawFinaleFireworks(ctx, fireworksElapsed, fireworksStill);
  }
  if (debug && finaleGuides) {
    ctx.save();
    ctx.strokeStyle = drawing.paths[0].color;
    drawFinaleDebug(ctx);
    ctx.restore();
  }
}

function drawPathDebug(ctx, visibleStage, offset) {
  ctx.save();
  ctx.globalAlpha = .14;
  ctx.lineWidth = 1;
  ctx.beginPath();
  const left = -WORLD / 2 - offset;
  const right = WORLD / 2 - offset;
  const gridStep = 100;
  const firstTick = Math.ceil(left / gridStep) * gridStep;
  const rulerY = -440;
  ctx.moveTo(left, rulerY);
  ctx.lineTo(right, rulerY);
  for (let x = firstTick; x <= right; x += gridStep) {
    ctx.moveTo(x, rulerY - 5);
    ctx.lineTo(x, WORLD / 2);
  }
  for (let y = -400; y < WORLD / 2; y += gridStep) {
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
  }
  ctx.stroke();

  ctx.globalAlpha = .55;
  ctx.font = "14px monospace";
  for (let x = firstTick; x <= right; x += gridStep) {
    ctx.strokeText(String(x), x + 4, rulerY - 9);
  }
  const anchors = new Map();
  for (const [key, group] of Object.entries(FULL_BOAT)) {
    const entries = Array.isArray(group) ? group : [group];
    for (const [index, { anchorX }] of entries.entries()) {
      if (anchorX < left || anchorX > right) continue;
      const label = entries.length > 1 ? `${key} ${index + 1}` : key;
      const labels = anchors.get(anchorX) ?? [];
      labels.push(label);
      anchors.set(anchorX, labels);
    }
  }
  const sortedAnchors = [...anchors.entries()].sort(([a], [b]) => a - b);
  for (const [index, [x, labels]] of sortedAnchors.entries()) {
    const y = rulerY + 18 + (index % 3) * 18;
    ctx.beginPath();
    ctx.moveTo(x, rulerY);
    ctx.lineTo(x, y - 3);
    ctx.stroke();
    ctx.strokeText(labels.join(" / "), x + 4, y);
  }
  ctx.strokeText("eye (.42, .30)", world(EYE[0]) + 16, world(EYE[1]) - 12);
  const visibleKeys = boatStages.slice(0, visibleStage).flatMap(({ keys }) => keys);
  if (offset !== 0) visibleKeys.push(...parallaxLayers.map(({ key }) => key));
  for (const key of visibleKeys) {
    const outlines = BOAT_PATHS[key];
    const xScale = key === "hull" || key === "scrolls" ? HULL_WIDTH : 1;
    const layer = parallaxLayers.find((candidate) => candidate.key === key);
    const debugOffset = layer ? offset * (layer.factor - 1) : 0;
    for (const [outlineIndex, [, ...segments]] of outlines.entries()) {
      for (const [segmentIndex, segment] of segments.entries()) {
        for (const [index, label] of ["C1", "C2", "end"].entries()) {
          const x = world(segment[index * 2] * xScale) + debugOffset;
          const y = world(segment[index * 2 + 1]);
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.strokeText(`${key} ${outlineIndex + 1}.${segmentIndex + 1} ${label}`, x + 5, y - 5);
        }
      }
    }
  }
  ctx.restore();
}

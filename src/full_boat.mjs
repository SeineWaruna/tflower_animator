// World X uses the existing preview's centered 1000-unit coordinate system.
// Reference landmarks use pixels in the original 1725 x 280 image.
const REFERENCE_BEAK_X = 49;
const REFERENCE_STERN_X = 1692;
const REFERENCE_HEAD_HEIGHT = 119;
const HEAD_HEIGHT = 474;
const BEAK_X = -380;

const referenceScale = HEAD_HEIGHT / REFERENCE_HEAD_HEIGHT;
const worldX = (referenceX) => BEAK_X + (referenceX - REFERENCE_BEAK_X) * referenceScale;
export const FULL_BOAT_STERN_X = worldX(REFERENCE_STERN_X);
export const FULL_BOAT_MS = 34000;
export const HOLD_END_MS = 2500;

const part = (anchorX, layer) => ({ anchorX, layer, paths: [] });
const place = (referenceX, layer) => part(worldX(referenceX), layer);
const STERN_ROOT_X = worldX(1480);

// The approved head and its existing hull stay in BOAT_PATHS.
export const FULL_BOAT = {
  // Each continuation starts at the matching bow rail and follows its tangent.
  hullTop: {
    ...part(750, 40),
    paths: [[[750, 346], [920, 354, 1650, 366, 2500, 371],
      [3290, 376, 4070, 374, 4610, 365],
      [4910, 360, STERN_ROOT_X - 150, 356, STERN_ROOT_X, 332]]],
  },
  hullBottom: {
    ...part(750, 30),
    paths: [[[750, 470], [1013, 483, 1820, 486, 2500, 488],
      [3280, 490, 4070, 489, 4640, 479],
      [4930, 474, STERN_ROOT_X - 152, 469, STERN_ROOT_X, 447]]],
  },
  hullBand: {
    ...part(750, 31),
    paths: [
      [[750, 373], [851, 377, 1670, 388, 2500, 393],
        [3310, 398, 4110, 396, 4620, 387],
        [4930, 382, STERN_ROOT_X - 150, 379, STERN_ROOT_X, 355]],
      [[750, 450], [966, 455, 1730, 459, 2500, 462],
        [3300, 465, 4110, 464, 4630, 455],
        [4910, 450, STERN_ROOT_X - 150, 446, STERN_ROOT_X, 424]],
    ],
  },
  waterline: {
    ...part(1230, 29),
    paths: [
      [[1230, 476], [1560, 472, 1810, 467, 2190, 468],
        [2790, 468, 3650, 468, 4220, 468],
        [4510, 468, 4820, 462, 5060, 457],
        [4850, 465, 4650, 476, 4210, 480],
        [3650, 485, 2720, 485, 2190, 483],
        [1770, 482, 1480, 478, 1230, 476]],
      horizontal(1600, 4670, 474),
      horizontal(1800, 4380, 477),
      horizontal(2220, 3990, 480),
    ],
  },
  sternTip: {
    ...part(STERN_ROOT_X, 40),
    paths: [
      [[STERN_ROOT_X, 332], [STERN_ROOT_X + 150, 308, 5600, 209, 5780, 96],
        [5900, 21, 5980, -56, 6094, -49],
        [6122, -47, 6146, -35, FULL_BOAT_STERN_X, -31]],
      [[STERN_ROOT_X, 447], [STERN_ROOT_X + 152, 425, 5550, 359, 5740, 231],
        [5880, 137, 5999, 19, 6065, -13],
        [6084, -22, 6092, -8, 6111, -18],
        [6128, -27, 6147, -33, FULL_BOAT_STERN_X, -31]],
      [[STERN_ROOT_X, 355], [STERN_ROOT_X + 150, 331, 5590, 238, 5770, 128],
        [5880, 61, 5960, -20, 6038, -24],
        [6057, -25, 6078, -42, 6063, -38],
        [6052, -35, 6053, -29, 6062, -30]],
      [[STERN_ROOT_X, 424], [STERN_ROOT_X + 150, 402, 5550, 333, 5740, 207],
        [5887, 109, 5971, 15, 6050, -17],
        [6064, -24, 6080, -34, 6096, -36]],
    ],
  },
  spires: [
    [343, 1], [459, .98], [572, 1.023], [715, .99],
    [1099, 1.03], [1245, .985], [1390, 1.01],
  ].map(([x, scale]) => ({ ...place(x, 10), scale })),
  pavilion: place(836, 20),
  rowersLeft: [315, 343, 373, 401, 429, 456, 485, 510, 540, 569, 597, 625, 653,
    683, 710, 739, 768].map((x) => place(x, 22)),
  rowersRight: [1079, 1105, 1133, 1159, 1186, 1213, 1240, 1266, 1293, 1319,
    1347, 1373, 1398].map((x) => place(x, 22)),
  oars: place(315, 24),
  standingFigures: [819, 837, 1041, 1060].map((x) => place(x, 23)),
  bowFigure: { ...place(245, 23), deckY: 290 },
  sternFigures: [1453, 1488, 1524].map((x) => place(x, 23)),
  flagPole: place(1512, 21),
  pennant: place(1512, 21),
  steeringOars: place(1453, 42),
};

function horizontal(start, end, y) {
  return [[start, y], [(2 * start + end) / 3, y, (start + 2 * end) / 3, y, end, y]];
}

function cubic(a, b, c, d, t) {
  const s = 1 - t;
  return s ** 3 * a + 3 * s * s * t * b + 3 * s * t * t * c + t ** 3 * d;
}

function heightAt([start, ...segments], x) {
  let [x0, y0] = start;
  for (const [x1, y1, x2, y2, x3, y3] of segments) {
    if (x <= x3) {
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 20; i++) {
        const t = (lo + hi) / 2;
        if (cubic(x0, x1, x2, x3, t) < x) lo = t;
        else hi = t;
      }
      return cubic(y0, y1, y2, y3, (lo + hi) / 2);
    }
    x0 = x3;
    y0 = y3;
  }
  return y0;
}

function polyline([start, ...points]) {
  let previous = start;
  return [start, ...points.map(([x, y]) => {
    const [fromX, fromY] = previous;
    previous = [x, y];
    return [(2 * fromX + x) / 3, (2 * fromY + y) / 3,
      (fromX + 2 * x) / 3, (fromY + 2 * y) / 3, x, y];
  })];
}

function drawSpire(x, scale, rotation = 0) {
  const deckY = heightAt(FULL_BOAT.hullTop.paths[0], x);
  const tiers = [
    { bottom: -183, height: 49, halfWidth: 58 },
    { bottom: -238, height: 44, halfWidth: 47 },
    { bottom: -288, height: 41, halfWidth: 36 },
    { bottom: -335, height: 36, halfWidth: 27 },
    { bottom: -377, height: 32, halfWidth: 18 },
  ];
  const paths = [
    polyline([[-49, 0], [-49, -9], [-36, -9], [-29, -19], [29, -19],
      [36, -9], [49, -9], [49, 0]]),
    polyline([[-34, -9], [34, -9]]),
    polyline([[-5, -19], [-5, -172], [0, -183], [5, -172], [5, -19]]),
  ];
  for (const [index, { bottom, height, halfWidth }] of tiers.entries()) {
    const top = bottom - height;
    const shoulder = bottom - height * .38;
    paths.push(polyline([[0, top], [halfWidth * .54, top + height * .41],
      [halfWidth, shoulder], [halfWidth * .76, bottom - height * .18],
      [0, bottom], [-halfWidth * .76, bottom - height * .18],
      [-halfWidth, shoulder], [-halfWidth * .54, top + height * .41], [0, top]]));
    paths.push(polyline([[-halfWidth * .70, shoulder], [0, shoulder - height * .19],
      [halfWidth * .70, shoulder]]));
    const nextBottom = tiers[index + 1]?.bottom ?? -416;
    paths.push(polyline([[0, top], [0, nextBottom]]));
  }
  paths.push([[0, -493], [1, -465, 7, -442, 13, -428],
    [9, -421, 4, -417, 0, -416], [-4, -417, -9, -421, -13, -428],
    [-7, -442, -1, -465, 0, -493]]);
  const cos = Math.cos(rotation) * scale;
  const sin = Math.sin(rotation) * scale;
  return paths.map((path) => path.map((points) => {
    const placed = [];
    for (let i = 0; i < points.length; i += 2) {
      const [u, v] = [points[i], points[i + 1]];
      placed.push(x + u * cos - v * sin, deckY + u * sin + v * cos);
    }
    return placed;
  }));
}

for (const spire of FULL_BOAT.spires) {
  spire.paths = drawSpire(spire.anchorX, spire.scale);
}

function drawPavilion(anchorX) {
  const deck = FULL_BOAT.hullTop.paths[0];
  const deckLeft = heightAt(deck, anchorX + 36);
  const deckRight = heightAt(deck, anchorX + 776);
  const placePath = (path) => path.map((points) => points.map((value, i) => {
    if (i % 2 === 0) return anchorX + value;
    const deckFraction = (points[i - 1] - 36) / 740;
    return value + deckLeft + (deckRight - deckLeft) * deckFraction;
  }));
  const frame = (left, top, right, bottom) => polyline([
    [left, top], [right, top], [right, bottom], [left, bottom], [left, top],
  ]);
  const roof = [[0, -553], [8, -542, 26, -546, 47, -551],
    [175, -575, 287, -586, 406, -586], [525, -586, 637, -575, 765, -551],
    [786, -546, 804, -542, 812, -553]];
  const panel = { left: 120, top: -534, right: 692, bottom: -376 };
  const paths = [
    roof,
    roof.map((points) => points.map((value, i) => i % 2 === 1 ? value + 12 : value)),
    polyline([[56, -541], [56, -337], [756, -337], [756, -541]]),
    horizontal(58, 754, -354),
    frame(panel.left, panel.top, panel.right, panel.bottom),
    frame(36, -19, 776, 0),
    frame(49, -40, 763, -19),
    frame(61, -64, 751, -40),
  ];
  for (const x of [80, 279, 524, 732]) {
    paths.push(polyline([[x - 18, -337], [x - 18, -323], [x - 12, -313],
      [x - 12, -81], [x - 18, -73], [x - 18, -64]]));
    paths.push(polyline([[x + 18, -337], [x + 18, -323], [x + 12, -313],
      [x + 12, -81], [x + 18, -73], [x + 18, -64]]));
  }
  for (const [left, right] of [[98, 261], [297, 506], [542, 714]]) {
    for (const [edge, sign] of [[left, 1], [right, -1]]) {
      paths.push([[edge, -330],
        [edge + sign * 12, -301, edge + sign * 45, -268, edge + sign * 30, -218],
        [edge + sign * 20, -181, edge + sign * 3, -129, edge + sign * 11, -64]]);
      paths.push([[edge + sign * 15, -331],
        [edge + sign * 28, -295, edge + sign * 49, -264, edge + sign * 37, -221],
        [edge + sign * 35, -202, edge + sign * 22, -188, edge + sign * 18, -172]]);
      paths.push([[edge + sign * 16, -222],
        [edge + sign * 24, -217, edge + sign * 33, -215, edge + sign * 39, -220]]);
    }
  }

  const latticePaths = [];
  const drop = panel.bottom - panel.top;
  for (const slope of [1, -1]) {
    for (let launch = panel.left - drop; launch <= panel.right + drop; launch += 39) {
      const end = launch + slope * drop;
      const x1 = Math.max(panel.left, Math.min(launch, end));
      const x2 = Math.min(panel.right, Math.max(launch, end));
      if (x1 >= x2) continue;
      latticePaths.push(polyline([[x1, panel.top + slope * (x1 - launch)],
        [x2, panel.top + slope * (x2 - launch)]]));
    }
  }
  return { paths: paths.map(placePath), latticePaths: latticePaths.map(placePath) };
}

Object.assign(FULL_BOAT.pavilion, drawPavilion(FULL_BOAT.pavilion.anchorX));

function drawOar(x, y, angle, scale) {
  const cos = Math.cos(angle) * scale;
  const sin = Math.sin(angle) * scale;
  const place = (path) => path.map((points) => {
    const result = [];
    for (let i = 0; i < points.length; i += 2) {
      const [length, width] = [points[i], points[i + 1]];
      result.push(x + length * cos - width * sin, y + length * sin + width * cos);
    }
    return result;
  });
  return [
    polyline([[-64, 0], [147, 0]]),
    [[147, 0], [154, -3, 161, -9, 176, -9],
      [191, -10, 212, -10, 225, -8], [237, -7, 237, 7, 225, 8],
      [212, 10, 191, 10, 176, 9], [161, 9, 154, 3, 147, 0]],
  ].map(place);
}

function drawRower(x, scale, phase) {
  const deck = FULL_BOAT.hullTop.paths[0];
  const [joinX, joinY] = deck[0];
  const [controlX, controlY] = deck[1];
  const y = x < joinX ? joinY + (x - joinX) * (controlY - joinY) / (controlX - joinX)
    : heightAt(deck, x);
  const angle = (-37.5 + 4 * Math.sin(phase)) * Math.PI / 180;
  const grip = [45, -109];
  const rearGrip = [grip[0] - 23 * Math.cos(angle), grip[1] - 23 * Math.sin(angle)];
  const paths = [
    // Pointed headdress and profile.
    [[3, -140], [11, -143, 18, -154, 24, -167],
      [26, -156, 28, -147, 33, -140], [26, -136, 12, -136, 3, -140]],
    [[7, -138], [4, -132, 7, -119, 16, -116],
      [23, -113, 28, -118, 28, -124], [32, -124, 34, -128, 29, -130],
      [28, -133, 29, -136, 30, -138]],
    [[22, -130], [24, -131, 25, -131, 26, -130]],
    // Leaning torso and a sash above the legs.
    [[12, -119], [2, -114, -6, -101, -10, -85],
      [-14, -70, -22, -52, -24, -40], [-14, -34, -1, -33, 13, -36],
      [14, -55, 14, -78, 21, -98]],
    [[-21, -49], [-10, -45, 1, -42, 13, -44]],
    [[-21, -38], [-23, -25, -27, -10, -29, -5],
      [-35, -3, -38, -2, -38, 0], [-30, 0, -25, 0, -20, 0],
      [-17, -12, -9, -25, -5, -32]],
    [[-5, -32], [-2, -20, 2, -12, 2, -3],
      [7, 0, 15, 0, 21, 0], [20, -5, 15, -6, 12, -8],
      [11, -18, 10, -27, 10, -35]],
    // Both hands meet the oar at rotation-dependent points.
    [[7, -109], [15, -106, 21, -94, 28, -96],
      [34, -98, 39, -104, ...grip]],
    [[1, -103], [9, -99, 13, -89, 21, -88],
      [27, -88, rearGrip[0] + 3, rearGrip[1] + 4, ...rearGrip]],
  ];
  return {
    paths: paths.map((path) => path.map((points) => points.map((value, i) =>
      value * scale + (i % 2 === 0 ? x : y)))),
    oar: drawOar(x + grip[0] * scale, y + grip[1] * scale, angle, scale),
    angle,
  };
}

FULL_BOAT.oars.symbols = [...FULL_BOAT.rowersLeft, ...FULL_BOAT.rowersRight]
  .map((rower, index) => {
    const scale = .98 + (index % 5) * .01;
    const phase = index * .91;
    const { paths, oar, angle } = drawRower(rower.anchorX, scale, phase);
    Object.assign(rower, { paths, scale, phase });
    return { ...part(rower.anchorX, FULL_BOAT.oars.layer), paths: oar, angle };
  });

function sternDeckY(x) {
  const rail = x <= STERN_ROOT_X ? FULL_BOAT.hullTop.paths[0] : FULL_BOAT.sternTip.paths[0];
  return heightAt(rail, x);
}

function drawStandingFigure(x, y, scale, variant, pose = "at rest") {
  const hatTip = [-7, 0, 9, 14][variant % 4];
  const paths = [
    [[-21, -195], [-14, -209, -8, -221, hatTip, -237],
      [hatTip + 7, -226, 14, -205, 21, -195], [10, -190, -9, -190, -21, -195]],
    [[-15, -191], [-16, -172, -9, -160, 1, -159],
      [11, -158, 18, -170, 17, -180], [24, -180, 24, -184, 17, -187],
      [17, -188, 16, -190, 16, -192]],
    [[-8, -159], [-30, -154, -29, -121, -30, -101], [-30, -83, -31, -62, -28, -51],
      [-13, -44, 14, -45, 29, -51], [27, -79, 28, -104, 25, -135],
      [24, -148, 14, -155, 8, -160]],
    [[-27, -51], [-26, -35, -23, -19, -24, -6],
      [-34, -4, -36, -2, -36, 0], [-27, 0, -19, 0, -14, 0],
      [-12, -16, -10, -30, -8, -47]],
    [[9, -46], [12, -33, 14, -20, 15, -6], [21, -5, 27, -4, 29, 0],
      [20, 0, 15, 0, 9, 0], [3, -8, 0, -22, -1, -39]],
    variant % 2 === 0
      ? [[-21, -144], [-9, -125, 8, -108, 26, -103]]
      : [[-29, -77], [-11, -71, 12, -72, 28, -78]],
  ];
  if (pose === "at rest") {
    paths.push([[-22, -136], [-24, -113, -22, -91, -19, -72]]);
    paths.push([[20, -136], [23, -113, 23, -91, 25, -74]]);
  } else {
    const raised = pose === "raised paddles";
    const grip = raised ? [63, -174] : [43, -135];
    paths.push([[16, -146], [26, -140, 30, -155, 37, -156],
      [46, -158, grip[0] - 4, grip[1] + 8, ...grip]]);
    paths.push([[-12, -147], [-1, -132, 19, -130, 29, -134],
      [36, -141, grip[0] - 3, grip[1] + 13, grip[0] - 5, grip[1] + 11]]);
    if (raised) {
      paths.push(polyline([[59, -163], [69, -199]]), polyline([[72, -168], [90, -209]]));
      paths.push([[69, -199], [61, -211, 66, -232, 77, -242],
        [83, -228, 78, -209, 69, -199]]);
      paths.push([[90, -209], [85, -221, 93, -238, 104, -246],
        [107, -233, 99, -215, 90, -209]]);
    }
  }
  return paths.map((path) => path.map((points) => points.map((value, i) =>
    value * scale + (i % 2 === 0 ? x : y))));
}

for (const [index, figure] of FULL_BOAT.standingFigures.entries()) {
  figure.paths = drawStandingFigure(figure.anchorX, sternDeckY(figure.anchorX), .93, index);
}
const { bowFigure, sternFigures, flagPole, pennant, steeringOars } = FULL_BOAT;
bowFigure.paths = drawStandingFigure(bowFigure.anchorX, bowFigure.deckY, .71, 2, "raised paddles");
steeringOars.symbols = [];
for (const [index, figure] of sternFigures.entries()) {
  const x = figure.anchorX;
  const y = sternDeckY(x);
  const scale = index === 2 ? 1 : .93;
  const steering = index < 2;
  figure.paths = drawStandingFigure(x, y, scale, index + 1, steering ? "steering" : "at rest");
  if (steering) {
    const gripX = x + 43 * scale;
    const gripY = y - 135 * scale;
    const dx = x + 290 - gripX;
    const dy = [484, 464][index] - gripY;
    const angle = Math.atan2(dy, dx);
    const paths = drawOar(gripX, gripY, angle, Math.hypot(dx, dy) / 234);
    steeringOars.symbols.push({ ...part(x, steeringOars.layer), paths });
  }
}
const flagX = flagPole.anchorX;
const flagY = sternDeckY(flagX);
const flagTop = flagY - 374;
flagPole.paths = [
  polyline([[flagX, flagY], [flagX, flagTop], [flagX + 8, flagTop + 3], [flagX + 8, flagY - 4]]),
  polyline([[flagX - 16, flagY - 5], [flagX + 22, flagY - 5]]),
];
pennant.paths = [
  [[flagX + 8, flagTop + 17], [flagX + 56, flagTop + 24, flagX + 85, flagTop - 2, flagX + 136, flagTop + 15],
    [flagX + 120, flagTop + 25, flagX + 103, flagTop + 38, flagX + 110, flagTop + 42],
    [flagX + 117, flagTop + 47, flagX + 130, flagTop + 52, flagX + 141, flagTop + 62],
    [flagX + 97, flagTop + 50, flagX + 65, flagTop + 89, flagX + 8, flagTop + 81]],
  [[flagX + 25, flagTop + 49], [flagX + 46, flagTop + 53, flagX + 67, flagTop + 41, flagX + 85, flagTop + 39]],
];

function buildScrolls() {
  const [upper, lower] = FULL_BOAT.hullBand.paths;
  const [, , sternUpper, sternLower] = FULL_BOAT.sternTip.paths;
  const edgesAt = (x) => x < STERN_ROOT_X
    ? [heightAt(upper, x), heightAt(lower, x)]
    : [heightAt(sternUpper, x), heightAt(sternLower, x)];
  const centerAt = (x) => edgesAt(x).reduce((sum, edge) => sum + edge, 0) / 2;
  const paths = [];
  // The first step matches the last bow scroll. A narrower stern packs curls closer.
  for (let x = 752; x < 6005;) {
    const [top, bottom] = edgesAt(x);
    const rotation = Math.atan2(centerAt(x + 2) - centerAt(x - 2), 4);
    const cruiseScale = 33 + 9 * Math.min(1, (x - 752) / 1800);
    const scale = Math.min(cruiseScale, (bottom - top) * Math.cos(rotation) * .72);
    paths.push(...kranok(x, (top + bottom) / 2, scale, rotation));
    x += Math.max(24, scale * 1.68);
  }
  return paths;
}

FULL_BOAT.hullBand.ornamentPaths = buildScrolls();
FULL_BOAT.ripples = {
  ...part(822, 28),
  paths: Array.from({ length: 28 }, (_, i) => {
    const x = 822 + i * 154 + (i % 3) * 11;
    const width = 34 + (i % 4) * 12;
    const y = Math.min(496, heightAt(FULL_BOAT.hullBottom.paths[0], x) + 10 + (i % 2) * 8);
    return [[x, y], [x + width * .25, y - 2.8, x + width * .72, y + 2.8, x + width, y]];
  }),
};

export function penX(elapsed) {
  const time = Math.max(0, Math.min(1, elapsed / FULL_BOAT_MS));
  const ramp = .12;
  // Ease into a constant cruise speed, then mirror the acceleration at the stern.
  const distance = time < ramp ? time ** 2 / (2 * ramp * (1 - ramp))
    : time > 1 - ramp ? 1 - (1 - time) ** 2 / (2 * ramp * (1 - ramp))
    : (time - ramp / 2) / (1 - ramp);
  const start = FULL_BOAT.hullTop.anchorX;
  return start + distance * (FULL_BOAT_STERN_X - start);
}

// Invert the same pen profile when assigning the reveal time of each anchor.
export function penTimeAt(x) {
  if (x <= FULL_BOAT.hullTop.anchorX) return 0;
  if (x >= FULL_BOAT_STERN_X) return FULL_BOAT_MS;
  let lo = 0;
  let hi = FULL_BOAT_MS;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (penX(mid) < x) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
import { kranok } from "./kranok.mjs";

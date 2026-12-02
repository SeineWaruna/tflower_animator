const TILE_WIDTH = 440;
const FIRST_TILE_X = { temple: 140, river: 490 };
const tiles = { temple: new Map(), river: new Map() };

function randomForTile(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const templeProfiles = [
  // Prang, stupa, and tiered roof. Points describe the left half from base to tip.
  [[1, 0], [1, .14], [.78, .14], [.78, .28], [.58, .28], [.51, .47],
    [.35, .47], [.29, .67], [.13, .76], [0, 1]],
  [[1, 0], [1, .15], [.72, .15], [.62, .31], [.47, .38], [.34, .51],
    [.26, .62], [.15, .81], [0, 1]],
  [[.8, 0], [.8, .25], [1, .25], [.41, .54], [.67, .54],
    [.26, .76], [.40, .76], [0, 1]],
];

function templeTile(start, random) {
  return Array.from({ length: 3 }, (_, i) => {
    const profile = templeProfiles[(i + Math.floor(random() * 3)) % 3];
    const x = start + 72 + i * 140 + (random() - .5) * 46;
    const y = 393 + random() * 8;
    const halfWidth = 23 + random() * 23;
    const height = 70 + random() * 75;
    return [
      ...profile.map(([dx, h]) => [x - dx * halfWidth, y - h * height]),
      ...profile.slice(0, -1).reverse().map(([dx, h]) => [x + dx * halfWidth, y - h * height]),
    ];
  });
}

function riverTile(start, random) {
  return Array.from({ length: 4 }, (_, i) => {
    const left = start + 12 + random() * 68;
    const width = 235 + random() * 104;
    const y = 410 + i * 21 + (random() - .5) * 11;
    const rise = 3 + random() * 8;
    return [
      [left, y],
      [left + width * .19, y - rise, left + width * .34, y + rise, left + width * .5, y],
      [left + width * .68, y - rise, left + width * .84, y + rise, left + width, y],
    ];
  });
}

export function traceParallaxTiles(ctx, key, left, right, west = false) {
  const origin = FIRST_TILE_X[key];
  const firstVisible = Math.floor((left - origin) / TILE_WIDTH);
  const lastVisible = Math.floor((right - origin) / TILE_WIDTH);
  const first = west ? firstVisible : Math.max(0, firstVisible);
  const last = west ? Math.min(-2, lastVisible) : lastVisible;
  for (let index = first; index <= last; index++) {
    if (!tiles[key].has(index)) {
      const random = randomForTile(20261201 + index * 997 + (key === "river" ? 41 : 0));
      const start = origin + index * TILE_WIDTH;
      tiles[key].set(index, key === "temple" ? templeTile(start, random) : riverTile(start, random));
    }
    for (const [start, ...segments] of tiles[key].get(index)) {
      ctx.moveTo(...start);
      for (const points of segments) {
        if (key === "temple") ctx.lineTo(...points);
        else ctx.bezierCurveTo(...points);
      }
    }
  }
}

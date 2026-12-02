const VIEW_SIZE = 1000;
export const MAX_FIREWORK_SPARKS = 600;
const TAU = Math.PI * 2;
const COLORS = ["#f8cb79", "#f29cbc", "#cfe3ff"];
const GLOW_LEVELS = 4;
const TYPES = {
  peony: { count: 54, duration: 1760, spread: .54, gravity: 19, trail: .09 },
  ring: { count: 36, duration: 1690, spread: .06, gravity: 8, trail: .055 },
  willow: { count: 46, duration: 1910, spread: .39, gravity: 60, trail: .18 },
};

function randomFrom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function launchFirework(x, y, type, delay) {
  const left = x < .5;
  const edgeRoom = left ? Math.min(x - .012, .14 - x) : Math.min(x - .86, .988 - x);
  const radius = edgeRoom * .94;
  const rocketMs = 550 + Math.round(100 * Math.abs(Math.sin(delay * .1 + y * 10)));
  return { x, y, type, delay, radius, rocketMs };
}

export function buildFireworkLayout(volleyMs, holdMs) {
  const left = [
    launchFirework(.076, .157, "peony", 0),
    launchFirework(.071, .264, "ring", 820),
    launchFirework(.082, .345, "willow", 1640),
  ];
  const right = [
    launchFirework(.926, .210, "ring", 410),
    launchFirework(.926, .327, "peony", 1230),
    launchFirework(.921, .129, "willow", 2050),
  ];
  const random = randomFrom(41097);
  const types = ["peony", "ring", "willow"];
  let delay = volleyMs;
  while (delay < volleyMs + holdMs) {
    delay += 1200 + random() * 800;
    const side = random() < .5 ? left : right;
    const x = (side === left ? .069 : .918) + random() * .012;
    const y = .135 + random() * .20;
    const event = launchFirework(x, y, types[Math.floor(random() * types.length)], delay);
    if (delay + event.rocketMs + TYPES[event.type].duration <= volleyMs + holdMs) side.push(event);
  }
  return { left, right };
}

const screen = (value) => (value - .5) * VIEW_SIZE;
const unit = (value) => Math.max(0, Math.min(1, value));

export function makeFireworkRenderer(layout, volleyMs, holdMs) {
  const events = [...layout.left, ...layout.right].sort((a, b) => a.delay - b.delay);
  const rayX = new Float32Array(MAX_FIREWORK_SPARKS);
  const rayY = new Float32Array(MAX_FIREWORK_SPARKS);
  const sparkStyle = new Uint8Array(MAX_FIREWORK_SPARKS);
  const headX = new Float32Array(MAX_FIREWORK_SPARKS);
  const headY = new Float32Array(MAX_FIREWORK_SPARKS);
  const tailX = new Float32Array(MAX_FIREWORK_SPARKS);
  const tailY = new Float32Array(MAX_FIREWORK_SPARKS);
  const fade = new Uint8Array(MAX_FIREWORK_SPARKS);
  const active = new Uint16Array(MAX_FIREWORK_SPARKS);
  const bins = new Uint16Array(COLORS.length * GLOW_LEVELS);
  let nextSlot = 0;
  for (let i = 0; i < events.length; i++) {
    const event = events[i];
    const type = TYPES[event.type];
    const random = randomFrom(9029 + i * 7253);
    const color = i % COLORS.length;
    const start = nextSlot;
    const count = Math.min(type.count, MAX_FIREWORK_SPARKS - start);
    event.spark = {
      start, count, color, x: screen(event.x), y: screen(event.y), duration: type.duration,
      burstAt: event.delay + event.rocketMs, gravity: type.gravity,
      trail: type.trail, distance: event.radius * VIEW_SIZE, launchY: screen(.485),
      curve: (event.x < .5 ? -1 : 1) * (6 + random() * 9),
    };
    for (let j = 0; j < count; j++, nextSlot++) {
      const angle = (j + (random() - .5) * type.spread) / count * TAU;
      const distance = event.spark.distance * (1 - type.spread * random());
      rayX[nextSlot] = Math.cos(angle) * distance;
      rayY[nextSlot] = Math.sin(angle) * distance * (event.type === "willow" ? .82 : 1);
      sparkStyle[nextSlot] = random() < .23 ? (color + 1 + (j % 2)) % COLORS.length : color;
    }
  }

  function drawRocket(ctx, progress, spark) {
    const { x, y, launchY, curve, color } = spark;
    const first = Math.max(0, progress - .23);
    ctx.strokeStyle = COLORS[color];
    ctx.lineWidth = .95;
    ctx.globalAlpha = .45;
    ctx.beginPath();
    for (let i = 0; i <= 5; i++) {
      const t = first + i * (progress - first) / 5;
      const px = x + Math.sin(Math.PI * t) * curve;
      const py = launchY + (y - launchY) * t * (2 - t);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    const tipX = x + Math.sin(Math.PI * progress) * curve;
    const tipY = launchY + (y - launchY) * progress * (2 - progress);
    ctx.globalAlpha = .18;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 3.6, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = .88;
    ctx.fillStyle = COLORS[color];
    ctx.beginPath();
    ctx.arc(tipX, tipY, 1.05, 0, TAU);
    ctx.fill();
  }

  return function drawFireworks(ctx, time, still = false) {
    const show = still || (time >= 0 && time <= volleyMs + holdMs);
    if (!show) return 0;
    let count = 0;
    bins.fill(0);
    ctx.save();
    for (let i = 0; i < events.length; i++) {
      const event = events[i];
      const spark = event.spark;
      if (still && event.delay >= volleyMs) continue;
      if (!still && time >= event.delay && time < spark.burstAt) {
        drawRocket(ctx, unit((time - event.delay) / event.rocketMs), spark);
        continue;
      }
      const t = still ? .38 : (time - spark.burstAt) / spark.duration;
      if (t < 0 || t >= 1) continue;
      const previous = Math.max(0, t - spark.trail);
      const travel = 1 - (1 - t) ** 2.1;
      const tailTravel = 1 - (1 - previous) ** 2.1;
      const drop = spark.gravity * t * t;
      const tailDrop = spark.gravity * previous * previous;
      const level = Math.min(GLOW_LEVELS - 1, Math.floor((1 - t) * GLOW_LEVELS));
      for (let j = spark.start; j < spark.start + spark.count; j++) {
        active[count++] = j;
        headX[j] = spark.x + rayX[j] * travel;
        headY[j] = spark.y + rayY[j] * travel + drop;
        tailX[j] = spark.x + rayX[j] * tailTravel;
        tailY[j] = spark.y + rayY[j] * tailTravel + tailDrop;
        fade[j] = level;
        bins[sparkStyle[j] * GLOW_LEVELS + level]++;
      }
      if (t < .16) {
        ctx.globalAlpha = .23 * (1 - t / .16);
        ctx.lineWidth = .95;
        ctx.strokeStyle = COLORS[spark.color];
        ctx.beginPath();
        ctx.arc(spark.x, spark.y, 3 + t * 48, 0, TAU);
        ctx.stroke();
      }
    }
    for (let color = 0; color < COLORS.length && count > 0; color++) {
      ctx.strokeStyle = COLORS[color];
      ctx.fillStyle = COLORS[color];
      for (let level = 0; level < GLOW_LEVELS; level++) {
        if (!bins[color * GLOW_LEVELS + level]) continue;
        // Trails are batched by colour and brightness, with a dimmer tail segment.
        const brightness = (level + .10) / GLOW_LEVELS;
        ctx.lineWidth = .8;
        ctx.globalAlpha = brightness * .28;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const j = active[i];
          if (sparkStyle[j] !== color || fade[j] !== level) continue;
          ctx.moveTo(tailX[j], tailY[j]);
          ctx.lineTo((tailX[j] + headX[j]) / 2, (tailY[j] + headY[j]) / 2);
        }
        ctx.stroke();
        ctx.lineWidth = 1.05;
        ctx.globalAlpha = brightness * .82;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const j = active[i];
          if (sparkStyle[j] !== color || fade[j] !== level) continue;
          ctx.moveTo((tailX[j] + headX[j]) / 2, (tailY[j] + headY[j]) / 2);
          ctx.lineTo(headX[j], headY[j]);
        }
        ctx.stroke();
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const j = active[i];
          if (sparkStyle[j] !== color || fade[j] !== level || j % 3 !== 0) continue;
          ctx.moveTo(headX[j] + .72, headY[j]);
          ctx.arc(headX[j], headY[j], .72, 0, TAU);
        }
        ctx.fill();
      }
    }
    ctx.restore();
    return count;
  };
}

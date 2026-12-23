// Persistent juice stains on the background.
// Each splat is generated once as a set of shapes and drawn directly below the
// game layers. Its opacity eases from 1 down to 0 (slow at first, then fast)
// and the decal is removed at the end so no faint trace lingers.

const FADE_DURATION = 1000;
const MAX_DECALS = 24;

const rand = (min, max) => min + Math.random() * (max - min);

function parseColor(color) {
  if (typeof color !== 'string') return [255, 255, 255];
  let hex = color.replace('#', '');
  if (hex.length === 3) {
    hex = hex.split('').map((c) => c + c).join('');
  }
  if (hex.length !== 6) return [255, 255, 255];
  const value = parseInt(hex, 16);
  if (Number.isNaN(value)) return [255, 255, 255];
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mixColor(rgb, target, amount) {
  return [
    Math.round(rgb[0] + (target[0] - rgb[0]) * amount),
    Math.round(rgb[1] + (target[1] - rgb[1]) * amount),
    Math.round(rgb[2] + (target[2] - rgb[2]) * amount),
  ];
}

const rgba = (rgb, alpha) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;

function createBlob(ox, oy, radius) {
  const n = 10;
  const points = [];
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const rr = radius * rand(0.66, 1.08);
    points.push([ox + Math.cos(a) * rr, oy + Math.sin(a) * rr]);
  }
  return points;
}

function fillBlobPath(ctx, points) {
  const n = points.length;
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const start = mid(points[n - 1], points[0]);
  ctx.beginPath();
  ctx.moveTo(start[0], start[1]);
  for (let i = 0; i < n; i += 1) {
    const p = points[i];
    const m = mid(p, points[(i + 1) % n]);
    ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]);
  }
  ctx.closePath();
  ctx.fill();
}

export class SplatLayer {
  constructor(ctx) {
    this.ctx = ctx;
    this.decals = [];
  }

  clear() {
    this.decals.length = 0;
  }

  stamp(x, y, color, angle = 0, scale = 1) {
    if (!color) return;
    const s = Math.max(0.4, scale || 1);
    const rad = (angle || 0) * Math.PI / 180;
    const base = parseColor(color);
    const light = mixColor(base, [255, 255, 255], 0.55);
    const shapes = [];

    // Thin, lightly tinted outer edge so the stain blends into the background.
    shapes.push({
      points: createBlob(rand(-5, 5) * s, rand(-4, 4) * s, rand(32, 42) * s),
      color: base,
      alpha: 0.14,
    });
    shapes.push({
      points: createBlob(rand(-12, 12) * s, rand(-8, 8) * s, rand(36, 48) * s),
      color: base,
      alpha: 0.1,
    });

    // Bright central puddle with a wet highlight.
    const r = rand(17, 25) * s;
    shapes.push({ points: createBlob(0, 0, r), color: base, alpha: 0.56 });
    shapes.push({
      points: createBlob(rand(-7, 7) * s, rand(-5, 5) * s, r * rand(0.55, 0.75)),
      color: base,
      alpha: 0.4,
    });
    shapes.push({
      x: -r * rand(0.24, 0.38),
      y: -r * rand(0.24, 0.38),
      rx: r * rand(0.28, 0.44),
      ry: r * rand(0.22, 0.32),
      rotation: rand(-0.5, 0.5),
      color: light,
      alpha: 0.48,
    });

    // Long smears that follow the slash and make the splat feel directional.
    const streakCount = Math.round((4 + Math.random() * 4) * (0.65 + 0.35 * s));
    for (let i = 0; i < streakCount; i += 1) {
      const side = Math.random() < 0.5 ? 1 : -1;
      const dist = rand(22, 84) * s;
      shapes.push({
        x: side * dist,
        y: rand(-12, 12) * s * (dist / (84 * s)),
        rx: rand(9, 30) * s * Math.max(0.3, 1 - dist / (160 * s)),
        ry: rand(2, 5.4) * (0.75 + 0.25 * s),
        rotation: rand(-0.25, 0.25),
        color: base,
        alpha: rand(0.28, 0.46),
      });
    }

    // Round droplets spraying outwards, stretched slightly along their path.
    const dropCount = Math.round((10 + Math.random() * 8) * s);
    for (let i = 0; i < dropCount; i += 1) {
      const alongCut = Math.random() < 0.6;
      const dir = alongCut
        ? (Math.random() < 0.5 ? 0 : Math.PI) + rand(-0.55, 0.55)
        : rand(0, Math.PI * 2);
      const dist = rand(24, 118) * s;
      const size = rand(1.8, 5.8) *
        (0.7 + 0.3 * s) *
        Math.max(0.25, 1 - dist / (220 * s));
      shapes.push({
        x: Math.cos(dir) * dist,
        y: Math.sin(dir) * dist,
        rx: size * rand(1.1, 2.4),
        ry: size,
        rotation: dir,
        color: Math.random() < 0.22 ? light : base,
        alpha: rand(0.36, 0.58),
      });
    }

    // Fine mist specks scattered further away.
    const speckCount = Math.round((10 + Math.random() * 8) * s);
    for (let i = 0; i < speckCount; i += 1) {
      const dir = rand(0, Math.PI * 2);
      const dist = rand(42, 160) * s;
      shapes.push({
        x: Math.cos(dir) * dist,
        y: Math.sin(dir) * dist,
        rx: rand(0.7, 2),
        ry: rand(0.7, 2),
        rotation: 0,
        color: base,
        alpha: rand(0.28, 0.42),
      });
    }

    this.decals.push({
      x,
      y,
      rotation: rad,
      born: performance.now(),
      shapes,
    });
    if (this.decals.length > MAX_DECALS) this.decals.shift();
  }

  update(now) {
    const decals = this.decals;
    for (let i = decals.length - 1; i >= 0; i -= 1) {
      if (now - decals[i].born >= FADE_DURATION) decals.splice(i, 1);
    }
  }

  draw(ctx) {
    const decals = this.decals;
    if (!decals.length) return;
    const now = performance.now();

    for (let i = decals.length - 1; i >= 0; i -= 1) {
      const decal = decals[i];
      const age = now - decal.born;
      if (age >= FADE_DURATION) {
        decals.splice(i, 1);
        continue;
      }
      // Ease-in fade: slow at first, accelerating towards the end.
      const t = age / FADE_DURATION;
      const fade = 1 - t * t;

      ctx.save();
      ctx.translate(decal.x, decal.y);
      ctx.rotate(decal.rotation);
      ctx.globalAlpha = fade;
      for (let j = 0; j < decal.shapes.length; j += 1) {
        const shape = decal.shapes[j];
        ctx.fillStyle = rgba(shape.color, shape.alpha);
        if (shape.points) {
          fillBlobPath(ctx, shape.points);
        } else {
          ctx.beginPath();
          ctx.ellipse(
            shape.x,
            shape.y,
            Math.max(0.8, shape.rx),
            Math.max(0.8, shape.ry),
            shape.rotation,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }
}

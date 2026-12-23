// Persistent juice stains on the background.
// Splats are stamped into an offscreen canvas in logical coordinates, then
// composited between the background image and the game layers. The whole
// layer is faded with destination-out and cleared once the round goes quiet.

const FADE_TAU = 4200;
const FADE_INTERVAL = 100;
const CLEAR_AFTER = 9000;

const rand = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export class SplatLayer {
  constructor(ctx) {
    this.ctx = ctx;
    this.canvas = document.createElement('canvas');
    this.g = this.canvas.getContext('2d');
    this.ratio = 1;
    this.originX = 0;
    this.originY = 0;
    this.width = 0;
    this.height = 0;
    this.active = false;
    this.lastStamp = 0;
    this.lastFade = 0;
    this.syncSize();
  }

  syncSize() {
    const v = this.ctx.view;
    const originX = Math.floor(v.left);
    const originY = Math.floor(v.top);
    const width = Math.max(1, Math.ceil(v.right) - originX);
    const height = Math.max(1, Math.ceil(v.bottom) - originY);
    if (
      originX === this.originX &&
      originY === this.originY &&
      width === this.width &&
      height === this.height
    ) return;
    const ratio = Math.min(2, Math.max(1, (v.scale || 1) * (v.dpr || 1)));
    this.originX = originX;
    this.originY = originY;
    this.width = width;
    this.height = height;
    this.ratio = ratio;
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.clear();
  }

  clear() {
    const g = this.g;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.restore();
    this.active = false;
  }

  stamp(x, y, color, angle = 0) {
    if (!color) return;
    this.syncSize();
    const g = this.g;
    const rad = (angle || 0) * Math.PI / 180;

    g.save();
    g.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    g.translate(x - this.originX, y - this.originY);
    // Local +x follows the blade direction, so streaks smear along the cut.
    g.rotate(rad);
    g.fillStyle = color;

    this.drawBlob(g);
    this.drawStreaks(g);
    this.drawDroplets(g);
    this.drawSpecks(g);

    g.restore();
    this.active = true;
    this.lastStamp = performance.now();
  }

  // Irregular central puddle built from a few overlapping soft blobs.
  drawBlob(g) {
    const count = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < count; i += 1) {
      const ox = i === 0 ? 0 : rand(-14, 14);
      const oy = i === 0 ? 0 : rand(-11, 11);
      const r = i === 0 ? rand(20, 30) : rand(10, 20);
      g.globalAlpha = i === 0 ? 0.72 : 0.55;
      this.fillBlob(g, ox, oy, r);
    }
  }

  fillBlob(g, ox, oy, radius) {
    const n = 10;
    const points = [];
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      const rr = radius * rand(0.62, 1.12);
      points.push([ox + Math.cos(a) * rr, oy + Math.sin(a) * rr]);
    }
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const start = mid(points[n - 1], points[0]);
    g.beginPath();
    g.moveTo(start[0], start[1]);
    for (let i = 0; i < n; i += 1) {
      const p = points[i];
      const m = mid(p, points[(i + 1) % n]);
      g.quadraticCurveTo(p[0], p[1], m[0], m[1]);
    }
    g.closePath();
    g.fill();
  }

  // Long smears that follow the slash and make the splat feel directional.
  drawStreaks(g) {
    const count = 4 + Math.floor(Math.random() * 5);
    for (let i = 0; i < count; i += 1) {
      const side = Math.random() < 0.5 ? 1 : -1;
      const dist = rand(24, 88);
      const x = side * dist;
      const y = rand(-14, 14) * (dist / 88);
      const length = rand(10, 34) * (1 - dist / 160);
      const width = rand(2.2, 6);
      g.globalAlpha = rand(0.4, 0.65);
      g.save();
      g.translate(x, y);
      g.rotate(rand(-0.25, 0.25));
      g.beginPath();
      g.ellipse(0, 0, Math.max(2, length), Math.max(1.2, width), 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }

  // Round droplets spraying outwards, stretched slightly along their path.
  drawDroplets(g) {
    const count = 10 + Math.floor(Math.random() * 9);
    for (let i = 0; i < count; i += 1) {
      const alongCut = Math.random() < 0.6;
      const dir = alongCut
        ? (Math.random() < 0.5 ? 0 : Math.PI) + rand(-0.55, 0.55)
        : rand(0, Math.PI * 2);
      const dist = rand(26, 125);
      const x = Math.cos(dir) * dist;
      const y = Math.sin(dir) * dist;
      const size = rand(1.6, 6.2) * (1 - dist / 210);
      const stretch = rand(1.1, 2.6);
      g.globalAlpha = rand(0.45, 0.72);
      g.save();
      g.translate(x, y);
      g.rotate(dir);
      g.beginPath();
      g.ellipse(0, 0, Math.max(1, size * stretch), Math.max(0.8, size), 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }

  // Fine mist specks scattered further away.
  drawSpecks(g) {
    const count = 12 + Math.floor(Math.random() * 10);
    g.globalAlpha = 0.45;
    for (let i = 0; i < count; i += 1) {
      const dir = rand(0, Math.PI * 2);
      const dist = rand(45, 170);
      g.beginPath();
      g.arc(
        Math.cos(dir) * dist,
        Math.sin(dir) * dist,
        rand(0.7, 2.2),
        0,
        Math.PI * 2,
      );
      g.fill();
    }
  }

  update(now) {
    if (!this.active) return;
    if (now - this.lastStamp > CLEAR_AFTER) {
      this.clear();
      return;
    }
    const dt = now - this.lastFade;
    if (dt < FADE_INTERVAL) return;
    this.lastFade = now;

    const g = this.g;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = 1;
    g.fillStyle = `rgba(0,0,0,${1 - Math.exp(-dt / FADE_TAU)})`;
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    g.restore();
  }

  draw(ctx) {
    this.syncSize();
    if (!this.active) return;
    ctx.drawImage(
      this.canvas,
      this.originX,
      this.originY,
      this.width,
      this.height,
    );
  }
}

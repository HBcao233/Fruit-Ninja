import { CircleSprite } from '../core/sprites.js';
import { exponentialCo, quadraticCo } from '../core/tween.js';

const DURATION = 1500;
const COUNT = 10;
const RADIUS = 10;

class JuiceDrop {
  constructor(juice, x, y, color, scale = 1) {
    this.juice = juice;
    this.originX = x;
    this.originY = y;
    this.color = color;
    const s = Math.sqrt(Math.max(0.4, scale));
    this.distance = (Math.floor(Math.random() * 200) + 100) * s;
    this.radius = RADIUS * (0.7 + 0.3 * s);
    this.dir = Math.floor(Math.random() * 360) * Math.PI / 180;
    this.circle = null;
  }

  render() {
    this.circle = new CircleSprite(
      this.juice.ctx.layers,
      'juice',
      this.originX,
      this.originY,
      this.radius,
      this.color,
    );
  }

  sputter() {
    this.juice.ctx.timelines.juice.createTask({
      start: 0,
      duration: DURATION,
      object: this,
      onTimeUpdate: this.onTimeUpdate,
      onTimeEnd: this.onTimeEnd,
    });
  }

  onTimeUpdate(time) {
    const distance = exponentialCo(time, 0, this.distance, DURATION);
    const x = this.originX + distance * Math.cos(this.dir);
    const y = this.originY + distance * Math.sin(this.dir) +
      quadraticCo(time, 0, 200, DURATION);
    const scale = exponentialCo(time, 1, -1, DURATION);
    this.circle.attr({ cx: x, cy: y }).scale(scale, scale);
  }

  onTimeEnd() {
    this.circle.remove();
  }
}

export class JuiceFactory {
  constructor(ctx, splat) {
    this.ctx = ctx;
    this.splat = splat;
  }

  create(x, y, color, angle, scale = 1) {
    if (!color) return;
    const s = Math.max(0.4, scale || 1);
    if (this.splat) this.splat.stamp(x, y, color, angle, s);
    const count = Math.max(1, Math.round(COUNT * s));
    for (let i = 0; i < count; i += 1) {
      this.createOne(x, y, color, s);
    }
  }

  createOne(x, y, color, scale) {
    if (!color) return;
    const drop = new JuiceDrop(this, x, y, color, scale);
    drop.render();
    drop.sputter();
  }
}

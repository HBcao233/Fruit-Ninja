import { CircleSprite } from '../core/sprites.js';
import { exponentialCo, quadraticCo } from '../core/tween.js';

const DURATION = 1500;
const COUNT = 10;
const RADIUS = 10;

class JuiceDrop {
  constructor(juice, x, y, color) {
    this.juice = juice;
    this.originX = x;
    this.originY = y;
    this.color = color;
    this.distance = Math.floor(Math.random() * 200) + 100;
    this.radius = RADIUS;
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

  create(x, y, color, angle) {
    if (!color) return;
    if (this.splat) this.splat.stamp(x, y, color, angle);
    for (let i = 0; i < COUNT; i += 1) {
      this.createOne(x, y, color);
    }
  }

  createOne(x, y, color) {
    if (!color) return;
    const drop = new JuiceDrop(this, x, y, color);
    drop.render();
    drop.sputter();
  }
}

import { PolygonSprite, RectSprite } from '../core/sprites.js';

const LIGHT_COUNT = 10;
const PI = Math.PI;

function shuffleIndexes() {
  const pool = [];
  for (let i = 0; i < LIGHT_COUNT; i += 1) pool.push(i);
  const result = [];
  while (pool.length) {
    const index = Math.floor(Math.random() * pool.length);
    result.push(pool.splice(index, 1)[0]);
  }
  return result;
}

export class LightShow {
  constructor(ctx) {
    this.ctx = ctx;
    this.lights = [];
  }

  start(boom) {
    const x = boom.originX;
    const y = boom.originY;
    const order = shuffleIndexes();
    let time = 0;

    for (let i = LIGHT_COUNT - 1; i >= 0; i -= 1) {
      time += 100;
      const r = order[i];
      this.ctx.timelines.default.setTimeout(() => this.build(x, y, r), time);
    }

    this.ctx.timelines.default.setTimeout(() => this.overWhiteLight(), time + 100);
  }

  build(x, y, r) {
    let a1 = r * 36 + Math.floor(Math.random() * 10);
    const a2 = a1 + 5;
    a1 = PI * a1 / 180;
    const a2Rad = PI * a2 / 180;
    const { logicalWidth, logicalHeight } = this.ctx.view;
    const reach = Math.hypot(logicalWidth, logicalHeight);

    const x1 = x + reach * Math.cos(a1);
    const y1 = y + reach * Math.sin(a1);
    const x2 = x + reach * Math.cos(a2Rad);
    const y2 = y + reach * Math.sin(a2Rad);

    const polygon = new PolygonSprite(
      this.ctx.layers,
      'light',
      [[x, y], [x1, y1], [x2, y2]],
      '#fff',
    );
    this.lights.push(polygon);
  }

  overWhiteLight() {
    this.ctx.events.emit('overWhiteLight.show');
    this.removeLights();

    const duration = 4000;
    const v = this.ctx.view;
    const mask = new RectSprite(
      this.ctx.layers,
      'mask',
      v.left,
      v.top,
      v.logicalWidth,
      v.logicalHeight,
      '#fff',
      1,
    );

    const owner = this;
    const control = {
      onTimeUpdate(time) {
        mask.attr({ opacity: 1 - time / duration });
      },
      onTimeEnd() {
        mask.remove();
        owner.ctx.events.emit('game.over');
      },
    };
    this.ctx.timelines.default.createTask({
      start: 0,
      duration,
      object: control,
      onTimeUpdate: control.onTimeUpdate,
      onTimeEnd: control.onTimeEnd,
    });
  }

  removeLights() {
    for (const light of this.lights) light.remove();
    this.lights.length = 0;
  }
}

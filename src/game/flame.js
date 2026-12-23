import { ImageSprite, FlameSprite } from '../core/sprites.js';

const PI = Math.PI;
const FLAME_RADIUS = 15;
const trunc = Math.trunc;

let guid = 0;

function createFlamePath(ctx, angle) {
  const stops = ['#fafad9', '#f0ef9c'];
  return new FlameSprite(ctx.layers, 'fruit', stops);
}

function appendFlame(ctx, center, angle, length, life, flames) {
  const id = guid;
  guid += 1;
  const item = {
    id,
    birthday: performance.now(),
    center,
    angle,
    length,
    life,
    path: createFlamePath(ctx, angle),
  };
  flames[id] = item;
  return item;
}

function updateFlame(flames, key, now) {
  const item = flames[key];
  if (!item) return;

  const age = 1 - (now - item.birthday) / item.life;
  if (age <= 0) {
    item.path.remove();
    delete flames[key];
    return;
  }

  const ia = item.angle;
  const ic = item.center;
  const il = item.length;

  const center = [
    trunc(ic[0] + Math.cos(ia) * il * (1 - age)),
    trunc(ic[1] + Math.sin(ia) * il * (1 - age)),
  ];
  const p1 = [
    trunc(center[0] - Math.cos(ia) * FLAME_RADIUS * age),
    trunc(center[1] - Math.sin(ia) * FLAME_RADIUS * age),
  ];
  const p2 = [
    trunc(center[0] + Math.cos(ia) * FLAME_RADIUS * age),
    trunc(center[1] + Math.sin(ia) * FLAME_RADIUS * age),
  ];
  const p3 = [
    trunc(center[0] - Math.cos(ia + 0.5 * PI) * FLAME_RADIUS * 0.4 * age),
    trunc(center[1] - Math.sin(ia + 0.5 * PI) * FLAME_RADIUS * 0.4 * age),
  ];
  const p4 = [
    trunc(center[0] - Math.cos(ia - 0.5 * PI) * FLAME_RADIUS * 0.4 * age),
    trunc(center[1] - Math.sin(ia - 0.5 * PI) * FLAME_RADIUS * 0.4 * age),
  ];
  item.path.setShape(p1, p2, p3, p4);
}

function removeFlame(flames, key) {
  const item = flames[key];
  if (!item) return;
  item.path.remove();
  delete flames[key];
}

export class FlameFactory {
  constructor(ctx) {
    this.ctx = ctx;
  }

  create(ox, oy, start = 0) {
    const ctx = this.ctx;
    let nx = ox;
    let ny = oy;
    let timer1 = null;
    let timer2 = null;
    let removed = false;

    const image = new ImageSprite(
      ctx.layers,
      'fruit',
      'images/smoke.png',
      nx - 21,
      ny - 21,
      43,
      43,
    ).hide();

    const flames = {};

    const object = {
      pos(x, y) {
        nx = x;
        ny = y;
        image.attr({ x: nx - 21, y: ny - 21 });
      },

      remove() {
        if (removed) return;
        removed = true;
        if (timer1) timer1.stop();
        if (timer2) window.clearInterval(timer2);
        timer1 = null;
        timer2 = null;
        image.remove();
        for (const key of Object.keys(flames)) removeFlame(flames, key);
      },
    };

    image.hide();

    timer1 = ctx.timelines.default.setTimeout(() => {
      if (removed) return;
      image.show();
      timer2 = window.setInterval(() => {
        if (removed) return;
        if (Math.random() < 0.9) {
          appendFlame(
            ctx,
            [nx, ny],
            PI * 2 * Math.random(),
            60,
            200 + 500 * Math.random(),
            flames,
          );
        }
        const now = performance.now();
        for (const key of Object.keys(flames)) updateFlame(flames, key, now);
      }, 40);
    }, start || 0);

    return object;
  }
}

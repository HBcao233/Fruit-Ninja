import { LineSprite } from '../core/sprites.js';

const LIFE = 200;
const STROKE = 10;
const COLOR = '#cbd3db';

class KnifePart {
  constructor(knife, sx, sy, ex, ey) {
    this.knife = knife;
    this.sx = sx;
    this.sy = sy;
    this.ex = ex;
    this.ey = ey;
    this.line = null;
    this.ended = false;
  }

  set() {
    let sx = this.sx;
    let sy = this.sy;
    const ex = this.ex;
    const ey = this.ey;
    const dx = sx - ex;
    const dy = sy - ey;
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);

    if (ax > ay) {
      sx += dx < 0 ? -1 : 1;
      sy += dy < 0 ? -(ay / ax) : ay / ax;
    } else {
      sx += dx < 0 ? -(ax / ay) : ax / ay;
      sy += dy < 0 ? -1 : 1;
    }

    const { ctx } = this.knife;
    this.line = new LineSprite(ctx.layers, 'knife', sx, sy, ex, ey, COLOR, STROKE);
    ctx.timelines.default.createTask({
      start: 0,
      duration: LIFE,
      object: this,
      onTimeUpdate: this.update,
      onTimeEnd: this.end,
      recycle: this.knife.anims,
    });
    this.knife.knifes.push(this);
    return this;
  }

  update(time) {
    this.line.attr({ strokeWidth: STROKE * (1 - time / LIFE) });
  }

  end() {
    if (this.ended) return;
    this.ended = true;
    if (this.line) this.line.remove();
    const { knifes } = this.knife;
    const index = knifes.indexOf(this);
    if (index >= 0) knifes.splice(index, 1);
  }
}

export class Knife {
  constructor(ctx) {
    this.ctx = ctx;
    this.lastX = null;
    this.lastY = null;
    this.switchState = true;
    this.anims = [];
    this.knifes = [];
  }

  newKnife() {
    this.lastX = null;
    this.lastY = null;
  }

  through(x, y) {
    if (!this.switchState) return null;
    let result = null;
    if (this.lastX !== null && (this.lastX !== x || this.lastY !== y)) {
      result = [this.lastX, this.lastY, x, y];
      new KnifePart(this, this.lastX, this.lastY, x, y).set();
    }
    this.lastX = x;
    this.lastY = y;
    return result;
  }

  pause() {
    this.anims.clear?.();
    this.switchOff();
  }

  switchOff() {
    this.switchState = false;
  }

  switchOn() {
    this.switchState = true;
    this.endAll();
  }

  endAll() {
    for (let i = this.knifes.length - 1; i >= 0; i -= 1) {
      this.knifes[i].end();
    }
    this.knifes.length = 0;
  }
}

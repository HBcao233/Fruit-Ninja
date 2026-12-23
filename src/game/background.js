import { ImageSprite } from '../core/sprites.js';

export class Background {
  constructor(ctx) {
    this.ctx = ctx;
    this.sprite = null;
    this.wobbleTimer = null;
  }

  set() {
    this.sprite = new ImageSprite(
      this.ctx.layers,
      'default',
      'images/background.jpg',
      0,
      0,
      640,
      480,
    );
  }

  wobble() {
    this.stop();
    this.wobbleTimer = this.ctx.timelines.default.setInterval(() => {
      const x = Math.floor(Math.random() * 12) - 6;
      const y = Math.floor(Math.random() * 12) - 6;
      this.sprite.attr({ x, y });
    }, 50);
  }

  stop() {
    if (this.wobbleTimer) {
      this.wobbleTimer.stop();
      this.wobbleTimer = null;
    }
    if (this.sprite) this.sprite.attr({ x: 0, y: 0 });
  }
}

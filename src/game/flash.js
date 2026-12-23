import { ImageSprite } from '../core/sprites.js';
import { quadraticCio } from '../core/tween.js';

const DURATION = 100;

export class Flash {
  constructor(ctx) {
    this.ctx = ctx;
    this.image = null;
    this.sound = null;
    this.anims = [];
  }

  set() {
    this.image = new ImageSprite(
      this.ctx.layers,
      'flash',
      'images/flash.png',
      0,
      0,
      358,
      20,
    ).hide();
    this.sound = this.ctx.audio.create('sound/splatter');
  }

  showAt(x, y, angle) {
    this.image
      .rotate(angle, true)
      .scale(1e-5, 1e-5)
      .attr({
        x: x - this.image.width / 2,
        y: y - this.image.height / 2,
      })
      .show();
    this.anims.clear?.();
    this.sound.play();

    const timeline = this.ctx.timelines.flash;
    timeline.createTask({
      start: 0,
      duration: DURATION,
      data: [1e-5, 1],
      object: this,
      onTimeUpdate: this.onTimeUpdate,
      recycle: this.anims,
    });
    timeline.createTask({
      start: DURATION,
      duration: DURATION,
      data: [1, 1e-5],
      object: this,
      onTimeUpdate: this.onTimeUpdate,
      recycle: this.anims,
    });
  }

  onTimeUpdate(time, from, to) {
    const value = quadraticCio(time, from, to - from, DURATION);
    this.image.scale(value, value);
  }
}

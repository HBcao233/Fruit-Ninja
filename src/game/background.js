export class Background {
  constructor(ctx) {
    this.ctx = ctx;
    this.x = 0;
    this.y = 0;
    this.wobbleTimer = null;
  }

  set() {
    this.x = 0;
    this.y = 0;
    this.ctx.background = this;
  }

  wobble() {
    this.stop();
    this.wobbleTimer = this.ctx.timelines.default.setInterval(() => {
      this.x = Math.floor(Math.random() * 12) - 6;
      this.y = Math.floor(Math.random() * 12) - 6;
    }, 50);
  }

  stop() {
    if (this.wobbleTimer) {
      this.wobbleTimer.stop();
      this.wobbleTimer = null;
    }
    this.x = 0;
    this.y = 0;
  }
}

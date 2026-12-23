export function segmentHitsCircle(x1, y1, x2, y2, cx, cy, radius) {
  if (radius <= 0) return false;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const fx = x1 - cx;
  const fy = y1 - cy;
  const a = dx * dx + dy * dy;
  if (a <= 0) return false;

  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - radius * radius;
  const delta = b * b - 4 * a * c;
  if (delta < 0) return false;

  const root = Math.sqrt(delta);
  const t1 = (-b - root) / (2 * a);
  const t2 = (-b + root) / (2 * a);
  return (t1 >= 0 && t1 <= 1) || (t2 >= 0 && t2 <= 1);
}

export function segmentAngle(segment) {
  const dx = segment[2] - segment[0];
  const dy = segment[3] - segment[1];
  let radian = Math.atan2(dy, dx);
  if (radian < 0) radian += Math.PI * 2;
  return radian * 180 / Math.PI;
}

export function checkCollision(segment, fruits) {
  const matched = [];
  const [x1, y1, x2, y2] = segment;
  for (const fruit of fruits) {
    if (segmentHitsCircle(x1, y1, x2, y2, fruit.originX, fruit.originY, fruit.radius)) {
      matched.push(fruit);
    }
  }
  return matched;
}

export class Control {
  constructor(ctx, { knife, onSlice }) {
    this.ctx = ctx;
    this.knife = knife;
    this.onSlice = onSlice;
    this.dragging = false;
    this.latest = null;
    this.timer = null;
    this.isTouch = 'ontouchstart' in window;

    this.handleDown = this.handleDown.bind(this);
    this.handleMove = this.handleMove.bind(this);
    this.handleUp = this.handleUp.bind(this);
    this.tick = this.tick.bind(this);
  }

  install() {
    if (this.isTouch) {
      window.addEventListener('touchstart', this.handleDown, { passive: false });
      window.addEventListener('touchmove', this.handleMove, { passive: false });
      window.addEventListener('touchend', this.handleUp, { passive: false });
      window.addEventListener('touchcancel', this.handleUp, { passive: false });
    } else {
      window.addEventListener('mousedown', this.handleDown);
      window.addEventListener('mousemove', this.handleMove);
      window.addEventListener('mouseup', this.handleUp);
    }

    document.addEventListener('click', () => {
      if (this.ctx.state.is('click-enable', true)) {
        this.ctx.events.emit('click');
      }
    });
  }

  pointFromEvent(event) {
    if (this.isTouch) {
      const touch = event.targetTouches?.[0] || event.touches?.[0] || event.changedTouches?.[0];
      if (!touch) return null;
      return this.ctx.screenToLogical(touch.clientX, touch.clientY);
    }
    return this.ctx.screenToLogical(event.clientX, event.clientY);
  }

  handleDown(event) {
    if (this.dragging) return;
    if (!this.isTouch && event.button !== 0) return;

    this.dragging = true;
    this.latest = null;
    this.knife.newKnife();

    if (this.timer === null) {
      this.timer = window.setInterval(this.tick, 10);
    }

  }

  handleMove(event) {
    if (!this.dragging) return;
    if (!this.isTouch && event.button !== undefined && event.button !== 0) {
      this.handleUp();
      return;
    }
    const point = this.pointFromEvent(event);
    if (!point) return;
    this.latest = point;

    if (this.isTouch && event.cancelable) {
      event.preventDefault();
    }
  }

  handleUp() {
    if (!this.dragging) return;
    this.dragging = false;
    this.latest = null;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  tick() {
    if (!this.dragging || !this.latest) return;
    const segment = this.knife.through(this.latest.x, this.latest.y);
    if (segment) this.onSlice(segment);
  }
}

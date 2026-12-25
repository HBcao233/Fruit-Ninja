import { ImageSprite, TextSprite } from '../core/sprites.js';
import {
  exponentialCo,
  quadraticCi,
  backCo,
  backCi,
} from '../core/tween.js';

const randomInt = (n) => Math.floor(Math.random() * n);

export class DisplacementObject {
  constructor(ctx, config) {
    this.ctx = ctx;
    this.config = config;
    this.image = null;
    this.anims = [];

    if (typeof config.anim === 'function') {
      this.anim = { show: config.anim, hide: config.anim };
    } else {
      this.anim = config.anim;
    }
  }

  set() {
    const c = this.config;
    this.image = new ImageSprite(
      this.ctx.layers,
      'default',
      c.src,
      c.origX,
      c.origY,
      c.width,
      c.height,
    );
    return this;
  }

  show(start) {
    const c = this.config;
    this.ctx.timelines.default.createTask({
      start,
      duration: c.duration,
      data: [c.origX, c.origY, c.targetX, c.targetY, this.anim.show],
      object: this,
      onTimeUpdate: this.onTimeUpdate,
      recycle: this.anims,
    });
  }

  hide(start) {
    this.anims.clear?.();
    const c = this.config;
    this.ctx.timelines.default.createTask({
      start: start || 0,
      duration: c.duration,
      data: [c.targetX, c.targetY, c.origX, c.origY, this.anim.hide],
      object: this,
      onTimeUpdate: this.onTimeUpdate,
      recycle: this.anims,
    });
  }

  onTimeUpdate(time, sx, sy, ex, ey, anim) {
    const duration = this.config.duration;
    const x = anim(time, sx, ex - sx, duration);
    const y = anim(time, sy, ey - sy, duration);
    this.image.attr({ x, y });
  }
}

export class RotateObject {
  constructor(ctx, config) {
    this.ctx = ctx;
    this.config = config;
    this.image = null;
    this.anims = [];
    this.rotateDir = [12, -12][randomInt(2)];
    this.defaultAngle = randomInt(360);
    this.rotateAngle = this.defaultAngle;
    this.lastRotateTime = 0;
  }

  set() {
    const c = this.config;
    this.image = new ImageSprite(
      this.ctx.layers,
      'default',
      c.src,
      c.x,
      c.y,
      c.width,
      c.height,
    ).scale(c.scale, c.scale).rotate(this.defaultAngle, true);
    return this;
  }

  show(start) {
    const c = this.config;
    this.ctx.timelines.default.createTask({
      start,
      duration: c.duration,
      data: [c.scale, 1],
      object: this,
      onTimeUpdate: this.onZooming,
      onTimeEnd: this.onShowEnd,
      recycle: this.anims,
    });
  }

  hide(start) {
    this.anims.clear?.();
    const c = this.config;
    this.ctx.timelines.default.createTask({
      start: start || 0,
      duration: c.duration,
      data: [1, c.scale],
      object: this,
      onTimeUpdate: this.onZooming,
      recycle: this.anims,
    });
  }

  onZooming(time, from, to) {
    const c = this.config;
    const value = c.anim(time, from, to - from, c.duration);
    this.image.scale(value, value);
  }

  onShowEnd() {
    this.anims.clear?.();
    this.ctx.timelines.default.createTask({
      start: 0,
      duration: -1,
      object: this,
      onTimeUpdate: this.onRotating,
      recycle: this.anims,
    });
  }

  onRotating(time) {
    const delta = time - this.lastRotateTime;
    this.rotateAngle = (this.rotateAngle + delta / 1000 * this.rotateDir) % 360;
    this.lastRotateTime = time;
    this.image.rotate(this.rotateAngle, true);
  }
}

export class NewSign {
  constructor(ctx) {
    this.ctx = ctx;
    this.image = null;
    this.anims = [];
    this.sx = 129;
    this.sy = 328;
    this.ex = 170;
    this.ey = 221;
    this.sw = 0;
    this.sh = 0;
    this.ew = 70;
    this.eh = 42;
    this.dy = 8;
    this.cycleTime = 300;
  }

  set() {
    this.image = new ImageSprite(
      this.ctx.layers,
      'default',
      'images/new.png',
      this.sx,
      this.sy,
      this.sw,
      this.sh,
    );
    return this;
  }

  show(start) {
    const d = this;
    this.ctx.timelines.default.createTask({
      start,
      duration: 500,
      data: [d.sx, d.ex, d.sy, d.ey, d.sw, d.ew, d.sh, d.eh],
      object: this,
      onTimeUpdate: this.onShowing,
      onTimeEnd: this.onShowEnd,
      recycle: this.anims,
    });
  }

  hide(start) {
    this.anims.clear?.();
    const d = this;
    this.ctx.timelines.default.createTask({
      start: start || 0,
      duration: 500,
      data: [d.ex, d.sx, d.ey, d.sy, d.ew, d.sw, d.eh, d.sh],
      object: this,
      onTimeUpdate: this.onShowing,
      recycle: this.anims,
    });
  }

  onShowing(time, sx, ex, sy, ey, sw, ew, sh, eh) {
    this.image.attr({
      x: exponentialCo(time, sx, ex - sx, 500),
      y: exponentialCo(time, sy, ey - sy, 500),
      width: exponentialCo(time, sw, ew - sw, 500),
      height: exponentialCo(time, sh, eh - sh, 500),
    });
  }

  onShowEnd() {
    this.jump();
  }

  jump() {
    this.anims.clear?.();
    this.ctx.timelines.default.createTask({
      start: 0,
      duration: -1,
      object: this,
      onTimeUpdate: this.onJumping,
      recycle: this.anims,
    });
  }

  onJumping(time) {
    const cycle = this.cycleTime;
    const count = Math.trunc(time / cycle);
    let t = time % cycle;
    if (count % 2) t = cycle - t;
    const y = quadraticCi(t, this.ey, this.dy, cycle);
    this.image.attr({ y });
  }
}

export class ScoreBoard {
  constructor(ctx) {
    this.ctx = ctx;
    this.image = null;
    this.text1 = null;
    this.text2 = null;
    this.anims = [];
    const view = ctx.view;
    const left = view.left + 20;
    const r = view.logicalWidth / 640;
    this.r = r;
    this.imageSx = left - 94 * r;
    this.imageEx = left + 6 * r;
    this.text1Sx = left - 59 * r;
    this.text1Ex = left + 41 * r;
    this.text2Sx = left - 93 * r;
    this.text2Ex = left + 7 * r;
    this.storageKeys = {
      classic: 'best_score',
      'great-wave': 'best_score_great_wave',
    };
    this.mode = 'classic';
    this.bestScores = {};
    for (const key of Object.values(this.storageKeys)) {
      this.bestScores[key] = this.readBestScore(key);
    }
    this.bestScore = this.getBestScore(this.mode);
  }

  readBestScore(storageKey = 'best_score') {
    try {
      const value = Number(localStorage.getItem(storageKey));
      return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
    } catch (e) {
      return 0;
    }
  }

  getBestScore(mode) {
    const key = this.storageKeys[mode] || this.storageKeys.classic;
    return this.bestScores[key] || 0;
  }

  setMode(mode) {
    this.mode = mode === 'great-wave' ? 'great-wave' : 'classic';
    this.bestScore = this.getBestScore(this.mode);
    this.text2?.attr({ text: `BEST ${this.bestScore}` });
  }

  updateBestScore(score) {
    if (score > this.bestScore) {
      this.bestScore = score;
      const key = this.storageKeys[this.mode] || this.storageKeys.classic;
      this.bestScores[key] = score;
      try {
        localStorage.setItem(key, String(score));
      } catch (e) {
        // Ignore storage errors (e.g. private mode or quota).
      }
    }
    this.text2?.attr({ text: `BEST ${this.bestScore}` });
  }

  set() {
    const layers = this.ctx.layers;
    const r = this.r;
    this.image = new ImageSprite(
      layers,
      'default',
      'images/score.png',
      this.imageSx,
      8 * r,
      29 * r,
      31 * r,
    ).hide();
    this.text1 = new TextSprite(
      layers,
      'default',
      '0',
      this.text1Sx,
      35 * r,
      '90-#fc7f0c-#ffec53',
      30 * r,
    ).hide();
    this.text2 = new TextSprite(
      layers,
      'default',
      `BEST ${this.bestScore}`,
      this.text2Sx,
      55 * r,
      '#af7c05',
      14 * r,
    ).hide();
    return this;
  }

  show(start) {
    const d = this;
    this.ctx.timelines.default.createTask({
      start,
      duration: 500,
      data: ['show', d.imageSx, d.imageEx, d.text1Sx, d.text1Ex, d.text2Sx, d.text2Ex],
      object: this,
      onTimeUpdate: this.onTimeUpdate,
      onTimeStart: this.onTimeStart,
      onTimeEnd: this.onTimeEnd,
      recycle: this.anims,
    });
  }

  hide(start) {
    const d = this;
    this.ctx.timelines.default.createTask({
      start,
      duration: 500,
      data: ['hide', d.imageEx, d.imageSx, d.text1Ex, d.text1Sx, d.text2Ex, d.text2Sx],
      object: this,
      onTimeUpdate: this.onTimeUpdate,
      onTimeStart: this.onTimeStart,
      onTimeEnd: this.onTimeEnd,
      recycle: this.anims,
    });
  }

  number(value) {
    this.text1.attr({ text: value || 0 });
    this.image.scale(1.2, 1.2);
    this.ctx.timelines.default.setTimeout(() => {
      this.image.scale(1, 1);
    }, 60);
  }

  onTimeUpdate(time, mode, isx, iex, t1sx, t1ex, t2sx, t2ex) {
    this.image.attr({ x: exponentialCo(time, isx, iex - isx, 500) });
    this.text1.attr({ x: exponentialCo(time, t1sx, t1ex - t1sx, 500) });
    this.text2.attr({ x: exponentialCo(time, t2sx, t2ex - t2sx, 500) });
  }

  onTimeStart(mode) {
    if (mode === 'show') {
      this.image.show();
      this.text1.show();
      this.text2.show();
    }
  }

  onTimeEnd(mode) {
    if (mode === 'hide') {
      this.image.hide();
      this.text1.hide();
      this.text2.hide();
      this.text1.attr({ text: 0 });
    }
  }
}

export class LoseBoard {
  constructor(ctx) {
    this.ctx = ctx;
    const view = ctx.view;
    const right = view.right - 20;
    const r = view.logicalWidth / 640;
    const makeItem = (base, lit, sx, ex, y, w, h) => ({
      base,
      lit,
      sx: right + (sx - 640) * r,
      ex: right - (640 - ex - w) * r - w * r,
      y: y * r,
      w: w * r,
      h: h * r,
      sprite: null,
    });
    this.items = [
      makeItem('images/x.png', 'images/xf.png', 650, 561, 5, 22, 19),
      makeItem('images/xx.png', 'images/xxf.png', 671, 582, 5, 27, 26),
      makeItem('images/xxx.png', 'images/xxxf.png', 697, 608, 6, 31, 32),
    ];
    this.number = 0;
    this.anims = [];
  }

  set() {
    for (const item of this.items) {
      item.sprite = new ImageSprite(
        this.ctx.layers,
        'default',
        item.base,
        item.sx,
        item.y,
        item.w,
        item.h,
      ).hide();
    }
    return this;
  }

  reset() {
    this.number = 0;
    for (const item of this.items) {
      item.sprite.attr({ src: item.base });
    }
  }

  show(start) {
    const [a, b, c] = this.items;
    this.ctx.timelines.default.createTask({
      start,
      duration: 500,
      data: ['show', a.sx, a.ex, b.sx, b.ex, c.sx, c.ex],
      object: this,
      onTimeUpdate: this.onTimeUpdate,
      onTimeStart: this.onTimeStart,
      onTimeEnd: this.onTimeEnd,
      recycle: this.anims,
    });
  }

  hide(start) {
    const [a, b, c] = this.items;
    this.ctx.timelines.default.createTask({
      start,
      duration: 500,
      data: ['hide', a.ex, a.sx, b.ex, b.sx, c.ex, c.sx],
      object: this,
      onTimeUpdate: this.onTimeUpdate,
      onTimeStart: this.onTimeStart,
      onTimeEnd: this.onTimeEnd,
      recycle: this.anims,
    });
  }

  showLoseAt(x) {
    this.createLoseMark(x);

    this.number += 1;
    const item = this.items[this.number - 1];
    if (item) {
      item.sprite.attr({ src: item.lit }).scale(1e-5, 1e-5);
      this.scaleImage(item.sprite);
    }

    if (this.number === 3) {
      this.ctx.events.emit('game.over');
    }
  }

  scaleImage(image) {
    const duration = 500;
    const control = {
      onTimeUpdate(time) {
        const z = backCo(time, 1e-5, 1 - 1e-5, duration);
        image.scale(z, z);
      },
      onTimeEnd() {
        image.scale(1, 1);
      },
    };
    this.ctx.timelines.default.createTask({
      start: 0,
      duration,
      object: control,
      onTimeUpdate: control.onTimeUpdate,
      onTimeEnd: control.onTimeEnd,
      recycle: this.anims,
    });
  }

  onTimeUpdate(time, mode, x1s, x1e, x2s, x2e, x3s, x3e) {
    const [a, b, c] = this.items;
    a.sprite.attr({ x: exponentialCo(time, x1s, x1e - x1s, 500) });
    b.sprite.attr({ x: exponentialCo(time, x2s, x2e - x2s, 500) });
    c.sprite.attr({ x: exponentialCo(time, x3s, x3e - x3s, 500) });
  }

  onTimeStart(mode) {
    if (mode === 'show') {
      for (const item of this.items) item.sprite.show();
    }
  }

  onTimeEnd(mode) {
    if (mode === 'hide') {
      for (const item of this.items) item.sprite.hide();
      this.reset();
    }
  }

  createLoseMark(x) {
    const image = new ImageSprite(
      this.ctx.layers,
      'default',
      'images/lose.png',
      x - 27,
      406,
      54,
      50,
    ).scale(1e-5, 1e-5);
    const duration = 500;
    const timeline = this.ctx.timelines.default;

    const control = {
      show(start) {
        timeline.createTask({
          start,
          duration,
          data: [backCo, 1e-5, 1],
          object: this,
          onTimeUpdate: this.onScaling,
          onTimeEnd: this.onShowEnd,
        });
      },
      hide(start) {
        timeline.createTask({
          start,
          duration,
          data: [backCi, 1, 1e-5],
          object: this,
          onTimeUpdate: this.onScaling,
          onTimeEnd: this.onHideEnd,
        });
      },
      onScaling(time, anim, from, to) {
        const z = anim(time, from, to - from, duration);
        image.scale(z, z);
      },
      onShowEnd() {
        this.hide(1500);
      },
      onHideEnd() {
        image.remove();
      },
    };

    control.show(200);
  }
}

export class TimerBoard {
  constructor(ctx) {
    this.ctx = ctx;
    this.text = null;
    const view = ctx.view;
    const r = view.logicalWidth / 640;
    this.x = view.right - 20 * r;
    this.y = 36 * r;
    this.size = 16 * r;
    this.seconds = 60;
  }

  set() {
    this.text = new TextSprite(
      this.ctx.layers,
      'default',
      this.format(),
      this.x,
      this.y,
      '90-#fc7f0c-#ffec53',
      this.size,
      'end',
    ).hide();
    return this;
  }

  format() {
    let seconds = this.seconds % 60;
    if (seconds < 10) {
      seconds = '0' + seconds;
    }
    let minutes = Math.floor(this.seconds / 60);
    if (minutes < 10) {
      minutes = '0' + minutes;
    }
    return `${minutes}:${seconds}`;
  }

  reset(seconds = 60) {
    this.seconds = seconds;
    this.text?.attr({ text: this.format() });
  }

  setTime(seconds) {
    this.seconds = Math.max(0, seconds);
    this.text?.attr({ text: this.format() });
  }

  show() {
    this.text?.show();
  }

  hide() {
    this.text?.hide();
  }
}

export class Developing {
  constructor(ctx) {
    this.ctx = ctx;
    this.image = null;
    this.anims = [];
  }

  set() {
    this.image = new ImageSprite(
      this.ctx.layers,
      'default',
      'images/developing.png',
      103,
      218,
      429,
      53,
    ).hide().scale(1e-5, 1e-5);
    return this;
  }

  show(start) {
    this.ctx.timelines.default.createTask({
      start,
      duration: 500,
      data: [1e-5, 1, 'show'],
      object: this,
      onTimeUpdate: this.onZooming,
      onTimeStart: this.onZoomStart,
      onTimeEnd: this.onZoomEnd,
      recycle: this.anims,
    });
    this.hide(2000);
  }

  hide(start) {
    this.ctx.timelines.default.createTask({
      start,
      duration: 500,
      data: [1, 1e-5, 'hide'],
      object: this,
      onTimeUpdate: this.onZooming,
      onTimeStart: this.onZoomStart,
      onTimeEnd: this.onZoomEnd,
      recycle: this.anims,
    });
  }

  onZoomStart() {
    this.image.show();
  }

  onZooming(time, from, to) {
    const value = exponentialCo(time, from, to - from, 500);
    this.image.scale(value, value);
  }

  onZoomEnd(from, to, mode) {
    if (mode === 'hide') this.image.hide();
  }
}

export class GameOverBoard {
  constructor(ctx) {
    this.ctx = ctx;
    this.image = null;
    this.anims = [];
  }

  set() {
    this.image = new ImageSprite(
      this.ctx.layers,
      'default',
      'images/game-over.png',
      75,
      198,
      490,
      85,
    ).hide().scale(1e-5, 1e-5);
    return this;
  }

  show(start) {
    this.ctx.timelines.default.createTask({
      start,
      duration: 500,
      data: [1e-5, 1, 'show'],
      object: this,
      onTimeUpdate: this.onZooming,
      onTimeStart: this.onZoomStart,
      onTimeEnd: this.onZoomEnd,
      recycle: this.anims,
    });
  }

  hide(start) {
    this.ctx.timelines.default.createTask({
      start,
      duration: 500,
      data: [1, 1e-5, 'hide'],
      object: this,
      onTimeUpdate: this.onZooming,
      onTimeStart: this.onZoomStart,
      onTimeEnd: this.onZoomEnd,
      recycle: this.anims,
    });
  }

  onZoomStart(from, to, mode) {
    if (mode === 'show') this.image.show();
  }

  onZooming(time, from, to) {
    const value = exponentialCo(time, from, to - from, 500);
    this.image.scale(value, value);
  }

  onZoomEnd(from, to, mode) {
    if (mode === 'show') {
      this.ctx.state.set('click-enable', true);
    } else if (mode === 'hide') {
      this.image.hide();
    }
  }
}

import { ImageSprite } from '../core/sprites.js';
import {
  exponentialCo,
  quadraticCi,
  quadraticCo,
  linear,
} from '../core/tween.js';

const DROP_TIME = 1200;
const DROP_X_SCOPE = 200;
const SHADOW_POS = 50;

const INFOS = {
  boom: {
    src: 'images/fruit/boom.png', width: 66, height: 68, radius: 26, fixAngle: 0, juice: null,
  },
  peach: {
    src: 'images/fruit/peach.png', width: 62, height: 59, radius: 37, fixAngle: -50, juice: '#ffb52e', juiceScale: 1.05,
  },
  sandia: {
    src: 'images/fruit/sandia.png', width: 98, height: 85, radius: 38, fixAngle: -100, juice: '#ff3f6e', juiceScale: 1.7,
  },
  apple: {
    src: 'images/fruit/apple.png', width: 66, height: 66, radius: 31, fixAngle: -54, juice: '#a6d92b', juiceScale: 0.95,
  },
  banana: {
    src: 'images/fruit/banana.png', width: 126, height: 50, radius: 43, fixAngle: 90, juice: null, juiceScale: 0,
  },
  basaha: {
    src: 'images/fruit/basaha.png', width: 68, height: 72, radius: 32, fixAngle: -135, juice: '#ff4b6b', juiceScale: 0.95,
  },
};

const FRUIT_TYPES = ['peach', 'sandia', 'apple', 'banana', 'basaha'];
const ROTATE_SPEEDS = [60, 50, 40, -40, -50, -60];
const SIGN = [-1, 1];
const RANDOM_INT = (n) => Math.floor(Math.random() * n);
const AVERAGE = (a, b) => ((a + b) / 2) >> 0;

let fallSignIndex = 0;

class Fruit {
  constructor(factory, type, originX, originY, flameStart) {
    const info = INFOS[type];
    this.factory = factory;
    this.ctx = factory.ctx;
    this.type = type;
    this.originX = originX;
    this.originY = originY;
    this.radius = info.radius;
    this.startX = originX;
    this.startY = originY;
    this.anims = [];

    this.shadow = null;
    this.image = null;
    this.bImage1 = null;
    this.bImage2 = null;
    this.rotateAnim = null;
    this.rotateSpeed = 0;
    this.brokend = false;
    this.aparted = false;
    this.removed = false;
    this.fallEventSent = false;

    this.brokenPosX = 0;
    this.brokenPosY = 0;
    this.fallTargetX = 0;
    this.fallTargetY = 0;

    if (this.type === 'boom') {
      const { radius } = this;
      this.flame = factory.flameFactory.create(
        this.startX - radius + 4,
        this.startY - radius + 5,
        flameStart || 0,
      );
    }
  }

  set(hide) {
    const info = INFOS[this.type];
    const { radius } = this;
    const layers = this.ctx.layers;
    this.shadow = new ImageSprite(
      layers,
      'fruit',
      'images/shadow.png',
      this.startX - radius,
      this.startY - radius + SHADOW_POS,
      106,
      77,
    );
    this.image = new ImageSprite(
      layers,
      'fruit',
      info.src,
      this.startX - radius,
      this.startY - radius,
      info.width,
      info.height,
    );
    if (hide) {
      this.image.hide();
      this.shadow.hide();
    }
    return this;
  }

  pos(x, y) {
    if (x === this.originX && y === this.originY) return;
    const { radius } = this;
    this.originX = x;
    this.originY = y;
    const left = x - radius;
    const top = y - radius;
    this.image.attr({ x: left, y: top });
    this.shadow.attr({ x: left, y: top + SHADOW_POS });
    if (this.type === 'boom' && this.flame) {
      this.flame.pos(left + 4, top + 5);
    }
  }

  show(start) {
    this.ctx.timelines.fruit.createTask({
      start,
      duration: 500,
      data: [1e-5, 1, 'show'],
      object: this,
      onTimeUpdate: this.onScaling,
      onTimeStart: this.onShowStart,
      recycle: this.anims,
    });
  }

  hide(start) {
    if (this.type !== 'boom') return;
    this.anims.clear?.();
    if (this.flame) this.flame.remove();
    this.ctx.timelines.fruit.createTask({
      start,
      duration: 500,
      data: [1, 1e-5, 'hide'],
      object: this,
      onTimeUpdate: this.onScaling,
      onTimeEnd: this.onHideEnd,
      recycle: this.anims,
    });
  }

  rotate(start, speed) {
    this.rotateSpeed = speed || ROTATE_SPEEDS[RANDOM_INT(6)];
    this.rotateAnim = this.ctx.timelines.fruit.createTask({
      start,
      duration: -1,
      object: this,
      onTimeUpdate: this.onRotating,
      recycle: this.anims,
    });
  }

  broken(angle) {
    if (this.brokend) return;
    this.brokend = true;

    const cache = this.factory.fruitCache;
    const index = cache.indexOf(this);
    if (index > -1) cache.splice(index, 1);

    if (this.type !== 'boom') {
      this.factory.flash.showAt(this.originX, this.originY, angle);
      this.factory.juice.create(
        this.originX,
        this.originY,
        INFOS[this.type].juice,
        angle,
        INFOS[this.type].juiceScale,
      );
      this.apart(angle);
    } else {
      this.hide();
    }
  }

  pause() {
    if (this.brokend) return;
    this.anims.clear?.();
    if (this.type === 'boom' && this.flame) this.flame.remove();
  }

  apart(angle) {
    this.anims.clear?.();
    this.image.hide();
    this.shadow.hide();
    this.aparted = true;

    const info = INFOS[this.type];
    const prefix = info.src.replace('.png', '');
    const { radius } = this;
    const layers = this.ctx.layers;
    const x = this.startX - radius;
    const y = this.startY - radius;

    this.bImage1 = new ImageSprite(layers, 'fruit', `${prefix}-1.png`, x, y, info.width, info.height);
    this.bImage2 = new ImageSprite(layers, 'fruit', `${prefix}-2.png`, x, y, info.width, info.height);

    const apartAngle = ((angle % 180) + 360 + info.fixAngle) % 360;
    this.bImage1.rotate(apartAngle, true);
    this.bImage2.rotate(apartAngle, true);
    this.apartAngle = apartAngle;

    this.ctx.timelines.fruitApart.createTask({
      start: 0,
      duration: DROP_TIME,
      object: this,
      onTimeUpdate: this.onBrokenDropUpdate,
      onTimeStart: this.onBrokenDropStart,
      onTimeEnd: this.onBrokenDropEnd,
      recycle: this.anims,
    });
  }

  shotOut(start, endX) {
    this.shotOutStartX = this.originX;
    this.shotOutStartY = this.originY;
    this.shotOutEndX = AVERAGE(this.originX, endX);
    this.shotOutEndY = Math.min(
      this.startY - RANDOM_INT(this.startY - 100),
      200,
    );
    this.fallOffToX = endX;

    this.ctx.timelines.fruit.createTask({
      start,
      duration: DROP_TIME,
      object: this,
      onTimeUpdate: this.onShotOuting,
      onTimeStart: this.onShotOutStart,
      onTimeEnd: this.onShotOutEnd,
      recycle: this.anims,
    });

    if (this.type !== 'boom') {
      this.rotate(0, (RANDOM_INT(180) + 90) * SIGN[RANDOM_INT(2)]);
    }
    return this;
  }

  fallOff(start, x) {
    if (this.aparted || this.brokend) return;

    let targetX = x;
    if (typeof x !== 'number') {
      targetX = this.originX + RANDOM_INT(DROP_X_SCOPE) * SIGN[fallSignIndex % 2];
      fallSignIndex += 1;
    }
    this.fallTargetX = targetX;
    this.fallTargetY = this.ctx.view.bottom + 120;

    this.ctx.timelines.fruit.createTask({
      start,
      duration: DROP_TIME,
      object: this,
      onTimeUpdate: this.onFalling,
      onTimeStart: this.onFallStart,
      onTimeEnd: this.onFallEnd,
      recycle: this.anims,
    });
  }

  remove() {
    if (this.removed) return;
    this.removed = true;
    this.anims.clear?.();

    if (this.image) this.image.remove();
    if (this.shadow) this.shadow.remove();
    if (this.bImage1) this.bImage1.remove();
    if (this.bImage2) this.bImage2.remove();
    if (this.type === 'boom' && this.flame) this.flame.remove();

    const cache = this.factory.fruitCache;
    const index = cache.indexOf(this);
    if (index > -1) cache.splice(index, 1);

    this.ctx.events.emit('fruit.remove', this);
  }

  onShowStart() {
    this.image.show();
  }

  onScaling(time, from, to) {
    const value = exponentialCo(time, from, to - from, 500);
    this.image.scale(value, value);
    this.shadow.scale(value, value);
  }

  onHideEnd() {
    this.remove();
  }

  onRotating(time) {
    this.image.rotate((this.rotateSpeed * time / 1000) % 360, true);
  }

  onBrokenDropStart() {
    this.brokenTargetX1 = -(RANDOM_INT(DROP_X_SCOPE) + 75);
    this.brokenTargetX2 = RANDOM_INT(DROP_X_SCOPE + 75);
    this.brokenTargetY1 = this.ctx.view.bottom + 120;
    this.brokenTargetY2 = this.ctx.view.bottom + 120;
    this.brokenPosX = this.originX;
    this.brokenPosY = this.originY;
    this.bImage1RotateAngle = -RANDOM_INT(150) - 50;
    this.bImage2RotateAngle = RANDOM_INT(150) + 50;

    const cache = this.factory.fruitCache;
    for (let i = cache.length - 1; i >= 0; i -= 1) {
      if (cache[i] === this) cache.splice(i, 1);
    }
  }

  onBrokenDropUpdate(time) {
    const { radius } = this;
    this.bImage1.attr({
      x: linear(time, this.brokenPosX - radius, this.brokenTargetX1, DROP_TIME),
      y: quadraticCi(
        time,
        this.brokenPosY - radius,
        this.brokenTargetY1 - this.brokenPosY + radius,
        DROP_TIME,
      ),
    }).rotate(
      linear(time, this.apartAngle, this.bImage1RotateAngle, DROP_TIME),
      true,
    );

    this.bImage2.attr({
      x: linear(time, this.brokenPosX - radius, this.brokenTargetX2, DROP_TIME),
      y: quadraticCi(
        time,
        this.brokenPosY - radius,
        this.brokenTargetY2 - this.brokenPosY + radius,
        DROP_TIME,
      ),
    }).rotate(
      linear(time, this.apartAngle, this.bImage2RotateAngle, DROP_TIME),
      true,
    );
  }

  onBrokenDropEnd() {
    this.remove();
  }

  onShotOutStart() {}

  onShotOuting(time) {
    this.pos(
      linear(time, this.shotOutStartX, this.shotOutEndX - this.shotOutStartX, DROP_TIME),
      quadraticCo(time, this.shotOutStartY, this.shotOutEndY - this.shotOutStartY, DROP_TIME),
    );
  }

  onShotOutEnd() {
    this.fallOff(0, this.fallOffToX);
  }

  onFallStart() {
    this.brokenPosX = this.originX;
    this.brokenPosY = this.originY;
  }

  onFalling(time) {
    const y = quadraticCi(
      time,
      this.brokenPosY,
      this.fallTargetY - this.brokenPosY,
      DROP_TIME,
    );
    this.pos(
      linear(time, this.brokenPosX, this.fallTargetX - this.brokenPosX, DROP_TIME),
      y,
    );
    this.checkForFallOutOfViewer(y);
  }

  onFallEnd() {
    this.ctx.events.emit('fruit.fallOff', this);
    this.remove();
  }

  checkForFallOutOfViewer(y) {
    if (this.fallEventSent) return;
    if (y > this.ctx.view.bottom + this.radius) {
      this.fallEventSent = true;
      if (this.rotateAnim) this.rotateAnim.stop();
      this.ctx.events.emit('fruit.fallOutOfViewer', this);
    }
  }
}

export class FruitFactory {
  constructor(ctx, { flameFactory, flash, juice }) {
    this.ctx = ctx;
    this.flameFactory = flameFactory;
    this.flash = flash;
    this.juice = juice;
    this.fruitCache = [];
  }

  create(type, originX, originY, isHide, flameStart) {
    let actualType = type;
    let x = originX;
    let y = originY;
    let hide = isHide;

    if (typeof type === 'number') {
      hide = originY;
      x = type;
      y = originX;
      actualType = this.randomType();
    }

    const fruit = new Fruit(this, actualType, x, y, flameStart);
    fruit.set(hide);
    this.fruitCache.unshift(fruit);
    return fruit;
  }

  createRandom(originX, originY) {
    return this.create(this.randomType(), originX, originY);
  }

  randomType() {
    if (Math.floor(Math.random() * 8) === 4) return 'boom';
    return FRUIT_TYPES[Math.floor(Math.random() * FRUIT_TYPES.length)];
  }

  getFruitInView() {
    return this.fruitCache;
  }

  getDropTimeSetting() {
    return DROP_TIME;
  }
}

export { INFOS as FRUIT_INFOS, DROP_TIME };

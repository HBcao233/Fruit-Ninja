import { createTimelines } from './timeline.js';
import { LayerManager } from './sprites.js';
import { EventBus, StateStore } from './events.js';

export const LOGICAL_WIDTH = 640;
export const LOGICAL_HEIGHT = 480;

export class Engine {
  constructor(canvas, assets) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.assets = assets;
    this.layers = new LayerManager();
    this.timelines = createTimelines();
    this.events = new EventBus();
    this.state = new StateStore();
    this.background = null;
    this.splatLayer = null;
    this.view = null;
    this.running = false;
    this.lastTime = 0;

    this.resize = this.resize.bind(this);
    this.frame = this.frame.bind(this);
    window.addEventListener('resize', this.resize);
    window.addEventListener('orientationchange', this.resize);
    this.resize();
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;

    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);

    const portrait = width < height;
    const worldWidth = portrait ? height : width;
    const worldHeight = portrait ? width : height;
    const scale = Math.min(worldWidth / LOGICAL_WIDTH, worldHeight / LOGICAL_HEIGHT);
    const logicalWidth = worldWidth / scale;
    const logicalHeight = worldHeight / scale;
    const offsetX = (logicalWidth - LOGICAL_WIDTH) / 2;
    const offsetY = (logicalHeight - LOGICAL_HEIGHT) / 2;

    this.view = {
      dpr,
      width,
      height,
      portrait,
      worldWidth,
      worldHeight,
      scale,
      logicalWidth,
      logicalHeight,
      offsetX,
      offsetY,
      left: -offsetX,
      top: -offsetY,
      right: LOGICAL_WIDTH + offsetX,
      bottom: LOGICAL_HEIGHT + offsetY,
    };
  }

  screenToLogical(clientX, clientY) {
    const v = this.view;
    const worldX = v.portrait ? clientY : clientX;
    const worldY = v.portrait ? v.width - clientX : clientY;
    return {
      x: worldX / v.scale - v.offsetX,
      y: worldY / v.scale - v.offsetY,
    };
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    requestAnimationFrame(this.frame);
  }

  frame(timestamp) {
    if (!this.running) return;
    this.lastTime = timestamp;

    const { default: def, fruit, fruitApart, juice, flash } = this.timelines;
    def.update(timestamp);
    fruit.update(timestamp);
    fruitApart.update(timestamp);
    juice.update(timestamp);
    flash.update(timestamp);
    if (this.splatLayer) this.splatLayer.update(timestamp);

    this.render();
    requestAnimationFrame(this.frame);
  }

  drawFullscreenBackground(ctx) {
    const v = this.view;
    const image = this.assets.get('images/background.jpg');
    if (!image || !image.complete || !image.naturalWidth) return;

    const imageWidth = image.naturalWidth;
    const imageHeight = image.naturalHeight;
    const coverScale = Math.max(
      v.worldWidth / imageWidth,
      v.worldHeight / imageHeight,
    );
    const sourceWidth = v.worldWidth / coverScale;
    const sourceHeight = v.worldHeight / coverScale;
    const sourceX = (imageWidth - sourceWidth) / 2;
    const sourceY = (imageHeight - sourceHeight) / 2;
    const offsetX = (this.background?.x || 0) * v.scale;
    const offsetY = (this.background?.y || 0) * v.scale;

    ctx.drawImage(
      image,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      offsetX,
      offsetY,
      v.worldWidth,
      v.worldHeight,
    );
  }

  render() {
    const ctx = this.ctx;
    const v = this.view;
    const { dpr, width, height, portrait } = v;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);

    if (portrait) {
      ctx.transform(0, 1, -1, 0, width, 0);
    }

    this.drawFullscreenBackground(ctx);

    ctx.save();
    ctx.scale(v.scale, v.scale);
    ctx.beginPath();
    ctx.rect(0, 0, v.logicalWidth, v.logicalHeight);
    ctx.clip();
    ctx.translate(v.offsetX, v.offsetY);
    if (this.splatLayer) this.splatLayer.draw(ctx);
    this.layers.render(ctx, this.assets);
    ctx.restore();
  }
}

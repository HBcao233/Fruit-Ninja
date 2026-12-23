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
    this.view = null;
    this.running = false;
    this.lastTime = 0;

    this.resize = this.resize.bind(this);
    this.frame = this.frame.bind(this);
    window.addEventListener('resize', this.resize);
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
    const offsetX = (worldWidth - LOGICAL_WIDTH * scale) / 2;
    const offsetY = (worldHeight - LOGICAL_HEIGHT * scale) / 2;

    this.view = {
      dpr,
      width,
      height,
      portrait,
      worldWidth,
      worldHeight,
      scale,
      offsetX,
      offsetY,
    };
  }

  screenToLogical(clientX, clientY) {
    const v = this.view;
    const worldX = v.portrait ? clientY : clientX;
    const worldY = v.portrait ? v.width - clientX : clientY;
    return {
      x: (worldX - v.offsetX) / v.scale,
      y: (worldY - v.offsetY) / v.scale,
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

    this.render();
    requestAnimationFrame(this.frame);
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
    ctx.translate(v.offsetX, v.offsetY);
    ctx.scale(v.scale, v.scale);

    this.layers.render(ctx, this.assets);
  }
}

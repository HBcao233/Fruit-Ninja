import { Assets } from './core/assets.js';
import { App } from './game/app.js';

let lastTouchEnd = 0;
document.addEventListener('touchstart', (event) => {
  if (event.touches.length > 1) event.preventDefault();
}, { passive: false });

document.addEventListener('touchend', (event) => {
  const now = Date.now();
  if (now - lastTouchEnd <= 300) event.preventDefault();
  lastTouchEnd = now;
}, { passive: false });

const canvas = document.querySelector('canvas');
const assets = new Assets();

assets.preload();
const app = new App(canvas, assets);
app.start();

const IMAGE_LIST = [
  'images/background.jpg',
  'images/home-mask.png',
  'images/logo.png',
  'images/ninja.png',
  'images/home-desc.png',
  'images/dojo.png',
  'images/new-game.png',
  'images/quit.png',
  'images/new.png',
  'images/score.png',
  'images/lose.png',
  'images/developing.png',
  'images/game-over.png',
  'images/x.png',
  'images/xf.png',
  'images/xx.png',
  'images/xxf.png',
  'images/xxx.png',
  'images/xxxf.png',
  'images/shadow.png',
  'images/smoke.png',
  'images/flash.png',
  'images/fruit/boom.png',
  'images/fruit/peach.png',
  'images/fruit/peach-1.png',
  'images/fruit/peach-2.png',
  'images/fruit/sandia.png',
  'images/fruit/sandia-1.png',
  'images/fruit/sandia-2.png',
  'images/fruit/apple.png',
  'images/fruit/apple-1.png',
  'images/fruit/apple-2.png',
  'images/fruit/banana.png',
  'images/fruit/banana-1.png',
  'images/fruit/banana-2.png',
  'images/fruit/basaha.png',
  'images/fruit/basaha-1.png',
  'images/fruit/basaha-2.png',
];

function loadImage(src) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve([src, image]);
    image.onerror = () => {
      console.warn('image failed to load:', src);
      resolve([src, image]);
    };
    image.src = src;
  });
}

export class Assets {
  constructor() {
    this.images = new Map();
  }

  async preload() {
    const loaded = await Promise.all(IMAGE_LIST.map(loadImage));
    for (const [src, image] of loaded) this.images.set(src, image);
  }

  get(src) {
    return this.images.get(src);
  }
}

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
  'images/fruits/apple_green.png',
  'images/fruits/apple_green-1.png',
  'images/fruits/apple_green-2.png',
  'images/fruits/apple_red.png',
  'images/fruits/apple_red-1.png',
  'images/fruits/apple_red-2.png',
  'images/fruits/banana.png',
  'images/fruits/banana-1.png',
  'images/fruits/banana-2.png',
  'images/fruits/coconut.png',
  'images/fruits/coconut-1.png',
  'images/fruits/coconut-2.png',
  'images/fruits/kiwi.png',
  'images/fruits/kiwi-1.png',
  'images/fruits/kiwi-2.png',
  'images/fruits/lemon.png',
  'images/fruits/lemon-1.png',
  'images/fruits/lemon-2.png',
  'images/fruits/lime.png',
  'images/fruits/lime-1.png',
  'images/fruits/lime-2.png',
  'images/fruits/mango.png',
  'images/fruits/mango-1.png',
  'images/fruits/mango-2.png',
  'images/fruits/orange.png',
  'images/fruits/orange-1.png',
  'images/fruits/orange-2.png',
  'images/fruits/passionfruit.png',
  'images/fruits/passionfruit-1.png',
  'images/fruits/passionfruit-2.png',
  'images/fruits/peach.png',
  'images/fruits/peach-1.png',
  'images/fruits/peach-2.png',
  'images/fruits/pear.png',
  'images/fruits/pear-1.png',
  'images/fruits/pear-2.png',
  'images/fruits/pineapple.png',
  'images/fruits/pineapple-1.png',
  'images/fruits/pineapple-2.png',
  'images/fruits/plum.png',
  'images/fruits/plum-1.png',
  'images/fruits/plum-2.png',
  'images/fruits/strawberry.png',
  'images/fruits/strawberry-1.png',
  'images/fruits/strawberry-2.png',
  'images/fruits/watermelon.png',
  'images/fruits/watermelon-1.png',
  'images/fruits/watermelon-2.png',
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

const randomInt = (n) => Math.floor(Math.random() * n);

export class PlayController {
  constructor(ctx, deps) {
    this.ctx = ctx;
    this.fruitFactory = deps.fruitFactory;
    this.score = deps.score;
    this.lose = deps.lose;
    this.knife = deps.knife;
    this.background = deps.background;
    this.light = deps.light;
    this.gameOverBoard = deps.gameOverBoard;

    this.scoreNumber = 0;
    this.volleyNum = 2;
    this.volleyMultipleNumber = 5;
    this.fruits = [];
    this.gameInterval = null;
    this.throwSound = ctx.audio.create('sound/throw');
    this.boomSound = ctx.audio.create('sound/boom');

    ctx.events.on('fruit.remove', (fruit) => {
      const index = this.fruits.indexOf(fruit);
      if (index > -1) this.fruits.splice(index, 1);
    });

    ctx.events.on('fruit.fallOutOfViewer', (fruit) => {
      if (ctx.state.is('game-state', 'playing') && fruit.type !== 'boom') {
        this.lose.showLoseAt(fruit.originX);
      }
    });

    ctx.events.on('overWhiteLight.show', () => {
      this.knife.endAll();
      for (let i = this.fruits.length - 1; i >= 0; i -= 1) {
        this.fruits[i].remove();
      }
      this.background.stop();
    });

    ctx.events.on('game.over', () => {
      this.gameOver();
      this.knife.switchOn();
    });
  }

  start() {
    this.ctx.timelines.default.setTimeout(() => {
      this.ctx.state.set('game-state', 'playing');
      this.gameInterval = this.ctx.timelines.default.setInterval(() => this.barbette(), 1000);
    }, 500);
  }

  barbette() {
    if (this.fruits.length >= this.volleyNum) return;

    const v = this.ctx.view;
    const startX = v.left + randomInt(v.logicalWidth);
    const endX = v.left + randomInt(v.logicalWidth);
    const startY = v.bottom + 120;
    const fruit = this.fruitFactory.createRandom(startX, startY).shotOut(0, endX);

    this.fruits.push(fruit);
    this.throwSound.play();
    this.barbette();
  }

  sliceAt(fruit, angle) {
    if (!this.ctx.state.is('game-state', 'playing')) return;

    if (fruit.type !== 'boom') {
      fruit.broken(angle);
      const index = this.fruits.indexOf(fruit);
      // Keep the reference-game quirk: only non-first entries are pruned from
      // the volley list immediately; the rest are cleared on fruit removal.
      if (index > 0) this.fruits.splice(index, 1);
      this.scoreNumber += 1;
      this.score.number(this.scoreNumber);
      this.applyScore(this.scoreNumber);
    } else {
      this.boomSound.play();
      this.pauseAllFruit();
      this.background.wobble();
      this.light.start(fruit);
    }
  }

  applyScore(score) {
    if (score > this.volleyNum * this.volleyMultipleNumber) {
      this.volleyNum += 1;
      this.volleyMultipleNumber += 50;
    }
  }

  pauseAllFruit() {
    if (this.gameInterval) {
      this.gameInterval.stop();
      this.gameInterval = null;
    }
    this.knife.pause();
    for (const fruit of this.fruits) fruit.pause();
  }

  gameOver() {
    this.ctx.state.set('game-state', 'over');
    if (this.gameInterval) {
      this.gameInterval.stop();
      this.gameInterval = null;
    }
    this.gameOverBoard.show();
    this.score.updateBestScore(this.scoreNumber);
    this.scoreNumber = 0;
    this.volleyNum = 2;
    this.fruits.length = 0;
  }
}

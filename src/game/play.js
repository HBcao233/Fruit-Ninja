const randomInt = (n) => Math.floor(Math.random() * n);

const CLASSIC_BOMB_CHANCE = 1 / 8;
const GREAT_WAVE_BOMB_CHANCE = 1 / 40;
const GREAT_WAVE_DURATION = 60;
const GREAT_WAVE_START_VOLLEY = 5;
const GREAT_WAVE_MAX_VOLLEY = 10;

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
    this.timerBoard = deps.timerBoard;

    this.mode = 'classic';
    this.scoreNumber = 0;
    this.volleyNum = 2;
    this.volleyMultipleNumber = 5;
    this.fruits = [];
    this.gameInterval = null;
    this.gameTimer = null;
    this.timeLeft = GREAT_WAVE_DURATION;
    this.ending = false;
    this.throwSound = ctx.audio.create('sound/throw');
    this.bombThrowSound = ctx.audio.create('sound/Throw-bomb');
    this.fuseSound = ctx.audio.create('sound/Bomb-Fuse');
    this.boomSound = ctx.audio.create('sound/boom');
    this.fusePlaying = false;

    ctx.events.on('fruit.remove', (fruit) => {
      const index = this.fruits.indexOf(fruit);
      if (index > -1) this.fruits.splice(index, 1);
      if (
        fruit.type === 'boom' &&
        !this.fruits.some((item) => item.type === 'boom' && !item.removed)
      ) {
        this.stopFuse();
      }
    });

    ctx.events.on('fruit.fallOutOfViewer', (fruit) => {
      if (
        this.mode !== 'great-wave' &&
        ctx.state.is('game-state', 'playing') &&
        fruit.type !== 'boom'
      ) {
        this.lose.showLoseAt(fruit.originX);
      }
    });

    ctx.events.on('overWhiteLight.show', () => {
      this.stopFuse();
      this.stopTimer();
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

  setMode(mode) {
    this.mode = mode === 'great-wave' ? 'great-wave' : 'classic';
    this.scoreNumber = 0;
    this.volleyMultipleNumber = 5;
    this.volleyNum = this.mode === 'great-wave' ? GREAT_WAVE_START_VOLLEY : 2;
    this.timeLeft = GREAT_WAVE_DURATION;
    this.ending = false;
    this.fruitFactory.setBombChance(
      this.mode === 'great-wave' ? GREAT_WAVE_BOMB_CHANCE : CLASSIC_BOMB_CHANCE,
    );
    this.timerBoard?.reset(GREAT_WAVE_DURATION);
  }

  start() {
    this.ctx.timelines.default.setTimeout(() => {
      this.ctx.state.set('game-state', 'playing');
      this.gameInterval = this.ctx.timelines.default.setInterval(() => this.barbette(), 1000);
      if (this.mode === 'great-wave') this.startTimer();
    }, 500);
  }

  startTimer() {
    this.stopTimer();
    this.timeLeft = GREAT_WAVE_DURATION;
    this.timerBoard?.setTime(this.timeLeft);
    this.gameTimer = this.ctx.timelines.default.setInterval(() => {
      if (!this.ctx.state.is('game-state', 'playing') || this.ending) return;
      this.timeLeft = Math.max(0, this.timeLeft - 1);
      this.timerBoard?.setTime(this.timeLeft);
      if (this.timeLeft === 0) this.timeUp();
    }, 1000);
  }

  stopTimer() {
    if (this.gameTimer) {
      this.gameTimer.stop();
      this.gameTimer = null;
    }
  }

  timeUp() {
    if (this.ending) return;
    this.ending = true;
    this.stopTimer();
    this.pauseAllFruit();
    for (let i = this.fruits.length - 1; i >= 0; i -= 1) {
      this.fruits[i].remove();
    }
    this.fruits.length = 0;
    this.background.stop();
    this.ctx.events.emit('game.over');
  }

  barbette() {
    if (this.fruits.length >= this.volleyNum) return;

    const v = this.ctx.view;
    const startX = v.left + randomInt(v.logicalWidth);
    const endX = v.left + randomInt(v.logicalWidth);
    const startY = v.bottom + 120;
    const fruit = this.fruitFactory.createRandom(startX, startY).shotOut(0, endX);

    this.fruits.push(fruit);
    if (fruit.type === 'boom') {
      this.bombThrowSound.play();
      this.startFuse();
    } else {
      this.throwSound.play();
    }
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
      this.stopTimer();
      this.pauseAllFruit();
      this.background.wobble();
      this.light.start(fruit);
    }
  }

  applyScore(score) {
    if (this.mode === 'great-wave') {
      this.volleyNum = Math.min(
        GREAT_WAVE_MAX_VOLLEY,
        GREAT_WAVE_START_VOLLEY + Math.floor(score / 10),
      );
      return;
    }
    if (score > this.volleyNum * this.volleyMultipleNumber) {
      this.volleyNum += 1;
      this.volleyMultipleNumber += 50;
    }
  }

  startFuse() {
    if (this.fusePlaying) return;
    this.fusePlaying = true;
    this.fuseSound.playLoop();
  }

  stopFuse() {
    if (!this.fusePlaying) return;
    this.fusePlaying = false;
    this.fuseSound.stop();
  }

  pauseAllFruit() {
    if (this.gameInterval) {
      this.gameInterval.stop();
      this.gameInterval = null;
    }
    this.stopFuse();
    this.knife.pause();
    for (const fruit of this.fruits) fruit.pause();
  }

  gameOver() {
    this.ctx.state.set('game-state', 'over');
    this.stopFuse();
    this.stopTimer();
    if (this.gameInterval) {
      this.gameInterval.stop();
      this.gameInterval = null;
    }
    this.gameOverBoard.show();
    this.score.updateBestScore(this.scoreNumber);
    this.scoreNumber = 0;
    this.volleyNum = 2;
    this.volleyMultipleNumber = 5;
    this.fruits.length = 0;
  }
}

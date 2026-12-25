export class SceneController {
  constructor(ctx, deps) {
    this.ctx = ctx;
    this.fruitFactory = deps.fruitFactory;
    this.menuObjects = deps.menuObjects;
    this.score = deps.score;
    this.lose = deps.lose;
    this.developing = deps.developing;
    this.play = deps.play;
    this.timerBoard = deps.timerBoard;
    this.menuSound = deps.menuSound;
    this.gameStartSound = deps.gameStartSound;

    this.peach = null;
    this.watermelon = null;
    this.boom = null;
  }

  switchScene(name) {
    const state = this.ctx.state;
    const current = state.get('sence-name');
    if (current === name) return;

    const onShow = () => {
      state.set('sence-state', 'ready');
      if (name === 'dojo-body' || name === 'quit-body') {
        this.switchScene('home-menu');
      }
    };

    const onHide = () => {
      state.set('sence-name', name);
      state.set('sence-state', 'entering');
      switch (name) {
        case 'home-menu':
          this.showMenu(onShow);
          break;
        case 'dojo-body':
          this.showDojo(onShow);
          break;
        case 'game-body':
          this.showNewGame(onShow);
          break;
        case 'quit-body':
          this.showQuit(onShow);
          break;
        default:
          break;
      }
    };

    state.set('sence-state', 'exiting');

    if (current === undefined) {
      onHide();
    } else if (current === 'home-menu') {
      this.hideMenu(onHide);
    } else if (current === 'dojo-body') {
      this.hideDojo(onHide);
    } else if (current === 'game-body') {
      this.hideNewGame(onHide);
    } else if (current === 'quit-body') {
      this.hideQuit(onHide);
    }
  }

  showMenu(callback) {
    const { fruitFactory, menuObjects } = this;
    const state = this.ctx.state;

    // Align menu fruits with the exact centers of the rotating menu circles.
    this.peach = fruitFactory.create('peach', 128.5, 327.5, true);
    this.watermelon = fruitFactory.create('watermelon', 341.5, 328.5, true);
    this.boom = fruitFactory.create('boom', 563.5, 381.5, true, 2500);

    for (const fruit of [this.peach, this.watermelon, this.boom]) {
      fruit.isHomeMenu = 1;
    }
    this.peach.isDojoIcon = 1;
    this.watermelon.isNewGameIcon = 1;
    this.boom.isQuitIcon = 1;

    menuObjects.homeMask.show(0);
    menuObjects.logo.show(0);
    menuObjects.ninja.show(500);
    menuObjects.homeDesc.show(1500);
    menuObjects.dojo.show(2000);
    menuObjects.newGame.show(2000);
    menuObjects.quit.show(2000);
    menuObjects.newSign.show(2000);

    this.peach.show(2000);
    this.watermelon.show(2000);
    this.boom.show(2000);

    this.peach.rotate(2500);
    this.watermelon.rotate(2500);

    this.menuSound.play();
    this.ctx.timelines.default.setTimeout(callback, 2500);
  }

  hideMenu(callback) {
    const { menuObjects } = this;

    menuObjects.newSign.hide();
    menuObjects.dojo.hide();
    menuObjects.newGame.hide();
    menuObjects.quit.hide();
    menuObjects.homeMask.hide();
    menuObjects.logo.hide();
    menuObjects.ninja.hide();
    menuObjects.homeDesc.hide();

    for (const fruit of [this.peach, this.watermelon, this.boom]) {
      if (fruit) fruit.fallOff(150);
    }

    this.menuSound.stop();
    this.ctx.timelines.default.setTimeout(
      callback,
      this.fruitFactory.getDropTimeSetting(),
    );
  }

  showNewGame(callback) {
    const mode = this.ctx.state.get('game-mode') || 'classic';
    this.play.setMode(mode);
    this.score.setMode(mode);
    this.score.show();
    if (mode === 'great-wave') {
      this.lose.hide(0);
      this.timerBoard.show();
    } else {
      this.lose.show();
      this.timerBoard.hide();
    }
    this.play.start();
    this.gameStartSound.play();
    this.ctx.timelines.default.setTimeout(callback, 1000);
  }

  hideNewGame(callback) {
    this.score.hide();
    this.lose.hide();
    this.timerBoard.hide();
    this.gameStartSound.stop();
    this.ctx.timelines.default.setTimeout(callback, 1000);
  }

  showDojo(callback) {
    this.developing.show(250);
    this.ctx.timelines.default.setTimeout(callback, 1500);
  }

  hideDojo(callback) {
    this.ctx.timelines.default.setTimeout(callback, 1000);
  }

  showQuit(callback) {
    this.developing.show(250);
    this.ctx.timelines.default.setTimeout(callback, 1500);
  }

  hideQuit(callback) {
    this.ctx.timelines.default.setTimeout(callback, 1000);
  }
}

import { Engine } from '../core/engine.js';
import { AudioManager } from '../core/audio.js';
import { exponentialCo, bounceCo } from '../core/tween.js';
import { Background } from './background.js';
import { Flash } from './flash.js';
import { JuiceFactory } from './juice.js';
import { SplatLayer } from './splat.js';
import { FlameFactory } from './flame.js';
import { LightShow } from './light.js';
import { Knife } from './knife.js';
import { FruitFactory } from './fruit.js';
import {
  DisplacementObject,
  RotateObject,
  NewSign,
  ScoreBoard,
  LoseBoard,
  TimerBoard,
  Developing,
  GameOverBoard,
} from './ui.js';
import { PlayController } from './play.js';
import { SceneController } from './scenes.js';
import {
  Control,
  checkCollision,
  segmentAngle,
} from './control.js';

export class App {
  constructor(canvas, assets) {
    this.engine = new Engine(canvas, assets);
    this.engine.audio = new AudioManager();
    const ctx = this.engine;

    this.background = new Background(ctx);
    this.knife = new Knife(ctx);
    this.flameFactory = new FlameFactory(ctx);
    this.flash = new Flash(ctx);
    this.splat = new SplatLayer(ctx);
    ctx.splatLayer = this.splat;
    this.juice = new JuiceFactory(ctx, this.splat);
    this.fruitFactory = new FruitFactory(ctx, {
      flameFactory: this.flameFactory,
      flash: this.flash,
      juice: this.juice,
    });
    this.light = new LightShow(ctx);

    const view = ctx.view;
    const left = view.left;
    const r = view.logicalWidth / 640;
    this.homeMask = new DisplacementObject(ctx, {
      src: 'images/home-mask.png',
      width: view.logicalWidth,
      height: 183 * r,
      origX: left,
      origY: view.top - 183 * r,
      targetX: left,
      targetY: 0,
      anim: exponentialCo,
      duration: 1000,
    });
    this.logo = new DisplacementObject(ctx, {
      src: 'images/logo.png',
      width: 288 * r,
      height: 135 * r,
      origX: left + 17,
      origY: view.top - 182 * r,
      targetX: left + 17,
      targetY: 1,
      anim: exponentialCo,
      duration: 1000,
    });
    this.ninja = new DisplacementObject(ctx, {
      src: 'images/ninja.png',
      width: 244 * r,
      height: 81 * r,
      origX: 315,
      origY: view.top - 140 * r,
      targetX: 315,
      targetY: 43,
      anim: { show: bounceCo, hide: exponentialCo },
      duration: 1000,
    });
    this.homeDesc = new DisplacementObject(ctx, {
      src: 'images/home-desc.png',
      width: 161,
      height: 91,
      origX: left - 161,
      origY: 140 * r,
      targetX: left + 7,
      targetY: 127 * r,
      anim: exponentialCo,
      duration: 500,
    });
    this.dojo = new RotateObject(ctx, {
      src: 'images/dojo.png',
      x: 41,
      y: 240,
      width: 175,
      height: 175,
      scale: 1e-5,
      anim: exponentialCo,
      duration: 500,
    });
    this.newGame = new RotateObject(ctx, {
      src: 'images/new-game.png',
      x: 244,
      y: 231,
      width: 195,
      height: 195,
      scale: 1e-5,
      anim: exponentialCo,
      duration: 500,
    });
    this.quit = new RotateObject(ctx, {
      src: 'images/quit.png',
      x: 493,
      y: 311,
      width: 141,
      height: 141,
      scale: 1e-5,
      anim: exponentialCo,
      duration: 500,
    });
    this.newSign = new NewSign(ctx);
    this.score = new ScoreBoard(ctx);
    this.lose = new LoseBoard(ctx);
    this.timerBoard = new TimerBoard(ctx);
    this.developing = new Developing(ctx);
    this.gameOverBoard = new GameOverBoard(ctx);

    this.background.set();
    this.homeMask.set();
    this.logo.set();
    this.ninja.set();
    this.homeDesc.set();
    this.dojo.set();
    this.newSign.set();
    this.newGame.set();
    this.quit.set();
    this.score.set();
    this.lose.set();
    this.timerBoard.set();
    this.developing.set();
    this.gameOverBoard.set();
    this.flash.set();

    this.menuSound = ctx.audio.create('sound/menu');
    this.gameStartSound = ctx.audio.create('sound/start');

    this.play = new PlayController(ctx, {
      fruitFactory: this.fruitFactory,
      score: this.score,
      lose: this.lose,
      knife: this.knife,
      background: this.background,
      light: this.light,
      gameOverBoard: this.gameOverBoard,
      timerBoard: this.timerBoard,
    });

    this.scenes = new SceneController(ctx, {
      fruitFactory: this.fruitFactory,
      menuObjects: {
        homeMask: this.homeMask,
        logo: this.logo,
        ninja: this.ninja,
        homeDesc: this.homeDesc,
        dojo: this.dojo,
        newGame: this.newGame,
        quit: this.quit,
        newSign: this.newSign,
      },
      score: this.score,
      lose: this.lose,
      timerBoard: this.timerBoard,
      developing: this.developing,
      play: this.play,
      menuSound: this.menuSound,
      gameStartSound: this.gameStartSound,
    });

    this.control = new Control(ctx, {
      knife: this.knife,
      onSlice: (segment) => this.handleSliceSegment(segment),
    });

    ctx.events.on('game.over', () => {
      this.splat.clear();
    });

    ctx.events.on('click', () => {
      ctx.state.set('click-enable', false);
      this.gameOverBoard.hide();
      this.scenes.switchScene('home-menu');
    });
  }

  handleSliceSegment(segment) {
    const fruits = checkCollision(segment, this.fruitFactory.getFruitInView());
    if (!fruits.length) return;
    const angle = segmentAngle(segment);
    for (const fruit of fruits) {
      this.handleSliceAt(fruit, angle);
    }
  }

  handleSliceAt(fruit, angle) {
    const { state } = this.engine;
    if (state.isNot('sence-state', 'ready')) return;

    if (state.is('sence-name', 'game-body')) {
      this.play.sliceAt(fruit, angle);
      return;
    }

    if (state.is('sence-name', 'home-menu')) {
      fruit.broken(angle);
      if (!fruit.isHomeMenu) return;
      if (fruit.isDojoIcon) {
        state.set('game-mode', 'great-wave');
        this.scenes.switchScene('game-body');
      } else if (fruit.isNewGameIcon) {
        state.set('game-mode', 'classic');
        this.scenes.switchScene('game-body');
      } else if (fruit.isQuitIcon) {
        this.scenes.switchScene('quit-body');
      }
    }
  }

  start() {
    this.scenes.switchScene('home-menu');

    this.control.install();
    this.engine.start();
  }
}

import { EventBus } from './EventBus.js';
import { GameState } from './GameState.js';
import { InputManager } from './InputManager.js';
import { SceneManager } from './SceneManager.js';
import { Particles } from './Particles.js';
import { Effects } from './Effects.js';
import { COLORS, clamp } from './Visuals.js';
import { Physics2D } from '../physics/Physics2D.js';
import { Player } from '../player/Player.js';
import { EchoRecorder } from '../echo/EchoRecorder.js';
import { EchoManager } from '../echo/EchoManager.js';
import { ResonanceManager } from '../resonance/ResonanceManager.js';
import { ScoreManager, computeStars, completionBonus } from '../progression/ScoreManager.js';
import { SaveManager } from '../progression/SaveManager.js';
import { TrollDirector } from '../director/TrollDirector.js';
import { LevelManager } from '../world/LevelManager.js';
import { STAGES, STAGE_COUNT } from '../world/levels/index.js';
import { AudioManager } from '../audio/AudioManager.js';
import { MainMenu } from '../ui/MainMenu.js';
import { HUD } from '../ui/HUD.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { ResultsScreen } from '../ui/ResultsScreen.js';
import { TouchControls } from '../ui/TouchControls.js';
import { OrientationGate } from '../ui/OrientationGate.js';

/** Fixed physics step: 120 Hz. Logic is frame-rate independent. */
export const FIXED_DT = 1 / 120;
const MAX_STEPS = 8;
const EMPTY_NODES = Object.freeze([]);
const DYING_TIME = 0.7;
const COMPLETE_TIME = 0.95;

/**
 * Game — the orchestrator.
 *
 * Owns the state machine (menu / playing / paused / dying / dead / complete /
 * results), the fixed-timestep loop and every subsystem. Subsystems stay
 * independent: Player, EchoManager, LevelManager (platforms, WorldEvents,
 * TrapManager), ResonanceManager (ChainReaction), TrollDirector, ScoreManager,
 * SaveManager, AudioManager and the DOM UI modules. They talk through the
 * EventBus and through the small APIs called here in step().
 *
 * One fixed step while PLAYING:
 *   1. echo / resonance input requests
 *   2. level.updateKinematics()   moving platforms + moving walls push the player
 *   3. player.update()            jump state machine + Physics2D.moveBody
 *   4. echoes.update()            deterministic timeline replay
 *   5. level.updateInteractions() switches, devices, gates, portal, resonance
 *                                 pulses, trap logic, hints
 *   6. director.update()          rule-based world events
 *   7. kill plane + recorder.record()
 */
export class Game {
  /**
   * @param {{mount: HTMLElement, uiRoot: HTMLElement, fxLayer: HTMLElement, storage?: Storage|null}} opts
   */
  constructor({ mount, uiRoot, fxLayer, storage }) {
    this.mount = mount;
    this.uiRoot = uiRoot;
    this.fxLayer = fxLayer;
    this.fx = {
      gravity: fxLayer.querySelector('#fx-gravity'),
      flash: fxLayer.querySelector('#fx-flash'),
    };

    this.bus = new EventBus();
    this.state = GameState.MENU;
    this.save = new SaveManager(storage);
    this.audio = new AudioManager({ bus: this.bus, save: this.save });

    this.scene = new SceneManager(mount);
    this.camera = this.scene.cameraCtl;
    this.input = new InputManager();
    this.physics = new Physics2D();
    this.effects = new Effects(this.scene.scene);
    this.particles = new Particles(this.scene.scene, 800);

    this.player = new Player(this.scene.scene, this.particles, this.bus);
    this.physics.addDynamic(this.player.body);
    this.echoes = new EchoManager({ parent: this.scene.scene, bus: this.bus, effects: this.effects, particles: this.particles });
    this.recorder = new EchoRecorder({ maxDuration: 12, minDuration: 0.3 });
    this.score = new ScoreManager({ bus: this.bus });

    this.resonance = new ResonanceManager({
      bus: this.bus,
      effects: this.effects,
      particles: this.particles,
      score: this.score,
      getNodes: () => (this.level.world ? this.level.world.nodes : EMPTY_NODES),
      onNodeHit: (node, chain, points, tier, source) => this._onNodeHit(node, chain, points, tier, source),
    });

    this.level = new LevelManager({
      scene: this.scene.scene,
      physics: this.physics,
      bus: this.bus,
      effects: this.effects,
      particles: this.particles,
      player: this.player,
      echoes: this.echoes,
      resonance: this.resonance,
      score: this.score,
      camera: this.camera,
    });

    // The director asks the level for the CURRENT trap manager on every lookup.
    this.trapAccess = {
      get: (id) => (this.level.traps ? this.level.traps.get(id) : null),
      arm: (id) => (this.level.traps ? this.level.traps.arm(id) : false),
    };
    this.director = new TrollDirector({
      bus: this.bus,
      traps: this.trapAccess,
      level: this.level,
      player: this.player,
      resonance: this.resonance,
    });

    // Run state
    this.stageIndex = 0;
    this.stageDef = null;
    this.runTime = 0;
    this.deaths = 0;
    this.gameTime = 0;
    this.dyingT = 0;
    this.dyingInfo = null;
    this.completeT = 0;
    this.lastResult = null;
    this._orientationPaused = false; // paused automatically because the device is in portrait
    this.acc = 0;
    this.last = 0;
    this.raf = 0;
    this._focus = { x: 0, y: 0, vx: 0, vy: 0 };

    this._buildUI(uiRoot);
    this._subscribe();
    this._applySettings();

    this.loop = this.loop.bind(this);
  }

  // ------------------------------------------------------------------ setup

  _buildUI(uiRoot) {
    this.menu = new MainMenu({ root: uiRoot, bus: this.bus, game: this });
    this.hud = new HUD({ root: uiRoot, bus: this.bus, game: this });
    this.pauseMenu = new PauseMenu({ root: uiRoot, bus: this.bus, game: this });
    this.results = new ResultsScreen({ root: uiRoot, bus: this.bus, game: this });
    this.touch = new TouchControls({ root: uiRoot, input: this.input, game: this });
    this.orientation = new OrientationGate({ root: uiRoot, game: this });
  }

  _subscribe() {
    const b = this.bus;
    b.on('resonance:pulse', (e) => {
      if (e.source === 'chain') return;
      this._shake(0.1, 0.22);
      this.camera.punchZoom(0.016);
      if (e.source === 'player') this._flash('gold');
    });
    b.on('resonance:activated', () => this.camera.punchZoom(0.03));
    b.on('node:hit', () => this._shake(0.16, 0.28));
    b.on('device:charged', () => this._shake(0.05, 0.15));
    b.on('gate:changed', (e) => {
      if (e.open) this.camera.punchZoom(0.02);
    });
    b.on('trap:triggered', () => this._shake(0.24, 0.32));
    b.on('trap:armed', () => this._shake(0.08, 0.2));
    b.on('gravity:warning', () => this.camera.punchZoom(0.01));
    b.on('gravity:changed', (e) => {
      this._shake(0.32, 0.42);
      this.fx.gravity.classList.toggle('active', e.sign < 0);
    });
    b.on('director:event', (e) => {
      if (e.kind !== 'hint') this._shake(0.08, 0.2);
    });
    // Echo interaction feedback: the echo that pressed a plate / charged a pillar pops.
    b.on('echo:interact', (e) => {
      this.echoes.flashByIndex(e.echoIndex ?? 0);
      this._shake(0.05, 0.14);
    });
    // Landing and jump feedback: a small ground ring under the orb (subtle).
    b.on('player:landed', (e) => {
      if (e.impact < 7) return;
      this.effects.ring(e.x, e.y - 0.42, COLORS.cyan, { r0: 0.18, r1: 0.5 + Math.min(e.impact, 22) * 0.035, dur: 0.26, width: 0.07, opacity: 0.5 });
    });
    b.on('player:jump', (e) => {
      this.effects.ring(e.x, e.y - 0.42, e.kind === 'double' ? COLORS.purple : COLORS.cyan, { r0: 0.12, r1: 0.55, dur: 0.24, width: 0.06, opacity: 0.45 });
    });
  }

  /** Call once at boot: attaches listeners and starts the render loop. */
  init() {
    this.input.attach(window);
    window.addEventListener('resize', () => this.scene.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.scene.resize(), 120));
    // Audio starts only after a user gesture.
    window.addEventListener('pointerdown', () => this.audio.unlock(), { passive: true });
    window.addEventListener('keydown', (e) => {
      this.audio.unlock();
      this._onKey(e);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === GameState.PLAYING) this.pause();
    });

    const params = new URLSearchParams(window.location.search);
    const touchParam = params.get('touch');
    const coarse =
      (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints || 0) > 0;
    this.touch.setEnabled(touchParam === '1' || (touchParam !== '0' && coarse));

    // Landscape-only layout: shows the rotate overlay and pauses/resumes play.
    this.orientation.init();

    this._applySettings();
    this.toMenu(params.get('menu') === 'levels' || params.get('menu') === 'settings' ? params.get('menu') : 'main');

    // QA shortcut: ?stage=3 jumps straight into stage 03.
    const stageParam = Number(params.get('stage'));
    if (Number.isFinite(stageParam) && stageParam >= 1 && stageParam <= STAGE_COUNT) {
      this.startStage(stageParam - 1);
    }

    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  /**
   * Called by OrientationGate whenever the viewport turns portrait or landscape.
   * Portrait pauses and freezes play; landscape resumes automatically.
   */
  handleOrientation(portrait) {
    if (portrait) {
      if (this.state === GameState.PLAYING) {
        this.pause();
        this._orientationPaused = true;
      }
    } else if (this._orientationPaused) {
      this._orientationPaused = false;
      if (this.state === GameState.PAUSED) this.resume();
    }
    this.scene.resize();
    this.last = performance.now();
  }

  _onKey(event) {
    if (event.repeat) return;
    const code = event.code;
    if (code === 'Escape' || code === 'KeyP') {
      if (this.state === GameState.PLAYING) {
        event.preventDefault();
        this.pause();
      } else if (this.state === GameState.PAUSED) {
        event.preventDefault();
        this.resume();
      }
    } else if (code === 'KeyR' && this.state === GameState.DEAD) {
      event.preventDefault();
      this.retry();
    }
  }

  // ------------------------------------------------------------------ state

  _setState(next) {
    const from = this.state;
    this.state = next;
    document.body.dataset.state = next;
    this.bus.emit('state:changed', { from, to: next });
  }

  _stageLabel() {
    return this.stageDef ? `STAGE ${this.stageDef.id} / ${this.stageDef.name}` : '';
  }

  _shake(amp, dur) {
    if (this.save.settings.screenShake === false) return;
    this.camera.shake(amp, dur);
  }

  _flash(tone) {
    const el = this.fx.flash;
    if (!el) return;
    el.classList.remove('flash-gold', 'flash-red');
    void el.offsetWidth;
    el.classList.add(tone === 'red' ? 'flash-red' : 'flash-gold');
  }

  _applySettings() {
    const s = this.save.settings;
    const showParticles = s.particles !== false;
    if (this.particles) this.particles.points.visible = showParticles;
    if (this.scene.background.dust) this.scene.background.dust.visible = showParticles;
  }

  updateSettings(patch) {
    this.save.updateSettings(patch);
    this._applySettings();
    this.bus.emit('settings:changed', patch);
  }

  resetProgress() {
    this.save.resetProgress();
  }

  // ------------------------------------------------------------------ navigation

  /** Show the main menu (or one of its views: 'main' | 'levels' | 'settings'). */
  toMenu(view = 'main') {
    this.input.setActive(false);
    this.touch.releaseAll();
    this.level.unload();
    this.director.unload();
    this.echoes.clear(true);
    this.recorder.reset();
    this.particles.clear();
    this.effects.reset();
    this.player.setGravitySign(1);
    this.player.hide();
    this.fx.gravity.classList.remove('active');
    this.hud.hide();
    this.pauseMenu.hide();
    this.results.hide();
    this.stageDef = null;
    this.lastResult = null;
    this.acc = 0;
    this.camera.setBounds(null);
    this.camera.snapTo(16, 5.5);
    this._setState(GameState.MENU);
    this.menu.show(view);
  }

  /** PLAY button: continue at the highest unlocked stage. */
  playContinue() {
    const index = clamp((this.save.data.unlocked || 1) - 1, 0, STAGE_COUNT - 1);
    this.startStage(index);
  }

  /**
   * Load a stage and start (or restart) it.
   * @param {number} index 0-based stage index
   * @param {{freshRun?: boolean}} opts freshRun = new run (score reset); false = respawn after a death
   */
  startStage(index, { freshRun = true } = {}) {
    const stageDef = STAGES[clamp(index, 0, STAGE_COUNT - 1)];
    this.input.setActive(false);
    this.touch.releaseAll();

    this.stageIndex = stageDef.index - 1;
    this.stageDef = stageDef;
    this.echoes.clear(true);
    this.recorder.reset();
    this.particles.clear();
    this.effects.reset();
    this.player.setGravitySign(1);
    this.echoes.setSleeping(false);
    this.fx.gravity.classList.remove('active');

    this.level.load(stageDef, { damage: this._damage, onComplete: this._onPortal });
    this.player.placeAt(stageDef.start.x, stageDef.start.top, this.physics);

    if (freshRun) {
      this.score.reset();
      this.resonance.reset(true);
      this.runTime = 0;
      this.deaths = 0;
      this.director.load(stageDef);
    } else {
      this.resonance.reset(false);
      this.director.resetAttempt();
    }
    if (stageDef.echoEnabled) this.recorder.start(this.player);

    this.gameTime = 0;
    this.dyingT = 0;
    this.completeT = 0;
    this.acc = 0;
    this.lastResult = null;
    this.camera.setBounds(stageDef.bounds);
    this.camera.snapTo(stageDef.start.x + 2.5, stageDef.start.top + 3);

    this.menu.hide();
    this.pauseMenu.hide();
    this.results.hide();
    this.hud.show(stageDef);

    this._setState(GameState.PLAYING);
    this.input.setActive(true);
    this.input.clearEdges();
    this.last = performance.now();
    this.bus.emit('stage:started', { index: this.stageIndex, id: stageDef.id, name: stageDef.name, freshRun });
    // A stage started while the device is portrait waits on the pause screen.
    if (this.orientation && this.orientation.portrait) {
      this.pause();
      this._orientationPaused = true;
    }
  }

  /** RETRY after a death: respawn with a fresh attempt, score and timer keep running. */
  retry() {
    if (this.state !== GameState.DEAD) return;
    this.startStage(this.stageIndex, { freshRun: false });
  }

  /** RESTART STAGE from the pause menu: brand new run. */
  restartStage() {
    this.startStage(this.stageIndex, { freshRun: true });
  }

  /** REPLAY from the results screen: brand new run. */
  replayStage() {
    this.startStage(this.stageIndex, { freshRun: true });
  }

  nextStage() {
    if (this.state !== GameState.RESULTS) return;
    const next = this.stageIndex + 1;
    if (next < STAGE_COUNT && this.save.isUnlocked(next + 1)) this.startStage(next, { freshRun: true });
    else this.toMenu(next >= STAGE_COUNT ? 'main' : 'levels');
  }

  pause() {
    if (this.state !== GameState.PLAYING) return;
    if (!(this.orientation && this.orientation.portrait)) this._orientationPaused = false;
    this.input.setActive(false);
    this.touch.releaseAll();
    this._setState(GameState.PAUSED);
    this.pauseMenu.show({ stageLabel: this._stageLabel(), score: this.score.score, time: this.runTime, deaths: this.deaths });
  }

  resume() {
    if (this.state !== GameState.PAUSED) return;
    this.pauseMenu.hide();
    this._setState(GameState.PLAYING);
    this.input.setActive(true);
    this.input.clearEdges();
    this.last = performance.now();
  }

  // ------------------------------------------------------------------ gameplay callbacks

  /** Bound callback handed to traps / kill plane. */
  _damage = (reason, trap, trapId, x, y) => {
    if (this.state !== GameState.PLAYING || !this.player.alive) return;
    this.deaths++;
    const px = x ?? this.player.body.x;
    const py = y ?? this.player.body.y;
    this.player.hide();
    this.echoes.setSleeping(false);
    this.particles.burst(px, py, 34, COLORS.cyan, 6.5, 0.75);
    this.particles.burst(px, py, 18, COLORS.red, 4.5, 0.6);
    this.effects.ring(px, py, COLORS.red, { r0: 0.3, r1: 3.2, dur: 0.55, width: 0.22 });
    this._shake(0.55, 0.45);
    this._flash('red');
    this.dyingT = DYING_TIME;
    this.input.setActive(false);
    this.touch.releaseAll();
    this.dyingInfo = { stageLabel: this._stageLabel(), reason, deaths: this.deaths };
    this._setState(GameState.DYING);
    this.bus.emit('player:died', { reason, trap: trap || 'fall', trapId: trapId || null, x: px, y: py, deaths: this.deaths });
  };

  /** Bound callback handed to the exit portal. */
  _onPortal = () => {
    if (this.state !== GameState.PLAYING) return;
    this._complete();
  };

  _onNodeHit(node, chain, points, tier, source) {
    this.bus.emit('node:hit', { id: node.id, chain, points, tier: tier.name, multiplier: tier.mult, source, x: node.x, y: node.y });
  }

  _complete() {
    const stage = this.stageDef;
    if (!stage) return;
    const time = this.runTime;
    const deaths = this.deaths;
    const stars = computeStars({ time, deaths }, stage);
    const bonus = completionBonus(stars, deaths);
    this.score.addFixed(bonus, 'completion');
    const result = {
      stageId: stage.id,
      stageIndex: this.stageIndex,
      name: stage.name,
      score: this.score.score,
      time,
      deaths,
      maxCombo: this.resonance.maxCombo,
      maxMultiplier: this.resonance.maxMultiplier,
      stars,
      bonus,
      lastStage: this.stageIndex === STAGE_COUNT - 1,
    };
    result.best = this.save.recordResult(stage.id, result);
    this.lastResult = result;

    this.player.hide();
    this.echoes.clear(true);
    this.recorder.reset();
    this.input.setActive(false);
    this.touch.releaseAll();
    this.particles.burst(stage.exit.x, stage.exit.top + 1.3, 42, COLORS.gold, 7.5, 0.95);
    this.particles.burst(stage.exit.x, stage.exit.top + 1.3, 16, COLORS.cyan, 5, 0.7);
    this.effects.ring(stage.exit.x, stage.exit.top + 1.3, COLORS.gold, { r0: 0.4, r1: 5.2, dur: 0.75, width: 0.3 });
    this._shake(0.2, 0.3);
    this._flash('gold');
    this.completeT = 0;
    this._setState(GameState.COMPLETE);
    this.bus.emit('stage:completed', { result });
  }

  _enterDead() {
    this._setState(GameState.DEAD);
    this.results.showDeath(this.dyingInfo || { stageLabel: this._stageLabel(), reason: 'The world had other plans.', deaths: this.deaths });
  }

  _enterResults() {
    this._setState(GameState.RESULTS);
    if (this.lastResult) this.results.showComplete(this.lastResult);
  }

  // ------------------------------------------------------------------ input actions

  _tryCreateEcho() {
    const p = this.player;
    if (!p.alive) return;
    if (!this.stageDef.echoEnabled) {
      this.bus.emit('echo:empty');
      this.bus.emit('hint', { text: 'Echoes are still asleep. Move on.', duration: 1.8 });
      return;
    }
    const data = this.recorder.stop();
    if (!data) {
      this.bus.emit('echo:empty');
      this.bus.emit('hint', { text: 'Move a little first. There is nothing to echo yet.', duration: 2.2 });
      return;
    }
    this.echoes.create(data);
    this.recorder.start(p);
    this.resonance.addEnergy(10, p.body.x, p.body.y, 'echo');
  }

  _tryResonance() {
    const p = this.player;
    if (!p.alive) return;
    this.resonance.tryActivate(p.body.x, p.body.y);
  }

  // ------------------------------------------------------------------ simulation

  /** One fixed step. */
  step(dt) {
    if (this.state === GameState.DYING) {
      this.dyingT -= dt;
      if (this.dyingT <= 0) this._enterDead();
      return;
    }
    if (this.state === GameState.COMPLETE) {
      this.completeT += dt;
      if (this.completeT >= COMPLETE_TIME) this._enterResults();
      return;
    }
    if (this.state !== GameState.PLAYING) return;

    this.gameTime += dt;
    this.runTime += dt;

    if (this.input.consume('echo')) this._tryCreateEcho();
    if (this.input.consume('resonance')) this._tryResonance();

    // 2. Kinematic obstacles first, so riders are carried and walls can push.
    this.level.updateKinematics(dt);
    // 3. Player physics + jump rules.
    this.player.update(dt, this.input, this.physics, this.stageDef.echoEnabled ? this.recorder : null);
    // 4. Echo timelines.
    this.echoes.update(dt);
    // 5. World triggers, portal, resonance pulses, traps, hints.
    this.level.updateInteractions(dt, this.gameTime);
    if (this.state !== GameState.PLAYING) return; // the portal completed the stage
    // 6. Troll director.
    this.director.update(dt);
    // 7. Kill plane + recording.
    if (this.player.alive && this.player.body.y < this.stageDef.killY) {
      this._damage('You fell into the void.', 'fall', null, this.player.body.x, this.stageDef.killY + 0.5);
    }
    if (this.state === GameState.PLAYING && this.stageDef.echoEnabled) this.recorder.record(dt, this.player);
  }

  /** Main loop: fixed-step simulation + per-frame rendering. */
  loop(now) {
    this.raf = requestAnimationFrame(this.loop);
    let frameDt = (now - this.last) / 1000;
    this.last = now;
    if (!(frameDt > 0)) frameDt = 0;
    if (frameDt > 0.1) frameDt = 0.1;

    // Portrait: the rotate overlay is up and the simulation is frozen.
    if (this.orientation && this.orientation.portrait) {
      this.render(0, now / 1000);
      return;
    }

    const s = this.state;
    if (s === GameState.PLAYING || s === GameState.DYING || s === GameState.COMPLETE) {
      this.acc += frameDt;
      let steps = 0;
      while (this.acc >= FIXED_DT && steps < MAX_STEPS) {
        this.step(FIXED_DT);
        this.acc -= FIXED_DT;
        steps++;
      }
      if (this.acc > FIXED_DT * MAX_STEPS) this.acc = 0; // drop backlog after a long stall
    } else {
      this.acc = 0;
    }
    this.render(frameDt, now / 1000);
  }

  /** Presentation only: particles, visuals, camera, background, HUD. */
  render(dt, time) {
    const s = this.state;
    const paused = s === GameState.PAUSED;
    if (!paused) {
      this.particles.update(dt);
      this.effects.update(dt);
    }
    this.echoes.renderVisual(dt, time);
    // In-world recording sign around the orb while the recorder is capturing.
    this.player.setRecording(!!(this.stageDef && s === GameState.PLAYING && this.stageDef.echoEnabled && this.recorder.active));
    this.player.render(dt, time);

    const hasStage = !!this.stageDef && s !== GameState.MENU;
    if (hasStage) this.level.renderVisual(dt, time);

    let focus = null;
    if (hasStage && (s === GameState.PLAYING || s === GameState.PAUSED || s === GameState.DYING || s === GameState.COMPLETE || s === GameState.DEAD || s === GameState.RESULTS)) {
      const p = this.player;
      this._focus.x = p.body.x;
      this._focus.y = p.body.y;
      this._focus.vx = p.alive ? p.body.vx : 0;
      this._focus.vy = p.alive ? p.body.vy : 0;
      focus = this._focus;
    }
    if (!paused) this.camera.update(dt, focus);
    this.scene.background.update(dt, time, this.camera);
    this.scene.render();

    if (hasStage && (s === GameState.PLAYING || s === GameState.PAUSED || s === GameState.DYING)) {
      this.hud.update(dt, this);
    }
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.level.unload();
    this.scene.dispose();
  }
}

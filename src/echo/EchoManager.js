import * as THREE from 'three';
import { EchoPlayback, ECHO_HOLD_TIME } from './EchoPlayback.js';

export const MAX_ECHOES = 3;

/**
 * EchoManager — owns up to three live echoes.
 *
 *  - create(data) turns a recording into an EchoPlayback and plays its creation
 *    feedback. When a fourth echo is requested the oldest one is evicted first.
 *  - Colors are reassigned by order after every change so the active echoes are
 *    always Echo 1 cyan, Echo 2 purple, Echo 3 orange.
 *  - update(dt) advances every timeline and removes finished echoes (their scene
 *    objects are disposed, nothing accumulates).
 *  - getBodies() exposes echo bodies for switches, energy devices and Resonance.
 */
export class EchoManager {
  constructor({ parent, bus, effects, particles }) {
    this.group = new THREE.Group();
    this.group.name = 'echoes';
    parent.add(this.group);
    this.bus = bus;
    this.effects = effects;
    this.particles = particles;
    /** @type {EchoPlayback[]} */
    this.echoes = [];
    this.seq = 0;
    this.createdCount = 0; // total echoes created in this run (stats)
  }

  get count() {
    return this.echoes.length;
  }

  create(data) {
    let evicted = null;
    while (this.echoes.length >= MAX_ECHOES) {
      evicted = this.echoes.shift();
      this._dispose(evicted, true);
    }
    const echo = new EchoPlayback(++this.seq, data, this.echoes.length, this.group, this.effects, this.particles);
    this.echoes.push(echo);
    this._recolor();
    echo.playCreationFeedback(this.bus);
    this.bus.emit('echo:created', {
      id: echo.id,
      colorIndex: echo.colorIndex,
      color: echo.color,
      x: echo.samples[0].x,
      y: echo.samples[0].y,
      duration: echo.duration,
      active: this.echoes.length,
      evicted: evicted ? evicted.id : null,
    });
    this.createdCount++;
    return echo;
  }

  _recolor() {
    for (let i = 0; i < this.echoes.length; i++) this.echoes[i].setColorIndex(i);
  }

  _dispose(echo, evicted) {
    echo.destroy();
    echo.done = true;
    this.bus.emit('echo:ended', { id: echo.id, evicted: !!evicted });
  }

  update(dt) {
    for (let i = this.echoes.length - 1; i >= 0; i--) {
      const echo = this.echoes[i];
      echo.update(dt, this.bus);
      if (echo.done) {
        this.echoes.splice(i, 1);
        // Fade-out poof in the echo colour so its disappearance is visible.
        if (this.particles) this.particles.burst(echo.x, echo.y, 10, echo.color, 3.0, 0.4);
        if (this.effects) this.effects.ring(echo.x, echo.y, echo.color, { r0: 0.3, r1: 1.25, dur: 0.36, width: 0.1, opacity: 0.5 });
        this._dispose(echo, false);
        this._recolor();
      }
    }
  }

  renderVisual(dt, time) {
    for (let i = 0; i < this.echoes.length; i++) this.echoes[i].renderVisual(dt, time);
  }

  /**
   * Echo bodies for world sensors. Echoes are only "present" once started and
   * while not sleeping.
   */
  getBodies() {
    const out = [];
    for (let i = 0; i < this.echoes.length; i++) {
      const e = this.echoes[i];
      if (!e.sleeping) out.push(e.body);
    }
    return out;
  }

  /** Echoes that are currently interactable (started, not sleeping). */
  getActiveEchoes() {
    const out = [];
    for (let i = 0; i < this.echoes.length; i++) {
      const e = this.echoes[i];
      if (e.started && !e.sleeping && !e.done) out.push(e);
    }
    return out;
  }

  setSleeping(flag) {
    for (let i = 0; i < this.echoes.length; i++) this.echoes[i].sleeping = flag;
  }

  /** An echo with this colour index just pressed a plate or charged a pillar. */
  flashByIndex(colorIndex) {
    for (let i = 0; i < this.echoes.length; i++) {
      const e = this.echoes[i];
      if (e.colorIndex !== colorIndex) continue;
      e.activateFlash();
      if (this.effects) this.effects.ring(e.x, e.y, e.color, { r0: 0.3, r1: 1.6, dur: 0.42, width: 0.14 });
      if (this.particles) this.particles.burst(e.x, e.y, 10, e.color, 3.4, 0.4);
    }
  }

  /** Remove every echo (respawn, stage change, menu). */
  clear(silent = false) {
    while (this.echoes.length) {
      const echo = this.echoes.pop();
      echo.destroy();
      echo.done = true;
      if (!silent) this.bus.emit('echo:ended', { id: echo.id, evicted: true });
    }
  }

  reset() {
    this.clear(true);
    this.seq = 0;
    this.createdCount = 0;
    this.holdTime = ECHO_HOLD_TIME;
  }
}

import * as THREE from 'three';
import { Platform } from './Platform.js';
import { WorldEvents } from './WorldEvents.js';
import { ExitPortal } from './ExitPortal.js';
import { TrapManager } from '../traps/TrapManager.js';
import { MaterialCache } from '../core/MaterialCache.js';
import { COLORS } from '../core/Visuals.js';

/**
 * LevelManager — loads a stage definition into the scene and drives the world.
 *
 * Load order: exit portal -> platforms -> traps -> switches / devices / nodes /
 * gates (WorldEvents). Everything is parented to `this.group`; unload() removes
 * every physics body, disposes every geometry / material and empties the group,
 * so a stage can be rebuilt cleanly on every respawn.
 *
 * Per fixed step the Game calls:
 *   1. level.updateKinematics(dt)      moving platforms + moving walls
 *   2. player.update(...)              (Game)
 *   3. echoes.update(...)              (Game)
 *   4. level.updateInteractions(dt, t) switches, devices, gates, portal, traps,
 *                                      resonance pulses and echo intersections
 */
export class LevelManager {
  constructor({ scene, physics, bus, effects, particles, player, echoes, resonance, score, camera }) {
    this.group = new THREE.Group();
    this.group.name = 'level';
    scene.add(this.group);

    this.physics = physics;
    this.bus = bus;
    this.effects = effects;
    this.camera = camera;
    this.materials = new MaterialCache();
    this.ctx = {
      parent: this.group,
      physics,
      bus,
      effects,
      particles,
      player,
      echoes,
      resonance,
      score,
      camera,
      accent: COLORS.cyan,
      damage: null,
      onComplete: null,
      portal: null,
    };

    this.stage = null;
    /** @type {Platform[]} */
    this.platforms = [];
    this.platformsById = new Map();
    this.traps = null;
    this.world = null;
    this.portal = null;
    this.hints = [];
    this._hintKey = null;
    this._playerBodies = [];
    this._hintAcc = 0;
    this.time = 0;
  }

  /**
   * Build a stage. `damage(reason, trapType, trapId, x, y)` is provided by Game;
   * `onComplete()` is called when the player reaches the portal.
   */
  load(stageDef, { damage, onComplete }) {
    this.unload();
    this.stage = stageDef;
    this.ctx.accent = stageDef.accent ?? COLORS.cyan;
    this.ctx.damage = damage;
    this.ctx.onComplete = onComplete;
    this.materials = new MaterialCache();
    const ctx = this.ctx;
    ctx.materials = this.materials;

    this.portal = new ExitPortal(stageDef.exit, ctx);
    ctx.portal = this.portal;

    for (const def of stageDef.platforms || []) {
      const platform = new Platform(def, ctx);
      this.platforms.push(platform);
      if (def.id) this.platformsById.set(def.id, platform);
    }

    this.traps = new TrapManager(ctx);
    this.traps.load(stageDef.traps || []);
    // Trigger-mode gates read the trap state through the shared context.
    ctx.traps = this.traps;

    this.world = new WorldEvents(ctx);
    this.world.load(stageDef);

    this.hints = stageDef.hints || [];
    this._hintKey = null;
    this._hintAcc = 1;
    this.time = 0;
    this.camera.setBounds(stageDef.bounds || null);
  }

  /** Tear the stage down completely. */
  unload() {
    const physics = this.physics;
    if (this.world) {
      for (const gate of this.world.gates) physics.removePlatform(gate.body);
      this.world.dispose();
      this.world = null;
    }
    if (this.portal) {
      this.portal.dispose();
      this.portal = null;
      this.ctx.portal = null;
    }
    for (const p of this.platforms) {
      physics.removePlatform(p.body);
      p.dispose();
    }
    this.platforms.length = 0;
    this.platformsById.clear();
    if (this.traps) {
      this.traps.dispose();
      this.traps = null;
    }
    this.ctx.traps = null;
    this.materials.dispose();
    this.materials = new MaterialCache();
    this.ctx.materials = null;
    while (this.group.children.length > 0) this.group.remove(this.group.children[0]);
    this.stage = null;
    this.hints = [];
    this._hintKey = null;
    this._playerBodies.length = 0;
  }

  getPlatform(id) {
    return this.platformsById.get(id) || null;
  }

  /** Does this id (or list of ids) belong to a trap or moving platform with adjustable timing? */
  hasTimingTarget(idOrIds) {
    if (Array.isArray(idOrIds)) return idOrIds.length > 0 && idOrIds.every((id) => this.hasTimingTarget(id));
    const trap = this.traps ? this.traps.get(idOrIds) : null;
    if (trap && typeof trap.adjustTiming === 'function') return true;
    const platform = this.getPlatform(idOrIds);
    return !!(platform && platform.move);
  }

  adjustTiming(idOrIds, opts) {
    if (Array.isArray(idOrIds)) {
      let any = false;
      for (const id of idOrIds) any = this.adjustTiming(id, opts) || any;
      return any;
    }
    const trap = this.traps ? this.traps.get(idOrIds) : null;
    if (trap && typeof trap.adjustTiming === 'function') return trap.adjustTiming(opts);
    const platform = this.getPlatform(idOrIds);
    if (platform) return platform.adjustTiming(opts);
    return false;
  }

  /** 1. Moving obstacles that must move before the player's physics step. */
  updateKinematics(dt) {
    for (let i = 0; i < this.platforms.length; i++) this.platforms[i].update(dt);
    if (this.traps) this.traps.updateKinematics(dt, this.time);
  }

  /** 4. Switches, devices, gates, portal, traps, resonance and hints. */
  updateInteractions(dt, time) {
    if (!this.world) return;
    this.time = time;
    const player = this.ctx.player;

    // Bodies that can trigger things: the player while alive, plus active echoes.
    const playerBodies = this._playerBodies;
    playerBodies.length = 0;
    if (player.alive) playerBodies.push(player.body);
    const echoBodies = this.ctx.echoes.getBodies();
    const activeEchoes = this.ctx.echoes.getActiveEchoes();

    this.world.update(dt, playerBodies, echoBodies, time);
    this.ctx.resonance.update(dt, activeEchoes);
    if (this.traps) this.traps.update(dt, time);
    this._updateHints(dt);
  }

  _updateHints(dt) {
    // Context hints are checked a few times per second, not every step.
    this._hintAcc += dt;
    if (this._hintAcc < 0.1) return;
    this._hintAcc = 0;
    const player = this.ctx.player;
    let key = null;
    let text = null;
    if (player.alive) {
      for (let i = 0; i < this.hints.length; i++) {
        const h = this.hints[i];
        // Optional height limits (v0.3.1) let two floors share the same x range.
        const inY = (h.minY === undefined || player.body.y >= h.minY) && (h.maxY === undefined || player.body.y <= h.maxY);
        if (player.body.x >= h.minX && player.body.x <= h.maxX && inY) {
          key = `${i}:${h.text}`;
          text = h.text;
          break;
        }
      }
    }
    if (key !== this._hintKey) {
      this._hintKey = key;
      this.bus.emit('hint', { text, key, area: true });
    }
  }

  /** Presentation-only updates for level geometry. */
  renderVisual(dt, time) {
    for (let i = 0; i < this.platforms.length; i++) this.platforms[i].renderVisual(dt, time);
  }
}

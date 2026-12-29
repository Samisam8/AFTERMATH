import * as THREE from 'three';
import { FakeFloor } from './FakeFloor.js';
import { MovingWall } from './MovingWall.js';
import { PhantomPlatform } from './PhantomPlatform.js';
import { GravityTrap } from './GravityTrap.js';

const TRAP_TYPES = Object.freeze({
  fakeFloor: FakeFloor,
  movingWall: MovingWall,
  phantomPlatform: PhantomPlatform,
  gravityTrap: GravityTrap,
});

/**
 * TrapManager — builds the four betrayal trap types from level data, advances
 * them, and exposes id lookups so the troll director can arm traps or change
 * their timing without knowing their internals.
 *
 * `updateKinematics` runs before the player's physics step (moving walls push
 * the player); `update` runs after it (collapses, ghosts, gravity flips).
 */
export class TrapManager {
  constructor(ctx) {
    this.ctx = ctx;
    this.physics = ctx.physics;
    this.group = new THREE.Group();
    this.group.name = 'traps';
    ctx.parent.add(this.group);
    /** @type {Array<FakeFloor|MovingWall|PhantomPlatform|GravityTrap>} */
    this.traps = [];
    this.byId = new Map();
    this.byType = new Map();
  }

  load(defs = []) {
    for (const def of defs) {
      const Type = TRAP_TYPES[def.type];
      if (!Type) continue;
      const trap = new Type(def, { ...this.ctx, parent: this.group });
      this.traps.push(trap);
      this.byId.set(trap.id, trap);
      let list = this.byType.get(trap.type);
      if (!list) {
        list = [];
        this.byType.set(trap.type, list);
      }
      list.push(trap);
    }
  }

  get(id) {
    return this.byId.get(id) || null;
  }

  getByType(type) {
    return this.byType.get(type) || [];
  }

  /** Immediate warnings / disarm arm state, then per-step logic. */
  updateKinematics(dt, time) {
    for (let i = 0; i < this.traps.length; i++) {
      const trap = this.traps[i];
      if (trap.type === 'movingWall') trap.updateKinematics(dt, time);
    }
  }

  update(dt, time) {
    for (let i = 0; i < this.traps.length; i++) this.traps[i].update(dt, time);
  }

  /** Director: activate a dormant trap. Returns true when something changed. */
  arm(id) {
    const trap = this.byId.get(id);
    if (!trap) return false;
    if (typeof trap.arm === 'function') return trap.arm();
    if (typeof trap.activate === 'function') return trap.activate();
    return false;
  }

  /** Director: change a trap's timing. Returns true when applied. */
  adjustTiming(id, opts) {
    const trap = this.byId.get(id);
    if (!trap || typeof trap.adjustTiming !== 'function') return false;
    return trap.adjustTiming(opts);
  }

  reset() {
    for (const trap of this.traps) trap.reset();
  }

  dispose() {
    for (const trap of this.traps) {
      this.physics.removePlatform(trap.body);
      trap.dispose();
    }
    this.traps.length = 0;
    this.byId.clear();
    this.byType.clear();
    if (this.group.parent) this.group.parent.remove(this.group);
  }
}

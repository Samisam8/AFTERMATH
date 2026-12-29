import { CollisionLayers } from './CollisionLayers.js';

/**
 * Physics2D — a tiny custom AABB physics world, enough for a tight 2D platformer.
 *
 * Design:
 *  - Static and kinematic obstacles are "platforms" (anything with {x, y, hw, hh, solid, layer}).
 *  - Player-like objects are "dynamic bodies" with velocity.
 *  - Movement is resolved one axis at a time (X first, then Y), which is stable for
 *    platformers and gives clean ground / ceiling / wall detection without a general solver.
 *  - Moving platforms are advanced by their owners before dynamic bodies move. Each
 *    platform stores its per-step delta (dx, dy); a body whose `ground` is that platform
 *    is carried by it, so the player rides moving platforms without sliding.
 *  - The solver is deterministic and runs inside the fixed timestep, so behaviour does
 *    not depend on the display frame rate.
 */
/**
 * Skin width used when testing overlap for wall / ceiling resolution. A body
 * standing exactly on a platform touches it at |dy| === hh + p.hh; without a
 * small epsilon, floating-point rounding (for example top 1.2 minus half height
 * 0.4 gives 0.7999999999999999) can make that touch look like an overlap, and
 * the horizontal sweep would then snap the body to the platform's side face.
 */
const SKIN = 0.002;

export class Body {
  constructor(opts = {}) {
    this.x = opts.x ?? 0;
    this.y = opts.y ?? 0;
    this.hw = opts.hw ?? 0.5;
    this.hh = opts.hh ?? 0.5;
    this.vx = 0;
    this.vy = 0;
    this.layer = opts.layer ?? CollisionLayers.WORLD;
    this.mask = opts.mask ?? 0xffff;
    this.solid = true;
    this.oneWay = false;
    this.kind = opts.kind ?? 'static';
    this.dx = 0; // per-step platform delta
    this.dy = 0;
    // Results of the last moveBody call
    this.grounded = false;
    this.ground = null;
    this.touchDown = false;
    this.touchUp = false;
    this.hitWall = 0; // -1 left wall, +1 right wall, 0 none
  }
}

export class Physics2D {
  constructor() {
    /** @type {Body[]} obstacles (static and kinematic) */
    this.platforms = [];
    /** @type {Body[]} moving bodies solved by moveBody */
    this.dynamics = [];
  }

  addPlatform(body) {
    if (!this.platforms.includes(body)) this.platforms.push(body);
    return body;
  }

  removePlatform(body) {
    const i = this.platforms.indexOf(body);
    if (i >= 0) this.platforms.splice(i, 1);
  }

  addDynamic(body) {
    if (!this.dynamics.includes(body)) this.dynamics.push(body);
    return body;
  }

  removeDynamic(body) {
    const i = this.dynamics.indexOf(body);
    if (i >= 0) this.dynamics.splice(i, 1);
  }

  /** Remove every platform / body (used when a stage is unloaded). */
  clear() {
    this.platforms.length = 0;
    this.dynamics.length = 0;
  }

  /** Does body collide with a given platform layer? */
  _collides(body, p) {
    return p.solid && (p.mask & body.layer) !== 0 && (body.mask & p.layer) !== 0;
  }

  /** Is there a solid platform at (x, y) for this body? Optionally ignore one platform. */
  overlapsAt(body, x, y, exclude = null) {
    for (let i = 0; i < this.platforms.length; i++) {
      const p = this.platforms[i];
      if (p === exclude || p.oneWay || !this._collides(body, p)) continue;
      if (Math.abs(x - p.x) < body.hw + p.hw && Math.abs(y - p.y) < body.hh + p.hh) return p;
    }
    return null;
  }

  /**
   * Can `body` stand at (x, y) without overlapping any solid platform?
   * Used by the moving-wall pusher and the troll director fairness checks.
   */
  isFree(body, x, y, exclude = null) {
    return this.overlapsAt(body, x, y, exclude) === null;
  }

  /**
   * Integrate a dynamic body for one fixed step.
   * Reads body.vx / body.vy, resolves collisions, writes back position, zeroed
   * velocities on contact and the touch flags (touchDown, touchUp, hitWall, ground).
   */
  moveBody(body, dt) {
    // 1. Ride the platform we stood on last step.
    if (body.ground && body.ground.solid) {
      body.x += body.ground.dx;
      body.y += body.ground.dy;
    }

    const platforms = this.platforms;

    // 2. Horizontal sweep.
    body.touchDown = false;
    body.touchUp = false;
    body.ground = null;
    body.hitWall = 0;

    const dx = body.vx * dt;
    if (dx !== 0) {
      body.x += dx;
      for (let i = 0; i < platforms.length; i++) {
        const p = platforms[i];
        if (p.oneWay || !this._collides(body, p)) continue;
        if (Math.abs(body.x - p.x) < body.hw + p.hw && Math.abs(body.y - p.y) < body.hh + p.hh - SKIN) {
          if (dx > 0) {
            body.x = p.x - p.hw - body.hw;
            body.hitWall = 1;
          } else {
            body.x = p.x + p.hw + body.hw;
            body.hitWall = -1;
          }
          body.vx = 0;
          break;
        }
      }
    }

    // 3. Vertical sweep.
    const dy = body.vy * dt;
    if (dy !== 0) {
      const prevY = body.y;
      body.y += dy;
      for (let i = 0; i < platforms.length; i++) {
        const p = platforms[i];
        if (!this._collides(body, p)) continue;
        if (p.oneWay) {
          // One-way platforms only catch bodies that fall onto them from above.
          if (dy > 0) continue;
          if (prevY - body.hh < p.y + p.hh - 0.03) continue;
        }
        if (Math.abs(body.x - p.x) < body.hw + p.hw - SKIN && Math.abs(body.y - p.y) < body.hh + p.hh) {
          if (dy < 0) {
            body.y = p.y + p.hh + body.hh;
            body.touchDown = true;
            body.ground = p;
          } else {
            body.y = p.y - p.hh - body.hh;
            body.touchUp = true;
          }
          body.vy = 0;
          break;
        }
      }
    }
  }
}

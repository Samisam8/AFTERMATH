import * as THREE from 'three';
import { Body } from '../physics/Physics2D.js';
import { CollisionLayers } from '../physics/CollisionLayers.js';
import { roundedRectGeometry, roundedRectLineGeometry, smoothstep, clamp, hexColor, COLORS } from '../core/Visuals.js';

/**
 * MovingWall (trap B, "Betrayal Wall") — a solid slab that patrols, ambushes
 * or closes a path. Level data:
 *   { id, x, y (centre of travel), w, h, axis: 'x'|'y', range (half travel),
 *     period, phase, pause, dormant, telegraph = 0.45, oneShot = false,
 *     hold = Infinity, trigger = { type: 'line', x, dir } | { type: 'proximity', dist },
 *     singleUse = true }
 *
 * Patrol (default, unchanged since 0.1): smoothstep sweep between
 * (centre - range) and (centre + range) with a pause at each end. It pushes
 * the player out of its way and only kills when both pushes are blocked by
 * other geometry (crush).
 *
 * Ambush / blocker (`oneShot: true`): the wall is parked at s = 0 (centre -
 * range) and waits. A trigger (a player x line, proximity, or the troll
 * director calling activate()) starts a TELEGRAPH: the outline flashes amber
 * and red, the wall shakes and `trap:warning` fires. After `telegraph` seconds
 * the wall sweeps once to s = 1 (centre + range), pushes the player out of the
 * way, and holds there for `hold` seconds (Infinity = a permanent block, for
 * example a barrier that closes the way back). With a finite `hold` it then
 * slides back to s = 0; `singleUse` walls stay parked afterwards. A one-shot
 * wall has no ceiling squeeze of its own and can never soft-lock a stage:
 * finite-hold walls return, permanent blockers are placed where progress does
 * not depend on them, and a respawn resets everything.
 *
 * A thin rail marks the travel path of every one-shot wall so the player can
 * read where it comes from before it moves.
 */
export class MovingWall {
  constructor(def, ctx) {
    this.def = def;
    this.ctx = ctx;
    this.id = def.id;
    this.type = 'movingWall';
    this.cx0 = def.x;
    this.cy0 = def.y;
    this.w = def.w;
    this.h = def.h;
    this.axis = def.axis === 'y' ? 'y' : 'x';
    this.range = def.range ?? 3;
    this.period = def.period ?? 4;
    this.pause = def.pause ?? 0.7;
    this.defPhase = def.phase ?? 0;
    this.defPeriod = this.period;
    this.phase = this.defPhase;
    this.cycleT = 0;
    this.s = 0.5; // patrol starts in the middle of the sweep

    this.oneShot = !!def.oneShot;
    this.defTelegraph = def.telegraph ?? 0.45;
    this.telegraphTime = this.defTelegraph;
    this.holdTime = def.hold ?? Infinity;
    this.singleUse = def.singleUse !== false;
    this.trigger = def.trigger || null;
    this.triggerArmed = true;

    // Patrol: active unless dormant. One-shot: parked until triggered.
    this.active = this.oneShot ? false : !def.dormant;
    this.armed = this.active;
    // idle | telegraph | active (sweeping or patrolling) | hold | returning | done
    this.state = this.active ? 'active' : 'idle';
    this.timer = 0;
    this.sweepT = 0;
    this.hint = 0;

    this.body = new Body({ x: def.x, y: def.y, hw: def.w / 2, hh: def.h / 2, layer: CollisionLayers.TRAP, kind: 'movingWall' });
    this.body.owner = this;
    ctx.physics.addPlatform(this.body);

    this._build(ctx);
    // Place at the parked / mid position without applying forces.
    const s0 = this.oneShot ? 0 : this._computeS(0);
    this._applyPosition(s0, 0, 0, true);
  }

  _build(ctx) {
    const r = Math.min(0.22, this.w * 0.35, this.h * 0.35);
    this.group = new THREE.Group();

    this.fillMat = new THREE.MeshBasicMaterial({ color: 0x2a1633 });
    this.fill = new THREE.Mesh(roundedRectGeometry(this.w, this.h, r), this.fillMat);
    this.group.add(this.fill);

    this.lineMat = new THREE.LineBasicMaterial({ color: COLORS.red, transparent: true, opacity: 0.9 });
    this.line = new THREE.LineLoop(roundedRectLineGeometry(this.w, this.h, r), this.lineMat);
    this.line.position.z = 0.02;
    this.group.add(this.line);

    // Hazard chevrons laid out along +x, then rotated for axis / direction.
    this.arrowMat = new THREE.MeshBasicMaterial({ color: COLORS.orange, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
    this.arrows = new THREE.Group();
    const tri = new THREE.Shape();
    tri.moveTo(0.16, 0);
    tri.lineTo(-0.1, 0.15);
    tri.lineTo(-0.1, -0.15);
    tri.closePath();
    const triGeo = new THREE.ShapeGeometry(tri);
    const long = this.axis === 'x' ? this.w : this.h;
    const count = Math.max(2, Math.floor(long / 1.1));
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(triGeo, this.arrowMat);
      m.position.x = -long / 2 + ((i + 0.5) / count) * long;
      m.position.z = 0.03;
      this.arrows.add(m);
    }
    this.arrows.scale.setScalar(0.9);
    this.group.add(this.arrows);

    ctx.parent.add(this.group);

    // Travel rail for one-shot walls: shows the whole sweep path in advance.
    this.rail = null;
    if (this.oneShot) {
      this.railMat = new THREE.LineBasicMaterial({ color: COLORS.orange, transparent: true, opacity: 0.22, depthWrite: false });
      const a = this.axis === 'x' ? this.cx0 - this.range : this.cx0;
      const b = this.axis === 'y' ? this.cy0 - this.range : this.cy0;
      const c = this.axis === 'x' ? this.cx0 + this.range : this.cx0;
      const d = this.axis === 'y' ? this.cy0 + this.range : this.cy0;
      const pts = [new THREE.Vector3(a, b, 0.6), new THREE.Vector3(c, d, 0.6)];
      this.rail = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), this.railMat);
      ctx.parent.add(this.rail);
    }
  }

  /** Duration of one sweep of a one-shot wall (seconds). */
  _sweepTime() {
    return clamp(this.period / 2 - this.pause, 0.2, 4);
  }

  _computeS(dt) {
    if (!this.active) return 0.5;
    this.cycleT += dt;
    const period = this.period;
    const moveTime = Math.max(0.2, period / 2 - this.pause);
    let u = (((this.cycleT + this.phase * period) % period) + period) % period;
    if (u < moveTime) return smoothstep(u / moveTime);
    if (u < moveTime + this.pause) return 1;
    if (u < 2 * moveTime + this.pause) return 1 - smoothstep((u - moveTime - this.pause) / moveTime);
    return 0;
  }

  _applyPosition(s, dt, time, silent = false) {
    const b = this.body;
    const prevX = b.x;
    const prevY = b.y;
    const off = this.range * (2 * s - 1);
    const nx = this.cx0 + (this.axis === 'x' ? off : 0);
    const ny = this.cy0 + (this.axis === 'y' ? off : 0);
    const dx = nx - prevX;
    const dy = ny - prevY;
    b.dx = dx;
    b.dy = dy;
    b.x = nx;
    b.y = ny;
    this.s = s;
    if (dx !== 0) this.dir = Math.sign(dx);
    else if (dy !== 0) this.dir = Math.sign(dy);

    this.group.position.set(nx, ny, 0.7);
    const baseAngle = this.axis === 'x' ? 0 : -Math.PI / 2;
    this.arrows.rotation.z = baseAngle + (this.dir < 0 ? Math.PI : 0);

    if (silent) return;

    // Push the player out of the way, or crush if there is no way out.
    const p = this.ctx.player;
    if ((dx !== 0 || dy !== 0) && p.alive) {
      const result = this._pushBody(p.body, dx, dy);
      if (result === 'crush') {
        this.ctx.damage('Crushed by the moving wall.', 'movingWall', this.id, p.body.x, p.body.y);
      }
    }
  }

  /** Begin the telegraph before a wall starts to move. Returns false if not idle. */
  _startTelegraph() {
    if (this.state !== 'idle') return false;
    this.armed = true;
    this.hint = 1;
    const c = this.ctx;
    c.effects.ring(this.body.x, this.body.y, COLORS.orange, { r0: 0.3, r1: 2.4, dur: 0.5, width: 0.18 });
    c.bus.emit('trap:armed', { trap: 'movingWall', id: this.id, x: this.body.x, y: this.body.y });
    if (this.telegraphTime > 0) {
      this.state = 'telegraph';
      this.timer = this.telegraphTime;
      c.bus.emit('trap:warning', { trap: 'movingWall', id: this.id, x: this.body.x, y: this.body.y, delay: this.telegraphTime, telegraph: true });
    } else {
      this._startActive();
    }
    return true;
  }

  _startActive() {
    this.state = 'active';
    this.active = true;
    this.armed = true;
    this.sweepT = 0;
    this.cycleT = 0;
  }

  _triggerMet() {
    const t = this.trigger;
    if (!t) return false;
    const p = this.ctx.player;
    if (!p.alive) return false;
    if (t.type === 'line') {
      return t.dir === 'left' ? p.body.x <= t.x : p.body.x >= t.x;
    }
    if (t.type === 'proximity') {
      const d = t.dist ?? 4;
      return Math.abs(p.body.x - this.body.x) <= d && Math.abs(p.body.y - this.body.y) <= d + 2.5;
    }
    return false;
  }

  /** Kinematic update: called before the player's physics step. */
  updateKinematics(dt, time) {
    if (!this.oneShot) {
      if (this.state === 'telegraph') {
        this.timer -= dt;
        if (this.timer <= 0) this._startActive();
        return;
      }
      const s = this._computeS(dt);
      this._applyPosition(s, dt, time);
      return;
    }

    // --- One-shot wall state machine ---
    const p = this.ctx.player;
    if (this.state === 'idle') {
      if (this.triggerArmed && this._triggerMet()) {
        this.triggerArmed = false;
        this._startTelegraph();
      }
      return;
    }
    if (this.state === 'telegraph') {
      this.timer -= dt;
      if (this.timer <= 0) this._startActive();
      return;
    }
    if (this.state === 'active') {
      this.sweepT += dt;
      const k = clamp(this.sweepT / this._sweepTime(), 0, 1);
      this._applyPosition(smoothstep(k), dt, time);
      if (k >= 1) {
        if (this.holdTime === Infinity) {
          this.state = 'hold';
          this.timer = Infinity;
          this.holdCount = 0;
        } else if (this.holdTime > 0) {
          this.state = 'hold';
          this.timer = this.holdTime;
        } else {
          this._beginReturn();
        }
      }
      return;
    }
    if (this.state === 'hold') {
      if (this.timer !== Infinity) {
        this.timer -= dt;
        if (this.timer <= 0) this._beginReturn();
      }
      return;
    }
    if (this.state === 'returning') {
      this.sweepT += dt;
      const k = clamp(this.sweepT / this._sweepTime(), 0, 1);
      this._applyPosition(1 - smoothstep(k), dt, time);
      if (k >= 1) {
        this._applyPosition(0, dt, time, true);
        this.active = false;
        this.armed = false;
        this.state = this.singleUse ? 'done' : 'idle';
        if (this.ctx.player.alive && this._triggerMet()) this.triggerArmed = false;
        else this.triggerArmed = true;
      }
      return;
    }
    void p;
  }

  _beginReturn() {
    this.state = 'returning';
    this.sweepT = 0;
  }

  update(dt, time) {
    const p = this.ctx.player;
    if (this.hint > 0) this.hint = Math.max(0, this.hint - dt * 2);

    // --- Visuals ---
    if (this.state === 'telegraph') {
      const blink = Math.sin(time * 42) > 0 ? 1 : 0.25;
      this.lineMat.color.copy(hexColor(COLORS.orange)).lerp(hexColor(COLORS.red), 0.55);
      this.lineMat.opacity = 0.55 + 0.45 * blink;
      this.arrowMat.color.setHex(COLORS.red);
      this.arrowMat.opacity = 0.55 + 0.45 * blink;
      const amp = 0.03 + 0.03 * (1 - clamp(this.timer / Math.max(0.01, this.telegraphTime), 0, 1));
      this.group.position.set(this.body.x + Math.sin(time * 88) * amp, this.body.y + Math.sin(time * 71) * amp * 0.6, 0.7);
    } else {
      const moving = this.state === 'active' || this.state === 'returning';
      this.lineMat.color.setHex(COLORS.red);
      this.lineMat.opacity = 0.75 + 0.2 * Math.sin(time * 6) + (moving ? 0.1 : 0) + 0.25 * this.hint;
      this.arrowMat.color.setHex(this.state === 'done' || (this.state === 'idle' && this.oneShot) ? COLORS.orange : COLORS.orange);
      this.arrowMat.opacity = (this.state === 'idle' || this.state === 'done' ? 0.4 : 0.65) + 0.2 * Math.sin(time * 9 + (moving ? 1 : 0)) + 0.25 * this.hint;
      if (!moving) {
        // Parked: hold the exact body position (the sweep applies it otherwise).
        this.group.position.set(this.body.x, this.body.y, 0.7);
      }
    }
    if (this.rail) {
      this.railMat.opacity = 0.14 + 0.1 * (0.5 + 0.5 * Math.sin(time * 2.2)) + (this.state === 'telegraph' ? 0.3 : 0);
    }
    void p;
  }

  /**
   * Push a dynamic body out of the slab. Returns 'none' | 'pushed' | 'crush'.
   * Primary push follows the motion axis; if blocked, the perpendicular axis is
   * tried (shorter way out). Both blocked means the body is squeezed.
   */
  _pushBody(body, dx, dy) {
    const p = this.body;
    const physics = this.ctx.physics;
    const ox = p.hw + body.hw - Math.abs(body.x - p.x);
    const oy = p.hh + body.hh - Math.abs(body.y - p.y);
    if (ox <= 0 || oy <= 0) return 'none';

    const tryX = (sx) => {
      const nx = p.x + sx * (p.hw + body.hw + 0.002);
      if (physics.isFree(body, nx, body.y, p)) {
        body.x = nx;
        return true;
      }
      return false;
    };
    const tryY = (sy) => {
      const ny = p.y + sy * (p.hh + body.hh + 0.002);
      if (physics.isFree(body, body.x, ny, p)) {
        body.y = ny;
        return true;
      }
      return false;
    };

    if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) {
      if (tryX(dx > 0 ? 1 : -1)) return 'pushed';
      if (tryY(body.y >= p.y ? 1 : -1)) return 'pushed';
      return 'crush';
    }
    if (dy !== 0) {
      if (tryY(dy > 0 ? 1 : -1)) return 'pushed';
      if (tryX(body.x >= p.x ? 1 : -1)) return 'pushed';
      return 'crush';
    }
    return 'none';
  }

  /** Director action: start a dormant / parked wall (with its telegraph). */
  activate() {
    return this._startTelegraph();
  }

  /** Alias so TrapManager.arm() works for walls too. */
  arm() {
    return this._startTelegraph();
  }

  /** Director action: slow the wall down (factor > 1) keeping its current spot. */
  adjustTiming({ delta = 0, factor = 1 } = {}) {
    if (this.oneShot) {
      // Gentler ambush: a longer telegraph before the wall moves.
      this.telegraphTime = clamp(this.telegraphTime * factor + delta, 0.25, 1.4);
      this.hint = 1;
      return true;
    }
    const oldPeriod = this.period;
    const u = (((this.cycleT + this.phase * oldPeriod) % oldPeriod) + oldPeriod) % oldPeriod;
    let next = delta ? oldPeriod + delta : oldPeriod * factor;
    next = Math.max(1.4, Math.min(14, next));
    this.period = next;
    this.phase = (u / next) % 1;
    this.cycleT = 0;
    this.hint = 1;
    return true;
  }

  reset() {
    this.period = this.defPeriod;
    this.phase = this.defPhase;
    this.cycleT = 0;
    this.telegraphTime = this.defTelegraph;
    this.triggerArmed = true;
    this.hint = 0;
    this.timer = 0;
    this.sweepT = 0;
    if (this.oneShot) {
      this.active = false;
      this.armed = false;
      this.state = 'idle';
      this._applyPosition(0, 0, 0, true);
    } else {
      this.active = !this.def.dormant;
      this.armed = this.active;
      this.state = this.active ? 'active' : 'idle';
      this._applyPosition(this._computeS(0), 0, 0, true);
    }
  }

  dispose() {
    if (this.group.parent) this.group.parent.remove(this.group);
    if (this.rail && this.rail.parent) {
      this.rail.parent.remove(this.rail);
      this.rail.geometry.dispose();
      this.railMat.dispose();
    }
    this.fill.geometry.dispose();
    this.line.geometry.dispose();
    this.arrowMat.dispose();
    this.fillMat.dispose();
    this.lineMat.dispose();
  }
}

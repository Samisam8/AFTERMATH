import * as THREE from 'three';
import { Body } from '../physics/Physics2D.js';
import { CollisionLayers } from '../physics/CollisionLayers.js';
import { roundedRectGeometry, roundedRectLineGeometry, smoothstep, hexColor, COLORS } from '../core/Visuals.js';

/**
 * MovingWall (trap B) — a solid slab that patrols left/right or up/down.
 *
 * Level data: { id, x, y (centre of travel), w, h, axis: 'x'|'y', range
 * (half travel), period, phase, pause, dormant }.
 * The motion is a smoothstep sweep between (centre - range) and (centre +
 * range) with a configurable pause at each end, so it always follows the same
 * readable rhythm and never traps the player permanently: as it moves it pushes
 * the player out of its way (along its motion first, then sideways if it would
 * crush them). Only when both pushes are blocked by other geometry is the
 * player crushed and killed.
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
    this.s = 0.5; // start in the middle of the sweep
    this.dir = 1;
    this.active = !def.dormant;
    this.hint = 0;
    this.initialised = false;

    this.body = new Body({ x: def.x, y: def.y, hw: def.w / 2, hh: def.h / 2, layer: CollisionLayers.TRAP, kind: 'movingWall' });
    this.body.owner = this;
    ctx.physics.addPlatform(this.body);

    this._build(ctx);
    // Place at the position for s = 0.5 of the current cycle without applying forces.
    this._applyPosition(this._computeS(0), 0, 0, true);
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

    const flash = (dx !== 0 || dy !== 0) ? 1 : 0;
    this.lineMat.opacity = 0.75 + 0.2 * Math.sin(time * 6) + 0.1 * flash;
    this.arrowMat.opacity = 0.65 + 0.25 * Math.sin(time * 9 + (dx !== 0 || dy !== 0 ? 1 : 0));
    if (this.hint > 0) this.hint = Math.max(0, this.hint - dt * 2);
  }

  /** Kinematic update: called before the player's physics step. */
  updateKinematics(dt, time) {
    const s = this._computeS(dt);
    this._applyPosition(s, dt, time);
  }

  update(dt, time) {
    // Small idle pulse of the outline so the wall always reads as "active".
    if (this.hint > 0) this.hint = Math.max(0, this.hint - dt * 2);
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

  /** Director action: start a dormant wall. */
  activate() {
    if (this.active) return false;
    this.active = true;
    this.hint = 1;
    this.ctx.effects.ring(this.body.x, this.body.y, COLORS.orange, { r0: 0.3, r1: 2.4, dur: 0.5, width: 0.18 });
    this.ctx.bus.emit('trap:armed', { trap: 'movingWall', id: this.id, x: this.body.x, y: this.body.y });
    return true;
  }

  /** Director action: slow the wall down (factor > 1) keeping its current spot. */
  adjustTiming({ delta = 0, factor = 1 } = {}) {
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
    this.active = !this.def.dormant;
    this.hint = 0;
    this._applyPosition(this._computeS(0), 0, 0, true);
  }

  dispose() {
    if (this.group.parent) this.group.parent.remove(this.group);
    this.fill.geometry.dispose();
    this.line.geometry.dispose();
    this.arrowMat.dispose();
    this.fillMat.dispose();
    this.lineMat.dispose();
  }
}

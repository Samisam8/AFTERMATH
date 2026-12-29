import * as THREE from 'three';
import { Body } from '../physics/Physics2D.js';
import { CollisionLayers } from '../physics/CollisionLayers.js';
import { boxFromTopLeft } from '../physics/Collision.js';
import { roundedRectGeometry, roundedRectLineGeometry, smoothstep, hexColor, COLORS } from '../core/Visuals.js';

let uid = 0;

/**
 * Platform — a solid piece of level geometry.
 *
 * Kinds:
 *  - solid / soft / metal: static, rounded rectangle with a neon outline
 *  - moving: kinematic platform that travels (dx, dy) with a pause at each end
 *    (configurable period / phase / pause; can start dormant until the troll
 *    director activates it)
 *  - hidden: exists but is invisible and non-solid until reveal() is called
 *    (a route revealed by the troll director or a scripted event)
 *
 * Coordinate convention from level data: x = left edge, top = top surface,
 * w = width, h = thickness (grows downward).
 */
export class Platform {
  constructor(def, ctx) {
    this.def = def;
    this.ctx = ctx;
    this.id = def.id || `platform-${++uid}`;
    this.kind = def.kind || 'solid';
    this.w = def.w;
    this.h = def.h ?? 1;
    this.top = def.top;
    this.left = def.x;

    const box = boxFromTopLeft(def.x, def.top, def.w, this.h);
    this.baseX = box.x;
    this.baseY = box.y;

    this.hidden = this.kind === 'hidden';
    this.revealed = !this.hidden;
    this.spawnAnim = 0;

    const moving = this.kind === 'moving';
    const layer = moving ? CollisionLayers.PLATFORM : CollisionLayers.WORLD;
    this.body = new Body({ x: box.x, y: box.y, hw: box.hw, hh: box.hh, layer, kind: moving ? 'kinematic' : 'static' });
    this.body.owner = this;
    this.body.oneWay = !!def.oneWay;
    this.body.solid = !this.hidden;
    ctx.physics.addPlatform(this.body);

    const mv = def.move;
    this.move = mv
      ? {
          dx: mv.dx || 0,
          dy: mv.dy || 0,
          period: mv.period || 4,
          phase: mv.phase || 0,
          pause: mv.pause || 0,
          cycleT: 0,
        }
      : null;
    this.active = !(mv && mv.dormant);
    this.s = 0;

    this._buildVisuals(ctx);
  }

  _buildVisuals(ctx) {
    const { materials } = ctx;
    const accent = this.def.accent ?? (this.hidden ? COLORS.gold : ctx.accent ?? COLORS.cyan);
    const fillColor = this.kind === 'soft' ? 0x18214a : this.kind === 'metal' ? 0x101830 : this.hidden ? 0x1c1a2a : 0x121a36;
    const r = Math.min(this.def.r ?? 0.24, this.h * 0.45, this.w * 0.45);

    const fillMat = materials.get(`plat-fill-${fillColor}`, () => new THREE.MeshBasicMaterial({ color: fillColor }));
    const lineMat = materials.get(`plat-line-${accent}`, () => new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.85 }));
    const topMat = materials.get(`plat-top-${accent}`, () =>
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending }),
    );

    this.group = new THREE.Group();
    this.group.position.set(this.baseX, this.baseY, 0);

    this.fill = new THREE.Mesh(roundedRectGeometry(this.w, this.h, r), fillMat);
    this.fill.position.z = 0;
    this.group.add(this.fill);

    this.line = new THREE.LineLoop(roundedRectLineGeometry(this.w, this.h, r), lineMat);
    this.line.position.z = 0.02;
    this.group.add(this.line);

    // Thin glow strip just under the top edge — the "neon tube".
    this.strip = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(0.2, this.w - 2 * r - 0.12), 0.075), topMat);
    this.strip.position.set(0, this.h / 2 - 0.11, 0.03);
    this.group.add(this.strip);

    // Travel rail for moving platforms (static, does not move with the platform).
    if (this.move && (this.move.dx !== 0 || this.move.dy !== 0)) {
      const ax = this.baseX;
      const ay = this.baseY;
      const bx = this.baseX + this.move.dx;
      const by = this.baseY + this.move.dy;
      const railMat = materials.get(`plat-rail-${accent}`, () =>
        new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.28, depthWrite: false }),
      );
      const railGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(ax, ay, -0.05), new THREE.Vector3(bx, by, -0.05)]);
      this.rail = new THREE.Line(railGeo, railMat);
      ctx.parent.add(this.rail);
    }

    this.group.visible = this.revealed;
    if (this.hidden) this.spawnAnim = 1;
    ctx.parent.add(this.group);
  }

  /** Director action: reveal a hidden route. */
  reveal() {
    if (this.revealed) return false;
    this.revealed = true;
    this.body.solid = true;
    this.group.visible = true;
    this.spawnAnim = 0;
    const c = this.ctx;
    c.effects.ring(this.body.x, this.body.y, COLORS.gold, { r0: 0.3, r1: Math.max(this.w, 2) * 0.8, dur: 0.6, width: 0.2 });
    c.particles.burst(this.body.x, this.body.y + this.h / 2, 18, COLORS.gold, 4, 0.6, { up: 1.5 });
    c.bus.emit('world:revealed', { id: this.id, x: this.body.x, y: this.body.y });
    return true;
  }

  /** Director action: start a dormant moving platform. */
  activate() {
    if (this.active) return false;
    this.active = true;
    this.spawnAnim = 0;
    const c = this.ctx;
    c.effects.ring(this.baseX, this.baseY, COLORS.gold, { r0: 0.3, r1: 2.2, dur: 0.5, width: 0.18 });
    c.bus.emit('world:activated', { id: this.id, x: this.baseX, y: this.baseY });
    return true;
  }

  /**
   * Change the travel period while keeping the current position continuous
   * (the director uses this to make a moving platform gentler).
   */
  adjustTiming({ factor = 1, delta = 0 } = {}) {
    if (!this.move) return false;
    const m = this.move;
    const oldPeriod = m.period;
    const u = (((m.cycleT + m.phase * oldPeriod) % oldPeriod) + oldPeriod) % oldPeriod;
    let next = delta ? oldPeriod + delta : oldPeriod * factor;
    next = Math.max(1.4, Math.min(12, next));
    m.period = next;
    m.phase = (u / next) % 1;
    m.cycleT = 0;
    return true;
  }

  /** Advance kinematic motion for one fixed step (called before the player moves). */
  update(dt) {
    if (!this.move || this.hidden) return;
    const m = this.move;
    const b = this.body;
    let s = 0;
    if (this.active) {
      m.cycleT += dt;
      const period = m.period;
      const moveTime = Math.max(0.1, period / 2 - m.pause);
      let u = (m.cycleT + m.phase * period) % period;
      if (u < 0) u += period;
      if (u < moveTime) s = smoothstep(u / moveTime);
      else if (u < moveTime + m.pause) s = 1;
      else if (u < 2 * moveTime + m.pause) s = 1 - smoothstep((u - moveTime - m.pause) / moveTime);
      else s = 0;
    }
    this.s = s;
    const nx = this.baseX + m.dx * s;
    const ny = this.baseY + m.dy * s;
    b.dx = nx - b.x;
    b.dy = ny - b.y;
    b.x = nx;
    b.y = ny;
    this.group.position.x = nx;
    this.group.position.y = ny;
    if (this.spawnAnim > 0) this.spawnAnim = Math.max(0, this.spawnAnim - dt);
  }

  /** Presentation tweaks (called every rendered frame with a fixed-step-lite dt). */
  renderVisual(dt, time) {
    if (!this.revealed) return;
    if (this.kind === 'moving' || this.hidden) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 3.2 + this.baseX * 0.7);
      this.strip.scale.x = 0.94 + 0.06 * pulse;
    }
    if (this.spawnAnim > 0) {
      const k = 1 - this.spawnAnim / 0.3;
      const s = 0.6 + 0.4 * (1 - Math.pow(1 - k, 2));
      this.group.scale.set(s, s, 1);
    } else if (this.group.scale.x !== 1) {
      this.group.scale.set(1, 1, 1);
    }
  }

  dispose() {
    if (this.group.parent) this.group.parent.remove(this.group);
    this.fill.geometry.dispose();
    this.line.geometry.dispose();
    this.strip.geometry.dispose();
    if (this.rail) {
      if (this.rail.parent) this.rail.parent.remove(this.rail);
      this.rail.geometry.dispose();
    }
  }
}

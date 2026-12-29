import * as THREE from 'three';
import { Body } from '../physics/Physics2D.js';
import { CollisionLayers } from '../physics/CollisionLayers.js';
import { boxFromTopLeft, aabbOverlap } from '../physics/Collision.js';
import { roundedRectGeometry, roundedRectLineGeometry, clamp, hexColor, COLORS } from '../core/Visuals.js';

/**
 * PhantomPlatform (trap C) — solid-looking, becomes intangible under readable
 * conditions.
 *
 * Modes:
 *  - 'periodic' (default): solid for `solid` seconds, then intangible for
 *    `ghost` seconds, repeating. The last part of each solid phase is a fast
 *    blink "warning" state.
 *  - 'stand': stays solid until the player stands on it, then flickers for
 *    `delay` seconds and turns intangible for `ghost` seconds before returning.
 *
 * In every non-solid state the physics body is disabled, so the player falls
 * through. A platform never returns while the player overlaps it. `dormant`
 * platforms ignore their rule until the troll director calls arm().
 */
export class PhantomPlatform {
  constructor(def, ctx) {
    this.def = def;
    this.ctx = ctx;
    this.id = def.id;
    this.type = 'phantomPlatform';
    this.w = def.w;
    this.h = def.h ?? 0.8;
    this.left = def.x;
    this.topY = def.top;
    this.cx = def.x + def.w / 2;
    this.cy = def.top - this.h / 2;
    this.mode = def.mode === 'stand' ? 'stand' : 'periodic';

    this.defSolid = def.solid ?? 1.6;
    this.defGhost = def.ghost ?? 1.3;
    this.defDelay = def.delay ?? 0.5;
    this.solidDur = this.defSolid;
    this.ghostDur = this.defGhost;
    this.delay = this.defDelay;
    this.phase0 = def.phase ?? 0;
    this.cycleT = 0;
    this.defDormant = !!def.dormant;
    this.armed = !this.defDormant;

    const box = boxFromTopLeft(def.x, def.top, def.w, this.h);
    this.body = new Body({ x: box.x, y: box.y, hw: box.hw, hh: box.hh, layer: CollisionLayers.PLATFORM, kind: 'phantomPlatform' });
    this.body.owner = this;
    ctx.physics.addPlatform(this.body);

    this.state = 'solid'; // solid | warn | ghost
    this.timer = 0;
    this.hint = 0;
    this._build(ctx);
  }

  _build(ctx) {
    const r = Math.min(0.24, this.h * 0.45);
    this.group = new THREE.Group();
    this.group.position.set(this.cx, this.cy, 0.35);

    this.fillMat = new THREE.MeshBasicMaterial({ color: 0x1a2050, transparent: true, opacity: 0.96 });
    this.fill = new THREE.Mesh(roundedRectGeometry(this.w, this.h, r), this.fillMat);
    this.group.add(this.fill);

    this.lineMat = new THREE.LineBasicMaterial({ color: COLORS.purple, transparent: true, opacity: 0.9 });
    this.line = new THREE.LineLoop(roundedRectLineGeometry(this.w, this.h, r), this.lineMat);
    this.line.position.z = 0.02;
    this.group.add(this.line);

    this.stripMat = new THREE.MeshBasicMaterial({ color: COLORS.purple, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending });
    this.strip = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(0.2, this.w - 0.5), 0.075), this.stripMat);
    this.strip.position.set(0, this.h / 2 - 0.1, 0.03);
    this.group.add(this.strip);

    // Dashed "phantom" ticks that show through when the platform is intangible.
    this.ghostMat = new THREE.LineBasicMaterial({ color: COLORS.purple, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = [];
    const n = Math.max(3, Math.round(this.w / 0.8));
    for (let i = 0; i < n; i++) {
      const px = -this.w / 2 + ((i + 0.5) / n) * this.w;
      pts.push(new THREE.Vector3(px, -this.h / 2 + 0.14, 0.04));
      pts.push(new THREE.Vector3(px, this.h / 2 - 0.14, 0.04));
    }
    this.ghostTicks = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), this.ghostMat);
    this.group.add(this.ghostTicks);

    ctx.parent.add(this.group);
  }

  _setState(next) {
    if (this.state === next) return;
    const prev = this.state;
    this.state = next;
    this.body.solid = next !== 'ghost';
    const c = this.ctx;
    if (next === 'ghost') {
      c.bus.emit('trap:triggered', { trap: 'phantomPlatform', id: this.id, x: this.cx, y: this.topY });
      c.effects.ring(this.cx, this.topY, COLORS.purple, { r0: this.w * 0.25, r1: this.w * 0.85, dur: 0.45, width: 0.14, opacity: 0.7 });
      c.particles.burst(this.cx, this.topY, 12, COLORS.purple, 2.6, 0.45, { up: 0.6 });
    } else if (next === 'solid' && prev === 'ghost') {
      c.effects.ring(this.cx, this.topY, COLORS.purple, { r0: 0.3, r1: 2.0, dur: 0.4, width: 0.14, opacity: 0.7 });
      c.bus.emit('trap:reset', { trap: 'phantomPlatform', id: this.id });
    }
  }

  /** Director action: return an echo-sensitive platform to normal. */
  arm() {
    if (this.armed) return false;
    this.armed = true;
    this.hint = 1;
    this.ctx.bus.emit('trap:armed', { trap: 'phantomPlatform', id: this.id, x: this.cx, y: this.topY });
    return true;
  }

  /** Director action: gentler timing (longer solid phase, shorter ghost phase, longer delay). */
  adjustTiming({ delta = 0, factor = 1 } = {}) {
    this.solidDur = clamp(this.solidDur * factor + delta, 0.9, 4);
    this.ghostDur = clamp(this.ghostDur - delta * 0.5, 0.7, 4);
    this.delay = clamp(this.delay + delta, 0.25, 1.4);
    this.hint = 1;
    return true;
  }

  update(dt, time) {
    const ctx = this.ctx;
    const p = ctx.player;
    if (this.hint > 0) this.hint = Math.max(0, this.hint - dt * 2);

    if (this.mode === 'periodic') {
      if (!this.armed) {
        this._setState('solid');
      } else {
        this.cycleT += dt;
        const cycle = this.solidDur + this.ghostDur;
        const u = (((this.cycleT + this.phase0 * cycle) % cycle) + cycle) % cycle;
        const warn = Math.min(0.42, this.solidDur * 0.38);
        if (u < this.solidDur - warn) this._setState('solid');
        else if (u < this.solidDur) this._setState('warn');
        else this._setState('ghost');
      }
    } else {
      if (this.state === 'solid') {
        if (this.armed && p.alive && p.body.ground === this.body) {
          this._setState('warn');
          this.timer = this.delay;
          ctx.bus.emit('trap:warning', { trap: 'phantomPlatform', id: this.id, x: this.cx, y: this.topY, delay: this.delay });
        }
      } else if (this.state === 'warn') {
        this.timer -= dt;
        if (this.timer <= 0) {
          this._setState('ghost');
          this.timer = this.ghostDur;
        }
      } else if (this.state === 'ghost') {
        this.timer -= dt;
        if (this.timer <= 0) {
          const blocked = p.alive && aabbOverlap(p.body.x, p.body.y, p.body.hw, p.body.hh, this.body.x, this.body.y, this.body.hw, this.body.hh);
          if (!blocked) this._setState('solid');
          else this.timer = 0.12;
        }
      }
    }

    this._updateVisual(time);
  }

  _updateVisual(time) {
    const ctx = this.ctx;
    const accent = ctx.accent ?? COLORS.cyan;
    let fillOp = 0.96;
    let lineOp = 0.9;
    let stripOp = 0.34 + 0.1 * Math.sin(time * 3 + this.cx);
    let fill = hexColor(0x1a2050);
    let line = hexColor(COLORS.purple);
    let ghostOp = 0;
    let ox = 0;
    let oy = 0;

    if (this.state === 'warn') {
      const blink = Math.sin(time * 34) > 0 ? 1 : 0.25;
      line = hexColor(COLORS.orange).lerp(hexColor(COLORS.purple), 0.3);
      fill = hexColor(0x33205a);
      lineOp = 0.55 + 0.45 * blink;
      stripOp = 0.5 + 0.5 * blink;
      ox = Math.sin(time * 80) * 0.03;
    } else if (this.state === 'ghost') {
      fillOp = 0.07;
      lineOp = 0.2 + 0.06 * Math.sin(time * 9 + this.cx);
      stripOp = 0;
      ghostOp = 0.28 + 0.1 * Math.sin(time * 6 + this.cx);
      oy = 0.05 * Math.sin(time * 4 + this.cx);
    }
    if (this.hint > 0) stripOp += 0.5 * this.hint;

    this.fillMat.opacity = fillOp;
    this.fillMat.color.copy(fill);
    this.lineMat.opacity = lineOp;
    this.lineMat.color.copy(line);
    this.stripMat.color.copy(hexColor(this.state === 'warn' ? COLORS.orange : accent === COLORS.cyan ? COLORS.purple : accent));
    this.stripMat.opacity = stripOp;
    this.ghostMat.opacity = ghostOp;
    this.group.position.set(this.cx + ox, this.cy + oy, 0.35);
  }

  reset() {
    this.solidDur = this.defSolid;
    this.ghostDur = this.defGhost;
    this.delay = this.defDelay;
    this.cycleT = 0;
    this.armed = !this.defDormant;
    this.hint = 0;
    this.state = 'solid';
    this.timer = 0;
    this.body.solid = true;
  }

  dispose() {
    if (this.group.parent) this.group.parent.remove(this.group);
    this.fill.geometry.dispose();
    this.line.geometry.dispose();
    this.strip.geometry.dispose();
    this.ghostTicks.geometry.dispose();
    this.fillMat.dispose();
    this.lineMat.dispose();
    this.stripMat.dispose();
    this.ghostMat.dispose();
  }
}

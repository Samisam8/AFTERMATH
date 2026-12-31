import * as THREE from 'three';
import { Body } from '../physics/Physics2D.js';
import { CollisionLayers } from '../physics/CollisionLayers.js';
import { boxFromTopLeft, aabbOverlap } from '../physics/Collision.js';
import { roundedRectGeometry, roundedRectLineGeometry, clamp, hexColor, COLORS } from '../core/Visuals.js';

const FALL_TIME = 0.85;

/**
 * FakeFloor (trap A) — a platform that looks normal, warns briefly, then
 * collapses. Level data: { id, x, top, w, h, delay = 0.5, lethal = true,
 * dormant = false, respawn = 1.7 }.
 *
 * Lifecycle: solid -> warning (shake, flicker, cracks, dust, for `delay`
 * seconds) -> collapsing (body becomes non-solid; if the player is still
 * standing on it at that instant and `lethal` is on, the player dies with a
 * death reason) -> gone (after FALL_TIME) -> solid again after `respawn`
 * seconds. `respawn: false` (or 0) leaves the floor collapsed until the stage
 * is reset / retried.
 *
 * The warning is deliberately readable: an orange strip that normally breathes
 * softly turns into a fast red blink, cracks appear across the surface and
 * small embers fall from the edges while it creaks. A dormant fake floor
 * behaves like a normal platform until the troll director arms it with arm().
 */
export class FakeFloor {
  constructor(def, ctx) {
    this.def = def;
    this.ctx = ctx;
    this.id = def.id;
    this.type = 'fakeFloor';
    this.w = def.w;
    this.h = def.h ?? 0.9;
    this.left = def.x;
    this.topY = def.top;
    this.cx = def.x + def.w / 2;
    this.cy = def.top - this.h / 2;
    this.defDelay = def.delay ?? 0.5;
    this.delay = this.defDelay;
    this.lethal = def.lethal !== false;
    this.defDormant = !!def.dormant;
    this.armed = !this.defDormant;
    this.respawnTime = def.respawn ?? 1.7;
    this.respawnEnabled = def.respawn !== false && def.respawn !== 0;
    this.dustT = 0;

    const box = boxFromTopLeft(def.x, def.top, def.w, this.h);
    this.body = new Body({ x: box.x, y: box.y, hw: box.hw, hh: box.hh, layer: CollisionLayers.TRAP, kind: 'fakeFloor' });
    this.body.owner = this;
    ctx.physics.addPlatform(this.body);
    this.solidBody = this.body;

    this.state = 'solid';
    this.timer = 0;
    this.fallT = 0;
    this.hint = 0;
    this._build(ctx);
  }

  _build(ctx) {
    const r = Math.min(0.24, this.h * 0.45);
    this.group = new THREE.Group();
    this.group.position.set(this.cx, this.cy, 0.35);

    this.fillMat = new THREE.MeshBasicMaterial({ color: 0x121a36 });
    this.fill = new THREE.Mesh(roundedRectGeometry(this.w, this.h, r), this.fillMat);
    this.group.add(this.fill);

    this.lineMat = new THREE.LineBasicMaterial({ color: ctx.accent ?? COLORS.cyan, transparent: true, opacity: 0.85 });
    this.line = new THREE.LineLoop(roundedRectLineGeometry(this.w, this.h, r), this.lineMat);
    this.line.position.z = 0.02;
    this.group.add(this.line);

    // Subtle warning strip under the top edge.
    this.stripMat = new THREE.MeshBasicMaterial({ color: COLORS.orange, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending });
    this.strip = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(0.2, this.w - 0.5), 0.07), this.stripMat);
    this.strip.position.set(0, this.h / 2 - 0.1, 0.03);
    this.group.add(this.strip);

    // Cracks that appear during the warning.
    this.crackMat = new THREE.LineBasicMaterial({ color: COLORS.red, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = [];
    const n = Math.max(2, Math.round(this.w / 1.1));
    for (let i = 0; i < n; i++) {
      const px = -this.w / 2 + ((i + 0.5) / n) * this.w;
      const sx = (i % 2 === 0 ? 1 : -1) * 0.16;
      pts.push(new THREE.Vector3(px - sx, this.h / 2 - 0.05, 0.04));
      pts.push(new THREE.Vector3(px + sx * 0.4, 0, 0.04));
      pts.push(new THREE.Vector3(px + sx * 0.4, 0, 0.04));
      pts.push(new THREE.Vector3(px - sx * 0.6, -this.h / 2 + 0.05, 0.04));
    }
    this.cracks = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), this.crackMat);
    this.cracks.visible = false;
    this.group.add(this.cracks);

    ctx.parent.add(this.group);
  }

  /** Director action: arm an echo-sensitive (dormant) trap. */
  arm() {
    if (this.armed) return false;
    this.armed = true;
    this.hint = 1;
    const c = this.ctx;
    c.effects.ring(this.cx, this.topY + 0.2, COLORS.orange, { r0: 0.3, r1: 2.2, dur: 0.5, width: 0.16 });
    c.bus.emit('trap:armed', { trap: 'fakeFloor', id: this.id, x: this.cx, y: this.topY });
    return true;
  }

  /** Director action: make the warning longer (gentler) or shorter. */
  adjustTiming({ delta = 0, factor = 1 } = {}) {
    this.delay = clamp(this.delay * factor + delta, 0.25, 1.1);
    this.hint = 1;
    return true;
  }

  update(dt, time) {
    const ctx = this.ctx;
    const p = ctx.player;
    if (this.hint > 0) this.hint = Math.max(0, this.hint - dt * 2);

    if (this.state === 'solid') {
      this.body.solid = true;
      this.group.visible = true;
      this.group.position.set(this.cx, this.cy, 0.35);
      this.group.rotation.z = 0;
      this.fillMat.opacity = 1;
      this.lineMat.opacity = 0.85;
      this.fillMat.color.setHex(0x121a36);
      this.lineMat.color.setHex(ctx.accent ?? COLORS.cyan);
      this.cracks.visible = false;
      this.cracks.scale.y = 1;
      this.stripMat.color.setHex(COLORS.orange);
      this.stripMat.opacity = this.armed ? 0.09 + 0.07 * (0.5 + 0.5 * Math.sin(time * 2.6 + this.cx)) + 0.5 * this.hint : 0;
      if (this.armed && p.alive && p.body.ground === this.body) {
        this.state = 'warning';
        this.timer = this.delay;
        ctx.bus.emit('trap:warning', { trap: 'fakeFloor', id: this.id, x: this.cx, y: this.topY, delay: this.delay });
      }
    } else if (this.state === 'warning') {
      this.timer -= dt;
      const k = clamp(1 - this.timer / this.delay, 0, 1);
      const blink = Math.sin(time * (26 + 46 * k)) > 0 ? 1 : 0.2;
      const amp = 0.02 + 0.04 * k;
      this.group.position.set(this.cx + Math.sin(time * 92) * amp, this.cy + Math.sin(time * 71) * amp * 0.5, 0.35);
      this.fillMat.color.copy(hexColor(0x121a36)).lerp(hexColor(0x5a1a2a), 0.35 + 0.45 * k);
      this.lineMat.color.copy(hexColor(COLORS.orange)).lerp(hexColor(COLORS.red), 0.5 + 0.5 * k);
      this.stripMat.color.copy(hexColor(COLORS.orange)).lerp(hexColor(COLORS.red), 0.6);
      this.stripMat.opacity = 0.45 + 0.55 * blink;
      this.cracks.visible = true;
      this.crackMat.opacity = 0.35 + 0.65 * blink;
      // Cracks grow across the floor as the collapse gets closer.
      this.cracks.scale.y = 0.55 + 0.45 * k;
      // Small embers and dust fall from the surface while it creaks.
      this.dustT -= dt;
      if (this.dustT <= 0) {
        this.dustT = 0.09;
        ctx.particles.emit(this.cx + (Math.random() - 0.5) * (this.w - 0.3), this.topY - 0.08, (Math.random() - 0.5) * 1.4, 1.2 + Math.random() * 2.2, COLORS.orange, 0.3 + Math.random() * 0.2, 12, 1.0);
      }
      if (this.timer <= 0) this._collapse();
    } else if (this.state === 'collapsing') {
      this.fallT += dt;
      const y = this.cy - Math.min(10, 27 * this.fallT * this.fallT);
      this.group.position.set(this.cx + this.fallT * 0.6, y, 0.35);
      this.group.rotation.z = this.fallT * (this.def.spin ?? 1.1);
      const fade = clamp(1 - this.fallT / FALL_TIME, 0, 1);
      this.fillMat.opacity = fade;
      this.lineMat.opacity = 0.85 * fade;
      this.crackMat.opacity = fade;
      this.stripMat.opacity = 0;
      if (this.fallT >= FALL_TIME) {
        this.state = 'gone';
        this.timer = this.respawnEnabled ? this.respawnTime : Infinity;
        this.group.visible = false;
      }
    } else if (this.state === 'gone') {
      if (this.timer !== Infinity) {
        this.timer -= dt;
        if (this.timer <= 0) this._restore();
      }
    }
  }

  _collapse() {
    const ctx = this.ctx;
    const p = ctx.player;
    this.state = 'collapsing';
    this.fallT = 0;
    this.body.solid = false;
    ctx.bus.emit('trap:triggered', { trap: 'fakeFloor', id: this.id, x: this.cx, y: this.topY });
    ctx.particles.shards(this.cx, this.topY - this.h / 2, 24, COLORS.orange, 5.5, 0.7);
    ctx.particles.burst(this.cx, this.topY, 14, COLORS.red, 4.2, 0.5);
    // Kills only if the player is still standing on it when it gives way.
    if (this.lethal && p.alive && p.body.ground === this.body) {
      ctx.damage('The floor gave way beneath you.', 'fakeFloor', this.id, p.body.x, p.body.y);
    }
  }

  _restore() {
    const ctx = this.ctx;
    const p = ctx.player;
    // Never materialise inside the player: wait until the space is free.
    if (p.alive && aabbOverlap(p.body.x, p.body.y, p.body.hw, p.body.hh, this.body.x, this.body.y, this.body.hw, this.body.hh)) {
      this.timer = 0.2;
      return;
    }
    this.state = 'solid';
    this.body.solid = true;
    this.body.x = this.cx;
    this.body.y = this.cy;
    this.group.visible = true;
    this.group.position.set(this.cx, this.cy, 0.35);
    this.group.rotation.z = 0;
    ctx.effects.ring(this.cx, this.topY, COLORS.cyan, { r0: 0.3, r1: 2.0, dur: 0.45, width: 0.14, opacity: 0.6 });
    ctx.particles.burst(this.cx, this.topY, 10, COLORS.cyan, 2.6, 0.4, { up: 1 });
    ctx.bus.emit('trap:reset', { trap: 'fakeFloor', id: this.id });
  }

  /** Full reset (stage restart / respawn). */
  reset() {
    this.body.solid = true;
    this.body.x = this.cx;
    this.body.y = this.cy;
    this.delay = this.defDelay;
    this.armed = !this.defDormant;
    this.state = 'solid';
    this.timer = 0;
    this.fallT = 0;
    this.hint = 0;
    this.dustT = 0;
    this.cracks.scale.y = 1;
    this.group.visible = true;
    this.group.position.set(this.cx, this.cy, 0.35);
    this.group.rotation.z = 0;
  }

  dispose() {
    if (this.group.parent) this.group.parent.remove(this.group);
    this.fill.geometry.dispose();
    this.line.geometry.dispose();
    this.strip.geometry.dispose();
    this.cracks.geometry.dispose();
    this.fillMat.dispose();
    this.lineMat.dispose();
    this.stripMat.dispose();
    this.crackMat.dispose();
  }
}

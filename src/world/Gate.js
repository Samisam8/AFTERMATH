import * as THREE from 'three';
import { Body } from '../physics/Physics2D.js';
import { CollisionLayers } from '../physics/CollisionLayers.js';
import { boxFromTopLeft } from '../physics/Collision.js';
import { roundedRectGeometry, roundedRectLineGeometry, hexColor, COLORS, clamp, easeOutCubic } from '../core/Visuals.js';

/**
 * Gate — a locked door.
 *
 * Modes:
 *  - 'switch': opens while every switch in `group` is engaged (a short
 *    `stayOpen` grace period hides the hand-off between the player and an echo).
 *  - 'signal': opens once `required` ResonanceNodes tagged with `gateId` are
 *    active. It stays open for the rest of the attempt (no grace timer).
 *  - 'trigger' (v0.3.1): opens for good the first moment the trap named by
 *    `source` has fired (a GravityTrap with `state === 'active'` or
 *    `firedOnce`). The link is visible: the gate's lock matches the trap zone.
 *
 * `color` (v0.3.1) sets the outline / strip colour of the gate so a lock can be
 * matched by colour with the plate or trap that opens it (default cyan).
 *
 * The body is removed from physics the moment the gate starts to open and
 * restored when it closes. Visually the slab slides up through its frame.
 */
export class Gate {
  constructor(def, ctx) {
    this.def = def;
    this.ctx = ctx;
    this.id = def.id;
    this.mode = def.mode || 'switch';
    this.groupName = def.group || null;
    this.gateId = def.gate || def.id;
    this.required = def.required ?? 1;
    this.stayOpen = def.stayOpen ?? 0.4;
    this.source = def.source || null;
    this.color = def.color ?? COLORS.cyan;
    this.latched = false;
    this.w = def.w;
    this.h = def.h;
    this.left = def.x;
    this.top = def.top;

    // Level data convention for gates: `top` is the floor level the door stands on
    // and `h` is how far it reaches up. The slab therefore spans [top, top + h].
    const box = boxFromTopLeft(def.x, def.top + def.h, def.w, def.h);
    this.baseX = box.x;
    this.baseY = box.y;
    this.body = new Body({ x: box.x, y: box.y, hw: box.hw, hh: box.hh, layer: CollisionLayers.GATE, kind: 'gate' });
    this.body.owner = this;
    ctx.physics.addPlatform(this.body);

    this.open = false;
    this.closeTimer = 0;
    this.openAnim = 0; // 0 closed .. 1 open
    this.signalProgress = 0;

    this._buildVisuals(ctx);
  }

  _buildVisuals(ctx) {
    const { materials } = ctx;
    const r = Math.min(0.2, this.w * 0.45);
    const fillMat = materials.get('gate-fill', () => new THREE.MeshBasicMaterial({ color: 0x1b2547 }));
    this.lineMat = new THREE.LineBasicMaterial({ color: this.color, transparent: true, opacity: 0.95 });
    this.topMat = new THREE.MeshBasicMaterial({ color: this.color, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending });

    this.group = new THREE.Group();
    this.group.position.set(this.baseX, this.baseY, 1.0);

    this.fill = new THREE.Mesh(roundedRectGeometry(this.w, this.h, r), fillMat);
    this.group.add(this.fill);
    this.line = new THREE.LineLoop(roundedRectLineGeometry(this.w, this.h, r), this.lineMat);
    this.line.position.z = 0.02;
    this.group.add(this.line);
    this.strip = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(0.12, this.w - 0.28), Math.max(0.3, this.h - 0.5)), this.topMat);
    this.strip.position.z = 0.01;
    this.group.add(this.strip);

    // Lock emblem: a small ring with a vertical bar. Hidden while open.
    this.lockMat = new THREE.MeshBasicMaterial({ color: COLORS.white, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
    this.lock = new THREE.Group();
    const lockRing = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.19, 20), this.lockMat);
    const lockBar = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.22), this.lockMat);
    lockBar.position.y = -0.02;
    this.lock.add(lockRing, lockBar);
    this.lock.position.z = 0.05;
    this.lockTop = this.h / 2 - 0.55;
    this.lock.position.y = this.lockTop;
    this.group.add(this.lock);

    ctx.parent.add(this.group);
  }

  /**
   * Ask the gate to be open or closed this step. Handles the grace timer,
   * physics body and open / close feedback.
   */
  request(desired, dt) {
    if (this.mode === 'trigger') {
      if (desired) this.latched = true;
      desired = this.latched;
    }
    if (desired) {
      this.closeTimer = this.stayOpen;
      if (!this.open) this._setOpen(true, dt);
    } else if (this.open) {
      this.closeTimer -= dt;
      if (this.closeTimer <= 0 && this.mode === 'switch') this._setOpen(false, dt);
    }
    this.body.solid = !this.open;
  }

  _setOpen(open, dt) {
    this.open = open;
    const c = this.ctx;
    if (open) {
      c.bus.emit('gate:changed', { id: this.id, open: true, x: this.baseX, y: this.baseY });
      c.effects.ring(this.baseX, this.baseY + this.h / 2, COLORS.gold, { r0: 0.3, r1: 2.6, dur: 0.55, width: 0.2 });
      c.particles.burst(this.baseX, this.baseY, 16, COLORS.gold, 4.5, 0.6);
      if (c.score) c.score.add(75, 'gate', this.baseX, this.baseY);
    } else {
      c.bus.emit('gate:changed', { id: this.id, open: false, x: this.baseX, y: this.baseY });
    }
  }

  update(dt, time) {
    const target = this.open ? 1 : 0;
    this.openAnim += (target - this.openAnim) * Math.min(1, dt * 14);
    const k = easeOutCubic(clamp(this.openAnim, 0, 1));
    // Slide the slab up inside the frame while fading it out.
    this.fill.position.y = k * this.h * 0.86;
    this.line.position.y = this.fill.position.y;
    this.strip.position.y = this.fill.position.y;
    const fade = 1 - k * 0.82;
    this.lineMat.opacity = 0.95 * fade;
    this.topMat.opacity = 0.4 * fade * (0.7 + 0.3 * Math.sin(time * 5));
    this.lock.visible = k < 0.5;
    const lockPulse = 1 + 0.08 * Math.sin(time * 6);
    this.lock.scale.setScalar(lockPulse);
  }

  dispose() {
    if (this.group.parent) this.group.parent.remove(this.group);
    this.fill.geometry.dispose();
    this.line.geometry.dispose();
    this.strip.geometry.dispose();
    this.lock.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    this.lineMat.dispose();
    this.topMat.dispose();
    this.lockMat.dispose();
  }
}

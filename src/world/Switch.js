import * as THREE from 'three';
import { roundedRectGeometry, roundedRectLineGeometry, clamp, COLORS, ECHO_COLORS, makeLabelSprite } from '../core/Visuals.js';

const PAD_H = 0.26;
const HOLD_AFTER_RELEASE = 0.12;

/**
 * Switch — a pressure plate. Active while the player or any echo stands on it.
 *
 * The trigger zone is a box just above the pad, sized so that a body walking
 * or standing on the plate overlaps it, but a body jumping high above it does
 * not. A short `engaged` linger after release lets a door finish opening when
 * the hand-off between player and echo is tight.
 *
 * Optional fields (v0.3.1):
 *  - `onlyEcho: true` — the plate ignores the real player and answers only an
 *    echo body. A violet "ECHO" chip floats above it so the rule is visible.
 *  - `color` — idle ring / light colour (default cyan). Use it to colour-code a
 *    plate with the lock of the gate it opens.
 */
export class Switch {
  constructor(def, ctx) {
    this.def = def;
    this.ctx = ctx;
    this.id = def.id;
    this.groupName = def.group || def.id;
    this.w = def.w ?? 2.4;
    this.left = def.x;
    this.top = def.top;
    this.onlyEcho = !!def.onlyEcho;
    this.color = def.color ?? COLORS.cyan;
    this.cx = def.x + this.w / 2;
    this.zone = { x: this.cx, y: this.top + 0.42, hw: this.w / 2 - 0.04, hh: 0.5 };

    this.active = false; // a body is on the plate right now
    this.engaged = false; // active or within the linger window
    this.hold = 0;
    this.pressAnim = 0;
    this.byEcho = false; // the plate is held by an echo, not the player
    this.echoIndex = -1; // colour index of that echo
    this.pulseT = 0; // timer for the "held by an echo" pulse ring

    this._buildVisuals(ctx);
  }

  _buildVisuals(ctx) {
    const { materials } = ctx;
    const r = 0.08;
    const baseMat = materials.get('switch-base', () => new THREE.MeshBasicMaterial({ color: 0x0f1730 }));
    const padMat = materials.get('switch-pad', () => new THREE.MeshBasicMaterial({ color: 0x24335f }));
    this.ringMat = new THREE.LineBasicMaterial({ color: this.color, transparent: true, opacity: 0.95 });
    this.lightMat = new THREE.MeshBasicMaterial({ color: this.color, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });

    this.group = new THREE.Group();
    this.group.position.set(this.cx, this.top, 0.6);

    const base = new THREE.Mesh(roundedRectGeometry(this.w + 0.24, PAD_H + 0.08, r), baseMat);
    base.position.y = -0.04;
    this.group.add(base);

    this.pad = new THREE.Group();
    const padMesh = new THREE.Mesh(roundedRectGeometry(this.w, PAD_H, r), padMat);
    padMesh.position.y = PAD_H / 2;
    const ring = new THREE.LineLoop(roundedRectLineGeometry(this.w, PAD_H, r), this.ringMat);
    ring.position.set(0, PAD_H / 2, 0.02);
    const light = new THREE.Mesh(new THREE.PlaneGeometry(this.w * 0.62, 0.07), this.lightMat);
    light.position.set(0, PAD_H - 0.02, 0.03);
    this.pad.add(padMesh, ring, light);
    this.group.add(this.pad);

    // Echo-only plates carry a small violet "ECHO" chip above the pad.
    this.echoTag = null;
    if (this.onlyEcho) {
      this.echoTag = makeLabelSprite('ECHO', { color: '#ffffff', bg: 'rgba(44,16,84,0.92)', border: '#a855f7', fontSize: 30, h: 48, scale: 0.34, letter: 2 });
      this.echoTag.position.set(0, 1.25, 0.05);
      this.group.add(this.echoTag);
    }

    ctx.parent.add(this.group);
  }

  /** Called every fixed step by WorldEvents. `echoIndex` >= 0 when an echo overlaps the zone. */
  engage(active, byEcho, dt, echoIndex = -1) {
    this.byEcho = active && byEcho;
    this.echoIndex = this.byEcho ? echoIndex : -1;
    if (active !== this.active) {
      this.active = active;
      const c = this.ctx;
      if (active) {
        this.pressAnim = 1;
        const tone = this.byEcho && echoIndex >= 0 ? ECHO_COLORS[echoIndex % ECHO_COLORS.length] : COLORS.gold;
        c.bus.emit('switch:changed', { id: this.id, group: this.groupName, active: true, byEcho, echoIndex, x: this.cx, y: this.top });
        c.effects.ring(this.cx, this.top + 0.3, tone, { r0: 0.3, r1: 1.7, dur: 0.4, width: 0.14 });
        c.particles.burst(this.cx, this.top + 0.25, 10, tone, 3, 0.4, { dirY: 1, spread: 1.2 });
        if (this.byEcho) {
          // WorldEvents emits the echo:interact event after the switch-group pass.
          c.effects.ring(this.cx, this.top + 0.3, COLORS.white, { r0: 0.15, r1: 1.1, dur: 0.3, width: 0.08, opacity: 0.7 });
        }
        if (c.score) c.score.add(50, 'switch', this.cx, this.top + 0.3);
      } else {
        c.bus.emit('switch:changed', { id: this.id, group: this.groupName, active: false, byEcho, x: this.cx, y: this.top });
      }
    }
    if (active) this.hold = HOLD_AFTER_RELEASE;
    else if (this.hold > 0) this.hold = Math.max(0, this.hold - dt);
    this.engaged = active || this.hold > 0;
  }

  updateVisual(dt, time) {
    this.pressAnim = Math.max(0, this.pressAnim - dt * 5);
    const down = clamp(1 - this.pressAnim, 0, 1);
    this.pad.position.y = -0.055 * down;
    const c = this.active ? (this.byEcho && this.echoIndex >= 0 ? ECHO_COLORS[this.echoIndex % ECHO_COLORS.length] : COLORS.gold) : this.color;
    this.ringMat.color.setHex(c);
    this.lightMat.color.setHex(c);
    if (this.echoTag) {
      this.echoTag.material.opacity = 0.72 + 0.28 * Math.sin(time * 4 + this.cx);
      this.echoTag.position.y = 1.25 + 0.05 * Math.sin(time * 3 + this.cx);
    }
    if (this.active && this.byEcho) {
      // Held by an echo: bright blink plus a slow pulse ring in the echo colour,
      // so the plate visibly stays down on its own (v0.3).
      this.lightMat.opacity = 0.72 + 0.28 * Math.sin(time * 10);
      this.pulseT -= dt;
      if (this.pulseT <= 0) {
        this.pulseT = 0.55;
        const cc = this.ctx;
        if (cc.effects) cc.effects.ring(this.cx, this.top + 0.3, c, { r0: 0.35, r1: 1.05, dur: 0.45, width: 0.07, opacity: 0.42 });
        if (cc.particles) cc.particles.burst(this.cx, this.top + 0.22, 3, c, 1.6, 0.35, { dirY: 1, spread: 0.9 });
      }
    } else {
      this.pulseT = 0;
      this.lightMat.opacity = 0.55 + 0.35 * Math.sin(time * 5 + this.cx);
    }
  }

  dispose() {
    if (this.group.parent) this.group.parent.remove(this.group);
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    this.ringMat.dispose();
    this.lightMat.dispose();
    if (this.echoTag) this.echoTag.material.dispose(); // label texture is shared / cached
  }
}

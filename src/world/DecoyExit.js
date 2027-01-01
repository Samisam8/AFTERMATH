import * as THREE from 'three';
import { COLORS, hexColor, makeGlowSprite } from '../core/Visuals.js';

/**
 * DecoyExit (v0.3.1 — THE BETRAYAL REDESIGN) — a golden ring that looks exactly
 * like the exit portal, but is not the exit.
 *
 * Level data: { id, x, top, to: { x, top } }.
 *
 * The first time the player's body reaches the ring it "swallows" the player:
 * a red ring and a particle burst play, `decoy:triggered` fires, and the player
 * is moved to `to` with `Player.placeAt` (the same safe placement a respawn
 * uses). The decoy then fades away for the rest of the attempt. It never
 * kills the player, so the surprise is fair; the fall is the lesson.
 *
 * Fairness clue: inside the gold ring a thin red hairline flickers now and then
 * (the real exit portal has a steady cyan inner ring).
 */
export class DecoyExit {
  constructor(def, ctx) {
    this.def = def;
    this.ctx = ctx;
    this.id = def.id;
    this.x = def.x;
    this.y = (def.top ?? 0) + 1.3;
    this.to = def.to || { x: def.x, top: def.top ?? 0 };
    this.active = true;
    this.reached = false;
    this.fade = 1;
    this._buildVisuals(ctx);
  }

  _buildVisuals(ctx) {
    this.group = new THREE.Group();
    this.group.position.set(this.x, this.y, 1.2);

    this.glow = makeGlowSprite(COLORS.gold, 3.1, 0.34);
    this.group.add(this.glow);

    this.outerMat = new THREE.MeshBasicMaterial({ color: COLORS.gold, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
    this.outer = new THREE.Mesh(new THREE.RingGeometry(0.74, 0.84, 48), this.outerMat);
    this.group.add(this.outer);

    this.innerMat = new THREE.MeshBasicMaterial({ color: COLORS.cyan, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
    this.inner = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.47, 36), this.innerMat);
    this.group.add(this.inner);

    // The tell: a thin red hairline that flickers now and then.
    this.tellMat = new THREE.MeshBasicMaterial({ color: COLORS.red, transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending });
    this.tell = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.575, 40), this.tellMat);
    this.tell.position.z = -0.01;
    this.group.add(this.tell);

    this.pips = [];
    for (let i = 0; i < 3; i++) {
      const pip = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), this.innerMat);
      this.group.add(pip);
      this.pips.push(pip);
    }

    this.baseMat = new THREE.MeshBasicMaterial({ color: COLORS.gold, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
    this.base = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.07), this.baseMat);
    this.base.position.y = -(this.def.top !== undefined ? 1.3 : 1.3) + 0.06;
    this.group.add(this.base);

    ctx.parent.add(this.group);
  }

  update(dt, time, playerBodies) {
    if (this.fade < 1) this.fade = Math.max(0, this.fade - dt * 2.2);
    this.outer.rotation.z += dt * 0.7;
    this.inner.rotation.z -= dt * 1.4;
    for (let i = 0; i < this.pips.length; i++) {
      const a = time * 1.6 + (i * Math.PI * 2) / 3;
      const rr = 0.6 + 0.06 * Math.sin(time * 3 + i);
      this.pips[i].position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0.01);
    }
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.6);
    const k = this.active ? 1 : this.fade;
    this.outerMat.opacity = (0.65 + 0.3 * pulse) * k;
    this.innerMat.opacity = (0.6 + 0.35 * (1 - pulse)) * k;
    this.baseMat.opacity = (0.35 + 0.25 * pulse) * k;
    this.glow.material.opacity = (0.22 + 0.16 * pulse) * k;
    this.outerMat.color.copy(hexColor(this.active ? COLORS.gold : COLORS.red));
    // Rare flicker of the red hairline (about one short blink every 1.6 s).
    const ph = (time * 0.62) % 1;
    this.tellMat.opacity = this.active ? (ph > 0.94 ? 0.55 : 0.045) * k : 0;
    const s = 1 + 0.06 * pulse;
    this.group.scale.setScalar(s);
    this.group.visible = k > 0.01;
    if (!this.active) return;

    for (let i = 0; i < playerBodies.length; i++) {
      const b = playerBodies[i];
      const dx = b.x - this.x;
      const dy = b.y - this.y;
      if (Math.abs(dx) < 0.72 && Math.abs(dy) < 1.05) {
        this._trigger(b);
        break;
      }
    }
  }

  _trigger(body) {
    const ctx = this.ctx;
    this.active = false;
    this.reached = true;
    this.fade = 1;
    ctx.effects.ring(this.x, this.y, COLORS.red, { r0: 0.4, r1: 3.4, dur: 0.6, width: 0.24 });
    ctx.particles.burst(this.x, this.y, 30, COLORS.gold, 6.5, 0.7);
    ctx.particles.burst(this.x, this.y, 18, COLORS.red, 4.5, 0.6);
    ctx.bus.emit('decoy:triggered', { id: this.id, x: this.x, y: this.y, to: this.to });
    void body;
    const p = ctx.player;
    p.placeAt(this.to.x, this.to.top, ctx.physics);
    if (ctx.camera && typeof ctx.camera.snapTo === 'function') ctx.camera.snapTo(this.to.x + 2.5, this.to.top + 3);
    ctx.effects.ring(this.to.x, this.to.top + 0.5, COLORS.red, { r0: 0.3, r1: 2.4, dur: 0.5, width: 0.18, opacity: 0.7 });
  }

  dispose() {
    if (this.group.parent) this.group.parent.remove(this.group);
    this.outer.geometry.dispose();
    this.inner.geometry.dispose();
    this.tell.geometry.dispose();
    this.pips[0].geometry.dispose();
    this.base.geometry.dispose();
    this.outerMat.dispose();
    this.innerMat.dispose();
    this.tellMat.dispose();
    this.baseMat.dispose();
    this.glow.material.dispose();
  }
}

import * as THREE from 'three';
import { COLORS, hexColor, makeGlowSprite, clamp } from '../core/Visuals.js';

/**
 * ExitPortal — the stage goal. Two counter-rotating rings around a glowing
 * core. When the player's body reaches the portal (and it is unlocked) the
 * stage completes. A locked portal (setUnlocked(false)) shows dim rings and
 * refuses to complete the stage until it is unlocked again.
 */
export class ExitPortal {
  constructor(def, ctx) {
    this.def = def;
    this.ctx = ctx;
    this.x = def.x;
    this.y = (def.top ?? 0) + 1.3;
    this.unlocked = def.unlocked !== false;
    this.reached = false;
    this.emitter = 0;
    this.anim = 0;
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

    // Three small orbiting pips
    this.pips = [];
    for (let i = 0; i < 3; i++) {
      const pip = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), this.innerMat);
      this.group.add(pip);
      this.pips.push(pip);
    }

    // Little pedestal line so the portal reads as anchored to the ground.
    this.baseMat = new THREE.MeshBasicMaterial({ color: COLORS.gold, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
    this.base = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.07), this.baseMat);
    this.base.position.y = -(this.def.top !== undefined ? 1.3 : 1.3) + 0.06;
    this.group.add(this.base);

    ctx.parent.add(this.group);
  }

  setUnlocked(flag) {
    if (flag === this.unlocked) return;
    this.unlocked = flag;
    this.anim = 1;
    this.ctx.bus.emit('portal:state', { unlocked: flag, x: this.x, y: this.y });
    if (flag) {
      this.ctx.effects.ring(this.x, this.y, COLORS.gold, { r0: 0.4, r1: 3.0, dur: 0.6, width: 0.22 });
      this.ctx.particles.burst(this.x, this.y, 20, COLORS.gold, 4.5, 0.6);
    }
  }

  update(dt, time, player, onComplete) {
    this.anim = Math.max(0, this.anim - dt * 2.5);
    this.outer.rotation.z += dt * 0.7;
    this.inner.rotation.z -= dt * 1.4;
    for (let i = 0; i < this.pips.length; i++) {
      const a = time * 1.6 + (i * Math.PI * 2) / 3;
      const rr = 0.6 + 0.06 * Math.sin(time * 3 + i);
      this.pips[i].position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0.01);
    }
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.6);
    const power = this.unlocked ? 1 : 0.18;
    this.outerMat.opacity = (0.65 + 0.3 * pulse) * power;
    this.innerMat.opacity = (0.6 + 0.35 * (1 - pulse)) * power;
    this.baseMat.opacity = (0.35 + 0.25 * pulse) * power;
    this.glow.material.opacity = (0.22 + 0.16 * pulse) * power + 0.25 * this.anim;
    const s = 1 + 0.06 * pulse + 0.3 * this.anim;
    this.group.scale.setScalar(s);
    this.outerMat.color.copy(hexColor(this.unlocked ? COLORS.gold : COLORS.inactive));
    this.innerMat.color.copy(hexColor(this.unlocked ? COLORS.cyan : COLORS.inactive));

    // Rising reward sparks while active.
    if (this.unlocked && !this.reached) {
      this.emitter -= dt;
      if (this.emitter <= 0) {
        this.emitter = 0.09;
        const a = Math.random() * Math.PI * 2;
        this.ctx.particles.emit(this.x + Math.cos(a) * 0.7, this.y + Math.sin(a) * 0.7, -Math.sin(a) * 0.8, Math.cos(a) * 0.8 + 0.5, Math.random() < 0.5 ? COLORS.gold : COLORS.cyan, 0.7, -0.4, 1.2);
      }
    }

    if (player.alive && this.unlocked && !this.reached) {
      const dx = player.body.x - this.x;
      const dy = player.body.y - this.y;
      if (Math.abs(dx) < 0.72 && Math.abs(dy) < 1.05) {
        this.reached = true;
        onComplete();
      }
    }
  }

  dispose() {
    if (this.group.parent) this.group.parent.remove(this.group);
    this.outer.geometry.dispose();
    this.inner.geometry.dispose();
    this.pips[0].geometry.dispose();
    this.base.geometry.dispose();
    this.outerMat.dispose();
    this.innerMat.dispose();
    this.baseMat.dispose();
    this.glow.material.dispose();
  }
}

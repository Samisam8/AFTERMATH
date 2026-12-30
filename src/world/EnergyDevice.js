import * as THREE from 'three';
import { roundedRectGeometry, roundedRectLineGeometry, hexColor, clamp, COLORS, ECHO_COLORS } from '../core/Visuals.js';

/**
 * EnergyDevice — a chargeable resonator pillar.
 *
 * Any body inside its zone (the player or an echo) charges it over `chargeTime`
 * seconds. When it completes, it emits `energy` (default 25) into the Resonance
 * meter, counts as one step of the device sequence, then cools down before it
 * can be charged again. Standing on a device is therefore a real task an echo
 * can be left to do.
 */
export class EnergyDevice {
  constructor(def, ctx) {
    this.def = def;
    this.ctx = ctx;
    this.id = def.id;
    this.w = def.w ?? 1.4;
    this.h = def.h ?? 1.7;
    this.left = def.x;
    this.top = def.top;
    this.cx = def.x + this.w / 2;
    this.chargeTime = def.chargeTime ?? 1.0;
    this.cooldownTime = def.cooldown ?? 2.4;
    this.energyValue = def.energy ?? 25;
    this.zone = { x: this.cx, y: this.top + 0.9, hw: this.w / 2 + 0.18, hh: 0.95 };

    this.charge = 0;
    this.cooldown = 0;
    this.charging = false;
    this.flash = 0;
    this.byEcho = false; // an echo is charging the pillar right now
    this.echoIndex = -1;

    this._buildVisuals(ctx);
  }

  _buildVisuals(ctx) {
    const { materials } = ctx;
    const bodyMat = materials.get('device-body', () => new THREE.MeshBasicMaterial({ color: 0x141d3d }));
    this.lineMat = new THREE.LineBasicMaterial({ color: COLORS.purple, transparent: true, opacity: 0.9 });
    this.coreMat = new THREE.MeshBasicMaterial({ color: COLORS.purple, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
    this.baseMat = materials.get('device-base', () => new THREE.MeshBasicMaterial({ color: 0x0f1730 }));

    this.group = new THREE.Group();
    this.group.position.set(this.cx, this.top, 0.55);

    const base = new THREE.Mesh(roundedRectGeometry(this.w + 0.3, 0.24, 0.08), this.baseMat);
    base.position.y = 0.12;
    this.group.add(base);

    const bodyMesh = new THREE.Mesh(roundedRectGeometry(this.w, this.h, 0.22), bodyMat);
    bodyMesh.position.y = this.h / 2 + 0.15;
    this.group.add(bodyMesh);

    const ringPts = [];
    const corners = [
      [this.w / 2 - 0.22, this.h / 2 - 0.22, 0],
      [-this.w / 2 + 0.22, this.h / 2 - 0.22, Math.PI / 2],
      [-this.w / 2 + 0.22, -this.h / 2 + 0.22, Math.PI],
      [this.w / 2 - 0.22, -this.h / 2 + 0.22, Math.PI * 1.5],
    ];
    for (const [cx, cy, a0] of corners) {
      for (let i = 0; i <= 4; i++) {
        const a = a0 + (i / 4) * (Math.PI / 2);
        ringPts.push(new THREE.Vector3(cx + Math.cos(a) * 0.22, cy + Math.sin(a) * 0.22, 0));
      }
    }
    this.line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ringPts), this.lineMat);
    this.line.position.y = this.h / 2 + 0.15;
    this.line.position.z = 0.02;
    this.group.add(this.line);

    this.core = new THREE.Mesh(new THREE.CircleGeometry(0.26, 20), this.coreMat);
    this.core.position.set(0, this.h / 2 + 0.15, 0.03);
    this.group.add(this.core);

    this.halo = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.4, 24), this.coreMat);
    this.halo.position.set(0, this.h / 2 + 0.15, 0.03);
    this.group.add(this.halo);

    ctx.parent.add(this.group);
  }

  /** @param {Array<{x:number,y:number,hw:number,hh:number}>} bodies player + echo bodies */
  update(dt, bodies, time, ctx) {
    if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.2);

    const z = this.zone;
    let touched = false;
    let echoIndex = -1;
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      if (Math.abs(b.x - z.x) < b.hw + z.hw && Math.abs(b.y - z.y) < b.hh + z.hh) {
        touched = true;
        // Echo bodies are flagged so the pillar can show who is charging it.
        if (b.echo) echoIndex = b.echoIndex ?? 0;
        else if (echoIndex < 0) echoIndex = -1;
        if (b.echo) break;
      }
    }
    this.byEcho = echoIndex >= 0;
    this.echoIndex = echoIndex;

    if (this.cooldown <= 0) {
      if (touched) {
        this.charging = true;
        this.charge += dt / this.chargeTime;
        if (this.charge >= 1) {
          this.charge = 0;
          this.charging = false;
          this.cooldown = this.cooldownTime;
          this.flash = 1;
          const tone = this.byEcho ? ECHO_COLORS[this.echoIndex % ECHO_COLORS.length] : COLORS.gold;
          ctx.bus.emit('device:charged', { id: this.id, x: this.cx, y: this.top + this.h * 0.6, energy: this.energyValue, byEcho: this.byEcho, echoIndex: this.echoIndex });
          ctx.resonance.onDeviceCharged(this);
          if (ctx.score) ctx.score.add(25, 'device', this.cx, this.top + this.h * 0.6);
          ctx.effects.ring(this.cx, this.top + this.h * 0.6, tone, { r0: 0.3, r1: 2.2, dur: 0.5, width: 0.18 });
          ctx.particles.burst(this.cx, this.top + this.h * 0.6, 14, tone, 3.6, 0.5);
          if (this.byEcho) {
            ctx.bus.emit('echo:interact', { kind: 'device', id: this.id, echoIndex: this.echoIndex, x: this.cx, y: this.top + this.h * 0.6 });
          }
        }
      } else {
        this.charging = false;
        if (this.charge > 0) this.charge = Math.max(0, this.charge - dt * 0.7);
      }
    } else {
      this.charging = false;
    }
    this._time = time;
  }

  updateVisual(dt, time) {
    const c = this.coreMat.color;
    const idle = hexColor(COLORS.purple);
    const target = hexColor(this.byEcho && this.echoIndex >= 0 ? ECHO_COLORS[this.echoIndex % ECHO_COLORS.length] : COLORS.gold);
    const k = clamp(this.charge + this.flash * 0.8 + (this.cooldown > 0 ? 0.35 : 0), 0, 1);
    c.copy(idle).lerp(target, k);
    this.lineMat.color.copy(c);
    const pulse = 0.5 + 0.5 * Math.sin(time * (this.charging ? 14 : 4) + this.cx);
    const s = 0.55 + 0.35 * k + 0.12 * pulse + (this.charging ? 0.12 : 0);
    this.core.scale.setScalar(s);
    this.halo.scale.setScalar(s * (1 + 0.25 * (this.cooldown > 0 ? 0 : pulse)));
    this.coreMat.opacity = 0.55 + 0.4 * k + (this.cooldown > 0 ? 0.0 : 0.1 * pulse);
    this.lineMat.opacity = 0.75 + 0.2 * pulse;
  }

  dispose() {
    if (this.group.parent) this.group.parent.remove(this.group);
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    this.lineMat.dispose();
    this.coreMat.dispose();
  }
}

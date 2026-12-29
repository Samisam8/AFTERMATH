import * as THREE from 'three';
import { COLORS, hexColor } from './Visuals.js';

const RING_COUNT = 16;
const BASE_GEOMETRY = new THREE.RingGeometry(0.88, 1, 48);

/**
 * Effects — pooled expanding rings used for echo creation, switch presses,
 * resonance pulses, node hits, portal activation and landing shockwaves.
 * One shared geometry, one material per ring, zero allocations while running.
 */
export class Effects {
  constructor(parent) {
    this.group = new THREE.Group();
    this.group.renderOrder = 4;
    parent.add(this.group);
    this.rings = [];
    for (let i = 0; i < RING_COUNT; i++) {
      const material = new THREE.MeshBasicMaterial({
        color: COLORS.cyan,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(BASE_GEOMETRY, material);
      mesh.visible = false;
      mesh.position.z = 1.5;
      this.group.add(mesh);
      this.rings.push({ mesh, material, active: false, t: 0, dur: 0.5, r0: 0.2, r1: 2, baseOpacity: 1, width: 0.12, delay: 0 });
    }
    this.cursor = 0;
  }

  /**
   * Spawn a ring. Returns the ring slot so callers can retarget it if needed.
   * @param {number} x
   * @param {number} y
   * @param {number} color hex
   * @param {{r0?:number,r1?:number,dur?:number,opacity?:number,width?:number,delay?:number}} opts
   */
  ring(x, y, color, opts = {}) {
    const slot = this.rings[this.cursor];
    this.cursor = (this.cursor + 1) % RING_COUNT;
    slot.active = true;
    slot.t = -(opts.delay ?? 0);
    slot.dur = opts.dur ?? 0.5;
    slot.r0 = opts.r0 ?? 0.25;
    slot.r1 = opts.r1 ?? 2.4;
    slot.baseOpacity = opts.opacity ?? 0.9;
    slot.width = opts.width ?? 0.14;
    slot.material.color.copy(hexColor(color));
    slot.material.opacity = 0;
    slot.mesh.position.set(x, y, 1.5);
    slot.mesh.visible = slot.t <= 0;
    return slot;
  }

  /** Move a live ring (resonance pulses follow the pulse origin). */
  moveRing(slot, x, y, radius) {
    if (!slot || !slot.active) return;
    slot.mesh.position.x = x;
    slot.mesh.position.y = y;
    slot.mesh.scale.setScalar(Math.max(0.05, radius));
  }

  finishRing(slot) {
    if (!slot) return;
    slot.active = false;
    slot.mesh.visible = false;
  }

  update(dt) {
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (!r.active) continue;
      r.t += dt;
      if (r.t < 0) continue;
      r.mesh.visible = true;
      const k = r.t / r.dur;
      if (k >= 1) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      // Ease-out growth, quadratic fade.
      const e = 1 - Math.pow(1 - k, 3);
      const radius = r.r0 + (r.r1 - r.r0) * e;
      r.mesh.scale.setScalar(radius);
      r.material.opacity = r.baseOpacity * (1 - k) * (1 - k * 0.3);
    }
  }

  reset() {
    for (const r of this.rings) {
      r.active = false;
      r.mesh.visible = false;
    }
  }
}

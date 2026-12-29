import * as THREE from 'three';
import { getGlowTexture, hexColor, COLORS } from './Visuals.js';

const HIDDEN_Y = -9999;

/**
 * Particles — one pooled THREE.Points cloud for every particle effect in the game
 * (trails, bursts, collapse dust, resonance sparks). One draw call, zero per-frame
 * allocations: all state lives in typed arrays and dead particles are parked far
 * below the level.
 *
 * Fading is done by darkening the vertex color; with additive blending a black
 * particle is invisible, so no alpha attribute is needed.
 */
export class Particles {
  constructor(parent, capacity = 800) {
    this.capacity = capacity;
    this.cursor = 0;
    this.pos = new Float32Array(capacity * 3);
    this.col = new Float32Array(capacity * 3);
    this.vel = new Float32Array(capacity * 3);
    this.base = new Float32Array(capacity * 3);
    this.life = new Float32Array(capacity);
    this.maxLife = new Float32Array(capacity);
    this.gravity = new Float32Array(capacity);
    this.drag = new Float32Array(capacity);

    for (let i = 0; i < capacity; i++) this.pos[i * 3 + 1] = HIDDEN_Y;

    const geometry = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.pos, 3);
    this.colAttr = new THREE.BufferAttribute(this.col, 3);
    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.colAttr.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', this.posAttr);
    geometry.setAttribute('color', this.colAttr);

    this.material = new THREE.PointsMaterial({
      size: 0.3,
      map: getGlowTexture(),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    parent.add(this.points);
    this._dirty = false;
    this.activeCount = 0;
  }

  /** Emit a single particle. */
  emit(x, y, vx, vy, color, life, gravity = 0, drag = 1.6) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.capacity;
    const i3 = i * 3;
    this.pos[i3] = x;
    this.pos[i3 + 1] = y;
    this.pos[i3 + 2] = 0;
    this.vel[i3] = vx;
    this.vel[i3 + 1] = vy;
    this.vel[i3 + 2] = 0;
    const c = hexColor(color);
    this.base[i3] = c.r;
    this.base[i3 + 1] = c.g;
    this.base[i3 + 2] = c.b;
    this.col[i3] = c.r;
    this.col[i3 + 1] = c.g;
    this.col[i3 + 2] = c.b;
    this.life[i] = life;
    this.maxLife[i] = life;
    this.gravity[i] = gravity;
    this.drag[i] = drag;
    this._dirty = true;
  }

  /** Radial burst of particles. */
  burst(x, y, count, color, speed = 4, life = 0.5, opts = {}) {
    const { gravity = 0, up = 0, dirX = 0, dirY = 0, spread = Math.PI } = opts;
    const baseAngle = dirX !== 0 || dirY !== 0 ? Math.atan2(dirY, dirX) : 0;
    for (let n = 0; n < count; n++) {
      const a = baseAngle + (Math.random() * 2 - 1) * spread;
      const s = speed * (0.35 + Math.random() * 0.65);
      this.emit(
        x + (Math.random() - 0.5) * 0.2,
        y + (Math.random() - 0.5) * 0.2,
        Math.cos(a) * s,
        Math.sin(a) * s + up,
        color,
        life * (0.6 + Math.random() * 0.6),
        gravity,
        opts.drag ?? 2.2,
      );
    }
  }

  /** Small square-ish burst for collapses and shatters. */
  shards(x, y, count, color, speed = 5, life = 0.6) {
    for (let n = 0; n < count; n++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random() * 0.7);
      this.emit(x + (Math.random() - 0.5), y, Math.cos(a) * s, Math.sin(a) * s + 1.5, color, life * (0.5 + Math.random() * 0.6), 14, 0.8);
    }
  }

  update(dt) {
    const pos = this.pos;
    const col = this.col;
    const vel = this.vel;
    const cap = this.capacity;
    let active = 0;
    for (let i = 0; i < cap; i++) {
      const l = this.life[i];
      if (l <= 0) continue;
      const nl = l - dt;
      const i3 = i * 3;
      if (nl <= 0) {
        this.life[i] = 0;
        pos[i3 + 1] = HIDDEN_Y;
        col[i3] = col[i3 + 1] = col[i3 + 2] = 0;
        this._dirty = true;
        continue;
      }
      active++;
      this.life[i] = nl;
      const d = Math.min(1, this.drag[i] * dt);
      vel[i3] -= vel[i3] * d;
      vel[i3 + 1] -= vel[i3 + 1] * d;
      vel[i3 + 1] -= this.gravity[i] * dt;
      pos[i3] += vel[i3] * dt;
      pos[i3 + 1] += vel[i3 + 1] * dt;
      const k = nl / this.maxLife[i];
      const f = k * k * (3 - 2 * k);
      col[i3] = this.base[i3] * f;
      col[i3 + 1] = this.base[i3 + 1] * f;
      col[i3 + 2] = this.base[i3 + 2] * f;
      this._dirty = true;
    }
    this.activeCount = active;
    if (this._dirty) {
      this.posAttr.needsUpdate = true;
      this.colAttr.needsUpdate = true;
      this._dirty = active > 0 || this.cursor !== 0;
    }
  }

  /** Park every particle (stage change / reset). */
  clear() {
    for (let i = 0; i < this.capacity; i++) {
      this.life[i] = 0;
      const i3 = i * 3;
      this.pos[i3 + 1] = HIDDEN_Y;
      this.col[i3] = this.col[i3 + 1] = this.col[i3 + 2] = 0;
    }
    this.posAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
    this._dirty = false;
  }

  /** Convenience: cyan-white trail dot behind the player. */
  trail(x, y, color = COLORS.cyan) {
    this.emit(x + (Math.random() - 0.5) * 0.16, y + (Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6 + 0.25, color, 0.36, 0, 2.5);
  }
}

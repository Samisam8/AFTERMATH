import * as THREE from 'three';
import { clamp, lerp, damp } from './Visuals.js';

/**
 * CameraController — owns the orthographic camera.
 *
 * View sizing: the camera shows 14 world units vertically on landscape screens.
 * When the screen is narrow, the view widens to 16 units and grows taller instead,
 * so gameplay-critical space is never cropped (portrait phones simply see more sky).
 *
 * Follow: smoothed follow with velocity look-ahead, clamped to the stage's camera
 * bounds. Also owns screen shake and the short zoom "punch" used by Resonance.
 */
export class CameraController {
  constructor(aspect = 16 / 9) {
    this.camera = new THREE.OrthographicCamera(-10, 10, 6, -6, 0.1, 30);
    this.camera.position.set(0, 0, 10);
    this.x = 0;
    this.y = 0;
    this.viewW = 25;
    this.viewH = 14;
    this.aspect = aspect;
    this.bounds = null;
    this.lookX = 0;
    this.lookY = 0;
    this.shakeAmp = 0;
    this.shakeT = 0;
    this.shakeDur = 1;
    this.punch = 0;
    this.focus = { x: 0, y: 0, vx: 0, vy: 0 };
    this.setAspect(aspect);
  }

  setAspect(aspect) {
    this.aspect = Math.max(0.3, aspect || 1);
    let H = 14;
    let W = H * this.aspect;
    if (W < 16) {
      W = 16;
      H = W / this.aspect;
    }
    this.viewW = W;
    this.viewH = H;
    const cam = this.camera;
    cam.left = -W / 2;
    cam.right = W / 2;
    cam.top = H / 2;
    cam.bottom = -H / 2;
    cam.updateProjectionMatrix();
  }

  setBounds(bounds) {
    this.bounds = bounds || null;
  }

  /** Jump the camera directly to a point (stage start, respawn). */
  snapTo(x, y) {
    this.x = x;
    this.y = y;
    this.lookX = 0;
    this.lookY = 0;
    this._clamp();
    this.camera.position.x = this.x;
    this.camera.position.y = this.y;
  }

  _clamp() {
    const b = this.bounds;
    if (!b) return;
    if (b.maxX - b.minX <= this.viewW) this.x = (b.minX + b.maxX) / 2;
    else this.x = clamp(this.x, b.minX + this.viewW / 2, b.maxX - this.viewW / 2);
    if (b.maxY - b.minY <= this.viewH) this.y = (b.minY + b.maxY) / 2;
    else this.y = clamp(this.y, b.minY + this.viewH / 2, b.maxY - this.viewH / 2);
  }

  /** Follow a focus point {x, y, vx, vy}. */
  update(dt, focus) {
    const cam = this.camera;
    if (focus) {
      const targetLookX = clamp(focus.vx * 0.17, -1.5, 1.5);
      const targetLookY = clamp(focus.vy * 0.07, -1.1, 1.1);
      this.lookX = lerp(this.lookX, targetLookX, damp(4, dt));
      this.lookY = lerp(this.lookY, targetLookY, damp(3, dt));
      const tx = focus.x + this.lookX;
      const ty = focus.y + 0.8 + this.lookY;
      this.x = lerp(this.x, tx, damp(9, dt));
      this.y = lerp(this.y, ty, damp(6, dt));
    }
    this._clamp();

    let ox = 0;
    let oy = 0;
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const k = Math.max(0, this.shakeT / this.shakeDur);
      const a = this.shakeAmp * k * k;
      ox = (Math.random() * 2 - 1) * a;
      oy = (Math.random() * 2 - 1) * a;
    }
    cam.position.x = this.x + ox;
    cam.position.y = this.y + oy;

    if (this.punch > 0.0002) {
      this.punch *= Math.exp(-7 * dt);
    } else {
      this.punch = 0;
    }
    cam.zoom = 1 + this.punch;
    cam.updateProjectionMatrix();
  }

  shake(amp, duration = 0.3) {
    // Stronger shakes win; weaker ones do not interrupt.
    const current = this.shakeT > 0 ? this.shakeAmp * (this.shakeT / this.shakeDur) : 0;
    if (amp >= current) {
      this.shakeAmp = amp;
      this.shakeT = duration;
      this.shakeDur = duration;
    }
  }

  punchZoom(amount) {
    this.punch = Math.min(0.05, this.punch + amount);
  }

  /** Convert a world position to pixel coordinates relative to the canvas. */
  worldToScreen(x, y, width, height) {
    const cam = this.camera;
    const nx = (x - cam.position.x) / (this.viewW / 2 / cam.zoom);
    const ny = (y - cam.position.y) / (this.viewH / 2 / cam.zoom);
    return { x: (nx * 0.5 + 0.5) * width, y: (0.5 - ny * 0.5) * height };
  }
}

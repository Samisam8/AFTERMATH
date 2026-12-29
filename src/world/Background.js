import * as THREE from 'three';
import { COLORS, getGlowTexture, hexColor } from '../core/Visuals.js';

/**
 * Background — the dark atmospheric NEON GEOMETRIC backdrop:
 *   1. a gradient backdrop with soft colour glows (follows the camera exactly)
 *   2. a far grid of dim lines               (parallax 0.2)
 *   3. mid-layer outlined polygons            (parallax 0.45)
 *   4. floating dust particles                (parallax 0.65)
 * Layers are shifted by `camera * (1 - parallax)` so they drift slower than the
 * level. Everything is built once at boot and reused for every stage.
 */
export class Background {
  constructor(scene) {
    this.backdropMat = new THREE.MeshBasicMaterial({ map: this._makeBackdropTexture(), depthWrite: false, depthTest: false });
    this.backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.backdropMat);
    this.backdrop.position.z = -9;
    this.backdrop.renderOrder = -10;
    scene.add(this.backdrop);

    this.group = new THREE.Group();
    this.group.name = 'background-parallax';
    scene.add(this.group);

    this._buildGrid();
    this._buildShapes();
    this._buildDust();
    this._seed = 1337;
  }

  _rand() {
    // Deterministic LCG so the sky looks the same on every load.
    this._seed = (this._seed * 1664525 + 1013904223) >>> 0;
    return this._seed / 4294967296;
  }

  _makeBackdropTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, '#070a15');
    g.addColorStop(0.45, '#0c1330');
    g.addColorStop(1, '#090e20');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    let r = ctx.createRadialGradient(size * 0.74, size * 0.28, 0, size * 0.74, size * 0.28, size * 0.55);
    r.addColorStop(0, 'rgba(39,229,255,0.13)');
    r.addColorStop(0.5, 'rgba(39,229,255,0.04)');
    r.addColorStop(1, 'rgba(39,229,255,0)');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, size, size);

    r = ctx.createRadialGradient(size * 0.2, size * 0.78, 0, size * 0.2, size * 0.78, size * 0.6);
    r.addColorStop(0, 'rgba(168,85,247,0.16)');
    r.addColorStop(0.55, 'rgba(168,85,247,0.05)');
    r.addColorStop(1, 'rgba(168,85,247,0)');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, size, size);

    // Vignette
    r = ctx.createRadialGradient(size / 2, size / 2, size * 0.35, size / 2, size / 2, size * 0.78);
    r.addColorStop(0, 'rgba(0,0,0,0)');
    r.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _buildGrid() {
    const pts = [];
    const z = -6;
    for (let x = -30; x <= 130; x += 2.5) {
      pts.push(new THREE.Vector3(x, -16, z), new THREE.Vector3(x, 44, z));
    }
    for (let y = -15; y <= 43; y += 2.5) {
      pts.push(new THREE.Vector3(-30, y, z), new THREE.Vector3(130, y, z));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: 0x1a2a5c, transparent: true, opacity: 0.36, depthWrite: false });
    this.grid = new THREE.LineSegments(geo, mat);
    this.grid.renderOrder = -8;
    this.group.add(this.grid);
  }

  _buildShapes() {
    this.shapes = [];
    const defs = [
      { color: COLORS.cyan, opacity: 0.24, sides: 3 },
      { color: COLORS.purple, opacity: 0.3, sides: 6 },
      { color: COLORS.cyan, opacity: 0.18, sides: 4 },
      { color: COLORS.orange, opacity: 0.2, sides: 3 },
      { color: 0x5a78ff, opacity: 0.28, sides: 6 },
    ];
    const mats = defs.map((d) => new THREE.LineBasicMaterial({ color: d.color, transparent: true, opacity: d.opacity, depthWrite: false }));
    for (let i = 0; i < 26; i++) {
      const d = defs[i % defs.length];
      const base = d.sides;
      const radius = 0.5 + this._rand() * 1.9;
      const pts = [];
      for (let k = 0; k < base; k++) {
        const a = (k / base) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mesh = new THREE.LineLoop(geo, mats[i % mats.length]);
      const bx = -18 + this._rand() * 130;
      const by = -10 + this._rand() * 42;
      mesh.position.set(bx, by, -4);
      mesh.userData = { bx, by, spin: (this._rand() - 0.5) * 0.22, phase: this._rand() * Math.PI * 2, bob: 0.25 + this._rand() * 0.5 };
      mesh.renderOrder = -6;
      this.group.add(mesh);
      this.shapes.push(mesh);
    }
  }

  _buildDust() {
    const count = 110;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [hexColor(COLORS.cyan), hexColor(COLORS.purple), hexColor(COLORS.white)];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = -25 + this._rand() * 140;
      pos[i * 3 + 1] = -14 + this._rand() * 50;
      pos[i * 3 + 2] = -3;
      const c = palette[i % 3];
      const k = 0.25 + this._rand() * 0.4;
      col[i * 3] = c.r * k;
      col[i * 3 + 1] = c.g * k;
      col[i * 3 + 2] = c.b * k;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.2,
      map: getGlowTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    this.dust = new THREE.Points(geo, mat);
    this.dust.frustumCulled = false;
    this.dust.renderOrder = -7;
    this.group.add(this.dust);
  }

  /**
   * @param {number} dt rendered frame delta
   * @param {number} time clock
   * @param {{x:number,y:number,viewW:number,viewH:number,camera:THREE.Camera}} cam controller
   */
  update(dt, time, cam) {
    this.backdrop.position.set(cam.camera.position.x, cam.camera.position.y, -9);
    this.backdrop.scale.set(cam.viewW * 1.06, cam.viewH * 1.06, 1);

    this.grid.position.x = cam.x * 0.8;
    this.grid.position.y = cam.y * 0.8;

    const mx = cam.x * 0.55;
    const my = cam.y * 0.55;
    for (let i = 0; i < this.shapes.length; i++) {
      const s = this.shapes[i];
      const u = s.userData;
      s.rotation.z += u.spin * dt;
      s.position.x = u.bx + mx;
      s.position.y = u.by + my + Math.sin(time * 0.4 + u.phase) * u.bob;
    }

    this.dust.position.x = cam.x * 0.35 + Math.sin(time * 0.05) * 1.5;
    this.dust.position.y = cam.y * 0.35 + Math.sin(time * 0.08) * 0.8;
    this.dust.rotation.z = Math.sin(time * 0.03) * 0.02;
    this.dust.material.opacity = 0.6 + 0.15 * Math.sin(time * 0.7);
  }
}

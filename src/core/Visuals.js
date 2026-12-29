import * as THREE from 'three';

/** Brand palette — NEON GEOMETRIC MINIMALISM (see AGENTS.md section 2). */
export const COLORS = Object.freeze({
  bg: 0x080b16,
  cyan: 0x27e5ff,
  purple: 0xa855f7,
  orange: 0xff9f43,
  red: 0xff465d,
  gold: 0xffd166,
  deep: 0x0e1430,
  panel: 0x111a33,
  steel: 0x1c2848,
  white: 0xeaf6ff,
  inactive: 0x3a4a78,
});

/** Echo colors in creation order: Echo 1 cyan, Echo 2 purple, Echo 3 orange. */
export const ECHO_COLORS = Object.freeze([COLORS.cyan, COLORS.purple, COLORS.orange]);

export const CSS_COLORS = Object.freeze({
  cyan: '#27E5FF',
  purple: '#A855F7',
  orange: '#FF9F43',
  red: '#FF465D',
  gold: '#FFD166',
});

/** Small math helpers (no per-frame allocations). */
export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Move `current` toward `target` by at most `maxDelta`. */
export function approach(current, target, maxDelta) {
  if (current < target) return Math.min(current + maxDelta, target);
  if (current > target) return Math.max(current - maxDelta, target);
  return target;
}

/** Frame-rate independent smoothing factor for exponential lerps. */
export function damp(rate, dt) {
  return 1 - Math.exp(-rate * dt);
}

export function smoothstep(k) {
  const t = clamp(k, 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(k) {
  const t = clamp(k, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

/** Points of a rounded rectangle outline, centered on the origin, counter-clockwise. */
export function roundedRectPoints(w, h, r, seg = 4) {
  const hw = w / 2;
  const hh = h / 2;
  const rad = Math.max(0.001, Math.min(r, hw, hh));
  const pts = [];
  // Corner centers: top-right, top-left, bottom-left, bottom-right.
  const corners = [
    [hw - rad, hh - rad, 0],
    [-hw + rad, hh - rad, Math.PI / 2],
    [-hw + rad, -hh + rad, Math.PI],
    [hw - rad, -hh + rad, Math.PI * 1.5],
  ];
  for (let c = 0; c < 4; c++) {
    const [cx, cy, a0] = corners[c];
    for (let i = 0; i <= seg; i++) {
      const a = a0 + (i / seg) * (Math.PI / 2);
      pts.push(new THREE.Vector2(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad));
    }
  }
  return pts;
}

/** Filled rounded-rectangle geometry, centered on the origin, in the XY plane. */
export function roundedRectGeometry(w, h, r, seg = 4) {
  const shape = new THREE.Shape(roundedRectPoints(w, h, r, seg));
  return new THREE.ShapeGeometry(shape);
}

/** Outline geometry for a rounded rectangle (use with THREE.LineLoop). */
export function roundedRectLineGeometry(w, h, r, seg = 4) {
  const pts = roundedRectPoints(w, h, r, seg).map((p) => new THREE.Vector3(p.x, p.y, 0));
  return new THREE.BufferGeometry().setFromPoints(pts);
}

/** Regular polygon outline points. */
export function polygonPoints(sides, radius, rotation = 0) {
  const pts = [];
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i / sides) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
  }
  return pts;
}

let _glowTexture = null;
/**
 * Soft radial glow texture shared by sprites and particles.
 * Generated with a 2D canvas at runtime so the project ships no image assets.
 */
export function getGlowTexture() {
  if (_glowTexture) return _glowTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.22, 'rgba(255,255,255,0.62)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  _glowTexture = new THREE.CanvasTexture(canvas);
  _glowTexture.colorSpace = THREE.SRGBColorSpace;
  return _glowTexture;
}

const _colorCache = new Map();
/** Shared THREE.Color for a hex number (avoids allocations in hot loops). */
export function hexColor(hex) {
  let c = _colorCache.get(hex);
  if (!c) {
    c = new THREE.Color(hex);
    _colorCache.set(hex, c);
  }
  return c;
}

/** Additive glow sprite helper. */
export function makeGlowSprite(color, scale = 1, opacity = 0.6) {
  const material = new THREE.SpriteMaterial({
    map: getGlowTexture(),
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(scale, scale, 1);
  return sprite;
}

/** Format seconds as M:SS.d for HUD and results. */
export function formatTime(seconds) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${m}:${rest.toFixed(1).padStart(4, '0')}`;
}

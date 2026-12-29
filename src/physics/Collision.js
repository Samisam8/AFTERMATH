/**
 * Small AABB / circle helpers. Bodies are center based:
 * { x, y, hw, hh } where hw / hh are half width / half height.
 */

/** @returns {boolean} true when two AABBs overlap (touching edges do not count). */
export function aabbOverlap(ax, ay, ahw, ahh, bx, by, bhw, bhh) {
  return Math.abs(ax - bx) < ahw + bhw && Math.abs(ay - by) < ahh + bhh;
}

/** Overlap between two center-based boxes. */
export function bodiesOverlap(a, b) {
  return Math.abs(a.x - b.x) < a.hw + b.hw && Math.abs(a.y - b.y) < a.hh + b.hh;
}

/** Is a point inside a center-based box? */
export function pointInBox(px, py, box) {
  return Math.abs(px - box.x) < box.hw && Math.abs(py - box.y) < box.hh;
}

/** Distance between two circle centers. */
export function distance(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Convert a "left / top / w / h" rectangle (used by level data) to a center-based box.
 * `top` is the top edge in world units (y grows upward).
 */
export function boxFromTopLeft(x, top, w, h) {
  return { x: x + w / 2, y: top - h / 2, hw: w / 2, hh: h / 2, w, h, left: x, right: x + w, top, bottom: top - h };
}

/** Signed shortest distance along one axis to separate two overlapping intervals. */
export function overlapX(a, b) {
  return a.hw + b.hw - Math.abs(a.x - b.x);
}

export function overlapY(a, b) {
  return a.hh + b.hh - Math.abs(a.y - b.y);
}

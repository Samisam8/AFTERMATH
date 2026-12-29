/**
 * Collision layer bit flags.
 * Every solid body has a `layer`; every moving body has a `mask` (what it collides with).
 * A pair collides when (body.mask & platform.layer) !== 0.
 */
export const CollisionLayers = Object.freeze({
  WORLD: 1, // static level geometry
  PLATFORM: 2, // moving / phantom / fake platforms
  TRAP: 4, // hard trap bodies (moving walls)
  GATE: 8, // locked doors
  PLAYER: 16,
  ECHO: 32,
  ZONE: 64, // sensor-only volumes (never solid)
});

export const DYNAMIC_MASK =
  CollisionLayers.WORLD | CollisionLayers.PLATFORM | CollisionLayers.TRAP | CollisionLayers.GATE;

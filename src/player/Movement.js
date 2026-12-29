/**
 * Movement tuning table. All values are in world units and seconds.
 * The numbers were picked together with the stage geometry: a full-speed running
 * jump clears a 4-unit gap and rises 2.59 units; a double jump adds 2.05 units.
 */
export const Movement = Object.freeze({
  MAX_RUN: 7.4,

  // Horizontal acceleration / deceleration (units per second squared).
  ACCEL_GROUND: 95,
  DECEL_GROUND: 120,
  ACCEL_AIR: 58,
  DECEL_AIR: 26,

  // Vertical motion.
  GRAVITY: 40,
  FALL_GRAVITY_MULT: 1.18,
  MAX_FALL: 23,
  JUMP_VEL: 14.4,
  DOUBLE_JUMP_VEL: 12.8,
  JUMP_CUT: 0.45, // upward velocity keeps this fraction when jump is released early

  // Forgiveness windows.
  COYOTE_TIME: 0.1, // jump still allowed this long after leaving a ledge
  JUMP_BUFFER: 0.12, // a jump pressed this long before landing still fires
});

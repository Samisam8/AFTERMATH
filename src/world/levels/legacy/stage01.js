import { COLORS } from '../../../core/Visuals.js';

/**
 * 01 AWAKENING — movement, jumping, double jump, basic platforms, exit portal.
 * No hard traps and no troll director events: the world is honest here.
 *
 * Route: G0 -> (gap 3) -> G1 -> P1 -> [double jump] -> P2 -> P3 -> P4 -> G3 -> portal.
 *
 * Geometry follows the movement envelope (full running jump: range ~5.1, rise
 * 2.59; double jump adds ~2.05) and every thin platform is one-way (`oneWay`),
 * so the player can jump up through it from below and land on top. That keeps
 * the tutorial forgiving: P1 can be reached from anywhere on the right half of
 * G1, including by jumping from directly underneath it.
 *
 * Falling between P2 and P3 lands on the safe floor G2. P1 hangs over the left
 * end of G2, so a player on G2 can always jump back up through P1 and retry.
 */
export default {
  id: '01',
  index: 1,
  name: 'AWAKENING',
  tagline: 'Learn to move. Nothing here wants to hurt you. Yet.',
  accent: COLORS.cyan,
  echoEnabled: false,
  parTime: 22,
  parDeaths: 0,
  killY: -4.6,
  bounds: { minX: 0, maxX: 62, minY: -5.5, maxY: 12 },
  start: { x: 2.2, top: 0 },
  exit: { x: 57.6, top: 2 },
  platforms: [
    { id: 'g0', x: 0, top: 0, w: 12, h: 3, kind: 'solid' },
    { id: 'g1', x: 15, top: 0, w: 11, h: 3, kind: 'solid' },
    { id: 'p1', x: 23, top: 2, w: 10, h: 0.8, kind: 'soft', oneWay: true },
    { id: 'g2', x: 31.5, top: 0, w: 15.5, h: 3, kind: 'solid' },
    { id: 'p2', x: 31.5, top: 5, w: 4.5, h: 0.8, kind: 'soft', oneWay: true },
    { id: 'p3', x: 37, top: 5, w: 4.5, h: 0.8, kind: 'soft', oneWay: true },
    { id: 'p4', x: 42.8, top: 4, w: 4.6, h: 0.8, kind: 'soft', oneWay: true },
    { id: 'g3', x: 49, top: 2, w: 13, h: 3, kind: 'solid' },
  ],
  hints: [
    { minX: 0.5, maxX: 9.8, text: 'Move with A / D, the arrow keys or the on-screen buttons.' },
    { minX: 9.8, maxX: 14.9, text: 'Press SPACE to jump. Hold it to jump higher.' },
    { minX: 19.0, maxX: 30.6, text: 'Thin platforms let you jump up through them from below. Jump again in mid-air to double jump.' },
    { minX: 47.5, maxX: 56.0, text: 'The golden portal is the exit.' },
  ],
  director: { enabled: false, events: [] },
};

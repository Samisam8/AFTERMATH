import { COLORS } from '../../core/Visuals.js';

/**
 * 01 TRUST (v0.3.1 campaign) — the honest room.
 *
 * Design direction: teach the player to read the environment and set up the
 * expectations that later stages break. Everything here does exactly what it
 * looks like: solid ground is solid, a cyan plate opens the cyan door it sits
 * beside, and the golden ring is the exit.
 *
 * Route: G0 -> (gap 3) -> G1 with plate s1 and gate d1 -> (gap 3) -> G2 -> exit.
 * Echo is off. No traps. The Director is off.
 */
export default {
  id: '01',
  index: 1,
  name: 'TRUST',
  tagline: 'Everything here works the way it looks.',
  accent: COLORS.cyan,
  echoEnabled: false,
  parTime: 18,
  parDeaths: 0,
  killY: -4.6,
  bounds: { minX: 0, maxX: 40, minY: -5.5, maxY: 10.5 },
  start: { x: 2.2, top: 0 },
  exit: { x: 34, top: 0 },
  platforms: [
    { id: 'g0', x: 0, top: 0, w: 9, h: 3, kind: 'solid' },
    { id: 'g1', x: 12, top: 0, w: 8, h: 3, kind: 'solid' },
    { id: 'g2', x: 23, top: 0, w: 15, h: 3, kind: 'solid' },
  ],
  switches: [{ id: 's1', x: 13, top: 0, w: 2.4, group: 'trust', color: COLORS.cyan }],
  // stayOpen 0.7 s: the plate is 2.8 units before the door, so walking (or a
  // small run) from the plate through the door always works.
  gates: [{ id: 'd1', x: 17, top: 0, w: 0.9, h: 6.0, mode: 'switch', group: 'trust', stayOpen: 0.7, color: COLORS.cyan }],
  hints: [
    { minX: 0.5, maxX: 8.8, text: 'Move with A / D or the arrow keys. Jump with SPACE — hold it to jump higher.' },
    { minX: 12.1, maxX: 16.6, text: 'A cyan plate opens a cyan door. Run through while the door is open.' },
    { minX: 22.8, maxX: 36, text: 'The golden ring is the exit. Here, everything is what it looks like.' },
  ],
  director: { enabled: false, events: [] },
};

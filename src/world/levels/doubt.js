import { COLORS } from '../../core/Visuals.js';

/**
 * 02 DOUBT (v0.3.1 campaign) — one broken expectation.
 *
 * Design direction: break ONE rule that stage 01 established. The upper road
 * ends at a golden ring that looks like the exit portal. It is a decoy: it
 * swallows the player and drops them into the basement below, where the real
 * exit waits behind a second plate and door. No death, no damage — the surprise
 * is the lesson ("the exit ring can lie"). The only clue is a thin red hairline
 * that flickers inside the fake ring now and then; the real exit (basement)
 * keeps its steady cyan inner ring.
 *
 * Route: G0 -> (gap 3) -> G1: plate s1 -> gate d1 -> decoy ring -> teleport to
 * the basement start (x 3, top -6) -> gap 3 -> plate s2 -> gate d2 -> exit.
 * Echo is off. No Director.
 */
export default {
  id: '02',
  index: 2,
  name: 'DOUBT',
  tagline: 'One thing in this room is not what it looks like.',
  accent: COLORS.gold,
  echoEnabled: false,
  parTime: 32,
  parDeaths: 0,
  killY: -12,
  bounds: { minX: 0, maxX: 31, minY: -13, maxY: 10 },
  start: { x: 2.2, top: 0 },
  exit: { x: 24.5, top: -6 },
  platforms: [
    // Upper road.
    { id: 'g0', x: 0, top: 0, w: 9, h: 3, kind: 'solid' },
    { id: 'g1', x: 12, top: 0, w: 17, h: 3, kind: 'solid' },
    // Basement (the real route).
    { id: 'gb0', x: 0, top: -6, w: 9, h: 3, kind: 'solid' },
    { id: 'gb1', x: 12, top: -6, w: 16, h: 3, kind: 'solid' },
  ],
  switches: [
    { id: 's1', x: 13, top: 0, w: 2.4, group: 'upper' },
    { id: 's2', x: 13, top: -6, w: 2.4, group: 'lower' },
  ],
  gates: [
    { id: 'd1', x: 18.5, top: 0, w: 0.9, h: 6.0, mode: 'switch', group: 'upper', stayOpen: 0.7 },
    // h 6.0 from the basement floor (-6) reaches y 0, the upper floor level, so
    // nobody can drop from the upper road into the exit alcove.
    { id: 'd2', x: 18.5, top: -6, w: 0.9, h: 6.0, mode: 'switch', group: 'lower', stayOpen: 0.7 },
  ],
  decoys: [{ id: 'decoy1', x: 26.2, top: 0, to: { x: 3, top: -6 } }],
  hints: [
    { minX: 0.5, maxX: 8.8, text: 'A gold ring with a cyan inner ring is the exit. Remember that.' },
    { minX: 12.1, maxX: 17.9, text: 'A plate opens the door beside it. Straight ahead: the exit.' },
  ],
  director: { enabled: false, events: [] },
};

import { COLORS } from '../../../core/Visuals.js';

/**
 * 10 BETRAYAL — the finale of the Betrayal Expansion. Combines all four trap
 * types, the Echo and the Troll Director.
 *
 * Route:
 *  A) G0 -> f1 (1.0 s) -> f2 (0.8 s) -> G1. Running across both is safe;
 *     a stop is not.
 *  B) G1: plate s1 holds the bridge gate d1 (stayOpen 0.45 s), so the player
 *     must leave an echo on the plate: press E on s1, run to d1 (x 26.6), and
 *     the echo keeps the door open while the player passes.
 *  C) Gap -> pp1 (periodic phantom, solid 2.8 s / ghost 1.1 s) -> gap 3 ->
 *     G2a -> f3 (0.8 s) -> G2b.
 *  D) Gap 3 -> G3: gt1 flips gravity; the orb rises to the ceiling, walks it,
 *     and falls back onto G3 when gravity restores. G3 runs to 80 so a fast
 *     ceiling run can never be thrown into the void. Portal at x 61.
 *
 * Director events: gentle timing on the fake floors after two collapses, an
 * echo hint after two nervous jumps at the plate, a gravity hint after one
 * gravity death, and a phantom hint after the player dodges a phantom once.
 */
export default {
  id: '10',
  index: 10,
  name: 'BETRAYAL',
  tagline: 'Everything you learned. All at once.',
  accent: COLORS.red,
  echoEnabled: true,
  parTime: 60,
  parDeaths: 4,
  killY: -4.6,
  bounds: { minX: 0, maxX: 82, minY: -5.5, maxY: 14.5 },
  start: { x: 2.2, top: 0 },
  exit: { x: 61, top: 0 },
  platforms: [
    { id: 'g0', x: 0, top: 0, w: 10, h: 3, kind: 'solid' },
    { id: 'g1', x: 18, top: 0, w: 10, h: 3, kind: 'solid' },
    { id: 'g2a', x: 35.5, top: 0, w: 3, h: 3, kind: 'solid' },
    { id: 'g2b', x: 42.5, top: 0, w: 4.5, h: 3, kind: 'solid' },
    { id: 'g3', x: 50, top: 0, w: 30, h: 3, kind: 'solid' },
    { id: 'ceiling', x: 50.5, top: 8.2, w: 13.5, h: 2.4, kind: 'metal', accent: COLORS.gold },
  ],
  traps: [
    { type: 'fakeFloor', id: 'f1', x: 10, top: 0, w: 4, h: 0.8, delay: 1.0, respawn: 1.7 },
    { type: 'fakeFloor', id: 'f2', x: 14, top: 0, w: 4, h: 0.8, delay: 0.8, respawn: 1.7 },
    { type: 'phantomPlatform', id: 'pp1', x: 28, top: 0, w: 4.5, h: 0.8, mode: 'periodic', solid: 2.8, ghost: 1.1, phase: 0 },
    { type: 'fakeFloor', id: 'f3', x: 38.5, top: 0, w: 4, h: 0.8, delay: 0.8, respawn: 1.6 },
    { type: 'gravityTrap', id: 'gt1', x: 53, top: 0, w: 3.2, h: 2.4, warning: 0.5, duration: 2.4, cooldown: 1.8 },
  ],
  switches: [{ id: 's1', x: 20.4, top: 0, w: 2.4, group: 'bridge' }],
  gates: [{ id: 'd1', x: 26.6, top: 0, w: 0.9, h: 4.4, mode: 'switch', group: 'bridge', stayOpen: 0.45 }],
  hints: [
    { minX: 0.5, maxX: 9.8, text: 'Collapsing floors again. Keep your speed and the fuses cannot catch you.' },
    { minX: 18.2, maxX: 26.2, text: 'The door needs weight on the plate. Press E on the plate, then run for the door.' },
    { minX: 28.2, maxX: 35, text: 'A phantom platform. Wait for a fresh solid phase, then cross in one go.' },
    { minX: 35.7, maxX: 38.4, text: 'One more collapsing floor. Do not stop on it.' },
    { minX: 50.2, maxX: 60, text: 'Gravity is about to betray you. Ride the ceiling and land by the portal.' },
  ],
  director: {
    enabled: true,
    cooldown: 3,
    maxEvents: 3,
    repeatGap: 1,
    events: [
      {
        id: 'mercy-collapse',
        note: 'The collapsing floors get a longer fuse after two collapses.',
        when: { type: 'trapFailures', trap: 'fakeFloor', count: 2 },
        action: { type: 'changePlatformTiming', id: ['f1', 'f2', 'f3'], delta: 0.2 },
      },
      {
        id: 'hint-echo',
        when: { type: 'idleJumps', count: 2, area: { minX: 18, maxX: 26.4 } },
        action: { type: 'hint', text: 'Stand on the plate and press E. The echo will hold it while you run to the door.' },
      },
      {
        id: 'hint-gravity',
        when: { type: 'trapFailures', trap: 'gravityTrap', count: 1 },
        action: { type: 'hint', text: 'Upside down is still safe. Walk the ceiling; gravity always comes back.' },
      },
      {
        id: 'hint-phantom',
        when: { type: 'trapAvoidance', trap: 'phantomPlatform', count: 1 },
        action: { type: 'hint', text: 'Phantom platforms blink before they fade. Time the run, do not stop on them.' },
      },
    ],
  },
};

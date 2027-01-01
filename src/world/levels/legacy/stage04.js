import { COLORS } from '../../../core/Visuals.js';

/**
 * 04 FALSE PATH — moving walls, phantom platforms, a dormant fake floor that the
 * troll director arms when the player jumps nervously in front of it.
 *
 * Route: G0 -> (gap 3) -> G1 with vertical MovingWall mw1 (wait for it to rise)
 * -> PhantomPlatform pp1 (one continuous span from the edge of G1; vanishes
 * 0.5 s after you land: keep moving) -> PhantomPlatform pp2 (periodic: solid
 * 2.4 s, intangible 1.1 s, 1.2-unit gap) -> G2 -> fake floor f1 (dormant until
 * armed!) -> G3 with MovingWall mw2 -> portal.
 *
 * Numbers follow the movement envelope (full running jump range ~5.1, 0.65 s
 * on a small drop) so a full-speed jump from the end of a platform lands well
 * inside the next one:
 *  - G1 edge (20.0) -> pp1 lands ~24.5 (pp1 spans 20.0-25.4)
 *  - pp1 edge (25.4) -> pp2 lands ~29.7 (pp2 spans 26.6-30.6, top 0.6)
 *  - pp2 -> G2 lands ~34.5 (G2 spans 31.0-37.0, top 1.0)
 *  - f1 is 3.6 wide with a 0.7 s delay: a running player needs ~0.49 s.
 */
export default {
  id: '04',
  index: 4,
  name: 'FALSE PATH',
  tagline: 'Walls breathe. Platforms lie. Keep moving.',
  accent: COLORS.purple,
  echoEnabled: true,
  parTime: 38,
  parDeaths: 2,
  killY: -4.6,
  bounds: { minX: 0, maxX: 56, minY: -5.5, maxY: 12 },
  start: { x: 2.2, top: 0 },
  exit: { x: 51.5, top: 1 },
  platforms: [
    { id: 'g0', x: 0, top: 0, w: 10, h: 3, kind: 'solid' },
    { id: 'g1', x: 13, top: 0, w: 7, h: 3, kind: 'solid' },
    { id: 'g2', x: 31.0, top: 1, w: 6.0, h: 3, kind: 'solid' },
    { id: 'g3', x: 40.6, top: 1, w: 15.4, h: 3, kind: 'solid' },
  ],
  traps: [
    // mw1: bottom = 4s - 2.4 (top of travel: 1.6). Passable once s > 0.85;
    // with period 3.8 and pause 0.9 the opening lasts ~1.3 s.
    { type: 'movingWall', id: 'mw1', x: 16.6, y: 2.1, w: 1.1, h: 5, axis: 'y', range: 2, period: 3.8, pause: 0.9, phase: 0 },
    { type: 'phantomPlatform', id: 'pp1', x: 20.0, top: 0, w: 5.4, h: 0.8, mode: 'stand', delay: 0.5, ghost: 1.7 },
    { type: 'phantomPlatform', id: 'pp2', x: 26.6, top: 0.6, w: 4.0, h: 0.8, mode: 'periodic', solid: 2.4, ghost: 1.1, phase: 0 },
    { type: 'fakeFloor', id: 'f1', x: 37.0, top: 1, w: 3.6, h: 0.8, delay: 0.7, dormant: true },
    // mw2: bottom = 4s - 1.0 (open once s > 0.5; opening lasts ~1.6 s).
    { type: 'movingWall', id: 'mw2', x: 45.5, y: 3.3, w: 1.1, h: 4.6, axis: 'y', range: 2, period: 3.2, pause: 0.65, phase: 0.3 },
  ],
  hints: [
    { minX: 0.5, maxX: 9.8, text: 'The world has learned new tricks: walls that move, floors that fade.' },
    { minX: 13.1, maxX: 19.9, text: 'Wait for the wall to rise. It pauses before it drops.' },
    { minX: 20.0, maxX: 30.2, text: 'Phantom platforms flicker before they vanish. Do not linger.' },
    { minX: 40.7, maxX: 47.5, text: 'One more wall, then the portal.' },
  ],
  director: {
    enabled: true,
    cooldown: 2.8,
    maxEvents: 3,
    events: [
      {
        id: 'mercy-wall',
        note: 'After two wall deaths the first wall slows down.',
        when: { type: 'trapFailures', trap: 'movingWall', count: 2 },
        action: { type: 'changePlatformTiming', id: 'mw1', factor: 1.3 },
      },
      {
        id: 'mercy-phantom',
        note: 'The periodic phantom platform stays solid longer for players stuck on it.',
        when: { type: 'timeInArea', area: { minX: 20, maxX: 30 }, seconds: 5 },
        action: { type: 'changePlatformTiming', id: 'pp2', delta: 0.35 },
      },
      {
        id: 'arm-floor',
        note: 'Three nervous jumps on G2 arm the dormant fake floor ahead (never while the player is near it).',
        when: { type: 'idleJumps', count: 3, area: { minX: 31.0, maxX: 37.0 } },
        action: { type: 'armTrap', id: 'f1' },
      },
      {
        id: 'hint-wall',
        when: { type: 'pacing', count: 4, area: { minX: 13, maxX: 20 } },
        action: { type: 'hint', text: 'The wall is slow on purpose. Read its rhythm: up, pause, down.' },
      },
    ],
  },
};
